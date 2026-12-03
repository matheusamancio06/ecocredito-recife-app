/**
 * Contas reais: cadastro e entrada por e-mail e senha, e entrada pelo Google.
 *
 * Duas regras sustentam a segurança:
 * 1. Perfil de gestão ou de operador só existe para e-mail confirmado (ver roles.ts).
 * 2. Quem prova ser dono do e-mail (Google) fica com a conta. Se alguém tinha se
 *    cadastrado antes com esse endereço, sem confirmar, perde a senha e as sessões.
 */
import crypto from "node:crypto";
import { z } from "zod";
import { getDb } from "./db";
import { CONSENT_VERSION } from "./domain";
import { hashPassword, passwordProblem, verifyPassword } from "./password";
import { DomainError } from "./repo";
import { roleForVerifiedEmail } from "./roles";
import { revokeAllSessions } from "./session";
import { clearLimit, hitLimit } from "./throttle";

const NAME_MIN = 2;
const NAME_MAX = 80;

const LOGIN_PER_EMAIL = 8;
const LOGIN_PER_ADDRESS = 30;
const LOGIN_WINDOW_SECONDS = 15 * 60;
const SIGNUPS_PER_ADDRESS = 6;
const SIGNUP_WINDOW_SECONDS = 60 * 60;

const emailSchema = z.email().max(254);

export const normalizeEmail = (value: string): string => value.trim().toLowerCase();

// As chaves de limite ficam no banco: guardamos um resumo, não o e-mail nem o IP.
const limitKey = (scope: string, value: string): string =>
  `${scope}:${crypto.createHash("sha256").update(value).digest("hex").slice(0, 32)}`;

const TOO_MANY = "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.";
const EMAIL_TAKEN = "Já existe uma conta com este e-mail. Entre com ele ou use o botão do Google.";

export interface SignupInput {
  name: string;
  email: string;
  password: string;
  acceptedPrivacy: boolean;
}

export async function registerWithPassword(input: SignupInput, address: string): Promise<string> {
  const name = input.name.trim().replace(/\s+/g, " ");
  const email = normalizeEmail(input.email);
  if (name.length < NAME_MIN || name.length > NAME_MAX) {
    throw new DomainError("INVALID", `Informe o seu nome (de ${NAME_MIN} a ${NAME_MAX} caracteres).`);
  }
  if (!emailSchema.safeParse(email).success) throw new DomainError("INVALID", "Informe um e-mail válido.");
  const problem = passwordProblem(input.password, email);
  if (problem) throw new DomainError("INVALID", problem);
  if (!input.acceptedPrivacy) throw new DomainError("INVALID", "É preciso aceitar o aviso de privacidade.");
  if (!(await hitLimit(limitKey("cadastro", address), SIGNUPS_PER_ADDRESS, SIGNUP_WINDOW_SECONDS))) {
    throw new DomainError("INVALID", TOO_MANY);
  }

  const db = await getDb();
  const passwordHash = await hashPassword(input.password);
  // ON CONFLICT em vez de "consultar e depois inserir": dois cadastros ao mesmo
  // tempo com o mesmo e-mail não criam duas contas.
  const { rows } = await db.query<{ id: string }>(
    `INSERT INTO users (id, display_name, role, email, password_hash, consent_at, consent_version)
     VALUES ($1,$2,'CIDADAO',$3,$4,now(),$5)
     ON CONFLICT (email) WHERE email IS NOT NULL DO NOTHING
     RETURNING id`,
    [crypto.randomUUID(), name, email, passwordHash, CONSENT_VERSION],
  );
  if (!rows[0]) throw new DomainError("INVALID_STATE", EMAIL_TAKEN);
  return rows[0].id;
}

// Conferir uma senha custa tempo. Sem este valor, e-mail inexistente responderia
// mais rápido e daria para descobrir quem tem conta cronometrando a resposta.
let decoy: Promise<string> | undefined;

/** Devolve o id da conta, ou lança a mesma mensagem para e-mail errado e senha errada. */
export async function loginWithPassword(rawEmail: string, password: string, address: string): Promise<string> {
  const email = normalizeEmail(rawEmail);
  const emailKey = limitKey("entrada-email", email);
  const allowed =
    (await hitLimit(limitKey("entrada-origem", address), LOGIN_PER_ADDRESS, LOGIN_WINDOW_SECONDS)) &&
    (await hitLimit(emailKey, LOGIN_PER_EMAIL, LOGIN_WINDOW_SECONDS));
  if (!allowed) throw new DomainError("INVALID", TOO_MANY);

  const db = await getDb();
  const { rows } = await db.query<{ id: string; password_hash: string | null }>(
    `SELECT id, password_hash FROM users WHERE email = $1 AND deleted_at IS NULL`,
    [email],
  );
  const stored = rows[0]?.password_hash ?? (await (decoy ??= hashPassword(crypto.randomUUID())));
  const matches = await verifyPassword(password, stored);
  if (!matches || !rows[0]?.password_hash) throw new DomainError("INVALID", "E-mail ou senha incorretos.");

  await clearLimit(emailKey);
  await syncRole(rows[0].id);
  return rows[0].id;
}

export interface VerifiedGoogleIdentity {
  sub: string;
  email: string;
  emailVerified: boolean;
  name: string;
}

/** Entra (ou cria a conta) a partir de uma identidade já validada pelo Google. */
export async function loginWithGoogle(identity: VerifiedGoogleIdentity): Promise<string> {
  if (!identity.emailVerified) throw new DomainError("FORBIDDEN", "O Google não confirmou este e-mail.");
  const email = normalizeEmail(identity.email);
  const db = await getDb();

  const found = await db.transaction(async (tx) => {
    const bySub = await tx.query<{ id: string }>(
      `SELECT id FROM users WHERE google_sub = $1 AND deleted_at IS NULL`,
      [identity.sub],
    );
    if (bySub.rows[0]) return { id: bySub.rows[0].id, takenOver: false };

    const byEmail = await tx.query<{ id: string; google_sub: string | null; email_verified: boolean }>(
      `SELECT id, google_sub, email_verified FROM users WHERE email = $1 AND deleted_at IS NULL FOR UPDATE`,
      [email],
    );
    const existing = byEmail.rows[0];
    if (existing) {
      if (existing.google_sub) throw new DomainError("INVALID_STATE", "Este e-mail já está ligado a outra conta Google.");
      // Cadastro por senha sem confirmação: o dono do e-mail assume a conta. A senha e o
      // nome antigos saem, e o aceite do aviso é pedido de novo, a quem de fato é o dono.
      await tx.query(
        `UPDATE users SET google_sub = $2, email_verified = true, password_hash = NULL,
                          display_name = COALESCE(NULLIF($3, ''), display_name),
                          consent_at = NULL, consent_version = NULL
         WHERE id = $1`,
        [existing.id, identity.sub, identity.name.trim().slice(0, NAME_MAX)],
      );
      return { id: existing.id, takenOver: !existing.email_verified };
    }

    const id = crypto.randomUUID();
    await tx.query(
      `INSERT INTO users (id, display_name, role, email, email_verified, google_sub)
       VALUES ($1,$2,'CIDADAO',$3,true,$4)`,
      [id, (identity.name.trim() || "Cidadão").slice(0, NAME_MAX), email, identity.sub],
    );
    return { id, takenOver: false };
  });

  if (found.takenOver) await revokeAllSessions(found.id);
  await syncRole(found.id);
  return found.id;
}

/**
 * Recalcula o perfil a cada entrada: tirar alguém da lista de gestão vale no
 * próximo login. Contas sem e-mail (personagens de demonstração) não mudam.
 */
export async function syncRole(userId: string): Promise<void> {
  const db = await getDb();
  const { rows } = await db.query<{ email: string | null; email_verified: boolean }>(
    `SELECT email, email_verified FROM users WHERE id = $1`,
    [userId],
  );
  const user = rows[0];
  if (!user?.email) return;
  const grant = user.email_verified
    ? await roleForVerifiedEmail(user.email)
    : { role: "CIDADAO" as const, pointId: null };
  await db.query(`UPDATE users SET role = $2, point_id = $3 WHERE id = $1`, [userId, grant.role, grant.pointId]);
}

export interface LoginMethods {
  email: string | null;
  emailVerified: boolean;
  hasPassword: boolean;
  usesGoogle: boolean;
}

export async function getLoginMethods(userId: string): Promise<LoginMethods> {
  const db = await getDb();
  const { rows } = await db.query<{
    email: string | null;
    email_verified: boolean;
    has_password: boolean;
    uses_google: boolean;
  }>(
    `SELECT email, email_verified, password_hash IS NOT NULL AS has_password, google_sub IS NOT NULL AS uses_google
     FROM users WHERE id = $1`,
    [userId],
  );
  const row = rows[0];
  return {
    email: row?.email ?? null,
    emailVerified: row?.email_verified ?? false,
    hasPassword: row?.has_password ?? false,
    usesGoogle: row?.uses_google ?? false,
  };
}

/**
 * Cria ou troca a senha de quem já está dentro. Se existe senha, a atual é exigida,
 * a não ser que a pessoa tenha acabado de entrar pelo Google (`recentGoogleLogin`,
 * conferido por quem chama) numa conta ligada a ele: é como se recupera uma senha
 * esquecida. Quem só entra pelo Google pode criar uma. Quem chama encerra as outras sessões.
 */
export async function setPassword(
  userId: string,
  current: string,
  next: string,
  options: { recentGoogleLogin?: boolean } = {},
): Promise<void> {
  const db = await getDb();
  const { rows } = await db.query<{ email: string | null; password_hash: string | null; google_sub: string | null }>(
    `SELECT email, password_hash, google_sub FROM users WHERE id = $1 AND deleted_at IS NULL`,
    [userId],
  );
  const user = rows[0];
  if (!user?.email) throw new DomainError("INVALID_STATE", "Esta conta não usa e-mail e senha.");
  if (!(await hitLimit(limitKey("troca-senha", userId), LOGIN_PER_EMAIL, LOGIN_WINDOW_SECONDS))) {
    throw new DomainError("INVALID", TOO_MANY);
  }
  const provedByGoogle = options.recentGoogleLogin === true && user.google_sub !== null;
  if (user.password_hash && !provedByGoogle && !(await verifyPassword(current, user.password_hash))) {
    throw new DomainError("INVALID", "A senha atual não confere.");
  }
  const problem = passwordProblem(next, user.email);
  if (problem) throw new DomainError("INVALID", problem);
  await db.query(`UPDATE users SET password_hash = $2 WHERE id = $1`, [userId, await hashPassword(next)]);
}

// Contas reais: cadastro, entrada, perfis e a regra de quem fica com a conta.
import crypto from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { acceptConsent, deleteAccount, exportUserData, needsConsent } from "./account";
import { mustAcceptNotice } from "./auth";
import { getBalance, listLedger } from "./credits";
import { getDb, setDbForTests } from "./db";
import { seedReferenceData } from "./reference";
import { findUserById, upsertUserFromIdentity } from "./repo";
import { resolveSession } from "./session";
import {
  getLoginMethods,
  loginWithGoogle,
  loginWithPassword,
  registerWithPassword,
  setPassword,
} from "./signin";
import { freshDb } from "./test-db";

const PASSWORD = "uma frase bem longa";
const ORIGIN = "203.0.113.7";

const signup = (email: string, extra: Partial<Parameters<typeof registerWithPassword>[0]> = {}, origin = ORIGIN) =>
  registerWithPassword({ name: "Ana Teste", email, password: PASSWORD, acceptedPrivacy: true, ...extra }, origin);

const google = (email: string, sub = `g-${email}`, name = "Ana do Google") =>
  loginWithGoogle({ sub, email, emailVerified: true, name });

async function openSession(userId: string): Promise<string> {
  const db = await getDb();
  const id = crypto.randomUUID();
  await db.query(`INSERT INTO sessions (id, user_id, expires_at) VALUES ($1,$2, now() + interval '1 hour')`, [id, userId]);
  return id;
}

describe("contas reais", () => {
  beforeEach(async () => {
    const db = await freshDb();
    setDbForTests(db);
    await seedReferenceData(db);
  });

  afterEach(() => {
    delete process.env.GESTOR_EMAILS;
    delete process.env.OPERADOR_EMAILS;
  });

  describe("cadastro por e-mail e senha", () => {
    it("cria um cidadão com saldo zero, extrato vazio e o aviso aceito", async () => {
      const id = await signup("Ana@Exemplo.com ");
      const user = await findUserById(id);
      expect(user).toMatchObject({ role: "CIDADAO", displayName: "Ana Teste", govSub: null });
      expect(await getBalance(id)).toBe(0);
      expect(await listLedger(id)).toEqual([]);
      expect(await needsConsent(id)).toBe(false);
      expect(await getLoginMethods(id)).toEqual({
        email: "ana@exemplo.com",
        emailVerified: false,
        hasPassword: true,
        usesGoogle: false,
      });
    });

    it("não guarda a senha, só o hash", async () => {
      const id = await signup("ana@exemplo.com");
      const db = await getDb();
      const { rows } = await db.query<{ password_hash: string }>(`SELECT password_hash FROM users WHERE id = $1`, [id]);
      expect(rows[0].password_hash).toMatch(/^scrypt\$/);
      expect(rows[0].password_hash).not.toContain(PASSWORD);
    });

    it("não cria duas contas para o mesmo e-mail, nem com maiúsculas ou ao mesmo tempo", async () => {
      const results = await Promise.allSettled([signup("ana@exemplo.com"), signup("ANA@exemplo.com")]);
      expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
      await expect(signup("Ana@Exemplo.com")).rejects.toThrow(/já existe uma conta/i);
    });

    it("recusa nome, e-mail, senha fraca e falta de aceite", async () => {
      await expect(signup("ana@exemplo.com", { name: " " })).rejects.toThrow(/nome/i);
      await expect(signup("sem-arroba")).rejects.toThrow(/e-mail válido/i);
      await expect(signup("ana@exemplo.com", { password: "curta" })).rejects.toThrow(/pelo menos/i);
      await expect(signup("ana@exemplo.com", { password: "1234567890" })).rejects.toThrow(/adivinhar/i);
      await expect(signup("ana@exemplo.com", { acceptedPrivacy: false })).rejects.toThrow(/aviso de privacidade/i);
    });

    it("limita cadastros vindos do mesmo endereço", async () => {
      for (let i = 0; i < 6; i++) await signup(`pessoa${i}@exemplo.com`);
      await expect(signup("pessoa7@exemplo.com")).rejects.toThrow(/muitas tentativas/i);
      await expect(signup("pessoa7@exemplo.com", {}, "198.51.100.1")).resolves.toBeTruthy();
    });
  });

  describe("entrada por e-mail e senha", () => {
    it("entra com a senha certa", async () => {
      const id = await signup("ana@exemplo.com");
      await expect(loginWithPassword(" ANA@exemplo.com", PASSWORD, ORIGIN)).resolves.toBe(id);
    });

    it("dá a mesma resposta para senha errada e e-mail que não existe", async () => {
      await signup("ana@exemplo.com");
      const wrong = await loginWithPassword("ana@exemplo.com", "outra senha qualquer", ORIGIN).catch((e) => e.message);
      const unknown = await loginWithPassword("ninguem@exemplo.com", PASSWORD, ORIGIN).catch((e) => e.message);
      expect(wrong).toBe("E-mail ou senha incorretos.");
      expect(unknown).toBe(wrong);
    });

    it("bloqueia depois de muitas tentativas, mesmo que a senha certa apareça", async () => {
      await signup("ana@exemplo.com");
      for (let i = 0; i < 8; i++) {
        await expect(loginWithPassword("ana@exemplo.com", `errada numero ${i}`, ORIGIN)).rejects.toThrow(/incorretos/);
      }
      await expect(loginWithPassword("ana@exemplo.com", PASSWORD, ORIGIN)).rejects.toThrow(/muitas tentativas/i);
    });

    it("um acerto zera a contagem daquele e-mail", async () => {
      await signup("ana@exemplo.com");
      for (let round = 0; round < 2; round++) {
        for (let i = 0; i < 6; i++) await loginWithPassword("ana@exemplo.com", "senha errada aqui", ORIGIN).catch(() => 0);
        await expect(loginWithPassword("ana@exemplo.com", PASSWORD, ORIGIN)).resolves.toBeTruthy();
      }
    });
  });

  describe("perfis de gestão e de operador", () => {
    beforeEach(() => {
      process.env.GESTOR_EMAILS = "gestora@exemplo.com";
      process.env.OPERADOR_EMAILS = "coop@exemplo.com:COOPERATIVA, eco@exemplo.com:ecoestacao";
    });

    it("quem se cadastra por senha com o e-mail da gestão continua cidadão", async () => {
      const id = await signup("gestora@exemplo.com");
      await loginWithPassword("gestora@exemplo.com", PASSWORD, ORIGIN);
      expect((await findUserById(id))?.role).toBe("CIDADAO");
    });

    it("pelo Google, a lista da hospedagem define o perfil e o ponto do operador", async () => {
      const gestora = await findUserById(await google("Gestora@exemplo.com"));
      const coop = await findUserById(await google("coop@exemplo.com"));
      const eco = await findUserById(await google("eco@exemplo.com"));
      const outra = await findUserById(await google("outra@exemplo.com"));
      expect(gestora?.role).toBe("GESTOR");
      expect(coop?.role).toBe("OPERADOR");
      expect(coop?.pointId).toBeTruthy();
      expect(eco?.role).toBe("OPERADOR");
      expect(eco?.pointId).not.toBe(coop?.pointId);
      expect(outra?.role).toBe("CIDADAO");
    });

    it("quem sai da lista perde o perfil na próxima entrada", async () => {
      const id = await google("gestora@exemplo.com");
      process.env.GESTOR_EMAILS = "";
      await google("gestora@exemplo.com");
      expect((await findUserById(id))?.role).toBe("CIDADAO");
    });
  });

  describe("entrada pelo Google", () => {
    it("cria a conta uma vez e volta sempre para ela, pedindo o aceite do aviso", async () => {
      const first = await google("ana@exemplo.com", "sub-1");
      const again = await google("ana@exemplo.com", "sub-1");
      expect(again).toBe(first);
      expect(await needsConsent(first)).toBe(true);
      expect(await getBalance(first)).toBe(0);
    });

    it("conta real sem aceite não passa para a carteira; personagem de demonstração não é afetado", async () => {
      const id = await google("ana@exemplo.com", "sub-aviso");
      expect(await mustAcceptNotice((await findUserById(id))!)).toBe(true);
      await acceptConsent(id);
      expect(await mustAcceptNotice((await findUserById(id))!)).toBe(false);
      const persona = await upsertUserFromIdentity({ sub: "sim-x", cpf: "000.000.000-99", name: "X" }, { role: "CIDADAO" });
      expect(await mustAcceptNotice(persona)).toBe(false);
    });

    it("recusa e-mail que o Google não confirmou", async () => {
      await expect(
        loginWithGoogle({ sub: "x", email: "ana@exemplo.com", emailVerified: false, name: "x" }),
      ).rejects.toThrow(/não confirmou/i);
    });

    it("o dono do e-mail assume um cadastro não confirmado: a senha e as sessões antigas caem", async () => {
      const id = await signup("ana@exemplo.com");
      const intruder = await openSession(id);

      await expect(google("ana@exemplo.com", "sub-dona")).resolves.toBe(id);

      expect(await resolveSession(intruder)).toBeNull();
      await expect(loginWithPassword("ana@exemplo.com", PASSWORD, ORIGIN)).rejects.toThrow(/incorretos/);
      expect(await needsConsent(id)).toBe(true);
      expect((await findUserById(id))?.displayName).toBe("Ana do Google");
      expect(await getLoginMethods(id)).toMatchObject({ emailVerified: true, hasPassword: false, usesGoogle: true });
    });

    it("não troca a conta Google ligada a um e-mail", async () => {
      await google("ana@exemplo.com", "sub-1");
      await expect(google("ana@exemplo.com", "sub-2")).rejects.toThrow(/outra conta Google/);
    });
  });

  describe("senha", () => {
    it("quem entra pelo Google pode criar uma senha; trocar exige a atual", async () => {
      const id = await google("ana@exemplo.com");
      await setPassword(id, "", PASSWORD);
      await expect(loginWithPassword("ana@exemplo.com", PASSWORD, ORIGIN)).resolves.toBe(id);

      await expect(setPassword(id, "senha atual errada", "outra frase bem longa")).rejects.toThrow(/atual não confere/);
      await setPassword(id, PASSWORD, "outra frase bem longa");
      await expect(loginWithPassword("ana@exemplo.com", PASSWORD, ORIGIN)).rejects.toThrow(/incorretos/);
      await expect(loginWithPassword("ana@exemplo.com", "outra frase bem longa", ORIGIN)).resolves.toBe(id);
    });
  });

  describe("senha esquecida", () => {
    it("numa conta ligada ao Google, quem acabou de entrar por ele define outra sem a antiga", async () => {
      const id = await google("ana@exemplo.com", "sub-1");
      await setPassword(id, "", PASSWORD);
      // Volta pelo Google: a senha antiga continua lá, e sem a prova ela é exigida.
      await google("ana@exemplo.com", "sub-1");
      await expect(setPassword(id, "", "outra frase bem longa")).rejects.toThrow(/atual não confere/);

      await setPassword(id, "", "outra frase bem longa", { recentGoogleLogin: true });
      await expect(loginWithPassword("ana@exemplo.com", PASSWORD, ORIGIN)).rejects.toThrow(/incorretos/);
      await expect(loginWithPassword("ana@exemplo.com", "outra frase bem longa", ORIGIN)).resolves.toBe(id);
    });

    it("numa conta que não usa o Google, a senha atual continua obrigatória", async () => {
      const id = await signup("ana@exemplo.com");
      await expect(setPassword(id, "", "outra frase bem longa", { recentGoogleLogin: true })).rejects.toThrow(
        /atual não confere/,
      );
    });
  });

  describe("dados da conta (LGPD)", () => {
    it("o arquivo de dados traz o e-mail e nunca o hash da senha", async () => {
      const id = await signup("ana@exemplo.com");
      const data = await exportUserData(id);
      expect(data.usuario).toMatchObject({ email: "ana@exemplo.com", tem_senha: true, entra_com_google: false });
      expect(JSON.stringify(data)).not.toContain("scrypt$");
    });

    it("encerrar a conta apaga os dados de acesso e libera o e-mail para uma conta nova e vazia", async () => {
      const old = await google("ana@exemplo.com", "sub-1");
      await setPassword(old, "", PASSWORD);
      await deleteAccount(old);

      const db = await getDb();
      const { rows } = await db.query(
        `SELECT 1 FROM users WHERE id = $1 AND email IS NULL AND password_hash IS NULL AND google_sub IS NULL`,
        [old],
      );
      expect(rows).toHaveLength(1);
      await expect(loginWithPassword("ana@exemplo.com", PASSWORD, ORIGIN)).rejects.toThrow(/incorretos/);

      const fresh = await google("ana@exemplo.com", "sub-1");
      expect(fresh).not.toBe(old);
      expect(await getBalance(fresh)).toBe(0);
    });
  });
});

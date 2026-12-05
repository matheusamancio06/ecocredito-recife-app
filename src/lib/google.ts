import { createRemoteJWKSet, jwtVerify, type JWTPayload, type JWTVerifyGetKey } from "jose";
import { codeChallengeFor, randomToken } from "./govbr";
import type { VerifiedGoogleIdentity } from "./signin";

/**
 * Entrar com Google (OpenID Connect, código de autorização + PKCE).
 * Só aparece quando as três variáveis GOOGLE_* estão definidas.
 */

export interface GoogleConfig {
  clientId: string;
  clientSecret: string;
  /** Precisa ser idêntico ao cadastrado no Google Cloud: https://SEU-SITE/api/auth/google/callback */
  redirectUri: string;
}

export const GOOGLE_FLOW_COOKIE = "google_flow";
export const GOOGLE_FLOW_COOKIE_PATH = "/api/auth/google";

const AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs";
const ISSUERS = ["https://accounts.google.com", "accounts.google.com"];

export function getGoogleConfig(env: Record<string, string | undefined> = process.env): GoogleConfig | null {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI } = env;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REDIRECT_URI) return null;
  return { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET, redirectUri: GOOGLE_REDIRECT_URI };
}

export function buildGoogleAuthorizeRequest(config: GoogleConfig) {
  const state = randomToken(16);
  const nonce = randomToken(16);
  const codeVerifier = randomToken(48);
  const params = new URLSearchParams({
    response_type: "code",
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    scope: "openid email profile",
    state,
    nonce,
    code_challenge: codeChallengeFor(codeVerifier),
    code_challenge_method: "S256",
    // Mostra a escolha de conta: em aparelho compartilhado, ninguém entra na conta errada sem perceber.
    prompt: "select_account",
  });
  return { url: `${AUTHORIZE_URL}?${params.toString()}`, state, nonce, codeVerifier };
}

export async function exchangeGoogleCode(
  config: GoogleConfig,
  code: string,
  codeVerifier: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  const response = await fetchImpl(TOKEN_URL, {
    method: "POST",
    signal: AbortSignal.timeout(10_000),
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: config.redirectUri,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code_verifier: codeVerifier,
    }),
  });
  if (!response.ok) throw new Error(`Google recusou a troca do código (${response.status})`);
  const data = (await response.json()) as { id_token?: string };
  if (!data.id_token) throw new Error("resposta do Google sem id_token");
  return data.id_token;
}

interface GoogleClaims extends JWTPayload {
  email?: string;
  email_verified?: boolean;
  name?: string;
  nonce?: string;
}

let remoteKeys: JWTVerifyGetKey | undefined;

/** Valida assinatura, emissor, público, validade, nonce e a confirmação do e-mail. */
export async function verifyGoogleIdToken(
  config: GoogleConfig,
  idToken: string,
  expectedNonce: string,
  keys?: JWTVerifyGetKey,
): Promise<VerifiedGoogleIdentity> {
  const resolver = keys ?? (remoteKeys ??= createRemoteJWKSet(new URL(JWKS_URL)));
  const { payload } = await jwtVerify<GoogleClaims>(idToken, resolver, {
    issuer: ISSUERS,
    audience: config.clientId,
    algorithms: ["RS256"],
  });
  if (payload.nonce !== expectedNonce) throw new Error("nonce inválido");
  if (!payload.sub) throw new Error("ID token sem identificador");
  if (!payload.email || payload.email_verified !== true) throw new Error("e-mail não confirmado pelo Google");
  return { sub: payload.sub, email: payload.email, emailVerified: true, name: payload.name ?? "" };
}

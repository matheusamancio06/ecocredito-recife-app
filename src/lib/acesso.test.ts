// Peças puras do acesso: senha, validação do token do Google e destino seguro.
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from "jose";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { buildGoogleAuthorizeRequest, exchangeGoogleCode, getGoogleConfig, verifyGoogleIdToken } from "./google";
import { codeChallengeFor } from "./govbr";
import { GOOGLE_PROOF_SECONDS, hasGoogleProof, issueGoogleProof } from "./google-proof";
import { signPayload } from "./signed";
import { hashPassword, passwordProblem, verifyPassword } from "./password";
import { safeDestination } from "./redirects";

const CONFIG = {
  clientId: "eco.apps.googleusercontent.com",
  clientSecret: "segredo",
  redirectUri: "https://exemplo.app/api/auth/google/callback",
};

describe("senha", () => {
  it("confere a certa, recusa a errada e usa um sal novo a cada vez", async () => {
    const first = await hashPassword("uma frase bem longa");
    const second = await hashPassword("uma frase bem longa");
    expect(first).not.toBe(second);
    expect(await verifyPassword("uma frase bem longa", first)).toBe(true);
    expect(await verifyPassword("uma frase bem longa!", first)).toBe(false);
  });

  it("não aceita um valor guardado em formato estranho", async () => {
    for (const stored of ["", "texto", "md5$abc", "scrypt$1$1$1$$"]) {
      expect(await verifyPassword("qualquer coisa", stored)).toBe(false);
    }
  });

  it("explica por que uma senha não serve", () => {
    expect(passwordProblem("curta")).toMatch(/pelo menos/);
    expect(passwordProblem("a".repeat(200))).toMatch(/no máximo/);
    expect(passwordProblem("aaaaaaaaaaaa")).toMatch(/adivinhar/);
    expect(passwordProblem("Senha123456")).toMatch(/adivinhar/);
    expect(passwordProblem("mariadasilva@x.com", "mariadasilva@x.com")).toMatch(/e-mail/);
    expect(passwordProblem("mariadasilva", "mariadasilva@x.com")).toMatch(/e-mail/);
    expect(passwordProblem("cavalo bateria grampo", "maria@x.com")).toBeNull();
  });
});

describe("Entrar com Google", () => {
  let privateKey: CryptoKey;
  let keys: ReturnType<typeof createLocalJWKSet>;

  beforeAll(async () => {
    const pair = await generateKeyPair("RS256");
    privateKey = pair.privateKey;
    keys = createLocalJWKSet({ keys: [{ ...(await exportJWK(pair.publicKey)), alg: "RS256" }] });
  });

  const token = (claims: Record<string, unknown> = {}, options: { iss?: string; aud?: string; exp?: string } = {}) =>
    new SignJWT({ email: "ana@gmail.com", email_verified: true, name: "Ana", nonce: "n-1", ...claims })
      .setProtectedHeader({ alg: "RS256" })
      .setSubject("123")
      .setIssuer(options.iss ?? "https://accounts.google.com")
      .setAudience(options.aud ?? CONFIG.clientId)
      .setIssuedAt()
      .setExpirationTime(options.exp ?? "5m")
      .sign(privateKey);

  it("só liga com as três variáveis", () => {
    expect(getGoogleConfig({})).toBeNull();
    expect(getGoogleConfig({ GOOGLE_CLIENT_ID: "a", GOOGLE_CLIENT_SECRET: "b" })).toBeNull();
    expect(
      getGoogleConfig({ GOOGLE_CLIENT_ID: "a", GOOGLE_CLIENT_SECRET: "b", GOOGLE_REDIRECT_URI: "c" }),
    ).toEqual({ clientId: "a", clientSecret: "b", redirectUri: "c" });
  });

  it("monta o endereço com PKCE, state e nonce", () => {
    const request = buildGoogleAuthorizeRequest(CONFIG);
    const url = new URL(request.url);
    expect(url.origin + url.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(url.searchParams.get("scope")).toBe("openid email profile");
    expect(url.searchParams.get("state")).toBe(request.state);
    expect(url.searchParams.get("nonce")).toBe(request.nonce);
    expect(url.searchParams.get("code_challenge")).toBe(codeChallengeFor(request.codeVerifier));
    expect(url.search).not.toContain(CONFIG.clientSecret);
  });

  it("troca o código mandando o segredo e o verificador só no corpo", async () => {
    const fake = vi.fn(async () => Response.json({ id_token: "abc" }));
    await expect(exchangeGoogleCode(CONFIG, "codigo", "verificador", fake as unknown as typeof fetch)).resolves.toBe(
      "abc",
    );
    const [url, init] = fake.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://oauth2.googleapis.com/token");
    expect(String(init.body)).toContain("code_verifier=verificador");
    expect(String(init.body)).toContain("client_secret=segredo");
  });

  it("aceita um token válido", async () => {
    await expect(verifyGoogleIdToken(CONFIG, await token(), "n-1", keys)).resolves.toEqual({
      sub: "123",
      email: "ana@gmail.com",
      emailVerified: true,
      name: "Ana",
    });
  });

  it("recusa outro público, outro emissor, token vencido, nonce trocado e e-mail não confirmado", async () => {
    const bad = [
      await token({}, { aud: "outro-app" }),
      await token({}, { iss: "https://golpe.example" }),
      await token({}, { exp: "-1m" }),
      await token({ nonce: "outro" }),
      await token({ email_verified: false }),
      await token({ email_verified: "true" }),
    ];
    for (const idToken of bad) await expect(verifyGoogleIdToken(CONFIG, idToken, "n-1", keys)).rejects.toThrow();
  });

  it("recusa um token assinado por outra chave", async () => {
    const other = await generateKeyPair("RS256");
    const forged = await new SignJWT({ email: "ana@gmail.com", email_verified: true, nonce: "n-1" })
      .setProtectedHeader({ alg: "RS256" })
      .setSubject("123")
      .setIssuer("https://accounts.google.com")
      .setAudience(CONFIG.clientId)
      .setExpirationTime("5m")
      .sign(other.privateKey);
    await expect(verifyGoogleIdToken(CONFIG, forged, "n-1", keys)).rejects.toThrow();
  });
});

describe("prova de entrada recente pelo Google", () => {
  const now = 1_700_000_000_000;

  it("vale só para a própria conta e só dentro do prazo", () => {
    const proof = issueGoogleProof("ana", now);
    expect(hasGoogleProof(proof, "ana", now + 1_000)).toBe(true);
    expect(hasGoogleProof(proof, "bia", now + 1_000)).toBe(false);
    expect(hasGoogleProof(proof, "ana", now + (GOOGLE_PROOF_SECONDS + 1) * 1_000)).toBe(false);
  });

  it("recusa ausente, adulterada e outro valor assinado pelo app", () => {
    const proof = issueGoogleProof("ana", now);
    expect(hasGoogleProof(undefined, "ana", now)).toBe(false);
    expect(hasGoogleProof(`x${proof}`, "ana", now)).toBe(false);
    expect(hasGoogleProof(signPayload({ userId: "ana" }, 600, now), "ana", now)).toBe(false);
  });
});

describe("destino depois do consentimento", () => {
  it("aceita só caminhos do próprio app", () => {
    expect(safeDestination("/reportar", "/x")).toBe("/reportar");
    expect(safeDestination("/carteira?a=1", "/x")).toBe("/carteira?a=1");
    for (const bad of [null, "", "https://golpe.example", "//golpe.example", "/\\golpe.example", "javascript:1", "/a\nb"]) {
      expect(safeDestination(bad, "/x")).toBe("/x");
    }
  });
});

import crypto from "node:crypto";

/**
 * Senhas com scrypt (nativo do Node, sem dependência nova). N=2^15, r=8, p=3 é uma
 * das configurações equivalentes recomendadas pela OWASP e usa cerca de 32 MB por
 * cálculo, o que cabe numa função serverless. Só o resultado é guardado, junto
 * com um sal aleatório e os parâmetros, para dar para endurecê-los no futuro.
 */
const PARAMS = { N: 2 ** 15, r: 8, p: 3 };
const KEY_LENGTH = 32;

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 128;

// Poucas, mas as que aparecem no topo de qualquer vazamento e passam do tamanho mínimo.
const COMMON = new Set([
  "1234567890",
  "12345678910",
  "123456789a",
  "0123456789",
  "9876543210",
  "1q2w3e4r5t",
  "qwertyuiop",
  "password123",
  "password1234",
  "senha12345",
  "senha123456",
  "mudar12345",
  "ecocredito",
  "ecocredito123",
]);

function derive(password: string, salt: Buffer, N: number, r: number, p: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password.normalize("NFKC"), salt, KEY_LENGTH, { N, r, p, maxmem: 256 * N * r }, (error, key) =>
      error ? reject(error) : resolve(key),
    );
  });
}

/** Por que a senha não serve, ou null se serve. Sem regras de "um símbolo e uma maiúscula": o que pesa é o tamanho. */
export function passwordProblem(password: string, email = ""): string | null {
  if (password.length < PASSWORD_MIN) return `A senha precisa ter pelo menos ${PASSWORD_MIN} caracteres.`;
  if (password.length > PASSWORD_MAX) return `A senha pode ter no máximo ${PASSWORD_MAX} caracteres.`;
  const lower = password.toLowerCase();
  const localPart = email.toLowerCase().split("@")[0];
  if (COMMON.has(lower) || /^(.)\1+$/.test(password)) return "Essa senha é fácil de adivinhar. Escolha outra.";
  if (email && (lower === email.toLowerCase() || lower === localPart)) return "A senha não pode ser o seu e-mail.";
  return null;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16);
  const key = await derive(password, salt, PARAMS.N, PARAMS.r, PARAMS.p);
  return ["scrypt", PARAMS.N, PARAMS.r, PARAMS.p, salt.toString("base64url"), key.toString("base64url")].join("$");
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, n, r, p, salt, key] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !key || password.length > PASSWORD_MAX) return false;
  const expected = Buffer.from(key, "base64url");
  const received = await derive(password, Buffer.from(salt, "base64url"), Number(n), Number(r), Number(p));
  return expected.length === received.length && crypto.timingSafeEqual(expected, received);
}

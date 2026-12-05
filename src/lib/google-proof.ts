import { readPayload, signPayload } from "./signed";

/**
 * Prova recente de que a pessoa é dona da conta: ela acabou de entrar pelo Google.
 * Por alguns minutos dá para definir uma senha nova sem informar a antiga, que é o
 * caminho de quem esqueceu a senha (o app não envia e-mail de recuperação).
 *
 * É um valor assinado, amarrado à conta e com validade. Toda sessão nova e toda
 * saída apagam o cookie (ver session.ts); só o retorno do Google o cria.
 */
export const GOOGLE_PROOF_SECONDS = 10 * 60;

const PURPOSE = "nova-senha";

export function issueGoogleProof(userId: string, now = Date.now()): string {
  return signPayload({ userId, purpose: PURPOSE }, GOOGLE_PROOF_SECONDS, now);
}

export function hasGoogleProof(token: string | undefined, userId: string, now = Date.now()): boolean {
  const proof = readPayload<{ userId?: string; purpose?: string }>(token, now);
  return proof?.userId === userId && proof.purpose === PURPOSE;
}

"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { HOME_BY_ROLE, requireUser } from "@/lib/auth";
import { hasGoogleProof } from "@/lib/google-proof";
import { DomainError, findUserById } from "@/lib/repo";
import { GOOGLE_PROOF_COOKIE, createSession, revokeAllSessions } from "@/lib/session";
import { loginWithPassword, registerWithPassword, setPassword } from "@/lib/signin";
import type { ActionState } from "./actions";

const field = (formData: FormData, name: string): string => String(formData.get(name) ?? "");

function toState(error: unknown): ActionState {
  if (error instanceof DomainError) return { error: error.message };
  throw error;
}

/** Endereço de quem pede, para o limite de tentativas. Na Vercel, o cabeçalho é escrito pela própria plataforma. */
async function requestOrigin(): Promise<{ address: string; userAgent: string | null }> {
  const list = await headers();
  const address = list.get("x-forwarded-for")?.split(",")[0]?.trim() || list.get("x-real-ip") || "desconhecido";
  return { address, userAgent: list.get("user-agent") };
}

export async function registerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const origin = await requestOrigin();
  let userId: string;
  try {
    userId = await registerWithPassword(
      {
        name: field(formData, "nome"),
        email: field(formData, "email"),
        password: field(formData, "senha"),
        acceptedPrivacy: formData.get("aceito") === "1",
      },
      origin.address,
    );
  } catch (error) {
    return toState(error);
  }
  await createSession(userId, origin.userAgent);
  redirect(HOME_BY_ROLE.CIDADAO);
}

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const origin = await requestOrigin();
  let userId: string;
  try {
    userId = await loginWithPassword(field(formData, "email"), field(formData, "senha"), origin.address);
  } catch (error) {
    return toState(error);
  }
  await createSession(userId, origin.userAgent);
  const user = await findUserById(userId);
  redirect(user ? HOME_BY_ROLE[user.role] : "/login");
}

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  // Conferido aqui, no servidor: o formulário não tem como afirmar isso por conta própria.
  const proof = (await cookies()).get(GOOGLE_PROOF_COOKIE)?.value;
  try {
    await setPassword(user.id, field(formData, "atual"), field(formData, "nova"), {
      recentGoogleLogin: hasGoogleProof(proof, user.id),
    });
  } catch (error) {
    return toState(error);
  }
  // Trocar a senha derruba os outros aparelhos; este continua, com uma sessão nova.
  await revokeAllSessions(user.id);
  await createSession(user.id, (await requestOrigin()).userAgent);
  return { ok: "Senha salva. Os outros aparelhos foram desconectados." };
}

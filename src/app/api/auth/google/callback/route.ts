import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { needsConsent } from "@/lib/account";
import { HOME_BY_ROLE } from "@/lib/auth";
import {
  GOOGLE_FLOW_COOKIE,
  GOOGLE_FLOW_COOKIE_PATH,
  exchangeGoogleCode,
  getGoogleConfig,
  verifyGoogleIdToken,
} from "@/lib/google";
import { GOOGLE_PROOF_SECONDS, issueGoogleProof } from "@/lib/google-proof";
import { findUserById } from "@/lib/repo";
import { GOOGLE_PROOF_COOKIE, createSession } from "@/lib/session";
import { readPayload } from "@/lib/signed";
import { loginWithGoogle } from "@/lib/signin";

interface Flow {
  state: string;
  nonce: string;
  verifier: string;
}

export async function GET(request: NextRequest) {
  const config = getGoogleConfig();
  if (!config) return new Response("Login com Google não configurado neste ambiente.", { status: 503 });

  const store = await cookies();
  const flow = readPayload<Flow>(store.get(GOOGLE_FLOW_COOKIE)?.value);
  // Apaga no MESMO caminho em que foi criado (delete() sem caminho não remove este cookie).
  store.set(GOOGLE_FLOW_COOKIE, "", { path: GOOGLE_FLOW_COOKIE_PATH, maxAge: 0 });

  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  if (params.get("error") || !code || !flow || flow.state !== params.get("state")) {
    redirect("/login?erro=google");
  }

  let destination: string;
  try {
    const idToken = await exchangeGoogleCode(config, code, flow.verifier);
    const identity = await verifyGoogleIdToken(config, idToken, flow.nonce);
    const userId = await loginWithGoogle(identity);
    await createSession(userId, request.headers.get("user-agent"));
    // Quem acabou de provar a posse pelo Google pode definir uma senha nova sem a antiga.
    store.set(GOOGLE_PROOF_COOKIE, issueGoogleProof(userId), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: GOOGLE_PROOF_SECONDS,
    });
    const user = await findUserById(userId);
    if (!user) throw new Error("conta não encontrada depois do login");
    const home = HOME_BY_ROLE[user.role];
    destination =
      user.role === "CIDADAO" && (await needsConsent(userId))
        ? `/consentimento?destino=${encodeURIComponent(home)}`
        : home;
  } catch (error) {
    console.error("[google] falha no login:", error instanceof Error ? error.message : "erro desconhecido");
    redirect("/login?erro=google");
  }
  redirect(destination);
}

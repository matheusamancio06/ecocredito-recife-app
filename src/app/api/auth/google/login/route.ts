import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { GOOGLE_FLOW_COOKIE, GOOGLE_FLOW_COOKIE_PATH, buildGoogleAuthorizeRequest, getGoogleConfig } from "@/lib/google";
import { signPayload } from "@/lib/signed";

export async function GET() {
  const config = getGoogleConfig();
  if (!config) return new Response("Login com Google não configurado neste ambiente.", { status: 503 });

  const flow = buildGoogleAuthorizeRequest(config);
  const store = await cookies();
  // state, nonce e code_verifier ficam num cookie assinado e de vida curta, lido de volta só no callback.
  store.set(
    GOOGLE_FLOW_COOKIE,
    signPayload({ state: flow.state, nonce: flow.nonce, verifier: flow.codeVerifier }, 600),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: GOOGLE_FLOW_COOKIE_PATH,
      maxAge: 600,
    },
  );
  redirect(flow.url);
}

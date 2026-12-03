import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { loginAsPersona } from "@/app/actions";
import { loginAction } from "@/app/auth-actions";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { GoogleButton } from "@/components/GoogleButton";
import { Card, Field, PageTitle, inputClass } from "@/components/ui";
import { HOME_BY_ROLE, getCurrentUser } from "@/lib/auth";
import { DEMO_MODE } from "@/lib/db";
import { ROLE_LABEL } from "@/lib/domain";
import { isGovBrConfigured } from "@/lib/govbr";
import { getGoogleConfig } from "@/lib/google";
import { PERSONAS } from "@/lib/identity";
import { PASSWORD_MAX } from "@/lib/password";

export const metadata: Metadata = { title: "Entrar" };

const ERRORS: Record<string, string> = {
  google: "Não foi possível entrar com o Google. Tente de novo.",
  govbr:
    "Não foi possível concluir o login com o gov.br. Tente de novo; se persistir, sua conta pode não ter o nível de segurança exigido (prata ou ouro).",
};

export default async function LoginPage(props: PageProps<"/login">) {
  const user = await getCurrentUser();
  if (user) redirect(HOME_BY_ROLE[user.role]);

  const params = await props.searchParams;
  const error = typeof params.erro === "string" ? ERRORS[params.erro] : undefined;
  const google = getGoogleConfig() !== null;
  const govbr = isGovBrConfigured();

  return (
    <div className="mx-auto max-w-md">
      <PageTitle title="Entrar" subtitle="Use a sua conta do EcoCrédito." />

      {error && (
        <p role="alert" className="mb-4 rounded-2xl bg-danger-bg p-4 font-semibold text-danger">
          {error}
        </p>
      )}

      <Card className="space-y-4">
        {google && <GoogleButton>Entrar com Google</GoogleButton>}
        {govbr && (
          <a
            href="/api/auth/govbr/login"
            className="flex min-h-14 w-full items-center justify-center rounded-xl bg-ink px-6 text-lg font-bold text-white hover:opacity-90"
          >
            Entrar com gov.br
          </a>
        )}
        {(google || govbr) && <p className="text-center text-sm font-semibold text-ink-muted">ou com e-mail e senha</p>}

        <ActionForm action={loginAction} className="space-y-4">
          <Field label="E-mail">
            <input name="email" type="email" autoComplete="email" required maxLength={254} className={inputClass} />
          </Field>
          <Field label="Senha">
            <input
              name="senha"
              type="password"
              autoComplete="current-password"
              required
              maxLength={PASSWORD_MAX}
              className={inputClass}
            />
          </Field>
          <SubmitButton className="w-full" pendingText="Entrando…">
            Entrar
          </SubmitButton>
        </ActionForm>

        {google && (
          <p className="text-sm text-ink-muted">
            Esqueceu a senha? Se o seu e-mail é do Google, use <strong>Entrar com Google</strong>. Depois toque no seu
            nome para abrir Minha conta: por 10 minutos dá para criar uma senha nova sem a antiga.
          </p>
        )}
      </Card>

      <p className="mt-4 text-center text-base">
        Ainda não tem conta?{" "}
        <Link href="/cadastro" className="font-bold text-brand-strong underline">
          Criar conta
        </Link>
      </p>

      {DEMO_MODE && (
        <section className="mt-8">
          <h2 className="text-lg font-bold">Ambiente de demonstração</h2>
          <p className="mb-3 text-sm text-ink-muted">
            Personagens fictícios, só para desenvolvimento e testes. No site com contas reais eles não existem.
          </p>
          <ul className="grid gap-3">
            {PERSONAS.map((persona) => (
              <li key={persona.id}>
                <form action={loginAsPersona}>
                  <input type="hidden" name="persona" value={persona.id} />
                  <button
                    type="submit"
                    className="flex w-full flex-col items-start gap-1 rounded-2xl border border-line bg-white p-4 text-left hover:border-brand-strong hover:bg-brand-soft"
                  >
                    <span className="text-xs font-bold uppercase tracking-wide text-brand-strong">
                      {ROLE_LABEL[persona.role]}
                    </span>
                    <span className="text-lg font-bold">{persona.name}</span>
                    <span className="text-sm text-ink-muted">{persona.blurb}</span>
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

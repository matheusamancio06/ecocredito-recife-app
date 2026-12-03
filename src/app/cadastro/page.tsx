import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { registerAction } from "@/app/auth-actions";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { GoogleButton } from "@/components/GoogleButton";
import { Card, Field, PageTitle, inputClass } from "@/components/ui";
import { HOME_BY_ROLE, getCurrentUser } from "@/lib/auth";
import { getGoogleConfig } from "@/lib/google";
import { PASSWORD_MAX, PASSWORD_MIN } from "@/lib/password";

export const metadata: Metadata = { title: "Criar conta" };

export default async function SignupPage() {
  const user = await getCurrentUser();
  if (user) redirect(HOME_BY_ROLE[user.role]);
  const google = getGoogleConfig() !== null;

  return (
    <div className="mx-auto max-w-md">
      <PageTitle title="Criar conta" subtitle="Sua conta começa com saldo zero: o histórico mostra só o que você fizer." />

      <Card className="space-y-4">
        {google && (
          <>
            <GoogleButton>Continuar com Google</GoogleButton>
            <p className="text-center text-sm font-semibold text-ink-muted">ou crie com e-mail e senha</p>
          </>
        )}

        <ActionForm action={registerAction} className="space-y-4">
          <Field label="Seu nome">
            <input name="nome" autoComplete="name" required minLength={2} maxLength={80} className={inputClass} />
          </Field>
          <Field label="E-mail">
            <input name="email" type="email" autoComplete="email" required maxLength={254} className={inputClass} />
          </Field>
          <Field label="Senha" hint={`Pelo menos ${PASSWORD_MIN} caracteres. Uma frase curta funciona bem.`}>
            <input
              name="senha"
              type="password"
              autoComplete="new-password"
              required
              minLength={PASSWORD_MIN}
              maxLength={PASSWORD_MAX}
              className={inputClass}
            />
          </Field>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-4 hover:bg-canvas">
            <input
              type="checkbox"
              name="aceito"
              value="1"
              required
              className="mt-1 size-5 accent-[var(--color-brand-strong)]"
            />
            <span className="text-sm font-semibold">
              Li e aceito o{" "}
              <Link href="/privacidade" className="text-brand-strong underline">
                aviso de privacidade
              </Link>
              .
            </span>
          </label>
          <SubmitButton className="w-full" pendingText="Criando…">
            Criar conta
          </SubmitButton>
        </ActionForm>
      </Card>

      <p className="mt-4 text-center text-base">
        Já tem conta?{" "}
        <Link href="/login" className="font-bold text-brand-strong underline">
          Entrar
        </Link>
      </p>
    </div>
  );
}

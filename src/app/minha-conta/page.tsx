import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { deleteAccountAction, logoutEverywhere } from "@/app/actions";
import { changePasswordAction } from "@/app/auth-actions";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { Card, Field, PageTitle, inputClass } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/domain";
import { formatDateTime } from "@/lib/format";
import { hasGoogleProof } from "@/lib/google-proof";
import { PASSWORD_MAX, PASSWORD_MIN } from "@/lib/password";
import { GOOGLE_PROOF_COOKIE, listSessions } from "@/lib/session";
import { getLoginMethods } from "@/lib/signin";

export const metadata: Metadata = { title: "Minha conta" };

// O nome do navegador é a informação útil para reconhecer o aparelho.
function deviceName(userAgent: string | null): string {
  if (!userAgent) return "Aparelho desconhecido";
  const system = /Android/i.test(userAgent)
    ? "Android"
    : /iPhone|iPad|iOS/i.test(userAgent)
      ? "iPhone ou iPad"
      : /Windows/i.test(userAgent)
        ? "Windows"
        : /Mac OS/i.test(userAgent)
          ? "Mac"
          : /Linux/i.test(userAgent)
            ? "Linux"
            : "Aparelho";
  const browser = /Edg\//.test(userAgent)
    ? "Edge"
    : /Chrome\//.test(userAgent)
      ? "Chrome"
      : /Safari\//.test(userAgent)
        ? "Safari"
        : /Firefox\//.test(userAgent)
          ? "Firefox"
          : "navegador";
  return `${system} · ${browser}`;
}

export default async function AccountPage() {
  const user = await requireUser();
  const [sessions, access] = await Promise.all([listSessions(user.id), getLoginMethods(user.id)]);
  const methods = [access.usesGoogle && "Google", access.hasPassword && "e-mail e senha"].filter(Boolean).join(" e ");
  const justUsedGoogle =
    access.usesGoogle && hasGoogleProof((await cookies()).get(GOOGLE_PROOF_COOKIE)?.value, user.id);
  const asksCurrentPassword = access.hasPassword && !justUsedGoogle;

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title="Minha conta" subtitle="Seus dados, seus acessos e o encerramento da conta." />

      <div className="space-y-5">
        <Card>
          <h2 className="text-lg font-bold">{user.displayName}</h2>
          <p className="text-sm text-ink-muted">{ROLE_LABEL[user.role]}</p>
          {access.email && (
            <dl className="mt-3 space-y-1 text-sm">
              <div>
                <dt className="inline font-semibold">E-mail: </dt>
                <dd className="inline break-all">
                  {access.email} {access.emailVerified ? "(confirmado pelo Google)" : "(não confirmado)"}
                </dd>
              </div>
              <div>
                <dt className="inline font-semibold">Como você entra: </dt>
                <dd className="inline">{methods}</dd>
              </div>
            </dl>
          )}
          <p className="mt-3 text-sm">
            O que o sistema guarda sobre você está no{" "}
            <Link href="/privacidade" className="font-semibold text-brand-strong underline">
              aviso de privacidade
            </Link>
            .
          </p>
        </Card>

        {access.email && (
          <Card>
            <h2 className="text-lg font-bold">{access.hasPassword ? "Trocar a senha" : "Criar uma senha"}</h2>
            <p className="mb-3 text-sm text-ink-muted">
              {!access.hasPassword
                ? "Opcional: com uma senha você também entra sem o botão do Google."
                : justUsedGoogle
                  ? "Você acabou de entrar com o Google: por 10 minutos dá para criar uma senha nova sem informar a antiga. Ao salvar, os outros aparelhos são desconectados."
                  : "Ao salvar, os outros aparelhos são desconectados."}
            </p>
            <ActionForm action={changePasswordAction} className="space-y-3">
              {asksCurrentPassword && (
                <Field label="Senha atual">
                  <input
                    name="atual"
                    type="password"
                    autoComplete="current-password"
                    required
                    maxLength={PASSWORD_MAX}
                    className={inputClass}
                  />
                </Field>
              )}
              <Field label="Senha nova" hint={`Pelo menos ${PASSWORD_MIN} caracteres.`}>
                <input
                  name="nova"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={PASSWORD_MIN}
                  maxLength={PASSWORD_MAX}
                  className={inputClass}
                />
              </Field>
              <SubmitButton variant="secondary" pendingText="Salvando…">
                Salvar senha
              </SubmitButton>
              {asksCurrentPassword && access.usesGoogle && (
                <p className="text-sm text-ink-muted">
                  Esqueceu a senha atual? Saia, entre com o Google e volte aqui em até 10 minutos.
                </p>
              )}
            </ActionForm>
          </Card>
        )}

        <Card>
          <h2 className="text-lg font-bold">Baixar meus dados</h2>
          <p className="mb-3 text-sm text-ink-muted">
            Um arquivo com tudo o que está guardado sobre você: registros de entulho, confirmações, entregas e EcoCoins.
          </p>
          <a
            href="/api/minha-conta/dados"
            download
            className="inline-flex min-h-12 items-center rounded-xl border border-line bg-white px-5 text-base font-bold hover:bg-canvas"
          >
            Baixar arquivo (JSON)
          </a>
        </Card>

        <Card>
          <h2 className="text-lg font-bold">Aparelhos conectados</h2>
          <p className="mb-3 text-sm text-ink-muted">
            Sessões abertas com a sua conta. Encerrar todas desconecta também este aparelho.
          </p>
          <ul className="divide-y divide-line">
            {sessions.map((session) => (
              <li key={session.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div>
                  <p className="font-semibold">
                    {deviceName(session.userAgent)}
                    {session.current && <span className="ml-2 text-xs font-bold text-brand-strong">este aparelho</span>}
                  </p>
                  <p className="text-xs text-ink-muted">Último acesso: {formatDateTime(session.lastSeenAt)}</p>
                </div>
              </li>
            ))}
          </ul>
          <form action={logoutEverywhere} className="mt-4">
            <button
              type="submit"
              className="min-h-12 rounded-xl border border-line px-5 text-base font-bold hover:bg-canvas"
            >
              Encerrar todas as sessões
            </button>
          </form>
        </Card>

        <Card className="border-danger/30">
          <h2 className="text-lg font-bold text-danger">Encerrar minha conta</h2>
          <p className="mb-1 text-sm">
            Nome, e-mail, senha e ligação com o Google são apagados, junto com o saldo de EcoCoins.
          </p>
          <p className="mb-3 text-sm text-ink-muted">
            Os registros de entulho que você fez continuam, sem dono identificado: eles registram um problema em via
            pública e embasam o serviço de coleta. Esta ação não pode ser desfeita.
          </p>
          <ActionForm action={deleteAccountAction}>
            <Field label="Para confirmar, escreva ENCERRAR">
              <input name="confirmacao" autoComplete="off" className={inputClass} />
            </Field>
            <SubmitButton variant="danger" className="mt-3 w-full" pendingText="Encerrando…">
              Encerrar minha conta
            </SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </div>
  );
}

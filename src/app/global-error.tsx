"use client";

import "./globals.css";

/**
 * Falha no próprio esqueleto da página. É o caso do banco fora do ar: o cabeçalho
 * consulta a sessão, então o erro acontece antes de qualquer tela aparecer.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="pt-BR">
      <body className="mx-auto max-w-xl px-4 py-10">
        <title>EcoCrédito Recife · fora do ar</title>
        <h1 className="text-2xl font-extrabold tracking-tight">O EcoCrédito está fora do ar</h1>
        <p className="mt-1 text-base text-ink-muted">
          Não conseguimos carregar o aplicativo agora. Tente de novo em alguns minutos. Seus dados continuam guardados.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          className="mt-5 min-h-12 rounded-xl bg-brand px-6 text-base font-bold text-ink hover:brightness-95"
        >
          Tentar de novo
        </button>
      </body>
    </html>
  );
}

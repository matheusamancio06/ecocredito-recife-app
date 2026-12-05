"use client"; // páginas de erro precisam rodar no navegador

/** Falha inesperada numa tela. Não mostra detalhes técnicos a quem está usando. */
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-extrabold tracking-tight">Algo deu errado</h1>
      <p className="mt-1 text-base text-ink-muted">Não foi possível abrir esta tela agora. Tente de novo em instantes.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-5 min-h-12 rounded-xl bg-brand px-6 text-base font-bold text-ink hover:brightness-95"
      >
        Tentar de novo
      </button>
    </div>
  );
}

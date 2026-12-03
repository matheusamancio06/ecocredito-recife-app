/** Leva à rota que inicia o login. É um link comum: funciona mesmo antes de o JavaScript carregar. */
export function GoogleButton({ children }: { children: string }) {
  return (
    <a
      href="/api/auth/google/login"
      className="flex min-h-14 w-full items-center justify-center rounded-xl border-2 border-ink bg-white px-6 text-lg font-bold text-ink hover:bg-canvas"
    >
      {children}
    </a>
  );
}

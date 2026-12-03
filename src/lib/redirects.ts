/**
 * Só aceita voltar para dentro do próprio app. "//site.com" e "/\site.com" são
 * lidos pelo navegador como outro site, então também são recusados.
 */
export function safeDestination(value: string | null | undefined, fallback: string): string {
  return value && /^\/(?![/\\])[^\\\u0000-\u001f]*$/.test(value) ? value : fallback;
}

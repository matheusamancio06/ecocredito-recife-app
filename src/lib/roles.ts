import { findPointByKind } from "./points";
import type { Role } from "./domain";

export interface RoleGrant {
  role: Role;
  pointId: string | null;
}

const CITIZEN: RoleGrant = { role: "CIDADAO", pointId: null };

const entries = (value: string | undefined): string[] =>
  (value ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

/**
 * Quem é gestão ou operador vem de variáveis de ambiente, que só quem administra a
 * hospedagem altera. Ninguém se promove sozinho pelo app.
 *
 *   GESTOR_EMAILS="maria@gmail.com, joao@gmail.com"
 *   OPERADOR_EMAILS="ana@gmail.com:COOPERATIVA, rui@gmail.com:ECOESTACAO"
 *
 * Só vale para e-mail CONFIRMADO (hoje, pelo Google). Num cadastro por e-mail e
 * senha qualquer pessoa poderia digitar o endereço do gestor e herdar o perfil.
 */
export async function roleForVerifiedEmail(
  email: string,
  env: Record<string, string | undefined> = process.env,
): Promise<RoleGrant> {
  const wanted = email.trim().toLowerCase();
  if (entries(env.GESTOR_EMAILS).includes(wanted)) return { role: "GESTOR", pointId: null };

  for (const entry of entries(env.OPERADOR_EMAILS)) {
    const [address, kind] = entry.split(":").map((part) => part.trim());
    if (address !== wanted) continue;
    if (kind !== "cooperativa" && kind !== "ecoestacao") {
      console.warn("[perfis] OPERADOR_EMAILS: use e-mail:COOPERATIVA ou e-mail:ECOESTACAO");
      return CITIZEN;
    }
    const point = await findPointByKind(kind === "cooperativa" ? "COOPERATIVA" : "ECOESTACAO");
    return point ? { role: "OPERADOR", pointId: point.id } : CITIZEN;
  }
  return CITIZEN;
}

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CapibaExchange } from "@/components/CapibaExchange";
import { Card, PageTitle } from "@/components/ui";
import { WalletQr } from "@/components/WalletQr";
import { CapibaWallet } from "@/components/CapibaWallet";
import { capibaBalance, defaultGateway, listExchanges } from "@/lib/capiba";
import { getBalance, listLedger, listRates } from "@/lib/credits";
import { mustAcceptNotice, requireUser } from "@/lib/auth";
import { formatDateTime, formatNumber } from "@/lib/format";

export const metadata: Metadata = { title: "Reciclar" };

export default async function WalletPage() {
  const user = await requireUser("CIDADAO");
  if (await mustAcceptNotice(user)) redirect("/consentimento?destino=/carteira");
  const [balance, history, rates, exchanges, capibas] = await Promise.all([
    getBalance(user.id),
    listLedger(user.id),
    listRates(),
    listExchanges(user.id),
    capibaBalance(user.id),
  ]);

  return (
    <div className="mx-auto max-w-4xl">
      <PageTitle
        title="Reciclar e acumular EcoCoins"
        subtitle="Leve recicláveis a uma cooperativa ou ecoestação, mostre o QR Code e ganhe EcoCoins pelo peso conferido."
      />

      <div className="grid gap-5 md:grid-cols-2">
        <div className="min-w-0 space-y-5">
          <Card className="text-center">
            <p className="text-sm font-semibold text-ink-muted">Seu saldo</p>
            <p className="text-5xl font-extrabold tracking-tight text-brand-strong">{formatNumber(balance)}</p>
            <p className="text-sm text-ink-muted">EcoCoins</p>
            <p className="mt-3 text-xs text-ink-muted">
              O saldo fica guardado na sua conta. Você pode simular a troca por Moeda Capiba, logo abaixo.
            </p>
          </Card>

          <CapibaExchange balance={balance} available={defaultGateway() !== null} history={exchanges} />

          <CapibaWallet capibas={capibas} />

          <Card>
            <h2 className="mb-3 text-center text-lg font-bold">Código para o operador</h2>
            <WalletQr />
            <p className="mt-4 text-center text-sm">
              <Link href="/onde-descartar?atendente=1" className="font-semibold text-brand-strong underline">
                Ver onde entregar e ganhar EcoCoins
              </Link>
            </p>
          </Card>
        </div>

        <div className="min-w-0 space-y-5">
          <Card>
            <h2 className="mb-1 text-lg font-bold">Extrato</h2>
            <p className="mb-3 text-xs text-ink-muted">Cada entrada e saída que forma o seu saldo.</p>
            {history.length === 0 ? (
              <p className="text-sm text-ink-muted">
                Nada por aqui ainda. O saldo começa em zero e cresce a cada entrega conferida por um operador.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {history.map((item) => (
                  <li key={item.id} className="flex items-start justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="text-sm font-bold">{item.title}</p>
                      <p className="truncate text-xs text-ink-muted">
                        {item.detail ? `${item.detail} · ` : ""}
                        {formatDateTime(item.createdAt)}
                      </p>
                    </div>
                    <p
                      className={`shrink-0 font-extrabold tabular-nums ${item.amount > 0 ? "text-brand-strong" : "text-danger"}`}
                    >
                      {item.amount > 0 ? "+" : "−"}
                      {formatNumber(Math.abs(item.amount))}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <h2 className="mb-1 text-lg font-bold">Quanto vale cada material</h2>
            <p className="mb-3 text-xs text-ink-muted">Tabela de exemplo do protótipo; a Prefeitura define os valores.</p>
            <ul className="divide-y divide-line text-sm">
              {rates.map((r) => (
                <li key={r.material} className="flex justify-between py-2">
                  <span>{r.label}</span>
                  <span className="font-bold tabular-nums">
                    {r.pointsPerUnit} por {r.unit === "L" ? "litro" : "kg"}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

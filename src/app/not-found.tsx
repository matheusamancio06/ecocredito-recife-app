import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Página não encontrada" };

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl">
      <PageTitle title="Página não encontrada" subtitle="O endereço não existe ou o registro não está disponível para você." />
      <Link
        href="/"
        className="inline-flex min-h-12 items-center rounded-xl bg-brand px-6 text-base font-bold text-ink hover:brightness-95"
      >
        Voltar para o início
      </Link>
    </div>
  );
}

"use client";

import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui";

export default function AcessoNegado() {
  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-paper p-4">
      <div
        aria-hidden
        className="absolute inset-0 bg-grid"
        style={{ maskImage: "radial-gradient(ellipse 60% 55% at 50% 45%, #000 15%, transparent 75%)", WebkitMaskImage: "radial-gradient(ellipse 60% 55% at 50% 45%, #000 15%, transparent 75%)" }}
      />
      <div className="relative w-full max-w-md rounded-2xl border border-line bg-surface p-6 sm:p-8 edge-light rise">
        <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-bad-soft text-bad mb-5">
          <ShieldAlert size={18} aria-hidden />
        </span>
        <p className="label-mono text-muted mb-3">403 · Acesso restrito</p>
        <h1 className="font-display font-semibold text-3xl tracking-[-0.035em] leading-tight text-ink mb-3">Acesso Negado</h1>
        <p className="text-sm text-muted leading-relaxed mb-8">
          Você não tem permissões para acessar esta página. Apenas professores e administradores da plataforma estão autorizados a visualizar esta seção.
        </p>

        <div className="flex flex-col gap-3">
          <Button variant="primary" className="w-full" onClick={() => window.history.back()}>
            Voltar para onde eu estava
          </Button>
          <Link href="/dashboard" className="w-full">
            <Button variant="secondary" className="w-full">
              <ArrowLeft size={16} aria-hidden /> Ir para a página inicial
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

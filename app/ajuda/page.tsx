"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Search, SearchX } from "lucide-react";
import { Button, Chip, EmptyState, Input, PageHeader } from "@/components/ui";
import { FAQ, HELP_CATEGORIES, searchFaq, type FaqItem, type HelpCategoryId } from "@/lib/help/faq";

// FEATURE-01: Central de Ajuda. Conteúdo em lib/help/faq.ts; cada pergunta tem âncora (/ajuda#id).

/** Pergunta como nó de uma rede: ao abrir, o fio lateral acende, o "+" vira "×" e a resposta desliza (CSS .faq-item em globals.css). */
function FaqEntry({ item, index, open, onToggle }: { item: FaqItem; index: number; open: boolean; onToggle: (open: boolean) => void }) {
  return (
    <details
      id={item.id}
      open={open}
      onToggle={(e) => onToggle((e.currentTarget as HTMLDetailsElement).open)}
      className="faq-item group scroll-mt-24 rounded-lg border border-line bg-ink/[0.02] transition-[background-color,border-color] duration-300 hover:border-line-strong/70 open:bg-surface open:border-line-strong/70"
    >
      <summary className="flex items-center gap-4 cursor-pointer px-4 sm:px-5 min-h-14 py-3 text-[15px] font-medium text-ink rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal-text">
        <span aria-hidden="true" className="font-mono text-[11px] text-faint tabular-nums transition-colors duration-300 group-open:text-signal-text">{String(index + 1).padStart(2, "0")}</span>
        <span className="flex-1 min-w-0">{item.question}</span>
        <span aria-hidden="true" className="faq-plus text-muted" />
      </summary>
      <div className="faq-answer pl-[3.25rem] pr-4 sm:pr-5 pb-5 flex flex-col gap-2 text-sm text-muted leading-relaxed max-w-[70ch]">
        {item.answer.map((p, i) => <p key={i}>{p}</p>)}
        {item.links && item.links.length > 0 && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
            {item.links.map((l) => (
              <Link key={l.href} href={l.href as Route} className="inline-flex items-center min-h-11 sm:min-h-0 text-xs font-semibold text-ink underline decoration-signal decoration-2 underline-offset-4">
                {l.label} →
              </Link>
            ))}
          </div>
        )}
      </div>
    </details>
  );
}

export default function AjudaPage() {
  const [query, setQuery]       = useState("");
  const [category, setCategory] = useState<HelpCategoryId | "all">("all");
  const [openIds, setOpenIds]   = useState<Set<string>>(new Set());

  // Link direto (/ajuda#excluir-projeto): abre a resposta e rola até ela.
  useEffect(() => {
    const openFromHash = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id || !FAQ.some((f) => f.id === id)) return;
      setQuery(""); setCategory("all");
      setOpenIds((prev) => new Set(prev).add(id));
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
    };
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, []);

  const results = useMemo(() => {
    const found = searchFaq(query);
    return category === "all" ? found : found.filter((f) => f.category === category);
  }, [query, category]);

  const featured  = FAQ.filter((f) => f.featured);
  const searching = query.trim().length > 0 || category !== "all";

  const toggle = (id: string, open: boolean) =>
    setOpenIds((prev) => { const next = new Set(prev); if (open) next.add(id); else next.delete(id); return next; });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
      <PageHeader
        label="Central de Ajuda"
        title="Como podemos ajudar?"
        description="Respostas sobre projetos, publicações, revisões e sua conta."
      />

      <div className="max-w-[72ch]">
        <div className="mb-4">
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Busque por uma dúvida, por exemplo: excluir projeto"
            aria-label="Buscar na Central de Ajuda"
            leftIcon={<Search size={16} aria-hidden />}
          />
        </div>

        <div role="group" aria-label="Filtrar por categoria" className="flex flex-wrap gap-2 mb-6">
          {[{ id: "all" as const, title: "Todas" }, ...HELP_CATEGORIES].map((c) => (
            <Chip key={c.id} active={category === c.id} onClick={() => setCategory(c.id)}>
              {c.title}
            </Chip>
          ))}
        </div>

        <p className="sr-only" aria-live="polite">{searching ? `${results.length} resultado(s)` : ""}</p>

        {!searching && (
          <section aria-labelledby="destaques" className="mb-8">
            <h2 id="destaques" className="label-mono text-muted mb-3">
              Perguntas frequentes
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {featured.map((f, i) => (
                <li key={f.id}>
                  <a href={`#${f.id}`} className="group flex items-center gap-3 h-full min-h-11 px-4 py-3 rounded-lg border border-line bg-ink/[0.03] text-sm font-medium text-ink hover:border-line-strong hover:bg-ink/[0.06] transition-colors duration-200">
                    <span aria-hidden className="label-mono text-faint">{String(i + 1).padStart(2, "0")}</span>
                    <span className="min-w-0">{f.question}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {results.length === 0 ? (
          <EmptyState
            icon={<SearchX size={22} aria-hidden />}
            title="Nenhuma resposta encontrada"
            description="Tente outras palavras ou veja todas as categorias."
            action={
              <Button variant="secondary" onClick={() => { setQuery(""); setCategory("all"); }}>
                Limpar busca
              </Button>
            }
          />
        ) : (
          HELP_CATEGORIES.map((cat) => {
            const items = results.filter((f) => f.category === cat.id);
            if (items.length === 0) return null;
            return (
              <section key={cat.id} aria-labelledby={`cat-${cat.id}`} className="mb-10 pt-6 border-t border-line">
                <h2 id={`cat-${cat.id}`} className="font-display font-semibold text-xl tracking-[-0.02em] text-ink">{cat.title}</h2>
                <p className="text-sm text-muted mb-3">{cat.description}</p>
                <div className="flex flex-col gap-2">
                  {items.map((item, i) => (
                    <FaqEntry key={item.id} item={item} index={i} open={openIds.has(item.id)} onToggle={(o) => toggle(item.id, o)} />
                  ))}
                </div>
              </section>
            );
          })
        )}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { ChevronDown, HelpCircle, Search, SearchX, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { FAQ, HELP_CATEGORIES, searchFaq, type FaqItem, type HelpCategoryId } from "@/lib/help/faq";

// FEATURE-01: Central de Ajuda. Conteúdo em lib/help/faq.ts; cada pergunta tem âncora (/ajuda#id).

function FaqEntry({ item, open, onToggle }: { item: FaqItem; open: boolean; onToggle: (open: boolean) => void }) {
  return (
    <details
      id={item.id}
      open={open}
      onToggle={(e) => onToggle((e.currentTarget as HTMLDetailsElement).open)}
      className="group scroll-mt-24 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl open:shadow-card transition-shadow"
    >
      <summary className="flex items-center justify-between gap-3 cursor-pointer list-none px-4 py-3 text-sm font-semibold text-neutral-800 dark:text-neutral-100 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 [&::-webkit-details-marker]:hidden">
        {item.question}
        <ChevronDown size={16} aria-hidden className="flex-shrink-0 text-neutral-400 transition-transform group-open:rotate-180" />
      </summary>
      <div className="px-4 pb-4 flex flex-col gap-2 text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
        {item.answer.map((p, i) => <p key={i}>{p}</p>)}
        {item.links && item.links.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {item.links.map((l) => (
              <Link key={l.href} href={l.href as Route} className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:text-brand-800 underline-offset-2 hover:underline">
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
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      <header className="mb-6 sm:mb-8">
        <div className="flex items-center gap-2 text-brand-600 dark:text-brand-400 mb-2">
          <HelpCircle size={20} aria-hidden />
          <span className="text-xs font-bold uppercase tracking-wider">Central de Ajuda</span>
        </div>
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-neutral-900 dark:text-neutral-100">Como podemos ajudar?</h1>
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Respostas sobre projetos, publicações, revisões e sua conta.</p>
      </header>

      <div className="relative mb-4">
        <Search size={16} aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Busque por uma dúvida, por exemplo: excluir projeto"
          aria-label="Buscar na Central de Ajuda"
          className="w-full h-11 rounded-xl border border-neutral-300 dark:border-neutral-600 pl-9 pr-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all bg-white dark:bg-neutral-800 dark:text-neutral-100"
        />
      </div>

      <div role="group" aria-label="Filtrar por categoria" className="flex flex-wrap gap-2 mb-6">
        {[{ id: "all" as const, title: "Todas" }, ...HELP_CATEGORIES].map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={category === c.id}
            onClick={() => setCategory(c.id)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
              category === c.id
                ? "bg-brand-600 border-brand-600 text-white"
                : "bg-white dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:border-brand-300",
            )}
          >
            {c.title}
          </button>
        ))}
      </div>

      <p className="sr-only" aria-live="polite">{searching ? `${results.length} resultado(s)` : ""}</p>

      {!searching && (
        <section aria-labelledby="destaques" className="mb-8">
          <h2 id="destaques" className="flex items-center gap-2 font-display font-bold text-neutral-800 dark:text-neutral-200 mb-3">
            <Star size={15} aria-hidden className="text-warning-500" /> Perguntas frequentes
          </h2>
          <ul className="grid sm:grid-cols-2 gap-2">
            {featured.map((f) => (
              <li key={f.id}>
                <a href={`#${f.id}`} className="block h-full px-4 py-3 rounded-xl border border-brand-100 dark:border-brand-900 bg-brand-50/60 dark:bg-brand-950/30 text-sm font-medium text-brand-700 dark:text-brand-300 hover:bg-brand-50 dark:hover:bg-brand-950/60 transition-all">
                  {f.question}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {results.length === 0 ? (
        <div className="text-center py-12 px-4 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-2xl">
          <SearchX size={28} aria-hidden className="mx-auto text-neutral-300 mb-2" />
          <p className="font-semibold text-neutral-700 dark:text-neutral-200">Nenhuma resposta encontrada</p>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">Tente outras palavras ou veja todas as categorias.</p>
          <button type="button" onClick={() => { setQuery(""); setCategory("all"); }} className="mt-4 text-sm font-semibold text-brand-600 hover:text-brand-800">
            Limpar busca
          </button>
        </div>
      ) : (
        HELP_CATEGORIES.map((cat) => {
          const items = results.filter((f) => f.category === cat.id);
          if (items.length === 0) return null;
          return (
            <section key={cat.id} aria-labelledby={`cat-${cat.id}`} className="mb-8">
              <h2 id={`cat-${cat.id}`} className="font-display font-bold text-neutral-800 dark:text-neutral-200">{cat.title}</h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-3">{cat.description}</p>
              <div className="flex flex-col gap-2">
                {items.map((item) => (
                  <FaqEntry key={item.id} item={item} open={openIds.has(item.id)} onToggle={(o) => toggle(item.id, o)} />
                ))}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Entrada única ao entrar na viewport (opacity + translate, 600ms).
 * Usar com parcimônia: cabeçalhos de seção e grades, nunca em todo bloco.
 * `delay` escalona irmãos (ms). Com movimento reduzido o CSS já mostra tudo.
 */
export function Reveal({ children, delay = 0, className, as: Tag = "div" }: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "section" | "li" | "header";
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { el.classList.add("is-in"); io.disconnect(); }
    }, { rootMargin: "0px 0px -10% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag ref={ref as never} className={cn("reveal", className)} style={{ "--d": `${delay}ms` } as React.CSSProperties}>
      {children}
    </Tag>
  );
}

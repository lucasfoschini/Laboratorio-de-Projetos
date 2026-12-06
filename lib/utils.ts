import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const AREA_LABELS: Record<string, string> = {
  controle_sistemas:       "Controle de Sistemas",
  sistemas_mecatronicos:   "Sistemas Mecatrônicos",
  acionamentos_eletricos:  "Acionamentos Elétricos",
  sistemas_inteligentes:   "Sistemas Inteligentes",
  robotica_industrial:     "Robótica Industrial",
  automacao_mecanica:      "Automação de Sist. Mecânicos",
  automacao_eletrica:      "Automação de Sist. Elétricos",
  engenharia_projeto:      "Engenharia de Projeto",
  manufatura_digital:      "Manufatura Digital",
  projeto_computador:      "Projeto Assist. por Computador",
  simulacao_computacional: "Simulação Computacional",
};

export const STATUS_LABELS: Record<string, string> = {
  open:        "Vagas abertas",
  in_progress: "Em andamento",
  closed:      "Encerrado",
  completed:   "Concluído",
};

export const TYPE_LABELS: Record<string, string> = {
  article:      "Artigo",
  report:       "Relatório",
  presentation: "Apresentação",
  thesis:       "Monografia",
};
/** Tags digitadas separadas por ponto ("robótica. sensores. CLP"), regra do dono do produto.
 *  Ponto dentro da palavra (Node.js) não separa; vírgula também é aceita. Remove repetidas. */
export function parseTags(text?: string | null): string[] {
  const seen = new Set<string>();
  return (text ?? "").split(/,|\.(?=\s|$)/).map((t) => t.trim()).filter((t) => {
    const key = t.toLowerCase();
    if (!t || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export const joinTags = (tags: string[]) => tags.join(". ");

/** Data pura da API (ex.: "2026-12-20T00:00:00.000Z"): formata no UTC para não recuar um dia em fuso -03. */
export function fmtPureDate(d: string | Date, opts?: Intl.DateTimeFormatOptions) {
  return new Date(d).toLocaleDateString("pt-BR", { ...opts, timeZone: "UTC" });
}

/** AAAA-MM-DD de hoje no fuso local. */
export function todayLocalISO() {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
}

/** Data pura vencida: só depois do dia (compara AAAA-MM-DD, não o instante). */
export const isPureDateOverdue = (d: string | Date | null | undefined) => {
  const t = d ? new Date(d).getTime() : NaN;
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) < todayLocalISO();
};

/**
 * Anti open-redirect: só caminho do próprio site. Resolve pelo parser de URL do navegador
 * (que descarta TAB/CR/LF, então "/\t/evil.com" vira "//evil.com") e exige a mesma origem.
 */
export function safeRedirect(r: string | null | undefined, fallback = "/dashboard") {
  if (!r || !r.startsWith("/") || /[\u0000-\u001f\\]/.test(r)) return fallback;
  try {
    const u = new URL(r, window.location.origin);
    return u.origin === window.location.origin ? u.pathname + u.search + u.hash : fallback;
  } catch {
    return fallback;
  }
}

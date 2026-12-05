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

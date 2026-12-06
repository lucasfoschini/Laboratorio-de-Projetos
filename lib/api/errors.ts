import { isAxiosError } from "axios";

/** BUG-07: padrão único para transformar falhas da API em mensagens para o usuário.
 *  A API responde `{ message, errors?: { fieldErrors, formErrors } }`, já em português. */

type ApiErrorBody = { message?: unknown; errors?: { fieldErrors?: Record<string, string[]>; formErrors?: string[] } };

function body(err: unknown): ApiErrorBody | undefined {
  return isAxiosError(err) ? (err.response?.data as ApiErrorBody | undefined) : undefined;
}

/** Mensagem segura e acionável. Nunca mostra stack, JSON cru ou texto técnico em inglês. */
export function getErrorMessage(err: unknown, fallback = "Não foi possível concluir a ação. Tente novamente."): string {
  if (!isAxiosError(err)) return fallback;
  if (!err.response) {
    return err.code === "ECONNABORTED"
      ? "O servidor demorou para responder. Tente novamente."
      : "Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.";
  }
  const { status } = err.response;
  const message = body(err)?.message;
  if (status === 429) return typeof message === "string" && message.trim() ? message : "Muitas requisições. Aguarde alguns minutos e tente de novo.";
  if (status === 500) return "Ocorreu um erro inesperado no servidor. Tente novamente em instantes.";
  if (typeof message === "string" && message.trim()) return message;
  if (status === 401) return "Sua sessão expirou. Entre novamente.";
  if (status === 403) return "Você não tem permissão para esta ação.";
  if (status === 404) return "O conteúdo não foi encontrado ou não está mais disponível.";
  if (status >= 500) return "O serviço está indisponível no momento. Tente novamente em instantes.";
  return fallback;
}

/** Erros de validação por campo (`{ abstract: "O resumo deve ter..." }`), para mostrar ao lado do campo. */
export function getFieldErrors(err: unknown): Record<string, string> {
  const fieldErrors = body(err)?.errors?.fieldErrors ?? {};
  const out: Record<string, string> = {};
  for (const [field, msgs] of Object.entries(fieldErrors)) if (msgs?.[0]) out[field] = msgs[0];
  return out;
}

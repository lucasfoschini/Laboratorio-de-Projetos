"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, AlertCircle, Check, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui";
import { AuthShell, PasswordField, rise } from "@/components/auth/AuthShell";
import { PASSWORD_RULES, passwordSchema } from "@/lib/schemas";
import { cn } from "@/lib/utils";

const schema = z.object({
  password:        passwordSchema,
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, { message: "Senhas não coincidem", path: ["confirmPassword"] });

type FormData = z.infer<typeof schema>;

export default function RedefinirSenhaPage() {
  return (
    <Suspense
      fallback={
        <div aria-busy="true" className="min-h-[calc(100vh-64px)] flex items-center justify-center bg-paper">
          <Loader2 aria-hidden className="w-6 h-6 animate-spin text-muted" />
          <span className="sr-only">Carregando…</span>
        </div>
      }
    >
      <RedefinirSenhaContent />
    </Suspense>
  );
}

function RedefinirSenhaContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [done, setDone] = useState(false);
  const [apiError, setApiError] = useState("");

  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const pwd = watch("password") ?? "";

  const onSubmit = async (data: FormData) => {
    try {
      setApiError("");
      const { authApi } = await import("@/lib/api/axios");
      await authApi.resetPassword({ token, password: data.password });
      setDone(true);
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 429) {
        setApiError(err.response.data?.message ?? "Muitas tentativas. Aguarde 15 minutos.");
        return;
      }
      const fieldErrors = err?.response?.data?.errors?.fieldErrors;
      if (fieldErrors?.password) {
        setApiError(fieldErrors.password.join(" | "));
        return;
      }
      const msg = err?.response?.data?.message;
      if (msg === "Token inválido ou expirado.") {
        setApiError("Link expirado ou já utilizado. Solicite um novo link.");
      } else {
        setApiError(msg ?? "Erro ao redefinir senha. O link pode ter expirado.");
      }
    }
  };

  if (!token) {
    return (
      <AuthShell>
        <div className="rise">
          <p className="label-mono text-muted mb-2">Recuperação de senha</p>
          <h1 className="font-display font-semibold tracking-[-0.03em] text-2xl text-ink mb-2">Link inválido</h1>
          <p className="text-muted text-sm mb-4">Este link de recuperação é inválido ou já expirou.</p>
          <Link href="/auth/esqueci-senha" className="inline-block py-2 font-semibold text-sm text-ink underline decoration-signal decoration-2 underline-offset-4">
            Solicitar novo link
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <div>
        {done ? (
          <div role="status" className="rise">
            <CheckCircle2 size={28} aria-hidden className="text-ok mb-4" />
            <h1 className="font-display font-semibold tracking-[-0.03em] text-2xl text-ink mb-2">Senha redefinida!</h1>
            <p className="text-muted text-sm leading-relaxed mb-6">
              Sua senha foi alterada com sucesso. Agora você pode fazer login.
            </p>
            <Link href="/auth/login" className="inline-flex items-center justify-center h-11 px-6 rounded text-sm font-semibold bg-signal text-on-signal hover:bg-signal/90 transition-colors">
              Ir para login
            </Link>
          </div>
        ) : (
          <>
            <h1 className="font-display font-semibold tracking-[-0.03em] text-2xl text-ink mb-1 rise" style={rise(0)}>Redefinir senha</h1>
            <p className="text-muted text-sm mb-6">Digite sua nova senha abaixo.</p>

            {apiError && (
              <div role="alert" className="flex items-start gap-2 p-3 mb-4 rounded bg-bad-soft text-bad text-sm">
                <AlertCircle size={16} aria-hidden className="flex-shrink-0 mt-0.5" />
                {apiError}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <PasswordField
                  autoComplete="new-password"
                  label="Nova senha"
                  id="nova-senha"
                  placeholder="Mín. 8 caracteres"
                  error={errors.password?.message}
                  reg={register("password")}
                />
                {pwd.length > 0 && (
                  <ul className="mt-1 space-y-1">
                    {PASSWORD_RULES.map((rule) => {
                      const ok = rule.test(pwd);
                      return (
                        <li key={rule.label} className={cn("flex items-center gap-1.5 text-xs", ok ? "text-ok" : "text-muted")}>
                          {ok ? <Check size={12} aria-hidden /> : <X size={12} aria-hidden />}
                          <span className="sr-only">{ok ? "Cumprida: " : "Pendente: "}</span>
                          {rule.label}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <PasswordField
                autoComplete="new-password"
                label="Confirmar nova senha"
                id="confirmar-nova-senha"
                placeholder="Repita a senha"
                toggle={false}
                error={errors.confirmPassword?.message}
                reg={register("confirmPassword")}
              />

              <Button type="submit" size="lg" loading={isSubmitting}>
                {isSubmitting ? "Salvando..." : "Redefinir senha"}
              </Button>
            </form>
          </>
        )}
      </div>
    </AuthShell>
  );
}

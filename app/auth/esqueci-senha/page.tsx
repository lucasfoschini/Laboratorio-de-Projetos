"use client";

import { useState } from "react";
import { getErrorMessage } from "@/lib/api/errors";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Mail, MailCheck, AlertCircle } from "lucide-react";
import { Input, Button } from "@/components/ui";
import { AuthShell, rise } from "@/components/auth/AuthShell";

const schema = z.object({
  email: z.string().email("E-mail inválido"),
});
type FormData = z.infer<typeof schema>;

export default function EsqueciSenhaPage() {
  const [sent, setSent] = useState(false);
  const [apiError, setApiError] = useState("");

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    try {
      setApiError("");
      const { authApi } = await import("@/lib/api/axios");
      await authApi.forgotPassword({ email: data.email.trim().toLowerCase() });
      setSent(true);
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 429) {
        setApiError(err.response.data?.message ?? "Muitas tentativas. Tente novamente mais tarde.");
        return;
      }
      // Falha de rede ou do servidor não é "e-mail enviado" (BUG-07); 4xx mantém a resposta neutra.
      if (!err?.response || status >= 500) {
        setApiError(getErrorMessage(err));
        return;
      }
      setSent(true);
    }
  };

  return (
    <AuthShell>
          <Link href="/auth/login" className="inline-flex items-center gap-1.5 min-h-11 text-sm text-muted hover:text-ink mb-4 transition-colors">
            <ArrowLeft size={15} aria-hidden /> Voltar para login
          </Link>

          {sent ? (
            <div role="status" className="rise">
              <MailCheck size={28} aria-hidden className="text-ok mb-4" />
              <h1 className="font-display font-semibold tracking-[-0.03em] text-2xl text-ink mb-2">E-mail enviado!</h1>
              <p className="text-muted text-sm leading-relaxed mb-6">
                Se o e-mail estiver cadastrado, você receberá um link para redefinir sua senha. Verifique também a pasta de spam.
              </p>
              <Link href="/auth/login" className="inline-block py-2 font-semibold text-sm text-ink underline decoration-signal decoration-2 underline-offset-4">
                Voltar para login
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-8 rise" style={rise(0)}>
                <h1 className="font-display font-semibold tracking-[-0.03em] text-2xl text-ink mb-1">Esqueceu a senha?</h1>
                <p className="text-muted text-sm">
                  Digite seu e-mail e enviaremos um link para redefinir sua senha.
                </p>
              </div>

              {apiError && (
                <div role="alert" className="flex items-start gap-2 p-3 mb-4 rounded bg-bad-soft text-bad text-sm">
                  <AlertCircle size={16} aria-hidden className="flex-shrink-0 mt-0.5" />
                  {apiError}
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 rise" style={rise(80)}>
                <Input
                  label="E-mail institucional"
                  type="email"
                  autoComplete="email"
                  placeholder="voce@universidade.edu.br"
                  leftIcon={<Mail size={15} />}
                  error={errors.email?.message}
                  {...register("email")}
                />

                <Button type="submit" size="lg" loading={isSubmitting}>
                  {isSubmitting ? "Enviando..." : "Enviar link de recuperação"}
                </Button>
              </form>

              <p className="text-center text-sm text-muted mt-6">
                Lembrou a senha?{" "}
                <Link href="/auth/login" className="font-semibold text-ink underline decoration-signal decoration-2 underline-offset-4">
                  Entrar
                </Link>
              </p>
            </>
          )}
    </AuthShell>
  );
}

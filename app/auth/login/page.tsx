"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, AlertCircle } from "lucide-react";
import { Input, Button } from "@/components/ui";
import { AuthShell, PasswordField, rise } from "@/components/auth/AuthShell";
import { loginSchema, type LoginSchema } from "@/lib/schemas";
import { useAuth } from "@/contexts/auth";
import { safeRedirect } from "@/lib/utils";

export default function LoginPage() {
  const [apiError, setApiError] = useState("");
  const { login } = useAuth();

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginSchema>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginSchema) => {
    try {
      setApiError("");
      await login(data.email.trim().toLowerCase(), data.password);
      window.location.href = safeRedirect(new URLSearchParams(window.location.search).get("redirect"));
    } catch (err: any) {
      const status = err?.response?.status;
      const body   = err?.response?.data;

      if (status === 429) {
        const msg = body?.message ?? "Muitas tentativas. Tente novamente em 15 minutos.";
        setApiError(msg);
        return;
      }

      const msg = body?.message === "Invalid credentials" || body?.message === "Credenciais inválidas"
        ? "E-mail ou senha incorretos. Verifique e tente novamente."
        : (body?.message ?? "Erro ao fazer login. Tente novamente.");

      setApiError(msg);
    }
  };

  return (
    <AuthShell>
          <div className="mb-8 rise" style={rise(0)}>
            <h1 className="font-display font-semibold tracking-[-0.03em] text-2xl text-ink mb-1">Bem-vindo de volta</h1>
            <p className="text-muted text-sm">Entre na sua conta para continuar</p>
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

            <PasswordField
              label="Senha"
              id="senha"
              autoComplete="current-password"
              placeholder="••••••••"
              error={errors.password?.message}
              reg={register("password")}
            />

            <div className="flex justify-end">
              <Link href="/auth/esqueci-senha" className="text-sm font-medium text-ink underline decoration-signal decoration-2 underline-offset-4 py-2">
                Esqueceu a senha?
              </Link>
            </div>

            <Button type="submit" size="lg" loading={isSubmitting}>
              {isSubmitting ? "Entrando..." : "Entrar"}
            </Button>
          </form>

          <p className="text-center text-sm text-muted mt-6 rise" style={rise(160)}>
            Não tem conta?{" "}
            <Link href="/auth/register" className="font-semibold text-ink underline decoration-signal decoration-2 underline-offset-4">
              Cadastre-se
            </Link>
          </p>
    </AuthShell>
  );
}

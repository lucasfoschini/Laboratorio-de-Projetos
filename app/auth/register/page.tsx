"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, User, Building, AlertCircle, BookOpen, Check, X, GraduationCap, Presentation } from "lucide-react";
import { Input, Button } from "@/components/ui";
import { AuthShell, PasswordField, rise } from "@/components/auth/AuthShell";
import { registerSchema, type RegisterSchema, PASSWORD_RULES } from "@/lib/schemas";
import { useAuth } from "@/contexts/auth";
import { cn } from "@/lib/utils";

export default function RegisterPage() {
  const [apiError, setApiError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const { register: registerUser } = useAuth();

  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<RegisterSchema>({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: "student" },
  });

  const role = watch("role");
  const pwd  = watch("password") ?? "";

  const onSubmit = async (data: RegisterSchema) => {
    try {
      setApiError("");
      setFieldErrors({});
      await registerUser({
        name:        data.name,
        email:       data.email.trim().toLowerCase(),
        password:    data.password,
        role:        data.role === "professor" ? "PROFESSOR" : "ALUNO",
        institution: data.institution,
        department:  data.department || undefined,
      });
      window.location.href = "/dashboard";
    } catch (err: any) {
      const status = err?.response?.status;
      const body   = err?.response?.data;

      if (status === 429) {
        setApiError(body?.message ?? "Muitas tentativas. Tente novamente mais tarde.");
        return;
      }
      if (status === 413) {
        setApiError("Os dados enviados são grandes demais. Reduza o tamanho dos campos.");
        return;
      }

      // Field-level validation errors from backend
      if (body?.errors?.fieldErrors) {
        setFieldErrors(body.errors.fieldErrors);
      }

      const msg = body?.message ?? "Erro ao criar conta.";
      setApiError(msg === "E-mail já cadastrado" ? "Este e-mail já está em uso." : msg);
    }
  };

  return (
    <AuthShell>
          <div className="mb-8 rise" style={rise(0)}>
            <h1 className="font-display font-semibold tracking-[-0.03em] text-2xl text-ink mb-1">Criar conta</h1>
            <p className="text-muted text-sm">Preencha os dados para começar</p>
          </div>

          {/* Seletor de perfil */}
          <fieldset className="mb-6 rise" style={rise(60)}>
            <legend className="label-mono text-muted mb-2">Como você vai usar o LEXA?</legend>
            {/* Dois "nós" de perfil: o escolhido acende (borda fósforo, ícone e marcador vivos). */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: "student", label: "Sou Aluno", desc: "Participe de projetos e acompanhe o que sai deles.", Icon: GraduationCap },
                { value: "professor", label: "Sou Professor", desc: "Crie e coordene projetos e revise publicações.", Icon: Presentation },
              ].map(({ value, label, desc, Icon }) => {
                const on = role === value;
                return (
                  <label
                    key={value}
                    className={cn(
                      "group relative flex flex-col gap-3 p-4 rounded-lg border cursor-pointer select-none transition-[border-color,background-color,box-shadow,transform] duration-300 ease-out",
                      "focus-within:ring-2 focus-within:ring-signal-text focus-within:ring-offset-2 focus-within:ring-offset-paper active:scale-[0.98]",
                      on ? "border-signal bg-signal/[0.06] shadow-[0_0_0_1px_rgb(var(--glow)/0.35),0_10px_30px_-12px_rgb(var(--glow)/0.45)]" : "border-line bg-ink/[0.02] hover:border-line-strong/70 hover:bg-ink/[0.04]",
                    )}
                  >
                    <input type="radio" value={value} className="sr-only" {...register("role")} />
                    <span className="flex items-center justify-between">
                      <span className={cn("grid place-items-center w-9 h-9 rounded-full border transition-colors duration-300", on ? "border-signal bg-signal text-on-signal" : "border-line text-muted group-hover:text-ink")}>
                        <Icon size={17} aria-hidden="true" />
                      </span>
                      <span aria-hidden="true" className={cn("grid place-items-center w-4 h-4 rounded-full border transition-colors duration-300", on ? "border-signal" : "border-line-strong/70")}>
                        <span className={cn("w-2 h-2 rounded-full bg-signal transition-transform duration-300 ease-out", on ? "scale-100 animate-pulse-dot" : "scale-0")} />
                      </span>
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-ink">{label}</span>
                      <span className="block mt-0.5 text-xs leading-snug text-muted">{desc}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {apiError && (
            <div role="alert" className="flex items-start gap-2 p-3 mb-4 rounded bg-bad-soft text-bad text-sm">
              <AlertCircle size={16} aria-hidden className="flex-shrink-0 mt-0.5" />
              {apiError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 rise" style={rise(120)}>
            <Input
              label="Nome completo"
              type="text"
              autoComplete="name"
              placeholder="Seu nome"
              leftIcon={<User size={15} />}
              error={errors.name?.message || fieldErrors.name?.[0]}
              {...register("name")}
            />

            <Input
              label="E-mail institucional"
              type="email"
              autoComplete="email"
              placeholder="voce@universidade.edu.br"
              leftIcon={<Mail size={15} />}
              hint="Seu e-mail aparece no seu perfil público, visível a qualquer visitante, para contato."
              error={errors.email?.message || fieldErrors.email?.[0]}
              {...register("email")}
            />

            <Input
              label="Instituição"
              type="text"
              autoComplete="organization"
              placeholder="Ex: UNICAMP, USP, UFMG..."
              leftIcon={<Building size={15} />}
              error={errors.institution?.message}
              {...register("institution")}
            />

            <Input
              label="Departamento / Curso"
              type="text"
              placeholder={role === "professor" ? "Ex: Departamento de Computação" : "Ex: Engenharia de Computação"}
              leftIcon={<BookOpen size={15} />}
              error={errors.department?.message}
              {...register("department")}
            />

            <div className="flex flex-col gap-1.5">
              <PasswordField
                label="Senha"
                id="senha"
                autoComplete="new-password"
                placeholder="Mín. 8 caracteres"
                error={errors.password?.message}
                reg={register("password")}
              />
              {fieldErrors.password && fieldErrors.password.map((e, i) => <p key={i} className="text-xs text-bad">{e}</p>)}
              {/* Real-time password rules feedback */}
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
              label="Confirmar senha"
              id="confirmar-senha"
              autoComplete="new-password"
              placeholder="Repita a senha"
              error={errors.confirmPassword?.message}
              reg={register("confirmPassword")}
            />

            <Button type="submit" size="lg" loading={isSubmitting}>
              {isSubmitting ? "Criando conta..." : "Criar conta"}
            </Button>
          </form>

          <p className="text-center text-sm text-muted mt-6 rise" style={rise(180)}>
            Já tem conta?{" "}
            <Link href="/auth/login" className="font-semibold text-ink underline decoration-signal decoration-2 underline-offset-4">
              Entrar
            </Link>
          </p>
    </AuthShell>
  );
}

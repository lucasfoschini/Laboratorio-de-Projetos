import { z } from "zod";

export const loginSchema = z.object({
  email:    z.string().email("Informe um e-mail válido."),
  password: z.string().min(1, "Informe a senha."),
});

export const passwordSchema = z
  .string()
  .min(8, "A senha deve ter pelo menos 8 caracteres.")
  .max(128, "A senha deve ter no máximo 128 caracteres.")
  .regex(/[a-z]/, "A senha deve ter pelo menos 1 letra minúscula.")
  .regex(/[A-Z]/, "A senha deve ter pelo menos 1 letra maiúscula.")
  .regex(/[0-9]/, "A senha deve ter pelo menos 1 número.");

export const PASSWORD_RULES = [
  { label: "Mínimo 8 caracteres",           test: (v: string) => v.length >= 8 },
  { label: "Máximo 128 caracteres",          test: (v: string) => v.length <= 128 },
  { label: "Pelo menos 1 letra minúscula",  test: (v: string) => /[a-z]/.test(v) },
  { label: "Pelo menos 1 letra maiúscula",  test: (v: string) => /[A-Z]/.test(v) },
  { label: "Pelo menos 1 número",            test: (v: string) => /[0-9]/.test(v) },
];

export const registerSchema = z.object({
  name:            z.string().trim().min(3, "O nome deve ter pelo menos 3 caracteres."),
  email:           z.string().email("Informe um e-mail válido."),
  password:        passwordSchema,
  confirmPassword: z.string(),
  role:            z.enum(["student", "professor"]),
  institution:     z.string().min(2, "Informe a instituição"),
  department:      z.string().optional(),
}).refine((d) => d.password === d.confirmPassword, { message: "As senhas não coincidem.", path: ["confirmPassword"] });

export const projectSchema = z.object({
  title:               z.string().trim().min(5, "O título deve ter pelo menos 5 caracteres.").max(120, "O título deve ter no máximo 120 caracteres."),
  description:         z.string().trim().min(20, "A descrição deve ter pelo menos 20 caracteres."),
  area:                z.string().min(1, "Selecione pelo menos uma área"),
  category:            z.string().optional(),
  status:              z.enum(["ABERTO","EM_ANDAMENTO","FINALIZADO"]).optional(),
  vacancies:           z.coerce.number({ invalid_type_error: "Informe o número de vagas." }).int("Use um número inteiro de vagas.").min(1, "O projeto precisa de pelo menos 1 vaga.").max(100, "O máximo é 100 vagas."),
  startDate:           z.string().optional(),
  endDate:             z.string().optional(),
  applicationDeadline: z.string().optional(),
  tags:                z.string().optional(),
  tempo:               z.string().optional(),
  custo:               z.coerce.number().nonnegative().optional(),
  escopo:              z.string().optional(),
  contactEmail:        z.string().email("Informe um e-mail de contato válido.").optional().or(z.literal("")),
  contactInfo:         z.string().optional(),
});

export type LoginSchema    = z.infer<typeof loginSchema>;
export type RegisterSchema = z.infer<typeof registerSchema>;
// BUG-06: na criação a API exige tempo (mín. 1) e escopo (mín. 5); o formulário avisa antes de enviar.
export const projectCreateSchema = projectSchema.extend({
  tempo:  z.string().trim().min(1, "Informe a duração estimada."),
  escopo: z.string().trim().min(5, "O escopo detalhado deve ter pelo menos 5 caracteres."),
});

export type ProjectSchema  = z.infer<typeof projectSchema>;

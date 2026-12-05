"use client";

import { useEffect, useState } from "react";
import { getErrorMessage } from "@/lib/api/errors";
import NextImage from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, User, Mail, Building2, GraduationCap } from "lucide-react";
import Link from "next/link";
import { Badge, Button, Card, DataList, Input, PageHeader, Skeleton, Textarea } from "@/components/ui";
import { ImageUpload } from "@/components/ui/ImageUpload";
import { useAuth } from "@/contexts/auth";
import { usersApi } from "@/lib/api/axios";

const roleLabelMap: Record<string, string> = {
  student: "Aluno",
  professor: "Professor",
  admin: "Administrador",
};

export default function PerfilPage() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [institution, setInstitution] = useState("");
  const [department, setDepartment] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setEmail(user.email || "");
      setInstitution(user.institution || "");
      setDepartment(user.department || "");
      setBio(user.bio || "");
      setAvatarUrl(user.avatar || "");
    }
  }, [user]);

  if (authLoading) {
    return (
      <main aria-busy="true" className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
        <span className="sr-only">Carregando…</span>
        <Skeleton className="h-10 w-72 mb-8" />
        <Skeleton className="h-32 w-full mb-6" />
        <Skeleton className="h-96 w-full" />
      </main>
    );
  }

  if (!user) {
    router.push("/auth/login");
    return null;
  }

  const initials = user.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const bioMax = 500;

  const handleSave = async () => {
    // Frontend validation
    if (bio.length > bioMax) {
      setMsg({ type: "error", text: `A bio deve ter no máximo ${bioMax} caracteres.` });
      return;
    }

    setSaving(true);
    setMsg(null);
    try {
      await usersApi.updateMe({ name, institution, department, bio, avatar: avatarUrl || null });
      // Update local storage so Navbar reflects changes
      const stored = localStorage.getItem("@labativo:user");
      if (stored) {
        const parsed = JSON.parse(stored);
        const updated = { ...parsed, name, institution, department, bio, avatar: avatarUrl || null };
        localStorage.setItem("@labativo:user", JSON.stringify(updated));
      }
      setMsg({ type: "success", text: "Perfil atualizado com sucesso!" });
    } catch (err: any) {
      const fieldErrors = err?.response?.data?.errors?.fieldErrors;
      if (fieldErrors) {
        const msgs: string[] = [];
        if (fieldErrors.name) msgs.push(`Nome: ${fieldErrors.name.join(", ")}`);
        if (fieldErrors.bio) msgs.push(`Bio: ${fieldErrors.bio.join(", ")}`);
        if (fieldErrors.avatar) msgs.push(`Avatar: ${fieldErrors.avatar.join(", ")}`);
        if (fieldErrors.institution) msgs.push(`Instituição: ${fieldErrors.institution.join(", ")}`);
        if (fieldErrors.department) msgs.push(`Departamento: ${fieldErrors.department.join(", ")}`);
        if (msgs.length) {
          setMsg({ type: "error", text: msgs.join(" | ") });
        } else {
          setMsg({ type: "error", text: getErrorMessage(err, "Erro ao salvar alterações.") });
        }
      } else {
        const detail = getErrorMessage(err, "Erro ao salvar alterações.");
        setMsg({ type: "error", text: detail });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 min-h-11 sm:min-h-0 mb-4 text-sm text-muted hover:text-ink transition-colors"
      >
        <ArrowLeft size={14} aria-hidden="true" /> Voltar ao painel
      </Link>

      <PageHeader label="CONTA" title="Configurações do Perfil" />

      {/* Ficha: avatar + papel + dados */}
      <Card className="flex flex-col sm:flex-row gap-5 p-5 mb-8">
        {avatarUrl ? (
          <NextImage src={avatarUrl} alt={user.name} width={96} height={96} className="w-24 h-24 rounded-2xl object-cover ring-1 ring-line shrink-0" loading="lazy" />
        ) : (
          <div aria-hidden="true" className="w-24 h-24 rounded-2xl bg-sunken ring-1 ring-line flex items-center justify-center shrink-0">
            <span className="font-display font-bold text-3xl text-ink">{initials}</span>
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap mb-3">
            <p className="font-display font-semibold text-2xl tracking-[-0.03em] text-ink break-words">{user.name}</p>
            <Badge variant={user.role === "professor" ? "brand" : "neutral"}>{roleLabelMap[user.role] ?? user.role}</Badge>
          </div>
          <DataList
            cols={3}
            items={[
              { label: "Membro desde", value: new Date(user.createdAt).toLocaleDateString("pt-BR") },
              { label: "Instituição", value: user.institution || null },
              { label: "Departamento", value: user.department || null },
            ]}
          />
        </div>
      </Card>

      {/* Formulário */}
      <Card className="p-5 sm:p-6 space-y-5">
        <h2 className="font-display font-semibold text-base tracking-[-0.01em] text-ink pb-3 border-b border-line">Informações Pessoais</h2>

        <Input
          label="Nome completo"
          leftIcon={<User size={16} />}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <Input
          label="E-mail"
          leftIcon={<Mail size={16} />}
          value={email}
          disabled
          hint="O e-mail não pode ser alterado. Ele aparece no seu perfil público, visível a qualquer visitante, para contato."
        />

        <Input
          label="Instituição"
          leftIcon={<Building2 size={16} />}
          value={institution}
          onChange={(e) => setInstitution(e.target.value)}
          placeholder="Ex: Universidade Federal..."
        />

        <Input
          label="Departamento"
          leftIcon={<GraduationCap size={16} />}
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          placeholder="Ex: Ciência da Computação"
        />

        <ImageUpload
          label="Foto de perfil"
          value={avatarUrl}
          onChange={setAvatarUrl}
          shape="square"
          previewSize={72}
          hint="Faça upload ou cole uma URL de imagem."
        />

        <div className="flex flex-col gap-1.5">
          <Textarea
            label="Bio"
            id="perfil-bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={3}
            maxLength={bioMax}
            placeholder="Conte um pouco sobre você..."
          />
          <span className={`font-mono text-xs text-right ${bio.length > bioMax * 0.9 ? "text-bad" : "text-muted"}`}>
            {bio.length}/{bioMax}
          </span>
        </div>

        {msg && (
          <div
            role={msg.type === "error" ? "alert" : "status"}
            className={`text-sm font-medium px-4 py-2.5 rounded-lg border ${msg.type === "success" ? "bg-ok-soft text-ok border-ok/30" : "bg-bad-soft text-bad border-bad/30"}`}
          >
            {msg.text}
          </div>
        )}

        <div className="flex justify-end pt-4 border-t border-line">
          <Button onClick={handleSave} loading={saving} className="gap-2">
            <Save size={15} /> Salvar Alterações
          </Button>
        </div>
      </Card>
    </main>
  );
}

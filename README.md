# 🔬 Laboratório Ativo — Frontend

Interface web da plataforma **Laboratório Ativo**, uma plataforma acadêmica para gestão, descoberta e acompanhamento de projetos de extensão universitária.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS · TanStack Query v5 · Axios · React Hook Form · Zod

Documentação do sistema (arquitetura, rotas da API, regras de negócio, decisões): pasta `docs/` do [repositório da API](https://github.com/lucasfoschini/API-Laboratorio-de-Projetos-de-Extensao).

---

## 🔗 Repositórios do Projeto

| Repositório | Descrição | Deploy |
|---|---|---|
| [Laboratorio-de-Projetos](https://github.com/lucasfoschini/Laboratorio-de-Projetos) | Este repositório — Frontend Next.js | [Vercel](https://lexatec.vercel.app) |
| [API-Laboratorio-de-Projetos-de-Extensao](https://github.com/lucasfoschini/API-Laboratorio-de-Projetos-de-Extensao) | Backend REST API | [Render](https://render.com) |

---

## 🚀 Início Rápido

```bash
cp .env.example .env.local   # configurar variável de ambiente
npm install                  # instalar dependências
npm run dev                  # iniciar (http://localhost:3000)
```

---

## ⚙️ Variável de Ambiente

```env
NEXT_PUBLIC_API_URL=https://sua-api.onrender.com
```

Para desenvolvimento local, use a porta em que a API roda (o `.env.example` da API usa 3333; sem a variável, o front assume 3334):

```env
NEXT_PUBLIC_API_URL=http://localhost:3334
```

O navegador chama `/api/*`, e o `next.config.js` reescreve para `NEXT_PUBLIC_API_URL`. Não coloque segredos em variáveis `NEXT_PUBLIC_*`: elas vão para o bundle.

---

## 📄 Páginas

| Rota | Descrição | Auth |
|---|---|---|
| `/` | Home com hero, acesso rápido e projetos em destaque | Pública |
| `/projetos` | Listagem com filtros de status, área e busca | Pública |
| `/projetos/:id` | Detalhes do projeto, posts, membros e sidebar de ações | Pública |
| `/projetos/:id/atividades/:activityId` | Detalhe de uma atividade do projeto | Pública |
| `/projetos/novo` | Criar novo projeto com busca de membros iniciais | ✅ Professor |
| `/projetos/:id/editar` | Editar projeto (somente o criador) | ✅ Professor |
| `/publicacoes` | Publicações com formulário dinâmico por tipo | Pública |
| `/publicacoes/:id` | Detalhes da publicação | Pública |
| `/publicacoes/:id/editar` | Editar publicação | ✅ |
| `/dashboard` | Dashboard com abas: visão geral, projetos, solicitações, acompanhando | ✅ |
| `/perfil` | Editar o próprio perfil | ✅ |
| `/usuarios/:id` | Perfil público de um usuário | Pública |
| `/auth/login` | Login | Pública |
| `/auth/register` | Cadastro | Pública |
| `/auth/esqueci-senha`, `/auth/redefinir-senha` | Recuperação de senha por e-mail | Pública |
| `/acesso-negado` | Aviso de falta de permissão | Pública |

As rotas com ✅ são bloqueadas no `middleware.ts` (sem cookie de sessão → login). Isso é só UX: a autorização real é feita pela API.

---

## 🧩 Funcionalidades

### Projetos
- Listagem com filtros por status, área temática e busca por texto
- Detalhes com posts/atualizações, membros, vagas, dados técnicos (duração, custo, escopo, categoria) e informações do criador
- Indicador de vagas: "X vagas abertas" ou "Vagas esgotadas" com barra de progresso
- Botão "Entrar no grupo" desaparece automaticamente quando as vagas estão cheias
- Criação com busca em tempo real de membros iniciais (debounce 400ms)
- Edição completa incluindo status manual pelo criador

### Publicações
- Formulário dinâmico que muda os campos conforme o tipo selecionado:
  - **Artigo** — título, resumo, autores, projeto, revista, DOI, Zenodo, tags
  - **Relatório Técnico** — tipo (parcial/final/técnico), versão, número, orientador
  - **Apresentação** — evento, data, tipo (oral/pôster/demo), local, carga horária, certificado
  - **TCC / Monografia** — orientador, curso, banca, coorientador, nota, GitHub
- Dropdown de projetos exibe apenas os projetos do próprio usuário
- Aberto para alunos e professores

### Dashboard
- Visão geral com contadores de projetos, solicitações e inscrições
- Gerenciamento de projetos criados e participados
- Aprovação/rejeição de solicitações de entrada
- Lista de projetos acompanhados

### Notificações (sino na navbar)
- **Solicitações pendentes** nos seus projetos
- **Atividade recente** (posts e publicações das últimas 48h) dos projetos que você acompanha
- Badge com contagem total, ícone muda quando há notificações novas
- Atualização em tempo real por SSE (`lib/hooks/useSSE.ts`), com polling de 5 min como fallback

### Acesso rápido (home)
- Cards condicionais: usuário não logado vê "Cadastre-se"; logado vê "Criar projeto"

---

## 📁 Estrutura de Pastas

```
app/                                # uma pasta por rota (tabela "Páginas" acima)
├── layout.tsx                      # Root layout com Navbar e providers
├── error.tsx, loading.tsx          # estados globais
└── <rota>/page.tsx

components/
├── layout/Navbar.tsx               # Navbar responsiva com sino de notificações
├── providers/QueryProvider.tsx     # TanStack Query
├── sections/                       # HeroBanner, QuickAccess, ProjectsPreview (home)
└── ui/
    ├── index.tsx                   # Badge, Button, Input, Avatar, Skeleton...
    ├── ProjectCard.tsx, PublicationCard.tsx
    ├── RichContent.tsx, RichTextarea.tsx   # texto rico sem dangerouslySetInnerHTML
    ├── ImageUpload.tsx             # upload direto ao Cloudinary
    └── UserProfileModal.tsx

lib/
├── api/axios.ts                    # Instância Axios + refresh automático em 401
├── hooks/                          # useQueries (TanStack Query), useSSE, useDebounce
├── adapters.ts                     # conversão de enums da API para a UI
├── schemas.ts                      # Schemas Zod dos formulários
└── utils.ts                        # cn(), label maps (AREA_LABELS, STATUS_LABELS...)

contexts/                           # auth.tsx (sessão), theme.tsx
types/index.ts                      # tipos TypeScript
middleware.ts                       # gating de rotas protegidas (UX)
```

---

## 🔐 Autenticação

- A sessão fica em cookies httpOnly definidos pela API (`labativo_access_token`, `labativo_refresh_token`). O front não lê nem guarda tokens.
- O Axios (`lib/api/axios.ts`) usa `withCredentials` e, no navegador, `baseURL` `/api` (proxy do Next).
- Ao receber `401`, chama `/auth/refresh` automaticamente; as requisições pendentes entram numa fila e são reenviadas após a renovação.

---

## 🎨 Design System

- **Paleta:** cores institucionais `brand` (azul), com variantes para status (`success`, `warning`, `danger`, `neutral`)
- **Tipografia:** Syne (display/títulos) + DM Sans (corpo)
- **Sombras customizadas:** `shadow-card`, `shadow-card-md`
- Configurado em `tailwind.config.ts`

---

## 🤝 Contribuindo

1. Crie uma branch: `git checkout -b feat/nome-da-feature`
2. Faça as alterações e commit: `git commit -m "feat: descrição"`
3. Abra um Pull Request para `main`

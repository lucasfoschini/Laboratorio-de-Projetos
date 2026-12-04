# CLAUDE.md — labex-front

Front do LabEx / Laboratório Ativo. **Em produção (Vercel, `lexatec.vercel.app`).**

A documentação do sistema fica no repositório da API (`../labex-api/docs/`):
- `ARCHITECTURE.md`: mapa, fluxo de auth, dependências.
- `FEATURES.md`: rotas da API, regras de negócio, páginas.
- `BASELINE.md`: achados com IDs (os do front: C3, A7, A9, M8, B4, B5).
- `DECISIONS.md`: decisões já tomadas.

## Stack real

Next.js 16 (App Router; todas as páginas são Client Components) · React 19 · TypeScript · TanStack Query 5 · axios · react-hook-form · Zod 3 · Tailwind 3 · sonner.
Regras comuns aos dois repositórios: `../AGENTS.md`. Referência aprofundada sob demanda (stack genérica; adapte, **não** migre a arquitetura): `../docs/REFERENCIA-ENGENHARIA.md`.

## Comandos

```bash
npm run dev     # http://localhost:3000
npm run build
npx tsc --noEmit
```

`npm run lint` roda `eslint .` (`eslint.config.mjs`); `npm run gate` = lint + typecheck + build. Ainda sem testes automatizados.

## Como o front fala com a API

- Toda chamada passa por `lib/api/axios.ts` com `baseURL` `/api` e `withCredentials`.
- `next.config.js` reescreve `/api/*` para `NEXT_PUBLIC_API_URL` (padrão `http://localhost:3334`).
- Sessão em cookies httpOnly definidos pela API. O front **nunca** guarda token em `localStorage`.
- Em 401, o interceptor chama `/auth/refresh` e reenvia as requisições da fila.
- `middleware.ts` só faz gating de UX (decodifica o JWT sem verificar). Autorização real é da API.
- Notificações em tempo real: `lib/hooks/useSSE.ts`.

## Convenções

- Chamadas de API em `lib/api/`; hooks TanStack Query em `lib/hooks/useQueries.ts`.
- Schemas de formulário em `lib/schemas.ts`; tipos em `types/`.
- Componentes base em `components/ui/index.tsx` (Badge, Button, Input, Avatar, Skeleton…).
- Rótulos de enums da API em `lib/utils.ts` e `lib/adapters.ts`.

## Regras deste projeto

- Cada etapa de alteração precisa de aprovação explícita do Lucas.
- Nunca versione `.env*` (só `.env.example`). Não leia `.env`.
- `NEXT_PUBLIC_*` vai para o bundle: nunca coloque segredo.
- Mudança que depende de contrato da API: confira em `../labex-api/docs/FEATURES.md` e no código da API.
- Commit, push e deploy só com pedido explícito.

# REDESIGN.md — LEXA front

## v2 "Sinapse" (atual, 2026-12-05)

Substitui a direção v1 "Caderno de laboratório" (abaixo, mantida só como histórico; tokens e utilitários da v1 foram trocados).
Pedido do Lucas: reimaginação completa, **futurista editorial** (referência linear.app), motion sutil presente em todas as telas, hero com cérebro 3D em grafo (estilo Obsidian) emitindo ideias, nova logo e paleta. Escopo continua só visual.

- **Metáfora:** a rede de ideias do laboratório. Logo = três nós em "L" + um nó aceso ligado ao vértice (`components/layout/Logo.tsx`, `app/icon.svg`).
- **Cor:** escuro por padrão (`<html class="dark">`; claro via toggle, salvo em `@labativo:theme`). Neutros grafite frios; acento único "fósforo" `#C5F24A` (`signal`) só em ação, foco e sinais vivos. Contraste AA conferido nos dois temas (texto ≥ 4.5:1, borda de campo ≥ 3:1, texto sobre fósforo 15:1).
- **Tipo:** Geist (UI/títulos, tracking negativo), Geist Mono (rótulos `.label-mono`), Instrument Serif itálico só como acento de uma expressão em títulos grandes. Hero mantém **Faster One** (decisão fixa).
- **Utilitários** (`app/globals.css`): `.text-sheen`, `.spotlight` (holofote no ponteiro, listener único em `components/motion/SpotlightTracker.tsx`), `.edge-light`, `.bg-grid` (matriz de pontos), `.reveal`/`.rise`/`.page-in`, `shadow-glow`, `animate-pulse-dot`. Raio: 8px controles, 12px cards.
- **Motion:** entrada escalonada do hero; `Reveal` (IntersectionObserver, uma vez) só em cabeçalhos de seção e primeiros itens de grades; transição curta de página (`app/template.tsx`); hover 150–300ms; fade em painéis abertos por ação. `prefers-reduced-motion` desliga tudo (verificado).
- **Cérebro 3D** (`components/sections/BrainGraph.tsx`): canvas 2D com projeção própria, sem dependência nova; ~540 nós (320 no celular), impulsos percorrendo arestas, ideias (palavras das áreas) saindo da superfície; arrastar gira; pausa fora da tela/aba oculta; DPR ≤ 2; carregado com `next/dynamic` sem SSR; decorativo (`aria-hidden`).

- **Troca de tema "sinapse"** (`contexts/theme.tsx` + `globals.css`): View Transitions; o novo tema se espalha em círculo a partir do botão (700ms) com um anel fósforo na borda da onda (grupo `theme-ring`), o tema antigo recua levemente; transições de cor por elemento ficam desligadas durante a onda (`.theme-switching`); ícone sol/lua gira para dentro. Sem suporte ou com movimento reduzido: troca direta. Inspirado no comportamento do CRM escolar do Lucas, reimaginado.
- **FAQ "sinapse"** (`app/ajuda`, CSS `.faq-item`): `<details>` nativo com altura animada (`interpolate-size` + `::details-content`, Chrome/Edge; nos demais abre direto); fio fósforo lateral cresce, número acende, "+" gira para "×", resposta desliza. Não usar `.spotlight` junto (ambos usam `::before`).
- **Criação em etapas** (`components/ui/Stepper.tsx`: `Stepper` + `StepperNav`): projeto (`app/projetos/novo`, 5 etapas: Identificação, Vagas e prazos, Detalhes técnicos, Contato, Membros) e publicação (`app/publicacoes`, 4 etapas: Tipo, Conteúdo, Vínculos, Revisão). Um formulário só; "Avançar" valida só a etapa atual com as mesmas regras do envio; erro de envio leva à etapa do campo; Enter em input intermediário avança; foco vai ao título da etapa. Edição continua em página única.

---

## v1 "Caderno de laboratório" (histórico)

Status: etapa 2 (spec + fundação). Escopo só visual. Rotas, chamadas de API, regras e funcionalidades não mudam. Nenhuma proposta exige mudança de contrato.
Branch: `redesign/caderno-lab` (a partir de `fix/nova-aba-e-erros`).

Fixos por decisão do Lucas: nome **LEXA**; frase do hero "Laboratório de / Extensão Ativo" em **Faster One** (`components/sections/HeroBanner.tsx`). Logo nova: `components/layout/Logo.tsx` + `app/icon.svg`.

## 0. Implementação da fundação (o que já existe em código)

Papéis da spec e nomes reais das classes Tailwind (valores em `app/globals.css`, claro e escuro; contraste AA conferido):

| Papel na spec | Classe | Uso |
|---|---|---|
| paper | `bg-paper` | fundo da página |
| paper-raised | `bg-surface` | fichas, campos, modais |
| paper-sunken | `bg-sunken` | áreas rebaixadas, skeleton, trilhos |
| ink / muted | `text-ink` / `text-muted` | texto principal / secundário (AA) |
| — | `text-faint` | placeholder e decoração; nunca texto essencial |
| line / line-strong | `border-line` / `border-line-strong` | divisória / borda de campo e hover (≥ 3:1) |
| signal | `bg-signal`, `ring-signal` | CTA primário, foco, ativo |
| signal-ink | `text-on-signal` | texto sobre laranja (igual nos dois temas) |
| signal-text | `text-signal-text` | laranja como texto (AA) |
| success / warning / danger | `ok` / `warn` / `bad` | texto e ícone; `-soft` para o fundo suave |

- Fontes: `font-display` (Space Grotesk), `font-body` (Inter), `font-mono` (IBM Plex Mono). Faster One só no hero.
- Utilitários: `.bg-grid` (papel milimetrado, 8px/40px) e `.label-mono` (rótulo técnico).
- Foco global: `:focus-visible` com contorno `signal` de 2px. `prefers-reduced-motion` global.
- Raio: `rounded` (4px) em chips, campos, botões e fichas; `rounded-lg` (8px) só em modal e popover.
- Tokens legados (`brand`, `neutral`, `success`, `warning`, `danger`) continuam até as páginas migrarem e saem no fim da etapa 3.
- Componentes base de `components/ui/index.tsx` já usam os papéis. As props não mudaram.

---

## 1. Princípios e hierarquia

1. **Calmo por padrão, energia por exceção.** Papel e grafite dominam. A energia vem de dois pontos: o carimbo Faster One do hero e o laranja-sinal.
2. **Dado técnico antes de enfeite.** Área, status, vagas e datas aparecem como par rótulo mono + valor, sempre na mesma ordem e posição.
3. **Um acento, uma função.** O laranja-sinal marca CTA primário, foco e estado ativo. Nunca decora ícones, títulos nem fundos grandes.
4. **Estrutura visível, textura contida.** O grid milimetrado só aparece no hero, no painel do login, em estados vazios e em cabeçalhos de página. Nunca atrás de texto corrido, tabelas ou formulários.
5. **Um sistema, dois temas.** Tudo é feito com papéis de token. Proibido usar `emerald/amber/violet/teal` cru. O dark ("bancada noturna") só troca os valores dos tokens.

- **Áreas de projeto:** a duplicação de `AREA_COLORS` (`ProjectCard.tsx:21`) sai. A área vira rótulo mono com marcador de 8px. **Pendente:** como diferenciar as áreas (ver Pendências).

### Tipografia
- **Display** (Space Grotesk): h1, h2, números grandes e título de ficha.
- **Corpo** (Inter): texto, formulários, botões.
- **Mono** (IBM Plex Mono): rótulos de dado, metadados, contadores, chips, cabeçalhos de tabela, datas. Uppercase, 11–12px. Nunca em texto corrido nem abaixo de 11px.
- **Carimbo** (Faster One): só a frase do hero.
- Escala (desktop/mobile): h1 40/30, h2 28/22, h3 20/18, corpo 16, pequeno 14, mono 12. Corpo nunca abaixo de 14.

### Grid, containers e espaçamento
- Container com largura máxima de ~1200px e padding lateral de 16/24/32. Leitura longa em coluna de ~72ch.
- Base de 4px. Entre blocos: 48/64 no desktop e 32/40 no mobile. Entre cards: 16/24.
- Listas em 1, 2 ou 3 colunas (<640, 640–1023, ≥1024). Dashboard e detalhe com 12 colunas e sidebar de 4.
- Elevação por bordas finas. Sombra só em popover, dropdown, modal e toast.
- Cabeçalho de página padrão: rótulo mono de seção, h1 display, descrição em `muted`, ações à direita no desktop e abaixo no mobile.

---

## 2. Componentes base

`Card` passa a ser usado em todos os cards inline. Variantes novas entram em `components/ui/index.tsx`. Tabs/Chips, BarraDeVagas e Modal podem ter arquivo próprio em `components/ui/`.

Estados de todos: default, hover, focus-visible, active, disabled, loading, erro. Foco: anel `signal` de 2px com offset de 2px.

### Button
- **Variantes:** `primary` (signal + on-signal), `secondary` (borda line-strong), `ghost`, `danger`, `success`.
- **Tamanhos:** sm 32 (só desktop), md 40 (44 no mobile), lg 48.
- No máximo um `primary` por região visível.
- **Disabled:** opacidade + `cursor-not-allowed`. Quando uma regra bloqueia a ação, o motivo aparece em texto (ex.: "Sem vagas").
- **Loading:** spinner, texto no gerúndio ("Salvando…"), `aria-busy`, largura constante.
- **Só ícone:** `aria-label` obrigatório e alvo de 44.

### Input / Textarea / Select
- Rótulo sempre visível e associado por `htmlFor`. Corrigir o campo Senha do login.
- Altura 40 (44 no mobile). Placeholder em `faint`, nunca no lugar do rótulo.
- **Hover:** line-strong. **Focus:** borda e anel signal. **Disabled:** sunken e muted.
- **Erro:** borda `bad` + mensagem com `aria-describedby` e `aria-invalid` (já no código). A cor nunca é o único sinal.
- Mostrar/ocultar senha com alvo de 44, `aria-label` e `aria-pressed`.
- Contador de caracteres em mono. Select continua nativo.
- RichTextarea: barra em `sunken` com botões ghost, mesma borda e foco.

### Badge / Status
- Altura 24, mono 11px uppercase, `whitespace-nowrap`. Corrige "Em andamento" quebrando linha.
- Marcador + texto: a cor sozinha nunca diferencia.
- Mapa: Em andamento → brand (signal); Aberto/Aprovado/Concluído → success; Pendente/Em revisão → warning; Recusado/Cancelado → danger; Rascunho → neutral. Mapear `REQ_STATUS` (`dashboard/page.tsx:29`).

### Card / "Ficha de experimento"
- `surface`, borda `line`, raio 4, padding 16/20. Hover em card clicável: só borda `line-strong`, sem elevação nem translação.
- Card inteiro clicável via link no título com `::after` cobrindo o card. Um foco por card.
- **Ficha (ProjectCard, PublicationCard):** cabeçalho com área e status; título display (2 linhas); resumo `muted` (2–3 linhas); bloco de dados em `<dl>`.
- Projeto: ÁREA, STATUS, VAGAS (texto + barra), INÍCIO, FIM. Publicação: TIPO, AUTOR, DATA, PROJETO.
- Campo sem valor mostra "—". O skeleton repete a estrutura da ficha.

### Tag
Chip mono 11–12, borda `line`, não interativo, para palavras-chave. Se for clicável, vira Chip.

### Avatar
Quadrado raio 4, iniciais em display sobre `sunken`. Tamanhos 24/32/40/64/96. Fallback para as iniciais. Foco visível quando abre `UserProfileModal`.

### EmptyState
`sunken` + grid, borda tracejada, ícone, título display, uma frase e **uma** ação. Variantes: vazio, filtro ("Limpar filtros"), erro ("Tentar novamente" com o refetch existente) e sem-permissão. Altura mínima de ~200px. `role="status"`; o erro usa `role="alert"`.

### Skeleton
`sunken` + pulse, que fica desligado com reduced-motion. `aria-busy` na região e um "Carregando…" `sr-only` por região.

### Tabs / Chips
- **Tabs:** sublinhado de 2px em signal na aba ativa, rótulo mono, contador ("PEDIDOS 3"). `role="tablist"`, setas, `aria-selected`. Rolagem horizontal no mobile.
- **Chips de filtro:** raio 4, mono 12, `aria-pressed`. "Limpar filtros" quando houver filtro ativo. Contador de resultados em `aria-live="polite"`.

### Barra de vagas
- Trilho de 6px em `sunken` com borda `line` e marcas a cada 10%. Preenchimento `ink`: vira `warn` com poucas vagas e `bad` quando lota.
- Sempre com o texto "3 de 10 vagas". `role="progressbar"` + `aria-valuenow/min/max`.
- Sem limite de vagas: "VAGAS: sem limite", sem barra. A barra mostra as vagas ocupadas (não inverter o sentido).

### Toast (sonner)
`surface`, borda `line`, raio 4, sombra única. Duração 5s. Já estilizado em `app/layout.tsx`.

### Modal
- `surface`, raio 8, largura 480 (confirmação) ou 640 (formulário). Cabeçalho com rótulo mono, título e fechar (44).
- Cancelar à esquerda, primária à direita. No mobile vira bottom sheet.
- A11y: `role="dialog"`, `aria-modal`, `aria-labelledby`, focus trap, Esc fecha, foco volta ao gatilho e o scroll do fundo fica bloqueado.
- Aplicar a `RejectModal`, `RejectRequestConfirmModal`, `UserProfileModal` e às confirmações de exclusão.

### Navbar
- **Desktop:** 64px, `paper` com borda `line`, sem blur pesado. Logo nova. Links em Inter 14, o ativo com sublinhado signal e `aria-current="page"`.
- À direita: tema (`aria-label`, `aria-pressed`), sino com contador e menu do usuário. Deslogado: "Entrar" (secondary) e "Cadastrar" (primary).
- **Notificações:** popover de 360px; item não lido com marcador + peso; tempo em mono. "Marcar como lida" e estado vazio continuam. Botão com `aria-expanded` e Esc para fechar.
- **Mobile:** 56px. Menu em painel com linhas de 48px, focus trap e Esc.
- Skip link "Ir para o conteúdo".

---

## 3. Telas

Estados em todas: carregando (skeleton), vazio, erro (com "Tentar novamente") e sem permissão. As mensagens de erro de formulário continuam vindo da API e do Zod.

### 3.1 Home
- Ordem: Hero → "Como funciona" (fundido com "Acesso rápido") → prévia de projetos → rodapé.
- **Hero:** `paper` + grid, carimbo Faster One (texto e fonte intactos), sem o gradiente azul, CTAs como hoje. No mobile, os CTAs ocupam a largura total.
- **Fusão:** 3 passos numerados, e cada passo é ficha e atalho ao mesmo tempo:
  1. 01 · EXPLORE → `/projetos`.
  2. 02 · PARTICIPE → `/auth/register` (deslogado) ou `/dashboard` (logado).
  3. 03 · ACOMPANHE → `/publicacoes`, mencionando o acompanhamento de projetos.
  Manter todos os destinos e todas as frases informativas atuais.
- **Prévia:** "PROJETOS EM DESTAQUE" + "Ver todos", 3 fichas, skeleton, vazio e erro.

### 3.2 Listagem de projetos
Cabeçalho (+ "Novo projeto" para quem já pode hoje) → busca + chips + contador → grid de fichas. Sem `AREA_COLORS` duplicado. Estados: 6 skeletons, vazio, sem resultado no filtro e erro. Com poucos itens, as fichas não esticam. No mobile, os filtros ficam numa linha rolável.

### 3.3 Detalhe do projeto
- Cabeçalho com título, status e ações (dono e participação, como hoje).
- Dados técnicos: ÁREA, STATUS, VAGAS, INÍCIO, FIM, COORDENADOR.
- Depois: descrição (72ch) → atividades → membros → publicações relacionadas.
- Desktop: 8 + 4 colunas, com painel sticky de dados e CTA.
- Estados: skeleton, "não encontrado", ação bloqueada com o motivo e exclusão com Modal.

### 3.4 Novo / Editar projeto
- Coluna de ~720px com seções mono ("01 · IDENTIFICAÇÃO" etc.) e exatamente os campos atuais.
- `ImageUpload` com área tracejada e arraste em signal.
- Barra "Cancelar" + "Salvar". Estados de salvando, erro de campo e erro geral (faixa `bad-soft` com foco).
- Não criar aviso de alterações não salvas se ele não existir hoje.

### 3.5 Atividade
Breadcrumb → título e status → dados (RESPONSÁVEL, DATA, STATUS) → descrição → ações existentes.

### 3.6 Listagem de publicações
Como 3.2, com PublicationCard em formato de ficha (TIPO, AUTOR, DATA, PROJETO) e sem cor crua por tipo.

### 3.7 Detalhe da publicação
Cabeçalho (tipo, título, autor, data, projeto, status de moderação se visível hoje) → conteúdo em 72ch com entrelinha de 1.6–1.7 → ações existentes.

### 3.8 Editar publicação
Mesmo padrão de 3.4.

### 3.9 Dashboard
- **Inventariar cada aba, seção e ação antes de mexer:** abas `?tab=`, pedidos (com os dois modais de rejeição), publicações pendentes, sugestões, inscrições, edição de perfil, cancelar pedido, excluir projeto, notificações e visão por papel.
- Estrutura: saudação + papel → métricas como "leituras de instrumento" (4 colunas, ou 2 no mobile) → Tabs atuais na mesma ordem e com as mesmas chaves.
- Listas em linhas densas, com ações à direita. Pendências no topo, com contador na Tab.
- `processingReqId`: só a linha em processamento entra em loading.
- Migrar aba por aba, com checklist.

### 3.10 Perfil e usuário
- Perfil: Avatar 96, nome, papel e dados em pares mono, com seções em Card.
- Usuário público: só os dados exibidos hoje, sem e-mail de terceiros. Usuário não encontrado mostra um EmptyState de erro.

### 3.11 Login
- **Painel esquerdo:** `sunken` + grid, logo grande e a frase atual "Faça parte da comunidade acadêmica" (ver Pendências). Escondido abaixo de 1024px; no mobile, logo compacta.
- **Painel direito:** coluna de 384px, rótulos associados, "Entrar" no estado loading como "Entrando…".
- Erro (inclusive 429) em faixa `bad-soft` com `role="alert"`.
- `autocomplete`: `username` e `current-password`.

### 3.12 Cadastro, Esqueci a senha, Redefinir senha
- Mesmo layout do login. Regras de senha listadas com ícone + texto.
- Esqueci a senha: sucesso neutro, sem revelar se a conta existe.
- Redefinir senha: token inválido mostra EmptyState de erro com "Solicitar novo link".

### 3.13 Ajuda
Cabeçalho, índice em chips e perguntas em acordeão (`aria-expanded`, 44px), mantendo todo o texto atual.

### 3.14 Acesso negado
"403 · ACESSO RESTRITO", título display, texto e as ações "Voltar ao início" e "Entrar" (quando deslogado).

### 3.15 Rodapé e 404
Rodapé com monograma, links existentes e fundo `sunken`. A 404, se existir, segue o padrão de acesso negado.

---

## 4. Microcopy
- Manter os termos do domínio: projeto, extensão, publicação, pedido de participação, vagas, coordenador, atividade, dashboard.
- Rótulos mono: ÁREA, STATUS, VAGAS, INÍCIO, FIM, TIPO, AUTOR, DATA.
- Vagas: "3 de 10 vagas ocupadas", "7 vagas restantes" e "Sem vagas".
- Botões em verbo + objeto, com o loading no gerúndio.
- Vazio: dizer o que falta e o que fazer. Erro: o que houve e o que fazer.
- Exclusão: "Excluir projeto? Esta ação não pode ser desfeita." Tom direto, sem emojis.

## 5. Acessibilidade (WCAG 2.2 AA)
- Contraste de 4.5:1 para texto e 3:1 para UI e foco, nos dois temas. Laranja como texto só com `signal-text`.
- Não depender de cor. Foco visível, com `scroll-margin-top` ≥ altura da Navbar. Skip link.
- Alvos de 44px no mobile. Tudo operável por teclado. Landmarks, um h1 por página, `<dl>` nas fichas, `aria-live`, `aria-busy` e `aria-current`.
- Formulários com `aria-invalid`, `aria-describedby` e `autocomplete`.
- reduced-motion. Sem rolagem horizontal em 320px nem com 200% de zoom.

## 6. Lotes (cada um com aprovação do Lucas, `npm run gate` e revisão nos dois temas em 360/768/1280px)
0. Fundação: tokens, fontes, grid, foco, reduced-motion e logo. **Feito na etapa 2.**
1. Componentes base. **Feito na etapa 2** (`index.tsx`). Toaster restilizado.
   Pendentes: Chips/Tabs, BarraDeVagas e Modal; ProjectCard e PublicationCard como fichas.
2. Navbar + rodapé + skip link. A logo já foi trocada.
3. Lote A: Home, Ajuda, Acesso negado.
4. Lote B: auth.
5. Lote C: projetos.
6. Lote D: publicações.
7. Lote E: perfil, usuários e, por último, o dashboard, aba por aba.

## Pendências de decisão do Lucas
1. Diferenciar áreas de projeto: marcador por formato, tons de grafite ou só texto.
2. Chip ativo: invertido (`ink`) ou borda `signal` + marcador.
3. Painel do login: ficha decorativa fictícia ou só grid + logo + frase.
4. Carimbo Faster One: plano, com rotação (≤2°) ou com moldura laranja.

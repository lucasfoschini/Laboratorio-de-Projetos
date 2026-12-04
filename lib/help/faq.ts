/**
 * Central de Ajuda (FEATURE-01): conteúdo único do FAQ, exibido em /ajuda.
 *
 * Como atualizar:
 * - Cada pergunta é um item de FAQ. O `id` vira âncora (/ajuda#id) e é usado pelos links de ajuda
 *   espalhados pelas telas (veja HELP_LINKS): não renomeie um id sem atualizar esses links.
 * - Descreva só o que o sistema faz hoje. Regras de permissão vêm da API
 *   (labex-api/docs/FEATURES.md e DECISIONS.md); se uma regra mudar, atualize a resposta aqui.
 * - `keywords` ajuda a busca (sinônimos que o usuário pode digitar). `featured` aparece em destaque.
 */

export type HelpCategoryId =
  | "primeiros-passos" | "projetos" | "publicacoes" | "topicos"
  | "revisao" | "ia" | "conta" | "problemas";

export interface HelpCategory { id: HelpCategoryId; title: string; description: string }

export interface FaqItem {
  id: string;
  category: HelpCategoryId;
  question: string;
  /** Parágrafos da resposta. */
  answer: string[];
  keywords?: string[];
  links?: { href: string; label: string }[];
  featured?: boolean;
}

export const HELP_CATEGORIES: HelpCategory[] = [
  { id: "primeiros-passos", title: "Primeiros passos",            description: "Conta, acesso e perfis" },
  { id: "projetos",         title: "Projetos",                    description: "Criar, gerenciar, participar e excluir" },
  { id: "publicacoes",      title: "Publicações",                 description: "Artigos, relatórios, apresentações e TCCs" },
  { id: "topicos",          title: "Tópicos e atividades",        description: "Atualizações do projeto e tarefas da equipe" },
  { id: "revisao",          title: "Professores e revisões",      description: "Aprovar, recusar e sugerir alterações" },
  { id: "ia",               title: "Inteligência artificial",     description: "Resumo e palavras-chave sugeridos" },
  { id: "conta",            title: "Conta e notificações",        description: "Dados pessoais, senha e avisos" },
  { id: "problemas",        title: "Solução de problemas",        description: "Erros, permissões e formulários" },
];

export const FAQ: FaqItem[] = [
  // ── Primeiros passos ──
  {
    id: "criar-conta", category: "primeiros-passos", featured: true,
    question: "Como criar uma conta?",
    answer: [
      "Clique em \"Cadastrar\" no topo da página. Informe nome, e-mail, instituição, senha e escolha seu perfil: Aluno ou Professor.",
      "A senha precisa ter pelo menos 8 caracteres, com letra maiúscula, letra minúscula e número.",
      "O e-mail informado aparece no seu perfil público, para que interessados nos seus projetos possam entrar em contato.",
    ],
    keywords: ["cadastro", "registrar", "registro", "inscrever", "nova conta"],
    links: [{ href: "/auth/register", label: "Criar conta" }],
  },
  {
    id: "acessar", category: "primeiros-passos",
    question: "Como acessar a plataforma?",
    answer: [
      "Clique em \"Entrar\" e use o e-mail e a senha do cadastro. A sessão fica ativa por até 7 dias neste navegador; depois disso, basta entrar de novo.",
      "Projetos, publicações aprovadas e perfis podem ser vistos sem login. Para participar, publicar ou acompanhar projetos, é preciso entrar.",
    ],
    keywords: ["login", "entrar", "logar", "acesso", "sessão"],
    links: [{ href: "/auth/login", label: "Entrar" }],
  },
  {
    id: "perfis", category: "primeiros-passos", featured: true,
    question: "Quais funcionalidades estão disponíveis para meu perfil?",
    answer: [
      "Aluno: participa de projetos (pedindo para entrar), cria tópicos e atividades nos projetos de que participa e cria publicações, que passam pela aprovação do professor do projeto.",
      "Professor: além do que o aluno faz, cria projetos. No próprio projeto, edita, finaliza e exclui o projeto, aceita ou recusa participantes, remove membros, revisa publicações e exclui atividades.",
      "Não existe perfil de administrador: cada projeto é gerenciado pelo professor que o criou.",
    ],
    keywords: ["aluno", "professor", "papel", "permissão", "perfil", "diferença"],
  },
  {
    id: "configurar-perfil", category: "primeiros-passos",
    question: "Como configurar meu perfil?",
    answer: [
      "Acesse \"Configurações\" (ícone de engrenagem no topo, ou o menu no celular). Lá você altera nome, foto, bio, instituição, departamento e links.",
      "Seu perfil público fica em /usuarios/seu-id e mostra seus projetos e publicações aprovadas.",
    ],
    keywords: ["foto", "avatar", "bio", "editar perfil", "dados"],
    links: [{ href: "/perfil", label: "Configurações do perfil" }],
  },
  {
    id: "recuperar-senha", category: "primeiros-passos", featured: true,
    question: "Como recuperar minha senha?",
    answer: [
      "Na tela de login, clique em \"Esqueceu a senha?\" e informe seu e-mail. Se ele estiver cadastrado, você recebe um link para criar uma nova senha.",
      "Por segurança, a mensagem de confirmação é a mesma para qualquer e-mail. Ao redefinir a senha, você é desconectado de todos os dispositivos.",
    ],
    keywords: ["esqueci", "senha", "redefinir", "recuperar", "trocar senha"],
    links: [{ href: "/auth/esqueci-senha", label: "Recuperar senha" }],
  },

  // ── Projetos ──
  {
    id: "criar-projeto", category: "projetos",
    question: "Como criar um projeto?",
    answer: [
      "Professores criam projetos pelo botão \"Criar projeto\", no Dashboard ou na página inicial.",
      "São obrigatórios: título (5 a 120 caracteres), descrição (mínimo de 20), pelo menos uma área, número de vagas (1 a 100), duração estimada e escopo detalhado (mínimo de 5 caracteres).",
      "O projeto é publicado na hora e fica visível para todos.",
    ],
    keywords: ["novo projeto", "cadastrar projeto", "abrir projeto"],
    links: [{ href: "/projetos/novo", label: "Criar projeto" }],
  },
  {
    id: "editar-projeto", category: "projetos",
    question: "Como editar meu projeto?",
    answer: [
      "Abra o projeto e clique em \"Editar projeto\", no topo da página. Só o professor que criou o projeto vê esse botão.",
    ],
    keywords: ["alterar projeto", "mudar projeto"],
  },
  {
    id: "excluir-projeto", category: "projetos", featured: true,
    question: "Como excluir meu projeto?",
    answer: [
      "Abra o projeto e clique em \"Excluir projeto\", ao lado de \"Editar projeto\". Confirme no aviso que aparece.",
      "Também é possível excluir pelo Dashboard, na aba \"Projetos\", em \"Projetos que criei\": use o ícone de lixeira no canto do cartão do projeto.",
    ],
    keywords: ["apagar projeto", "remover projeto", "deletar", "lixeira", "excluir"],
    links: [{ href: "/dashboard?tab=projects", label: "Meus projetos no Dashboard" }],
  },
  {
    id: "quem-exclui-projeto", category: "projetos",
    question: "Quem pode excluir um projeto?",
    answer: [
      "Somente o professor que criou o projeto. Membros e outros professores não podem excluí-lo; se você participa de um projeto e não quer mais fazer parte, use \"Sair do grupo\".",
    ],
    keywords: ["permissão excluir", "dono do projeto", "criador"],
  },
  {
    id: "apos-excluir-projeto", category: "projetos",
    question: "O que acontece depois de excluir um projeto?",
    answer: [
      "A exclusão é permanente e não pode ser desfeita. Junto com o projeto são apagados os tópicos, as atividades, as publicações vinculadas, as solicitações de participação e os acompanhamentos.",
      "Se quiser apenas encerrar o trabalho e manter o histórico, use \"Finalizar projeto\" em vez de excluir.",
    ],
    keywords: ["desfazer", "recuperar projeto", "apagado", "finalizar"],
  },
  {
    id: "status-projeto", category: "projetos",
    question: "O que significam os status do projeto?",
    answer: [
      "Aberto: aceita pedidos de participação. Em andamento: o trabalho começou; o projeto passa para esse status sozinho quando a última vaga é preenchida. Finalizado: encerrado pelo professor.",
      "Pedidos de participação só são possíveis em projetos abertos ou em andamento, com vaga e dentro do prazo de inscrição (quando houver).",
    ],
    keywords: ["aberto", "em andamento", "finalizado", "status", "encerrar"],
  },
  {
    id: "vagas", category: "projetos",
    question: "Como disponibilizar vagas?",
    answer: [
      "Defina o número de vagas ao criar o projeto, ou altere em \"Editar projeto\". Também é possível definir um prazo de inscrição.",
      "Quando todas as vagas forem preenchidas, novos pedidos não podem ser aprovados.",
    ],
    keywords: ["vagas", "prazo", "inscrição", "limite"],
  },
  {
    id: "solicitar-participacao", category: "projetos", featured: true,
    question: "Como solicitar participação em um projeto?",
    answer: [
      "Abra o projeto, clique em \"Entrar no grupo\" e conte ao professor por que quer participar (até 500 caracteres). Você acompanha o pedido no Dashboard, na aba \"Solicitações\", e pode cancelá-lo enquanto estiver pendente.",
      "Se o professor recusar seu pedido 3 vezes no mesmo projeto, não é possível pedir de novo.",
    ],
    keywords: ["participar", "entrar no projeto", "candidatar", "pedido", "inscrever"],
  },
  {
    id: "aceitar-solicitacoes", category: "projetos",
    question: "Como aceitar ou recusar solicitações?",
    answer: [
      "No Dashboard, aba \"Solicitações\", aparecem os pedidos para os seus projetos. Use os botões de aprovar ou recusar. O solicitante é notificado.",
    ],
    keywords: ["aprovar aluno", "recusar aluno", "pedidos", "candidatos"],
    links: [{ href: "/dashboard?tab=requests", label: "Solicitações" }],
  },
  {
    id: "gerenciar-participantes", category: "projetos",
    question: "Como gerenciar os participantes?",
    answer: [
      "Na página do projeto, o professor que o criou vê a lista de membros e pode remover um participante. A pessoa removida é notificada.",
    ],
    keywords: ["membros", "remover membro", "equipe", "integrantes"],
  },
  {
    id: "sair-projeto", category: "projetos",
    question: "Como sair de um projeto?",
    answer: [
      "Abra o projeto e clique em \"Sair do grupo\", na lateral da página. Confirme no aviso. Para voltar, será preciso pedir participação de novo.",
    ],
    keywords: ["sair", "deixar projeto", "abandonar"],
  },
  {
    id: "acompanhar-projeto", category: "projetos",
    question: "O que é acompanhar um projeto?",
    answer: [
      "Qualquer pessoa logada pode acompanhar um projeto para receber avisos das novidades dele, sem precisar participar. Os projetos acompanhados aparecem no Dashboard, na aba \"Acompanhando\".",
    ],
    keywords: ["seguir", "acompanhar", "inscrição", "favoritar"],
  },

  // ── Publicações ──
  {
    id: "criar-publicacao", category: "publicacoes", featured: true,
    question: "Como criar uma publicação?",
    answer: [
      "Na página Publicações, clique em \"Nova publicação\" e escolha o tipo: Artigo, Relatório, Apresentação ou TCC. Só é possível publicar em projetos de que você participa.",
      "Título (mínimo de 3 caracteres), resumo (mínimo de 10), ano e projeto vinculado são obrigatórios. Separe as palavras-chave por ponto (ex.: robótica. sensores. CLP).",
    ],
    keywords: ["nova publicação", "artigo", "relatório", "apresentação", "tcc", "publicar"],
    links: [{ href: "/publicacoes", label: "Publicações" }],
  },
  {
    id: "coautores", category: "publicacoes", featured: true,
    question: "Como adicionar autores e coautores, inclusive um professor?",
    answer: [
      "No formulário, depois de escolher o projeto vinculado, aparece a lista de membros desse projeto. Marque quem também é autor; você entra como autor automaticamente.",
      "Um professor pode ser coautor se estiver na lista de membros do projeto. Ser coautor não muda quem aprova: a publicação continua passando pela revisão do professor responsável pelo projeto, quando for o caso.",
    ],
    keywords: ["autor", "coautor", "coautoria", "professor autor", "adicionar autor"],
  },
  {
    id: "quando-revisao", category: "publicacoes",
    question: "Quando uma publicação precisa de revisão?",
    answer: [
      "Publicações criadas pelo professor responsável pelo projeto (o criador do projeto) são publicadas na hora. Todas as outras ficam pendentes até ele aprovar.",
      "Se alguém que não é o professor responsável edita uma publicação já aprovada, ela volta para revisão.",
      "Enquanto não for aprovada, a publicação não aparece na lista pública; os autores e o professor responsável conseguem vê-la.",
    ],
    keywords: ["aprovação", "pendente", "revisão", "aguardando"],
  },
  {
    id: "acompanhar-aprovacao", category: "publicacoes",
    question: "Como acompanho a aprovação da minha publicação?",
    answer: [
      "Você recebe uma notificação quando a publicação é aprovada, recusada ou quando o professor sugere alterações. As sugestões também aparecem no Dashboard, na aba \"Solicitações\".",
    ],
    keywords: ["status publicação", "aprovada", "notificação"],
  },
  {
    id: "corrigir-reenviar", category: "publicacoes",
    question: "Como corrigir e reenviar uma publicação?",
    answer: [
      "Quando o professor sugere alterações, abra a sugestão (pela notificação ou pelo Dashboard) e clique para editar a publicação. Faça as correções e use \"Reenviar para aprovação\". O professor é notificado de novo.",
    ],
    keywords: ["reenviar", "corrigir", "sugestão", "ajustar"],
  },
  {
    id: "editar-excluir-publicacao", category: "publicacoes",
    question: "Como editar ou excluir uma publicação?",
    answer: [
      "Autores e quem criou a publicação podem editá-la pela página da publicação. Exceção: o professor responsável pelo projeto não edita enquanto a publicação está em revisão; nesse período ele só envia sugestões. Autores, quem a criou e o professor responsável pelo projeto podem excluí-la.",
    ],
    keywords: ["apagar publicação", "alterar publicação", "excluir publicação"],
  },

  // ── Tópicos e atividades ──
  {
    id: "criar-topico", category: "topicos", featured: true,
    question: "Como criar um tópico?",
    answer: [
      "Na página do projeto, em \"Atualizações do projeto\", clique em \"Novo Tópico\". Informe título e conteúdo e, se quiser, links de mídia. Só membros do projeto podem criar tópicos.",
    ],
    keywords: ["tópico", "atualização", "post", "novidade", "mural"],
  },
  {
    id: "topico-aprovacao", category: "topicos",
    question: "Tópicos precisam de aprovação?",
    answer: [
      "Não. Tópicos são publicados na hora e ficam visíveis na página do projeto. Só publicações acadêmicas passam por aprovação.",
    ],
    keywords: ["aprovar tópico", "tópico pendente"],
  },
  {
    id: "editar-topico", category: "topicos",
    question: "Como editar ou excluir um tópico?",
    answer: [
      "Quem escreveu o tópico e o professor responsável pelo projeto podem editá-lo ou excluí-lo pelos botões no próprio tópico.",
    ],
    keywords: ["apagar tópico", "alterar tópico"],
  },
  {
    id: "atividades", category: "topicos",
    question: "Como funcionam as atividades do projeto?",
    answer: [
      "Membros do projeto criam atividades com prazo e um ou mais responsáveis (todos precisam ser membros). Os responsáveis e o professor marcam a atividade como concluída; se ela for concluída depois do prazo, fica sinalizada como atrasada.",
      "Só o professor responsável pelo projeto pode excluir atividades.",
    ],
    keywords: ["tarefa", "atividade", "prazo", "responsável"],
  },
  {
    id: "interagir", category: "topicos",
    question: "Como interajo com outros usuários?",
    answer: [
      "Pelos tópicos e atividades do projeto, e pelo contato exibido no perfil de cada pessoa. A plataforma não tem chat nem comentários.",
    ],
    keywords: ["conversar", "mensagem", "contato", "comentar"],
  },

  // ── Professores e revisões ──
  {
    id: "solicitacoes-revisao", category: "revisao", featured: true,
    question: "Como acesso as publicações que aguardam minha revisão?",
    answer: [
      "No Dashboard, aba \"Solicitações\", ficam as publicações pendentes dos projetos que você criou. Você também recebe uma notificação a cada nova publicação ou reenvio.",
    ],
    keywords: ["pendentes", "revisar", "fila", "aprovação"],
    links: [{ href: "/dashboard?tab=requests", label: "Solicitações" }],
  },
  {
    id: "aprovar-publicacao", category: "revisao",
    question: "Como aprovar ou recusar uma publicação?",
    answer: [
      "Nas Solicitações do Dashboard, use \"Aprovar\" ou \"Recusar\". Ao aprovar, a publicação aparece para todos.",
      "Atenção: recusar exclui a publicação. Se ela só precisa de ajustes, prefira sugerir alterações.",
    ],
    keywords: ["aprovar", "recusar", "rejeitar"],
  },
  {
    id: "sugerir-alteracoes", category: "revisao",
    question: "Como solicito alterações em uma publicação?",
    answer: [
      "Abra a publicação, clique em \"Sugestão\" e descreva o que precisa mudar. Os autores são notificados e a publicação fica \"em revisão\" até que eles reenviem.",
    ],
    keywords: ["sugestão", "pedir ajuste", "correção", "feedback"],
  },
  {
    id: "editar-na-revisao", category: "revisao",
    question: "Posso editar uma publicação durante a revisão?",
    answer: [
      "Não. Enquanto a publicação está pendente ou aguardando ajustes, o professor responsável pelo projeto só pode enviar sugestões, aprovar ou recusar, mesmo que também seja coautor. Os autores fazem as alterações e reenviam. Depois de aprovada, o professor coautor pode editá-la normalmente pela página da publicação.",
    ],
    keywords: ["editar revisão", "professor edita", "coautor"],
  },
  {
    id: "professor-coautor", category: "revisao",
    question: "Como funciona a coautoria de professores?",
    answer: [
      "Um professor pode ser coautor de uma publicação criada por um aluno. Se ele também for o professor responsável pelo projeto, continua sendo quem revisa: durante a revisão ele só envia sugestões (que vão para os alunos, não para ele mesmo), aprova ou recusa. A coautoria não aprova a publicação sozinha.",
    ],
    keywords: ["coautoria", "professor coautor"],
  },
  {
    id: "estados-publicacao", category: "revisao",
    question: "O que significam os estados de uma publicação?",
    answer: [
      "Pendente: aguardando a aprovação do professor responsável. Em revisão: o professor sugeriu alterações e aguarda o reenvio dos autores. Aprovada: visível para todos. Publicações recusadas são excluídas.",
    ],
    keywords: ["pendente", "aprovada", "em revisão", "recusada", "status"],
  },

  // ── IA ──
  {
    id: "gerar-resumo", category: "ia", featured: true,
    question: "Como gerar um resumo com IA?",
    answer: [
      "No formulário de publicação, preencha o título e clique no botão com o ícone de brilho ao lado do campo Resumo. Se o campo já tiver texto, a plataforma pergunta antes de substituí-lo.",
    ],
    keywords: ["resumo automático", "gemini", "inteligência artificial", "abstract"],
  },
  {
    id: "sugerir-tags", category: "ia",
    question: "Como sugerir palavras-chave com IA?",
    answer: [
      "Preencha o título (e, se quiser, a descrição ou o resumo) e clique em \"Sugerir\" ao lado das palavras-chave. As sugestões são somadas às que você já digitou, sem repetir.",
    ],
    keywords: ["tags", "palavras-chave", "sugerir"],
  },
  {
    id: "editar-ia", category: "ia",
    question: "Posso editar o conteúdo gerado pela IA?",
    answer: [
      "Sim. O texto sugerido é só um ponto de partida: revise e edite livremente antes de enviar. Você é responsável pelo conteúdo publicado.",
    ],
    keywords: ["editar sugestão", "revisar ia"],
  },
  {
    id: "ia-indisponivel", category: "ia",
    question: "O que faço quando a IA está indisponível?",
    answer: [
      "Preencha os campos manualmente: a IA é opcional e o formulário funciona sem ela. Se aparecer aviso de limite de uso, aguarde alguns minutos antes de tentar de novo.",
    ],
    keywords: ["erro ia", "ia não funciona", "limite", "manual"],
  },

  // ── Conta e notificações ──
  {
    id: "editar-dados", category: "conta",
    question: "Como edito meus dados?",
    answer: ["Em \"Configurações\" (ícone de engrenagem no topo). O telefone, se informado, só aparece para usuários logados."],
    keywords: ["dados", "telefone", "e-mail", "alterar"],
    links: [{ href: "/perfil", label: "Configurações do perfil" }],
  },
  {
    id: "alterar-senha", category: "conta",
    question: "Como altero minha senha?",
    answer: [
      "Use \"Esqueceu a senha?\" na tela de login: você recebe um link por e-mail para definir a nova senha. Ainda não há troca de senha dentro do perfil.",
    ],
    keywords: ["mudar senha", "trocar senha", "nova senha"],
    links: [{ href: "/auth/esqueci-senha", label: "Redefinir senha" }],
  },
  {
    id: "notificacoes", category: "conta",
    question: "Como vejo minhas notificações?",
    answer: [
      "Pelo sino no topo da página. As notificações chegam em tempo real. Você pode marcar todas como lidas e limpar as já lidas.",
    ],
    keywords: ["sino", "avisos", "alertas", "notificação"],
  },
  {
    id: "sair-conta", category: "conta",
    question: "Como saio da minha conta?",
    answer: ["Clique no ícone de saída no canto do topo (no celular, \"Sair\" no menu). Isso encerra a sessão neste navegador."],
    keywords: ["logout", "deslogar", "sair"],
  },

  // ── Solução de problemas ──
  {
    id: "formulario-nao-envia", category: "problemas", featured: true,
    question: "Por que não consigo enviar um formulário?",
    answer: [
      "Algum campo provavelmente não atende ao requisito mínimo. O campo com problema fica destacado em vermelho, com a explicação logo abaixo. Corrija e envie de novo: o que você já preencheu é mantido.",
      "Campos obrigatórios são marcados com *. Textos só com espaços contam como vazios.",
    ],
    keywords: ["não envia", "erro de validação", "campo inválido", "obrigatório"],
  },
  {
    id: "nao-consigo-editar", category: "problemas",
    question: "Por que não consigo editar determinado conteúdo?",
    answer: [
      "Cada conteúdo tem quem pode alterá-lo: o projeto, só o professor que o criou; a publicação, seus autores; o tópico, quem o escreveu e o professor do projeto. Se você não tem permissão, o botão não aparece ou a plataforma avisa.",
    ],
    keywords: ["sem permissão", "bloqueado", "não aparece botão"],
  },
  {
    id: "acao-indisponivel", category: "problemas",
    question: "Por que uma ação está indisponível para meu perfil?",
    answer: [
      "Algumas ações dependem do perfil (por exemplo, só professores criam projetos) ou da sua relação com o projeto (dono, membro ou visitante). Veja \"Quais funcionalidades estão disponíveis para meu perfil?\".",
    ],
    keywords: ["acesso negado", "permissão", "perfil"],
  },
  {
    id: "operacao-falhou", category: "problemas",
    question: "O que faço quando uma operação falha?",
    answer: [
      "Leia a mensagem: ela diz o que aconteceu e o que fazer. Em falha de conexão, verifique a internet e tente de novo. Com aviso de muitas solicitações, aguarde alguns instantes. Se a sessão expirou, entre novamente.",
      "Se o erro persistir, tente mais tarde: pode ser uma instabilidade temporária.",
    ],
    keywords: ["erro", "falhou", "não funciona", "instabilidade", "sessão expirada"],
  },
];

/** Normaliza para busca sem acentos e sem diferenciar maiúsculas. */
export function normalize(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** Busca por pergunta, resposta e palavras-chave; todos os termos digitados precisam aparecer. */
export function searchFaq(query: string, items: FaqItem[] = FAQ): FaqItem[] {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return items;
  return items.filter((item) => {
    const haystack = normalize([item.question, ...item.answer, ...(item.keywords ?? [])].join(" "));
    return terms.every((t) => haystack.includes(t));
  });
}

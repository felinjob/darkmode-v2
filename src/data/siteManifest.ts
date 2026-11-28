export type SimulatorType = 'sim-offline-queue' | 'sim-pdf-parser' | 'sim-geometry-fit';

export type DisciplineTag = 'PYTHON / IA' | 'RPA / AUTOMATION' | 'WEB / PWA' | 'DATA / NLP';

export interface CaseMetric {
  value: string;
  label: string;
  anchorId: string;
}

export interface LivingBookCase {
  id: string;
  indexLabel: string;
  meta: string;
  title: string;
  bottleneck: string;
  cut: string;
  stack: string[];
  metrics: [CaseMetric, CaseMetric];
  simulator: SimulatorType;
  primaryLink: { label: string; href: string };
  caseLink: { label: string; href: string };
}

export interface FloppyExperiment {
  id: string;
  serial: string;
  diskNumber: string;
  title: string;
  spineTitle: string;
  discipline: DisciplineTag;
  accentColor: string;
  status: 'CONCLUÍDO' | 'EM ESTUDO' | 'EM PRODUÇÃO';
  capacityLabel: string;
  summary: string;
  stack: string[];
  repoUrl: string;
}

export interface SprintStep {
  code: string;
  duration: string;
  title: string;
  description: string;
}

export interface MissionOption {
  id: string;
  code: string;
  label: string;
  defaultContext: string;
}

export interface ActDefinition {
  id: string;
  number: number;
  code: string;
  title: string;
  startVh: number;
  endVh: number;
}

export const ACTS: ActDefinition[] = [
  { id: 'ato-1', number: 1, code: 'ATO 01', title: 'A Matéria Bruta', startVh: 0, endVh: 150 },
  { id: 'ato-2', number: 2, code: 'ATO 02', title: 'A Prova na Carne', startVh: 150, endVh: 450 },
  { id: 'ato-3', number: 3, code: 'ATO 03', title: 'Arquivo Magnético', startVh: 450, endVh: 620 },
  { id: 'ato-4', number: 4, code: 'ATO 04', title: 'Ilha de Edição', startVh: 620, endVh: 760 },
  { id: 'ato-5', number: 5, code: 'ATO 05', title: 'O Corte Final', startVh: 760, endVh: 860 },
];

export const SITE_MANIFEST = {
  brand: {
    domain: 'darkmode.id',
    author: 'Felipe Teles',
    location: 'Rio de Janeiro, BR',
    tagline: 'Ilha de Edição Magnética',
  },

  hero: {
    headlineLine1: 'Da ilha de edição ao chão de fábrica.',
    headlineLine2: 'Eu corto o ruído, construo a máquina e coloco o sistema em produção.',
    subtitle:
      'Quinze anos de montagem audiovisual convertidos em engenharia de software, ciência de dados e automação industrial. Quando a operação trava no papel, na planilha ou no servidor lento, um único arquiteto assume do diagnóstico ao deploy.',
    scrollHint: 'Role para avançar a timeline',
  },

  livingBookCases: [
    {
      id: 'dora-mes',
      indexLabel: '01 / 03',
      meta: 'SISTEMA INDUSTRIAL · RIO DE JANEIRO · EM PRODUÇÃO',
      title: 'Dora MES: O fim das fichas de papel no chão de fábrica.',
      bottleneck:
        'Lotes de 1.200 peças se dividiam em dezenas de fardos entre corte, costura e facções externas. Tudo era anotado à mão em fichas que sumiam — e o Wi-Fi do galpão caía a cada vinte minutos.',
      cut:
        'Desenhei e programei do zero uma arquitetura offline-first em Next.js e Firestore. O operador aponta cada fardo direto na tela; se a rede cair, a fila local guarda o estado no aparelho e sincroniza em menos de 45ms assim que o sinal volta.',
      stack: ['Next.js', 'TypeScript', 'Firestore', 'IndexedDB Offline Queue'],
      metrics: [
        { value: '-100%', label: 'Fichas de Papel', anchorId: 'dora-queue' },
        { value: '-35%', label: 'Tempo de Fechamento', anchorId: 'dora-sync' },
      ],
      simulator: 'sim-offline-queue',
      primaryLink: {
        label: 'Testar Sandbox',
        href: 'https://www.darkmode.id/pt/sandbox/dora-mes',
      },
      caseLink: {
        label: 'Ler Case 01',
        href: 'https://www.darkmode.id/pt/case/case-01',
      },
    },
    {
      id: 'santos-prep',
      indexLabel: '02 / 03',
      meta: 'ENGENHARIA DE DADOS & WEB · SANTOS, SP · EM PRODUÇÃO',
      title: 'Santos PREP: Auditoria em Python no Diário Oficial e abertura em 0,8s no 4G.',
      bottleneck:
        'No mercado de concursos, todo mundo promete aprovação, mas ninguém mostra o documento. Era preciso cruzar listas de ex-alunos com centenas de páginas em PDF bruto do Diário Oficial sem expor dados sensíveis.',
      cut:
        'Construí um pipeline em Python (PyPDF) que varre os diários públicos, higieniza homônimos, mascara CPFs e extrai a prova auditável de cada aprovado — acoplado a uma página estática em Next.js que cravou 100/100 no Core Web Vitals.',
      stack: ['Python', 'PyPDF', 'Next.js SSG', 'LGPD Masking'],
      metrics: [
        { value: '100/100', label: 'Core Web Vitals', anchorId: 'santos-vitals' },
        { value: '0.8s', label: 'Abertura no 4G (CLS 0.00)', anchorId: 'santos-parser' },
      ],
      simulator: 'sim-pdf-parser',
      primaryLink: {
        label: 'Ver Página no Ar',
        href: 'https://resumosantos.vercel.app/',
      },
      caseLink: {
        label: 'Ler Case 02',
        href: 'https://www.darkmode.id/pt/case/case-02',
      },
    },
    {
      id: 'use-azevedo',
      indexLabel: '03 / 03',
      meta: 'E-COMMERCE FULL-STACK · RIO DE JANEIRO · EM PRODUÇÃO',
      title: 'Use Azevedo: O provador geométrico próprio que cortou 42% das devoluções.',
      bottleneck:
        'Comprar moda feminina plus size pelo celular olhando para uma tabela estática gera insegurança, abandono de carrinho e prejuízo logístico com trocas — além da dependência de plataformas alugadas lentas.',
      cut:
        'Arquitetura própria de ponta a ponta em Next.js, PostgreSQL e Prisma ORM, integrando estoque, checkout via webhook InfinitePay e um motor geométrico de caimento que cruza busto, cintura e quadril em tempo real.',
      stack: ['Next.js', 'PostgreSQL', 'Prisma ORM', 'InfinitePay'],
      metrics: [
        { value: '-42%', label: 'Trocas por Tamanho', anchorId: 'azevedo-fit' },
        { value: '< 30s', label: 'Tempo de Checkout', anchorId: 'azevedo-checkout' },
      ],
      simulator: 'sim-geometry-fit',
      primaryLink: {
        label: 'Ver Loja no Ar',
        href: 'https://useazevedo.vercel.app/',
      },
      caseLink: {
        label: 'Ler Case 03',
        href: 'https://www.darkmode.id/pt/case/case-03',
      },
    },
  ] as LivingBookCase[],

  floppyLab: {
    heading: 'Arquivo Magnético de P&D',
    repoHandle: 'github.com/felinjob',
    subtitle:
      'Seis discos físicos de código aberto empilhados sobre a mesa: vida artificial em PyTorch, manipulação binária FAT32, robôs de frete RPA, NLP de cinema e engenharia educacional offline-first.',
    disks: [
      {
        id: 'digiente-turi',
        serial: 'DM-DSK-01',
        diskNumber: 'DISK 01/06',
        title: 'Digiente (Project Turi)',
        spineTitle: '01 · DIGIENTE // PYTORCH-ECS',
        discipline: 'PYTHON / IA',
        accentColor: '#E85028',
        status: 'EM ESTUDO',
        capacityLabel: '1.44 MB // PYTHON + PYTORCH',
        summary:
          'Simulação de vida artificial em Python combinando arquitetura Entity-Component-System (Esper ECS) e redes neurais em PyTorch para evolução de agentes autônomos em ecossistema contínuo.',
        stack: ['Python', 'PyTorch', 'Esper ECS', 'NumPy'],
        repoUrl: 'https://github.com/felinjob',
      },
      {
        id: 'echo-organize',
        serial: 'DM-DSK-02',
        diskNumber: 'DISK 02/06',
        title: 'EchoOrganize',
        spineTitle: '02 · ECHOORGANIZE // FAT32-ID3',
        discipline: 'RPA / AUTOMATION',
        accentColor: '#38BDF8',
        status: 'CONCLUÍDO',
        capacityLabel: '1.44 MB // FAT32 + MUTAGEN',
        summary:
          'Ferramenta em Python puro que escova tabelas de alocação FAT32, normaliza tags ID3 e redimensiona capas via Mutagen e Pillow para cartões SD de players dedicados (DAPs) carregarem sem engasgo.',
        stack: ['Python', 'Mutagen', 'Pillow', 'FAT32 I/O'],
        repoUrl: 'https://github.com/felinjob',
      },
      {
        id: 'robo-fretes',
        serial: 'DM-DSK-03',
        diskNumber: 'DISK 03/06',
        title: 'Robô de Fretes & Cadastro',
        spineTitle: '03 · ROBO FRETES // BOTCITY',
        discipline: 'RPA / AUTOMATION',
        accentColor: '#D97736',
        status: 'CONCLUÍDO',
        capacityLabel: '1.44 MB // BOTCITY + PANDAS',
        summary:
          'Automação RPA com BotCity, Selenium e Pandas que padroniza endereços via Brasil API e executa cotação automatizada em Correios e Jadlog eliminando digitação repetitiva.',
        stack: ['Python', 'BotCity', 'Selenium', 'Pandas'],
        repoUrl: 'https://github.com/felinjob',
      },
      {
        id: 'imdb-nlp',
        serial: 'DM-DSK-04',
        diskNumber: 'DISK 04/06',
        title: 'Análise Preditiva de Filmes',
        spineTitle: '04 · IMDB NLP // SCIKIT',
        discipline: 'DATA / NLP',
        accentColor: '#EAB308',
        status: 'CONCLUÍDO',
        capacityLabel: '1.44 MB // SCIKIT + NLP',
        summary:
          'Pipeline de Ciência de Dados e Processamento de Linguagem Natural cruzando décadas de bases cinematográficas para modelar recepção de público e viabilidade de roteiros.',
        stack: ['Python', 'Scikit-Learn', 'NLP', 'Jupyter'],
        repoUrl: 'https://github.com/felinjob',
      },
      {
        id: 'pescando-v2',
        serial: 'DM-DSK-05',
        diskNumber: 'DISK 05/06',
        title: 'Pescando v2.0',
        spineTitle: '05 · PESCANDO // PWA OFFLINE',
        discipline: 'WEB / PWA',
        accentColor: '#34D399',
        status: 'EM PRODUÇÃO',
        capacityLabel: '1.44 MB // REACT + SW',
        summary:
          'Plataforma educacional e livro digital offline-first em React, TypeScript e Service Worker com laboratórios interativos de física de equipamentos, óptica subaquática e termoclina.',
        stack: ['React', 'TypeScript', 'Firestore', 'Service Worker'],
        repoUrl: 'https://github.com/felinjob',
      },
      {
        id: 'resumos-campinas',
        serial: 'DM-DSK-06',
        diskNumber: 'DISK 06/06',
        title: 'Resumos Campinas',
        spineTitle: '06 · CAMPINAS // NEXT SSG',
        discipline: 'WEB / PWA',
        accentColor: '#34D399',
        status: 'CONCLUÍDO',
        capacityLabel: '1.44 MB // NEXT.JS + CSS',
        summary:
          'Primeira arquitetura estática de alta conversão em Next.js e Tailwind CSS que estabeleceu a base de performance extrema posteriormente evoluída no Santos PREP.',
        stack: ['Next.js', 'Tailwind CSS', 'Static Export'],
        repoUrl: 'https://github.com/felinjob',
      },
    ] as FloppyExperiment[],
  },

  atelier: {
    portraitCaption: 'FELIPE TELES · RIO DE JANEIRO · EXÉRCITO DE UM HOMEM SÓ',
    heading: 'Quinze anos de ilha de edição no código.',
    paragraphs: [
      'Antes de escrever minha primeira linha de Python ou arquitetar um banco de dados em produção, passei mais de uma década e meia dirigindo e editando vídeo. Na ilha de edição você aprende uma verdade brutal: o espectador não perdoa barriga, não perdoa confusão e não quer saber quão difícil foi gravar a cena. Ele quer ritmo, clareza e impacto.',
      'Hoje eu levo essa mesma faca de montagem para a engenharia de software e dados. Eu não vendo horas de reunião nem slides de consultoria. Eu entro na operação — seja no galpão de uma confecção, numa pilha de PDFs públicos ou no checkout de uma loja —, descubro onde o fluxo sangra e construo o sistema que estanca o problema.',
    ],
    quote:
      'Os agentes de IA aceleram a digitação da rotina; eu decido a arquitetura, corto o excesso e reviso cada linha que vai para produção.',
    sprints: [
      {
        code: 'SPRINT 01',
        duration: 'Semana 1',
        title: 'Diagnóstico no Chão de Operação',
        description:
          'Mapeamento do gargalo real e lista explícita do que não vai ser feito na versão 1 para não desperdiçar dinheiro nem tempo.',
      },
      {
        code: 'SPRINT 02',
        duration: 'Semanas 2–3',
        title: 'Arquitetura & Protótipo Vivo',
        description:
          'Banco de dados, fila offline ou pipeline Python rodando num link real para a equipe testar na mão, sem depender de protótipo estático.',
      },
      {
        code: 'SPRINT 03',
        duration: 'Semanas 4–5',
        title: 'Deploy, Telemetria & Handover',
        description:
          'Sistema em produção com Web Vitals auditado, documentação limpa e suporte direto de quem escreveu cada linha do código.',
      },
    ] as SprintStep[],
  },

  terminal: {
    heading: 'Qual gargalo nós vamos cortar agora?',
    subtitle:
      'Escolha a natureza da missão abaixo. O escopo já vai montado direto para a minha linha pessoal — sem SDR, sem gerente de conta e sem fila de espera.',
    placeholder:
      'Ex: Precisamos substituir nossas planilhas de produção por um sistema offline em 4 semanas...',
    whatsappNumber: '5521975659408',
    email: 'contato@darkmode.id',
    missions: [
      {
        id: 'mes',
        code: '01',
        label: 'Sistema Web / MES Industrial',
        defaultContext: 'Precisamos substituir controles em papel/planilha por um sistema web sob medida.',
      },
      {
        id: 'python-rpa',
        code: '02',
        label: 'Python, Dados & Automação RPA',
        defaultContext: 'Temos rotinas manuais ou dados em PDFs/planilhas que precisam virar pipeline automatizado.',
      },
      {
        id: 'ecommerce-web',
        code: '03',
        label: 'E-Commerce ou Página 100/100 Web Vitals',
        defaultContext: 'Queremos uma arquitetura própria rápida, sem depender de templates lentos.',
      },
      {
        id: 'hiring',
        code: '04',
        label: 'Oportunidade em Engenharia & Dados',
        defaultContext: 'Gostaria de conversar sobre uma posição ou desafio técnico em engenharia de software e dados.',
      },
    ] as MissionOption[],
    socials: [
      { label: 'GitHub @felinjob', href: 'https://github.com/felinjob' },
      { label: 'LinkedIn', href: 'https://www.linkedin.com/in/felipeteles/' },
      { label: 'Instagram @darkmode.id_', href: 'https://www.instagram.com/darkmode.id_/' },
    ],
  },
} as const;

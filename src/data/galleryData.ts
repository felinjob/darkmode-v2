export type WorkCategory = 'Todos' | 'Sistema Industrial' | 'Dados & Web' | 'E-Commerce';

export interface ProjectMetric {
  value: string;
  label: string;
}

export interface PortfolioWork {
  id: string;
  indexLabel: string;
  title: string;
  subtitle: string;
  year: string;
  status: string;
  category: Exclude<WorkCategory, 'Todos'>;
  location: string;
  imageSrc: string;
  imageCropClass?: string;
  featured?: boolean;
  summary: string;
  problem: string;
  solution: string;
  stack: string[];
  metrics: readonly ProjectMetric[];
  liveUrl: string;
  liveLabel: string;
  caseStudyUrl: string;
  monolithStratum: number;
}

export const PORTFOLIO_WORKS: readonly PortfolioWork[] = [
  {
    id: 'dora-mes',
    indexLabel: '01 / 03',
    title: 'Dora MES — Controle de Produção Têxtil',
    subtitle:
      'Sistema web industrial criado para substituir o controle em papel por rastreio em tempo real de cada fardo no corte, costura e facções.',
    year: '2026',
    status: 'NO AR',
    category: 'Sistema Industrial',
    location: 'Rio de Janeiro, BR',
    imageSrc: '/src/assets/images/obra_manto_silicio_1795779764184.jpg',
    imageCropClass: 'scale-[1.24]',
    featured: true,
    summary:
      'Desenhado e programado do zero para o chão de fábrica têxtil, unindo arquitetura offline-first e leitura limpa para operadores em campo.',
    problem:
      'Lotes de 1.200 peças se dividiam em dezenas de fardos difíceis de rastrear no papel. Além disso, o Wi-Fi do galpão oscilava e a equipe precisava de uma tela direta para apontar a produção.',
    solution:
      'Aplicação em Next.js e Firestore com cache offline (salva os apontamentos no aparelho quando a rede cai) e cálculo real de aproveitamento dos rolos de malha.',
    stack: ['Next.js', 'Firestore', 'Cache Offline', 'Docker / Cloud Run'],
    metrics: [
      { value: '-100%', label: 'Fichas de papel' },
      { value: 'Por fardo', label: 'Rastreio físico' },
      { value: '< 45ms', label: 'Sincronização' },
      { value: '-35%', label: 'Fechamento de lote' },
    ],
    liveUrl: 'https://www.darkmode.id/pt/sandbox/dora-mes',
    liveLabel: 'Testar Sandbox',
    caseStudyUrl: 'https://www.darkmode.id/pt/case/case-01',
    monolithStratum: 0,
  },
  {
    id: 'santos-prep',
    indexLabel: '02 / 03',
    title: 'Santos PREP — Vendas & Auditoria no Diário Oficial',
    subtitle:
      'Página de vendas de altíssima performance apoiada por um pipeline em Python que auditou aprovações reais no Diário Oficial.',
    year: '2025',
    status: 'NO AR',
    category: 'Dados & Web',
    location: 'Santos, SP',
    imageSrc: '/src/assets/images/obra_paredao_zero_1795779768341.jpg',
    summary:
      'Página estática ultra leve para concurso público de Arquitetura e Engenharia, sustentada por validação automatizada de dados públicos em PDF.',
    problem:
      'Para gerar confiança real nos candidatos, precisávamos comprovar aprovações cruzando a planilha de ex-alunos com centenas de páginas em PDF do Diário Oficial, sem expor dados sensíveis.',
    solution:
      'Script em Python (PyPDF) para limpar nomes e localizar cada convocação nos PDFs públicos, aliado a uma página estática em Next.js que abre instantaneamente no 4G.',
    stack: ['Python (PyPDF)', 'Next.js', 'Tailwind CSS', '100/100 Web Vitals'],
    metrics: [
      { value: '100/100', label: 'Performance Web' },
      { value: '5', label: 'Aprovados no Top 10' },
      { value: '0.00', label: 'Estabilidade (CLS)' },
      { value: '0.8s', label: 'Abertura no 4G' },
    ],
    liveUrl: 'https://resumosantos.vercel.app/',
    liveLabel: 'Ver Página no Ar',
    caseStudyUrl: 'https://www.darkmode.id/pt/case/case-02',
    monolithStratum: 1,
  },
  {
    id: 'use-azevedo',
    indexLabel: '03 / 03',
    title: 'Use Azevedo — E-Commerce & Provador Virtual',
    subtitle:
      'Loja virtual própria para marca de moda feminina plus size com recomendador automático de tamanho e painel administrativo próprio.',
    year: '2025',
    status: 'NO AR',
    category: 'E-Commerce',
    location: 'Rio de Janeiro, BR',
    imageSrc: '/src/assets/images/obra_concreto_vivo_1795779768687.jpg',
    summary:
      'Plataforma full-stack construída para autonomia total da marca, alta conversão mobile e redução drástica de devoluções por tamanho.',
    problem:
      'Tabelas de medidas estáticas geram muita dúvida na compra pelo celular e aumentam as trocas. A marca também precisava sair de plataformas alugadas lentas.',
    solution:
      'E-commerce em Next.js com banco PostgreSQL e Prisma ORM, cálculo automático de caimento (busto, cintura e quadril), painel próprio de estoque e checkout via InfinitePay.',
    stack: ['Next.js', 'PostgreSQL & Prisma', 'Provador Virtual', 'Webhook InfinitePay'],
    metrics: [
      { value: '-42%', label: 'Trocas por tamanho' },
      { value: '0.00', label: 'Estabilidade (CLS)' },
      { value: '< 30s', label: 'Tempo de checkout' },
      { value: '100%', label: 'Painel próprio' },
    ],
    liveUrl: 'https://useazevedo.vercel.app/',
    liveLabel: 'Ver Loja no Ar',
    caseStudyUrl: 'https://www.darkmode.id/pt/case/case-03',
    monolithStratum: 2,
  },
] as const;

export interface LabExperiment {
  id: string;
  numberLabel: string;
  title: string;
  status: 'EM ESTUDO' | 'CONCLUÍDO' | 'ARQUIVADO';
  description: string;
  stack: string[];
  repoUrl: string;
  repoLabel: string;
}

export const LAB_EXPERIMENTS: readonly LabExperiment[] = [
  {
    id: 'digiente-turi',
    numberLabel: '01',
    title: 'Digiente (Project Turi)',
    status: 'EM ESTUDO',
    description:
      'Projeto experimental de simulação de vida artificial em Python, usando arquitetura ECS e redes neurais simples para testar evolução de comportamento.',
    stack: ['Python', 'FastAPI', 'PyTorch', 'Esper ECS'],
    repoUrl: 'https://github.com/felinjob/digient_proj',
    repoLabel: 'github.com/felinjob/digient_proj',
  },
  {
    id: 'echo-organize',
    numberLabel: '02',
    title: 'EchoOrganize (Utilitário FAT32 & ID3)',
    status: 'CONCLUÍDO',
    description:
      'Script criado para organizar cartões SD de players de música dedicados (DAPs), ajustando tags de áudio e capas para carregar a biblioteca muito mais rápido.',
    stack: ['Python', 'Mutagen', 'Pillow'],
    repoUrl: 'https://github.com/felinjob/echo-organizer-dap',
    repoLabel: 'github.com/felinjob/echo-organizer-dap',
  },
  {
    id: 'robo-fretes',
    numberLabel: '03',
    title: 'Robô de Cotação de Fretes & Cadastro',
    status: 'CONCLUÍDO',
    description:
      'Automação RPA que padroniza endereços via Brasil API e consulta fretes nos Correios e Jadlog automaticamente, poupando horas de digitação manual.',
    stack: ['Python', 'BotCity', 'Selenium', 'Pandas'],
    repoUrl: 'https://github.com/felinjob/Cadastros_e_Fretes',
    repoLabel: 'github.com/felinjob/Cadastros_e_Fretes',
  },
  {
    id: 'hollywood-analise',
    numberLabel: '04',
    title: 'Análise Preditiva de Filmes (IMDb)',
    status: 'CONCLUÍDO',
    description:
      'Estudo de ciência de dados cruzando histórico do cinema e processamento de linguagem natural (NLP) para explorar padrões de recepção e viabilidade de roteiros.',
    stack: ['Python', 'NLP', 'Scikit-Learn'],
    repoUrl: 'https://github.com/felinjob/hollywood_analise',
    repoLabel: 'github.com/felinjob/hollywood_analise',
  },
  {
    id: 'resumos-campinas',
    numberLabel: '05',
    title: 'Resumos Campinas (Primeira Versão)',
    status: 'ARQUIVADO',
    description:
      'Primeira versão da página de vendas para concursos municipais que serviu de base para a evolução do projeto Santos PREP.',
    stack: ['Next.js', 'Tailwind CSS'],
    repoUrl: 'https://resumocampinas.vercel.app/',
    repoLabel: 'resumocampinas.vercel.app',
  },
] as const;

export interface StackPillar {
  number: string;
  tag: string;
  title: string;
  summary: string;
  tools: string[];
}

export const STACK_PILLARS: readonly StackPillar[] = [
  {
    number: '01',
    tag: 'WEB',
    title: 'Aplicações Web & Interfaces',
    summary: 'Sistemas internos, páginas de vendas rápidas e lojas virtuais sob medida.',
    tools: ['TypeScript', 'React & Next.js', 'Tailwind CSS', 'Node.js'],
  },
  {
    number: '02',
    tag: 'DADOS',
    title: 'Dados & Backend',
    summary: 'Modelagem de bancos de dados, limpeza de arquivos brutos e integração de APIs.',
    tools: ['Python', 'SQL / PostgreSQL', 'Prisma ORM', 'Firebase / Supabase'],
  },
  {
    number: '03',
    tag: 'AUTOMAÇÃO',
    title: 'Automação & RPA',
    summary: 'Robôs e scripts para eliminar tarefas manuais repetitivas de cadastro e consulta.',
    tools: ['Selenium', 'BotCity', 'Pandas', 'Web Scraping'],
  },
  {
    number: '04',
    tag: 'ESTUDOS & P&D',
    title: 'IA, Simulação & Infra',
    summary: 'Projetos experimentais com modelos preditivos, processamento de texto e deploy.',
    tools: ['Scikit-Learn', 'PyTorch', 'FastAPI', 'Docker'],
  },
] as const;

export const ARTIST_PROFILE = {
  brand: 'darkmode.id',
  name: 'Felipe Teles',
  role: 'Engenheiro de Software & Dados',
  location: 'Rio de Janeiro · BR',
  headline: 'Do audiovisual para o código e os dados.',
  bioParagraphs: [
    'Antes de trabalhar com tecnologia, passei mais de 15 anos dirigindo e editando vídeo. Na ilha de edição, aprendi na prática a cortar o que é desnecessário, organizar informações confusas e guiar a atenção de quem está olhando para a tela.',
    'Hoje levo essa mesma lógica para o desenvolvimento de software e análise de dados. Gosto de entender como a operação funciona na vida real — seja no galpão de uma confecção, no backoffice de uma empresa ou na tela do celular do cliente — para escrever código limpo que resolve o problema sem complicação.',
  ],
  pillars: [
    {
      index: '01.',
      title: 'Foco no problema real',
      text: 'Antes de escolher ferramenta, entendo onde a operação trava e o que realmente precisa ser construído.',
    },
    {
      index: '02.',
      title: 'Telas claras e diretas',
      text: 'Bagagem visual aplicada para criar interfaces legíveis, rápidas e fáceis de usar por qualquer pessoa.',
    },
    {
      index: '03.',
      title: 'Dados e automação na prática',
      text: 'Uso Python e SQL para substituir trabalho braçal em planilhas por rotinas automáticas e confiáveis.',
    },
  ],
  socialLinks: [
    { label: 'GitHub', handle: 'github.com/felinjob', href: 'https://github.com/felinjob' },
    { label: 'LinkedIn', handle: 'linkedin.com/in/felinjob', href: 'https://www.linkedin.com/in/felinjob/' },
    { label: 'Instagram', handle: '@darkmode.id_', href: 'https://www.instagram.com/darkmode.id_' },
    {
      label: 'WhatsApp',
      handle: '+55 (21) 97565-9408',
      href: 'https://wa.me/5521975659408?text=Ol%C3%A1%20Felipe%2C%20vi%20seu%20site%20no%20darkmode.id%20e%20gostaria%20de%20conversar.',
    },
  ],
  projectTypes: [
    'Sistema Web / MES',
    'Dados, Python & Automação (RPA)',
    'E-Commerce ou Página de Alta Performance',
    'Oportunidade em Engenharia de Software & Dados',
  ],
} as const;

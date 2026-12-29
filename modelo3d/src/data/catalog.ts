/** Catálogo de móveis. Medidas padrão em metros; tudo editável na tela. */
export type Mount = 'piso' | 'parede' | 'teto' | 'apoio';
export type Category = 'Sala' | 'Escritório' | 'Cozinha e serviço' | 'Quarto' | 'Banho' | 'Conforto térmico' | 'Outros';

export interface ItemType {
  label: string;
  cat: Category;
  w: number; d: number; h: number;
  color: string;
  mount: Mount;
  /** Cor padrão da almofada; só tipos com este campo deixam trocá-la na tela. */
  cushion?: string;
  /** Altura da base para itens de parede. */
  y?: number;
  /** Não bloqueia passagem nem conta como sobreposição (tapete, cortina). */
  soft?: boolean;
  /** Pode encaixar sob mesas sem aviso. */
  tucks?: boolean;
  table?: boolean;
  /** Ventilador de teto: troca a luminária do ponto, sopra para baixo e tem altura mínima das pás. A base do item é a parte mais baixa. */
  ceilingFan?: boolean;
}

const t = (label: string, cat: Category, w: number, d: number, h: number, color: string, mount: Mount = 'piso', extra: Partial<ItemType> = {}): ItemType =>
  ({ label, cat, w, d, h, color, mount, ...extra });

export const CATALOG = {
  'sofa': t('Sofá', 'Sala', 1.8, 0.9, 0.85, '#b3a48c'),
  'sofa-chaise': t('Sofá com chaise', 'Sala', 2.0, 1.4, 0.85, '#b3a48c'),
  'poltrona': t('Poltrona', 'Sala', 0.8, 0.8, 0.9, '#5d7f78'),
  'canto-alemao': t('Canto alemão com baú', 'Sala', 1.4, 1.3, 0.85, '#a07c58', 'piso', { tucks: true, cushion: '#6f8f86' }),
  'rack': t('Rack', 'Sala', 1.4, 0.4, 0.5, '#b9854f', 'piso', { table: true }),
  'tv': t('TV com pé', 'Sala', 1.1, 0.22, 0.68, '#1b1d21', 'apoio'),
  'tv-parede': t('TV de parede', 'Sala', 1.1, 0.07, 0.63, '#1b1d21', 'parede', { y: 1.1 }),
  'mesa-centro': t('Mesa de centro', 'Sala', 0.8, 0.5, 0.38, '#b9854f', 'piso', { table: true }),
  'aparador': t('Aparador', 'Sala', 1.0, 0.4, 0.8, '#c8975f', 'piso', { table: true }),
  'estante': t('Estante', 'Sala', 0.8, 0.3, 1.8, '#f1efea'),
  'tapete': t('Tapete', 'Sala', 1.6, 1.2, 0.015, '#c9bda6', 'piso', { soft: true }),
  'luminaria': t('Luminária de piso', 'Sala', 0.35, 0.35, 1.6, '#2f3136'),
  'planta': t('Planta em vaso', 'Sala', 0.4, 0.4, 0.95, '#b5643c'),
  'quadro': t('Quadro', 'Sala', 0.6, 0.03, 0.8, '#d7a35a', 'parede', { y: 1.2, soft: true }),
  'cortina': t('Cortina', 'Sala', 1.0, 0.1, 2.3, '#e9e4da', 'parede', { y: 0.04, soft: true }),

  'mesa-jantar': t('Mesa de jantar', 'Escritório', 1.2, 0.75, 0.76, '#b9854f', 'piso', { table: true }),
  'mesa-redonda': t('Mesa redonda', 'Escritório', 0.9, 0.9, 0.76, '#f1efea', 'piso', { table: true }),
  'mesa-pe-central': t('Mesa de pé central', 'Escritório', 1.0, 0.7, 0.76, '#b9854f', 'piso', { table: true }),
  'mesa-dobravel': t('Mesa dobrável', 'Escritório', 0.6, 0.5, 0.72, '#3a3d42', 'piso', { table: true }),
  // Medidas da GenioDesk PRO, conferidas no site do fabricante em 25/12/2026: tampo de 120 × 70 × 2,5 cm, altura de 66 a 129 cm.
  'mesa-elevatoria': t('Mesa com regulagem de altura', 'Escritório', 1.2, 0.7, 0.75, '#232428', 'piso', { table: true }),
  'cadeira': t('Cadeira', 'Escritório', 0.45, 0.5, 0.88, '#b9854f', 'piso', { tucks: true }),
  'banqueta': t('Banqueta', 'Escritório', 0.38, 0.38, 0.65, '#d9b778', 'piso', { tucks: true }),
  'escrivaninha': t('Escrivaninha', 'Escritório', 1.2, 0.6, 0.75, '#c8975f', 'piso', { table: true }),
  'cadeira-gamer': t('Cadeira gamer', 'Escritório', 0.65, 0.65, 1.25, '#26282d', 'piso', { tucks: true }),
  'monitor': t('Monitor', 'Escritório', 0.6, 0.2, 0.46, '#1b1d21', 'apoio'),

  'bancada-dupla': t('Bancada planejada para dois', 'Escritório', 2.34, 0.55, 0.75, '#c8975f', 'piso', { table: true }),
  'gabinete-gamer': t('Gabinete gamer', 'Escritório', 0.22, 0.45, 0.46, '#1b1d21', 'piso', { tucks: true }),
  'monitor-braco': t('Monitor em braço articulado', 'Escritório', 0.62, 0.2, 0.46, '#1b1d21', 'apoio'),
  'notebook': t('Notebook', 'Escritório', 0.36, 0.25, 0.24, '#8d9194', 'apoio'),

  'geladeira': t('Geladeira', 'Cozinha e serviço', 0.7, 0.7, 1.8, '#a9acad'),
  'bancada-pia': t('Bancada com pia', 'Cozinha e serviço', 1.2, 0.55, 0.92, '#f3f2ee'),
  'bancada-cooktop': t('Cooktop com forno', 'Cozinha e serviço', 0.65, 0.55, 0.92, '#f3f2ee'),
  'balcao': t('Balcão com portas', 'Cozinha e serviço', 0.8, 0.5, 0.92, '#f3f2ee', 'piso', { table: true }),
  'bancada-apoio': t('Bancada de apoio', 'Cozinha e serviço', 0.9, 0.35, 0.9, '#c8975f', 'piso', { table: true }),
  'bancada-vazada': t('Bancada com prateleiras', 'Cozinha e serviço', 1.0, 0.42, 0.95, '#b9854f', 'piso', { table: true }),
  'fruteira': t('Fruteira com rodízios', 'Cozinha e serviço', 0.46, 0.35, 0.8, '#d9b866', 'piso', { table: true }),
  'fogao': t('Fogão de piso', 'Cozinha e serviço', 0.52, 0.6, 0.92, '#e9e9e6'),
  'lava-seca': t('Lava e seca', 'Cozinha e serviço', 0.6, 0.6, 0.85, '#7c8083', 'piso', { table: true }),
  'tanque': t('Tanque', 'Cozinha e serviço', 0.5, 0.45, 0.85, '#f4f4f2'),
  'balcao-nicho': t('Balcão com nicho e porta', 'Cozinha e serviço', 0.6, 0.55, 0.92, '#f3f2ee', 'piso', { table: true }),
  'bancada-tanque': t('Bancada com tanque', 'Cozinha e serviço', 0.75, 0.45, 0.92, '#f4f4f2', 'piso', { table: true }),
  'armario-aereo': t('Armário aéreo', 'Cozinha e serviço', 1.2, 0.35, 0.75, '#f3f2ee', 'parede', { y: 1.45 }),
  'armario-basculante': t('Armário aéreo basculante', 'Cozinha e serviço', 0.77, 0.35, 0.4, '#f3f2ee', 'parede', { y: 1.88 }),
  'nicho-microondas': t('Nicho com micro-ondas', 'Cozinha e serviço', 0.75, 0.38, 0.42, '#f3f2ee', 'parede', { y: 1.45 }),
  'prateleira': t('Prateleira', 'Cozinha e serviço', 0.8, 0.22, 0.04, '#c8975f', 'parede', { y: 1.5 }),
  // Medida de referência de torre com o robô encaixado, arredondada de aparelhos à venda; conferir antes de comprar.
  'aspirador-robo': t('Aspirador robô', 'Cozinha e serviço', 0.35, 0.5, 0.5, '#f4f4f2'),

  'cama-casal': t('Cama de casal', 'Quarto', 1.38, 1.98, 1.15, '#34363b'),
  'cama-solteiro': t('Cama de solteiro', 'Quarto', 0.88, 1.95, 0.9, '#c8975f'),
  'berco': t('Berço', 'Quarto', 1.3, 0.68, 1.0, '#f5f4f0'),
  'criado-mudo': t('Criado-mudo', 'Quarto', 0.4, 0.38, 0.5, '#f3f2ee', 'piso', { table: true }),
  'guarda-roupa': t('Guarda-roupa de correr', 'Quarto', 2.0, 0.6, 2.25, '#eceae5'),
  'guarda-roupa-portas': t('Guarda-roupa de abrir', 'Quarto', 0.9, 0.5, 2.0, '#f3f2ee'),
  'comoda': t('Cômoda', 'Quarto', 0.8, 0.45, 0.85, '#f3f2ee', 'piso', { table: true }),
  'estante-baixa': t('Estante baixa', 'Quarto', 0.75, 0.32, 0.75, '#b3282d', 'piso', { table: true }),
  'estante-parede': t('Estante de parede', 'Quarto', 0.9, 0.3, 0.4, '#f3f2ee', 'parede', { y: 1.4 }),
  'cama-box': t('Box de solteiro com grade', 'Quarto', 1.88, 0.88, 0.6, '#b9b2a6'),
  'mini-cama': t('Cama infantil com grade', 'Quarto', 1.94, 0.95, 0.6, '#c8975f'),
  'guarda-roupa-palhinha': t('Guarda-roupa de palhinha', 'Quarto', 1.785, 0.45, 2, '#a07c58'),
  'estante-aco': t('Estante de aço', 'Quarto', 0.77, 0.25, 0.77, '#c8201f', 'piso', { table: true }),
  'mesa-infantil': t('Mesa infantil', 'Quarto', 0.5, 0.5, 0.46, '#2f4a80', 'piso', { table: true }),
  'cadeira-infantil': t('Cadeira infantil', 'Quarto', 0.28, 0.3, 0.52, '#e6b92f', 'piso', { tucks: true }),
  'porta-carrinhos': t('Caminhão porta-carrinhos', 'Quarto', 0.95, 0.12, 0.5, '#5f86a3', 'parede', { y: 1.5 }),
  'cesto': t('Cesto de pelúcias', 'Quarto', 0.35, 0.35, 0.38, '#4d6b8c'),

  'cama-bau': t('Cama de casal com baú', 'Quarto', 1.38, 1.92, 1.15, '#a07c58'),
  'roupeiro-planejado': t('Roupeiro planejado até o teto', 'Quarto', 0.96, 0.55, 2.46, '#f1efea'),
  // Embaixo, gavetas e barra ao alcance da criança; em cima, maleiro dos adultos.
  'roupeiro-infantil': t('Roupeiro infantil até o teto', 'Quarto', 0.7, 0.55, 2.46, '#f1efea'),
  // Sob medida: por fora, 92 cm é quase o máximo que a porta do dormitório 2 deixa passar com 198 cm de comprimento.
  'beliche': t('Beliche de solteiro', 'Quarto', 0.92, 1.98, 1.6, '#c8975f'),
  // Deitado como o box: a frente (+z) é a lateral por onde se sobe e onde ficam os gavetões.
  'beliche-gavetas': t('Beliche de solteiro com gavetões', 'Quarto', 1.98, 0.92, 1.7, '#c8975f'),
  'armario-portas': t('Armário de portas com prateleiras', 'Quarto', 1.05, 0.35, 1.745, '#f1efea'),
  'armario-correr': t('Armário baixo de correr', 'Quarto', 0.7, 0.35, 0.845, '#f1efea'),
  'armario-ponte': t('Armário em ponte sobre a cama', 'Quarto', 1.38, 0.35, 0.76, '#f1efea', 'parede', { y: 1.7 }),
  // Medida de referência de cofre residencial de piso; conferir antes de comprar.
  'cofre': t('Cofre', 'Quarto', 0.4, 0.35, 0.4, '#3a3e44'),
  // Medida de referência de painel estofado, conferir antes de comprar. A base fica acima do colchão: uma cama de até 60 cm cabe embaixo.
  'encosto-cama': t('Encosto de cama', 'Quarto', 1.4, 0.06, 0.6, '#9a8c7c', 'parede', { y: 0.6 }),

  'vaso-sanitario': t('Vaso sanitário', 'Banho', 0.37, 0.62, 0.78, '#f6f6f4'),
  'lavatorio': t('Lavatório', 'Banho', 0.5, 0.42, 0.85, '#f6f6f4'),
  'espelheira': t('Espelheira', 'Banho', 0.5, 0.13, 0.65, '#33353a', 'parede', { y: 1.25 }),
  'box': t('Box de vidro', 'Banho', 0.9, 0.04, 1.9, '#1f2023'),
  'chuveiro': t('Chuveiro', 'Banho', 0.25, 0.4, 0.1, '#c5c8ca', 'parede', { y: 2.02, soft: true }),

  'ventilador-teto': t('Ventilador de teto', 'Conforto térmico', 1.1, 1.1, 0.3, '#f1efea', 'teto', { ceilingFan: true }),
  'ventilador-plafon': t('Ventilador de teto compacto', 'Conforto térmico', 0.5, 0.5, 0.2, '#f1efea', 'teto', { ceilingFan: true }),
  'ventilador-parede': t('Ventilador de parede', 'Conforto térmico', 0.5, 0.35, 0.55, '#26282d', 'parede', { y: 1.75 }),
  'ventilador-coluna': t('Ventilador de coluna', 'Conforto térmico', 0.42, 0.42, 1.25, '#1f2023'),
  'ventilador-torre': t('Ventilador torre', 'Conforto térmico', 0.28, 0.28, 1.0, '#33353a'),
  'circulador': t('Circulador de ar', 'Conforto térmico', 0.35, 0.28, 0.4, '#33353a', 'apoio'),
  'climatizador': t('Climatizador evaporativo', 'Conforto térmico', 0.38, 0.32, 0.8, '#eef0f1'),
  'desumidificador': t('Desumidificador', 'Conforto térmico', 0.34, 0.24, 0.5, '#eef0f1'),
  'ar-portatil': t('Ar-condicionado portátil', 'Conforto térmico', 0.42, 0.36, 0.72, '#eef0f1'),
  'duto-janela': t('Duto do ar portátil com vedação, aparelho à esquerda', 'Conforto térmico', 0.74, 1.5, 1.54, '#eef0f1', 'piso', { y: 0.66, soft: true }),
  'duto-janela-direita': t('Duto do ar portátil com vedação, aparelho à direita', 'Conforto térmico', 0.67, 0.3, 1.54, '#eef0f1', 'piso', { y: 0.66, soft: true }),
  'ar-portatil-12': t('Ar-condicionado portátil de 12.000 BTU/h', 'Conforto térmico', 0.42, 0.36, 0.72, '#eef0f1'),
  'duto-area-servico': t('Duto do ar portátil para a janela da área de serviço', 'Conforto térmico', 0.42, 0.915, 1.16, '#eef0f1', 'piso', { y: 0.67, soft: true }),
  'duto-porta-terraco': t('Duto do ar portátil para a porta do terraço', 'Conforto térmico', 0.402, 0.247, 2.07, '#eef0f1', 'piso', { y: 0.08, soft: true }),
  'cortina-blackout': t('Cortina blackout', 'Conforto térmico', 1.4, 0.1, 2.3, '#6d7480', 'parede', { y: 0.04, soft: true }),
  'persiana-interna': t('Persiana interna', 'Conforto térmico', 1.35, 0.06, 1.35, '#e6dfd0', 'parede', { y: 0.92, soft: true }),
  'rolo-interno': t('Rolô interno', 'Conforto térmico', 1.35, 0.07, 1.35, '#d8d2c4', 'parede', { y: 0.92, soft: true }),

  'sob-medida': t('Móvel sob medida', 'Outros', 0.8, 0.4, 0.8, '#8fb3ad'),
} satisfies Record<string, ItemType>;

export type TypeId = keyof typeof CATALOG;
export const typeOf = (id: TypeId): ItemType => CATALOG[id];
export const CATEGORIES: Category[] = ['Sala', 'Escritório', 'Cozinha e serviço', 'Quarto', 'Banho', 'Conforto térmico', 'Outros'];

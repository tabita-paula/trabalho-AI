export type WardrobeCategory = 'look' | 'sapatos' | 'acessorio' | 'cabelo'
export type Silhouette = 'gown' | 'suit' | 'jumpsuit' | 'set' | 'resort' | 'mini'
export type AccessoryShape = 'crown' | 'earrings' | 'bag' | 'glasses' | 'scarf' | 'necklace'
export type HairShape = 'bun' | 'curls' | 'pixie' | 'braid'
export type ShoeShape = 'heels' | 'boots' | 'sandals' | 'sneakers'

export type FashionTheme = {
  id: string
  name: string
  subtitle: string
  brief: string
  tags: string[]
  color: string
  colorName: string
}

export type WardrobeItem = {
  id: string
  name: string
  category: WardrobeCategory
  description: string
  color: string
  accent: string
  tags: string[]
  silhouette?: Silhouette
  shape?: AccessoryShape | HairShape | ShoeShape
}

export type OutfitSelection = Record<WardrobeCategory, string>

export const THEMES: FashionTheme[] = [
  { id: 'gala-cosmica', name: 'Gala Cósmica', subtitle: 'Uma noite entre estrelas', brief: 'Brilhe como se a galáxia inteira fosse o seu tapete vermelho.', tags: ['gala', 'elegante', 'noite', 'estrelas'], color: '#b88cff', colorName: 'lilás cósmico' },
  { id: 'festival-neon', name: 'Festival Neon', subtitle: 'Luzes, música e atitude', brief: 'Misture energia de pista com cores que não passam despercebidas.', tags: ['neon', 'festival', 'futurista', 'urbano'], color: '#53e1d4', colorName: 'turquesa elétrico' },
  { id: 'jardim-encantado', name: 'Jardim Encantado', subtitle: 'Primavera em movimento', brief: 'Traga flores, leveza e um toque de fantasia para a passarela.', tags: ['floral', 'jardim', 'romantico', 'leve'], color: '#ff93b6', colorName: 'rosa pétala' },
  { id: 'praia-dourada', name: 'Praia Dourada', subtitle: 'Sol até o último look', brief: 'Crie um visual fresco, tropical e pronto para um pôr do sol especial.', tags: ['praia', 'tropical', 'leve', 'solar'], color: '#ffca68', colorName: 'dourado solar' },
  { id: 'pop-retro', name: 'Pop Retrô', subtitle: 'Um flashback cheio de estilo', brief: 'Resgate uma silhueta divertida com personalidade de outra década.', tags: ['retro', 'pop', 'disco', 'colorido'], color: '#ff7f91', colorName: 'coral pop' },
  { id: 'cidade-futurista', name: 'Cidade Futurista', subtitle: 'O amanhã chegou primeiro', brief: 'Pense em linhas marcantes, brilho controlado e confiança urbana.', tags: ['futurista', 'urbano', 'neon', 'metalico'], color: '#8cb7ff', colorName: 'azul holográfico' },
]

export const WARDROBE: WardrobeItem[] = [
  { id: 'vestido-constelacao', name: 'Vestido Constelação', category: 'look', description: 'Longo, fluido e cheio de brilho suave', color: '#7550a8', accent: '#f5d98a', tags: ['gala', 'elegante', 'noite', 'estrelas'], silhouette: 'gown' },
  { id: 'macacao-prisma', name: 'Macacão Prisma', category: 'look', description: 'Recortes gráficos com energia de pista', color: '#21a99f', accent: '#b9fff4', tags: ['neon', 'festival', 'futurista', 'urbano'], silhouette: 'jumpsuit' },
  { id: 'conjunto-florido', name: 'Conjunto Florido', category: 'look', description: 'Duas peças leves com clima de jardim', color: '#e6809d', accent: '#ffe3a7', tags: ['floral', 'jardim', 'romantico', 'leve'], silhouette: 'set' },
  { id: 'saia-sol', name: 'Saia do Sol', category: 'look', description: 'Tecido arejado para um fim de tarde dourado', color: '#e9a94e', accent: '#fff0bd', tags: ['praia', 'tropical', 'leve', 'solar'], silhouette: 'resort' },
  { id: 'mini-disco', name: 'Mini Disco', category: 'look', description: 'Silhueta retrô com um toque bem pop', color: '#dd527f', accent: '#ffc6dd', tags: ['retro', 'pop', 'disco', 'colorido'], silhouette: 'mini' },
  { id: 'terno-orbita', name: 'Terno Órbita', category: 'look', description: 'Alfaiataria moderna com presença futurista', color: '#465785', accent: '#9ee8e3', tags: ['futurista', 'urbano', 'neon', 'metalico'], silhouette: 'suit' },
  { id: 'salto-luz', name: 'Salto Luz', category: 'sapatos', description: 'Salto delicado com detalhe luminoso', color: '#e5d3ff', accent: '#b88cff', tags: ['gala', 'elegante', 'noite', 'estrelas'], shape: 'heels' },
  { id: 'bota-pista', name: 'Bota Pista', category: 'sapatos', description: 'Bota marcante pronta para dançar', color: '#263f43', accent: '#53e1d4', tags: ['neon', 'festival', 'futurista', 'urbano'], shape: 'boots' },
  { id: 'sandalia-mar', name: 'Sandália Maré', category: 'sapatos', description: 'Tiras leves para caminhar no verão', color: '#d99c63', accent: '#fff0bd', tags: ['praia', 'tropical', 'leve', 'solar'], shape: 'sandals' },
  { id: 'sapatilha-jardim', name: 'Sapatilha Jardim', category: 'sapatos', description: 'Conforto com um pequeno laço floral', color: '#e7a7b5', accent: '#ffe3a7', tags: ['floral', 'jardim', 'romantico', 'leve'], shape: 'heels' },
  { id: 'tenis-retro', name: 'Tênis Retrô', category: 'sapatos', description: 'Solado divertido inspirado nos anos 80', color: '#f0a33b', accent: '#ff7f91', tags: ['retro', 'pop', 'disco', 'colorido'], shape: 'sneakers' },
  { id: 'bota-holo', name: 'Bota Holográfica', category: 'sapatos', description: 'Acabamento espelhado, sem exagerar no brilho', color: '#8cb7ff', accent: '#dce9ff', tags: ['futurista', 'urbano', 'neon', 'metalico'], shape: 'boots' },
  { id: 'tiara-celeste', name: 'Tiara Celeste', category: 'acessorio', description: 'Pontos de luz para completar a noite', color: '#f5d98a', accent: '#b88cff', tags: ['gala', 'elegante', 'noite', 'estrelas'], shape: 'crown' },
  { id: 'bolsa-festival', name: 'Bolsa Festival', category: 'acessorio', description: 'Mini bolsa colorida com alça curta', color: '#1c827e', accent: '#8ff8eb', tags: ['neon', 'festival', 'futurista', 'urbano'], shape: 'bag' },
  { id: 'colar-flor', name: 'Colar Flor de Chá', category: 'acessorio', description: 'Um detalhe delicado inspirado em pétalas', color: '#ffdae7', accent: '#e6809d', tags: ['floral', 'jardim', 'romantico', 'leve'], shape: 'necklace' },
  { id: 'oculos-solar', name: 'Óculos Solar', category: 'acessorio', description: 'Lentes coloridas para o pôr do sol', color: '#ffca68', accent: '#a35b4b', tags: ['praia', 'tropical', 'leve', 'solar'], shape: 'glasses' },
  { id: 'brinco-disco', name: 'Brinco Disco', category: 'acessorio', description: 'Argolas grandes com charme vintage', color: '#ffc04d', accent: '#dd527f', tags: ['retro', 'pop', 'disco', 'colorido'], shape: 'earrings' },
  { id: 'viseira-holo', name: 'Viseira Holo', category: 'acessorio', description: 'Forma escultural e acabamento metálico', color: '#b0c9ff', accent: '#465785', tags: ['futurista', 'urbano', 'neon', 'metalico'], shape: 'glasses' },
  { id: 'coque-estelar', name: 'Coque Estelar', category: 'cabelo', description: 'Coque elegante com mechas polidas', color: '#38263b', accent: '#d7b384', tags: ['gala', 'elegante', 'noite', 'estrelas'], shape: 'bun' },
  { id: 'pixie-neon', name: 'Pixie Neon', category: 'cabelo', description: 'Corte curto com cor de fantasia', color: '#235e63', accent: '#8ff8eb', tags: ['neon', 'festival', 'futurista', 'urbano'], shape: 'pixie' },
  { id: 'trancas-jardim', name: 'Tranças de Jardim', category: 'cabelo', description: 'Tranças macias com toque romântico', color: '#70452e', accent: '#e9a94e', tags: ['floral', 'jardim', 'romantico', 'leve'], shape: 'braid' },
  { id: 'cachos-sol', name: 'Cachos de Verão', category: 'cabelo', description: 'Cachos volumosos iluminados pelo sol', color: '#492f25', accent: '#d79a48', tags: ['praia', 'tropical', 'leve', 'solar'], shape: 'curls' },
  { id: 'rabo-pop', name: 'Rabo de Cavalo Pop', category: 'cabelo', description: 'Volume retrô para uma entrada divertida', color: '#562c47', accent: '#ff7f91', tags: ['retro', 'pop', 'disco', 'colorido'], shape: 'bun' },
  { id: 'corte-orbita', name: 'Corte Órbita', category: 'cabelo', description: 'Visual geométrico de outra dimensão', color: '#34384d', accent: '#8cb7ff', tags: ['futurista', 'urbano', 'neon', 'metalico'], shape: 'pixie' },
]

export const CATEGORY_LABELS: Record<WardrobeCategory, string> = {
  look: 'Peça principal',
  sapatos: 'Sapatos',
  acessorio: 'Acessório',
  cabelo: 'Cabelo',
}

export const DEFAULT_SELECTION: OutfitSelection = {
  look: 'vestido-constelacao',
  sapatos: 'salto-luz',
  acessorio: 'tiara-celeste',
  cabelo: 'coque-estelar',
}

export function itemById(id: string): WardrobeItem {
  const item = WARDROBE.find(entry => entry.id === id)
  if (!item) throw new Error(`Peça de look desconhecida: ${id}`)
  return item
}

export function itemsFor(category: WardrobeCategory): WardrobeItem[] {
  return WARDROBE.filter(item => item.category === category)
}

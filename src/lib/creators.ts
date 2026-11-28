import { images } from "./data";

export type Creator = {
  id: string;
  name: string;
  handle: string;
  initials: string;
  location: string;
  specialty: string;
  tone: string;
  collection: string;
  image: string;
  introduction: string;
  biography: string;
  philosophy: string;
  works: string[];
};

export const creators: Creator[] = [
  {
    id: "nova-sato",
    name: "Nova Sato",
    handle: "@novasato",
    initials: "NS",
    location: "São Paulo, Brasil",
    specialty: "Arte 3D",
    tone: "emerald",
    collection: "Identidades em Camadas",
    image: images.emerald,
    introduction: "Personagens de outro mundo, com um pouco de todos nós.",
    biography:
      "Nova começou desenhando passageiros do metrô em pequenos cadernos. Hoje, transforma esses encontros em personagens tridimensionais: expressões silenciosas, roupas cheias de pistas e objetos que guardam histórias. Seu ateliê mistura argila, modelagem digital e playlists que nunca terminam.",
    philosophy:
      "Cada personagem é um retrato de quem ainda estamos nos tornando. A técnica abre a porta; é a personalidade que faz alguém ficar.",
    works: ["emerald-ape", "emerald-ape-2", "emerald-ape-3"],
  },
  {
    id: "teo-vilar",
    name: "Téo Vilar",
    handle: "@teovilar",
    initials: "TV",
    location: "Belo Horizonte, Brasil",
    specialty: "Ilustração",
    tone: "violet",
    collection: "Pequenas Pausas",
    image: images.sage,
    introduction: "Um olhar gentil para o lado inesperado do cotidiano.",
    biography:
      "Entre cafés, caminhadas e uma coleção de chapéus, Téo cria figuras que parecem velhos conhecidos. Vindo da ilustração editorial, levou para o digital o prazer das texturas imperfeitas e das cores suaves. Pequenas Pausas nasceu de um desejo simples: fazer a internet respirar um pouco mais devagar.",
    philosophy:
      "Uma obra não precisa fazer barulho para ser lembrada. Às vezes, basta um olhar que acolhe.",
    works: ["sage-nomad", "cosmic-bloom", "violet-nomad"],
  },
  {
    id: "lia-okada",
    name: "Lia Okada",
    handle: "@liaokada",
    initials: "LO",
    location: "Curitiba, Brasil",
    specialty: "Arte 3D",
    tone: "sage",
    collection: "Entre o Clássico e o Caos",
    image: images.ivory,
    introduction: "Retratos que vestem elegância e desafiam as convenções.",
    biography:
      "Lia trocou os bastidores do figurino por um estúdio de escultura digital. Ainda pensa em silhuetas, tecidos e gestos, mas agora suas criações podem existir em qualquer universo. Sua série explora o contraste entre poses formais e personalidades absolutamente indomáveis.",
    philosophy:
      "O detalhe de uma gola pode contar tanto quanto uma expressão. Gosto de deixar essas duas histórias conversarem.",
    works: ["ivory-baron", "ivory-baron-2", "ivory-baron-3"],
  },
  {
    id: "maya-sol",
    name: "Maya Sol",
    handle: "@mayasol",
    initials: "MS",
    location: "Recife, Brasil",
    specialty: "Música",
    tone: "gold",
    collection: "Frequência Solar",
    image: images.golden,
    introduction:
      "Cor, ritmo e personagens que parecem ter uma trilha própria.",
    biography:
      "Produtora musical e artista visual, Maya desenha ouvindo as batidas que acabou de criar. Cresceu entre discos, ensaios de maracatu e paredes cobertas de pôsteres. Frequência Solar é seu encontro entre retrato e som: cada figura começa com uma sensação musical e ganha forma, cor e atitude.",
    philosophy:
      "Eu penso na cor como penso no som: camadas que se encontram para fazer o corpo sentir alguma coisa.",
    works: ["golden-beat", "golden-frequency", "golden-signal"],
  },
  {
    id: "caio-nunes",
    name: "Caio Nunes",
    handle: "@caionunes",
    initials: "CN",
    location: "Lisboa, Portugal",
    specialty: "Generativa",
    tone: "copper",
    collection: "Acasos Programados",
    image: images.ivory,
    introduction:
      "Regras bem desenhadas. Resultados deliciosamente imprevisíveis.",
    biography:
      "Caio aprendeu a programar tentando fazer um desenho mudar de forma sozinho. Essa curiosidade virou seu processo: criar sistemas, observar as surpresas e escolher os encontros mais interessantes. Seu trabalho aproxima o raciocínio da arquitetura e a liberdade de um caderno de rascunhos.",
    philosophy:
      "O código é o começo da conversa. A melhor parte aparece quando a imagem responde algo que eu não esperava.",
    works: ["neon-vessel", "neon-vessel-2", "neon-vessel-3"],
  },
  {
    id: "nilo-costa",
    name: "Nilo Costa",
    handle: "@nilocosta",
    initials: "NC",
    location: "Rio de Janeiro, Brasil",
    specialty: "Ilustração",
    tone: "ochre",
    collection: "Dias em Technicolor",
    image: images.golden,
    introduction:
      "A energia das ruas, traduzida em retratos com alma de pôster.",
    biography:
      "O primeiro estúdio de Nilo foi uma mesa na varanda. Entre a luz da tarde e os sons da vizinhança, começou a combinar desenho, colagem e referências da cultura de rua. Hoje, leva essa mesma mistura para personagens de cores quentes e composições que parecem prestes a se mover.",
    philosophy:
      "Quero que cada imagem tenha a energia de encontrar uma música boa por acaso, no meio do caminho para casa.",
    works: ["golden-beat-2", "golden-frequency-2", "golden-signal-2"],
  },
];

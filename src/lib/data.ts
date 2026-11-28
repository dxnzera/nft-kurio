export type { Nft } from "../api/contracts";
export const images = {
  emerald: "/images/emerald-ape.webp",
  sage: "/images/sage-nomad.webp",
  ivory: "/images/ivory-baron.webp",
  golden: "/images/golden-beat.webp",
};

export const articles = [
  {
    title: "Como funciona a propriedade de NFTs",
    image: images.ivory,
    date: "12 de setembro",
    minutes: 6,
    description: "Aprenda a colecionar, negociar e verificar ativos digitais.",
    body: "Um NFT é um registro único de propriedade associado a um ativo digital. Antes de colecionar, verifique a coleção, o contrato e a procedência da obra. Ter um token não transfere automaticamente os direitos autorais: confira sempre os termos do criador.",
  },
  {
    title: "10 artistas digitais para acompanhar",
    image: images.emerald,
    date: "13 de setembro",
    minutes: 2,
    description: "Conheça criadores que moldam a cultura digital.",
    body: "Explore artistas com uma linguagem própria, acompanhe seus processos e conheça suas comunidades. Na Kurio, cada coleção oferece uma nova perspectiva sobre identidade, movimento e cultura digital. Descubra o trabalho antes de decidir fazer parte dele.",
  },
  {
    title: "Raridade, atributos e procedência",
    image: images.sage,
    date: "15 de setembro",
    minutes: 3,
    description:
      "Entenda raridade, procedência, direitos autorais e utilidade.",
    body: "A edição, os atributos e a história de uma obra ajudam a entender sua singularidade. Consulte os metadados, a origem da coleção e os direitos associados. Raridade é apenas uma das características de uma peça; escolha obras que façam sentido para sua coleção.",
  },
  {
    title: "Como proteger sua carteira",
    image: images.golden,
    date: "15 de setembro",
    minutes: 2,
    description: "Proteja sua carteira, seus ativos e sua identidade.",
    body: "Mantenha sua frase de recuperação em um lugar seguro e nunca a compartilhe. Verifique o endereço do site e leia as permissões antes de assinar uma transação. Uma carteira confiável não solicita sua frase de recuperação para conectar a um marketplace.",
  },
];

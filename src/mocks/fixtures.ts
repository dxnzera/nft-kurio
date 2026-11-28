import Decimal from "decimal.js";
import type { Nft, Profile, Wallet } from "../api/contracts";
import { images } from "../lib/data";
const firstPage: Omit<
  Nft,
  "images" | "editions" | "version" | "rating" | "reviewCount" | "reviews"
>[] = [
  {
    id: "emerald-ape",
    name: "Emerald Ape #042",
    token: "0042",
    price: "1.19",
    image: images.emerald,
    category: "Arte digital",
    network: "Ethereum",
    edition: "1/50",
  },
  {
    id: "sage-nomad",
    name: "Sage Nomad #009",
    token: "0009",
    price: "1.69",
    image: images.sage,
    category: "Arte digital",
    network: "Ethereum",
    edition: "1/10",
  },
  {
    id: "neon-vessel",
    name: "Neon Vessel #552",
    token: "0552",
    price: "1.99",
    oldPrice: "2.29",
    image: images.ivory,
    category: "Arte 3D",
    network: "Polygon",
    edition: "1/10",
    rare: true,
  },
  {
    id: "cosmic-bloom",
    name: "Cosmic Bloom #118",
    token: "0118",
    price: "1.29",
    image: images.sage,
    category: "Fotografia",
    network: "Solana",
    edition: "1/50",
  },
  {
    id: "violet-nomad",
    name: "Violet Nomad #314",
    token: "0314",
    price: "1.39",
    image: images.sage,
    category: "Colecionáveis",
    network: "Ethereum",
    edition: "1/1",
  },
  {
    id: "ivory-baron",
    name: "Ivory Baron #088",
    token: "0088",
    price: "1.79",
    image: images.ivory,
    category: "Arte 3D",
    network: "Ethereum",
    edition: "1/10",
  },
  {
    id: "golden-beat",
    name: "Golden Beat #207",
    token: "0207",
    price: "0.99",
    image: images.golden,
    category: "Música",
    network: "Polygon",
    edition: "1/50",
  },
  {
    id: "golden-frequency",
    name: "Golden Frequency #071",
    token: "0071",
    price: "0.59",
    image: images.golden,
    category: "Generativa",
    network: "Solana",
    edition: "1/10",
  },
  {
    id: "golden-signal",
    name: "Golden Signal #160",
    token: "0160",
    price: "0.39",
    image: images.golden,
    category: "Música",
    network: "Ethereum",
    edition: "ABERTA",
  },
];

export function createCatalog(): Nft[] {
  return [0, 1, 2, 3].flatMap((page) =>
    firstPage.map((nft, index) => {
      const token = page
        ? String(Number(nft.token) + page * 1000).padStart(4, "0")
        : nft.token;
      const id = page ? `${nft.id}-${page + 1}` : nft.id;
      return {
        ...nft,
        id,
        token,
        name: page ? `${nft.name.split(" #")[0]} #${token}` : nft.name,
        price: new Decimal(nft.price)
          .plus(new Decimal(page).times("0.1"))
          .plus(page ? new Decimal(index).times("0.01") : 0)
          .toFixed(),
        oldPrice: page ? undefined : nft.oldPrice,
        images: [nft.image, nft.image, nft.image, nft.image],
        editions: [
          { id: "1/1", available: id === "neon-vessel" ? 0 : 1 },
          { id: "1/10", available: 10 },
          { id: "1/50", available: 50 },
          { id: "ABERTA", available: 99 },
        ],
        rating: "4.8",
        reviewCount: 19,
        reviews: [
          {
            author: "Marina C.",
            text: "Uma peça cheia de personalidade. Os detalhes e as cores são incríveis.",
          },
          {
            author: "Pedro A.",
            text: "A coleção tem uma identidade muito própria. Gostei de conhecer o processo do artista.",
          },
        ],
        version: 1,
      };
    }),
  );
}
export type FixtureUser = {
  id: string;
  passwordHash: string;
  passwordSalt?: string;
  profile: Profile;
  favorites: string[];
  wallets: Wallet[];
};
export function createUsers(): FixtureUser[] {
  const users: FixtureUser[] = [
    {
      id: "admin",
      passwordHash:
        "8a18a9fc530405c3f3fb0f314bd4d82240c14a99f05e4ab182cfb3b4116505ae",
      profile: {
        displayName: "Administrador",
        username: "admin",
        email: "admin@kurio.test",
        walletName: "Principal",
        ens: "admin",
      },
      favorites: [],
      wallets: [
        {
          id: "admin-main",
          name: "Administrador",
          nickname: "Principal",
          network: "Ethereum",
          address: "0x1234567890123456789012345678901234567890",
          type: "MetaMask",
          email: "admin@kurio.test",
          profileName: "admin",
          ens: "admin",
          referral: "",
          primary: true,
        },
      ],
    },
    {
      id: "nova",
      passwordHash:
        "77444c307945b3db6a72fb9c03cd8e34a2be1cebd42a491c204ae1e97c57e6f5",
      profile: {
        displayName: "Nova Sato",
        username: "nova",
        email: "nova@example.com",
        walletName: "Principal",
        ens: "nova",
      },
      favorites: [],
      wallets: [
        {
          id: "nova-main",
          name: "Nova Sato",
          nickname: "Principal",
          network: "Ethereum",
          address: "0x1234567890123456789012345678901234567890",
          type: "MetaMask",
          email: "nova@example.com",
          profileName: "nova",
          ens: "nova",
          referral: "",
          primary: true,
        },
      ],
    },
  ];
  return users.map((user) => ({ ...user, passwordSalt: user.profile.email }));
}

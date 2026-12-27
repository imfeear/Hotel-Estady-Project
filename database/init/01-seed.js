/* global ObjectId */

const databaseName = process.env.MONGO_INITDB_DATABASE;

if (!databaseName) {
  throw new Error("MONGO_INITDB_DATABASE must be defined");
}

const applicationDb = db.getSiblingDB(databaseName);
const createdAt = new Date();

const hotelIds = {
  recife: ObjectId("66c000000000000000000001"),
  portoGalinhas: ObjectId("66c000000000000000000002"),
  salvador: ObjectId("66c000000000000000000003"),
  rio: ObjectId("66c000000000000000000004"),
  gramado: ObjectId("66c000000000000000000005"),
  saoPaulo: ObjectId("66c000000000000000000006"),
};

const hotelHosts = {
  recife: { name: "Equipe Hotel Aurora", isSuperhost: true },
  portoGalinhas: { name: "Equipe Maré Alta", isSuperhost: true },
  salvador: { name: "Equipe Solar do Carmo", isSuperhost: false },
  rio: { name: "Equipe Atlântico Copacabana", isSuperhost: false },
  gramado: { name: "Equipe Serra Bela", isSuperhost: true },
  saoPaulo: { name: "Equipe Paulista Urban", isSuperhost: false },
};

const room = (
  id,
  name,
  description,
  adultsCapacity,
  childrenCapacity,
  price,
) => ({
  _id: ObjectId(id),
  name,
  description,
  adultsCapacity,
  childrenCapacity,
  price,
});

applicationDb.hotels.insertMany([
  {
    _id: hotelIds.recife,
    name: "Hotel Aurora Recife",
    description:
      "Hospedagem no centro histórico, próxima ao Marco Zero, com café da manhã regional e vista para o Capibaribe.",
    city: "Recife",
    country: "Brasil",
    latitude: -8.0631,
    longitude: -34.8711,
    imageUrl:
      "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1400&q=80",
    price: 320,
    rating: 4.8,
    dateRange: "Disponível o ano inteiro",
    badge: "Mais reservado",
    categories: ["city", "historic", "business"],
    host: hotelHosts.recife,
    cancellationPolicy: "Cancelamento gratuito até 48 horas antes da entrada.",
    rooms: [
      room(
        "66d000000000000000000001",
        "Casal padrão",
        "Quarto confortável com cama de casal grande e vista urbana.",
        2,
        1,
        320,
      ),
      room(
        "66d000000000000000000002",
        "Suíte Capibaribe",
        "Suíte ampla com varanda e vista para o rio.",
        2,
        2,
        510,
      ),
      room(
        "66d000000000000000000003",
        "Família",
        "Dois ambientes e espaço para toda a família.",
        4,
        2,
        690,
      ),
    ],
    createdAt,
    updatedAt: createdAt,
  },
  {
    _id: hotelIds.portoGalinhas,
    name: "Maré Alta Porto de Galinhas",
    description:
      "Complexo à beira-mar com piscinas naturais, recreação infantil e experiências gastronômicas pernambucanas.",
    city: "Ipojuca",
    country: "Brasil",
    latitude: -8.5011,
    longitude: -35.0058,
    imageUrl:
      "https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1400&q=80",
    price: 590,
    rating: 4.9,
    dateRange: "Disponível o ano inteiro",
    badge: "Estrutura completa",
    categories: ["beach", "pools", "nature"],
    host: hotelHosts.portoGalinhas,
    cancellationPolicy: "Cancelamento gratuito até 7 dias antes da entrada.",
    rooms: [
      room(
        "66d000000000000000000004",
        "Bangalô Jardim",
        "Bangalô térreo com varanda privativa.",
        2,
        2,
        590,
      ),
      room(
        "66d000000000000000000005",
        "Bangalô Mar",
        "Bangalô de frente para o mar com banheira.",
        2,
        1,
        890,
      ),
      room(
        "66d000000000000000000006",
        "Suíte Família",
        "Suíte com dois quartos e sala integrada.",
        5,
        3,
        1120,
      ),
    ],
    createdAt,
    updatedAt: createdAt,
  },
  {
    _id: hotelIds.salvador,
    name: "Solar do Carmo",
    description:
      "Arquitetura histórica, terraço panorâmico e acesso fácil às principais atrações culturais de Salvador.",
    city: "Salvador",
    country: "Brasil",
    latitude: -12.9714,
    longitude: -38.5014,
    imageUrl:
      "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1400&q=80",
    price: 380,
    rating: 4.7,
    dateRange: "Disponível o ano inteiro",
    badge: "Centro histórico",
    categories: ["historic", "city", "design"],
    host: hotelHosts.salvador,
    rooms: [
      room(
        "66d000000000000000000007",
        "Colonial",
        "Quarto com decoração inspirada no centro histórico.",
        2,
        1,
        380,
      ),
      room(
        "66d000000000000000000008",
        "Suíte Terraço",
        "Suíte com terraço e vista para a Baía de Todos-os-Santos.",
        3,
        1,
        640,
      ),
    ],
    createdAt,
    updatedAt: createdAt,
  },
  {
    _id: hotelIds.rio,
    name: "Atlântico Copacabana",
    description:
      "Hotel a uma quadra da praia, terraço na cobertura com piscina e vista privilegiada para o litoral carioca.",
    city: "Rio de Janeiro",
    country: "Brasil",
    latitude: -22.9711,
    longitude: -43.1822,
    imageUrl:
      "https://images.unsplash.com/photo-1445019980597-93fa8acb246c?auto=format&fit=crop&w=1400&q=80",
    price: 470,
    rating: 4.6,
    dateRange: "Disponível o ano inteiro",
    badge: "Vista para o mar",
    categories: ["beach", "pools", "city"],
    host: hotelHosts.rio,
    rooms: [
      room(
        "66d000000000000000000009",
        "Conforto",
        "Quarto moderno com estação de trabalho.",
        2,
        1,
        470,
      ),
      room(
        "66d00000000000000000000a",
        "Luxo Oceano",
        "Quarto sofisticado com vista lateral para o mar.",
        2,
        2,
        730,
      ),
    ],
    createdAt,
    updatedAt: createdAt,
  },
  {
    _id: hotelIds.gramado,
    name: "Serra Bela Gramado",
    description:
      "Refúgio acolhedor com lareira, centro de bem-estar e café colonial próximo ao centro de Gramado.",
    city: "Gramado",
    country: "Brasil",
    latitude: -29.3788,
    longitude: -50.8738,
    imageUrl:
      "https://images.unsplash.com/photo-1455587734955-081b22074882?auto=format&fit=crop&w=1400&q=80",
    price: 430,
    rating: 4.9,
    dateRange: "Disponível o ano inteiro",
    badge: "Romântico",
    categories: ["nature", "romantic", "design"],
    host: hotelHosts.gramado,
    rooms: [
      room(
        "66d00000000000000000000b",
        "Chalé Lareira",
        "Chalé privativo com lareira e banheira de imersão.",
        2,
        0,
        620,
      ),
      room(
        "66d00000000000000000000c",
        "Família Serrana",
        "Apartamento espaçoso para famílias.",
        4,
        2,
        780,
      ),
    ],
    createdAt,
    updatedAt: createdAt,
  },
  {
    _id: hotelIds.saoPaulo,
    name: "Paulista Urban Hotel",
    description:
      "Conforto e praticidade perto da Avenida Paulista, com espaço de trabalho compartilhado, academia e restaurante contemporâneo.",
    city: "São Paulo",
    country: "Brasil",
    latitude: -23.5614,
    longitude: -46.6559,
    imageUrl:
      "https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=1400&q=80",
    price: 350,
    rating: 4.5,
    dateRange: "Disponível o ano inteiro",
    badge: "Executivo",
    categories: ["business", "city", "design"],
    host: hotelHosts.saoPaulo,
    rooms: [
      room(
        "66d00000000000000000000d",
        "Executivo com cama de casal grande",
        "Quarto silencioso com mesa de trabalho e cama de casal grande.",
        2,
        0,
        350,
      ),
      room(
        "66d00000000000000000000e",
        "Executivo com camas de solteiro",
        "Duas camas de solteiro e estação de trabalho.",
        2,
        0,
        370,
      ),
      room(
        "66d00000000000000000000f",
        "Suíte Paulista",
        "Suíte com sala de reunião compacta.",
        3,
        1,
        590,
      ),
    ],
    createdAt,
    updatedAt: createdAt,
  },
]);

applicationDb.promotions.insertMany([
  {
    name: "Brasil com 10% de desconto",
    startDate: new Date("2026-01-01T00:00:00.000Z"),
    endDate: new Date("2030-12-31T23:59:59.999Z"),
    scope: "global",
    hotelIds: Object.values(hotelIds),
    createdAt,
    updatedAt: createdAt,
  },
  {
    name: "Verão pernambucano",
    startDate: new Date("2026-12-01T00:00:00.000Z"),
    endDate: new Date("2027-03-31T23:59:59.999Z"),
    scope: "local",
    country: "Brasil",
    hotelIds: [hotelIds.recife, hotelIds.portoGalinhas],
    createdAt,
    updatedAt: createdAt,
  },
]);

applicationDb.users.insertOne({
  name: "Usuário Demonstração",
  email: "demo@jalahoteis.com",
  password: "$2b$10$gAKEjl4dX9LIHpyiuCn.PerG6A6X14HZvMR9nPGugqOsb.ITYTbV2",
  role: "user",
  createdAt,
  updatedAt: createdAt,
});

print(
  `Seed concluído no banco ${databaseName}: 6 hotéis, 15 quartos, 2 promoções e 1 usuário.`,
);

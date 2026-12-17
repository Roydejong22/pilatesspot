import type { Province } from "./types";

// Short, unique, hand-written intro per province (unique content per page helps SEO).
export const PROVINCES: Province[] = [
  {
    slug: "noord-holland", name: "Noord-Holland", capital: "Haarlem",
    intro: "Noord-Holland heeft de grootste pilatesscene van Nederland. Naast de vele boutique reformerstudio's in Amsterdam vind je ook in Haarlem, het Gooi en de kustplaatsen studio's voor matpilates, reformer en klassieke pilates.",
  },
  {
    slug: "zuid-holland", name: "Zuid-Holland", capital: "Den Haag",
    intro: "Van Rotterdam tot Den Haag en van Leiden tot Dordrecht: in Zuid-Holland zit je nooit ver van een pilatesstudio. Veel studio's combineren reformerlessen met matpilates, yoga of barre.",
  },
  {
    slug: "utrecht", name: "Utrecht", capital: "Utrecht",
    intro: "In de provincie Utrecht is pilates de laatste jaren hard gegroeid. Behalve in de stad Utrecht vind je sterke studio's in Amersfoort, Zeist, Houten en de dorpen op de Heuvelrug.",
  },
  {
    slug: "noord-brabant", name: "Noord-Brabant", capital: "'s-Hertogenbosch",
    intro: "Noord-Brabant heeft een breed pilatesaanbod, met Eindhoven, Breda, Tilburg en Den Bosch als middelpunten. Je vindt er zowel moderne reformerstudio's als kleinschalige praktijken met persoonlijke begeleiding.",
  },
  {
    slug: "gelderland", name: "Gelderland", capital: "Arnhem",
    intro: "Gelderland is groot en divers: van Nijmegen en Arnhem tot de Veluwe en de Achterhoek. Veel studio's werken met kleine groepen en een combinatie van reformer- en matlessen.",
  },
  {
    slug: "overijssel", name: "Overijssel", capital: "Zwolle",
    intro: "In Overijssel vind je de meeste pilatesstudio's rond Zwolle, Enschede en Deventer, maar ook in kleinere Twentse en Sallandse plaatsen kun je terecht voor pilates.",
  },
  {
    slug: "flevoland", name: "Flevoland", capital: "Lelystad",
    intro: "Flevoland is de jongste provincie van Nederland. Almere heeft het grootste aanbod, maar ook in Lelystad, Dronten en Zeewolde zijn studio's waar je pilates kunt volgen.",
  },
  {
    slug: "groningen", name: "Groningen", capital: "Groningen",
    intro: "In de provincie Groningen draait het pilatesaanbod vooral om de stad Groningen, met daarnaast studio's in onder meer Haren, Hoogezand en Winschoten.",
  },
  {
    slug: "friesland", name: "Friesland", capital: "Leeuwarden",
    intro: "In Friesland (Fryslân) vind je pilatesstudio's in Leeuwarden, Sneek, Heerenveen en Drachten, en ook in veel kleinere plaatsen in de provincie.",
  },
  {
    slug: "drenthe", name: "Drenthe", capital: "Assen",
    intro: "Drenthe heeft een kleiner maar persoonlijk pilatesaanbod. In Assen, Emmen, Hoogeveen en Meppel kun je terecht voor groepslessen en privétraining.",
  },
  {
    slug: "zeeland", name: "Zeeland", capital: "Middelburg",
    intro: "In Zeeland liggen de pilatesstudio's verspreid over de eilanden en Zeeuws-Vlaanderen, met de meeste keuze in Middelburg, Vlissingen en Goes.",
  },
  {
    slug: "limburg", name: "Limburg", capital: "Maastricht",
    intro: "Limburg heeft pilatesstudio's van Maastricht en Heerlen tot Venlo, Roermond en Weert. Veel studio's bieden naast pilates ook yoga of fysiotherapie aan.",
  },
];

export const provinceBySlug = (slug: string) => PROVINCES.find((p) => p.slug === slug);

import type { ClassAudience, ClassFormat, ClassLevel, ClassType } from "./types";

/** Our own short explanation of each class type (shown on studio pages). */
export const CLASS_TYPES: Record<ClassType, { name: string; text: string }> = {
  reformer: {
    name: "Reformer pilates",
    text: "Training op de reformer, een slede met veren en een voetenstang. De veren geven weerstand of juist steun, dus de oefeningen zijn zwaarder of lichter te maken.",
  },
  mat: {
    name: "Matpilates",
    text: "De basis van pilates: oefeningen op de mat met je eigen lichaamsgewicht, soms met een bal, band of ring. Je traint vooral je core, houding en ademhaling.",
  },
  wall: {
    name: "Wall en tower pilates",
    text: "Oefeningen met veren en stangen die aan de muur of aan een tower vastzitten. Het werkt ongeveer zoals de reformer, maar dan staand, zittend of liggend op de mat.",
  },
  chair: {
    name: "Chair pilates",
    text: "Lessen op de pilates chair, een klein toestel met een pedaal op veren. Je traint vooral je balans, de kracht van je benen en de stabiliteit van je romp.",
  },
  cadillac: {
    name: "Cadillac",
    text: "Training op de cadillac (trapeze table), een tafel met een frame, veren en stangen. Dit toestel wordt veel gebruikt in privélessen en bij herstel.",
  },
  barre: {
    name: "Barre",
    text: "Een mix van pilates, ballet en kracht aan de barre. De bewegingen zijn klein en je herhaalt ze vaak, zodat je spieren lang doorwerken.",
  },
  hot: {
    name: "Hot pilates",
    text: "Pilates in een verwarmde studio, vaak met infraroodpanelen. Je spieren worden sneller warm en je zweet meer. Niet geschikt tijdens een zwangerschap.",
  },
  jumpboard: {
    name: "Jumpboard en cardio reformer",
    text: "Reformerlessen met een jumpboard, waarop je liggend springt. Zo combineer je cardio met pilates, met weinig belasting voor je gewrichten.",
  },
  power: {
    name: "Power en sculpt",
    text: "Pilateslessen in een hoger tempo, met meer kracht en vaak extra gewichten. Bedoeld voor wie al wat ervaring heeft en een stevige workout zoekt.",
  },
  classical: {
    name: "Klassieke pilates",
    text: "Pilates volgens de oorspronkelijke methode van Joseph Pilates, met de vaste oefenvolgorde. Elke les bouwt voort op dezelfde reeks.",
  },
  clinical: {
    name: "Medische pilates",
    text: "Pilates onder begeleiding van een fysiotherapeut of een speciaal opgeleide docent. Geschikt bij rug- en nekklachten of na een blessure.",
  },
  stretch: {
    name: "Stretch en mobility",
    text: "Rustigere lessen waarin je werkt aan je flexibiliteit en mobiliteit, en een groter bewegingsbereik van je gewrichten.",
  },
  yoga: {
    name: "Yoga",
    text: "Naast pilates geeft deze studio ook yogalessen.",
  },
};

export const CLASS_LEVELS: Record<ClassLevel, string> = {
  beginners: "Beginners",
  advanced: "Gevorderden",
};

export const CLASS_AUDIENCE: Record<ClassAudience, string> = {
  prenatal: "Zwangeren en jonge moeders",
  pelvic: "Bekkenbodemtraining",
  seniors: "55-plussers",
  men: "Mannen",
};

export const CLASS_FORMATS: Record<ClassFormat, string> = {
  private: "Privélessen",
  duo: "Duolessen",
  small_group: "Kleine groepen",
  online: "Online lessen",
};

export function classTypeNames(types: ClassType[]): string[] {
  return types.map((t) => CLASS_TYPES[t].name);
}

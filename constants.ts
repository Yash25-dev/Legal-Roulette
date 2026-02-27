
import { ItemId, GameItem } from './types';

export const MASTER_ITEM_POOL: Record<ItemId, GameItem> = {
  [ItemId.ARTICLE_14]: {
    id: ItemId.ARTICLE_14,
    name: "The Great Equalizer",
    article: "Article 14",
    legalMeaning: "Equality before law and equal protection of laws.",
    effect: "For next 3 outcomes: no items allowed for anyone.",
    isConstitutional: true
  },
  [ItemId.ARTICLE_17]: {
    id: ItemId.ARTICLE_17,
    name: "Desegregation Order",
    article: "Article 17",
    legalMeaning: "Abolition of Untouchability.",
    effect: "Steal 1 Dealer item and use it immediately.",
    isConstitutional: true
  },
  [ItemId.ARTICLE_20]: {
    id: ItemId.ARTICLE_20,
    name: "Habeas Corpus Pulse",
    article: "Article 20",
    legalMeaning: "Protection in respect of conviction for offences.",
    effect: "Removes Handcuffs (Skip Turn) instantly.",
    isConstitutional: true
  },
  [ItemId.ARTICLE_19]: {
    id: ItemId.ARTICLE_19,
    name: "Press Pass",
    article: "Article 19(1)(a)",
    legalMeaning: "Freedom of speech and expression.",
    effect: "Reveals current outcome (Live or Blank).",
    isConstitutional: true
  },
  [ItemId.ARTICLE_32]: {
    id: ItemId.ARTICLE_32,
    name: "Writ of Certiorari",
    article: "Article 32",
    legalMeaning: "Right to Constitutional Remedies.",
    effect: "If you would lose your final life, cancel the turn and reload device.",
    isConstitutional: true
  },
  [ItemId.ARTICLE_24]: {
    id: ItemId.ARTICLE_24,
    name: "Safety Inspector",
    article: "Article 24",
    legalMeaning: "Prohibition of employment of children in factories.",
    effect: "Disables double-damage effects for the entire round.",
    isConstitutional: true
  },
  [ItemId.HANDCUFFS]: {
    id: ItemId.HANDCUFFS,
    name: "Handcuffs",
    article: "Procedural Tool",
    legalMeaning: "Restriction of movement.",
    effect: "Opponent skips their next turn.",
    isConstitutional: false
  },
  [ItemId.HANDSAW]: {
    id: ItemId.HANDSAW,
    name: "Hand Saw",
    article: "Aggression Tool",
    legalMeaning: "Increased intensity.",
    effect: "Next LIVE outcome deals 2 damage.",
    isConstitutional: false
  },
  [ItemId.BEER]: {
    id: ItemId.BEER,
    name: "Beer",
    article: "Utility Tool",
    legalMeaning: "Dulling the senses.",
    effect: "Discards current outcome and advances to next.",
    isConstitutional: false
  }
};

// Fix: Changed type to Record<string | number, ...> to allow the 'default' key
export const PROBABILITY_MAP: Record<string | number, { blank: number; live: number }> = {
  1: { blank: 0.60, live: 0.40 },
  2: { blank: 0.55, live: 0.45 },
  3: { blank: 0.50, live: 0.50 },
  4: { blank: 0.45, live: 0.55 },
  default: { blank: 0.40, live: 0.60 }
};

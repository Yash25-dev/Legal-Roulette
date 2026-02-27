
export type Outcome = 'LIVE' | 'BLANK';

export enum ItemId {
  ARTICLE_14 = 'ARTICLE_14', // The Great Equalizer
  ARTICLE_17 = 'ARTICLE_17', // Desegregation Order
  ARTICLE_20 = 'ARTICLE_20', // Habeas Corpus Pulse
  ARTICLE_19 = 'ARTICLE_19', // Press Pass
  ARTICLE_32 = 'ARTICLE_32', // Writ of Certiorari
  ARTICLE_24 = 'ARTICLE_24', // Safety Inspector
  HANDCUFFS = 'HANDCUFFS',
  HANDSAW = 'HANDSAW',
  BEER = 'BEER'
}

export interface GameItem {
  id: ItemId;
  name: string;
  article: string;
  legalMeaning: string;
  effect: string;
  isConstitutional: boolean;
}

export interface GameState {
  playerLives: number;
  dealerLives: number;
  maxLives: number;
  round: number;
  currentOutcomeIndex: number;
  outcomes: Outcome[];
  initialLiveCount: number;
  initialBlankCount: number;
  playerItems: ItemId[];
  dealerItems: ItemId[];
  activeItemPool: ItemId[];
  turn: 'PLAYER' | 'DEALER';
  logs: string[];
  isGameOver: boolean;
  winner: 'PLAYER' | 'DEALER' | null;
  // Temporary turn effects
  isDoubleDamage: boolean;
  isItemsDisabled: number; // rounds remaining
  isOpponentSkipped: boolean;
  canRevokeDeath: boolean; // Article 32 logic
}

export interface SaveData {
  state: GameState;
  timestamp: number;
}

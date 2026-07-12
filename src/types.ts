export type ColorGroup =
  | 'brown'
  | 'lightblue'
  | 'pink'
  | 'orange'
  | 'red'
  | 'yellow'
  | 'green'
  | 'darkblue'
  | 'railroad'
  | 'utility';

export type SpaceType =
  | 'go'
  | 'property'
  | 'railroad'
  | 'utility'
  | 'chance'
  | 'community-chest'
  | 'tax'
  | 'jail'
  | 'free-parking'
  | 'go-to-jail';

export interface PropertySpace {
  id: string;
  position: number;
  type: 'property';
  name: string;
  color: ColorGroup;
  price: number;
  rent: [number, number, number, number, number, number]; // base, 1-4 houses, hotel
  houseCost: number;
  mortgageValue: number;
}

export interface RailroadSpace {
  id: string;
  position: number;
  type: 'railroad';
  name: string;
  price: number;
  mortgageValue: number;
}

export interface UtilitySpace {
  id: string;
  position: number;
  type: 'utility';
  name: string;
  price: number;
  mortgageValue: number;
}

export interface TaxSpace {
  id: string;
  position: number;
  type: 'tax';
  name: string;
  amount: number;
}

export interface SimpleSpace {
  id: string;
  position: number;
  type: 'go' | 'chance' | 'community-chest' | 'jail' | 'free-parking' | 'go-to-jail';
  name: string;
}

export type BoardSpace = PropertySpace | RailroadSpace | UtilitySpace | TaxSpace | SimpleSpace;

export type Ownable = PropertySpace | RailroadSpace | UtilitySpace;

export interface PlayerToken {
  id: string;
  name: string;
  color: string;
  token: string;
  photoUrl: string | null;
  team: string | null;
  cash: number;
  inJail: boolean;
  jailTurns: number;
  jailVisitCount: number;
  jailCards: { chance: number; communityChest: number };
  bankrupt: boolean;
  leftVoluntarily: boolean;
  bankruptciesCaused: number;
}

export interface PropertyState {
  spaceId: string;
  ownerId: string | null;
  houses: number; // 0-4, 5 = hotel
  hasHotel: boolean;
  mortgaged: boolean;
  timesTraded: number;
}

export interface CustomEventCard {
  id: string;
  label: string;
  amount: number; // positive = collect from bank, negative = pay to bank
}

export type CardEffect =
  | { kind: 'collect'; amount: number }
  | { kind: 'pay'; amount: number }
  | { kind: 'pay-each-player'; amount: number }
  | { kind: 'collect-from-each-player'; amount: number }
  | { kind: 'advance-to-space'; spaceId: string; grantGoIfPassed: boolean }
  | { kind: 'advance-to-nearest-railroad'; payTwiceRent: boolean }
  | { kind: 'advance-to-nearest-utility' }
  | { kind: 'go-back-spaces'; spaces: number }
  | { kind: 'go-to-jail' }
  | { kind: 'get-out-of-jail-free' }
  | { kind: 'repairs'; perHouse: number; perHotel: number };

export interface Card {
  id: string;
  text: string;
  effects: CardEffect[];
}

export interface LogEntry {
  id: string;
  timestamp: number;
  message: string;
}

export interface GameSettings {
  startingCash: number;
  freeParkingPot: boolean;
  auctionUnboughtProperties: boolean;
  doubleGoLanding: boolean;
  doublesChooseAnySpace: boolean;
  justVisitingRollAgain: boolean;
  buildWithoutMonopoly: boolean;
  jailFeeBase: number;
  jailFeeIncrement: number;
  turnTimerSeconds: number; // 0 = disabled
  dynamicPricing: boolean;
}

export interface WheelSegment {
  id: string;
  label: string;
  amount: number;
}

export interface GameState {
  players: PlayerToken[];
  properties: Record<string, PropertyState>;
  bank: {
    houses: number;
    hotels: number;
    freeParkingPot: number;
  };
  chanceDeck: string[];
  chanceDiscard: string[];
  communityChestDeck: string[];
  communityChestDiscard: string[];
  settings: GameSettings;
  wheelSegments: WheelSegment[];
  customEvents: CustomEventCard[];
  log: LogEntry[];
  started: boolean;
  gameOver: boolean;
  winnerId: string | null;
  currentTurnPlayerId: string | null;
}

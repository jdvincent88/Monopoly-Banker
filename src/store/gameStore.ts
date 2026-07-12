import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { v4 as uuid } from 'uuid';
import type { Card, CardEffect, CustomEventCard, GameSettings, GameState, PlayerToken, WheelSegment } from '../types';
import { computeNetWorth } from '../lib/netWorth';
import { BOARD, RAILROAD_IDS, UTILITY_IDS, COLOR_GROUPS, getSpace, isOwnable } from '../data/board';
import { CHANCE_CARDS, COMMUNITY_CHEST_CARDS, CHANCE_BY_ID, COMMUNITY_CHEST_BY_ID } from '../data/cards';

const TOTAL_HOUSES = 32;
const TOTAL_HOTELS = 12;

const DEFAULT_SETTINGS: GameSettings = {
  startingCash: 1500,
  freeParkingPot: false,
  auctionUnboughtProperties: false,
  doubleGoLanding: false,
  doublesChooseAnySpace: false,
  justVisitingRollAgain: false,
  buildWithoutMonopoly: false,
  jailFeeBase: 100,
  jailFeeIncrement: 50,
  turnTimerSeconds: 0,
  dynamicPricing: false,
};

const DEFAULT_CUSTOM_EVENTS: CustomEventCard[] = [
  { id: uuid(), label: 'Found a lucky penny jar. Collect $20.', amount: 20 },
  { id: uuid(), label: 'Left the stove on — pay for a plumber. Pay $40.', amount: -40 },
  { id: uuid(), label: 'Won trivia night. Collect $75.', amount: 75 },
  { id: uuid(), label: 'Parking ticket. Pay $30.', amount: -30 },
];

const DEFAULT_WHEEL_SEGMENTS: WheelSegment[] = [
  { id: uuid(), label: '$50', amount: 50 },
  { id: uuid(), label: '$100', amount: 100 },
  { id: uuid(), label: '$200', amount: 200 },
  { id: uuid(), label: 'Roll Again', amount: 0 },
  { id: uuid(), label: '$25', amount: 25 },
  { id: uuid(), label: 'Jackpot!', amount: 500 },
  { id: uuid(), label: 'Nothing', amount: 0 },
  { id: uuid(), label: '$150', amount: 150 },
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function initialProperties(): GameState['properties'] {
  const props: GameState['properties'] = {};
  for (const space of BOARD) {
    if (isOwnable(space)) {
      props[space.id] = {
        spaceId: space.id,
        ownerId: null,
        houses: 0,
        hasHotel: false,
        mortgaged: false,
        timesTraded: 0,
      };
    }
  }
  return props;
}

function initialState(): GameState {
  return {
    players: [],
    properties: initialProperties(),
    bank: { houses: TOTAL_HOUSES, hotels: TOTAL_HOTELS, freeParkingPot: 0 },
    chanceDeck: shuffle(CHANCE_CARDS.map((c) => c.id)),
    chanceDiscard: [],
    communityChestDeck: shuffle(COMMUNITY_CHEST_CARDS.map((c) => c.id)),
    communityChestDiscard: [],
    settings: DEFAULT_SETTINGS,
    wheelSegments: DEFAULT_WHEEL_SEGMENTS,
    customEvents: DEFAULT_CUSTOM_EVENTS,
    log: [],
    started: false,
    gameOver: false,
    winnerId: null,
    currentTurnPlayerId: null,
  };
}

export interface ChargeResult {
  ok: boolean;
  shortfall: number;
}

export interface LiquidationInfo {
  cash: number;
  mortgageableValue: number;
  houseSaleValue: number;
  total: number;
}

export interface TradeOffer {
  cash: number;
  propertyIds: string[];
}

export interface TradeResult {
  ok: boolean;
  error?: string;
}

interface GameStore extends GameState {
  addPlayer: (name: string, color: string, token: string) => string;
  removePlayer: (id: string) => void;
  updateSettings: (settings: Partial<GameSettings>) => void;
  setPlayerPhoto: (playerId: string, photoUrl: string | null) => void;
  setPlayerTeam: (playerId: string, team: string | null) => void;
  startGame: () => void;
  resetGame: () => void;

  log_: (message: string) => void;

  passGo: (playerId: string) => void;
  landOnGo: (playerId: string) => void;
  collectFromBank: (playerId: string, amount: number, reason: string) => void;

  advanceTurnAfter: (playerId: string) => void;

  chargePlayer: (playerId: string, amount: number, creditor: string | 'bank', reason: string) => ChargeResult;
  getLiquidationInfo: (playerId: string) => LiquidationInfo;

  buyProperty: (playerId: string, spaceId: string) => void;
  awardAuctionWin: (playerId: string, spaceId: string, price: number) => ChargeResult;
  payRent: (
    payerId: string,
    spaceId: string,
    diceRoll?: number,
    special?: { doubleRailroadRent?: boolean; tenXUtilityRent?: boolean },
  ) => { amount: number; ownerId: string };

  canBuildHouse: (spaceId: string) => boolean;
  buildHouse: (spaceId: string) => void;
  canSellHouse: (spaceId: string) => boolean;
  sellHouse: (spaceId: string) => void;

  canMortgage: (spaceId: string) => boolean;
  mortgageProperty: (spaceId: string) => void;
  unmortgageProperty: (spaceId: string) => void;

  goToJail: (playerId: string) => void;
  getJailFee: (playerId: string) => number;
  releaseFromJail: (playerId: string, reason: string) => void;
  useJailCard: (playerId: string, deck: 'chance' | 'community-chest') => void;
  leaveJailByDoubles: (playerId: string) => void;
  failJailRoll: (playerId: string) => void;

  drawChance: (playerId: string) => Card;
  drawCommunityChest: (playerId: string) => Card;
  applyCardEffects: (playerId: string, card: Card, deck: 'chance' | 'community-chest') => void;

  awardFreeParkingPot: (playerId: string) => void;
  addToFreeParkingPot: (amount: number) => void;

  declareBankruptcy: (playerId: string, creditor: string | 'bank') => void;
  transferAssetsAndLeave: (playerId: string, recipientId: string) => void;

  rentOwnerCount: (ownerId: string, group: 'railroad' | 'utility') => number;

  setWheelSegments: (segments: WheelSegment[]) => void;
  awardWheelPrize: (playerId: string, segment: WheelSegment) => void;

  canIncludeInTrade: (spaceId: string) => boolean;
  executeTrade: (playerAId: string, playerBId: string, offerFromA: TradeOffer, offerFromB: TradeOffer) => TradeResult;

  endGameNow: () => void;
  continueGame: () => void;

  setCustomEvents: (cards: CustomEventCard[]) => void;
  drawCustomEvent: (playerId: string) => CustomEventCard;
}

export const useGameStore = create<GameStore>()(
  persist(
    immer((set, get) => ({
      ...initialState(),

      log_: (message) =>
        set((s) => {
          s.log.unshift({ id: uuid(), timestamp: Date.now(), message });
          if (s.log.length > 300) s.log.length = 300;
        }),

      addPlayer: (name, color, token) => {
        const id = uuid();
        set((s) => {
          s.players.push({
            id,
            name,
            color,
            token,
            photoUrl: null,
            team: null,
            cash: s.settings.startingCash,
            inJail: false,
            jailTurns: 0,
            jailVisitCount: 0,
            jailCards: { chance: 0, communityChest: 0 },
            bankrupt: false,
            leftVoluntarily: false,
            bankruptciesCaused: 0,
          });
        });
        return id;
      },

      setPlayerPhoto: (playerId, photoUrl) =>
        set((s) => {
          const p = s.players.find((pl) => pl.id === playerId);
          if (p) p.photoUrl = photoUrl;
        }),

      setPlayerTeam: (playerId, team) =>
        set((s) => {
          const p = s.players.find((pl) => pl.id === playerId);
          if (p) p.team = team && team.trim() ? team.trim() : null;
        }),

      removePlayer: (id) =>
        set((s) => {
          s.players = s.players.filter((p) => p.id !== id);
          for (const key of Object.keys(s.properties)) {
            if (s.properties[key].ownerId === id) {
              s.properties[key].ownerId = null;
              s.properties[key].houses = 0;
              s.properties[key].hasHotel = false;
              s.properties[key].mortgaged = false;
            }
          }
        }),

      updateSettings: (settings) =>
        set((s) => {
          Object.assign(s.settings, settings);
          if (settings.startingCash !== undefined && !s.started) {
            for (const p of s.players) p.cash = settings.startingCash;
          }
        }),

      startGame: () =>
        set((s) => {
          s.started = true;
          s.currentTurnPlayerId = s.players.find((p) => !p.bankrupt)?.id ?? null;
          s.log.unshift({ id: uuid(), timestamp: Date.now(), message: 'Game started.' });
        }),

      resetGame: () => set(() => initialState()),

      advanceTurnAfter: (playerId) => set((s) => advanceTurnHolder(s, playerId)),

      passGo: (playerId) =>
        set((s) => {
          const p = s.players.find((pl) => pl.id === playerId);
          if (!p) return;
          p.cash += 200;
          s.log.unshift({ id: uuid(), timestamp: Date.now(), message: `${p.name} passed GO and collected $200.` });
        }),

      landOnGo: (playerId) =>
        set((s) => {
          const p = s.players.find((pl) => pl.id === playerId);
          if (!p) return;
          const amount = s.settings.doubleGoLanding ? 400 : 200;
          p.cash += amount;
          s.log.unshift({
            id: uuid(),
            timestamp: Date.now(),
            message: `${p.name} landed on GO and collected $${amount}.`,
          });
        }),

      collectFromBank: (playerId, amount, reason) =>
        set((s) => {
          const p = s.players.find((pl) => pl.id === playerId);
          if (!p) return;
          p.cash += amount;
          s.log.unshift({ id: uuid(), timestamp: Date.now(), message: `${p.name} collected $${amount} (${reason}).` });
        }),

      chargePlayer: (playerId, amount, creditor, reason) => {
        if (amount < 0) return { ok: false, shortfall: 0 };
        const state = get();
        const player = state.players.find((p) => p.id === playerId);
        if (!player) return { ok: false, shortfall: amount };
        if (creditor !== 'bank' && !state.players.some((p) => p.id === creditor)) {
          return { ok: false, shortfall: amount };
        }
        if (player.cash < amount) {
          return { ok: false, shortfall: amount - player.cash };
        }
        set((s) => {
          const p = s.players.find((pl) => pl.id === playerId)!;
          p.cash -= amount;
          if (creditor === 'bank') {
            s.log.unshift({
              id: uuid(),
              timestamp: Date.now(),
              message: `${p.name} paid $${amount} to the bank (${reason}).`,
            });
          } else {
            const owner = s.players.find((pl) => pl.id === creditor);
            if (owner) {
              owner.cash += amount;
              s.log.unshift({
                id: uuid(),
                timestamp: Date.now(),
                message: `${p.name} paid $${amount} to ${owner.name} (${reason}).`,
              });
            }
          }
        });
        return { ok: true, shortfall: 0 };
      },

      getLiquidationInfo: (playerId) => {
        const s = get();
        const player = s.players.find((p) => p.id === playerId);
        if (!player) return { cash: 0, mortgageableValue: 0, houseSaleValue: 0, total: 0 };
        let mortgageableValue = 0;
        let houseSaleValue = 0;
        for (const key of Object.keys(s.properties)) {
          const prop = s.properties[key];
          if (prop.ownerId !== playerId) continue;
          const space = getSpace(key);
          if (space.type !== 'property' && space.type !== 'railroad' && space.type !== 'utility') continue;
          if (!prop.mortgaged) mortgageableValue += space.mortgageValue;
          if (space.type === 'property') {
            const houseCount = prop.hasHotel ? 5 : prop.houses;
            houseSaleValue += houseCount * (space.houseCost / 2);
          }
        }
        return {
          cash: player.cash,
          mortgageableValue,
          houseSaleValue,
          total: player.cash + mortgageableValue + houseSaleValue,
        };
      },

      buyProperty: (playerId, spaceId) =>
        set((s) => {
          const space = getSpace(spaceId);
          if (!isOwnable(space)) return;
          const prop = s.properties[spaceId];
          if (prop.ownerId) return;
          const player = s.players.find((p) => p.id === playerId);
          if (!player || player.cash < space.price) return;
          player.cash -= space.price;
          prop.ownerId = playerId;
          prop.timesTraded += 1;
          s.log.unshift({
            id: uuid(),
            timestamp: Date.now(),
            message: `${player.name} bought ${space.name} for $${space.price}.`,
          });
        }),

      awardAuctionWin: (playerId, spaceId, price) => {
        const space = getSpace(spaceId);
        if (!isOwnable(space)) return { ok: false, shortfall: price };
        const result = get().chargePlayer(playerId, price, 'bank', `won auction for ${space.name}`);
        if (result.ok) {
          set((s) => {
            s.properties[spaceId].ownerId = playerId;
            s.properties[spaceId].timesTraded += 1;
          });
        }
        return result;
      },

      rentOwnerCount: (ownerId, group) => {
        const s = get();
        const ids = group === 'railroad' ? RAILROAD_IDS : UTILITY_IDS;
        return ids.filter((id) => s.properties[id]?.ownerId === ownerId).length;
      },

      payRent: (payerId, spaceId, diceRoll, special) => {
        const s = get();
        const space = getSpace(spaceId);
        const prop = s.properties[spaceId];
        if (!prop || !prop.ownerId || prop.ownerId === payerId || prop.mortgaged) {
          return { amount: 0, ownerId: prop?.ownerId ?? '' };
        }
        let amount = 0;
        if (space.type === 'property') {
          if (prop.hasHotel) amount = space.rent[5];
          else if (prop.houses > 0) amount = space.rent[prop.houses];
          else {
            const group = COLOR_GROUPS[space.color] ?? [];
            const ownsFullGroup = group.every((id) => s.properties[id]?.ownerId === prop.ownerId);
            amount = ownsFullGroup ? space.rent[0] * 2 : space.rent[0];
          }
        } else if (space.type === 'railroad') {
          const count = get().rentOwnerCount(prop.ownerId, 'railroad');
          amount = 25 * Math.pow(2, count - 1);
          if (special?.doubleRailroadRent) amount *= 2;
        } else if (space.type === 'utility') {
          const count = get().rentOwnerCount(prop.ownerId, 'utility');
          const multiplier = special?.tenXUtilityRent ? 10 : count >= 2 ? 10 : 4;
          amount = multiplier * (diceRoll ?? 0);
        }
        if (s.settings.dynamicPricing) {
          const priceMultiplier = 1 + 0.1 * Math.min(prop.timesTraded, 5);
          amount = Math.round(amount * priceMultiplier);
        }
        return { amount, ownerId: prop.ownerId };
      },

      canBuildHouse: (spaceId) => {
        const s = get();
        const space = getSpace(spaceId);
        if (space.type !== 'property') return false;
        const prop = s.properties[spaceId];
        if (!prop.ownerId || prop.mortgaged || prop.hasHotel) return false;
        const group = COLOR_GROUPS[space.color] ?? [];
        const ownsFullGroup = group.every((id) => s.properties[id]?.ownerId === prop.ownerId);
        if (!ownsFullGroup) {
          if (!s.settings.buildWithoutMonopoly) return false;
        } else {
          const groupHouses = group.map((id) => (s.properties[id].hasHotel ? 5 : s.properties[id].houses));
          const minHouses = Math.min(...groupHouses);
          if (prop.houses > minHouses) return false;
        }
        if (prop.houses === 4) {
          return s.bank.hotels > 0;
        }
        return s.bank.houses > 0;
      },

      buildHouse: (spaceId) =>
        set((s) => {
          const space = getSpace(spaceId);
          if (space.type !== 'property') return;
          const prop = s.properties[spaceId];
          const player = s.players.find((p) => p.id === prop.ownerId);
          if (!player || player.cash < space.houseCost) return;
          if (!get().canBuildHouse(spaceId)) return;
          player.cash -= space.houseCost;
          if (prop.houses === 4) {
            prop.houses = 0;
            prop.hasHotel = true;
            s.bank.hotels -= 1;
            s.bank.houses += 4;
            s.log.unshift({
              id: uuid(),
              timestamp: Date.now(),
              message: `${player.name} built a hotel on ${space.name}.`,
            });
          } else {
            prop.houses += 1;
            s.bank.houses -= 1;
            s.log.unshift({
              id: uuid(),
              timestamp: Date.now(),
              message: `${player.name} built a house on ${space.name} (${prop.houses}/4).`,
            });
          }
        }),

      canSellHouse: (spaceId) => {
        const s = get();
        const space = getSpace(spaceId);
        if (space.type !== 'property') return false;
        const prop = s.properties[spaceId];
        if (prop.houses === 0 && !prop.hasHotel) return false;
        const group = COLOR_GROUPS[space.color] ?? [];
        const groupHouses = group.map((id) => (s.properties[id].hasHotel ? 5 : s.properties[id].houses));
        const currentCount = prop.hasHotel ? 5 : prop.houses;
        const maxHouses = Math.max(...groupHouses);
        return currentCount >= maxHouses;
      },

      sellHouse: (spaceId) =>
        set((s) => {
          const space = getSpace(spaceId);
          if (space.type !== 'property') return;
          const prop = s.properties[spaceId];
          const player = s.players.find((p) => p.id === prop.ownerId);
          if (!player) return;
          if (!get().canSellHouse(spaceId)) return;
          const refund = space.houseCost / 2;
          if (prop.hasHotel) {
            if (s.bank.houses < 4) return;
            prop.hasHotel = false;
            prop.houses = 4;
            s.bank.hotels += 1;
            s.bank.houses -= 4;
          } else {
            prop.houses -= 1;
            s.bank.houses += 1;
          }
          player.cash += refund;
          s.log.unshift({
            id: uuid(),
            timestamp: Date.now(),
            message: `${player.name} sold a building on ${space.name} for $${refund}.`,
          });
        }),

      canMortgage: (spaceId) => {
        const s = get();
        const prop = s.properties[spaceId];
        if (!prop || !prop.ownerId || prop.mortgaged) return false;
        if (prop.houses > 0 || prop.hasHotel) return false;
        return true;
      },

      mortgageProperty: (spaceId) =>
        set((s) => {
          if (!get().canMortgage(spaceId)) return;
          const space = getSpace(spaceId);
          if (!isOwnable(space)) return;
          const prop = s.properties[spaceId];
          const player = s.players.find((p) => p.id === prop.ownerId);
          if (!player) return;
          prop.mortgaged = true;
          player.cash += space.mortgageValue;
          s.log.unshift({
            id: uuid(),
            timestamp: Date.now(),
            message: `${player.name} mortgaged ${space.name} for $${space.mortgageValue}.`,
          });
        }),

      unmortgageProperty: (spaceId) =>
        set((s) => {
          const space = getSpace(spaceId);
          if (!isOwnable(space)) return;
          const prop = s.properties[spaceId];
          if (!prop.mortgaged) return;
          const player = s.players.find((p) => p.id === prop.ownerId);
          if (!player) return;
          const cost = Math.round(space.mortgageValue * 1.1);
          if (player.cash < cost) return;
          player.cash -= cost;
          prop.mortgaged = false;
          s.log.unshift({
            id: uuid(),
            timestamp: Date.now(),
            message: `${player.name} paid $${cost} to lift the mortgage on ${space.name}.`,
          });
        }),

      goToJail: (playerId) =>
        set((s) => {
          const p = s.players.find((pl) => pl.id === playerId);
          if (!p) return;
          p.inJail = true;
          p.jailTurns = 0;
          p.jailVisitCount += 1;
          s.log.unshift({ id: uuid(), timestamp: Date.now(), message: `${p.name} was sent to Jail.` });
        }),

      getJailFee: (playerId) => {
        const s = get();
        const p = s.players.find((pl) => pl.id === playerId);
        if (!p) return s.settings.jailFeeBase;
        return s.settings.jailFeeBase + s.settings.jailFeeIncrement * Math.max(0, p.jailVisitCount - 1);
      },

      releaseFromJail: (playerId, reason) =>
        set((s) => {
          const p = s.players.find((pl) => pl.id === playerId);
          if (!p) return;
          p.inJail = false;
          p.jailTurns = 0;
          s.log.unshift({ id: uuid(), timestamp: Date.now(), message: `${p.name} ${reason}` });
        }),

      useJailCard: (playerId, deck) =>
        set((s) => {
          const p = s.players.find((pl) => pl.id === playerId);
          if (!p || !p.inJail) return;
          const count = deck === 'chance' ? p.jailCards.chance : p.jailCards.communityChest;
          if (count < 1) return;
          if (deck === 'chance') {
            p.jailCards.chance -= 1;
            s.chanceDiscard.push('chance-get-out-of-jail');
          } else {
            p.jailCards.communityChest -= 1;
            s.communityChestDiscard.push('cc-get-out-of-jail');
          }
          p.inJail = false;
          p.jailTurns = 0;
          s.log.unshift({
            id: uuid(),
            timestamp: Date.now(),
            message: `${p.name} used a Get Out of Jail Free card (${deck === 'chance' ? 'Chance' : 'Community Chest'}).`,
          });
        }),

      leaveJailByDoubles: (playerId) =>
        set((s) => {
          const p = s.players.find((pl) => pl.id === playerId);
          if (!p || !p.inJail) return;
          p.inJail = false;
          p.jailTurns = 0;
          s.log.unshift({ id: uuid(), timestamp: Date.now(), message: `${p.name} rolled doubles and left Jail.` });
        }),

      failJailRoll: (playerId) =>
        set((s) => {
          const p = s.players.find((pl) => pl.id === playerId);
          if (!p || !p.inJail) return;
          p.jailTurns += 1;
          s.log.unshift({
            id: uuid(),
            timestamp: Date.now(),
            message:
              p.jailTurns >= 3
                ? `${p.name} has been in Jail 3 turns and must now pay to be released.`
                : `${p.name} stays in Jail (attempt ${p.jailTurns}/3).`,
          });
        }),

      drawChance: (playerId) => {
        const s = get();
        let deck = s.chanceDeck;
        let discard = s.chanceDiscard;
        if (deck.length === 0) {
          deck = shuffle(discard);
          discard = [];
        }
        const cardId = deck[0];
        const card = CHANCE_BY_ID[cardId];
        const isJailCard = card.effects.some((e) => e.kind === 'get-out-of-jail-free');
        set((st) => {
          st.chanceDeck = deck.slice(1);
          st.chanceDiscard = isJailCard ? discard : [...discard, cardId];
          const player = st.players.find((p) => p.id === playerId);
          if (isJailCard && player) player.jailCards.chance += 1;
          st.log.unshift({
            id: uuid(),
            timestamp: Date.now(),
            message: `${player?.name ?? 'Player'} drew Chance: "${card.text}"`,
          });
        });
        get().applyCardEffects(playerId, card, 'chance');
        return card;
      },

      drawCommunityChest: (playerId) => {
        const s = get();
        let deck = s.communityChestDeck;
        let discard = s.communityChestDiscard;
        if (deck.length === 0) {
          deck = shuffle(discard);
          discard = [];
        }
        const cardId = deck[0];
        const card = COMMUNITY_CHEST_BY_ID[cardId];
        const isJailCard = card.effects.some((e) => e.kind === 'get-out-of-jail-free');
        set((st) => {
          st.communityChestDeck = deck.slice(1);
          st.communityChestDiscard = isJailCard ? discard : [...discard, cardId];
          const player = st.players.find((p) => p.id === playerId);
          if (isJailCard && player) player.jailCards.communityChest += 1;
          st.log.unshift({
            id: uuid(),
            timestamp: Date.now(),
            message: `${player?.name ?? 'Player'} drew Community Chest: "${card.text}"`,
          });
        });
        get().applyCardEffects(playerId, card, 'community-chest');
        return card;
      },

      applyCardEffects: (playerId, card, deck) => {
        for (const effect of card.effects) {
          applyEffect(get, set, playerId, effect, deck);
        }
      },


      awardFreeParkingPot: (playerId) =>
        set((s) => {
          const p = s.players.find((pl) => pl.id === playerId);
          if (!p) return;
          p.cash += s.bank.freeParkingPot;
          s.log.unshift({
            id: uuid(),
            timestamp: Date.now(),
            message: `${p.name} landed on Free Parking and collected the pot of $${s.bank.freeParkingPot}.`,
          });
          s.bank.freeParkingPot = 0;
        }),

      addToFreeParkingPot: (amount) =>
        set((s) => {
          s.bank.freeParkingPot += amount;
        }),

      declareBankruptcy: (playerId, creditor) =>
        set((s) => {
          const player = s.players.find((p) => p.id === playerId);
          if (!player) return;
          const creditorPlayer = liquidateAssets(s, playerId, creditor);
          if (creditorPlayer) creditorPlayer.bankruptciesCaused += 1;
          s.log.unshift({
            id: uuid(),
            timestamp: Date.now(),
            message: `${player.name} went BANKRUPT to ${creditorPlayer ? creditorPlayer.name : 'the bank'}. All assets transferred.`,
          });
          if (s.currentTurnPlayerId === playerId) advanceTurnHolder(s, playerId);
          checkForAutoWin(s);
        }),

      transferAssetsAndLeave: (playerId, recipientId) =>
        set((s) => {
          const player = s.players.find((p) => p.id === playerId);
          const recipient = s.players.find((p) => p.id === recipientId);
          if (!player || !recipient || player.id === recipient.id) return;
          liquidateAssets(s, playerId, recipientId);
          player.leftVoluntarily = true;
          s.log.unshift({
            id: uuid(),
            timestamp: Date.now(),
            message: `${player.name} left the game and transferred everything to ${recipient.name}.`,
          });
          if (s.currentTurnPlayerId === playerId) advanceTurnHolder(s, playerId);
          checkForAutoWin(s);
        }),

      setWheelSegments: (segments) =>
        set((s) => {
          s.wheelSegments = segments;
        }),

      awardWheelPrize: (playerId, segment) =>
        set((s) => {
          const p = s.players.find((pl) => pl.id === playerId);
          if (!p) return;
          if (segment.amount > 0) {
            p.cash += segment.amount;
          }
          s.log.unshift({
            id: uuid(),
            timestamp: Date.now(),
            message: `${p.name} spun the Free Parking wheel: "${segment.label}"${
              segment.amount > 0 ? ` (+$${segment.amount})` : ''
            }.`,
          });
        }),

      canIncludeInTrade: (spaceId) => {
        const prop = get().properties[spaceId];
        if (!prop || !prop.ownerId) return false;
        return prop.houses === 0 && !prop.hasHotel;
      },

      executeTrade: (playerAId, playerBId, offerFromA, offerFromB) => {
        const s = get();
        const playerA = s.players.find((p) => p.id === playerAId);
        const playerB = s.players.find((p) => p.id === playerBId);
        if (!playerA || !playerB || playerA.id === playerB.id) {
          return { ok: false, error: 'Invalid players.' };
        }
        if (playerA.bankrupt || playerB.bankrupt) {
          return { ok: false, error: 'A bankrupt player cannot trade.' };
        }
        if (offerFromA.cash < 0 || offerFromB.cash < 0) {
          return { ok: false, error: 'Cash offers cannot be negative.' };
        }
        if (playerA.cash < offerFromA.cash) {
          return { ok: false, error: `${playerA.name} doesn't have $${offerFromA.cash}.` };
        }
        if (playerB.cash < offerFromB.cash) {
          return { ok: false, error: `${playerB.name} doesn't have $${offerFromB.cash}.` };
        }
        for (const spaceId of offerFromA.propertyIds) {
          const prop = s.properties[spaceId];
          if (!prop || prop.ownerId !== playerAId || !get().canIncludeInTrade(spaceId)) {
            return { ok: false, error: `${getSpace(spaceId).name} can't be traded (sell its buildings first).` };
          }
        }
        for (const spaceId of offerFromB.propertyIds) {
          const prop = s.properties[spaceId];
          if (!prop || prop.ownerId !== playerBId || !get().canIncludeInTrade(spaceId)) {
            return { ok: false, error: `${getSpace(spaceId).name} can't be traded (sell its buildings first).` };
          }
        }

        set((st) => {
          const a = st.players.find((p) => p.id === playerAId)!;
          const b = st.players.find((p) => p.id === playerBId)!;
          a.cash = a.cash - offerFromA.cash + offerFromB.cash;
          b.cash = b.cash - offerFromB.cash + offerFromA.cash;
          for (const spaceId of offerFromA.propertyIds) {
            st.properties[spaceId].ownerId = playerBId;
            st.properties[spaceId].timesTraded += 1;
          }
          for (const spaceId of offerFromB.propertyIds) {
            st.properties[spaceId].ownerId = playerAId;
            st.properties[spaceId].timesTraded += 1;
          }

          const aGives = [
            offerFromA.cash > 0 ? `$${offerFromA.cash}` : null,
            ...offerFromA.propertyIds.map((id) => getSpace(id).name),
          ].filter(Boolean);
          const bGives = [
            offerFromB.cash > 0 ? `$${offerFromB.cash}` : null,
            ...offerFromB.propertyIds.map((id) => getSpace(id).name),
          ].filter(Boolean);
          st.log.unshift({
            id: uuid(),
            timestamp: Date.now(),
            message: `Trade: ${a.name} gave ${aGives.join(', ') || 'nothing'} and received ${bGives.join(', ') || 'nothing'} from ${b.name}.`,
          });
        });
        return { ok: true };
      },

      endGameNow: () =>
        set((s) => {
          if (s.gameOver) return;
          const active = s.players.filter((p) => !p.bankrupt);
          let winner: (typeof s.players)[number] | null = null;
          let bestWorth = -Infinity;
          for (const p of active) {
            const worth = computeNetWorth(p.id, s.properties, p.cash);
            if (worth > bestWorth) {
              bestWorth = worth;
              winner = p;
            }
          }
          s.gameOver = true;
          s.winnerId = winner ? winner.id : null;
          s.log.unshift({
            id: uuid(),
            timestamp: Date.now(),
            message: winner
              ? `Game ended. ${winner.name} wins with a net worth of $${bestWorth}!`
              : 'Game ended with no remaining players.',
          });
        }),

      continueGame: () =>
        set((s) => {
          s.gameOver = false;
          s.winnerId = null;
        }),

      setCustomEvents: (cards) =>
        set((s) => {
          s.customEvents = cards;
        }),

      drawCustomEvent: (playerId) => {
        const s = get();
        if (s.customEvents.length === 0) {
          return { id: 'none', label: 'No House Rules cards configured yet.', amount: 0 };
        }
        const card = s.customEvents[Math.floor(Math.random() * s.customEvents.length)];
        set((st) => {
          const p = st.players.find((pl) => pl.id === playerId);
          if (p) p.cash += card.amount;
          st.log.unshift({
            id: uuid(),
            timestamp: Date.now(),
            message: `${p?.name ?? 'Player'} drew a House Rules card: "${card.label}"${
              card.amount !== 0 ? ` (${card.amount > 0 ? '+' : ''}$${card.amount})` : ''
            }.`,
          });
        });
        return card;
      },
    })),
    {
      name: 'monopoly-banker-game',
      // Bump this whenever GameState/PlayerToken/GameSettings shape changes, so a
      // version mismatch routes through migrate() below. That alone doesn't cover
      // *this* cutover though: zustand only calls migrate when the stored value
      // has a numeric `version` field, and no build before this one ever wrote
      // one — so `merge` below is the real safety net, validating the actual
      // shape of persisted data (regardless of version bookkeeping) before
      // trusting it. Partially-shaped persisted state (e.g. a player missing a
      // newly added field) can otherwise silently turn into NaN money later.
      version: 1,
      migrate: (persistedState, version) => (version === 1 ? (persistedState as GameState) : initialState()),
      merge: (persistedState, currentState) => {
        const p = persistedState as Partial<GameState> | undefined;
        const isValidPlayer = (pl: unknown): pl is PlayerToken =>
          typeof pl === 'object' &&
          pl !== null &&
          typeof (pl as PlayerToken).token === 'string' &&
          typeof (pl as PlayerToken).jailVisitCount === 'number' &&
          typeof (pl as PlayerToken).bankruptciesCaused === 'number';
        const playersLookValid = !p?.players || p.players.every(isValidPlayer);
        const settingsLookValid = !p?.settings || typeof p.settings.jailFeeBase === 'number';
        const customEventsLookValid = p?.customEvents === undefined || Array.isArray(p.customEvents);
        if (!p || !playersLookValid || !settingsLookValid || !customEventsLookValid) {
          return currentState;
        }
        return { ...currentState, ...p };
      },
    },
  ),
);

function applyEffect(
  get: () => GameStore,
  set: (fn: (s: GameStore) => void) => void,
  playerId: string,
  effect: CardEffect,
  deck: 'chance' | 'community-chest',
) {
  void deck;
  const store = get();
  const player = store.players.find((p) => p.id === playerId);
  if (!player) return;

  switch (effect.kind) {
    case 'collect':
      store.collectFromBank(playerId, effect.amount, 'card');
      break;
    case 'pay':
      // Charging handled by UI (may require liquidation); apply directly here for simplicity,
      // allowing negative cash which the UI will detect and route into the bankruptcy flow.
      set((s) => {
        const p = s.players.find((pl) => pl.id === playerId);
        if (p) p.cash -= effect.amount;
        s.log.unshift({
          id: uuid(),
          timestamp: Date.now(),
          message: `${player.name} paid $${effect.amount} (card).`,
        });
      });
      break;
    case 'pay-each-player':
      set((s) => {
        const p = s.players.find((pl) => pl.id === playerId);
        if (!p) return;
        for (const other of s.players) {
          if (other.id === playerId || other.bankrupt) continue;
          p.cash -= effect.amount;
          other.cash += effect.amount;
        }
        s.log.unshift({
          id: uuid(),
          timestamp: Date.now(),
          message: `${p.name} paid $${effect.amount} to each other player.`,
        });
      });
      break;
    case 'collect-from-each-player':
      set((s) => {
        const p = s.players.find((pl) => pl.id === playerId);
        if (!p) return;
        let shortfalls = 0;
        for (const other of s.players) {
          if (other.id === playerId || other.bankrupt) continue;
          // Cap at what each player actually has — this card's amount is small
          // change, not worth a full liquidation/bankruptcy flow for a bystander.
          const paid = Math.min(effect.amount, Math.max(0, other.cash));
          other.cash -= paid;
          p.cash += paid;
          if (paid < effect.amount) shortfalls += 1;
        }
        s.log.unshift({
          id: uuid(),
          timestamp: Date.now(),
          message: `${p.name} collected $${effect.amount} from every player${
            shortfalls > 0 ? ` (${shortfalls} couldn't pay in full)` : ''
          }.`,
        });
      });
      break;
    case 'advance-to-space': {
      const target = getSpace(effect.spaceId);
      set((s) => {
        s.log.unshift({
          id: uuid(),
          timestamp: Date.now(),
          message: effect.grantGoIfPassed
            ? `${player.name} advances to ${target.name}. Move the token; if it passed GO, award $200 separately.`
            : `${player.name} advances to ${target.name}. (Move the token on the board.)`,
        });
      });
      break;
    }
    case 'advance-to-nearest-railroad':
      set((s) => {
        s.log.unshift({
          id: uuid(),
          timestamp: Date.now(),
          message: `${player.name} advances to the nearest Railroad. (Move the token, then scan that space.)`,
        });
      });
      break;
    case 'advance-to-nearest-utility':
      set((s) => {
        s.log.unshift({
          id: uuid(),
          timestamp: Date.now(),
          message: `${player.name} advances to the nearest Utility. (Move the token, then scan that space.)`,
        });
      });
      break;
    case 'go-back-spaces':
      set((s) => {
        s.log.unshift({
          id: uuid(),
          timestamp: Date.now(),
          message: `${player.name} goes back ${effect.spaces} spaces. (Move the token on the board.)`,
        });
      });
      break;
    case 'go-to-jail':
      store.goToJail(playerId);
      break;
    case 'get-out-of-jail-free':
      // Card count already incremented by drawChance/drawCommunityChest.
      break;
    case 'repairs': {
      let owed = 0;
      for (const key of Object.keys(store.properties)) {
        const prop = store.properties[key];
        if (prop.ownerId !== playerId) continue;
        if (prop.hasHotel) owed += effect.perHotel;
        else owed += prop.houses * effect.perHouse;
      }
      set((s) => {
        const p = s.players.find((pl) => pl.id === playerId);
        if (p) p.cash -= owed;
        s.log.unshift({
          id: uuid(),
          timestamp: Date.now(),
          message: `${player.name} paid $${owed} for repairs.`,
        });
      });
      break;
    }
  }
}

function liquidateAssets(
  s: GameStore,
  playerId: string,
  creditor: string | 'bank',
): GameStore['players'][number] | undefined {
  const player = s.players.find((p) => p.id === playerId)!;
  const creditorPlayer = creditor !== 'bank' ? s.players.find((p) => p.id === creditor) : undefined;

  for (const key of Object.keys(s.properties)) {
    const prop = s.properties[key];
    if (prop.ownerId !== playerId) continue;
    if (creditorPlayer) {
      prop.ownerId = creditorPlayer.id;
      prop.timesTraded += 1;
    } else {
      const space = getSpace(key);
      if (space.type === 'property') {
        if (prop.hasHotel) {
          s.bank.hotels += 1;
        } else if (prop.houses > 0) {
          s.bank.houses += prop.houses;
        }
      }
      prop.ownerId = null;
      prop.houses = 0;
      prop.hasHotel = false;
      prop.mortgaged = false;
    }
  }

  if (creditorPlayer) {
    creditorPlayer.cash += player.cash;
    creditorPlayer.jailCards.chance += player.jailCards.chance;
    creditorPlayer.jailCards.communityChest += player.jailCards.communityChest;
  } else {
    for (let i = 0; i < player.jailCards.chance; i++) s.chanceDiscard.push('chance-get-out-of-jail');
    for (let i = 0; i < player.jailCards.communityChest; i++) s.communityChestDiscard.push('cc-get-out-of-jail');
  }

  player.cash = 0;
  player.jailCards = { chance: 0, communityChest: 0 };
  player.bankrupt = true;
  player.inJail = false;

  return creditorPlayer;
}

function checkForAutoWin(s: GameStore) {
  if (s.gameOver || s.players.length < 2) return;
  const remaining = s.players.filter((p) => !p.bankrupt);
  if (remaining.length === 1) {
    s.gameOver = true;
    s.winnerId = remaining[0].id;
    s.log.unshift({
      id: uuid(),
      timestamp: Date.now(),
      message: `${remaining[0].name} is the last player standing and wins the game!`,
    });
  }
}

function advanceTurnHolder(s: GameStore, afterPlayerId: string) {
  const order = s.players;
  const idx = order.findIndex((p) => p.id === afterPlayerId);
  if (idx === -1 || order.length === 0) return;
  for (let i = 1; i <= order.length; i++) {
    const candidate = order[(idx + i) % order.length];
    if (!candidate.bankrupt) {
      s.currentTurnPlayerId = candidate.id;
      return;
    }
  }
  s.currentTurnPlayerId = null;
}

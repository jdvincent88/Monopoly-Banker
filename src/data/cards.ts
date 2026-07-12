import type { Card } from '../types';

export const CHANCE_CARDS: Card[] = [
  {
    id: 'chance-advance-go',
    text: 'Advance to Go. Collect $200.',
    effects: [{ kind: 'advance-to-space', spaceId: 'go', grantGoIfPassed: false }],
  },
  {
    id: 'chance-advance-illinois',
    text: 'Advance to Illinois Avenue. If you pass Go, collect $200.',
    effects: [{ kind: 'advance-to-space', spaceId: 'illinois-ave', grantGoIfPassed: true }],
  },
  {
    id: 'chance-advance-st-charles',
    text: 'Advance to St. Charles Place. If you pass Go, collect $200.',
    effects: [{ kind: 'advance-to-space', spaceId: 'st-charles-place', grantGoIfPassed: true }],
  },
  {
    id: 'chance-nearest-utility',
    text: 'Advance token to the nearest Utility. If unowned, you may buy it. If owned, throw dice and pay owner 10x the amount thrown.',
    effects: [{ kind: 'advance-to-nearest-utility' }],
  },
  {
    id: 'chance-nearest-railroad',
    text: 'Advance token to the nearest Railroad. If unowned, you may buy it. If owned, pay owner twice the rental.',
    effects: [{ kind: 'advance-to-nearest-railroad', payTwiceRent: true }],
  },
  {
    id: 'chance-dividend',
    text: 'Bank pays you dividend of $50.',
    effects: [{ kind: 'collect', amount: 50 }],
  },
  {
    id: 'chance-get-out-of-jail',
    text: 'Get Out of Jail Free. This card may be kept until needed.',
    effects: [{ kind: 'get-out-of-jail-free' }],
  },
  {
    id: 'chance-go-back-3',
    text: 'Go back 3 spaces.',
    effects: [{ kind: 'go-back-spaces', spaces: 3 }],
  },
  {
    id: 'chance-go-to-jail',
    text: 'Go directly to Jail. Do not pass Go, do not collect $200.',
    effects: [{ kind: 'go-to-jail' }],
  },
  {
    id: 'chance-repairs',
    text: 'Make general repairs on all your property: for each house pay $25, for each hotel pay $100.',
    effects: [{ kind: 'repairs', perHouse: 25, perHotel: 100 }],
  },
  {
    id: 'chance-speeding-fine',
    text: 'Speeding fine. Pay $15.',
    effects: [{ kind: 'pay', amount: 15 }],
  },
  {
    id: 'chance-reading-railroad',
    text: 'Take a trip to Reading Railroad. If you pass Go, collect $200.',
    effects: [{ kind: 'advance-to-space', spaceId: 'reading-railroad', grantGoIfPassed: true }],
  },
  {
    id: 'chance-boardwalk',
    text: 'Take a walk on the Boardwalk. Advance to Boardwalk.',
    effects: [{ kind: 'advance-to-space', spaceId: 'boardwalk', grantGoIfPassed: false }],
  },
  {
    id: 'chance-chairman',
    text: 'You have been elected Chairman of the Board. Pay each player $50.',
    effects: [{ kind: 'pay-each-player', amount: 50 }],
  },
  {
    id: 'chance-building-loan',
    text: 'Your building loan matures. Collect $150.',
    effects: [{ kind: 'collect', amount: 150 }],
  },
  {
    id: 'chance-crossword',
    text: 'You have won a crossword competition. Collect $100.',
    effects: [{ kind: 'collect', amount: 100 }],
  },
];

export const COMMUNITY_CHEST_CARDS: Card[] = [
  {
    id: 'cc-advance-go',
    text: 'Advance to Go. Collect $200.',
    effects: [{ kind: 'advance-to-space', spaceId: 'go', grantGoIfPassed: false }],
  },
  {
    id: 'cc-bank-error',
    text: 'Bank error in your favor. Collect $200.',
    effects: [{ kind: 'collect', amount: 200 }],
  },
  {
    id: 'cc-doctor-fee',
    text: "Doctor's fees. Pay $50.",
    effects: [{ kind: 'pay', amount: 50 }],
  },
  {
    id: 'cc-stock-sale',
    text: 'From sale of stock you get $50.',
    effects: [{ kind: 'collect', amount: 50 }],
  },
  {
    id: 'cc-get-out-of-jail',
    text: 'Get Out of Jail Free. This card may be kept until needed.',
    effects: [{ kind: 'get-out-of-jail-free' }],
  },
  {
    id: 'cc-go-to-jail',
    text: 'Go directly to Jail. Do not pass Go, do not collect $200.',
    effects: [{ kind: 'go-to-jail' }],
  },
  {
    id: 'cc-holiday-fund',
    text: 'Holiday fund matures. Receive $100.',
    effects: [{ kind: 'collect', amount: 100 }],
  },
  {
    id: 'cc-income-tax-refund',
    text: 'Income tax refund. Collect $20.',
    effects: [{ kind: 'collect', amount: 20 }],
  },
  {
    id: 'cc-birthday',
    text: 'It is your birthday. Collect $10 from every player.',
    effects: [{ kind: 'collect-from-each-player', amount: 10 }],
  },
  {
    id: 'cc-life-insurance',
    text: 'Life insurance matures. Collect $100.',
    effects: [{ kind: 'collect', amount: 100 }],
  },
  {
    id: 'cc-hospital-fees',
    text: 'Pay hospital fees of $100.',
    effects: [{ kind: 'pay', amount: 100 }],
  },
  {
    id: 'cc-school-fees',
    text: 'Pay school fees of $50.',
    effects: [{ kind: 'pay', amount: 50 }],
  },
  {
    id: 'cc-consultancy-fee',
    text: 'Receive $25 consultancy fee.',
    effects: [{ kind: 'collect', amount: 25 }],
  },
  {
    id: 'cc-street-repairs',
    text: 'You are assessed for street repair: $40 per house, $115 per hotel.',
    effects: [{ kind: 'repairs', perHouse: 40, perHotel: 115 }],
  },
  {
    id: 'cc-beauty-contest',
    text: 'You have won second prize in a beauty contest. Collect $10.',
    effects: [{ kind: 'collect', amount: 10 }],
  },
  {
    id: 'cc-inherit',
    text: 'You inherit $100.',
    effects: [{ kind: 'collect', amount: 100 }],
  },
];

export const CHANCE_BY_ID: Record<string, Card> = Object.fromEntries(
  CHANCE_CARDS.map((c) => [c.id, c]),
);
export const COMMUNITY_CHEST_BY_ID: Record<string, Card> = Object.fromEntries(
  COMMUNITY_CHEST_CARDS.map((c) => [c.id, c]),
);

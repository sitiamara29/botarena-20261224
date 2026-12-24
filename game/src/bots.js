import { createRng } from './engine.js';

export const BUILTIN_BOTS = [
  {
    name: 'Sprint',
    bid(state) {
      const cost = state.order.size * 3;
      const ceiling = state.order.ceiling;
      // Bids low: cost + (ceiling - cost) * 0.45 rounded
      const target = cost + (ceiling - cost) * 0.45;
      const b = Math.round(target);
      return b > cost ? b : cost + 1;
    }
  },
  {
    name: 'Marge',
    bid(state) {
      const cost = state.order.size * 3;
      const ceiling = state.order.ceiling;
      // Bids for margin: cost + (ceiling - cost) * 0.55
      const target = cost + (ceiling - cost) * 0.55;
      const b = Math.round(target);
      return b > cost ? b : cost + 1;
    }
  },
  {
    name: 'Taktik',
    bid(state) {
      const cost = state.order.size * 3;
      const ceiling = state.order.ceiling;
      // Adapts: if capacity low (< 10) or orders left few (< 10), bids higher to secure margin/wins
      const ordersLeft = 30 - state.orderIndex;
      const urgencyFactor = (state.myCapacity < 10 || ordersLeft < 10) ? 0.7 : 0.5;
      const target = cost + (ceiling - cost) * urgencyFactor;
      const b = Math.round(target);
      return b > cost ? b : cost + 1;
    }
  },
  {
    name: 'Zufall-fix',
    bid(state) {
      // Seeded PRNG seeded by seed (derived from round/orderIndex or state)
      // Since state doesn't have master seed, we use a hash of orderIndex + round + myCapacity
      const combinedSeed = state.orderIndex * 73 + state.round * 1009 + state.myCapacity * 31;
      const rng = createRng(combinedSeed);
      const cost = state.order.size * 3;
      const ceiling = state.order.ceiling;
      if (ceiling <= cost + 1) return cost + 1;
      const range = ceiling - (cost + 1) + 1;
      const b = cost + 1 + Math.floor(rng() * range);
      return b;
    }
  }
];

export function getBotByName(name) {
  return BUILTIN_BOTS.find(b => b.name === name) || BUILTIN_BOTS[0];
}

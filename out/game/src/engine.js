// Seeded PRNG (mulberry32)
export function createRng(seed) {
  let s = seed >>> 0;
  return function() {
    s += 0x6D2B79F5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = t + Math.imul(t ^ (t >>> 7), 61 | t) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Generate exactly 30 delivery orders from seed
export function generateOrders(seed) {
  const rng = createRng(seed);
  const orders = [];
  for (let i = 0; i < 30; i++) {
    const size = Math.floor(rng() * 5) + 1; // 1..5
    const ceiling = Math.floor(rng() * 21) + 8; // 8..28
    orders.push({ index: i, size, ceiling });
  }
  return orders;
}

// Simple FNV-1a hash for duel log
export function computeHash(str) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

// Execute duel between two bots [botA, botB] with seed
export function duel(bots, seed) {
  const orders = generateOrders(seed);
  const botNames = [bots[0].name, bots[1].name];
  
  // Playthrough 1: Seat A = bots[0], Seat B = bots[1]
  // Playthrough 2: Seat A = bots[1], Seat B = bots[0]
  
  const orderLogs = [];
  let capA1 = 24, capB1 = 24, scoreA1 = 0, scoreB1 = 0;
  let capA2 = 24, capB2 = 24, scoreA2 = 0, scoreB2 = 0;

  // Round 1 (Playthrough 1)
  for (let i = 0; i < 30; i++) {
    const ord = orders[i];
    const stateA = {
      order: { size: ord.size, ceiling: ord.ceiling },
      myCapacity: capA1,
      myScore: scoreA1,
      otherScore: scoreB1,
      round: 1,
      orderIndex: i
    };
    const stateB = {
      order: { size: ord.size, ceiling: ord.ceiling },
      myCapacity: capB1,
      myScore: scoreB1,
      otherScore: scoreA1,
      round: 1,
      orderIndex: i
    };

    let rawBidA = null;
    let rawBidB = null;
    try { rawBidA = bots[0].bid(stateA); } catch(e) { rawBidA = null; }
    try { rawBidB = bots[1].bid(stateB); } catch(e) { rawBidB = null; }

    const validA = isValidBid(rawBidA, ord.size, ord.ceiling, capA1);
    const validB = isValidBid(rawBidB, ord.size, ord.ceiling, capB1);

    let winnerSeat = null; // 'A', 'B', or null
    let winningBid = null;
    let pointsA = 0;
    let pointsB = 0;
    let reason = 'no valid bids';

    if (validA && validB) {
      if (rawBidA < rawBidB) {
        winnerSeat = 'A'; winningBid = rawBidA;
      } else if (rawBidB < rawBidA) {
        winnerSeat = 'B'; winningBid = rawBidB;
      } else {
        // Tie -> seat priority: Seat A wins tie in playthrough 1
        winnerSeat = 'A'; winningBid = rawBidA;
        reason = 'tie broken by seat priority (A)';
      }
    } else if (validA) {
      winnerSeat = 'A'; winningBid = rawBidA;
    } else if (validB) {
      winnerSeat = 'B'; winningBid = rawBidB;
    }

    if (winnerSeat === 'A') {
      const earned = winningBid - (ord.size * 3);
      capA1 -= ord.size;
      scoreA1 += earned;
      pointsA = earned;
      if (reason === 'no valid bids') reason = 'lowest valid bid';
    } else if (winnerSeat === 'B') {
      const earned = winningBid - (ord.size * 3);
      capB1 -= ord.size;
      scoreB1 += earned;
      pointsB = earned;
      if (reason === 'no valid bids') reason = 'lowest valid bid';
    } else {
      if (!validA && !validB) reason = 'both bids invalid or passed';
      else if (!validA) reason = 'bot A invalid/pass, bot B invalid/pass';
    }

    orderLogs.push({
      index: i,
      round: 1,
      size: ord.size,
      ceiling: ord.ceiling,
      bids: { A: rawBidA, B: rawBidB },
      valid: { A: validA, B: validB },
      winner: winnerSeat,
      winningBid,
      pointsA,
      pointsB,
      capA: capA1,
      capB: capB1,
      scoreA: scoreA1,
      scoreB: scoreB1,
      reason
    });
  }

  // Round 2 (Playthrough 2 - seats swapped: bots[1] is now player A, bots[0] is player B)
  for (let i = 0; i < 30; i++) {
    const ord = orders[i];
    // In round 2, bots[1] plays as seat A, bots[0] plays as seat B
    const stateBot1 = {
      order: { size: ord.size, ceiling: ord.ceiling },
      myCapacity: capA2,
      myScore: scoreA2,
      otherScore: scoreB2,
      round: 2,
      orderIndex: i
    };
    const stateBot0 = {
      order: { size: ord.size, ceiling: ord.ceiling },
      myCapacity: capB2,
      myScore: scoreB2,
      otherScore: scoreA2,
      round: 2,
      orderIndex: i
    };

    let rawBidBot1 = null;
    let rawBidBot0 = null;
    try { rawBidBot1 = bots[1].bid(stateBot1); } catch(e) { rawBidBot1 = null; }
    try { rawBidBot0 = bots[0].bid(stateBot0); } catch(e) { rawBidBot0 = null; }

    const validBot1 = isValidBid(rawBidBot1, ord.size, ord.ceiling, capA2);
    const validBot0 = isValidBid(rawBidBot0, ord.size, ord.ceiling, capB2);

    let winnerSeat = null; // 'A' (bot1) or 'B' (bot0)
    let winningBid = null;
    let pointsBot1 = 0;
    let pointsBot0 = 0;
    let reason = 'no valid bids';

    if (validBot1 && validBot0) {
      if (rawBidBot1 < rawBidBot0) {
        winnerSeat = 'A'; winningBid = rawBidBot1;
      } else if (rawBidBot0 < rawBidBot1) {
        winnerSeat = 'B'; winningBid = rawBidBot0;
      } else {
        // Tie in round 2 -> seat priority: Seat A (bot1) wins tie in round 2
        winnerSeat = 'A'; winningBid = rawBidBot1;
        reason = 'tie broken by seat priority (A)';
      }
    } else if (validBot1) {
      winnerSeat = 'A'; winningBid = rawBidBot1;
    } else if (validBot0) {
      winnerSeat = 'B'; winningBid = rawBidBot0;
    }

    if (winnerSeat === 'A') {
      const earned = winningBid - (ord.size * 3);
      capA2 -= ord.size;
      scoreA2 += earned;
      pointsBot1 = earned;
      if (reason === 'no valid bids') reason = 'lowest valid bid';
    } else if (winnerSeat === 'B') {
      const earned = winningBid - (ord.size * 3);
      capB2 -= ord.size;
      scoreB2 += earned;
      pointsBot0 = earned;
      if (reason === 'no valid bids') reason = 'lowest valid bid';
    }

    // Map back to global A (bots[0]) and B (bots[1]) for logging symmetry
    const pointsA_r2 = pointsBot0;
    const pointsB_r2 = pointsBot1;
    scoreA1 += pointsA_r2; // accumulate into final totals for bots[0]
    scoreB1 += pointsBot1; // accumulate into final totals for bots[1]

    orderLogs.push({
      index: i,
      round: 2,
      size: ord.size,
      ceiling: ord.ceiling,
      bids: { A: rawBidBot0, B: rawBidBot1 }, // Stored as Seat A (bots[0]) and Seat B (bots[1])
      valid: { A: validBot0, B: validBot1 },
      winner: winnerSeat === 'A' ? 'B' : (winnerSeat === 'B' ? 'A' : null), // relative to bots[0] (A) and bots[1] (B)
      winningBid,
      pointsA: pointsA_r2,
      pointsB: pointsBot1,
      capA: capB2,
      capB: capA2,
      scoreA: scoreA1,
      scoreB: scoreB1,
      reason
    });
  }

  const totals = {
    A: scoreA1,
    B: scoreB1,
    capA: capB2,
    capB: capA2
  };

  const partialLog = {
    seed,
    bots: botNames,
    orders: orderLogs,
    totals
  };

  const hash = computeHash(JSON.stringify(partialLog));
  return { ...partialLog, hash };
}

function isValidBid(bid, size, ceiling, capacity) {
  if (typeof bid !== 'number' || isNaN(bid)) return false;
  if (!Number.isInteger(bid)) return false;
  const cost = size * 3;
  if (bid <= cost) return false;
  if (bid > ceiling) return false;
  if (size > capacity) return false;
  return true;
}

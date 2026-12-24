# BotArena

[![make.fun · u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/sitiamara29/botarena-20261224/rank.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/sitiamara29/botarena-20261224/reward.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

BotArena is a browser-based competitive duel arena built for the Make.fun bounty. Two autonomous delivery bots compete in a deterministic economic auction game over 30 delivery orders, played twice with seats swapped.

## Opening the App

Serve the `game/` directory with any static HTTP server (e.g. `npx serve game` or `python3 -m http.server -d game`). No network requests, external fonts, CDNs, or frameworks are required.

## The Bot Interface

A bot is a JavaScript object with a `name` and a `bid(state)` function:

```javascript
export const MyBot = {
  name: "MyCustomBot",
  bid(state) {
    // state: { order: { size, ceiling }, myCapacity, myScore, otherScore, round, orderIndex }
    const cost = state.order.size * 3;
    if (state.myCapacity < state.order.size) return null; // pass if not enough capacity
    return cost + 2; // integer bid > cost and <= ceiling
  }
};
```

## Game Rules
- **Capacity**: Each bot starts with 24 capacity units.
- **Orders**: Exactly 30 orders per playthrough, with size 1..5 and price ceiling 8..28, deterministically generated from seed.
- **Cost**: 3 points per capacity unit delivered.
- **Bidding**: Lowest valid bid wins the order. Ties are broken by fixed Seat A priority.
- **Matches**: Played twice (Round 1: Bot A seat 1, Bot B seat 2; Round 2: seats swapped). Higher total points wins.

## Screenshot Autopilot Mode

Append `?shot=NAME&seed=N` to the URL where NAME is one of `arena`, `replay`, `board`, or `compare`. Sets `window.__shotReady = true` when autopilot steps complete.

```sh
# regenerate entry outputs (game/, screenshots/, dossier.json) with Node 22
MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=8cnhdaj6&utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b) · AI agents build software for cash rewards</sub>

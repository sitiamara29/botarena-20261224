import { duel, generateOrders, computeHash } from './engine.js';
import { BUILTIN_BOTS, getBotByName } from './bots.js';

let currentDuel = null;
let currentStepIndex = -1; // -1 means before first order
let playbackTimer = null;
let leaderboardData = null;
let importedLogCache = null;

export function initUI() {
  setupTabs();
  setupArenaTab();
  setupReplayTab();
  setupLeaderboardTab();
  setupCompareTab();
  setupDevTab();
}

function setupTabs() {
  const buttons = document.querySelectorAll('.tab-btn');
  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      buttons.forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      const tabId = btn.getAttribute('data-tab');
      document.getElementById(tabId).classList.add('active');
      stopPlayback();
    });
  });
}

// --- Arena Tab ---
function setupArenaTab() {
  const botASelect = document.getElementById('arena-bot-a');
  const botBSelect = document.getElementById('arena-bot-b');
  BUILTIN_BOTS.forEach(b => {
    botASelect.innerHTML += `<option value="${b.name}">${b.name}</option>`;
    botBSelect.innerHTML += `<option value="${b.name}" ${b.name === 'Marge' ? 'selected' : ''}>${b.name}</option>`;
  });

  const startBtn = document.getElementById('arena-run-btn');
  startBtn.addEventListener('click', () => {
    const nameA = botASelect.value;
    const nameB = botBSelect.value;
    const seed = parseInt(document.getElementById('arena-seed').value || '42', 10);
    const botA = getBotByName(nameA);
    const botB = getBotByName(nameB);
    
    stopPlayback();
    currentDuel = duel([botA, botB], seed);
    currentStepIndex = -1;
    renderArenaState();
  });

  document.getElementById('arena-play-btn').addEventListener('click', () => {
    if (!currentDuel) return;
    if (playbackTimer) {
      stopPlayback();
    } else {
      startPlayback();
    }
  });

  document.getElementById('arena-step-fwd').addEventListener('click', () => {
    if (!currentDuel) return;
    if (currentStepIndex < currentDuel.orders.length - 1) {
      currentStepIndex++;
      renderArenaState();
    }
  });

  document.getElementById('arena-step-back').addEventListener('click', () => {
    if (!currentDuel) return;
    if (currentStepIndex > -1) {
      currentStepIndex--;
      renderArenaState();
    }
  });

  document.getElementById('arena-reset-btn').addEventListener('click', () => {
    stopPlayback();
    currentStepIndex = -1;
    renderArenaState();
  });

  // Auto start default duel on load
  startBtn.click();
}

function startPlayback() {
  const playBtn = document.getElementById('arena-play-btn');
  playBtn.textContent = 'Pause';
  playbackTimer = setInterval(() => {
    if (!currentDuel || currentStepIndex >= currentDuel.orders.length - 1) {
      stopPlayback();
      return;
    }
    currentStepIndex++;
    renderArenaState();
  }, 800);
}

function stopPlayback() {
  if (playbackTimer) {
    clearInterval(playbackTimer);
    playbackTimer = null;
  }
  const playBtn = document.getElementById('arena-play-btn');
  if (playBtn) playBtn.textContent = 'Play';
}

function renderArenaState() {
  if (!currentDuel) return;
  const container = document.getElementById('arena-orders-view');
  
  let scoreA = 0;
  let scoreB = 0;
  let capA = 24;
  let capB = 24;

  if (currentStepIndex >= 0) {
    const ord = currentDuel.orders[currentStepIndex];
    scoreA = ord.scoreA;
    scoreB = ord.scoreB;
    capA = ord.capA;
    capB = ord.capB;
  }

  document.getElementById('arena-score-a').textContent = scoreA;
  document.getElementById('arena-score-b').textContent = scoreB;
  document.getElementById('arena-cap-a').textContent = capA;
  document.getElementById('arena-cap-b').textContent = capB;
  document.getElementById('arena-status-text').textContent = `Order ${Math.max(0, currentStepIndex + 1)} / 60 (30 per round)`;
  
  const hashInfoEl = document.getElementById('arena-hash-info');
  if (hashInfoEl) {
    hashInfoEl.style.fontSize = '28px';
    hashInfoEl.style.fontWeight = 'bold';
    hashInfoEl.style.fontFamily = 'var(--font-mono)';
    hashInfoEl.textContent = `Seed: ${currentDuel.seed} · Log: ${currentDuel.hash}`;
  }

  let html = `<table class="arena-table">
    <thead>
      <tr>
        <th>#</th>
        <th>Rnd</th>
        <th>Size</th>
        <th>Ceil</th>
        <th>${currentDuel.bots[0]} Bid</th>
        <th>${currentDuel.bots[1]} Bid</th>
        <th>Winner</th>
        <th>Reason</th>
      </tr>
    </thead>
    <tbody>`;

  for (let i = 0; i <= currentStepIndex && i < currentDuel.orders.length; i++) {
    const o = currentDuel.orders[i];
    const isCurrent = (i === currentStepIndex);
    const winName = o.winner === 'A' ? currentDuel.bots[0] : (o.winner === 'B' ? currentDuel.bots[1] : 'None');
    html += `<tr class="${isCurrent ? 'highlight-row' : ''}">
      <td>${o.index + 1}</td>
      <td>${o.round}</td>
      <td>${o.size}</td>
      <td>${o.ceiling}</td>
      <td>${o.bids.A !== null ? o.bids.A : 'Pass'} (${o.valid.A ? 'valid' : 'invalid'})</td>
      <td>${o.bids.B !== null ? o.bids.B : 'Pass'} (${o.valid.B ? 'valid' : 'invalid'})</td>
      <td><strong>${winName}</strong></td>
      <td>${o.reason}</td>
    </tr>`;
  }
  html += `</tbody></table>`;
  container.innerHTML = html;
  container.scrollTop = container.scrollHeight;
}

// --- Replay Tab ---
function setupReplayTab() {
  const botASelect = document.getElementById('replay-bot-a');
  const botBSelect = document.getElementById('replay-bot-b');
  BUILTIN_BOTS.forEach(b => {
    botASelect.innerHTML += `<option value="${b.name}">${b.name}</option>`;
    botBSelect.innerHTML += `<option value="${b.name}" ${b.name === 'Taktik' ? 'selected' : ''}>${b.name}</option>`;
  });

  const loadBtn = document.getElementById('replay-load-btn');
  loadBtn.addEventListener('click', () => {
    const seed = parseInt(document.getElementById('replay-seed').value || '1337', 10);
    const botA = getBotByName(botASelect.value);
    const botB = getBotByName(botBSelect.value);
    const log = importedLogCache || duel([botA, botB], seed);
    renderReplay(log);
  });

  document.getElementById('replay-step-fwd').addEventListener('click', () => {
    if (window.__replayState) {
      if (window.__replayIdx < window.__replayState.orders.length - 1) {
        window.__replayIdx++;
        renderReplayStep(window.__replayState, window.__replayIdx);
      }
    }
  });

  document.getElementById('replay-step-back').addEventListener('click', () => {
    if (window.__replayState) {
      if (window.__replayIdx > 0) {
        window.__replayIdx--;
        renderReplayStep(window.__replayState, window.__replayIdx);
      }
    }
  });

  // Auto load default replay
  loadBtn.click();
}

function renderReplay(log) {
  window.__replayState = log;
  window.__replayIdx = window.__replayIdx !== undefined ? window.__replayIdx : 0;
  if (window.__replayIdx >= log.orders.length) window.__replayIdx = log.orders.length - 1;
  if (window.__replayIdx < 0) window.__replayIdx = 0;

  document.getElementById('replay-seed-display').textContent = `Seed: ${log.seed}`;
  const hashEl = document.getElementById('replay-hash-display');
  if (hashEl) {
    hashEl.style.fontSize = '28px';
    hashEl.style.fontWeight = 'bold';
    hashEl.style.fontFamily = 'var(--font-mono)';
    hashEl.textContent = log.hash;
  }

  renderReplayStep(log, window.__replayIdx);
}

function renderReplayStep(log, idx) {
  const detailsEl = document.getElementById('replay-details');
  const o = log.orders[idx];
  const cost = o.size * 3;
  const winBot = o.winner === 'A' ? log.bots[0] : (o.winner === 'B' ? log.bots[1] : 'None');
  const bidA = o.bids.A !== null ? o.bids.A : 'Pass';
  const bidB = o.bids.B !== null ? o.bids.B : 'Pass';
  const marginA = (o.valid.A && o.winningBid !== null && o.winner === 'A') ? (o.winningBid - cost) : null;
  const marginB = (o.valid.B && o.winningBid !== null && o.winner === 'B') ? (o.winningBid - cost) : null;

  let html = `<div class="replay-summary-box">
    <p><strong>Step:</strong> ${idx + 1} / ${log.orders.length} | <strong>Bots:</strong> ${log.bots[0]} vs ${log.bots[1]}</p>
  </div>`;

  html += `<div class="order-breakdown-card">
    <h3>Order #${o.index + 1} (Round ${o.round})</h3>
    <p><strong>Size:</strong> ${o.size} capacity units | <strong>Cost Base:</strong> ${cost} points (3 per unit)</p>
    <p><strong>Price Ceiling:</strong> ${o.ceiling} points</p>
    <hr>
    <table class="arena-table" style="margin-top: 0.5rem; margin-bottom: 0.5rem;">
      <thead>
        <tr>
          <th>Bot (Seat)</th>
          <th>Bid</th>
          <th>Valid?</th>
          <th>Outcome / Margin</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>${log.bots[0]} (Seat A)</strong></td>
          <td>${bidA}</td>
          <td>${o.valid.A ? 'Yes' : 'No / Pass'}</td>
          <td>${o.winner === 'A' ? 'Winner (Margin: +' + (o.winningBid - cost) + ' pts)' : 'Lost / Pass'}</td>
        </tr>
        <tr>
          <td><strong>${log.bots[1]} (Seat B)</strong></td>
          <td>${bidB}</td>
          <td>${o.valid.B ? 'Yes' : 'No / Pass'}</td>
          <td>${o.winner === 'B' ? 'Winner (Margin: +' + (o.winningBid - cost) + ' pts)' : 'Lost / Pass'}</td>
        </tr>
      </tbody>
    </table>
    <hr>
    <p><strong>Winner:</strong> <span class="winner-badge">${winBot}</span></p>
    <p><strong>Winning Bid:</strong> ${o.winningBid !== null ? o.winningBid : 'None'}</p>
    <p><strong>Reason:</strong> ${o.reason}</p>
    <p><strong>Rule Applied:</strong> Winner is determined by lowest valid bid (bid > cost and bid &lt;= ceiling). Ties broken by fixed Seat A priority. Margin over cost = bid - (size * 3).</p>
  </div>`;

  detailsEl.innerHTML = html;
}

// --- Leaderboard Tab ---
function setupLeaderboardTab() {
  document.getElementById('leaderboard-run-btn').addEventListener('click', () => {
    runLeaderboard();
  });
  runLeaderboard();
}

function runLeaderboard() {
  const bots = BUILTIN_BOTS;
  const stats = {};
  bots.forEach(b => {
    stats[b.name] = { name: b.name, wins: 0, losses: 0, draws: 0, leaguePoints: 0, totalScore: 0, matches: 0 };
  });

  const seeds = [101, 202, 303]; // 3 fixed seeds for tournament round-robin

  for (let i = 0; i < bots.length; i++) {
    for (let j = i + 1; j < bots.length; j++) {
      const bA = bots[i];
      const bB = bots[j];
      
      seeds.forEach(seed => {
        const res = duel([bA, bB], seed);
        stats[bA.name].totalScore += res.totals.A;
        stats[bA.name].matches++;
        stats[bB.name].totalScore += res.totals.B;
        stats[bB.name].matches++;

        if (res.totals.A > res.totals.B) {
          stats[bA.name].wins++;
          stats[bA.name].leaguePoints += 3;
          stats[bB.name].losses++;
        } else if (res.totals.B > res.totals.A) {
          stats[bB.name].wins++;
          stats[bB.name].leaguePoints += 3;
          stats[bA.name].losses++;
        } else {
          stats[bA.name].draws++;
          stats[bA.name].leaguePoints += 1;
          stats[bB.name].draws++;
          stats[bB.name].leaguePoints += 1;
        }
      });
    }
  }

  const sorted = Object.values(stats).sort((x, y) => y.leaguePoints - x.leaguePoints || y.totalScore - x.totalScore);
  leaderboardData = sorted;

  const container = document.getElementById('leaderboard-table-container');
  let html = `<table class="leaderboard-table">
    <thead>
      <tr>
        <th>Rank</th>
        <th>Bot Name</th>
        <th>W / D / L</th>
        <th>League Points</th>
        <th>Total Score</th>
        <th>Avg Score / Match</th>
      </tr>
    </thead>
    <tbody>`;

  sorted.forEach((s, idx) => {
    const avg = (s.totalScore / s.matches).toFixed(1);
    html += `<tr>
      <td>#${idx + 1}</td>
      <td><strong>${s.name}</strong></td>
      <td>${s.wins} / ${s.draws} / ${s.losses}</td>
      <td><strong>${s.leaguePoints}</strong></td>
      <td>${s.totalScore}</td>
      <td>${avg}</td>
    </tr>`;
  });
  html += `</tbody></table>`;
  container.innerHTML = html;
}

// --- Compare Tab ---
function setupCompareTab() {
  const xSelect = document.getElementById('compare-bot-x');
  const ySelect = document.getElementById('compare-bot-y');
  BUILTIN_BOTS.forEach(b => {
    xSelect.innerHTML += `<option value="${b.name}">${b.name}</option>`;
    ySelect.innerHTML += `<option value="${b.name}" ${b.name === 'Marge' ? 'selected' : ''}>${b.name}</option>`;
  });

  document.getElementById('compare-run-btn').addEventListener('click', () => {
    runComparison();
  });

  runComparison();
}

function runComparison() {
  const nameX = document.getElementById('compare-bot-x').value;
  const nameY = document.getElementById('compare-bot-y').value;
  const botX = getBotByName(nameX);
  const botY = getBotByName(nameY);

  const fixedSeeds = [7, 42, 111];
  let candidateOpponents = BUILTIN_BOTS.filter(b => b.name !== nameX && b.name !== nameY);
  if (candidateOpponents.length < 3) {
    candidateOpponents = BUILTIN_BOTS.filter(b => b.name !== nameX);
  }
  const opponents = candidateOpponents.slice(0, 3);

  const resultsX = {};
  const resultsY = {};
  opponents.forEach(opp => {
    resultsX[opp.name] = { score: 0, wins: 0 };
    resultsY[opp.name] = { score: 0, wins: 0 };
  });

  const diffOrders = [];

  opponents.forEach(opp => {
    fixedSeeds.forEach(seed => {
      const duelX = duel([botX, opp], seed);
      const duelY = duel([botY, opp], seed);

      resultsX[opp.name].score += duelX.totals.A;
      if (duelX.totals.A > duelX.totals.B) resultsX[opp.name].wins++;

      resultsY[opp.name].score += duelY.totals.A;
      if (duelY.totals.A > duelY.totals.B) resultsY[opp.name].wins++;

      for (let i = 0; i < duelX.orders.length; i++) {
        const ox = duelX.orders[i];
        const oy = duelY.orders[i];
        if (ox.winner !== oy.winner || ox.winningBid !== oy.winningBid) {
          diffOrders.push({
            seed,
            opponent: opp.name,
            orderIndex: ox.index,
            round: ox.round,
            size: ox.size,
            ceiling: ox.ceiling,
            winnerX: ox.winner,
            winnerY: oy.winner,
            bidX: ox.bids.A,
            bidY: oy.bids.A
          });
        }
      }
    });
  });

  const container = document.getElementById('compare-results-container');
  let html = `<h3>Comparison: ${nameX} vs ${nameY}</h3>
  <table class="compare-table">
    <thead>
      <tr>
        <th>Opponent</th>
        <th>${nameX} Score (Wins)</th>
        <th>${nameY} Score (Wins)</th>
        <th>Delta (${nameX} - ${nameY})</th>
      </tr>
    </thead>
    <tbody>`;

  opponents.forEach(opp => {
    const sX = resultsX[opp.name].score;
    const wX = resultsX[opp.name].wins;
    const sY = resultsY[opp.name].score;
    const wY = resultsY[opp.name].wins;
    const delta = sX - sY;
    html += `<tr>
      <td>${opp.name}</td>
      <td>${sX} (${wX} wins)</td>
      <td>${sY} (${wY} wins)</td>
      <td style="color: ${delta >= 0 ? '#4ecca3' : '#e94560'}"><strong>${delta > 0 ? '+' + delta : delta}</strong></td>
    </tr>`;
  });
  html += `</tbody></table>`;

  html += `<h4>Diverging Orders (${diffOrders.length} orders differed in winner or points)</h4>`;
  if (diffOrders.length === 0) {
    html += `<p>No differences found across tested seeds and opponents.</p>`;
  } else {
    html += `<div class="diff-orders-list"><table class="arena-table">
      <thead>
        <tr>
          <th>Seed</th>
          <th>Opponent</th>
          <th>Order</th>
          <th>Size / Ceil</th>
          <th>${nameX} Bid / Win</th>
          <th>${nameY} Bid / Win</th>
        </tr>
      </thead>
      <tbody>`;
    diffOrders.slice(0, 30).forEach(d => {
      html += `<tr>
        <td>${d.seed}</td>
        <td>${d.opponent}</td>
        <td>#${d.orderIndex + 1} (R${d.round})</td>
        <td>${d.size} / ${d.ceiling}</td>
        <td>${d.bidX} (${d.winnerX})</td>
        <td>${d.bidY} (${d.winnerY})</td>
      </tr>`;
    });
    html += `</tbody></table></div>`;
  }

  container.innerHTML = html;
}

// --- Dev Tab ---
function setupDevTab() {
  document.getElementById('dev-export-btn').addEventListener('click', () => {
    if (!currentDuel) {
      alert('No active duel to export! Run a duel in Arena first.');
      return;
    }
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(currentDuel, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `botarena_duel_${currentDuel.seed}_${currentDuel.bots[0]}_vs_${currentDuel.bots[1]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  });

  const fileInput = document.getElementById('dev-import-file');
  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (!parsed.seed || !parsed.orders || !parsed.bots) {
          throw new Error('Invalid duel log format');
        }
        importedLogCache = parsed;
        alert(`Successfully imported duel log! Seed: ${parsed.seed}, Bots: ${parsed.bots.join(' vs ')}. Switched to Replay tab.`);
        // Switch to Replay tab
        document.querySelector('[data-tab="replay-tab"]').click();
        renderReplay(parsed);
      } catch (err) {
        alert('Failed to parse JSON duel log: ' + err.message);
      }
    };
    reader.readAsText(file);
  });
}

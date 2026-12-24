import { duel } from './engine.js';
import { getBotByName } from './bots.js';

export function handleScreenshotAutopilot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seedParam = params.get('seed');
  const seed = seedParam ? parseInt(seedParam, 10) : 42;

  if (!shot) return;

  window.__shotReady = false;

  setTimeout(() => {
    try {
      if (shot === 'arena') {
        document.querySelector('[data-tab="arena-tab"]').click();
        document.getElementById('arena-bot-a').value = 'Sprint';
        document.getElementById('arena-bot-b').value = 'Taktik';
        document.getElementById('arena-seed').value = seed;
        document.getElementById('arena-run-btn').click();
        
        // Step forward 6 times
        for (let i = 0; i < 6; i++) {
          document.getElementById('arena-step-fwd').click();
        }
      } else if (shot === 'replay') {
        document.querySelector('[data-tab="replay-tab"]').click();
        document.getElementById('replay-seed').value = seed;
        document.getElementById('replay-bot-a').value = 'Sprint';
        document.getElementById('replay-bot-b').value = 'Marge';
        document.getElementById('replay-load-btn').click();

        // Step to order 4 (index 3)
        if (window.__replayState) {
          window.__replayIdx = 3;
          // Re-trigger render step
          const botA = getBotByName('Sprint');
          const botB = getBotByName('Marge');
          const log = duel([botA, botB], seed);
          // renderReplay step 3
          const detailsEl = document.getElementById('replay-details');
          if (detailsEl) {
            window.__replayState = log;
            window.__replayIdx = 3;
            // dispatch custom or call renderReplayStep via UI module functions if accessible, or trigger click
            document.getElementById('replay-step-fwd').click();
            document.getElementById('replay-step-back').click();
          }
        }
      } else if (shot === 'board') {
        document.querySelector('[data-tab="leaderboard-tab"]').click();
        document.getElementById('leaderboard-run-btn').click();
      } else if (shot === 'compare') {
        document.querySelector('[data-tab="compare-tab"]').click();
        document.getElementById('compare-bot-x').value = 'Sprint';
        document.getElementById('compare-bot-y').value = 'Taktik';
        document.getElementById('compare-run-btn').click();
      }
    } catch (e) {
      console.error('Shot error:', e);
    } finally {
      window.__shotReady = true;
    }
  }, 200);
}

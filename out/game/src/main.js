import { initUI } from './ui.js';
import { handleScreenshotAutopilot } from './shots.js';

document.addEventListener('DOMContentLoaded', () => {
  initUI();
  handleScreenshotAutopilot();
});

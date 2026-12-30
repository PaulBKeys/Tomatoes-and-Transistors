/* ==========================================================================
   TOMATOES & TRANSISTORS // V62.0 MODULE ENTRYPOINT
   Zero frameworks, zero build step — native browser ES Modules.
   ========================================================================== */
import { initUI } from './ui.js';
import { initMedia } from './media.js';
import { initArchives } from './archives.js';
import { initTelemetry } from './telemetry.js';
import { initPatch } from './patch.js';
import { initNetTools } from './nettools.js';

document.addEventListener('DOMContentLoaded', () => {
  const ui = initUI();
  initMedia(ui);
  initArchives(ui);
  initTelemetry(ui);
  initPatch(ui);
  initNetTools();
});
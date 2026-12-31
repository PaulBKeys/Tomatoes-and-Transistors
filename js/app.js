/* ==========================================================================
   TOMATOES & TRANSISTORS // V62.9 MODULE ENTRYPOINT
   Zero frameworks, zero build step: native browser ES Modules.
   ========================================================================== */
import { initUI } from './ui.js?v=62.12';
import { initMedia } from './media.js?v=62.12';
import { initArchives } from './archives.js?v=62.12';
import { initTelemetry } from './telemetry.js?v=62.12';
import { initPatch } from './patch.js?v=62.12';
import { initNetTools } from './nettools.js?v=62.12';

document.addEventListener('DOMContentLoaded', () => {
  const ui = initUI();
  initMedia(ui);
  initArchives(ui);
  initTelemetry(ui);
  initPatch(ui);
  initNetTools();
});
// Brinebell Cove — every tuning number and shared layout in one place.
// The playfield is a fixed 1280x800 logical area: a side-on cove on the left
// 880 px and a harbour ledger panel on the right 400 px. The renderer scales
// the whole thing to the window, so no rule depends on the screen size.

export const FIELD = { width: 1280, height: 800, sceneWidth: 880, waterY: 332, seabedY: 748 };
export const PANEL = { x: 880, width: 400 };
export const STEP = 1 / 60;
export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** One fishing day: 06:00 to 20:00 squeezed into 210 real seconds. */
export const DAY = { startHour: 6, endHour: 20, seconds: 210 };
export const START_COINS = 40;

/** Where the rod tip sits when the angler is at rest, and where casts land. */
export const ANGLER = { x: 238, dockY: 322, rodTipX: 356, rodTipY: 196 };
export const CAST = { minX: 430, maxX: 848, chargeSeconds: 1.15 };

export const BITE = { minWait: 1.5, maxWait: 6.2, windowSeconds: 1.0, nibbleChance: 0.55 };
export const REEL = {
  baseProgress: 0.16,        // fraction of the way in per second while holding
  fishPullback: 0.045,       // how fast the fish takes line back when you let go
  tensionRise: 34,           // tension points per second while holding
  tensionFall: 46,           // tension points per second while released
  surgeTension: 26,          // extra rise while the fish surges and you hold on
  steerRelief: 22,           // tension relief per second for leaning the right way
  dangerAt: 78,              // tension where the line starts to sing
};

export const WEATHER_SECONDS = { min: 38, max: 58 };
export const BEST_KEY = 'brinebell-cove.best-day';
export const DEX_KEY = 'brinebell-cove.dex';

/** Clickable rectangles inside the ledger panel, shared by render + input. */
export const UI = {
  tabs: [
    { id: 'log', label: 'Catch Log', x: 896, y: 118, w: 112, h: 38 },
    { id: 'shop', label: 'Shop', x: 1016, y: 118, w: 112, h: 38 },
    { id: 'quests', label: 'Quests', x: 1136, y: 118, w: 128, h: 38 },
  ],
  sellButton: { x: 896, y: 700, w: 368, h: 52 },
  shopRows: [0, 1, 2].map((i) => ({ x: 896, y: 196 + i * 148, w: 368, h: 132 })),
  endDayButton: { x: 896, y: 756, w: 368, h: 34 },
};

export function pointIn(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

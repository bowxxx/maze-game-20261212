// Tidebloom level table: five sunken gardens, each larger and meaner.
// par is the target clear time in seconds; beating it earns bonus score.
export const LEVELS = [
  { name: "Coral Steps", cols: 15, rows: 11, pearls: 2, wardens: 0, tideGates: 0, braid: 0.10, par: 45, seed: 1201 },
  { name: "Kelp Halls", cols: 19, rows: 13, pearls: 3, wardens: 1, tideGates: 2, braid: 0.12, par: 70, seed: 2407 },
  { name: "Tidegate Deep", cols: 23, rows: 15, pearls: 3, wardens: 2, tideGates: 4, braid: 0.14, par: 95, seed: 3613 },
  { name: "Warden's Reef", cols: 27, rows: 17, pearls: 4, wardens: 3, tideGates: 5, braid: 0.15, par: 125, seed: 4829 },
  { name: "Sunken Observatory", cols: 31, rows: 19, pearls: 4, wardens: 4, tideGates: 7, braid: 0.16, par: 160, seed: 6043 },
];

export const RULES = {
  stepMs: 132,          // one cell of swimming
  dashMs: 68,           // one cell while dashing
  wardenStepMs: 460,    // warden patrol pace
  wardenPenaltySec: 5,  // touching a warden costs time
  tideCycleMs: 5200,    // tide gates breathe on this cycle
  tideOpenMs: 3200,     // ...and stay open this long
  hintCharges: 3,
  pearlScore: 250,
  chartScorePerPct: 4,
};

export const PALETTE = {
  floorA: "#0a3550",
  floorB: "#08304a",
  floorSeen: "#0e4a66",
  wallTop: "#1b7f8c",
  wallFace: "#0d5566",
  wallEdge: "#35c4b5",
  coral: "#ff7a59",
  gold: "#ffc94d",
  pearl: "#ffb7d5",
  player: "#fff3c4",
  warden: "#ff4d5e",
  tide: "#54e0ff",
  chalk: "#ffffff",
};

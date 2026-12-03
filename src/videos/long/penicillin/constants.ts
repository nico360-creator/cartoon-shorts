// Palette, fonts and the recurring cast for "Penicillin". Flat, bright, thick plum-black outlines.
import { Outfit, SKIN } from "./toon";

export const FONT = "'Luckiest Guy', 'Arial Black', sans-serif";
export const W = 1920, H = 1080, FPS = 30;

export const COLORS = {
  ink: "#241726",
  capText: "#ffffff", capKey: "#ffd23f", cardRed: "#e0322b", cardBlue: "#2f63d6", cardYellow: "#ffe066", sfxPink: "#ff7eb6",
  // lab 1928
  labWall: "#f1e6c8", labWallDark: "#e2d3ad", labFloor: "#b98a5a", bench: "#a8693a", benchTop: "#c98a52", tile: "#dfe9e4",
  shelf: "#8c5a32", glass: "#cfeef0", window: "#9fd7ff",
  // science
  sciBg: "#bfe6f5", sciGrid: "#a6d6ea", brick: "#e0703c", brickDark: "#b8532a", mortar: "#f6d7a8",
  staph: "#ffcc3d", staphDark: "#e0a321", mould: "#5fbf6a", mouldDark: "#3f8f4c", mouldBlue: "#7cc7c9", agar: "#f6e7a6",
  halo: "#fdf6d6", pen: "#7fd3ff", humanCell: "#ff9db0",
  // places
  sky: "#8fd3ff", skyWarm: "#ffd9a0", grass: "#79c35a", grassDark: "#5ea544", road: "#f0a24b", brickRed: "#c4553d",
  stone: "#e8dcc0", stoneDark: "#c9b894", sea: "#3fa7e0", sand: "#f3d48b", night: "#2d3a6b",
  red: "#e0322b", green: "#3fb950", white: "#ffffff", gold: "#f6c33b", grey: "#9aa3ad",
};

const COAT = "#f4f4ec";
export const FLEMING: Outfit = { jacket: COAT, pants: "#4a4f63", boots: "#3a2a22", hat: "hair", hair: "#9a8f80", skin: SKIN, buttons: "#c9c9c0" };
export const FLOREY: Outfit = { jacket: COAT, pants: "#3b3f52", boots: "#3a2a22", hat: "hair", hair: "#6b4a2e", skin: "#f5c9a0" };
export const CHAIN: Outfit = { jacket: COAT, pants: "#2f3342", boots: "#2a201a", hat: "hair", hair: "#1f1a1a", moustache: "#1f1a1a", skin: "#ecd0b6" };
export const HEATLEY: Outfit = { jacket: COAT, pants: "#5a5040", boots: "#3a2a22", hat: "hair", hair: "#c79a5a", skin: SKIN };
export const ASSIST1: Outfit = { jacket: COAT, pants: "#41506b", boots: "#3a2a22", hat: "hair", hair: "#4a3020", skin: "#f5c9a0", build: "adult" };
export const ASSIST2: Outfit = { jacket: COAT, pants: "#5b4a6b", boots: "#3a2a22", hat: "hair", hair: "#d9b25a", skin: SKIN };
export const MOULDMAN: Outfit = { jacket: "#8fd19e", pants: "#3b3f52", boots: "#3a2a22", hat: "hair", hair: "#3a2a22", skin: "#ecd0b6", moustache: "#3a2a22" };
export const POLICE: Outfit = { jacket: "#22345f", pants: "#1d2a4a", boots: "#1a1a22", hat: "hair", hair: "#5a3b2a", skin: "#f5c9a0", buttons: "#e8c45a" };
export const PATIENT: Outfit = { jacket: "#bcd7f2", pants: "#bcd7f2", boots: "#bcd7f2", hat: "hair", hair: "#5a3b2a", skin: "#f5c9a0" };
export const NURSE: Outfit = { jacket: "#ffffff", pants: "#6aa0d8", boots: "#ffffff", hat: "cap", cap: "#ffffff", skin: "#ecd0b6", dress: "#6aa0d8" };
export const SOLDIER = (v = 0): Outfit => ({ jacket: "#6f7b3c", pants: "#5d6633", boots: "#3a2a22", hat: "cap", cap: "#56602d",
  skin: [SKIN, "#f5c9a0", "#ecd0b6", "#c99067"][v % 4], belt: "#c9b27a", moustache: v % 3 === 1 ? "#4a3426" : undefined });
export const WORKER = (v = 0): Outfit => ({ jacket: ["#3f6fb5", "#d9534f", "#5d9a3a", "#e09a2c"][v % 4], pants: "#3b3f52", boots: "#3a2a22",
  hat: v % 2 ? "cap" : "hair", cap: "#2f5f9a", hair: ["#5a3b2a", "#1f1a1a", "#c79a5a", "#8a5a3a"][v % 4], skin: [SKIN, "#f5c9a0", "#ecd0b6", "#c99067"][v % 4] });
export const PERSON = (v = 0): Outfit => ({ jacket: ["#3f6fb5", "#c25a7a", "#5d9a3a", "#e09a2c", "#7b5ac9", "#2f9aa0", "#d9534f"][v % 7],
  pants: ["#3b3f52", "#5a4a3a", "#2f3342"][v % 3], boots: "#3a2a22", hat: v % 5 === 2 ? "cap" : "hair", cap: "#e2453c",
  hair: ["#5a3b2a", "#1f1a1a", "#c79a5a", "#8a5a3a", "#d9b25a", "#3a2a22"][v % 6], skin: [SKIN, "#f5c9a0", "#ecd0b6", "#c99067", "#8d5a3b"][v % 5],
  build: v % 6 === 4 ? "kid" : v % 7 === 3 ? "stout" : "adult" });

// Character sheet (see out/history/violet-jessop/characters.md). One look per person, reused everywhere.
import { Look } from "../_kit/Stickman";

const NAVY = "#1f2a4a";
export const VIOLET_HAIR = "#4a2c1d";

export const C: Record<string, Look> = {
  // Violet: dark-brown bun + rosy cheeks in every outfit
  violetKid: { height: 0.62, hair: "pigtails", hairColor: VIOLET_HAIR, cheeks: true, outfit: { top: "#b8d0e8", sleeves: "#b8d0e8", skirt: "#b8d0e8", apron: "#ffffff" } },
  violetSick: { height: 0.62, hair: "pigtails", hairColor: VIOLET_HAIR, outfit: { top: "#f1ede0", sleeves: "#f1ede0", skirt: "#f1ede0" } },
  violetSchool: { height: 0.85, hair: "bun", hairColor: VIOLET_HAIR, cheeks: true, outfit: { top: NAVY, sleeves: NAVY, skirt: NAVY, collar: "#ffffff" } },
  violetPlain: { hair: "bun", hairColor: VIOLET_HAIR, cheeks: true, outfit: { top: "#6b6a64", sleeves: "#6b6a64", skirt: "#5d5c57", collar: "#d9d6cc", buttons: "#2a2a2a" } },
  violet: { hair: "bun", hairColor: VIOLET_HAIR, cheeks: true, hat: "stewardess", outfit: { top: "#24252c", sleeves: "#24252c", skirt: "#24252c", apron: "#ffffff", collar: "#ffffff" } },
  violetNight: { hair: "bun", hairColor: VIOLET_HAIR, cheeks: true, outfit: { top: "#24252c", sleeves: "#24252c", skirt: "#24252c", shawl: "#7d5a3c" } },
  violetNurse: { hair: "bun", hairColor: VIOLET_HAIR, cheeks: true, hat: "nurse", outfit: { top: "#8fb3d6", sleeves: "#8fb3d6", skirt: "#8fb3d6", apron: "#ffffff", cross: true } },
  violet1920: { hair: "bun", hairColor: VIOLET_HAIR, cheeks: true, hat: "stewardess", outfit: { top: "#24252c", sleeves: "#24252c", skirt: "#24252c", apron: "#ffffff", collar: "#ffffff" } },
  violetBride: { hair: "bun", hairColor: VIOLET_HAIR, cheeks: true, hat: "cloche", hatColor: "#e9e2d0", outfit: { top: "#e9e2d0", sleeves: "#e9e2d0", skirt: "#e9e2d0" } },
  violetOld: { hair: "bun", hairColor: "#b9b6b0", glasses: true, cheeks: true, outfit: { top: "#7a8f6a", sleeves: "#7a8f6a", skirt: "#5a4c44", buttons: "#e8dcc0" } },

  father: { height: 1.12, hair: "short", hairColor: "#5a3b22", beard: "full", beardColor: "#5a3b22", hat: "gaucho", outfit: { top: "#9c4a33", sleeves: "#efe6d2", trousers: "#5b5246", belt: "#3a2a1e", shawl: "#9c4a33" } },
  mother: { hair: "bun", hairColor: "#9a4a25", outfit: { top: "#4f7a5a", sleeves: "#4f7a5a", skirt: "#4f7a5a", apron: "#efe6d2" } },
  motherStew: { hair: "bun", hairColor: "#9a4a25", hat: "stewardess", outfit: { top: "#24252c", sleeves: "#24252c", skirt: "#24252c", apron: "#ffffff", collar: "#ffffff" } },
  motherSick: { hair: "long", hairColor: "#9a4a25", outfit: { top: "#efe6d2", sleeves: "#efe6d2" } },
  kidA: { height: 0.5, hair: "curly", hairColor: "#6b4226", outfit: { top: "#d9a441", trousers: "#5b5246" } },
  kidB: { height: 0.45, hair: "bob", hairColor: "#3a2a1e", outfit: { top: "#c96a6a", sleeves: "#c96a6a", skirt: "#c96a6a" } },
  kidC: { height: 0.55, hair: "side", hairColor: "#8a5a32", outfit: { top: "#6a8fc9", trousers: "#3d3a34" } },
  kidD: { height: 0.4, hair: "short", hairColor: "#2a1d14", outfit: { top: "#8bbf7a", trousers: "#5b5246" } },

  doctor1: { height: 1.05, hair: "bald", hairColor: "#888", beard: "mustache", beardColor: "#888", glasses: true, outfit: { top: "#232326", long: true, sleeves: "#232326", trousers: "#3a3a40", collar: "#ffffff", buttons: "#888" } },
  doctor2: { height: 0.95, hair: "side", hairColor: "#c9c2b0", beard: "sideburns", beardColor: "#c9c2b0", hat: "tophat", outfit: { top: "#3b2f2a", long: true, sleeves: "#3b2f2a", trousers: "#2e2e33", collar: "#ffffff", tie: "#6a1d1d" } },
  nun1: { hat: "wimple", outfit: { top: "#1e1e24", sleeves: "#1e1e24", skirt: "#1e1e24", collar: "#ffffff" } },
  nun2: { height: 0.9, hat: "wimple", glasses: true, outfit: { top: "#1e1e24", sleeves: "#1e1e24", skirt: "#1e1e24", collar: "#ffffff" } },
  girl1: { height: 0.85, hair: "long", hairColor: "#d8b45a", outfit: { top: NAVY, sleeves: NAVY, skirt: NAVY, collar: "#ffffff" } },
  manager: { height: 1.05, hair: "slick", hairColor: "#222", beard: "walrus", beardColor: "#333", glasses: true, outfit: { top: "#2e2e33", sleeves: "#2e2e33", trousers: "#2e2e33", collar: "#ffffff", tie: "#7a1f2b", buttons: "#bbb" } },
  clerk: { height: 0.9, hair: "side", hairColor: "#a0522d", outfit: { top: "#55606e", sleeves: "#efe6d2", trousers: "#55606e", tie: "#222" } },

  smith: { height: 1.08, hair: "short", hairColor: "#f2f2f2", beard: "full", beardColor: "#f2f2f2", hat: "captain", outfit: { top: NAVY, long: true, sleeves: NAVY, trousers: NAVY, buttons: "#e0b53a", braid: true } },
  hawkeCdr: { height: 1.0, hair: "short", hairColor: "#222", beard: "full", beardColor: "#222", hat: "naval", hatColor: NAVY, outfit: { top: "#14182a", long: true, sleeves: "#14182a", trousers: "#14182a", buttons: "#e0b53a", braid: true } },
  pilot: { height: 0.95, hair: "short", hairColor: "#777", beard: "mustache", beardColor: "#777", hat: "bowler", outfit: { top: "#3b3b40", long: true, sleeves: "#3b3b40", trousers: "#3b3b40" } },
  moody: { height: 1.04, hair: "short", hairColor: "#c89b5a", hat: "officer", outfit: { top: NAVY, sleeves: NAVY, trousers: NAVY, buttons: "#e0b53a", braid: true } },
  sailorA: { height: 0.95, hair: "short", hairColor: "#3a2a1e", hat: "sailor", outfit: { top: NAVY, sleeves: NAVY, trousers: NAVY, collar: "#ffffff" } },
  sailorB: { height: 1.0, hair: "curly", hairColor: "#8a5a32", beard: "stubble", outfit: { top: "#efe6d2", sleeves: "#efe6d2", trousers: NAVY, stripe: NAVY } },
  // passengers
  gent: { height: 1.08, hair: "slick", hairColor: "#3a2a1e", beard: "mustache", hat: "tophat", outfit: { top: "#1c1c22", long: true, sleeves: "#1c1c22", trousers: "#1c1c22", collar: "#ffffff", tie: "#ffffff" } },
  lady: { hair: "bun", hairColor: "#c69c5d", hat: "bigHat", outfit: { top: "#7a4b6b", sleeves: "#7a4b6b", skirt: "#7a4b6b", collar: "#f3e8d0" } },
  emigrantDad: { height: 1.02, hair: "short", hairColor: "#222", beard: "full", beardColor: "#222", hat: "flatcap", outfit: { top: "#6b5a48", long: true, sleeves: "#6b5a48", trousers: "#4a4a40" } },
  emigrantMum: { height: 0.92, hat: "headscarf", hatColor: "#2f6b5a", outfit: { top: "#8a3d3d", sleeves: "#8a3d3d", skirt: "#3e3a52", shawl: "#b78b4a" } },
  emigrantKid: { height: 0.5, hair: "short", hairColor: "#222", hat: "flatcap", outfit: { top: "#6a7f8f", trousers: "#4a4a40" } },
  babyMum: { height: 0.94, hair: "long", hairColor: "#2a1d14", outfit: { top: "#5c6b8a", sleeves: "#5c6b8a", skirt: "#3a3f52", shawl: "#9b7a5a" } },
  friend1: { hair: "bob", hairColor: "#c69c5d", cheeks: true, hat: "stewardess", outfit: { top: "#24252c", sleeves: "#24252c", skirt: "#24252c", apron: "#ffffff" } },
  friend2: { height: 0.9, hair: "curly", hairColor: "#2a1d14", glasses: true, hat: "stewardess", outfit: { top: "#24252c", sleeves: "#24252c", skirt: "#24252c", apron: "#ffffff" } },
  // WW1
  matron: { height: 1.0, hat: "nurse", glasses: true, outfit: { top: "#4a5d7a", sleeves: "#4a5d7a", skirt: "#4a5d7a", apron: "#ffffff", cross: true, belt: "#2a2a2a" } },
  nurse2: { height: 0.9, hair: "bob", hairColor: "#d8b45a", hat: "nurse", outfit: { top: "#8fb3d6", sleeves: "#8fb3d6", skirt: "#8fb3d6", apron: "#ffffff", cross: true } },
  tommy1: { hair: "short", hairColor: "#6b4226", beard: "mustache", outfit: { top: "#efe6d2", sleeves: "#efe6d2" } },
  tommy2: { hair: "side", hairColor: "#222", outfit: { top: "#efe6d2", sleeves: "#efe6d2" } },
  priest: { height: 1.02, hair: "bald", hairColor: "#888", beard: "stubble", outfit: { top: "#1c1c22", long: true, sleeves: "#1c1c22", trousers: "#1c1c22", collar: "#ffffff" } },
  doctorRN: { height: 1.05, hair: "side", hairColor: "#7a5a3a", beard: "mustache", hat: "officer", hatColor: "#c7b07a", outfit: { top: "#8a7a52", long: true, sleeves: "#8a7a52", trousers: "#8a7a52", buttons: "#3a2a1e", belt: "#5a3b22" } },
  arthurPriest: { height: 0.86, hair: "short", hairColor: "#2a1d14", beard: "walrus", beardColor: "#2a1d14", hat: "flatcap", hatColor: "#3a3a3a", outfit: { top: "#d9d2c0", trousers: "#3a3a3a", soot: true, belt: "#3a2a1e" } },
  archieJewell: { height: 1.1, hair: "curly", hairColor: "#c89b5a", outfit: { top: NAVY, sleeves: NAVY, trousers: "#2a2a33", stripe: "#e0b53a" } },
  // later life
  husband: { height: 1.06, hair: "slick", hairColor: "#2a1d14", beard: "mustache", beardColor: "#2a1d14", outfit: { top: "#f4f2ea", sleeves: "#f4f2ea", trousers: "#1c1c22", buttons: "#e0b53a", tie: "#1c1c22" } },
  cruiseGuest: { height: 1.0, hair: "slick", hairColor: "#c69c5d", hat: "fedora", outfit: { top: "#e8dcc0", sleeves: "#e8dcc0", trousers: "#e8dcc0", tie: "#3e5c76" } },
  cruiseLady: { height: 0.95, hair: "bob", hairColor: "#222", hat: "cloche", hatColor: "#c0392b", outfit: { top: "#e7b7c8", sleeves: "#e7b7c8", skirt: "#e7b7c8" } },
  biographer: { height: 1.08, hair: "side", hairColor: "#cfcfcf", glasses: true, outfit: { top: "#8a6a4a", sleeves: "#8a6a4a", trousers: "#4a4a50", collar: "#ffffff", tie: "#2f4a6a", buttons: "#3a2a1e" } },
  villageKid1: { height: 0.55, hair: "bob", hairColor: "#c69c5d", outfit: { top: "#c96a6a", sleeves: "#c96a6a", skirt: "#3e3a52" } },
  villageKid2: { height: 0.58, hair: "short", hairColor: "#6b4226", outfit: { top: "#4f7a5a", trousers: "#3a3a40" } },
};

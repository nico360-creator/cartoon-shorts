// Character sheet for "How She Survived Falling Out of the Sky" (Juliane Koepcke, 1971). See characters.md.
import { Look } from "../_kit/Stickman";

const JH = "#7a5634"; // Juliane's hair (light brown)
export const C: Record<string, Look> = {
  // Juliane, 17: long light-brown hair, round glasses (lost in the fall), orange-yellow 70s mini-dress
  juliane: { height: 0.95, hair: "long", hairColor: JH, glasses: true, cheeks: true, outfit: { top: "#e8a33a", long: true, sleeves: null, collar: "#fff3d6", shoes: "#f4efe0" } },
  // in the jungle: no glasses, dress torn and muddy, one white sandal (drawn as light shoe)
  julianeJ: { height: 0.95, hair: "long", hairColor: JH, cheeks: false, outfit: { top: "#c98a34", long: true, sleeves: null, soot: true, shoes: "#f4efe0" } },
  // graduation night: long blue dress
  julianeGrad: { height: 0.95, hair: "long", hairColor: JH, glasses: true, cheeks: true, outfit: { top: "#3f6fb0", sleeves: "#3f6fb0", skirt: "#3f6fb0", collar: "#ffffff" } },
  // at 14, moving to the jungle: shorter, shirt + shorts
  julianeKid: { height: 0.78, hair: "pigtails", hairColor: JH, glasses: true, cheeks: true, outfit: { top: "#d9534f", sleeves: "#d9534f", trousers: "#5a7a9a", shoes: "#3a2a1e" } },
  // later life: biologist, short grey-blonde bob, glasses, khaki field shirt
  julianeOld: { height: 0.95, hair: "bob", hairColor: "#c9b48a", glasses: true, outfit: { top: "#a8925a", sleeves: "#a8925a", trousers: "#5a5a48", buttons: "#5a4a2a", collar: "#c9b47a", shoes: "#3a2a1e" } },
  // Maria Koepcke: ornithologist, dark hair in a bun, green blouse, brown skirt
  maria: { height: 0.98, hair: "bun", hairColor: "#2e2620", outfit: { top: "#4f7a5a", sleeves: "#4f7a5a", skirt: "#6b5038", collar: "#efe6cf", buttons: "#efe6cf" } },
  mariaFlight: { height: 0.98, hair: "bun", hairColor: "#2e2620", outfit: { top: "#2f3f6a", sleeves: "#2f3f6a", skirt: "#2f3f6a", collar: "#ffffff" } },
  // Hans-Wilhelm Koepcke: tall zoologist, glasses, short beard, khaki shirt + shorts, safari hat
  hans: { height: 1.12, hair: "side", hairColor: "#8a6a48", beard: "full", beardColor: "#8a7a62", glasses: true, hat: "gaucho", hatColor: "#b8a070", outfit: { top: "#c2a46a", sleeves: "#c2a46a", trousers: "#6b5a3a", buttons: "#5a4a2a", belt: "#4a3420", shoes: "#3a2a1e" } },
  hansHome: { height: 1.12, hair: "side", hairColor: "#8a6a48", beard: "full", beardColor: "#8a7a62", glasses: true, outfit: { top: "#c2a46a", sleeves: "#c2a46a", trousers: "#6b5a3a", buttons: "#5a4a2a", belt: "#4a3420", shoes: "#3a2a1e" } },
  // airline people
  clerk: { height: 0.95, hair: "bob", hairColor: "#1e1a18", hat: "cloche", hatColor: "#1f3f7a", outfit: { top: "#1f3f7a", sleeves: "#1f3f7a", skirt: "#1f3f7a", collar: "#ffffff", buttons: "#e0b53a" } },
  stewardess: { height: 0.95, hair: "bun", hairColor: "#3a2618", hat: "cloche", hatColor: "#c8102e", outfit: { top: "#c8102e", sleeves: "#c8102e", skirt: "#1f3f7a", collar: "#ffffff" } },
  captain: { height: 1.05, hair: "short", hairColor: "#2a2420", beard: "mustache", hat: "captain", outfit: { top: "#1f2a4a", sleeves: "#1f2a4a", trousers: "#1f2a4a", buttons: "#e0b53a", braid: true, tie: "#111" } },
  // passengers (each different)
  paxBiz: { height: 1.05, hair: "slick", hairColor: "#1e1a18", beard: "mustache", hat: "fedora", hatColor: "#5a4a3a", outfit: { top: "#4a4a52", sleeves: "#4a4a52", trousers: "#3a3a40", tie: "#9a2a2a", collar: "#fff" } },
  paxMum: { height: 0.92, hat: "headscarf", hatColor: "#2f6b5a", outfit: { top: "#8a3d3d", sleeves: "#8a3d3d", skirt: "#3e3a52" } },
  paxKid: { height: 0.62, hair: "curly", hairColor: "#2a1a10", cheeks: true, outfit: { top: "#f2c94c", sleeves: "#f2c94c", trousers: "#3a5a8a" } },
  paxOld: { height: 0.95, hair: "bald", hairColor: "#bbb", beard: "walrus", beardColor: "#ddd", glasses: true, outfit: { top: "#6b5a7a", sleeves: "#6b5a7a", trousers: "#3a3a40" } },
  paxLady: { height: 0.96, hair: "curly", hairColor: "#c9a24a", outfit: { top: "#d97aa0", sleeves: "#d97aa0", skirt: "#7a3a5a", collar: "#fff" } },
  paxMan: { height: 1.0, hair: "short", hairColor: "#3a2a1e", beard: "sideburns", outfit: { top: "#e8e0cc", sleeves: "#e8e0cc", trousers: "#6b5a3a", stripe: "#9a6a3a" } },
  // forest workers who found her (straw hats, rubber boots, machete)
  worker1: { height: 1.0, hair: "short", hairColor: "#1a1410", beard: "mustache", hat: "gaucho", hatColor: "#d9c08a", outfit: { top: "#e8e0cc", sleeves: "#e8e0cc", trousers: "#4a5a3a", shoes: "#1a1a1a" } },
  worker2: { height: 0.92, hair: "short", hairColor: "#1a1410", hat: "flatcap", hatColor: "#3a5a8a", outfit: { top: "#c94f3a", sleeves: "#c94f3a", trousers: "#3a3a40", shoes: "#1a1a1a" } },
  worker3: { height: 1.06, hair: "curly", hairColor: "#1a1410", beard: "stubble", outfit: { top: "#6a8a4a", sleeves: null, trousers: "#5a4a3a", shoes: "#1a1a1a" } },
  // hospital
  nurse: { height: 0.94, hair: "bun", hairColor: "#2a1a10", hat: "nurse", outfit: { top: "#ffffff", sleeves: "#ffffff", skirt: "#ffffff", cross: true } },
  doctor: { height: 1.04, hair: "bald", hairColor: "#3a2a1e", beard: "goatee", glasses: true, outfit: { top: "#f4f4f4", long: true, sleeves: "#f4f4f4", trousers: "#3a3a40", buttons: "#bbb" } },
  // investigator + Herzog
  investigator: { height: 1.04, hair: "slick", hairColor: "#3a2a1e", glasses: true, outfit: { top: "#5a5a62", long: true, sleeves: "#5a5a62", trousers: "#3a3a40", tie: "#1f3f7a", collar: "#fff" } },
  herzog: { height: 1.06, hair: "side", hairColor: "#4a3a2a", beard: "stubble", outfit: { top: "#6b4a2e", long: true, sleeves: "#6b4a2e", trousers: "#2a2a30", collar: "#c9b48a", buttons: "#2a2a2a", shoes: "#1a1a1a" } },
  // schoolmates / teacher at the graduation
  mate1: { height: 0.95, hair: "short", hairColor: "#c9a24a", outfit: { top: "#2a2a30", sleeves: "#2a2a30", trousers: "#2a2a30", tie: "#9a2a2a", collar: "#fff" } },
  mate2: { height: 0.9, hair: "bob", hairColor: "#2a1a10", outfit: { top: "#9a5ab0", sleeves: "#9a5ab0", skirt: "#9a5ab0" } },
  teacher: { height: 1.02, hair: "bald", hairColor: "#888", beard: "mustache", beardColor: "#888", glasses: true, outfit: { top: "#3a3a52", long: true, sleeves: "#3a3a52", trousers: "#2a2a30", tie: "#2f6b5a", collar: "#fff" } },
};

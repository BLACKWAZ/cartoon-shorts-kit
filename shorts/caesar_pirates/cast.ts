// Caesar and the pirates · THE CAST: data only. Invented designs; each one reads by one garment colour and one headpiece.
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";

const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6", skin: "#FFF3E3", skinShade: [0.82, 0.78, 0.94] as [number, number, number] };
export interface CastMember { id: string; style: Style3; face: Face }

/** the PRISONER: the only red tunic on board, cream hem and collar, gold belt, short brown hair */
export const PRISONER: CastMember = { id: "prisoner",
  style: { ...BASE, clothes: [{ t: "plain", color: "#D22B2B" }, { t: "band", s0: 0, s1: 0.13, color: "#FFF1D6" }, { t: "band", s0: 0.38, s1: 0.47, color: "#F2B92E" }, { t: "band", s0: 0.92, s1: 1.28, color: "#FFF1D6" }],
    hat: null, hair: { color: "#7A4526", theta: 0.98, amp: 0.07, spikes: 13, vol: 0.02 } },
  face: { eyes: "arc", mouth: "laugh", mouthOpen: 1, mouthScale: 1.15, brows: { ang: 0.16, height: 0.05 }, eyesY: 0.03 } };

/** the PIRATE CAPTAIN: teal tunic under an open brown vest, mustard headscarf, big moustache */
export const CAPTAIN: CastMember = { id: "captain",
  style: { ...BASE, width: 1.18, bandana: "#F0AE2C", dots: "#FFF3CF", earring: { side: 1, color: "#F2B92E" },
    clothes: [{ t: "plain", color: "#8A4B2A" }, { t: "open", s0: 0, s1: 1.28, a0: 0.75, a1: 0.5, inner: "#12949C" }, { t: "band", s0: 0.3, s1: 0.45, color: "#F0AE2C" }], mark: { t: "mustache" } },
  face: { eyes: "O", mouth: "o", brows: { ang: 0.1, height: 0.08 }, eyesY: -0.06 } };

export const CREW: CastMember[] = [
  { id: "crew-blue", style: { ...BASE, stripeA: "#2F62C9", stripeB: "#F7F0E8", bandana: "#D63A2C", dots: "#FFF6E2" }, face: { eyes: "O", mouth: "wavy", eyesY: 0.02, brows: { ang: 0.12, height: 0.05 } } },
  { id: "crew-green", style: { ...BASE, width: 1.1, clothes: [{ t: "plain", color: "#3F8F4A" }, { t: "band", s0: 0.32, s1: 0.44, color: "#7A4526" }], hat: null, hairs: 5 }, face: { eyes: "moon", lid: 0.5, mouth: "smirk", eyesY: 0.03, brows: { ang: -0.12, height: 0 } } },
  { id: "crew-ochre", style: { ...BASE, clothes: [{ t: "plain", color: "#E08A2A" }, { t: "band", s0: 0.3, s1: 0.42, color: "#2F62C9" }], bandana: "#2C8ADC", dots: "#F4F4FB" }, face: { eyes: "O", mouth: "o", eyesY: 0.02, brows: { ang: 0.14, height: 0.06 } } },
];

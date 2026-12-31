import { RibbonStyleId, SignatureFontId, WrapStyleId } from "@/types";

export const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB strict limit
export const MAX_FILE_SIZE_LABEL = "15 MB";
export const STORAGE_BUCKET = "media";
export const USER_STORAGE_KEY = "nye_2027_user_v1";

export const PRESET_AVATARS = [
  "🥂",
  "🎇",
  "🪩",
  "🦊",
  "🐼",
  "🐸",
  "🦉",
  "🐙",
  "🎩",
  "🕯️",
  "🎷",
  "🎭",
  "🌟",
  "🍀",
  "🥨",
  "🧸",
];

export const WRAP_STYLES: {
  id: WrapStyleId;
  name: string;
  className: string;
  swatchColor: string;
}[] = [
  {
    id: "kraft",
    name: "Kraft Paper",
    className: "wrap-kraft",
    swatchColor: "#D9B98A",
  },
  {
    id: "crimson-stripes",
    name: "Crimson Stripes",
    className: "wrap-crimson-stripes",
    swatchColor: "#C83E37",
  },
  {
    id: "starry-night",
    name: "Starry Night",
    className: "wrap-starry-night",
    swatchColor: "#262320",
  },
  {
    id: "polka-cream",
    name: "Polka Cream",
    className: "wrap-polka-cream",
    swatchColor: "#F5EFE6",
  },
  {
    id: "pine-plaid",
    name: "Pine Plaid",
    className: "wrap-pine-plaid",
    swatchColor: "#2D5A27",
  },
  {
    id: "marigold-check",
    name: "Marigold Check",
    className: "wrap-marigold-check",
    swatchColor: "#EAB308",
  },
];

export const RIBBON_STYLES: {
  id: RibbonStyleId;
  name: string;
  bgClass: string;
  sealClass: string;
}[] = [
  {
    id: "crimson",
    name: "Wax Crimson",
    bgClass: "bg-[#C83E37]",
    sealClass: "bg-[#C83E37] text-[#F5EFE6]",
  },
  {
    id: "marigold",
    name: "Marigold Gold",
    bgClass: "bg-[#EAB308]",
    sealClass: "bg-[#EAB308] text-[#1C1917]",
  },
  {
    id: "pine",
    name: "Deep Pine",
    bgClass: "bg-[#2D5A27]",
    sealClass: "bg-[#2D5A27] text-[#F5EFE6]",
  },
  {
    id: "ink",
    name: "Chalk Ink",
    bgClass: "bg-[#1C1917]",
    sealClass: "bg-[#1C1917] text-[#F5EFE6]",
  },
  {
    id: "cream",
    name: "Twine Cream",
    bgClass: "bg-[#F5EFE6]",
    sealClass: "bg-[#C83E37] text-[#F5EFE6]",
  },
];

export const SIGNATURE_FONTS: {
  id: SignatureFontId;
  name: string;
  className: string;
}[] = [
  { id: "caveat", name: "Caveat", className: "font-caveat" },
  { id: "dancing", name: "Dancing Script", className: "font-dancing" },
  { id: "reenie", name: "Reenie Beanie", className: "font-reenie" },
];

export const GIFT_STICKERS = [
  "✨",
  "🥂",
  "🎉",
  "🕯️",
  "💌",
  "🎇",
  "🍀",
  "⭐",
  "🎀",
  "2027",
];

export function getDmRoomId(userIdA: string, userIdB: string): string {
  const sorted = [userIdA, userIdB].sort();
  return `dm_${sorted[0]}_${sorted[1]}`;
}

export function getWrapClass(wrapStyle: string): string {
  return (
    WRAP_STYLES.find((w) => w.id === wrapStyle)?.className ?? "wrap-kraft"
  );
}

export function getRibbonConfig(ribbonStyle: string) {
  return (
    RIBBON_STYLES.find((r) => r.id === ribbonStyle) ?? RIBBON_STYLES[0]
  );
}

export function getSignatureFontClass(fontId: string): string {
  return (
    SIGNATURE_FONTS.find((f) => f.id === fontId)?.className ?? "font-caveat"
  );
}

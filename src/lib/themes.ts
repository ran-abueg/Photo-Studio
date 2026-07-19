// Strip themes: drive the background, footer text color, and (for "film")
// a border around each photo slot. Pure data — safe to import anywhere.

export type StripTheme = {
  id: string;
  name: string;
  bg: string;
  text: string;
  /** optional stroke drawn around each photo slot */
  photoBorder?: string;
};

/** ink for light backgrounds, off-white for dark ones */
export function contrastText(hex: string): string {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 140 ? "#161616" : "#f5f5f0";
}

export function customTheme(bg: string): StripTheme {
  return { id: "custom", name: "Custom", bg, text: contrastText(bg) };
}

export const STRIP_THEMES: StripTheme[] = [
  { id: "white", name: "Classic White", bg: "#ffffff", text: "#161616" },
  { id: "noir", name: "Noir", bg: "#141414", text: "#f5f5f0" },
  { id: "cream", name: "Cream", bg: "#f3ecdd", text: "#4a4132" },
  { id: "blush", name: "Blush", bg: "#f6dfe0", text: "#7c3a41" },
  { id: "forest", name: "Forest", bg: "#1e3328", text: "#e8efe4" },
  {
    id: "film",
    name: "Film",
    bg: "#ffffff",
    text: "#161616",
    photoBorder: "#161616",
  },
];

const palette = {
  navy: "#0b1220",
  slate: "#1b2333",
  ink: "#0f172a",
  mist: "#e8eefc",
  cloud: "#f5f7ff",
  accent: "#2b5cff",
  accentDark: "#1f3fb3",
  peach: "#ffb36b",
  mint: "#38d9a9",
  rose: "#ff6b6b",
  gold: "#f5c542",
} as const;

const light = {
  text: "#0b1220",
  background: "#f5f7ff",
  tint: "#2b5cff",
  tabIconDefault: "#7b87a2",
  tabIconSelected: "#2b5cff",
  card: "#ffffff",
  border: "#dbe3f5",
  shadow: "#0b1220",
  mist: "#e8eefc",
  cloud: "#f5f7ff",
  slate: "#7b87a2",
  inputBg: "#ffffff",
  palette,
} as const;

const dark = {
  text: "#e8eefc",
  background: "#0b1220",
  tint: "#4d7aff",
  tabIconDefault: "#5a6580",
  tabIconSelected: "#4d7aff",
  card: "#151d2e",
  border: "#1e2a40",
  shadow: "#000000",
  mist: "#1b2333",
  cloud: "#111928",
  slate: "#8896b0",
  inputBg: "#1b2333",
  palette,
} as const;

export type ThemeColors = {
  text: string;
  background: string;
  tint: string;
  tabIconDefault: string;
  tabIconSelected: string;
  card: string;
  border: string;
  shadow: string;
  mist: string;
  cloud: string;
  slate: string;
  inputBg: string;
  palette: typeof palette;
};

export default { light, dark };

/**
 * Converts a hex color string to an HSL object.
 * @param hex The hex color string (e.g., "#RRGGBB").
 * @returns An object with h, s, l properties, or null if invalid.
 */
function hexToHsl(hex: string): { h: number; s: number; l: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) {
    return null;
  }

  let r = parseInt(result[1], 16) / 255;
  let g = parseInt(result[2], 16) / 255;
  let b = parseInt(result[3], 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }

  return { h: h * 360, s: s * 100, l: l * 100 };
}

/**
 * Generates a full theme palette from a base HSL color.
 * @param hsl The base HSL color object.
 * @returns A record of CSS variable names to their HSL string values.
 */
function generateThemeFromHsl({ h, s, l }: { h: number; s: number; l: number }): Record<string, string> {
  const safeL = Math.max(l, 40); // Ensure primary color is not too dark to see
  const safeS = Math.min(s, 90); // Avoid overly saturated colors

  return {
    '--bg-dark': `hsl(${h}, ${Math.min(s, 20)}%, 17%)`,
    '--bg-medium': `hsl(${h}, ${Math.min(s, 25)}%, 28%)`,
    '--bg-light': `hsl(${h}, ${Math.min(s, 30)}%, 40%)`,
    '--primary': `hsl(${h}, ${safeS}%, ${safeL}%)`,
    '--primary-dark': `hsl(${h}, ${safeS}%, ${safeL * 0.8}%)`,
    '--text-light': `hsl(${h}, ${Math.min(s, 15)}%, 93%)`,
    '--text-dark': `hsl(${h}, ${Math.min(s, 10)}%, 72%)`,
  };
}

/**
 * Applies a new theme to the document by setting CSS custom properties.
 * @param baseHexColor The new base color for the theme in hex format.
 */
export function applyTheme(baseHexColor: string) {
  const hsl = hexToHsl(baseHexColor);
  if (hsl) {
    const theme = generateThemeFromHsl(hsl);
    for (const [key, value] of Object.entries(theme)) {
      document.documentElement.style.setProperty(key, value);
    }
  }
}

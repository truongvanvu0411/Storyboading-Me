function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) {
    return null;
  }

  return {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16),
  };
}

function hexToHsl(hex: string): { h: number; s: number; l: number } | null {
  const rgb = hexToRgb(hex);
  if (!rgb) {
    return null;
  }

  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }

    h /= 6;
  }

  return { h: h * 360, s: s * 100, l: l * 100 };
}

function alphaColor({ r, g, b }: { r: number; g: number; b: number }, alpha: number) {
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function applyTheme(baseHexColor: string) {
  const rgb = hexToRgb(baseHexColor);
  const hsl = hexToHsl(baseHexColor);

  if (!rgb || !hsl) {
    return;
  }

  const accentStrong = `hsl(${hsl.h}, ${Math.min(hsl.s + 8, 100)}%, ${Math.max(hsl.l - 12, 22)}%)`;
  const theme: Record<string, string> = {
    '--canvas': '#f4f7f9',
    '--surface': '#ffffff',
    '--surface-alt': '#eef3f6',
    '--border': '#d1d9e0',
    '--grid-dot': '#d7dee6',
    '--text': '#0f172a',
    '--muted': '#64748b',
    '--accent': baseHexColor,
    '--accent-strong': accentStrong,
    '--accent-soft': alphaColor(rgb, 0.08),
  };

  for (const [key, value] of Object.entries(theme)) {
    document.documentElement.style.setProperty(key, value);
  }
}

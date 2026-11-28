export interface ShowroomAtmosphere {
  backdropHex: string;
  stageHex: string;
  spotlightRgba: string;
  borderHex: string;
  isDarkStage: boolean;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return [24, 25, 29];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function mixHex(
  baseRgb: [number, number, number],
  tintRgb: [number, number, number],
  tintWeight: number
): string {
  const r = Math.round(baseRgb[0] * (1 - tintWeight) + tintRgb[0] * tintWeight);
  const g = Math.round(baseRgb[1] * (1 - tintWeight) + tintRgb[1] * tintWeight);
  const b = Math.round(baseRgb[2] * (1 - tintWeight) + tintRgb[2] * tintWeight);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase()}`;
}

/**
 * Generates an editorial, WCAG-legible showroom background palette
 * that subtly shifts to complement the currently selected garment colour.
 */
export function getShowroomAtmosphere(swatchHex?: string): ShowroomAtmosphere {
  const rgb = hexToRgb(swatchHex || '#18191D');
  const luma = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;

  // Keep outer showroom backdrop light architectural stone (0.06 - 0.10 tint)
  // so dark ink (#0D0D0D) always maintains >10:1 contrast across all text controls.
  const warmStone: [number, number, number] = [245, 243, 238];
  const deepSlate: [number, number, number] = [226, 223, 217];

  const isVeryLightGarment = luma > 0.78;
  const backdropHex = isVeryLightGarment
    ? '#EAE6DE'
    : mixHex(warmStone, rgb, 0.08);

  // Inner stage surface harmonizes with the studio photograph wall
  const stageHex = isVeryLightGarment
    ? mixHex(deepSlate, [130, 130, 134], 0.18)
    : mixHex([235, 232, 226], rgb, 0.09);

  const spotlightRgba = isVeryLightGarment
    ? 'rgba(30, 30, 34, 0.09)'
    : `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.14)`;

  const borderHex = isVeryLightGarment
    ? 'rgba(13, 13, 13, 0.14)'
    : 'rgba(13, 13, 13, 0.10)';

  return {
    backdropHex,
    stageHex,
    spotlightRgba,
    borderHex,
    isDarkStage: false,
  };
}

export interface RichHeroAtmosphere {
  heroGradientCss: string;
  stageGradientCss: string;
  isDarkBackdrop: boolean;
  primaryTextClass: string;
  mutedTextClass: string;
  borderClass: string;
  surfaceClass: string;
  shadowColorRgba: string;
}

/**
 * Rich, colour-matched full-bleed studio backdrop palette modeled after high-fashion
 * interactive showroom stages (vibrant crimson, deep espresso, obsidian charcoal, alabaster chalk, warm sand).
 */
export function getRichHeroAtmosphere(swatchHex?: string): RichHeroAtmosphere {
  const rgb = hexToRgb(swatchHex || '#C61C29');
  const luma = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;

  // Light shades (Chalk White, Desert Sand, Soft Lilac, Sky Blue) keep dark obsidian typography
  if (luma > 0.62) {
    const centerHex = mixHex([250, 248, 244], rgb, 0.42);
    const midHex = mixHex([232, 228, 218], rgb, 0.52);
    const edgeHex = mixHex([182, 176, 162], rgb, 0.48);

    return {
      heroGradientCss: `radial-gradient(circle at 50% 42%, ${centerHex} 0%, ${midHex} 52%, ${edgeHex} 100%)`,
      stageGradientCss: `radial-gradient(circle at 50% 44%, ${centerHex} 0%, ${midHex} 65%, ${edgeHex} 100%)`,
      isDarkBackdrop: false,
      primaryTextClass: 'text-[#121317]',
      mutedTextClass: 'text-[#121317]/70',
      borderClass: 'border-[#121317]/15',
      surfaceClass: 'bg-[#FFFFFF]/70',
      shadowColorRgba: 'rgba(15, 15, 18, 0.34)',
    };
  }

  // Deep & vivid shades (Crimson Red, Espresso Brown, Jet Black, Royal Purple, Cobalt Navy, Olive)
  const centerRgb: [number, number, number] = [
    Math.min(255, Math.round(rgb[0] * 1.08 + 18)),
    Math.min(255, Math.round(rgb[1] * 1.08 + 14)),
    Math.min(255, Math.round(rgb[2] * 1.08 + 16)),
  ];
  const centerHex = mixHex(centerRgb, [255, 255, 255], 0.04);
  const midHex = mixHex(rgb, [14, 14, 18], 0.28);
  const edgeHex = mixHex(rgb, [10, 10, 14], 0.62);

  return {
    heroGradientCss: `radial-gradient(circle at 50% 42%, ${centerHex} 0%, ${midHex} 56%, ${edgeHex} 100%)`,
    stageGradientCss: `radial-gradient(circle at 50% 44%, ${centerHex} 0%, ${midHex} 62%, ${edgeHex} 100%)`,
    isDarkBackdrop: true,
    primaryTextClass: 'text-[#FAF9F6]',
    mutedTextClass: 'text-[#FAF9F6]/75',
    borderClass: 'border-[#FAF9F6]/22',
    surfaceClass: 'bg-[#0E0E12]/35',
    shadowColorRgba: 'rgba(0, 0, 0, 0.56)',
  };
}

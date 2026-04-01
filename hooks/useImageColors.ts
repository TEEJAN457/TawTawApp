import { useState, useEffect } from 'react';

// ============================================
// DYNAMIC IMAGE COLOR EXTRACTION
// Falls back gracefully if native module unavailable (Expo Go)
// ============================================

interface ImageColorResult {
  dominant: string;
  average: string;
  vibrant: string;
  darkVibrant: string;
  muted: string;
  loading: boolean;
}

const DEFAULT_COLORS: ImageColorResult = {
  dominant: '#1A0C14',
  average: '#2A1520',
  vibrant: '#8C2F46',
  darkVibrant: '#6D2035',
  muted: '#5A4E50',
  loading: false,
};

let ImageColors: any = null;
try {
  ImageColors = require('react-native-image-colors').default;
} catch {
  // Expo Go — native module not available
}

const colorCache = new Map<string, ImageColorResult>();

export function useImageColors(imageUrl: string | undefined): ImageColorResult {
  const [colors, setColors] = useState<ImageColorResult>(
    imageUrl && colorCache.has(imageUrl) ? colorCache.get(imageUrl)! : DEFAULT_COLORS
  );

  useEffect(() => {
    if (!imageUrl || !ImageColors) return;
    if (colorCache.has(imageUrl)) {
      setColors(colorCache.get(imageUrl)!);
      return;
    }

    let cancelled = false;

    ImageColors.getColors(imageUrl, {
      fallback: '#1A0C14',
      cache: true,
      key: imageUrl,
    }).then((result: any) => {
      if (cancelled) return;

      let extracted: ImageColorResult;
      if (result.platform === 'android') {
        extracted = {
          dominant: result.dominant || DEFAULT_COLORS.dominant,
          average: result.average || DEFAULT_COLORS.average,
          vibrant: result.vibrant || DEFAULT_COLORS.vibrant,
          darkVibrant: result.darkVibrant || DEFAULT_COLORS.darkVibrant,
          muted: result.muted || DEFAULT_COLORS.muted,
          loading: false,
        };
      } else if (result.platform === 'ios') {
        extracted = {
          dominant: result.primary || DEFAULT_COLORS.dominant,
          average: result.background || DEFAULT_COLORS.average,
          vibrant: result.secondary || DEFAULT_COLORS.vibrant,
          darkVibrant: result.detail || DEFAULT_COLORS.darkVibrant,
          muted: result.background || DEFAULT_COLORS.muted,
          loading: false,
        };
      } else {
        extracted = { ...DEFAULT_COLORS };
      }

      colorCache.set(imageUrl, extracted);
      setColors(extracted);
    }).catch(() => {
      if (!cancelled) setColors({ ...DEFAULT_COLORS });
    });

    return () => { cancelled = true; };
  }, [imageUrl]);

  return colors;
}

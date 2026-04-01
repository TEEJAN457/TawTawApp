/**
 * TawTaw Story Decay System
 * Stories visually fade, shrink, and lose glow as they approach expiry.
 * Returns visual multipliers (0-1) that UI components apply.
 */

export interface DecayValues {
  /** 1 = fully alive, 0 = expired. Affects opacity. */
  life: number;
  /** Scale factor: 1.0 = full size, shrinks to 0.92 near death */
  scale: number;
  /** Opacity for glow/shine effects: 1 = vibrant, 0 = muted */
  glow: number;
  /** Border opacity: dims as story ages */
  borderAlpha: number;
  /** Whether the story is in "urgent" zone (< 20% life) */
  urgent: boolean;
  /** Whether the story is in "dying" zone (< 5% life) */
  dying: boolean;
}

/**
 * Calculate decay from an `expires_at` ISO timestamp.
 * @param expiresAt - ISO date string when story expires
 * @param createdAt - ISO date string when story was created (for total duration)
 */
export function getDecayFromTimestamp(expiresAt: string, createdAt?: string): DecayValues {
  const now = Date.now();
  const expiry = new Date(expiresAt).getTime();
  const created = createdAt ? new Date(createdAt).getTime() : expiry - 24 * 60 * 60 * 1000; // default 24h

  const totalDuration = expiry - created;
  const remaining = Math.max(0, expiry - now);
  const life = totalDuration > 0 ? remaining / totalDuration : 0;

  return computeDecay(life);
}

/**
 * Calculate decay from a mock `expiresIn` string like "2h left", "55 min left".
 * Estimates life based on a 24h max duration.
 */
export function getDecayFromString(expiresIn: string): DecayValues {
  const match = expiresIn.match(/(\d+)\s*(h|min|m)/i);
  if (!match) return computeDecay(1); // can't parse → full life

  const value = parseInt(match[1], 10);
  const unit = match[2].toLowerCase();
  const remainingMinutes = unit === 'h' ? value * 60 : value;

  // Assume max 24h story duration
  const maxMinutes = 24 * 60;
  const life = Math.min(1, remainingMinutes / maxMinutes);

  return computeDecay(life);
}

/** Core decay curve — maps life (0-1) to visual values */
function computeDecay(life: number): DecayValues {
  // Clamp
  const l = Math.max(0, Math.min(1, life));

  return {
    life: l,
    // Scale: stays at 1.0 until 30% life, then shrinks to 0.92
    scale: l > 0.3 ? 1.0 : 0.92 + l * 0.267,
    // Glow: linear dim — vibrant at 100%, muted at 0%
    glow: 0.2 + l * 0.8,
    // Border: subtle dim
    borderAlpha: 0.3 + l * 0.7,
    // Urgency zones
    urgent: l < 0.2 && l > 0.05,
    dying: l <= 0.05,
  };
}

/**
 * Get the urgency color for time labels.
 * Normal = default, urgent = warning orange, dying = red.
 */
export function getUrgencyColor(decay: DecayValues): string | null {
  if (decay.dying) return '#E04060';
  if (decay.urgent) return '#FF9800';
  return null; // use default color
}

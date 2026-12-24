// Signal shaping: turns raw SmartSpectra metric packets into game-ready values.
// Pure functions, unit-tested in tests/signals.test.mjs.

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Exponential smoothing so the tide glides instead of jittering. */
export class Smoother {
  constructor(alpha = 0.12, initial = 0) { this.alpha = alpha; this.value = initial; this.seen = false; }
  push(v) {
    if (!Number.isFinite(v)) return this.value;
    this.value = this.seen ? this.value + this.alpha * (v - this.value) : v;
    this.seen = true;
    return this.value;
  }
}

/**
 * Map a breathing trace sample + rate to a tide level in [-1, 1].
 * Inhale (rising chest trace) raises the tide; exhale lowers it.
 * Rate only scales how responsive the tide feels.
 */
export function tideFromBreathing(trace, ratePerMin) {
  const responsiveness = clamp((ratePerMin || 12) / 12, 0.6, 1.6);
  return clamp(trace * responsiveness, -1, 1);
}

/** Pulse -> storm intensity 0..1. Calm pulse = glassy sea, fast pulse = storm. */
export function stormFromPulse(pulseBpm) {
  if (!Number.isFinite(pulseBpm)) return 0.25;
  return clamp((pulseBpm - 58) / 55, 0, 1);
}

/** Breathing steadiness -> score multiplier. Slow, even breathing earns more. */
export function calmMultiplier(ratePerMin, rateVariance) {
  if (!Number.isFinite(ratePerMin)) return 1;
  const slowBonus = clamp((16 - ratePerMin) / 8, 0, 1); // 8/min or slower = full bonus
  const steadyBonus = clamp(1 - (rateVariance || 0) / 6, 0, 1);
  return 1 + slowBonus * 0.8 + steadyBonus * 0.4; // 1.0x .. 2.2x
}

/** Blink edge detector with refractory period so one blink = one bell ring. */
export class BlinkEdge {
  constructor(refractoryMs = 900) { this.refractoryMs = refractoryMs; this.last = -Infinity; this.was = false; }
  push(detected, nowMs) {
    const edge = detected && !this.was && nowMs - this.last >= this.refractoryMs;
    if (edge) this.last = nowMs;
    this.was = !!detected;
    return edge;
  }
}

/**
 * Normalize a decoded SmartSpectra metrics object (see Presage metrics guide)
 * into the flat packet the browser consumes. Missing fields stay null so the
 * UI can show "waiting for signal" instead of inventing numbers.
 */
export function packetFromMetrics(metrics, timestampUs) {
  const last = (arr) => (Array.isArray(arr) && arr.length ? arr[arr.length - 1] : null);
  const chest = last(metrics?.breathing?.upperTrace);
  const rate = last(metrics?.breathing?.rate);
  const pulse = last(metrics?.cardio?.pulseRate);
  const hrv = last(metrics?.cardio?.hrv);
  const blink = last(metrics?.face?.blinking);
  return {
    t: timestampUs ?? Date.now() * 1000,
    chestTrace: chest?.value ?? null,
    breathingRate: rate?.value ?? null,
    pulseRate: pulse?.value ?? null,
    hrvRmssd: hrv?.rmssd ?? null,
    blinking: blink?.detected ?? null,
    confidence: pulse?.confidence ?? rate?.confidence ?? null,
  };
}

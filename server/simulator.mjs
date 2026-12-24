// Deterministic demo signal source. Clearly labelled SIMULATED in the UI.
// Produces the same packet shape as the live SmartSpectra adapter so judges
// can play the full game with no camera and no API key.

export function simulatedPacket(elapsedMs) {
  const t = elapsedMs / 1000;
  // Breathing slowly deepens and calms over the first minute, like a player settling in.
  const rate = 14 - 5 * Math.min(1, t / 60) + Math.sin(t / 9) * 0.7;
  const phase = (t * rate) / 60 * Math.PI * 2;
  const chestTrace = Math.sin(phase) * 0.85;
  const pulseRate = 82 - 14 * Math.min(1, t / 75) + Math.sin(t / 7) * 3;
  // A blink roughly every 4 seconds.
  const blinking = (elapsedMs % 4000) < 180;
  return {
    t: Date.now() * 1000,
    chestTrace,
    breathingRate: rate,
    pulseRate,
    hrvRmssd: 42 + Math.sin(t / 11) * 8,
    blinking,
    confidence: 0.92,
    simulated: true,
  };
}

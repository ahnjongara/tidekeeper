import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Smoother, tideFromBreathing, stormFromPulse, calmMultiplier, BlinkEdge, packetFromMetrics } from '../server/signals.mjs';
import { simulatedPacket } from '../server/simulator.mjs';

test('tide follows chest trace and clamps', () => {
  assert.equal(tideFromBreathing(0, 12), 0);
  assert.ok(tideFromBreathing(0.5, 12) > 0.4);
  assert.equal(tideFromBreathing(5, 30), 1);
  assert.equal(tideFromBreathing(-5, 30), -1);
});

test('storm rises with pulse', () => {
  assert.equal(stormFromPulse(58), 0);
  assert.ok(stormFromPulse(90) > stormFromPulse(70));
  assert.equal(stormFromPulse(200), 1);
  assert.equal(stormFromPulse(null), 0.25);
});

test('calm multiplier rewards slow steady breathing', () => {
  assert.ok(calmMultiplier(8, 0) > calmMultiplier(20, 5));
  assert.ok(calmMultiplier(8, 0) <= 2.2);
  assert.equal(calmMultiplier(null), 1);
});

test('smoother glides toward input', () => {
  const s = new Smoother(0.5, 0);
  assert.equal(s.push(10), 10);
  assert.equal(s.push(0), 5);
  assert.equal(s.push(NaN), 5);
});

test('blink edge fires once per blink with refractory', () => {
  const b = new BlinkEdge(900);
  assert.equal(b.push(false, 0), false);
  assert.equal(b.push(true, 100), true);
  assert.equal(b.push(true, 200), false);
  assert.equal(b.push(false, 300), false);
  assert.equal(b.push(true, 500), false); // inside refractory
  assert.equal(b.push(false, 600), false);
  assert.equal(b.push(true, 1100), true);
});

test('packetFromMetrics reads decoded SmartSpectra shape', () => {
  const p = packetFromMetrics({
    breathing: { upperTrace: [{ value: 0.4 }], rate: [{ value: 11.5, confidence: 0.9 }] },
    cardio: { pulseRate: [{ value: 72, confidence: 0.95 }], hrv: [{ rmssd: 48 }] },
    face: { blinking: [{ detected: true }] },
  }, 123);
  assert.deepEqual(p, { t: 123, chestTrace: 0.4, breathingRate: 11.5, pulseRate: 72, hrvRmssd: 48, blinking: true, confidence: 0.95 });
  const empty = packetFromMetrics({}, 1);
  assert.equal(empty.pulseRate, null);
});

test('simulator produces labelled, sane packets', () => {
  const p = simulatedPacket(30_000);
  assert.equal(p.simulated, true);
  assert.ok(p.breathingRate > 5 && p.breathingRate < 20);
  assert.ok(p.pulseRate > 50 && p.pulseRate < 110);
  assert.ok(Math.abs(p.chestTrace) <= 1);
});

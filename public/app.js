// Tidekeeper game loop. Signal packets arrive over SSE from the Node server:
// live SmartSpectra metrics, or clearly-labelled simulated packets in demo mode.
const $ = (id) => document.getElementById(id);
const canvas = $('sea'), ctx = canvas.getContext('2d');
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

const state = {
  playing: false, paused: false, mode: 'demo',
  tide: 0, tideTarget: 0, storm: 0.25, multiplier: 1,
  boatX: 90, boatsHome: 0, bells: 0, bellFlash: 0,
  gateY: 300, gateDir: 1, keys: {}, lastBlink: 0, wasBlink: false,
  rateHistory: [],
};

const events = new EventSource('/events');
events.addEventListener('mode', (e) => {
  state.mode = JSON.parse(e.data).mode;
  $('modeBadge').textContent = state.mode === 'live'
    ? '● LIVE — SmartSpectra camera signals'
    : '◐ DEMO — simulated signals, no camera';
  if (state.mode === 'demo') $('demoNote').hidden = false;
});
events.addEventListener('packet', (e) => {
  const p = JSON.parse(e.data);
  if (!state.playing || state.paused) return;
  if (p.chestTrace != null) {
    const responsiveness = clamp((p.breathingRate || 12) / 12, 0.6, 1.6);
    state.tideTarget = clamp(p.chestTrace * responsiveness, -1, 1);
  }
  if (p.pulseRate != null) state.storm = clamp((p.pulseRate - 58) / 55, 0, 1);
  if (p.breathingRate != null) {
    state.rateHistory.push(p.breathingRate);
    if (state.rateHistory.length > 60) state.rateHistory.shift();
    const mean = state.rateHistory.reduce((a, b) => a + b, 0) / state.rateHistory.length;
    const variance = state.rateHistory.reduce((a, b) => a + (b - mean) ** 2, 0) / state.rateHistory.length;
    state.multiplier = 1 + clamp((16 - p.breathingRate) / 8, 0, 1) * 0.8 + clamp(1 - Math.sqrt(variance) / 6, 0, 1) * 0.4;
    $('breathVal').textContent = p.breathingRate.toFixed(1);
  }
  if (p.pulseRate != null) $('pulseVal').textContent = Math.round(p.pulseRate);
  $('multVal').textContent = state.multiplier.toFixed(1) + '×';
  const now = performance.now();
  if (p.blinking && !state.wasBlink && now - state.lastBlink > 900) ringBell();
  state.wasBlink = !!p.blinking;
});

function ringBell() {
  state.lastBlink = performance.now();
  state.bells++; state.bellFlash = 1;
  $('bellVal').textContent = state.bells;
  const boatY = boatYNow();
  if (Math.abs(boatY - state.gateY) < 46) {
    state.boatsHome += Math.round(state.multiplier);
    $('scoreVal').textContent = state.boatsHome;
    $('hint').textContent = `🔔 Bell rung in the light — boat home! Calm multiplier ${state.multiplier.toFixed(1)}× applied. Next boat coming in…`;
    state.boatX = 90; state.gateY = 170 + Math.random() * 240;
  } else {
    $('hint').textContent = '🔔 Bell rung — but the boat is not in the harbour light yet. Breathe it into line.';
  }
}

function boatYNow() { return 320 - state.tide * 130; }

addEventListener('keydown', (e) => {
  state.keys[e.key] = true;
  if (e.key === ' ' && state.playing) { e.preventDefault(); ringBell(); }
});
addEventListener('keyup', (e) => { state.keys[e.key] = false; });

$('startBtn').addEventListener('click', () => {
  $('consent').hidden = true; $('game').hidden = false; state.playing = true;
});
$('pauseBtn').addEventListener('click', () => {
  state.paused = !state.paused;
  $('pauseBtn').textContent = state.paused ? 'Resume' : 'Pause';
});
$('contrastToggle').addEventListener('change', (e) => document.body.classList.toggle('contrast', e.target.checked));
if (matchMedia('(prefers-reduced-motion: reduce)').matches) $('motionToggle').checked = true;

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  if (!state.playing || state.paused) return;
  const dt = Math.min(50, now - last); last = now;
  const reduced = $('motionToggle').checked;

  if (state.keys['ArrowUp']) state.tideTarget = clamp(state.tideTarget + 0.02, -1, 1);
  if (state.keys['ArrowDown']) state.tideTarget = clamp(state.tideTarget - 0.02, -1, 1);
  state.tide += (state.tideTarget - state.tide) * (reduced ? 0.04 : 0.08);

  // The harbour light drifts; a stormier pulse makes it drift faster.
  state.gateY += state.gateDir * dt * 0.02 * (0.4 + state.storm * 1.6) * (reduced ? 0.4 : 1);
  if (state.gateY < 150 || state.gateY > 430) state.gateDir *= -1;
  state.boatX += dt * 0.018 * (reduced ? 0.5 : 1);
  if (state.boatX > 800) { state.boatX = 90; $('hint').textContent = 'The boat drifted past the light. Breathe slower, blink when it lines up.'; }
  state.bellFlash = Math.max(0, state.bellFlash - dt / 600);

  draw(now);
}

function draw(now) {
  const W = canvas.width, H = canvas.height, reduced = $('motionToggle').checked;
  ctx.clearRect(0, 0, W, H);
  // Sky + storm clouds (pulse-driven)
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, `rgb(${10 + state.storm * 30},${46 - state.storm * 18},${71 - state.storm * 20})`);
  grad.addColorStop(1, '#14607e');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  for (let i = 0; i < 40; i++) ctx.fillRect((i * 173) % W, (i * 97) % 150, 2, 2);
  if (state.storm > 0.45 && !reduced) { // rain streaks in a fast-pulse storm
    ctx.strokeStyle = 'rgba(200,230,255,.35)'; ctx.beginPath();
    for (let i = 0; i < 60; i++) {
      const x = (i * 67 + now * 0.25) % W, y = (i * 131 + now * 0.55) % H;
      ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 14);
    }
    ctx.stroke();
  }
  // Lighthouse + harbour light gate
  ctx.fillStyle = '#e8eef2'; ctx.fillRect(852, 210, 44, 250);
  ctx.fillStyle = '#d64545';
  ctx.fillRect(852, 260, 44, 34); ctx.fillRect(852, 340, 44, 34);
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(874, 196, 17, 0, 7); ctx.fill();
  const beam = ctx.createLinearGradient(874, state.gateY, 120, state.gateY);
  beam.addColorStop(0, `rgba(255,209,102,${0.5 + state.bellFlash * 0.5})`);
  beam.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = beam;
  ctx.beginPath(); ctx.moveTo(874, state.gateY - 14); ctx.lineTo(120, state.gateY - 46);
  ctx.lineTo(120, state.gateY + 46); ctx.lineTo(874, state.gateY + 14); ctx.closePath(); ctx.fill();
  // Waves (breathing tide)
  for (let layer = 0; layer < 3; layer++) {
    ctx.fillStyle = `rgba(${20 + layer * 18},${96 + layer * 22},${126 + layer * 20},.75)`;
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) {
      const y = 350 + layer * 52 - state.tide * (44 - layer * 10)
        + Math.sin(x / 90 + now / (reduced ? 2400 : 700) + layer) * (6 + state.storm * 16);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  }
  // Boat
  const by = boatYNow(), bx = state.boatX;
  ctx.save(); ctx.translate(bx, by); ctx.rotate(Math.sin(now / 900) * 0.04 * (reduced ? 0.3 : 1));
  ctx.fillStyle = '#8a5a33'; ctx.beginPath();
  ctx.moveTo(-42, 0); ctx.lineTo(42, 0); ctx.lineTo(28, 24); ctx.lineTo(-28, 24); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff7e6'; ctx.beginPath();
  ctx.moveTo(0, -64); ctx.lineTo(0, -4); ctx.lineTo(34, -4); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5b3a1e'; ctx.beginPath(); ctx.moveTo(0, -68); ctx.lineTo(0, 0); ctx.stroke();
  ctx.restore();
  if (state.bellFlash > 0) {
    ctx.font = '44px system-ui'; ctx.fillText('🔔', 806, 150 - (1 - state.bellFlash) * 26);
  }
  ctx.fillStyle = 'rgba(234,246,255,.92)'; ctx.font = '600 19px system-ui';
  ctx.fillText(state.mode === 'live' ? 'LIVE SmartSpectra signals' : 'DEMO simulated signals', 22, 34);
}
requestAnimationFrame(frame);

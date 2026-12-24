---
title: Tidekeeper: a lighthouse game you steer by breathing (pulse makes the storm, a blink rings the bell)
published: false
tags: devchallenge, presagechallenge
---

*This is a submission for the [Presage SmartSpectra SDK Challenge: Round Two](https://dev.to/challenges/presage-2026-12-09)*

## What I Built

**Tidekeeper** is a hands-free lighthouse game steered by your body. A boat
drifts toward a harbour light that keeps moving. You guide it home with your
breath: **inhale and the tide rises, exhale and it falls**. Your **pulse
drives the storm** — a faster pulse brings rain, bigger waves and a
faster-drifting light; settle your pulse and the sea calms down. When the boat
lines up with the light, **blink to ring the harbour bell** and bring it home.
Slow, steady breathing earns a calm multiplier up to 2.2×, so the winning
strategy is literally to relax.

No wearable, no login, no hands. That last part matters: Tidekeeper is fully
playable by people who cannot easily use a mouse, trackpad or touchscreen,
with an arrow-key/Space fallback for anyone without a camera handy.

## Demo

<!-- TODO before publishing: embed/link the demo video here.
     media/tidekeeper-demo.mp4 in the repo is a 44s captioned cut.
     It was rendered on a machine with no camera or API key, so it replays
     the app's simulator and is labelled DEMO on screen throughout.
     RUNBOOK.md in the repo has the shot list for a live-webcam recording. -->

Try it in 10 seconds, no camera or API key needed:

```bash
git clone <REPO_URL>
cd tidekeeper
npm run demo        # open http://127.0.0.1:4173
```

Demo signals are simulated and labelled DEMO at all times. For live play,
add a free SmartSpectra API key (see Code below) and run `npm start`.

## Code

<!-- TODO before publishing: replace with the public repository URL. -->
Repository: <REPO_URL>

Setup instructions are in the README. Short version: Node.js 20+;
`npm run demo` for simulated signals with zero installs, or `npm install`
plus `SMARTSPECTRA_API_KEY=... npm start` for live webcam play. `npm test`
runs 7 unit tests over the signal-shaping logic.

## How It Responds to Human Signals

The SmartSpectra SDK runs in a small Node process (`server/live.mjs`), never
in the browser, so the API key stays in an environment variable and
measurement happens on-device. It requests the breathing, cardio and face
bundles and streams decoded packets to the page over Server-Sent Events:

```js
const sdk = new SmartSpectraSDK({
  apiKey: process.env.SMARTSPECTRA_API_KEY,
  requestedMetrics: [...breathingMetrics, ...cardioMetrics, ...faceMetrics],
  enableTelemetry: false,
});
sdk.on('metrics', (buf, ts) => emit(packetFromMetrics(decodeMetrics(buf), ts)));
sdk.useCamera(CameraSelection.default);
await sdk.start();
```

Each live signal has a job:

- **Chest breathing trace** (`breathing.upperTrace`) raises and lowers the
  tide — and the boat with it — in real time.
- **Breathing rate** (`breathing.rate`) sets how responsive the tide feels
  and feeds the calm multiplier: slower, steadier breathing scores more.
- **Pulse rate** (`cardio.pulseRate`) drives storm intensity: rain, wave
  height and how fast the harbour light drifts.
- **Blinking** (`face.blinking`) rings the bell, edge-detected with a
  900 ms refractory period so one blink is exactly one ring.
- **HRV RMSSD** (`cardio.hrv`) is decoded into the packet for calm scoring.

Signal shaping (smoothing, tide/storm mapping, blink edges) is pure,
unit-tested code in `server/signals.mjs`. The same packet shape comes from
the simulator in demo mode, so judges can play the whole game with no camera
and no key, then flip one command to live signals.

## Prize Categories

**Best Game or Interactive Experience** and **Best Accessibility or
Wellbeing Use** — both.

Game: live human signals are the controller. Breath is the throttle, pulse
is the difficulty dial, a blink is the action button. The fun tension is
that excitement literally makes the game harder, so you win by calming down.

Accessibility/wellbeing: Tidekeeper is for players who cannot easily use
hands-on input, and for anyone who wants a two-minute reset. It has a consent
gate before any camera use, a pause button, reduce-motion and high-contrast
toggles, large HUD numbers, keyboard fallback, and no login or wearable.

## Consent and Data Handling

The camera starts only after the player reads the consent screen and presses
start. In live mode the SDK measures on-device in the Node process; this app
records, stores and uploads no video and no signals. The API key lives only
in an environment variable and never reaches the browser. SDK telemetry is
disabled (`enableTelemetry: false`); the SDK contacts Presage to authenticate
the API key and validate the subscription. Demo mode uses no camera at all.
Tidekeeper is a wellbeing game, not a medical device: no diagnosis, no
treatment claims, no covert monitoring.

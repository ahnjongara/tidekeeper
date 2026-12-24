# 🌊 Tidekeeper

A hands-free lighthouse game you steer by breathing. Guide the boat into the
harbour light: **inhale to raise the tide, exhale to lower it**. Your **pulse
drives the storm** — a calmer pulse means a calmer sea and a slower-drifting
light. **Blink to ring the harbour bell** when the boat lines up. Slow, steady
breathing earns a calm multiplier, so the game quietly rewards settling down.

Built for the [Presage SmartSpectra SDK Challenge: Round Two](https://dev.to/challenges/presage-2026-12-09)
with the Presage SmartSpectra SDK. No wearable, no login, no hands required —
which also makes it playable for people who cannot easily use a mouse,
trackpad or touchscreen.

![Tidekeeper screenshot](media/screenshot.png)

## How it uses SmartSpectra

The SDK runs in a small Node process (`server/live.mjs`), never in the
browser. It requests the breathing, cardio and face metric bundles and
streams decoded packets to the page over Server-Sent Events on localhost:

| Live signal | SDK field | In the game |
| --- | --- | --- |
| Chest breathing trace | `breathing.upperTrace` | Raises/lowers the tide and the boat |
| Breathing rate | `breathing.rate` | Tide responsiveness + calm multiplier |
| Pulse rate | `cardio.pulseRate` | Storm intensity, rain, light drift speed |
| HRV (RMSSD) | `cardio.hrv[].rmssd` | Shown in the signal packet for future calm scoring |
| Blinking | `face.blinking[].detected` | Rings the harbour bell (edge-detected, 900 ms refractory) |

Signal shaping (smoothing, tide/storm mapping, blink edge detection) lives in
`server/signals.mjs` and is covered by unit tests.

## Run it

Requirements: Node.js 20+ (24 LTS recommended).

### Demo mode — no camera, no API key

```bash
npm run demo
# open http://127.0.0.1:4173
```

Signals are simulated by `server/simulator.mjs` and labelled **DEMO** on
screen at all times, so anyone can play the full game immediately.

### Live mode — your webcam + SmartSpectra

1. Get a free API key at <https://physiology.presagetech.com>. Challenge
   participants can redeem code `PRESAGEDEV26` for two free Premium months
   (first 250 redemptions, by Jan 4 2027; it returns to Free automatically).
2. Install the SDK (an optional dependency, so demo mode stays zero-install):

   ```bash
   npm install
   ```

3. Start with your key in the environment — never in code:

   ```bash
   SMARTSPECTRA_API_KEY=your_key_here npm start
   # open http://127.0.0.1:4173, read the consent screen, press start
   ```

Face the camera with your chest visible, in decent light. Breathe naturally;
the tide follows your chest trace within a few seconds.

### Tests

```bash
npm test   # 7 unit tests: tide/storm mapping, calm multiplier, blink edge, packet decoding, simulator
```

## Accessibility

- Fully hands-free play (breath + blink), with arrow-key/Space fallback.
- Consent gate before any camera use; pause button; stop any time.
- Reduce-motion toggle (also honours `prefers-reduced-motion`), high-contrast
  toggle, large HUD numbers, keyboard focus outlines, ARIA live region.
- No login, no account, no wearable, nothing to install for demo mode.

## Consent and data handling

- The camera starts only after the player reads the consent screen and presses
  start. In live mode the SmartSpectra SDK measures on-device in the Node
  process; this app records, stores and uploads **no video and no signals**.
- The API key lives only in an environment variable on the player's machine
  and is never sent to the browser.
- SDK telemetry is disabled (`enableTelemetry: false`). The SDK contacts
  Presage to authenticate the API key and validate the subscription.
- Demo mode uses no camera at all; its signals are simulated locally and
  labelled as such.
- Tidekeeper is a wellbeing game, not a medical device. It makes no diagnosis,
  gives no treatment advice, and must not be used for medical decisions or
  covert monitoring.

## Demo video

`media/tidekeeper-demo.mp4` (44 s, captioned) was rendered on a machine with
no camera or API key, so it replays the simulator and is labelled DEMO
throughout. `RUNBOOK.md` has the shot list for re-recording the same
walkthrough with a live webcam, and `tools/render-demo.py` regenerates the
captioned cut.

## License

MIT.

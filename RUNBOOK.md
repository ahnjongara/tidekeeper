# Tidekeeper runbook

## Get a free SmartSpectra API key (zero capital)

1. Sign in / register at https://physiology.presagetech.com (free tier, no card).
2. Optional Premium: Upgrade to Premium → Add promotion code → `PRESAGEDEV26`
   (two free months, first 250 redemptions, redeem by Jan 4 2027 23:59 UTC;
   returns to Free automatically, no charge — ignore any "then $20/month" note).
3. Copy your API key. Never commit it; it goes in an environment variable only.

## Run live

```bash
npm install
SMARTSPECTRA_API_KEY=your_key_here npm start
# http://127.0.0.1:4173 → read consent → start → face camera, chest visible
```

## Record the live demo video (shot list, ~60–90 s)

Judges verify SDK use from the repo **and** the demo video, so the live cut
should clearly show real signals moving. Screen-record the browser window
(face cam inset optional; the HUD numbers changing is the proof).

1. (0–8 s) Title/consent screen. Caption: "Consent first — on-device, nothing recorded."
2. (8–20 s) Press start, badge flips to **LIVE**. Sit still; breathing/pulse numbers appear.
3. (20–40 s) Breathe slowly and deeply: tide and boat rise on inhale, fall on exhale. Say/caption it.
4. (40–55 s) Breathe faster for a few seconds: storm/rain picks up, light drifts faster. Then settle.
5. (55–75 s) Line the boat up with the light, blink: bell rings, boat home, multiplier shows.
6. (75–90 s) Show `npm test` passing and the repo README setup section. End card: repo URL.

Keep the DEMO-labelled simulator cut (`media/tidekeeper-demo.mp4`) only as a
fallback; prefer the live recording for submission. Upload the video
(YouTube unlisted/public or DEV embed) and link it in the DEV post Demo section.

## Submit checklist (deadline Dec 27 2026 23:59 PST = Dec 28 14:59 WIB)

- [ ] Public GitHub repo pushed, README setup verified from a clean clone
- [ ] DEV account ready (one entry, 18+, individual)
- [ ] Post from `DEV-POST.md`, tags `devchallenge, presagechallenge`, repo URL + video link filled in
- [ ] Prize Categories section kept (both categories)
- [ ] Consent and Data Handling section kept (required)
- [ ] Publish before deadline; share the post for reactions (tie-breaker)

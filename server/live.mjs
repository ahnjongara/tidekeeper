// Live Presage SmartSpectra adapter.
//
// The SDK runs in this Node process, never in the browser: the API key stays
// in the SMARTSPECTRA_API_KEY environment variable, measurement happens
// on-device, and only decoded metric packets are streamed to the page over
// Server-Sent Events on localhost. Telemetry is disabled.
//
// Docs: https://presagetech.com/docs/smartspectra-sdk/nodejs
//       https://presagetech.com/docs/smartspectra-sdk/nodejs/metrics
import { packetFromMetrics } from './signals.mjs';

export async function startLive(onPacket, onStatus) {
  const apiKey = process.env.SMARTSPECTRA_API_KEY;
  if (!apiKey) {
    throw new Error(
      'SMARTSPECTRA_API_KEY is not set. Get a free key at https://physiology.presagetech.com ' +
      '(challenge code PRESAGEDEV26 adds two free Premium months), then run: ' +
      'SMARTSPECTRA_API_KEY=... npm start   — or just run `npm run demo` for simulated signals.'
    );
  }
  let sdkModule;
  try {
    sdkModule = await import('@smartspectra/node-sdk');
  } catch {
    throw new Error('@smartspectra/node-sdk is not installed. Run `npm install` first (it is an optional dependency so demo mode stays zero-install).');
  }
  const { SmartSpectraSDK, CameraSelection, breathingMetrics, cardioMetrics, faceMetrics, decodeMetrics } = sdkModule;

  const sdk = new SmartSpectraSDK({
    apiKey,
    // Breathing steers the tide, pulse drives the storm, blinks ring the bell.
    requestedMetrics: [...breathingMetrics, ...cardioMetrics, ...faceMetrics],
    enableTelemetry: false,
  });

  sdk.on('metrics', (buf, timestampUs) => {
    const metrics = decodeMetrics(buf);
    if (Buffer.isBuffer(metrics)) return; // undecodable packet, skip
    onPacket(packetFromMetrics(metrics, timestampUs));
  });
  sdk.on('validationStatus', (code, _ts, hint) => onStatus({ kind: 'validation', code, hint }));
  sdk.on('processingStatus', (status) => onStatus({ kind: 'processing', status }));
  sdk.on('error', (code, message, retryable) => onStatus({ kind: 'error', code, message, retryable }));

  sdk.useCamera(CameraSelection.default);
  await sdk.start();
  onStatus({ kind: 'live', message: 'SmartSpectra session running on the default camera.' });

  return async () => { await sdk.stopAsync?.(); await sdk.destroy?.(); };
}

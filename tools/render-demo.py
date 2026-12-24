#!/usr/bin/env python3
"""Render the Tidekeeper demo video (captioned, no face, honest DEMO label).

The build machine has no camera or SmartSpectra API key, so this cut replays
the app's own simulator packets and says so on screen throughout. RUNBOOK.md
has the shot list for re-recording the same walkthrough with a live webcam.
"""
import math, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

W, H, FPS, DUR = 1280, 720, 15, 44
OUT = os.path.join(os.path.dirname(__file__), '..', 'media')
os.makedirs(OUT, exist_ok=True)
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
FONT_R = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
def font(size, bold=True): return ImageFont.truetype(FONT if bold else FONT_R, size)

CAPTIONS = [
    (0, 6, "Tidekeeper — a lighthouse game you steer by breathing"),
    (6, 13, "Consent first: camera on-device, nothing recorded or uploaded"),
    (13, 21, "Breathe in: the tide rises. Breathe out: it falls"),
    (21, 29, "Your pulse drives the storm — calmer pulse, calmer sea"),
    (29, 37, "Blink to ring the harbour bell when the boat is in the light"),
    (37, 44, "Slow, steady breathing earns a calm multiplier. Hands-free, no wearable"),
]

def signals(t):
    rate = 14 - 5 * min(1, t / 60) + math.sin(t / 9) * 0.7
    chest = math.sin(t * rate / 60 * math.pi * 2) * 0.85
    pulse = 82 - 14 * min(1, t / 75) + math.sin(t / 7) * 3
    return chest, rate, pulse

def frame(t):
    img = Image.new('RGB', (W, H), (10, 46, 71))
    d = ImageDraw.Draw(img, 'RGBA')
    chest, rate, pulse = signals(t)
    storm = max(0.0, min(1.0, (pulse - 58) / 55))
    for i in range(60):
        d.ellipse([(i*173) % W, (i*97) % 200, (i*173) % W + 3, (i*97) % 200 + 3], fill=(255,255,255,180))
    gate_y = 400 + math.sin(t / 6) * 110
    # lighthouse + beam
    d.polygon([(1150, gate_y-16), (180, gate_y-58), (180, gate_y+58), (1150, gate_y+16)], fill=(255,209,102,90))
    d.rectangle([1136, 300, 1196, 640], fill=(232,238,242))
    for y in (370, 470):
        d.rectangle([1136, y, 1196, y+44], fill=(214,69,69))
    d.ellipse([1144, 262, 1188, 306], fill=(255,209,102))
    # waves
    for layer in range(3):
        pts = [(0, H)]
        for x in range(0, W+1, 16):
            y = 470 + layer*62 - chest*(56-layer*12) + math.sin(x/110 + t*1.4 + layer) * (7 + storm*18)
            pts.append((x, y))
        pts.append((W, H))
        d.polygon(pts, fill=(20+layer*18, 96+layer*22, 126+layer*20, 190))
    # boat
    bx = 140 + (t / DUR) * 820
    by = 430 - chest * 150
    d.polygon([(bx-56, by), (bx+56, by), (bx+38, by+32), (bx-38, by+32)], fill=(138,90,51))
    d.polygon([(bx, by-86), (bx, by-6), (bx+46, by-6)], fill=(255,247,230))
    d.line([(bx, by-92), (bx, by)], fill=(91,58,30), width=4)
    # HUD
    d.rounded_rectangle([28, 24, 560, 118], 16, fill=(13,42,64,220))
    d.text((48, 38), f"Breathing {rate:.1f}/min    Pulse {pulse:.0f} bpm", font=font(30), fill=(234,246,255))
    d.text((48, 78), "DEMO — simulated signals (no camera on build machine)", font=font(20, False), fill=(255,209,102))
    # caption bar
    cap = next((c for a, b, c in CAPTIONS if a <= t < b), '')
    d.rectangle([0, H-86, W, H], fill=(0,0,0,205))
    d.text((W//2, H-43), cap, font=font(30), fill=(255,255,255), anchor='mm')
    return img

frames_dir = os.path.join(OUT, 'frames')
os.makedirs(frames_dir, exist_ok=True)
for i in range(FPS * DUR):
    frame(i / FPS).save(os.path.join(frames_dir, f'{i:04d}.png'))
frame(18).save(os.path.join(OUT, 'screenshot.png'))
subprocess.run(['ffmpeg', '-y', '-framerate', str(FPS), '-i', os.path.join(frames_dir, '%04d.png'),
                '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
                os.path.join(OUT, 'tidekeeper-demo.mp4')], check=True, capture_output=True)
print('wrote', os.path.join(OUT, 'tidekeeper-demo.mp4'))

#!/usr/bin/env python3
"""Render narration.json to one wav per slide with Qwen3-TTS, an open-weight voice model.

  python render_voice.py --project ~/ai-work-wrapped [slide ids to redo]

Step 1: VoiceDesign makes a short reference clip from the voice description in narration.json.
Step 2: the Base model clones that clip for every line, so the voice stays the same across slides.
Writes assets/voice/<slide id>.wav and assets/voice/durations.json (the reel waits for each line).
Needs: pip install qwen-tts==0.1.1 transformers==4.57.3 torch soundfile numpy (about 9 GB of weights on first run).
Runs on a CUDA GPU if there is one, otherwise on CPU in fp32. On Apple Silicon use CPU: MPS returns silence.
On CPU expect roughly one minute of compute per 30 seconds of audio.
"""
import argparse, json, os
import numpy as np, soundfile as sf, torch
from qwen_tts import Qwen3TTSModel

ap = argparse.ArgumentParser(); ap.add_argument('--project', default='.'); ap.add_argument('only', nargs='*'); a = ap.parse_args()
P = os.path.abspath(os.path.expanduser(a.project))
N = json.load(open(os.path.join(P, 'narration.json')))
OUT = os.path.join(P, 'assets', 'voice'); os.makedirs(OUT, exist_ok=True)
DEV, DT = ('cuda', torch.bfloat16) if torch.cuda.is_available() else ('cpu', torch.float32)
LANG = N.get('language', 'English')


def trim(w, sr, thr=10 ** (-40 / 20), keep=.05):
    idx = np.where(np.abs(w) > thr)[0]
    if not len(idx): return w
    k = int(sr * keep)
    return w[max(0, idx[0] - k): idx[-1] + k]


ref = os.path.join(OUT, '_ref.wav')
if not os.path.exists(ref):
    m = Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign', device_map=DEV, dtype=DT)
    torch.manual_seed(1234)
    w, sr = m.generate_voice_design(text=N['ref_text'], language=LANG, instruct=N['voice'])
    sf.write(ref, trim(np.asarray(w[0], dtype='float32'), sr), sr); del m
    print('reference written, listen to it before the rest:', ref, flush=True)

m = Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-1.7B-Base', device_map=DEV, dtype=DT)
rw, rsr = sf.read(ref, dtype='float32')
prompt = m.create_voice_clone_prompt(ref_audio=(rw, rsr), ref_text=N['ref_text'])
durp = os.path.join(OUT, 'durations.json')
dur = json.load(open(durp)) if os.path.exists(durp) else {}
for i, (sid, text) in enumerate(N['lines'].items()):
    if a.only and sid not in a.only: continue
    torch.manual_seed(1234 + i)
    w, sr = m.generate_voice_clone(text=text, language=LANG, voice_clone_prompt=prompt)
    w = trim(np.asarray(w[0], dtype='float32'), sr)
    sf.write(os.path.join(OUT, f'{sid}.wav'), w, sr)
    dur[sid] = round(len(w) / sr, 2); json.dump(dur, open(durp, 'w'), indent=1)
    print(sid, dur[sid], flush=True)

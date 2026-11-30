# Cartoon shorts studio

Project for the **cartoon-3d-short** skill (`~/.claude/skills/cartoon-3d-short`).
In Claude, say: *"Use the cartoon short skill and make a short about …"*

## Layout
| Folder | What |
|---|---|
| `src/videos/bridge/` | The skill's example short ("The Bridge That Fell for a Song"), the starting template for new shorts |
| `src/Root.tsx` | Register each new short here |
| `scripts/` | Stills, QA, merge helpers + `make_voice.py` (free voice) |
| `audio/` | Synthesized SFX / music / mix scripts (copy per short) |
| `voices/` | Kokoro voice model (not in git; default narrator `am_fenrir`) + old Piper `en_US-ryan-medium` |
| `public/bridge/kenney/` | Optional Kenney CC0 props (see below) |
| `tmp/` | Remotion render temp; safe to empty when nothing is rendering |
| `out/` | Renders and stills |

## Versions (pinned on purpose)
React 18 + `@react-three/fiber` 8 + `@react-three/postprocessing` 2 + three 0.170.
The newest set (React 19 / fiber 9 / postprocessing 3) renders **blank frames** in Remotion. Don't upgrade.

## Commands
Free voice (text -> voice.wav + words.json). Kokoro, Apache 2.0, OK for monetized videos. Default voice `am_fenrir`:
```powershell
python scripts\make_voice.py out\<name>\script.txt out\<name>\voice
```
Optional: `... <voice> <speed>`, e.g. `am_michael 0.95`, or a blend `am_fenrir:0.7,am_michael:0.3`.
Compare voices: `python scripts\voice_samples.py` (writes `out\voice-samples\`).

One-time setup on a new PC:
```powershell
pip install kokoro-onnx soundfile faster-whisper scipy
```
```powershell
curl.exe -L -o voices\kokoro-v1.0.onnx https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
```
```powershell
curl.exe -L -o voices\voices-v1.0.bin https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
```
Preview stills (frame list, half size):
```powershell
$env:REMOTION_TMP="$PWD\tmp"; node scripts/bridge-stills.mjs out/<name>/x_ 100,400 0.5
```
Live preview in the browser:
```powershell
npm run studio
```
Final render (1080p first on this PC; the skill's default is 2K with `--scale 1.3333`):
```powershell
$env:TEMP=$env:TMP="$PWD\tmp"; npx remotion render src/index.ts <Comp> out/<name>/video.mp4 --codec h264 --crf 16 --gl=angle
```

## Cloud render (GitHub Actions)
Repo: https://github.com/nico360-creator/cartoon-shorts (public).
1. Put the finished sound mix in `audio-final/<Composition>.wav`, then commit and push.
2. GitHub > Actions > "Render video" > Run workflow (composition, slices 1-20, scale, optional frame range).
3. When it's green, open the run and download `<Composition>-video` (a zip with the MP4).

Servers have no GPU, so they render in software (`gl swangle`, about 15 s per frame at half size measured on this PC).
Test first with `frames` = `0-89` and `scale` = `0.5`.

## Kenney props (optional)
kenney.nl blocks scripted downloads. Download by hand (free, CC0, "Continue without donating"):
- Nature Kit: https://kenney.nl/assets/nature-kit
- Fantasy Town Kit: https://kenney.nl/assets/fantasy-town-kit

Then ask Claude to copy the needed `.glb` files into `public/bridge/kenney/`.
Without them the world still renders, with fewer trees, bushes, stalls and lanterns.

# Long videos (5-10 min, 2D)

Made with the **long-cartoon-explainer** skill. In Claude, say: *"Make a long video about ..."*

Long videos live in the same Remotion project as the shorts, so they use the same cloud render.

## Layout
| Path | What |
|---|---|
| `src/videos/long/<slug>/` | One folder per long video: chapters, toon.ts copy, constants.ts, captions, sign cards |
| `src/Root.tsx` | Register `<Slug>` (whole video, chapters joined with `<Series>`) and `<Slug>Ch01`... (single chapters for stills) |
| `audio-final/<Slug>.wav` | Final mix (voice + music + SFX), exact video length |
| `out/long/<slug>/` | Script, facts, voice, words.json, stills (not in git) |

## Rules
- 1920x1080, 30 fps. 2D characters in a 3D world, same look as the shorts (three.js toon world + flat bean-head cards). Not the old flat-2D penicillin look.
- Captions font: Luckiest Guy (`@fontsource/luckiest-guy`, already installed). No new packages unless needed.
- Do not upgrade React / Remotion / three versions (see README): the shorts would break.

## Voice (Chatterbox expressive, free)
Same narrator as the shorts: see README "Voice". One text file per chapter, all chapters at once:
`voice-in/<slug>/ch01.txt`, `ch02.txt`... then `gh workflow run "Make voice (Chatterbox)" --ref $(git branch --show-current) -f slug=<slug>`.
Download each to `out/long/<slug>/voice/chNN/`. Kokoro (`scripts\make_voice.py ... am_michael`) is the offline
fallback only: it sounds robotic.

## Cloud render (GitHub Actions)
1. Put the mix in `audio-final/<Slug>.wav`, commit and push.
2. GitHub > Actions > "Render video" > Run workflow: composition `<Slug>`, slices `20`, scale `1`.
   Quick test first: frames `0-299`, scale `0.5`.
3. When green, download `<Slug>-video` from the run.

From the terminal: `gh workflow run render.yml -f composition=<Slug> -f slices=20 -f scale=1`, then `gh run watch`, then `gh run download -n <Slug>-video`.

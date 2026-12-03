# Christmas Kids — Drum Tab (Songsterr Edition)

A dedicated Songsterr-style interactive drum tablature and percussion sheet-music player built exclusively for **"Christmas Kids" by Roar** (*I Can't Handle Change*, 2010 — Drums by Owen Richard Evans).

Live site: **https://lilsurfer.github.io**

## Features
- **Complete 82-Measure Drum Transcription** (152 BPM, 4/4, Key of D Major) covering Intro, Verse 1, Chorus 1, Interlude, Bridge, Breakdown, Climax, and Final Chorus & Outro.
- **Dual-Mode SVG Score Renderer**:
  - **Staff Mode**: Two-voice percussion engraving (hands/cymbals stems up, kick/pedal stems down) with 8th/16th beaming, partial beams, rests, open hi-hats, accents, ghost notes, flams, chords, and synced lyric cues.
  - **Classic Drum Tab Mode**: Horizontal `CC / RD / HH / TB / SD / T1 / T2 / FT / BD / HF` grid with rhythmic stems & beams.
  - **Both Mode**: Stacked standard staff and classic drum tab.
- **Zero-Dependency Web Audio Drum & Backing Synthesizer**:
  - Procedural 14-voice kit synthesis with real hi-hat choke (`HH` / `HF` chokes `HO`), 3 kit tone presets (`Lo-Fi 2010`, `Studio`, `Dry Tight`), plus synthesized Guitar/Keys & Bass backing tracks.
- **Full Practice Toolkit (No Paywall)**:
  - Interactive A–B Bar Looping (click-drag or Shift+click across bars, or double-click a measure)
  - Speed Control (`25%`–`150%`) + Auto-Ramp Speed Trainer
  - Metronome Click & 1-Bar Stick Count-In
  - Track Mixer with Drum Mute (`M`) and Drum Solo (`Alt+M`)
  - Collapsible Interactive 5-Piece SVG Drum Kit Visualizer
  - Light & Dark Themes, Print Sheet Music Layout, and Songsterr Keyboard Shortcuts (`?`)

## Running Locally
Because the project uses native ES modules (`<script type="module">`), serve the directory over any static HTTP server:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

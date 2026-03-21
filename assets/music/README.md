# Reel background music

Place a **short loop-friendly** track here (MP3, AAC in M4A, or WAV) and point the agent at it:

```bash
export REEL_BACKGROUND_MUSIC=assets/music/your-bed.mp3
# optional: volume 0.05–0.45 (or 5–100 for percent)
export REEL_MUSIC_VOLUME=0.16
POSTING_SLOT=2 npm start
```

**Licensing:** Only use music you have rights to (royalty-free license, your own work, or Instagram’s licensed library after upload). This repo does **not** ship audio files.

**Suggestions:** Pixabay / YouTube Audio Library / Epidemic Sound (subscription) — pick **instrumental** beds so on-screen text stays the hero.

The pipeline **loops** the track to match the video length and applies a light **fade-in / fade-out** on the music so cuts feel less harsh.

# Nightfall: Rain on the Window video pilot

The existing original Rain on the Window artwork is the source. Only this
sound uses a silent, 12-second, 768×768, 30-fps H.264 MP4, rendered offline
with Python (NumPy, Pillow) and FFmpeg. The original artwork remains the
gallery thumbnail, playback poster, and fallback. No music, extra audio, or
third-party video generation is used. The other nineteen Nightfall scenes
retain their pictures.

Render locally (developer tooling only; not a runtime dependency):
```sh
python scripts/nightfall/render-rain-loop.py assets/nightfall/covers/rain-window-af0f95b9af.webp /tmp/rain-window.mp4
```

The 1,689,136-byte versioned clip is fetched once on demand and cached by the
service worker, then played from a fully loaded object URL, inline and muted.
The full-screen video and matching poster cover the viewport edge to edge with proportional cropping, never stretching. The native video decoder handles looping rather than a JavaScript/CSS
animation. The video begins only while the existing rain audio is playing,
pauses when the app is hidden or audio pauses, and is disposed on exit or
timer expiry. Dark screen still performs no video fetch. Failed video loading,
autoplay rejection or reduced motion leaves the original picture and audio.
No new R2 storage, paid API, or data collection is needed.

Manual checks on Android and iPad: select Rain on the Window, Full-screen
video, start bedtime, watch through at least three loops, confirm audio
continues smoothly and a tap returns to controls. Try dark screen and a
short timer. Older devices or browser restrictions may show the still
picture. This is a single-scene trial, not approval to change other scenes.

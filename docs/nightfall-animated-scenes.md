# Nightfall animated sleep sounds

The ten existing illustrations are the source, not newly generated scenes.
All ten clips are silent H.264/yuv420p, 768×768, 30fps and repeat in native video
elements. The existing audio, story catalogue and still artwork are unchanged.

| Scene | Duration | Motion |
| --- | ---: | --- |
| Rain on the Window | 12s | Moving droplet lenses and rain trails on glass |
| The Hearth | 16s | Painted flames, ember movement and warm reflected light |
| Moonlit Ocean | 16s | Waves and moving moonlight on water |
| The Forest Stream | 16s | Cascades and stream motion, banks fixed |
| Winter Sanctuary | 20s | Gentle drifting snow and chimney smoke |
| Rainforest Retreat | 12s | Rain behind existing tropical foliage |
| Night Train | 32s | Moving nearby/distant scenery with parallax; carriage, lantern and moon fixed |
| A Summer Evening | 18s | Fireflies and gently moving meadow grasses |
| Deep Stillness | 20s | Slow flowing original abstract folds |
| Aurora | 24s | Moving aurora and lake reflections |

Each scene uses the original poster until its complete small clip is buffered,
and keeps it on decoding/network/reduced-motion failure. No video track has
audio; the sleep timer and existing sound playback remain authoritative.
Native full-screen is requested on user interaction when supported, with an
edge-to-edge page overlay as a fallback (browser/OS may reserve its own status
indicator). A discreet instruction retracts into a 44px controls icon after
3.2 seconds; tap anywhere or use Escape to return. Dark screen is unchanged.
Closed/hidden scenes dispose their video and timers.

Total video size: 17,199,099 bytes for all ten, 15,509,963 additional bytes
beyond the rain pilot. The exact generated manifest contains clip hashes, bytes
and durations, and the service worker caches only the selected complete clip
on demand. Nothing is preloaded on app startup; no third-party service, paid
generator or extra R2 binding is needed.

Original-source frame renderers are in scripts/nightfall; regenerate an
individual clip with its matching original WebP and renderer (Python,
Pillow/NumPy, FFmpeg), then run write-video-manifest.py to update the public
allowlist. Do not change a published v1 asset's contents without also updating
its filename/cache version and manifest. Nine new videos have exact-periodic
source motion. Complete H.264 decoding succeeded on all ten Mac files, and
a decoded 256×256 comparison found final/first mean absolute colour
difference 1.26–1.67 of 255 (small codec variation; no abrupt source cut).
Motion at one second was 0.81–8.15/255 across all scenes; movement is local or
gentle, rather than a full-image strobe. Physical device rendering and the
aesthetic impression remain subject to the user's own playback feedback.

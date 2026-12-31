# Nightfall animated illustrations
31 December 2026 — development only.

Both Sleep Sound and Sleep Story bedtime preferences retain the existing two
display modes: **Animated scene** or **Dark screen**. No separate still mode
is added. The original illustration remains as a reduced-motion fallback.
Opening and choosing a display never adds, replaces, or restarts audio.

All twenty existing square cover illustrations have custom, locally rendered
SVG/CSS motion aligned to the artwork's geometry. Rain stays within the glass
or rain-washed street; the Hearth uses a feathered moving copy of the painted
flames and embers; moonlit water and clouds move through independent masks.
The other scenes use restrained snow, passing landscapes, ripples, mist,
candlelight, fountain water, aurora or stars as appropriate. Aspect ratios
preserve the artwork; a dim, blurred extension fills the remaining screen.
There are no flashing effects or generated video files, no frame timers in
JavaScript, no additional sound or network service, and no change to any
illustration, recording, catalogue ID or stored preference. The small
motion module is 9,031 bytes before packaging; the CSS is similarly compact.
Animation pauses without active playback or when hidden, and is suppressed
under reduced-motion preferences. The service-worker shell caches the module.

Regression coverage: twenty distinct motion compositions, local-only art URLs,
no audio/video/canvas in the overlay, unique SVG IDs, rendered pixel changes
on desktop across all twenty scenes, phone/tablet/landscape geometry,
accessibility pause/reduced-motion and original art persistence. The existing
Nightfall playback suite covers all stories, exclusive playback, seeking,
timers, downloads, bedtime preferences and Close the Day. Physical battery
and rendering performance are not claimed; verify on actual user devices.

**Superseded later on 31 December:** Volker tested the animations on his iPad
and found them too subtle or uneven (including train and falling snow). On his
instruction the experimental SVG/CSS layers and the previous animated overlays
and pulsing effects are removed. Nightfall offers only the original still
full-screen picture or a dark screen. The existing preference values are kept
so no saved bedtime choice, timer, story or sound changes. No animation,
additional picture duplicate or video remains in the screen.

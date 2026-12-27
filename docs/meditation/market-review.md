# Ringbound Meditation — product research & original content strategy
27 December 2026. Original wellbeing tool, not a clinical intervention. References are for feature research only, not licensing of another app's creative work.

| Product | What is particularly useful | Ringbound approach |
| --- | --- | --- |
| [Headspace](https://www.headspace.com/meditation/meditation-videos) | Approachable visual education, introductory curriculum, short practices by level/topic. | Seven bite-sized original lessons featuring our own illustrated leaf and pond, written practical exercises, optional uploaded explainer videos; first session three minutes. |
| [Calm](https://support.calm.com/hc/en-us/articles/115005140414-What-are-the-Calm-Dailies-Daily-Meditations-Movement) | Consistent short daily sessions, calm delivery, reminders, history. | A prominent start button, morning/evening/reset suggestions and automatic logging of actual practice; no obligation to maintain a streak. |
| [Insight Timer](https://insighttimer.com/meditation-timer) | Custom duration, audible or silent timers, offline use. | 1–60 minute timer, optional subdued closing chime, silent practice, pause/resume/finish. |
| [Balance](https://support.balanceapp.com/hc/en-us/articles/4407704821531-How-does-personalization-work) | Tailored techniques based on experience and preferences. | Select a session by need, duration and preferred method; no paid AI or invasive questionnaire. |
| [Smiling Mind](https://www.smilingmind.com.au/smiling-mind-app) | Routine scheduling and approachable programmes. | Ordinary editable Ringbound calendar appointments, daily or weekly recurrence, optional reminder, tap calendar entry to meditate. |
| [Meditopia](https://help.meditopia.com/en/meditopia-guide/) | Topic-focused exercises and progress tracking. | Calm weekly/monthly minutes, practising days and useful history instead of scores or comparisons. |
| [NCCIH](https://www.nccih.nih.gov/health/meditation-and-mindfulness-effectiveness-and-safety) | Meditation includes varied attention and awareness practices. Evidence and safety vary, and adverse experiences can occur. | No promises to cure stress, sleep or anxiety, no breath holding, choice of external anchors and eyes open, easy stop and appropriate safety text. |

## Priorities
1. Start a practice in one or two taps; timed text cues work offline with no API.
2. Learn the basics at your own pace; beginner content is expandable, not clutter.
3. Schedule in Ringbound's calendar, record actual minutes, view trends.
4. Add high-quality, one-off voice recordings and informative short videos; no recurring voice costs.
5. Use existing notebook synchronization for small session logs/calendar events. Video and audio binaries remain in device-local IndexedDB; download the original to your own cloud/File app for portability. No Supabase Storage or base64. This prototype does not claim uploaded recordings automatically sync cross-device.
6. Keep the visual identity distinct: original illustrated leaf, landscape and concentric water ripples, not the Headspace mascot, artwork, scripts or branding.

## Video production
[Gemini Apps Help](https://support.google.com/gemini/answer/16126339?hl=en-GB) describes 3–10 second generations using Gemini Omni 1.2 Flash, 15 seconds for Ultra; feature availability and quotas depend on plan. [DeepMind's prompt guide](https://deepmind.google/models/gemini-omni/prompt-guide/) documents scene extension in 10-second increments to 40 seconds. Google Flow's limits/credits vary by subscription and resolution. A 30–60 second lesson can be assembled from 4–7 clips with consistent character artwork; export a single compressed MP4 (H.264/AAC), subtitles and optional licensed or original narration. AI generation is one-off only, not performed on each play. Do not spend credits or enable billing without approval. The app includes a copyable original visual prompt for each lesson, a written explanation and a private upload slot. Narration can be generated separately and added as an MP3 for each guided session; do not claim a voice is recorded until it actually is.

# Private mobile dictation capture

The Diary deliberately uses the private on-device Vosk recogniser on all
devices. A microphone permission grant alone is not evidence of incoming
audio. Previously the capture graph could announce "Listening" even when the
AudioContext was suspended or an AudioWorklet delivered no useful frames.

This update resumes the context again after permission, waits for actual PCM,
falls back to the existing ScriptProcessor capture when a Worklet supplies no
frames (or only digital zero), and distinguishes unavailable input, quiet
audio, and recognised microphone audio without words. Quiet nonzero speech is
boosted conservatively and peaks clipped safely; silence is never made into
a signal. No remote transcription, audio uploads, recording storage, billing
or new permissions.

Verification: four additional unit cases exercise the frame watchdog,
fallback, quiet PCM conditioning and no-input status. The real Chromium
Android-emulated microphone test used a quiet synthetic WAV derived from the
app's existing nonprivate Open the Day narration, passed the actual
AudioWorklet + Vosk model and returned 50 interim updates and a coherent final
transcript. Physical Android/iOS microphone behavior and hardware permissions
still require testing on the user's device.

To repeat the optional end-to-end microphone test after building:
```
ffmpeg -i assets/narration/open-the-day.mp3 -t 9 \
  -af "volume=0.045,adelay=1500,apad=pad_dur=1.5" \
  -ar 48000 -ac 1 -c:a pcm_s16le /tmp/ringbound-test.wav
# Start the local development server in another terminal.
RB_MIC_TEST_WAV=/tmp/ringbound-test.wav node scripts/mobile-private-mic-smoke.mjs
```
The temporary sample is not part of the repository.

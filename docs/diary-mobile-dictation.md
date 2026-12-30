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

## Long prose, private accuracy pass
The existing streaming recogniser still starts immediately and shows words progressively. For long prose in diary and notes, after approximately 12 seconds of captured audio, stopping also runs the already packaged local Whisper tiny English model over the temporary PCM. This is an in-memory second pass only; it does not persist or transmit recordings, make paid requests or use Supabase. The live transcript stays in place if the model is unavailable, too slow, unrelated, or materially shorter/longer. A disagreement guard cannot guarantee a correct result; Undo restores the exact live text before the second pass, then the original dictation Undo remains available. Editing or changing fields, locking the notebook, closing the app or resuming cancels stale work. Capture is bounded to five minutes for refinement; longer recordings retain their live draft and can be dictated in shorter sections. Short tasks and ordinary quick entries keep the existing instant recogniser.

### Synthetic long-passage verification (30 December 2026)
On the development Mac using a real Chromium browser and bundled workers, two original Ringbound guide recordings totalling 267 reference words showed 19 word edits for streaming Vosk versus 3 for the Whisper-only second pass (case/punctuation ignored for word error rate). Vosk added no punctuation; Whisper added sentence punctuation. The two-minute Open the Day guide through the real Day Notes and Diary field controllers with simulated microphone PCM showed 8.2% initial word-error rate versus 0.5% after enhancement on both phone- and tablet-sized browsers. A 58-second guide at 4.5% of its normal PCM amplitude showed 5.9% versus 2.4% on both layouts. Both Undo levels were verified. These are clean artificial/recorded source samples, not a guarantee on a real user's voice, accent, background noise or device speed. The second pass can still mishear and hallucinate; the live draft and manual edits are protected.

Manual reproducible browser diagnostic: `UNBOUND_TEST_URL=http://127.0.0.1:4173/ node scripts/long-form-dictation-smoke.mjs`; optionally `RB_LONGFORM_TWO_MINUTES=1` or `RB_LONGFORM_QUIET=1`. `RB_LONGFORM_OFFLINE=1` verifies that, after explicitly warming both public models and the service worker, a new private dictation can complete with browser networking disabled. This passed on both phone/tablet layouts. Tests use existing Ringbound public narration, not diary or personal recordings. No external recogniser requests are permitted.

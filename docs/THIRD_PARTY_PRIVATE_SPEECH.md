# Private speech recognition

The optional browser speech engine uses [Transformers.js 4.4.0](https://github.com/huggingface/transformers.js/tree/4.4.0) (Apache 2.0), [ONNX Runtime 1.31.1](https://github.com/microsoft/onnxruntime) (MIT) and the [Whisper tiny English ONNX model](https://huggingface.co/Xenova/whisper-tiny.en/tree/79fb389fc764e7c395bd330e9531d9d32ada7049), derived from [OpenAI Whisper](https://github.com/openai/whisper) (MIT). The engine downloads compressed, same-origin public model weights only when used; audio is processed on the device and is not saved or uploaded. The pinned dependency and model are independent of Supabase. Actual accuracy and speed depend on the device and spoken language.

## Whisper ONNX conversion attribution

The exact packaged Xenova conversion, revision `79fb389fc764e7c395bd330e9531d9d32ada7049`, [declares Apache-2.0 in its model card](https://huggingface.co/Xenova/whisper-tiny.en/blob/79fb389fc764e7c395bd330e9531d9d32ada7049/README.md). It converts OpenAI’s MIT-licensed Whisper tiny English model into ONNX for Transformers.js. The model weights are redistributed in compressed static parts without changing their contents. Both the upstream MIT notice below and the Apache License, Version 2.0 apply to their respective contributions. The complete Apache licence is shipped alongside this notice in `speech/TRANSFORMERS-LICENSE` and in the compiled third-party notices. No proprietary speech API or service is required.

## ONNX Runtime and Whisper MIT licence

Copyright (c) Microsoft Corporation. All rights reserved.

Copyright (c) 2022 OpenAI

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

## Streaming private dictation

Ringbound now uses the pinned [Vosk Browser 0.0.8](https://github.com/ccoreilly/vosk-browser) worker and [Vosk/Kaldi](https://alphacephei.com/vosk/) with the official [small English (US) 0.15 model](https://alphacephei.com/vosk/models) (Apache 2.0). The worker is extracted at build time from the integrity-pinned npm dependency. The public model zip is fetched at build time, SHA-256 checked and packaged as small same-origin static parts, with no runtime call to the model host. The model is cached on the device, and audio is only processed in memory by a private worker. The source worker retains its original embedded notices. Accuracy and speed vary across hardware, accents and background noise; local Vosk does not automatically add punctuation.

Security maintenance: Transformers.js 4.4.0 brings the patched native image dependency and removes the vulnerable build-time tar dependency. Only the CPU WASM runtime is packaged; the optional GPU/JSEP bundle is not used and exceeds the hosting file-size limit. The local model and weights are unchanged, requests are same-origin, and the CPU worker explicitly loads its existing tokenizer and processor. The Vosk worker is checksum-pinned and extracted from the published package; it contains no UUID dependency. The unused outer package wrapper is not shipped, and its transitive uuid dependency is pinned to patched 11.1.1 in the lockfile.

Transformers.js uses Hugging Face Tokenizers (Apache-2.0) and Jinja (MIT); their installed licence texts are included alongside the speech runtime. `scripts/test-private-speech-runtime.mjs` and `scripts/streaming-pcm-speech-smoke.mjs` are opt-in local diagnostics using synthetic WAV audio; no recording or actual user input is required. Physical microphone behaviour remains a separate device test.

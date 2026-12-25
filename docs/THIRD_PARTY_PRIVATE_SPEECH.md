# Private speech recognition

The optional browser speech engine uses [Transformers.js 3.8.1](https://github.com/huggingface/transformers.js/tree/3.8.1) (Apache 2.0), [ONNX Runtime](https://github.com/microsoft/onnxruntime/tree/89f8206ba4f1c22c39e0297fb55272e8ce8cd7d0) (MIT) and the [Whisper tiny English ONNX model](https://huggingface.co/Xenova/whisper-tiny.en/tree/79fb389fc764e7c395bd330e9531d9d32ada7049), derived from [OpenAI Whisper](https://github.com/openai/whisper) (MIT). The engine downloads compressed, same-origin public model weights only when used; audio is processed on the device and is not saved or uploaded. The pinned dependency and model are independent of Supabase. Actual accuracy and speed depend on the device and spoken language.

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

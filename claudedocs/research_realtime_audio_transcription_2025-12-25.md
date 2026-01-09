# Real-Time Audio Transcription Solutions for Expo/React Native

**Research Date**: 2025-12-25
**Context**: Voice diary app using Expo SDK 54, seeking real-time transcription alternatives

## Executive Summary

After comprehensive research, there are **three viable paths** for real-time audio transcription in an Expo app:

1. **Use Deepgram or Gladia APIs** with compressed audio formats (Opus/WebM) - enables real-time streaming WITHOUT requiring PCM conversion
2. **Implement chunked recording** with expo-audio-stream libraries - provides pseudo real-time experience with 2-3s latency
3. **Use native audio streaming libraries** - requires moving away from Expo Go to development builds

**Recommended Solution**: Deepgram or Gladia with chunked recording using `@siteed/expo-audio-studio` for the best balance of latency, compatibility, and implementation simplicity.

---

## Question 1: Can expo-audio stream raw audio chunks instead of just saving to a file?

### Answer: Not directly, but third-party libraries enable this

**Official expo-audio**: Limited to basic recording and file-based output. Does not natively support real-time PCM streaming.

**Third-party solutions that DO support streaming**:

1. **@siteed/expo-audio-studio** (Recommended)
   - Full-featured audio recording/streaming library
   - Consistent WAV PCM recording format across platforms
   - Real-time audio streaming across iOS, Android, and web
   - Configurable intervals for audio buffer receipt
   - **Limitation**: Requires development build (not Expo Go compatible)

2. **@mykin-ai/expo-audio-stream**
   - Focused on real-time audio playback
   - Supports PCM formats: 'pcm_f32le' or 'pcm_s16le'
   - Designed for voice assistants and real-time applications
   - **Limitation**: Requires development build

3. **expo-stream-audio (vLaD1m1r99)**
   - Lightweight microphone capture to PCM 16-bit mono frames
   - Streams microphone audio from native code into JavaScript
   - Tested with Expo SDK 54
   - **Limitation**: Requires development build

**Verdict**: All PCM streaming solutions require native builds. No Expo Go compatible options exist for raw PCM streaming.

---

## Question 2: Are there any Expo-compatible packages for audio streaming that work in Expo Go?

### Answer: No packages work in Expo Go for real-time PCM streaming

All real-time audio streaming libraries are **native modules** and require:
- Development builds (`expo run:ios` / `expo run:android`)
- Custom builds via EAS Build
- They do NOT work in Expo Go

**Why**: Expo Go cannot include all possible native modules due to size constraints. Real-time audio processing requires native platform APIs (AVFoundation on iOS, AudioTrack on Android) that must be compiled into the app.

**Your options**:
1. Move to development builds (one-time setup)
2. Use web-based recording solutions (see Question 3)
3. Use chunked recording as a workaround (see Question 5)

---

## Question 3: Can we use Web APIs in React Native WebView for audio capture?

### Answer: Possible but with significant limitations

**Technical approach**:
- Embed WebView running a web page
- Use MediaRecorder API or Web Audio API in the WebView
- Bridge audio data back to React Native using WebView messaging

**Available bridge libraries**:
1. **expo-bridge** - Simplifies WebView ↔ React Native communication
2. **webview-bridge** - Zero dependencies, inspired by tRPC
3. **react-native-webview-track-player** - Audio-specific WebView bridge

**Implementation pattern**:
```javascript
// In WebView (web code)
navigator.mediaDevices.getUserMedia({ audio: true })
  .then(stream => {
    const mediaRecorder = new MediaRecorder(stream, {
      mimeType: 'audio/webm;codecs=opus'
    });
    mediaRecorder.ondataavailable = (event) => {
      window.ReactNativeWebView.postMessage(
        JSON.stringify({ audioChunk: arrayBufferToBase64(event.data) })
      );
    };
  });

// In React Native
<WebView
  onMessage={(event) => {
    const { audioChunk } = JSON.parse(event.nativeEvent.data);
    // Send to transcription API
  }}
/>
```

**Limitations**:
1. **Permission issues**: `getUserMedia` may fail in WebView on built apps (works in Expo Go but not TestFlight builds)
2. **Format inconsistencies**: MediaRecorder produces different formats on different platforms (WebM on Chrome, missing duration metadata)
3. **HTTPS requirement**: Web browsers require secure contexts (HTTPS) for microphone access
4. **Performance overhead**: Extra layer of communication between WebView and React Native
5. **Limited native integration**: Can't access native audio session controls

**Verdict**: Technically possible but unreliable and not recommended for production use. Too many platform-specific quirks.

---

## Question 4: Are there cloud services that accept compressed audio formats (m4a/aac) for real-time transcription?

### Answer: YES! This is your best option.

### Services Supporting Compressed Audio Streaming

#### 1. **Deepgram** (RECOMMENDED)

**Supported formats**:
- Over 100 audio formats including **Opus, AAC, MP3, WebM, Ogg**
- Both containerized (Ogg/Opus, WAV/PCM) and raw formats
- Automatic format detection

**Real-time streaming**:
- WebSocket-based streaming API
- Supports Opus, Vorbis, PCM encodings
- Efficient for low-bandwidth networks

**Latency**: Excellent (<300ms according to benchmarks)

**Implementation**:
```javascript
// Deepgram accepts WebM with Opus encoding directly
const deepgram = createClient(API_KEY);
const connection = deepgram.listen.live({
  encoding: 'opus',
  sample_rate: 16000,
});

connection.on('transcript', (data) => {
  console.log(data.channel.alternatives[0].transcript);
});

// Send audio chunks (WebM/Opus format from MediaRecorder)
connection.send(audioChunk);
```

**Pricing**: Pay-as-you-go, competitive rates

---

#### 2. **Gladia** (EXCELLENT ALTERNATIVE)

**Supported formats**:
- Automatic format detection from bytes or base64
- Supports WAV/PCM, μ-law (8 kHz, 8-bit)
- WebSocket compatible

**Real-time streaming**:
- WebSocket, VoIP, SIP protocol support
- Voice Activity Detection (VAD) built-in
- Supports sending audio as bytes or base64

**Latency**:
- **Excellent**: ~270ms average
- Partials: ~300ms for immediate response
- Latency to final: ~600ms for complete transcription

**Languages**: 100+ languages (vs Deepgram's ~30+)

**Implementation**:
```javascript
const ws = new WebSocket('wss://api.gladia.io/audio/text/audio-transcription');

ws.onopen = () => {
  ws.send(JSON.stringify({
    x_gladia_key: API_KEY,
    encoding: 'wav/pcm',
    bit_depth: 16,
    sample_rate: 16000
  }));
};

ws.onmessage = (event) => {
  const { transcription } = JSON.parse(event.data);
  console.log(transcription);
};

// Send audio chunks
ws.send(audioChunkBuffer);
```

---

#### 3. **AssemblyAI**

**Batch transcription**: Supports m4a, aac, mp3, and other compressed formats
**Real-time API**: Requires PCM (16-bit, 16kHz) - NOT suitable for your use case

**Verdict**: Use for batch/post-processing only, not real-time streaming

---

#### 4. **Amazon Transcribe**

**Streaming support**: Real-time streaming available
**Recommended formats**: PCM or FLAC for streaming (not compressed)
**Batch formats**: Supports MP3, MP4, AAC, M4A, WebM

**Verdict**: Batch mode supports compressed formats, but streaming requires lossless

---

#### 5. **OpenAI Realtime API**

**New real-time transcription API** (2024):
- Models: `whisper-1`, `gpt-4o-transcribe-latest`, `gpt-4o-mini-transcribe`
- WebSocket or WebRTC connection
- Voice Activity Detection (VAD) built-in
- Incremental transcripts with delta events

**Audio format**: Accepts 24kHz, 16-bit mono PCM

**Implementation**:
```javascript
const session = await openai.realtime.createSession({
  model: 'gpt-4o-transcribe-latest',
  voice: 'alloy',
  input_audio_transcription: { model: 'whisper-1' }
});

session.on('conversation.item.input_audio_transcription.delta', (event) => {
  console.log(event.delta); // Incremental transcript
});

session.on('conversation.item.input_audio_transcription.completed', (event) => {
  console.log(event.transcript); // Final transcript
});
```

**Limitation**: Still requires PCM format

---

### Verdict for Question 4

✅ **Deepgram** and **Gladia** are the clear winners for compressed audio streaming
✅ Both accept Opus/WebM formats directly
✅ Excellent latency (<300ms)
✅ No need for PCM conversion

---

## Question 5: Can we do chunked recording with expo-audio as a workaround?

### Answer: YES! This is a practical pseudo real-time solution

### Approach: Record Short Segments → Upload → Transcribe → Display

**Strategy**:
1. Record 2-3 second audio chunks using expo-audio
2. Stop recording and save to m4a/aac file
3. Upload chunk to transcription API (Deepgram/Gladia/AssemblyAI batch endpoint)
4. Display transcription as it arrives
5. Start next chunk immediately

**Libraries for chunked recording**:

#### 1. **@siteed/expo-audio-studio**
```javascript
import { AudioRecorder } from '@siteed/expo-audio-studio';

const recorder = new AudioRecorder({
  interval: 2000, // 2 seconds
  onAudioStream: (audioData) => {
    // audioData contains PCM buffer
    uploadToTranscriptionAPI(audioData);
  }
});

await recorder.start();
```

**Features**:
- Configurable recording intervals
- Real-time audio streaming events
- Automated microphone permissions
- Works on iOS, Android, Web

**Limitation**: Requires development build

---

#### 2. **@mykin-ai/expo-audio-stream**
```javascript
import { ExpoAudioStream } from '@mykin-ai/expo-audio-stream';

ExpoAudioStream.on('audioData', (data) => {
  const { audioData, position, duration } = data;
  // Upload chunk to API
  transcribeChunk(audioData);
});

await ExpoAudioStream.startRecording({
  sampleRate: 16000,
  channels: 1,
  encoding: 'pcm_16bit',
  interval: 2000 // Emit event every 2 seconds
});
```

---

#### 3. **DIY with expo-audio**

```javascript
import { Audio } from 'expo-audio';

async function chunkRecording() {
  await Audio.setAudioModeAsync({
    allowsRecordingIOS: true,
    playsInSilentModeIOS: true,
  });

  while (isRecording) {
    // Start 2-second recording
    const recording = new Audio.Recording();
    await recording.prepareToRecordAsync({
      extension: '.m4a',
      sampleRate: 16000,
      numberOfChannels: 1,
      bitRate: 64000,
    });

    await recording.startAsync();

    // Wait 2 seconds
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Stop and get URI
    await recording.stopAndUnloadAsync();
    const uri = recording.getURI();

    // Upload to transcription API
    await uploadAndTranscribe(uri);
  }
}
```

**Pros**:
- Works with standard expo-audio (no native build needed if using expo-audio alone)
- Acceptable latency for voice diary use case (2-3s delay)
- Simple implementation

**Cons**:
- Gap between chunks (brief silence while processing)
- Not truly real-time (perceivable delay)
- File I/O overhead between chunks

---

### Expected Latency Breakdown

| Stage | Time | Notes |
|-------|------|-------|
| Recording chunk | 2000ms | Configurable (1-3s recommended) |
| Stop/save file | 50-100ms | File system write |
| Upload to API | 200-500ms | Depends on network/file size |
| Transcription | 200-600ms | Deepgram ~300ms, Gladia ~270ms |
| **Total latency** | **2.5-3.2s** | From speech to text display |

**Verdict**: Acceptable for voice diary, but not suitable for live conversations or voice commands

---

## Question 6: What about Whisper's streaming mode or other transcription APIs?

### Answer: OpenAI now offers real-time Whisper, but alternatives are better

### OpenAI Realtime API (New in 2024)

**Models**:
- `whisper-1` - Original Whisper model
- `gpt-4o-transcribe-latest` - Latest GPT-4o transcription model
- `gpt-4o-mini-transcribe` - Smaller, faster model

**Features**:
- Real-time WebSocket streaming
- Voice Activity Detection (VAD)
- Incremental transcripts (delta events)
- Server-side or semantic VAD options

**Audio requirements**: 24kHz, 16-bit mono PCM (still requires PCM!)

**Latency**: Not as competitive as Deepgram/Gladia

**Verdict**: Good option if you're already using OpenAI, but Deepgram/Gladia are more flexible

---

### Third-Party Whisper Streaming Solutions

#### 1. **whisper_streaming** (ufal/whisper_streaming)
- Open-source real-time Whisper implementation
- "Local agreement policy with self-adaptive latency"
- 3.3 seconds latency on long-form speech
- **Limitation**: Requires running Whisper model locally or on your server

#### 2. **WhisperLive** (collabora/WhisperLive)
- Nearly-live implementation of Whisper
- Supports microphone and pre-recorded files
- **Limitation**: Self-hosted solution, requires infrastructure

**Verdict**: These are for self-hosted deployments. Use managed APIs instead.

---

## Comparison Matrix: All Viable Solutions

| Solution | Expo Go Compatible | Latency | Implementation Complexity | Audio Format | Cost |
|----------|-------------------|---------|---------------------------|--------------|------|
| **Deepgram Streaming** | ✅ (with WebView) or ⚠️ (with native libs) | <300ms | Medium | Opus, WebM, AAC, MP3 | Pay-per-use |
| **Gladia Streaming** | ✅ (with WebView) or ⚠️ (with native libs) | ~270ms | Medium | Auto-detect, Opus, PCM | Pay-per-use |
| **OpenAI Realtime** | ⚠️ | Moderate | Medium | PCM only | Pay-per-use |
| **Chunked Recording (expo-audio-studio)** | ❌ (needs dev build) | 2.5-3.2s | Low | Any format | API cost only |
| **DIY Chunked (expo-audio)** | ✅ | 2.5-3.2s | Very Low | m4a, aac | API cost only |
| **AssemblyAI Batch** | ✅ | 3-5s+ | Low | m4a, aac, mp3 | Pay-per-use |
| **WebView MediaRecorder** | ⚠️ (unreliable) | Variable | High | WebM, Opus | Free (browser API) |
| **Native streaming libs** | ❌ | <500ms | High | PCM | Free (libraries) |

**Legend**:
- ✅ = Works without issues
- ⚠️ = Works with caveats
- ❌ = Requires development build

---

## Recommended Implementation Paths

### Path 1: Best User Experience (Real-Time Feel)

**Technology**: Deepgram or Gladia + Native audio streaming library

**Steps**:
1. Move to Expo development build (one-time setup)
2. Install `@siteed/expo-audio-studio`
3. Configure 1-second audio chunks (or continuous streaming)
4. Stream Opus/WebM directly to Deepgram or Gladia WebSocket
5. Display transcription with <300ms latency

**Code example**:
```javascript
import { AudioRecorder } from '@siteed/expo-audio-studio';
import { createClient } from '@deepgram/sdk';

const deepgram = createClient(DEEPGRAM_API_KEY);
const connection = deepgram.listen.live({
  encoding: 'opus',
  sample_rate: 16000,
  channels: 1,
});

const recorder = new AudioRecorder({
  sampleRate: 16000,
  channels: 1,
  encoding: 'opus',
  onAudioStream: (chunk) => {
    connection.send(chunk);
  }
});

connection.on('transcript', (data) => {
  const transcript = data.channel.alternatives[0].transcript;
  setTranscription(prev => prev + ' ' + transcript);
});

await recorder.start();
```

**Pros**:
- True real-time experience (<300ms latency)
- Professional-grade accuracy
- Handles continuous speech well

**Cons**:
- Requires development build
- More complex setup
- API costs for streaming

**Best for**: Production app with best possible UX

---

### Path 2: Quickest Implementation (Expo Go Compatible)

**Technology**: expo-audio chunked recording + AssemblyAI or Deepgram batch API

**Steps**:
1. Use expo-audio to record 2-3 second chunks
2. Save to m4a file
3. Upload to transcription API batch endpoint
4. Display results as they arrive

**Code example**:
```javascript
import { Audio } from 'expo-audio';

async function recordAndTranscribe() {
  const recording = new Audio.Recording();

  await recording.prepareToRecordAsync({
    extension: '.m4a',
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 64000,
  });

  await recording.startAsync();
  await new Promise(resolve => setTimeout(resolve, 2000)); // 2 sec chunk
  await recording.stopAndUnloadAsync();

  const uri = recording.getURI();

  // Upload to AssemblyAI or Deepgram
  const formData = new FormData();
  formData.append('audio_file', {
    uri,
    type: 'audio/m4a',
    name: 'chunk.m4a',
  });

  const response = await fetch('https://api.assemblyai.com/v2/upload', {
    method: 'POST',
    headers: { 'authorization': ASSEMBLYAI_API_KEY },
    body: formData,
  });

  const { audio_url } = await response.json();

  // Transcribe
  const transcriptResponse = await fetch('https://api.assemblyai.com/v2/transcript', {
    method: 'POST',
    headers: {
      'authorization': ASSEMBLYAI_API_KEY,
      'content-type': 'application/json',
    },
    body: JSON.stringify({ audio_url }),
  });

  // Poll for result...
}
```

**Pros**:
- Works in Expo Go
- Simple implementation
- No native build required

**Cons**:
- 2.5-3.2s perceived latency
- Gaps between chunks
- More API calls (per chunk)

**Best for**: MVP, testing, or when Expo Go compatibility is required

---

### Path 3: Hybrid Approach (Progressive Enhancement)

**Technology**: Start with chunked recording, migrate to streaming later

**Strategy**:
1. Launch with chunked recording (Path 2) for speed
2. Gather user feedback on latency
3. If users want faster transcription, migrate to Path 1
4. Use feature flags to A/B test both approaches

**Best for**: Agile development with iterative improvement

---

## Final Recommendations

### For Your Voice Diary App Specifically:

**Immediate Solution** (This week):
- Use **Deepgram** or **Gladia** with **chunked recording**
- Record 2-second chunks using expo-audio
- Upload m4a files to Deepgram batch API
- Display transcription with ~3s delay
- **Why**: Fastest to implement, works in Expo Go, acceptable UX for diary use case

**Future Enhancement** (Next sprint):
- Move to development build
- Install `@siteed/expo-audio-studio`
- Implement true streaming to Deepgram/Gladia WebSocket
- Reduce latency to <300ms
- **Why**: Better UX, more professional, worth the migration effort

---

## Key Takeaways

1. ✅ **You don't need PCM!** Deepgram and Gladia accept Opus/WebM/AAC formats
2. ✅ **Chunked recording works** - acceptable latency for voice diary (~3s)
3. ✅ **expo-audio alone can work** - no native build needed for MVP
4. ⚠️ **WebView approach is unreliable** - avoid for production
5. ❌ **Expo Go limits real-time streaming** - plan migration to dev build
6. 🎯 **Deepgram or Gladia are best APIs** - flexible formats, low latency, good pricing

---

## Implementation Priority

**Week 1**:
- Set up Deepgram or Gladia account
- Implement chunked recording with expo-audio
- Test upload → transcribe → display flow
- Measure actual latency

**Week 2**:
- Optimize chunk size (test 1s, 2s, 3s intervals)
- Add error handling and retry logic
- Implement offline queueing
- Polish UX around delays

**Week 3+**:
- Evaluate user feedback on latency
- If needed, migrate to development build
- Implement true streaming with expo-audio-studio
- A/B test latency improvements

---

## Sources

### Expo Audio Streaming
- [GitHub: mykin-ai/expo-audio-stream](https://github.com/mykin-ai/expo-audio-stream)
- [GitHub: deeeed/expo-audio-stream](https://github.com/deeeed/expo-audio-stream)
- [@siteed/expo-audio-studio - npm](https://www.npmjs.com/package/@siteed/expo-audio-studio)
- [GitHub: vLaD1m1r99/expo-stream-audio](https://github.com/vLaD1m1r99/expo-stream-audio)
- [expo-audio Documentation](https://docs.expo.dev/versions/latest/sdk/audio/)
- [Real-time audio processing with Expo and native code](https://expo.dev/blog/real-time-audio-processing-with-expo-and-native-code)

### Transcription APIs
- [AssemblyAI: Best audio file formats for speech-to-text](https://www.assemblyai.com/blog/best-audio-file-formats-for-speech-to-text)
- [AssemblyAI: Supported file types](https://www.assemblyai.com/docs/faq/what-audio-and-video-file-types-are-supported-by-your-api)
- [Deepgram: Supported Audio Formats](https://developers.deepgram.com/docs/supported-audio-formats)
- [Deepgram: Determining Your Audio Format for Live Streaming](https://developers.deepgram.com/docs/determining-your-audio-format-for-live-streaming-audio)
- [Gladia: Real-Time Transcription API](https://www.gladia.io/product/real-time)
- [Gladia: STT API Benchmarks](https://www.gladia.io/blog/stt-api-benchmarks)
- [OpenAI: Realtime transcription](https://platform.openai.com/docs/guides/realtime-transcription)
- [Amazon Transcribe: Streaming](https://docs.aws.amazon.com/transcribe/latest/dg/streaming.html)

### WebView Solutions
- [GitHub: dividenconquer/expo-bridge](https://github.com/dividenconquer/expo-bridge)
- [GitHub: gronxb/webview-bridge](https://github.com/gronxb/webview-bridge)
- [GitHub: react-native-webview issue #2201](https://github.com/react-native-webview/react-native-webview/issues/2201)
- [MDN: MediaRecorder API](https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder)

### Whisper Streaming
- [GitHub: ufal/whisper_streaming](https://github.com/ufal/whisper_streaming)
- [GitHub: collabora/WhisperLive](https://github.com/collabora/WhisperLive)
- [OpenAI Whisper discussions on streaming](https://github.com/openai/whisper/discussions/2)

### General Resources
- [The Best Speech-to-Text API Services in 2024](https://www.transcribetube.com/blog/speech-to-text-api)
- [Top 10 Best Speech-to-Text APIs for Real-Time Transcription](https://reverieinc.com/blog/best-speech-to-text-apis/)

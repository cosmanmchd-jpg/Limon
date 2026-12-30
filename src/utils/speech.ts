// Expressive Gemini TTS parrot voice playback with subtle real-time Web Audio formant EQ
// (cuts deep human chest rumble and adds crisp talking-parrot brightness — zero robotic beeps).

export type TtsMood = 'gift' | 'roast' | 'join' | 'talk';

let sharedAudioCtx: AudioContext | null = null;
let currentSource: AudioBufferSourceNode | null = null;
let currentAbort: AbortController | null = null;
let currentFallbackTimer: number | null = null;

// Client-side decoded ArrayBuffer cache for instant replays
const clientCache = new Map<string, ArrayBuffer>();
const MAX_CLIENT_CACHE = 40;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = window.atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export function estimateReadingMs(text: string, rate = 1.05): number {
  const charsPerSec = 13.5 * Math.max(0.8, rate * 0.94);
  const ms = Math.round((text.length / charsPerSec) * 1000) + 750;
  return Math.max(2000, Math.min(ms, 7000));
}

export function cancelSpeech(): void {
  if (currentAbort) {
    currentAbort.abort();
    currentAbort = null;
  }
  if (currentSource) {
    try {
      currentSource.onended = null;
      currentSource.stop();
      currentSource.disconnect();
    } catch {
      // Ignore if already stopped
    }
    currentSource = null;
  }
  if (currentFallbackTimer !== null) {
    window.clearTimeout(currentFallbackTimer);
    currentFallbackTimer = null;
  }
}

export interface SpeakOptions {
  text: string;
  mood: TtsMood;
  enabled: boolean;
  pitch: number; // ~1.0 neutral, 1.2–1.5 bright talking parrot
  rate: number; // playback speed multiplier
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

export function speakParrot({
  text,
  mood,
  enabled,
  pitch,
  rate,
  onStart,
  onEnd,
  onError,
}: SpeakOptions): () => void {
  cancelSpeech();
  const fallbackMs = estimateReadingMs(text, rate);
  let finished = false;

  const done = () => {
    if (finished) return;
    finished = true;
    if (currentFallbackTimer !== null) {
      window.clearTimeout(currentFallbackTimer);
      currentFallbackTimer = null;
    }
    currentSource = null;
    onEnd?.();
  };

  if (!enabled) {
    onStart?.();
    currentFallbackTimer = window.setTimeout(done, fallbackMs);
    return () => {
      finished = true;
      cancelSpeech();
    };
  }

  const controller = new AbortController();
  currentAbort = controller;
  const cacheKey = `${mood}::${text.trim().toLocaleLowerCase('tr-TR')}`;

  const playBuffer = async (rawBuffer: ArrayBuffer) => {
    if (finished || controller.signal.aborted) return;

    const ctx = getAudioContext();
    if (!ctx) {
      onStart?.();
      currentFallbackTimer = window.setTimeout(done, fallbackMs);
      return;
    }

    // Clone buffer because decodeAudioData detaches its input ArrayBuffer
    const decoded = await ctx.decodeAudioData(rawBuffer.slice(0));
    if (finished || controller.signal.aborted) return;

    const source = ctx.createBufferSource();
    source.buffer = decoded;

    // Gentle real-time parrot vocal shaping:
    // 1) Playback rate + subtle pitch detune (gives natural bird register without chipmunk garble)
    const safeRate = Math.max(0.8, Math.min(1.45, rate));
    source.playbackRate.value = safeRate;
    source.detune.value = (pitch - 1.0) * 520;

    // 2) High-pass filter cuts deep human chest resonance
    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 185;
    highpass.Q.value = 0.7;

    // 3) Mid-high peaking boost mimics bright beak/throat parrot presence
    const beakPeak = ctx.createBiquadFilter();
    beakPeak.type = 'peaking';
    beakPeak.frequency.value = 2250;
    beakPeak.Q.value = 1.3;
    beakPeak.gain.value = 3.6;

    // 4) Soft air shelf for crisp live-stream clarity
    const airShelf = ctx.createBiquadFilter();
    airShelf.type = 'highshelf';
    airShelf.frequency.value = 4200;
    airShelf.gain.value = 1.8;

    const gain = ctx.createGain();
    gain.gain.value = 1.0;

    source.connect(highpass);
    highpass.connect(beakPeak);
    beakPeak.connect(airShelf);
    airShelf.connect(gain);
    gain.connect(ctx.destination);

    currentSource = source;
    onStart?.();

    source.onended = () => {
      if (currentSource === source) {
        done();
      }
    };

    const effectiveDurationMs = Math.ceil((decoded.duration / safeRate) * 1000) + 600;
    currentFallbackTimer = window.setTimeout(done, effectiveDurationMs);
    source.start(0);
  };

  const run = async () => {
    try {
      const cached = clientCache.get(cacheKey);
      if (cached) {
        await playBuffer(cached);
        return;
      }

      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, mood }),
        signal: controller.signal,
      });

      const payload = (await response.json().catch(() => ({}))) as {
        audioBase64?: string;
        error?: string;
      };

      if (!response.ok || !payload.audioBase64) {
        throw new Error(payload.error || 'Papağan sesi üretilemedi.');
      }

      if (finished || controller.signal.aborted) return;

      const wavBuffer = base64ToArrayBuffer(payload.audioBase64);
      if (clientCache.size >= MAX_CLIENT_CACHE) {
        const oldest = clientCache.keys().next().value;
        if (oldest) clientCache.delete(oldest);
      }
      clientCache.set(cacheKey, wavBuffer);

      await playBuffer(wavBuffer);
    } catch (err) {
      if (controller.signal.aborted || finished) return;
      const message = err instanceof Error ? err.message : 'Ses yüklenemedi.';
      onError?.(message);
      // Still animate the speech bubble/video for the reading duration so the UI never freezes
      currentFallbackTimer = window.setTimeout(done, fallbackMs);
    } finally {
      if (currentAbort === controller) {
        currentAbort = null;
      }
    }
  };

  void run();

  return () => {
    finished = true;
    cancelSpeech();
  };
}

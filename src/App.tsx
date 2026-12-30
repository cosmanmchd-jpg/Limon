import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import {
  DEFAULT_PARROT_IMAGES,
  NaneParrot,
  type ParrotImageSlots,
  type VideoSegmentKey,
} from './components/NaneParrot';
import { SimulationPanel } from './components/SimulationPanel';
import {
  IGNORE_TOASTS,
  POKE_LINES,
  TURKISH_VIEWERS,
  WELCOME_LINES,
  evaluateChatMessage,
  formatTimeTR,
  pickRandom,
  type ChatEntry,
  type GiftDefinition,
  type ParrotState,
  type ResponseMood,
} from './data/naneData';
import { cancelSpeech, speakParrot, type TtsMood } from './utils/speech';

const INITIAL_LINE =
  'Yayın açıldı gençler, boş yapmadan sohbete geçelim. Kesenin ağzı açıksa tabii daha güzel olur.';

// Duration (ms) for brief gift wing-flap before returning automatically to closed-wing posture
const GIFT_FLAP_DURATION_MS = 1000;

const SEGMENT_BUTTONS: {
  key: Exclude<VideoSegmentKey, 'idle'> | 'idle';
  state: ParrotState;
  mood: ResponseMood;
  label: string;
  sampleLine: string;
}[] = [
  {
    key: 'idle',
    state: 'idle',
    mood: 'Boşta',
    label: 'Sakin',
    sampleLine: 'Tünekteyim, sessiz sessiz sizi süzüyorum.',
  },
  {
    key: 'talk',
    state: 'talk',
    mood: 'Sohbet',
    label: 'Konuş',
    sampleLine: 'Yazın bakalım, sustukça canım sıkılıyor!',
  },
  {
    key: 'head_shake',
    state: 'head_shake',
    mood: 'Laf Soktu',
    label: 'Laf Sok',
    sampleLine: 'Boş yapma şimdi, tepemin tüyünü attırma!',
  },
];

export default function App() {
  const [parrotState, setParrotState] = useState<ParrotState>('idle');
  const [segment, setSegment] = useState<VideoSegmentKey>('idle');
  const [speechText, setSpeechText] = useState<string>(INITIAL_LINE);
  const [mood, setMood] = useState<ResponseMood>('Boşta');
  const [bubbleKey, setBubbleKey] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [pitch, setPitch] = useState(1.28);
  const [rate, setRate] = useState(1.04);
  const [viewerCount, setViewerCount] = useState(142);
  const [giftCount, setGiftCount] = useState(0);

  const [images, setImages] = useState<ParrotImageSlots>(DEFAULT_PARROT_IMAGES);
  const [hasCustomImages, setHasCustomImages] = useState(false);
  const customUrlsRef = useRef<Partial<ParrotImageSlots>>({});

  const [ignoreToast, setIgnoreToast] = useState<{ key: number; text: string } | null>(null);
  const [messages, setMessages] = useState<ChatEntry[]>([
    {
      id: 'init-1',
      type: 'nane',
      user: 'Nane',
      text: INITIAL_LINE,
      time: formatTimeTR(),
    },
  ]);

  const stopSpeechRef = useRef<(() => void) | null>(null);
  const flapTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastViewerRef = useRef<string | undefined>(undefined);
  const lastLineRef = useRef<string>(INITIAL_LINE);
  const soundEnabledRef = useRef(soundEnabled);
  const pitchRef = useRef(pitch);
  const rateRef = useRef(rate);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
    if (!soundEnabled) {
      cancelSpeech();
      setIsSpeaking(false);
    }
  }, [soundEnabled]);

  useEffect(() => {
    pitchRef.current = pitch;
  }, [pitch]);

  useEffect(() => {
    rateRef.current = rate;
  }, [rate]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }
    return () => {
      stopSpeechRef.current?.();
      if (flapTimerRef.current !== null) window.clearTimeout(flapTimerRef.current);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      cancelSpeech();
      Object.values(customUrlsRef.current).forEach((url) => {
        if (url) URL.revokeObjectURL(url);
      });
    };
  }, []);

  const clearPendingTimers = useCallback(() => {
    stopSpeechRef.current?.();
    stopSpeechRef.current = null;
    if (flapTimerRef.current !== null) {
      window.clearTimeout(flapTimerRef.current);
      flapTimerRef.current = null;
    }
  }, []);

  const pushMessage = useCallback((entry: Omit<ChatEntry, 'id' | 'time'>) => {
    const full: ChatEntry = {
      ...entry,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      time: formatTimeTR(),
    };
    setMessages((prev) => [...prev.slice(-49), full]);
  }, []);

  const showNotice = useCallback((text: string) => {
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    setIgnoreToast({ key: Date.now(), text });
    toastTimerRef.current = window.setTimeout(() => {
      setIgnoreToast(null);
    }, 2600);
  }, []);

  const showIgnoreNotice = useCallback(() => {
    showNotice(pickRandom(IGNORE_TOASTS));
  }, [showNotice]);

  const triggerSpeech = useCallback(
    (
      text: string,
      targetState: ParrotState,
      targetMood: ResponseMood,
      options?: { isGift?: boolean; segment?: VideoSegmentKey; addChatEntry?: boolean }
    ) => {
      clearPendingTimers();
      setSpeechText(text);
      setMood(targetMood);
      setBubbleKey((k) => k + 1);
      setParrotState(options?.isGift ? 'flap' : targetState);
      setSegment(
        options?.segment ??
          (targetState === 'head_shake' ? 'head_shake' : targetState === 'idle' ? 'idle' : 'talk')
      );
      setIsSpeaking(true);
      lastLineRef.current = text;

      if (options?.addChatEntry) {
        pushMessage({
          type: 'nane',
          user: 'Nane',
          text,
        });
      }

      // Wing rule: open wings ONLY for a brief 1.0s burst on gifts, then close automatically!
      if (options?.isGift) {
        flapTimerRef.current = window.setTimeout(() => {
          setParrotState((current) => (current === 'flap' ? 'talk' : current));
          setSegment('talk');
        }, GIFT_FLAP_DURATION_MS);
      }

      const ttsMood: TtsMood = options?.isGift
        ? 'gift'
        : targetMood === 'Laf Soktu' || targetMood === 'Dokunma'
          ? 'roast'
          : targetMood === 'Hoş Geldin'
            ? 'join'
            : 'talk';

      stopSpeechRef.current = speakParrot({
        text,
        mood: ttsMood,
        enabled: soundEnabledRef.current,
        pitch: pitchRef.current,
        rate: rateRef.current,
        onError: (msg) => {
          showNotice(msg);
        },
        onEnd: () => {
          if (flapTimerRef.current !== null) {
            window.clearTimeout(flapTimerRef.current);
            flapTimerRef.current = null;
          }
          setIsSpeaking(false);
          setParrotState('idle');
          setSegment('idle');
          setMood('Boşta');
        },
      });
    },
    [clearPendingTimers, pushMessage, showNotice]
  );

  const handleNewViewer = useCallback(() => {
    const viewer = pickRandom(TURKISH_VIEWERS, lastViewerRef.current);
    lastViewerRef.current = viewer;
    setViewerCount((c) => c + 1);

    pushMessage({
      type: 'join',
      user: viewer,
      text: 'yayına katıldı',
    });

    const line = pickRandom(WELCOME_LINES)(viewer);
    triggerSpeech(line, 'talk', 'Hoş Geldin', { segment: 'join', addChatEntry: true });
  }, [pushMessage, triggerSpeech]);

  const handleSendGift = useCallback(
    (username: string, gift: GiftDefinition) => {
      // Priority interrupt: immediately celebrate with short 1.0s wing flap, then return to closed wings
      setGiftCount((c) => c + 1);

      pushMessage({
        type: 'gift',
        user: username,
        text: gift.name,
        giftName: gift.name,
      });

      const line = pickRandom(gift.lines)(username);
      triggerSpeech(line, 'flap', 'Hediye Coşkusu', {
        isGift: true,
        addChatEntry: true,
      });
    },
    [pushMessage, triggerSpeech]
  );

  const handleSendChat = useCallback(
    (username: string, text: string) => {
      const result = evaluateChatMessage(username, text);

      if (!result.reply || !result.text) {
        pushMessage({
          type: 'message',
          user: username,
          text,
          naneAction: 'ignored',
        });
        showIgnoreNotice();
        return;
      }

      pushMessage({
        type: 'message',
        user: username,
        text,
        naneAction: 'replied',
      });

      triggerSpeech(result.text, result.state ?? 'head_shake', result.mood ?? 'Laf Soktu', {
        addChatEntry: true,
      });
    },
    [pushMessage, showIgnoreNotice, triggerSpeech]
  );

  const handlePoke = useCallback(() => {
    const line = pickRandom(POKE_LINES, lastLineRef.current);
    triggerSpeech(line, 'head_shake', 'Dokunma', { addChatEntry: false });
  }, [triggerSpeech]);

  const handleSegmentButton = useCallback(
    (item: (typeof SEGMENT_BUTTONS)[number]) => {
      if (item.key === 'idle') {
        clearPendingTimers();
        setIsSpeaking(false);
        setParrotState('idle');
        setSegment('idle');
        setMood('Boşta');
        setSpeechText(item.sampleLine);
        setBubbleKey((k) => k + 1);
        return;
      }
      triggerSpeech(item.sampleLine, item.state, item.mood, {
        segment: item.key,
        addChatEntry: false,
      });
    },
    [clearPendingTimers, triggerSpeech]
  );

  const handleUploadImage = useCallback((slot: keyof ParrotImageSlots, file: File) => {
    const oldUrl = customUrlsRef.current[slot];
    if (oldUrl) URL.revokeObjectURL(oldUrl);
    const nextUrl = URL.createObjectURL(file);
    customUrlsRef.current[slot] = nextUrl;
    setImages((prev) => ({ ...prev, [slot]: nextUrl }));
    if (slot === 'normal' || slot === 'talk') {
      setHasCustomImages(true);
    }
  }, []);

  const handleResetImages = useCallback(() => {
    Object.values(customUrlsRef.current).forEach((url) => {
      if (url) URL.revokeObjectURL(url);
    });
    customUrlsRef.current = {};
    setImages(DEFAULT_PARROT_IMAGES);
    setHasCustomImages(false);
  }, []);

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#0c0f0e] text-[#edf3ef] lg:h-screen lg:flex-row lg:overflow-hidden">
      {/* Main Broadcast Stage */}
      <main
        className={`relative flex flex-1 flex-col transition-colors duration-300 ${
          parrotState === 'flap' ? 'nane-stage-gift' : 'nane-stage'
        }`}
      >
        {/* Clean Minimal Header */}
        <header className="flex items-center justify-between gap-6 border-b border-[rgba(232,244,236,0.07)] px-6 py-4 lg:px-8">
          <div className="flex items-baseline gap-4">
            <h1 className="font-display text-xl font-bold tracking-tight text-[#edf3ef] whitespace-nowrap shrink-0">
              Nane
            </h1>
            <div className="hidden items-center gap-2 text-xs text-[#889b90] sm:flex whitespace-nowrap">
              <span className="tabular-nums">{viewerCount} izleyici</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{giftCount} hediye</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            aria-pressed={soundEnabled}
            className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              soundEnabled
                ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
                : 'border-[rgba(232,244,236,0.12)] bg-[#141a17] text-[#98a99f] hover:text-[#edf3ef]'
            }`}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            {soundEnabled ? 'Ses Açık' : 'Ses Kapalı'}
          </button>
        </header>

        {/* Center Stage */}
        <section
          aria-label="Nane sahnesi"
          className="relative flex flex-1 flex-col items-center justify-center px-6 py-8"
        >
          {/* Speech Bubble */}
          <div className="relative z-10 mb-4 w-full max-w-[520px]">
            <div
              key={bubbleKey}
              className={`anim-bubble-in relative rounded-2xl border px-6 py-4 text-center shadow-[0_14px_32px_rgba(0,0,0,0.38)] transition-colors ${
                parrotState === 'flap'
                  ? 'border-amber-400/35 bg-[#1b1810]'
                  : 'border-[rgba(232,244,236,0.1)] bg-[#141a17]'
              }`}
            >
              <div className="mb-1.5 flex items-center justify-center gap-2 text-xs">
                <span className={parrotState === 'flap' ? 'text-amber-300' : 'text-emerald-400'}>
                  {mood}
                </span>
                {isSpeaking && (
                  <span className="inline-flex h-3 items-end gap-0.5" aria-hidden="true">
                    <span className="anim-sound-bar h-3 w-0.5 rounded-full bg-emerald-400" />
                    <span
                      className="anim-sound-bar h-3 w-0.5 rounded-full bg-emerald-400"
                      style={{ animationDelay: '0.15s' }}
                    />
                    <span
                      className="anim-sound-bar h-3 w-0.5 rounded-full bg-emerald-400"
                      style={{ animationDelay: '0.3s' }}
                    />
                  </span>
                )}
              </div>

              <p className="font-display text-lg font-medium leading-snug text-[#f0f6f2] sm:text-xl text-balance">
                &ldquo;{speechText}&rdquo;
              </p>

              <span
                aria-hidden="true"
                className={`absolute -bottom-2 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 border-b border-r ${
                  parrotState === 'flap'
                    ? 'border-amber-400/35 bg-[#1b1810]'
                    : 'border-[rgba(232,244,236,0.1)] bg-[#141a17]'
                }`}
              />
            </div>
          </div>

          {/* Nane Stage Portrait (matches vertical reference video cleanly) */}
          <div className="relative z-0 h-[350px] w-[228px] sm:h-[430px] sm:w-[270px] lg:h-[470px] lg:w-[290px]">
            <NaneParrot
              state={parrotState}
              segment={segment}
              isSpeaking={isSpeaking}
              images={images}
              useReferenceVideo={!hasCustomImages}
              onPoke={handlePoke}
            />
          </div>

          {/* Compact direct segment buttons inspired by reference */}
          <div
            className="mt-4 flex items-center gap-2"
            role="group"
            aria-label="Sahne hareketleri"
          >
            {SEGMENT_BUTTONS.map((btn) => {
              const active = parrotState !== 'flap' && segment === btn.key;
              return (
                <button
                  key={btn.key}
                  type="button"
                  onClick={() => handleSegmentButton(btn)}
                  className={`h-9 rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#ffd23f] text-[#0f1c12]'
                      : 'bg-[#161e19] text-[#b9cabe] hover:bg-[#1f2a23] hover:text-[#edf3ef]'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>

          {/* Ignore Toast */}
          {ignoreToast && (
            <div
              key={ignoreToast.key}
              role="status"
              aria-live="polite"
              className="anim-toast-in pointer-events-none absolute bottom-6 right-6 z-20 rounded-lg border border-[rgba(232,244,236,0.1)] bg-[#161c19] px-4 py-2 text-xs text-[#bccbc2] shadow-lg"
            >
              {ignoreToast.text}
            </div>
          )}
        </section>
      </main>

      {/* Clean Right Control Panel */}
      <SimulationPanel
        messages={messages}
        pitch={pitch}
        rate={rate}
        hasCustomImages={hasCustomImages}
        onPitchChange={setPitch}
        onRateChange={setRate}
        onUploadImage={handleUploadImage}
        onResetImages={handleResetImages}
        onNewViewer={handleNewViewer}
        onSendGift={handleSendGift}
        onSendChat={handleSendChat}
      />
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import type { ParrotState } from '../data/naneData';

export interface ParrotImageSlots {
  normal: string;
  talk: string;
  flap: string;
}

export type VideoSegmentKey = 'idle' | 'join' | 'talk' | 'head_shake';

export const REFERENCE_PARROT_VIDEO =
  '/assets/aistudio/Ads_z_2026-12-30_12.56.35_68cae977.mp4';

// [başlangıç, bitiş] saniye — referans videonun karelerine göre (kanatlar her zaman kapalı)
export const VIDEO_SEGMENTS: Record<VideoSegmentKey, [number, number]> = {
  idle: [0.85, 2.1], // sakin duruş, doğal bakış (00:01–00:02)
  join: [0.0, 2.4], // hoş geldin selamı (00:00 açık gaga → 00:02 dikkatli bakış)
  talk: [5.75, 8.35], // doğal konuşma ritmi (00:06–00:08)
  head_shake: [8.05, 9.95], // alaycı baş eğme ve laf sokma (00:08–00:09)
};

export const DEFAULT_PARROT_IMAGES: ParrotImageSlots = {
  normal: '/src/assets/images/nane_parrot_idle_1798588439565.jpg',
  talk: '/src/assets/images/nane_parrot_talk_1798588441241.jpg',
  flap: '/src/assets/images/nane_parrot_flap_1798588440726.jpg',
};

interface NaneParrotProps {
  state: ParrotState;
  segment: VideoSegmentKey;
  isSpeaking: boolean;
  images: ParrotImageSlots;
  useReferenceVideo: boolean;
  onPoke: () => void;
}

export function NaneParrot({
  state,
  segment,
  isSpeaking,
  images,
  useReferenceVideo,
  onPoke,
}: NaneParrotProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const segRef = useRef<VideoSegmentKey>(segment);
  const speakingRef = useRef<boolean>(isSpeaking);
  const [videoFailed, setVideoFailed] = useState(false);
  const [imgFailedSrc, setImgFailedSrc] = useState<string | null>(null);

  const showVideo = useReferenceVideo && !videoFailed && state !== 'flap';

  useEffect(() => {
    speakingRef.current = isSpeaking;
  }, [isSpeaking]);

  // Switch active segment cleanly just like the reference requestAnimationFrame controller
  useEffect(() => {
    segRef.current = segment;
    const video = videoRef.current;
    if (!video || !useReferenceVideo || videoFailed) return;

    video.muted = true;
    video.volume = 0;

    if (state === 'flap') {
      video.pause();
      return;
    }

    const [start, end] = VIDEO_SEGMENTS[segment];
    if (video.readyState >= 1) {
      if (video.currentTime < start || video.currentTime >= end) {
        try {
          video.currentTime = start;
        } catch {
          // Ignore seek errors before ready
        }
      }
      video.playbackRate = segment === 'head_shake' ? 1.12 : segment === 'idle' ? 0.92 : 1.0;
      video.play().catch(() => {});
    }
  }, [segment, state, useReferenceVideo, videoFailed]);

  // Smooth requestAnimationFrame segment loop (inspired by Lafazan Limon reference)
  useEffect(() => {
    if (!useReferenceVideo || videoFailed) return;
    let rafId = 0;

    const tick = () => {
      const video = videoRef.current;
      if (video && video.readyState > 1 && state !== 'flap') {
        const currentSeg = segRef.current;
        const [start, end] = VIDEO_SEGMENTS[currentSeg];

        if (video.currentTime >= end || video.ended) {
          // Continue looping the active talk/roast segment only while still speaking;
          // otherwise fall straight back into the calm idle segment.
          const nextSeg: VideoSegmentKey =
            currentSeg !== 'idle' && speakingRef.current ? currentSeg : 'idle';
          segRef.current = nextSeg;
          const [nextStart] = VIDEO_SEGMENTS[nextSeg];
          try {
            video.currentTime = nextStart;
          } catch {
            // Ignore
          }
          video.playbackRate =
            nextSeg === 'head_shake' ? 1.12 : nextSeg === 'idle' ? 0.92 : 1.0;
          video.play().catch(() => {});
        } else if (video.currentTime < start - 0.15) {
          try {
            video.currentTime = start;
          } catch {
            // Ignore
          }
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [useReferenceVideo, videoFailed, state]);

  // Strict wing rule: open wings ONLY for the brief 1.0s gift flap image
  const activeImgSrc =
    state === 'flap'
      ? images.flap
      : state === 'talk' || state === 'head_shake'
        ? images.talk
        : images.normal;

  const altText =
    state === 'flap'
      ? 'Nane papağanı (kanatlar açık, hediye tepkisi)'
      : state === 'talk' || state === 'head_shake'
        ? 'Nane papağanı (kanatlar kapalı, konuşma)'
        : 'Nane papağanı (kanatlar kapalı, sakin duruş)';

  // Minimal hop only on 1.0s gift flap; video itself carries authentic head/beak motion
  const motionClass =
    state === 'flap'
      ? 'anim-parrot-flap'
      : showVideo
        ? ''
        : state === 'head_shake'
          ? 'anim-parrot-shake'
          : state === 'talk'
            ? 'anim-parrot-talk'
            : 'anim-parrot-idle';

  const isCustomOrPng =
    activeImgSrc.startsWith('blob:') || activeImgSrc.toLowerCase().endsWith('.png');
  const hasImgError = imgFailedSrc === activeImgSrc;

  return (
    <button
      type="button"
      onClick={onPoke}
      aria-label="Nane papağana tıkla"
      title="Nane'ye sataşmak için tıkla"
      className="relative block h-full w-full cursor-pointer select-none overflow-hidden rounded-2xl border border-[rgba(232,244,236,0.1)] bg-[#0c0f0e] shadow-[0_24px_48px_rgba(0,0,0,0.52)] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 focus-visible:ring-offset-4 focus-visible:ring-offset-[#0c0f0e]"
    >
      <div className={`relative h-full w-full ${motionClass}`}>
        {useReferenceVideo && !videoFailed && (
          <video
            ref={videoRef}
            src={REFERENCE_PARROT_VIDEO}
            muted
            playsInline
            autoPlay
            preload="auto"
            aria-label="Nane papağanı canlı video sahnesi"
            onLoadedMetadata={() => {
              const v = videoRef.current;
              if (!v) return;
              v.muted = true;
              v.volume = 0;
              const [start] = VIDEO_SEGMENTS[segRef.current];
              try {
                v.currentTime = start;
              } catch {
                // Ignore
              }
              v.play().catch(() => {});
            }}
            onError={() => setVideoFailed(true)}
            className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-200 ${
              showVideo ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        {!showVideo && (
          hasImgError ? (
            <div className="flex h-full w-full flex-col items-center justify-center bg-[#141a17] p-6 text-center">
              <span className="font-display text-2xl font-semibold text-emerald-300">
                Nane
              </span>
              <span className="mt-1 text-xs text-[#8ea196]">Görsel yüklenemedi</span>
            </div>
          ) : (
            <img
              src={activeImgSrc}
              alt={altText}
              referrerPolicy="no-referrer"
              draggable={false}
              onError={() => setImgFailedSrc(activeImgSrc)}
              className={`h-full w-full transition-opacity duration-150 ${
                state === 'flap'
                  ? 'object-contain bg-[#0c0f0e] p-2'
                  : isCustomOrPng
                    ? 'object-contain p-2'
                    : 'object-contain nane-image-mask'
              }`}
            />
          )
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0c0f0e]/60 to-transparent"
        />
      </div>
    </button>
  );
}

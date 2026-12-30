import { useEffect, useRef, useState } from 'react';
import {
  ImagePlus,
  RotateCcw,
  Send,
  SlidersHorizontal,
  UserPlus,
} from 'lucide-react';
import {
  GIFTS,
  TURKISH_VIEWERS,
  pickRandom,
  type ChatEntry,
  type GiftDefinition,
} from '../data/naneData';
import type { ParrotImageSlots } from './NaneParrot';

interface SimulationPanelProps {
  messages: ChatEntry[];
  pitch: number;
  rate: number;
  hasCustomImages: boolean;
  onPitchChange: (value: number) => void;
  onRateChange: (value: number) => void;
  onUploadImage: (slot: keyof ParrotImageSlots, file: File) => void;
  onResetImages: () => void;
  onNewViewer: () => void;
  onSendGift: (username: string, gift: GiftDefinition) => void;
  onSendChat: (username: string, text: string) => void;
}

const IMAGE_SLOT_LABELS: { key: keyof ParrotImageSlots; filename: string }[] = [
  { key: 'normal', filename: 'normal.png' },
  { key: 'talk', filename: 'talk.png' },
  { key: 'flap', filename: 'flap.png' },
];

export function SimulationPanel({
  messages,
  pitch,
  rate,
  hasCustomImages,
  onPitchChange,
  onRateChange,
  onUploadImage,
  onResetImages,
  onNewViewer,
  onSendGift,
  onSendChat,
}: SimulationPanelProps) {
  const [giftUser, setGiftUser] = useState('Ayşe');
  const [selectedGiftId, setSelectedGiftId] = useState<string>('aslan');
  const [chatUser, setChatUser] = useState('Mert');
  const [chatText, setChatText] = useState('');
  const [settingsTab, setSettingsTab] = useState<'none' | 'voice' | 'images'>('none');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  const selectedGift = GIFTS.find((g) => g.id === selectedGiftId) ?? GIFTS[0];

  const handleGiftSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const sender = giftUser.trim() || pickRandom(TURKISH_VIEWERS);
    onSendGift(sender, selectedGift);
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatText.trim();
    if (!trimmed) return;
    const sender = chatUser.trim() || pickRandom(TURKISH_VIEWERS);
    onSendChat(sender, trimmed);
    setChatText('');
  };

  return (
    <aside
      aria-label="Canlı yayın kontrol paneli"
      className="flex w-full flex-col border-t border-[rgba(232,244,236,0.08)] bg-[#131816] lg:h-full lg:w-[390px] lg:shrink-0 lg:border-l lg:border-t-0"
    >
      {/* Top: Viewer & Gift Controls */}
      <div className="shrink-0 space-y-4 border-b border-[rgba(232,244,236,0.08)] p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-sm font-semibold text-[#edf3ef]">
            Test Paneli
          </h2>
          <button
            type="button"
            onClick={onNewViewer}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1d2621] px-3 text-xs font-medium text-emerald-300 transition-colors hover:bg-[#25312b] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Yeni İzleyici Geldi
          </button>
        </div>

        {/* Minimal Gift Form */}
        <form onSubmit={handleGiftSubmit} className="space-y-2.5">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={giftUser}
              onChange={(e) => setGiftUser(e.target.value)}
              placeholder="Gönderen"
              aria-label="Hediye gönderen kullanıcı adı"
              maxLength={24}
              className="h-9 min-w-0 flex-1 rounded-lg border border-[rgba(232,244,236,0.1)] bg-[#0d110f] px-3 text-sm text-[#edf3ef] placeholder-[#687a70] focus:border-amber-400/60 focus:outline-none"
            />
            <select
              value={selectedGiftId}
              onChange={(e) => setSelectedGiftId(e.target.value)}
              aria-label="Hediye seçimi"
              className="h-9 w-28 shrink-0 rounded-lg border border-[rgba(232,244,236,0.1)] bg-[#0d110f] px-2.5 text-sm text-[#edf3ef] focus:border-amber-400/60 focus:outline-none cursor-pointer"
            >
              {GIFTS.map((gift) => (
                <option key={gift.id} value={gift.id}>
                  {gift.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="h-9 w-full rounded-lg bg-amber-500 px-4 text-xs font-semibold text-[#171206] transition-colors hover:bg-amber-400 cursor-pointer whitespace-nowrap"
          >
            Hediye Gönder ({selectedGift.name})
          </button>
        </form>

        {/* Quiet Toggle Links: Voice & Image Slots */}
        <div className="flex items-center gap-4 pt-1 text-xs">
          <button
            type="button"
            onClick={() => setSettingsTab((t) => (t === 'voice' ? 'none' : 'voice'))}
            className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              settingsTab === 'voice' ? 'text-emerald-300 font-medium' : 'text-[#8ea196] hover:text-[#edf3ef]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Ses Ayarları
          </button>
          <button
            type="button"
            onClick={() => setSettingsTab((t) => (t === 'images' ? 'none' : 'images'))}
            className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              settingsTab === 'images' ? 'text-emerald-300 font-medium' : 'text-[#8ea196] hover:text-[#edf3ef]'
            }`}
          >
            <ImagePlus className="h-3.5 w-3.5" />
            Görselleri Değiştir
          </button>
        </div>

        {/* Collapsible Voice Sliders (Pitch & Rate only) */}
        {settingsTab === 'voice' && (
          <div className="space-y-3 border-t border-[rgba(232,244,236,0.07)] pt-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="pitch-slider" className="text-[#a7b8ae]">
                  Ses İnceliği
                </label>
                <span className="tabular-nums text-emerald-300">{pitch.toFixed(2)}</span>
              </div>
              <input
                id="pitch-slider"
                type="range"
                min={0.8}
                max={1.8}
                step={0.05}
                value={pitch}
                onChange={(e) => onPitchChange(parseFloat(e.target.value))}
                className="nane-slider w-full cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="rate-slider" className="text-[#a7b8ae]">
                  Hız
                </label>
                <span className="tabular-nums text-emerald-300">{rate.toFixed(2)}x</span>
              </div>
              <input
                id="rate-slider"
                type="range"
                min={0.8}
                max={1.4}
                step={0.05}
                value={rate}
                onChange={(e) => onRateChange(parseFloat(e.target.value))}
                className="nane-slider w-full cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* Collapsible Custom PNG/Image Upload Slots */}
        {settingsTab === 'images' && (
          <div className="space-y-2.5 border-t border-[rgba(232,244,236,0.07)] pt-3">
            <div className="grid grid-cols-3 gap-2">
              {IMAGE_SLOT_LABELS.map((slot) => (
                <label
                  key={slot.key}
                  className="flex h-9 cursor-pointer items-center justify-center rounded-lg border border-[rgba(232,244,236,0.12)] bg-[#0d110f] px-2 text-[11px] font-medium text-[#b5c6bc] transition-colors hover:border-emerald-400/50 hover:text-[#edf3ef] whitespace-nowrap"
                >
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onUploadImage(slot.key, file);
                      e.target.value = '';
                    }}
                  />
                  {slot.filename}
                </label>
              ))}
            </div>
            {hasCustomImages && (
              <button
                type="button"
                onClick={onResetImages}
                className="inline-flex items-center gap-1.5 text-[11px] text-[#8ea196] transition-colors hover:text-[#edf3ef] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Referans videoya dön
              </button>
            )}
          </div>
        )}
      </div>

      {/* Middle: Clean Scrollable Chat Stream */}
      <div className="flex min-h-[240px] flex-1 flex-col overflow-hidden lg:min-h-0">
        <div className="flex items-center justify-between border-b border-[rgba(232,244,236,0.06)] px-5 py-2.5">
          <h3 className="text-xs font-medium text-[#a7b8ae]">Sohbet</h3>
          <span className="text-[11px] text-[#6d7f75] tabular-nums">
            {messages.length} mesaj
          </span>
        </div>

        <div className="nane-scroll flex-1 space-y-2.5 overflow-y-auto px-5 py-4">
          {messages.map((entry) => {
            if (entry.type === 'join') {
              return (
                <div
                  key={entry.id}
                  className="anim-chat-in flex items-baseline justify-between gap-2 text-xs text-[#869a8f]"
                >
                  <p>
                    <span className="font-medium text-emerald-300">{entry.user}</span> yayına katıldı
                  </p>
                  <span className="shrink-0 tabular-nums text-[11px] text-[#5e7066]">
                    {entry.time}
                  </span>
                </div>
              );
            }

            if (entry.type === 'gift') {
              return (
                <div
                  key={entry.id}
                  className="anim-chat-in flex items-baseline justify-between gap-2 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-200"
                >
                  <p>
                    <span className="font-semibold text-amber-300">{entry.user}</span>{' '}
                    · {entry.giftName} gönderdi
                  </p>
                  <span className="shrink-0 tabular-nums text-[11px] text-amber-200/60">
                    {entry.time}
                  </span>
                </div>
              );
            }

            if (entry.type === 'nane') {
              return (
                <div
                  key={entry.id}
                  className="anim-chat-in rounded-lg bg-[#19221d] px-3 py-2"
                >
                  <div className="mb-0.5 flex items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold text-emerald-400">Nane</span>
                    <span className="tabular-nums text-[11px] text-[#66796e]">
                      {entry.time}
                    </span>
                  </div>
                  <p className="text-[13px] leading-relaxed text-[#e7f1eb]">
                    {entry.text}
                  </p>
                </div>
              );
            }

            return (
              <div key={entry.id} className="anim-chat-in space-y-0.5 text-[13px]">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="leading-snug text-[#d3dfd7]">
                    <span className="font-medium text-[#9ec7af]">{entry.user}:</span>{' '}
                    {entry.text}
                  </p>
                  <span className="shrink-0 tabular-nums text-[11px] text-[#5e7066]">
                    {entry.time}
                  </span>
                </div>
                {entry.naneAction === 'ignored' && (
                  <p className="text-[11px] text-[#6c7d74]">Nane umursamadı...</p>
                )}
              </div>
            );
          })}
          <div ref={chatEndRef} />
        </div>
      </div>

      {/* Bottom: Minimal Chat Input */}
      <form
        onSubmit={handleChatSubmit}
        className="shrink-0 border-t border-[rgba(232,244,236,0.08)] bg-[#101513] p-4"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={chatUser}
            onChange={(e) => setChatUser(e.target.value)}
            placeholder="İsim"
            aria-label="Sohbet kullanıcı adı"
            maxLength={22}
            className="h-10 w-24 shrink-0 rounded-lg border border-[rgba(232,244,236,0.1)] bg-[#0b0f0d] px-3 text-sm text-[#edf3ef] placeholder-[#687a70] focus:border-emerald-400/60 focus:outline-none"
          />
          <input
            type="text"
            value={chatText}
            onChange={(e) => setChatText(e.target.value)}
            placeholder="Mesaj yaz..."
            aria-label="Sohbet mesajı"
            maxLength={140}
            className="h-10 min-w-0 flex-1 rounded-lg border border-[rgba(232,244,236,0.1)] bg-[#0b0f0d] px-3 text-sm text-[#edf3ef] placeholder-[#687a70] focus:border-emerald-400/60 focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Mesaj gönder"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500 text-[#071a0e] transition-colors hover:bg-emerald-400 cursor-pointer"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </aside>
  );
}

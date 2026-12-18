import { useState } from 'react';
import { MessageSquare, Mic, Send, Volume2, VolumeX, X } from 'lucide-react';
import {
  isSpeechRecognitionSupported,
  startVoiceListening,
  SUPPORTED_LANGUAGES,
} from '../lib/speech.ts';
import type { LanguageCode, SkyChatMessage, SkyEmotion } from '../types/skillmap.ts';
import { SkyAvatar3D } from './SkyAvatar3D.tsx';

interface SkyCompanionDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  emotion: SkyEmotion;
  speaking: boolean;
  loading: boolean;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  voiceOutputEnabled: boolean;
  onToggleVoiceOutput: () => void;
  messages: SkyChatMessage[];
  onSendMessage: (text: string) => Promise<void>;
  error: string | null;
}

export function SkyCompanionDrawer({
  open,
  onOpenChange,
  emotion,
  speaking,
  loading,
  language,
  onLanguageChange,
  voiceOutputEnabled,
  onToggleVoiceOutput,
  messages,
  onSendMessage,
  error,
}: SkyCompanionDrawerProps) {
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const text = input.trim();
    setInput('');
    await onSendMessage(text);
  };

  const handleMic = () => {
    setVoiceError(null);
    setListening(true);
    startVoiceListening(
      language,
      async (transcript) => {
        await onSendMessage(transcript);
      },
      (msg) => setVoiceError(msg),
      () => setListening(false),
    );
  };

  return (
    <>
      {/* Compact Floating Launcher when Drawer is Closed */}
      {!open && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          aria-label="Open SKY Mentor"
          className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#101B35] text-[#F5F8FF] border border-[#36D9E8]/50 shadow-lg hover:bg-[#162447] transition-all active:scale-95"
        >
          <MessageSquare className="w-4 h-4 text-[#36D9E8]" />
          <span className="text-sm font-medium whitespace-nowrap">Ask SKY</span>
        </button>
      )}

      {/* Slide-Over SKY Companion Panel */}
      {open && (
        <aside
          aria-label="SKY Mentor Conversation"
          className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-white dark:bg-[#101B35] border-l border-[#DCE5F6] dark:border-[#22345E] shadow-2xl flex flex-col animate-view-enter"
        >
          <div className="p-4 border-b border-[#DCE5F6] dark:border-[#22345E] flex items-center justify-between gap-3 bg-[#101B35] text-[#F5F8FF]">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-xl bg-[#0B1224] overflow-hidden shrink-0 flex items-center justify-center">
                <SkyAvatar3D
                  emotion={emotion}
                  speaking={speaking}
                  size="compact"
                  className="!w-16 !h-16"
                />
              </div>
              <div>
                <h2 className="text-sm font-bold">SKY Mentor</h2>
                <p className="text-xs text-[#9DB0D4]">Multilingual study companion</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <select
                aria-label="Conversation language"
                value={language}
                onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
                className="px-2 py-1 rounded-lg bg-[#162447] border border-[#22345E] text-xs text-[#F5F8FF]"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeLabel}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={onToggleVoiceOutput}
                aria-label={voiceOutputEnabled ? 'Mute voice output' : 'Enable voice output'}
                className="p-2 rounded-lg bg-[#162447] text-[#36D9E8]"
              >
                {voiceOutputEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label="Close SKY Mentor"
                className="p-2 rounded-lg text-[#9DB0D4] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F5F8FF] dark:bg-[#0B1224]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#3978F6] text-white'
                      : 'bg-white dark:bg-[#101B35] border border-[#DCE5F6] dark:border-[#22345E] text-[#101B35] dark:text-[#F5F8FF]'
                  }`}
                >
                  <p>{msg.text}</p>
                  {msg.followUpTip && (
                    <p className="text-xs text-[#3978F6] dark:text-[#36D9E8] mt-1.5 font-medium">
                      Tip: {msg.followUpTip}
                    </p>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl px-4 py-3 bg-white dark:bg-[#101B35] border border-[#DCE5F6] dark:border-[#22345E] text-xs text-[#4E5D7C] dark:text-[#9DB0D4]">
                  SKY is thinking...
                </div>
              </div>
            )}

            {(error || voiceError) && (
              <div className="rounded-xl bg-[#E14D56]/10 border border-[#E14D56]/40 p-3 text-xs text-[#E14D56]">
                {error || voiceError}
              </div>
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-3 border-t border-[#DCE5F6] dark:border-[#22345E] bg-white dark:bg-[#101B35] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about a concept, bug, or study plan..."
              className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-[#DCE5F6] dark:border-[#22345E] bg-[#F5F8FF] dark:bg-[#0B1224] text-sm text-[#101B35] dark:text-[#F5F8FF]"
            />
            {isSpeechRecognitionSupported() && (
              <button
                type="button"
                onClick={handleMic}
                disabled={listening}
                aria-label="Voice input"
                className={`p-2.5 rounded-lg border transition-colors ${
                  listening
                    ? 'bg-[#25B982] border-[#25B982] text-white'
                    : 'border-[#DCE5F6] dark:border-[#22345E] text-[#3978F6] dark:text-[#36D9E8]'
                }`}
              >
                <Mic className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="p-2.5 rounded-lg bg-[#3978F6] text-white hover:bg-[#2B66DF] disabled:opacity-45"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}

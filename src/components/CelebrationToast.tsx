import { Award, X } from 'lucide-react';
import type { CelebrationEvent } from '../hooks/useSkillMapStore.ts';

interface CelebrationToastProps {
  event: CelebrationEvent | null;
  onDismiss: () => void;
}

export function CelebrationToast({ event, onDismiss }: CelebrationToastProps) {
  if (!event) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 left-4 sm:left-6 z-40 max-w-sm bg-white dark:bg-[#101B35] border border-[#25B982] rounded-2xl p-4 shadow-lg animate-view-enter"
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#25B982]/15 text-[#25B982] flex items-center justify-center shrink-0">
          <Award className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[#101B35] dark:text-[#F5F8FF]">{event.title}</p>
          <p className="text-xs text-[#4E5D7C] dark:text-[#9DB0D4] mt-0.5">{event.subtitle}</p>
          {typeof event.xpBonus === 'number' && event.xpBonus > 0 && (
            <p className="text-xs font-mono tabular-nums font-semibold text-[#25B982] mt-1">
              +{event.xpBonus} XP earned
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="p-1.5 rounded-lg text-[#4E5D7C] hover:text-[#101B35] dark:text-[#9DB0D4] dark:hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

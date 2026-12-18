import { Compass, Globe2, Target, Code2, Award } from 'lucide-react';
import type { AppTab } from '../types/skillmap.ts';

interface MobileNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

const ITEMS: Array<{ id: AppTab; label: string; Icon: typeof Compass }> = [
  { id: 'explore', label: 'Explore', Icon: Compass },
  { id: 'worlds', label: 'Worlds', Icon: Globe2 },
  { id: 'missions', label: 'Missions', Icon: Target },
  { id: 'challenges', label: 'Code', Icon: Code2 },
  { id: 'showcase', label: 'Showcase', Icon: Award },
];

export function MobileNav({ activeTab, onSelectTab }: MobileNavProps) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white dark:bg-[#101B35] border-t border-[#DCE5F6] dark:border-[#22345E] px-2 py-1"
    >
      <div className="grid grid-cols-5 gap-1">
        {ITEMS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-medium transition-colors active:scale-95 ${
                active
                  ? 'text-[#3978F6] dark:text-[#36D9E8] bg-[#EDF2FD] dark:bg-[#162447]'
                  : 'text-[#4E5D7C] dark:text-[#9DB0D4]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-full">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

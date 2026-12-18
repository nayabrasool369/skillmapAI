import type { User } from 'firebase/auth';
import type { AppTab } from '../types/skillmap.ts';

interface TopBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  user: User | null;
  displayName: string;
  onSignIn: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string }> = [
  { id: 'explore', label: 'Explore' },
  { id: 'worlds', label: 'Worlds' },
  { id: 'missions', label: 'Missions' },
  { id: 'challenges', label: 'Challenges' },
  { id: 'showcase', label: 'Showcase' },
];

export function TopBar({
  activeTab,
  onSelectTab,
  user,
  displayName,
  onSignIn,
  onSignOut,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#101B35]/95 border-b border-[#DCE5F6] dark:border-[#22345E]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('explore')}
          className="text-lg font-bold tracking-tight text-[#101B35] dark:text-[#F5F8FF] font-display whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3978F6]"
        >
          SkillMap AI
        </button>

        {/* Zone 2: Clean single-line text nav links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3978F6] ${
                  active
                    ? 'text-[#3978F6] dark:text-[#36D9E8]'
                    : 'text-[#4E5D7C] dark:text-[#9DB0D4] hover:text-[#101B35] dark:hover:text-[#F5F8FF]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[1px] h-0.5 bg-[#3978F6] dark:bg-[#36D9E8] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary account action */}
        <div className="shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              title={`Signed in as ${displayName}. Click to sign out`}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-[#EDF2FD] dark:bg-[#162447] text-[#101B35] dark:text-[#F5F8FF] hover:bg-[#DCE5F6] dark:hover:bg-[#22345E] transition-colors whitespace-nowrap shrink-0 active:scale-[0.98]"
            >
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-[#3978F6] text-white hover:bg-[#2B66DF] transition-colors whitespace-nowrap shrink-0 active:scale-[0.98]"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

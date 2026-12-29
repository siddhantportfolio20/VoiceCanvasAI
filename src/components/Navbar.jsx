import { History, Menu, Moon, Settings, Sun } from 'lucide-react';

export default function Navbar({
  theme,
  onToggleTheme,
  onOpenSettings,
  onOpenHistory,
  onOpenMobileMenu,
  historyCount,
  activeTitle,
}) {
  return (
    <header className="sticky top-0 z-30 flex h-[72px] shrink-0 items-center justify-between gap-4 border-b-[1.5px] border-[var(--line)] bg-[var(--header-bg)] px-4 sm:px-7 lg:px-9">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="studio-btn inline-flex h-9 w-9 shrink-0 items-center justify-center lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        {/* Brand mark on mobile */}
        <div className="flex items-center gap-2.5 lg:hidden">
          <LogoMark />
          <span className="font-display text-base font-extrabold uppercase tracking-[-0.03em] text-[var(--ink)] whitespace-nowrap">
            VoiceCanvas AI
          </span>
        </div>

        {/* Architectural uppercase mono breadcrumb on desktop */}
        <span className="hidden truncate font-mono text-[0.72rem] uppercase tracking-[0.12em] text-[var(--ink-subtle)] lg:inline">
          Workspace /{' '}
          <span className="font-semibold text-[var(--accent-text)]">{activeTitle}</span>
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
        <button
          type="button"
          onClick={onOpenHistory}
          className="studio-btn inline-flex h-9 items-center gap-2 px-3 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <History className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">
            History{historyCount > 0 ? ` (${historyCount})` : ''}
          </span>
          {historyCount > 0 && (
            <span className="tabular-nums sm:hidden">{historyCount}</span>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="studio-btn inline-flex h-9 w-9 items-center justify-center shrink-0 cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Open settings"
          className="studio-btn inline-flex h-9 items-center gap-2 px-3 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Settings className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Settings</span>
        </button>
      </div>
    </header>
  );
}

export function LogoMark() {
  return (
    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] bg-[var(--accent)]">
      <svg
        width="18"
        height="18"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="6" y="11" width="3" height="6" rx="1.5" fill="#000000" />
        <rect x="11" y="7" width="3" height="14" rx="1.5" fill="#000000" />
        <rect x="16" y="10" width="3" height="8" rx="1.5" fill="#000000" />
        <circle cx="22" cy="14" r="2" fill="#FFFFFF" />
      </svg>
    </span>
  );
}

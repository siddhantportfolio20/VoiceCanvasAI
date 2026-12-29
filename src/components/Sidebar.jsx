import { Image, Mic, Volume2, X } from 'lucide-react';
import { LogoMark } from './Navbar.jsx';

const NAV_ITEMS = [
  {
    id: 'tts',
    label: 'Text to Speech',
    description: 'Read aloud & summarize',
    icon: Volume2,
  },
  {
    id: 'stt',
    label: 'Speech to Text',
    description: 'Live microphone dictation',
    icon: Mic,
  },
  {
    id: 'visuals',
    label: 'Text to Visuals',
    description: 'SVG studio · offline templates',
    icon: Image,
  },
];

export default function Sidebar({ activePage, onSelectPage, isOpenMobile, onCloseMobile }) {
  const handleSelect = (id) => {
    onSelectPage(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col bg-[var(--sidebar-bg)]">
      <div className="flex h-[72px] shrink-0 items-center justify-between border-b-[1.5px] border-[var(--line)] px-6">
        <div className="flex items-center gap-3.5">
          <LogoMark />
          <span className="font-display text-[1.18rem] font-extrabold uppercase tracking-[-0.03em] text-[var(--ink)] whitespace-nowrap">
            VoiceCanvas AI
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="studio-btn inline-flex h-8 w-8 items-center justify-center lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav aria-label="Workspace tools" className="flex flex-1 flex-col gap-2 px-[18px] py-6">
        <p className="px-2.5 pb-2.5 font-mono text-[0.65rem] uppercase tracking-[0.16em] text-[var(--ink-subtle)]">
          Studio tools
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`flex w-full cursor-pointer items-start gap-3.5 rounded-[2px] border px-3.5 py-3.5 text-left transition-colors ${
                isActive
                  ? 'border-[var(--accent)] bg-[#ff4d00]/[0.06] text-[var(--ink)]'
                  : 'border-transparent bg-transparent text-[var(--ink-muted)] hover:bg-[var(--ink)]/[0.03] hover:text-[var(--ink)]'
              }`}
            >
              <Icon
                className={`mt-0.5 h-[18px] w-[18px] shrink-0 ${
                  isActive ? 'text-[var(--accent-text)]' : 'text-current'
                }`}
              />
              <span className="min-w-0">
                <span className="block font-display text-[0.95rem] font-bold tracking-[-0.01em] whitespace-nowrap">
                  {item.label}
                </span>
                <span className="mt-1 block truncate font-mono text-[0.68rem] text-[var(--ink-subtle)]">
                  {item.description}
                </span>
              </span>
            </button>
          );
        })}
      </nav>

      <div className="border-t-[1.5px] border-[var(--line)] bg-[var(--sidebar-footer-bg)] p-6 text-xs leading-relaxed text-[var(--ink-muted)]">
        <p className="mb-1.5 font-mono text-[0.7rem] font-bold uppercase tracking-[0.1em] text-[var(--accent-text)]">
          Free-first mode
        </p>
        <p>
          Speech tools and SVG visuals run locally with no API key or billing account required.
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-[300px] shrink-0 border-r-[1.5px] border-[var(--line)] lg:block lg:h-screen">
        {navContent}
      </aside>

      {isOpenMobile && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[300px] max-w-[85vw] border-r-[1.5px] border-[var(--line)] shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}

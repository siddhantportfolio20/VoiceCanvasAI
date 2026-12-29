import { useEffect, useState } from 'react';
import HistoryPanel from './components/HistoryPanel.jsx';
import Navbar from './components/Navbar.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import Sidebar from './components/Sidebar.jsx';
import SpeechToText from './pages/SpeechToText.jsx';
import TextToSpeech from './pages/TextToSpeech.jsx';
import TextToVisuals from './pages/TextToVisuals.jsx';
import { fetchApiStatus } from './services/imageService.js';

const PAGE_TITLES = {
  tts: 'Text to Speech',
  stt: 'Speech to Text',
  visuals: 'Text to Visuals',
};

const HISTORY_STORAGE_KEY = 'voicecanvas-session-history';

export default function App() {
  const [activePage, setActivePage] = useState('visuals');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [theme, setTheme] = useState(() => {
    if (typeof document !== 'undefined' && !document.documentElement.classList.contains('dark')) {
      return 'light';
    }
    return 'dark';
  });

  const [defaultRate, setDefaultRate] = useState(1);
  const [apiStatus, setApiStatus] = useState(null);

  const [historyItems, setHistoryItems] = useState(() => {
    try {
      const saved = sessionStorage.getItem(HISTORY_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [incomingTtsText, setIncomingTtsText] = useState('');
  const [incomingSttText, setIncomingSttText] = useState('');
  const [incomingVisual, setIncomingVisual] = useState(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('voicecanvas-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      sessionStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(historyItems.slice(0, 30)));
    } catch {
      // ignore session storage quota issues
    }
  }, [historyItems]);

  useEffect(() => {
    let mounted = true;
    fetchApiStatus()
      .then((data) => {
        if (mounted) {
          setApiStatus(data);
        }
      })
      .catch(() => {
        if (mounted) {
          setApiStatus(null);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  function handleAddHistory(entry) {
    const newItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
      ...entry,
    };
    setHistoryItems((prev) => [newItem, ...prev].slice(0, 30));
  }

  function handleClearHistory() {
    setHistoryItems([]);
  }

  function handleRestoreItem(item) {
    if (item.type === 'tts' && item.payload?.text) {
      setIncomingTtsText(item.payload.text);
      setActivePage('tts');
    } else if (item.type === 'stt' && item.payload?.text) {
      setIncomingSttText(item.payload.text);
      setActivePage('stt');
    } else if (item.type === 'visual' && item.payload) {
      setIncomingVisual(item.payload);
      setActivePage('visuals');
    }
    setHistoryOpen(false);
  }

  function handleSendTranscriptToTts(text) {
    setIncomingTtsText(text);
    setActivePage('tts');
  }

  return (
    <div className="flex min-h-screen text-[var(--ink)] lg:h-screen lg:overflow-hidden">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        isOpenMobile={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col lg:h-screen lg:overflow-hidden">
        <Navbar
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenHistory={() => setHistoryOpen(true)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          historyCount={historyItems.length}
          activeTitle={PAGE_TITLES[activePage]}
        />

        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-6 sm:px-7 lg:px-9 lg:py-7">
          {activePage === 'tts' && (
            <TextToSpeech
              defaultRate={defaultRate}
              apiStatus={apiStatus}
              incomingText={incomingTtsText}
              onClearIncomingText={() => setIncomingTtsText('')}
              onAddHistory={handleAddHistory}
            />
          )}

          {activePage === 'stt' && (
            <SpeechToText
              apiStatus={apiStatus}
              incomingText={incomingSttText}
              onClearIncomingText={() => setIncomingSttText('')}
              onSendToTts={handleSendTranscriptToTts}
              onAddHistory={handleAddHistory}
            />
          )}

          {activePage === 'visuals' && (
            <TextToVisuals
              incomingVisual={incomingVisual}
              onClearIncomingVisual={() => setIncomingVisual(null)}
              onAddHistory={handleAddHistory}
            />
          )}
        </main>
      </div>

      <HistoryPanel
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        items={historyItems}
        onClearAll={handleClearHistory}
        onRestoreItem={handleRestoreItem}
      />

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        theme={theme}
        onChangeTheme={setTheme}
        defaultRate={defaultRate}
        onChangeDefaultRate={setDefaultRate}
        apiStatus={apiStatus}
      />
    </div>
  );
}

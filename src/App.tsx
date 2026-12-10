import { useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { AnalyzerWorkbench } from './components/AnalyzerWorkbench';
import { InfoSections } from './components/InfoSections';

const THEME_STORAGE_KEY = 'truthscan_theme_v1';

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light') return false;
      return true;
    } catch {
      return true;
    }
  });

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  const scrollToDetector = () => {
    const el = document.getElementById('detect');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setTimeout(() => {
      textareaRef.current?.focus();
    }, 350);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#060B18] dark:text-slate-100 transition-colors duration-200">
      <Header onNavigateDetect={scrollToDetector} />
      <main className="flex-1">
        <HeroSection onStartVerification={scrollToDetector} />
        <AnalyzerWorkbench
          textareaRef={textareaRef}
          isDark={isDark}
          onToggleTheme={() => setIsDark((prev) => !prev)}
        />
        <InfoSections isDark={isDark} onToggleTheme={() => setIsDark((prev) => !prev)} />
      </main>
    </div>
  );
}

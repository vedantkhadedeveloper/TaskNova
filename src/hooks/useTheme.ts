import { useEffect } from 'react';
import { useTaskStore } from '@/stores/task-store';

/** Applies the theme preference to <html>, following the OS when set to "system". */
export function useApplyTheme() {
  const theme = useTaskStore((s) => s.settings.theme);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && media.matches);
      document.documentElement.classList.toggle('dark', dark);
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', dark ? '#09090b' : '#fafafa');
    };
    apply();
    if (theme !== 'system') return;
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);
}

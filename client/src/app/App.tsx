import { RouterProvider } from 'react-router-dom';
import { useEffect } from 'react';
import { router } from './router';
import { useSettingsStore } from '../features/settings/settings.store';
import { applyTheme } from '../lib/theme/applyTheme';

export function App() {
  const theme = useSettingsStore((state) => state.theme);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleThemeChange = () => applyTheme(theme);

    handleThemeChange();
    mediaQuery.addEventListener('change', handleThemeChange);
    return () => mediaQuery.removeEventListener('change', handleThemeChange);
  }, [theme]);

  return <RouterProvider router={router} />;
}

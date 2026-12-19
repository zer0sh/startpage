import './styles/main.css';
import { BookmarkModal } from './components/BookmarkModal';
import { BookmarksDock } from './components/BookmarksDock';
import { CalendarWidget } from './components/CalendarWidget';
import { ClockHero } from './components/ClockHero';
import { ForestBackground } from './components/ForestBackground';
import { SearchSpotlight } from './components/SearchSpotlight';
import { SettingsModal } from './components/SettingsModal';
import { WeatherWidget } from './components/WeatherWidget';
import { UI_ICONS, createSvgIcon } from './services/icons';
import { store } from './services/storage';
import type { ThemeMode } from './types';

function applyTheme(mode: ThemeMode): void {
  let resolved: 'light' | 'dark' = 'light';
  if (mode === 'dark') {
    resolved = 'dark';
  } else if (mode === 'system') {
    resolved = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.dataset.theme = resolved;
}

function bootstrap(): void {
  const root = document.getElementById('app');
  if (!root) return;

  const forestBg = new ForestBackground(document.body);

  const shell = document.createElement('main');
  shell.className = 'app-shell';
  root.appendChild(shell);

  const topBar = document.createElement('div');
  topBar.className = 'top-bar';
  shell.appendChild(topBar);

  // Left: Calendar
  new CalendarWidget(topBar);

  // Center: Clock + Expandable Search Spotlight
  const heroColumn = document.createElement('div');
  heroColumn.className = 'hero-column';
  topBar.appendChild(heroColumn);

  const clockHero = new ClockHero(heroColumn);
  new SearchSpotlight(heroColumn);

  // Right: Weather
  const weatherWidget = new WeatherWidget(topBar);

  // Modals & Bookmarks Dock
  const bookmarkModal = new BookmarkModal();
  const settingsModal = new SettingsModal();
  new BookmarksDock(shell, bookmarkModal);

  // Floating Settings Button
  const settingsBtn = document.createElement('button');
  settingsBtn.type = 'button';
  settingsBtn.className = 'settings-fab';
  settingsBtn.title = 'Settings';
  settingsBtn.setAttribute('aria-label', 'Open settings');
  settingsBtn.appendChild(createSvgIcon(UI_ICONS.Settings, 18));
  settingsBtn.addEventListener('click', () => settingsModal.open());
  document.body.appendChild(settingsBtn);

  const syncSettings = () => {
    const { settings } = store.getState();
    applyTheme(settings.theme);
    clockHero.configure(settings.use24Hour, settings.showPrompt);
    forestBg.setParallax(settings.parallaxEnabled);
    void weatherWidget.load(settings.weatherCity);
  };

  syncSettings();
  store.subscribe(syncSettings);

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (store.getState().settings.theme === 'system') {
      applyTheme('system');
    }
  });
}

bootstrap();

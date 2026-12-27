import './styles/main.css';
import { BookmarkModal } from './components/BookmarkModal';
import { BookmarksDock } from './components/BookmarksDock';
import { CalendarWidget } from './components/CalendarWidget';
import { ClockHero } from './components/ClockHero';
import { ForestBackground } from './components/ForestBackground';
import { LayoutEditor } from './components/LayoutEditor';
import { SearchSpotlight } from './components/SearchSpotlight';
import { SettingsModal } from './components/SettingsModal';
import { WeatherWidget } from './components/WeatherWidget';
import { UI_ICONS, createSvgIcon } from './services/icons';
import { store } from './services/storage';
import type { BackgroundStyle, ColorPaletteId, FontPreset, ThemeMode } from './types';

function applyTheme(mode: ThemeMode, bgStyle: BackgroundStyle, palette: ColorPaletteId): void {
  let resolved: 'light' | 'dark' = 'light';
  if (bgStyle === 'starry' || mode === 'dark') {
    resolved = 'dark';
  } else if (mode === 'system') {
    resolved = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.dataset.theme = resolved;
  document.documentElement.dataset.bgStyle = bgStyle;
  document.documentElement.dataset.palette = palette;
}

function applyFontPreset(preset: FontPreset): void {
  const rootStyle = document.documentElement.style;
  if (preset === 'mono') {
    rootStyle.setProperty('--font-sans', "'JetBrains Mono', monospace");
    rootStyle.setProperty('--font-display', "'JetBrains Mono', monospace");
  } else if (preset === 'geometric') {
    rootStyle.setProperty('--font-sans', "'Plus Jakarta Sans', -apple-system, sans-serif");
    rootStyle.setProperty('--font-display', "'Plus Jakarta Sans', -apple-system, sans-serif");
  } else {
    rootStyle.setProperty('--font-sans', "'Plus Jakarta Sans', -apple-system, sans-serif");
    rootStyle.setProperty('--font-display', "'Nunito', 'Plus Jakarta Sans', sans-serif");
  }
}

function applyAccentColor(hex: string): void {
  const rootStyle = document.documentElement.style;
  if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) {
    rootStyle.removeProperty('--accent');
    rootStyle.removeProperty('--accent-soft');
    rootStyle.removeProperty('--accent-fg');
    rootStyle.removeProperty('--surface-border');
    return;
  }

  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  rootStyle.setProperty('--accent', hex);
  rootStyle.setProperty('--accent-soft', `rgba(${r}, ${g}, ${b}, 0.16)`);
  rootStyle.setProperty('--accent-fg', luminance > 0.62 ? '#0b141a' : '#ffffff');
  rootStyle.setProperty('--surface-border', `rgba(${r}, ${g}, ${b}, 0.24)`);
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

  // Floating Action Buttons (Edit Layout + Settings)
  const fabStack = document.createElement('div');
  fabStack.className = 'fab-stack';

  const layoutBtn = document.createElement('button');
  layoutBtn.type = 'button';
  layoutBtn.className = 'fab-btn';
  layoutBtn.title = 'Edit Layout (Move widgets)';
  layoutBtn.setAttribute('aria-label', 'Edit layout');
  layoutBtn.appendChild(createSvgIcon(UI_ICONS.LayoutGrid, 18));

  const settingsBtn = document.createElement('button');
  settingsBtn.type = 'button';
  settingsBtn.className = 'fab-btn settings-fab-btn';
  settingsBtn.title = 'Settings';
  settingsBtn.setAttribute('aria-label', 'Open settings');
  settingsBtn.appendChild(createSvgIcon(UI_ICONS.Settings, 18));
  settingsBtn.addEventListener('click', () => settingsModal.open());

  fabStack.append(layoutBtn, settingsBtn);
  document.body.appendChild(fabStack);

  // Layout Editor for moving widgets
  const layoutEditor = new LayoutEditor(layoutBtn);
  const calendarEl = topBar.querySelector('.calendar-widget') as HTMLElement | null;
  const weatherEl = topBar.querySelector('.weather-widget') as HTMLElement | null;
  const bookmarksEl = shell.querySelector('.bookmarks-dock') as HTMLElement | null;

  if (calendarEl) layoutEditor.register('calendar', 'Calendar', calendarEl);
  layoutEditor.register('hero', 'Clock & Search', heroColumn);
  if (weatherEl) layoutEditor.register('weather', 'Weather', weatherEl);
  if (bookmarksEl) layoutEditor.register('bookmarks', 'Bookmarks', bookmarksEl);

  const syncSettings = () => {
    const { settings } = store.getState();
    applyTheme(settings.theme, settings.backgroundStyle, settings.colorPalette);
    applyFontPreset(settings.fontPreset);
    applyAccentColor(settings.accentColor);
    clockHero.configure(settings.use24Hour, settings.showPrompt, settings.clockSize);
    forestBg.configure(settings.backgroundStyle, settings.wallpaperUrl, settings.parallaxEnabled);
    layoutEditor.applyOffsets();
    void weatherWidget.load(settings.weatherCity);
  };

  syncSettings();
  store.subscribe(syncSettings);

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    const { theme, backgroundStyle, colorPalette } = store.getState().settings;
    if (theme === 'system') {
      applyTheme('system', backgroundStyle, colorPalette);
    }
  });
}

bootstrap();

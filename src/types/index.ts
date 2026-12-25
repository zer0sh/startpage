export type ThemeMode = 'light' | 'dark' | 'system';

export type BookmarkLayout = 'compact' | 'square';

export type ColorPaletteId =
  | 'default'
  | 'catppuccin'
  | 'nord'
  | 'tokyo'
  | 'gruvbox'
  | 'rosepine';

export type FontPreset = 'rounded' | 'geometric' | 'mono';

export type BackgroundStyle = 'mountains' | 'starry' | 'gradient' | 'clean' | 'wallpaper';

export interface GistSyncConfig {
  token: string;
  gistId: string;
  lastSyncedAt?: number;
}

export type IconSourceType = 'pack' | 'favicon' | 'url';

export interface BookmarkIcon {
  type: IconSourceType;
  /** Icon name when type === 'pack', or custom image URL when type === 'url' */
  value: string;
}

export interface Bookmark {
  id: string;
  title: string;
  url: string;
  groupId: string;
  icon: BookmarkIcon;
  order: number;
}

export interface BookmarkGroup {
  id: string;
  name: string;
  order: number;
  collapsed?: boolean;
}

export interface SearchEngine {
  id: string;
  name: string;
  urlTemplate: string;
  shortLabel: string;
}

export type WidgetId = 'calendar' | 'hero' | 'weather' | 'bookmarks';

export interface WidgetOffset {
  x: number;
  y: number;
}

export interface AppSettings {
  theme: ThemeMode;
  colorPalette: ColorPaletteId;
  accentColor: string;
  bookmarkLayout: BookmarkLayout;
  fontPreset: FontPreset;
  backgroundStyle: BackgroundStyle;
  wallpaperUrl: string;
  use24Hour: boolean;
  clockSize: number;
  weatherCity: string;
  searchEngineId: string;
  openInNewTab: boolean;
  showPrompt: boolean;
  parallaxEnabled: boolean;
  widgetOffsets: Record<WidgetId, WidgetOffset>;
  gistSync: GistSyncConfig;
}

export interface StartpageState {
  groups: BookmarkGroup[];
  bookmarks: Bookmark[];
  settings: AppSettings;
}

export interface WeatherForecastDay {
  dayName: string;
  tempMax: number;
  weatherCode: number;
}

export interface WeatherData {
  city: string;
  temperature: number;
  feelsLike: number;
  weatherCode: number;
  description: string;
  forecast: WeatherForecastDay[];
  updatedAt: number;
}

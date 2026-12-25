import type {
  AppSettings,
  Bookmark,
  BookmarkGroup,
  SearchEngine,
  StartpageState,
  WidgetId,
  WidgetOffset,
} from '../types';

const STORAGE_KEY = 'hypr_startpage_v1';

export const SEARCH_ENGINES: SearchEngine[] = [
  {
    id: 'google',
    name: 'Google',
    shortLabel: 'Google',
    urlTemplate: 'https://www.google.com/search?q=%s',
  },
  {
    id: 'duckduckgo',
    name: 'DuckDuckGo',
    shortLabel: 'DDG',
    urlTemplate: 'https://duckduckgo.com/?q=%s',
  },
  {
    id: 'brave',
    name: 'Brave Search',
    shortLabel: 'Brave',
    urlTemplate: 'https://search.brave.com/search?q=%s',
  },
  {
    id: 'github',
    name: 'GitHub',
    shortLabel: 'GitHub',
    urlTemplate: 'https://github.com/search?q=%s',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    shortLabel: 'YouTube',
    urlTemplate: 'https://www.youtube.com/results?search_query=%s',
  },
  {
    id: 'perplexity',
    name: 'Perplexity',
    shortLabel: 'Perplexity',
    urlTemplate: 'https://www.perplexity.ai/search?q=%s',
  },
  {
    id: 'archwiki',
    name: 'Arch Wiki',
    shortLabel: 'ArchWiki',
    urlTemplate: 'https://wiki.archlinux.org/index.php?search=%s',
  },
];

export const DEFAULT_WIDGET_OFFSETS: Record<WidgetId, WidgetOffset> = {
  calendar: { x: 0, y: 0 },
  hero: { x: 0, y: 64 },
  weather: { x: 0, y: 0 },
  bookmarks: { x: 0, y: -72 },
};

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  colorPalette: 'default',
  accentColor: '',
  bookmarkLayout: 'compact',
  fontPreset: 'rounded',
  backgroundStyle: 'starry',
  wallpaperUrl: '',
  use24Hour: true,
  clockSize: 160,
  weatherCity: 'Bogota',
  searchEngineId: 'google',
  openInNewTab: false,
  showPrompt: true,
  parallaxEnabled: true,
  widgetOffsets: structuredClone(DEFAULT_WIDGET_OFFSETS),
  gistSync: { token: '', gistId: '' },
};

const DEFAULT_GROUPS: BookmarkGroup[] = [
  { id: 'grp-dev', name: 'Dev', order: 0 },
  { id: 'grp-daily', name: 'Daily', order: 1 },
  { id: 'grp-media', name: 'Media', order: 2 },
];

const DEFAULT_BOOKMARKS: Bookmark[] = [
  {
    id: 'bm-1',
    title: 'GitHub',
    url: 'https://github.com',
    groupId: 'grp-dev',
    icon: { type: 'pack', value: 'GitBranch' },
    order: 0,
  },
  {
    id: 'bm-2',
    title: 'Arch Wiki',
    url: 'https://wiki.archlinux.org',
    groupId: 'grp-dev',
    icon: { type: 'pack', value: 'Terminal' },
    order: 1,
  },
  {
    id: 'bm-3',
    title: 'Localhost',
    url: 'http://localhost:3000',
    groupId: 'grp-dev',
    icon: { type: 'pack', value: 'Server' },
    order: 2,
  },
  {
    id: 'bm-4',
    title: 'MDN Docs',
    url: 'https://developer.mozilla.org',
    groupId: 'grp-dev',
    icon: { type: 'pack', value: 'BookOpen' },
    order: 3,
  },
  {
    id: 'bm-5',
    title: 'Gmail',
    url: 'https://mail.google.com',
    groupId: 'grp-daily',
    icon: { type: 'pack', value: 'Mail' },
    order: 0,
  },
  {
    id: 'bm-6',
    title: 'Calendar',
    url: 'https://calendar.google.com',
    groupId: 'grp-daily',
    icon: { type: 'pack', value: 'Calendar' },
    order: 1,
  },
  {
    id: 'bm-7',
    title: 'Drive',
    url: 'https://drive.google.com',
    groupId: 'grp-daily',
    icon: { type: 'pack', value: 'HardDrive' },
    order: 2,
  },
  {
    id: 'bm-8',
    title: 'YouTube',
    url: 'https://youtube.com',
    groupId: 'grp-media',
    icon: { type: 'pack', value: 'Play' },
    order: 0,
  },
  {
    id: 'bm-9',
    title: 'Spotify',
    url: 'https://open.spotify.com',
    groupId: 'grp-media',
    icon: { type: 'pack', value: 'Music' },
    order: 1,
  },
  {
    id: 'bm-10',
    title: 'Reddit',
    url: 'https://reddit.com',
    groupId: 'grp-media',
    icon: { type: 'pack', value: 'MessageSquare' },
    order: 2,
  },
];

function createDefaultState(): StartpageState {
  return {
    groups: structuredClone(DEFAULT_GROUPS),
    bookmarks: structuredClone(DEFAULT_BOOKMARKS),
    settings: { ...DEFAULT_SETTINGS },
  };
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

type Listener = (state: StartpageState) => void;

class Store {
  private state: StartpageState;
  private listeners = new Set<Listener>();

  constructor() {
    this.state = this.load();
  }

  private load(): StartpageState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw) as Partial<StartpageState>;
      return {
        groups: Array.isArray(parsed.groups) && parsed.groups.length > 0
          ? parsed.groups
          : structuredClone(DEFAULT_GROUPS),
        bookmarks: Array.isArray(parsed.bookmarks)
          ? parsed.bookmarks
          : structuredClone(DEFAULT_BOOKMARKS),
        settings: {
          ...DEFAULT_SETTINGS,
          ...(parsed.settings ?? {}),
          widgetOffsets: {
            ...DEFAULT_WIDGET_OFFSETS,
            ...(parsed.settings?.widgetOffsets ?? {}),
          },
          gistSync: {
            token: parsed.settings?.gistSync?.token ?? '',
            gistId: parsed.settings?.gistSync?.gistId ?? '',
            lastSyncedAt: parsed.settings?.gistSync?.lastSyncedAt,
          },
        },
      };
    } catch {
      return createDefaultState();
    }
  }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (err) {
      console.error('Failed to save state to localStorage:', err);
    }
    this.notify();
  }

  private notify(): void {
    const snapshot = this.getState();
    this.listeners.forEach((fn) => fn(snapshot));
  }

  getState(): StartpageState {
    return this.state;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  updateSettings(patch: Partial<AppSettings>): void {
    this.state.settings = { ...this.state.settings, ...patch };
    this.save();
  }

  setWidgetOffset(id: WidgetId, offset: WidgetOffset): void {
    this.state.settings.widgetOffsets = {
      ...this.state.settings.widgetOffsets,
      [id]: offset,
    };
    this.save();
  }

  resetWidgetOffsets(): void {
    this.state.settings.widgetOffsets = structuredClone(DEFAULT_WIDGET_OFFSETS);
    this.save();
  }

  addGroup(name: string): BookmarkGroup {
    const maxOrder = this.state.groups.reduce((m, g) => Math.max(m, g.order), -1);
    const group: BookmarkGroup = {
      id: generateId('grp'),
      name: name.trim() || 'New Group',
      order: maxOrder + 1,
    };
    this.state.groups.push(group);
    this.save();
    return group;
  }

  renameGroup(groupId: string, name: string): void {
    const group = this.state.groups.find((g) => g.id === groupId);
    if (!group) return;
    group.name = name.trim() || group.name;
    this.save();
  }

  toggleGroupCollapsed(groupId: string): void {
    const group = this.state.groups.find((g) => g.id === groupId);
    if (!group) return;
    group.collapsed = !group.collapsed;
    this.save();
  }

  deleteGroup(groupId: string): void {
    if (this.state.groups.length <= 1) return;
    const remaining = this.state.groups.filter((g) => g.id !== groupId);
    const fallbackGroup = remaining.sort((a, b) => a.order - b.order)[0];
    this.state.bookmarks.forEach((b) => {
      if (b.groupId === groupId) {
        b.groupId = fallbackGroup.id;
      }
    });
    this.state.groups = remaining.map((g, idx) => ({ ...g, order: idx }));
    this.save();
  }

  reorderGroups(draggedId: string, targetId: string): void {
    if (draggedId === targetId) return;
    const sorted = [...this.state.groups].sort((a, b) => a.order - b.order);
    const fromIdx = sorted.findIndex((g) => g.id === draggedId);
    const toIdx = sorted.findIndex((g) => g.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = sorted.splice(fromIdx, 1);
    sorted.splice(toIdx, 0, moved);
    sorted.forEach((g, idx) => {
      g.order = idx;
    });
    this.state.groups = sorted;
    this.save();
  }

  addBookmark(input: Omit<Bookmark, 'id' | 'order'>): Bookmark {
    const groupBookmarks = this.state.bookmarks.filter((b) => b.groupId === input.groupId);
    const maxOrder = groupBookmarks.reduce((m, b) => Math.max(m, b.order), -1);
    const bookmark: Bookmark = {
      ...input,
      id: generateId('bm'),
      order: maxOrder + 1,
    };
    this.state.bookmarks.push(bookmark);
    this.save();
    return bookmark;
  }

  updateBookmark(id: string, patch: Partial<Omit<Bookmark, 'id'>>): void {
    const idx = this.state.bookmarks.findIndex((b) => b.id === id);
    if (idx === -1) return;
    this.state.bookmarks[idx] = { ...this.state.bookmarks[idx], ...patch };
    this.save();
  }

  deleteBookmark(id: string): void {
    this.state.bookmarks = this.state.bookmarks.filter((b) => b.id !== id);
    this.save();
  }

  moveBookmark(draggedId: string, targetGroupId: string, targetBookmarkId?: string): void {
    const dragged = this.state.bookmarks.find((b) => b.id === draggedId);
    if (!dragged) return;
    if (draggedId === targetBookmarkId) return;

    const oldGroupId = dragged.groupId;
    dragged.groupId = targetGroupId;

    const targetList = this.state.bookmarks
      .filter((b) => b.groupId === targetGroupId && b.id !== draggedId)
      .sort((a, b) => a.order - b.order);

    if (targetBookmarkId) {
      const targetIdx = targetList.findIndex((b) => b.id === targetBookmarkId);
      if (targetIdx !== -1) {
        targetList.splice(targetIdx, 0, dragged);
      } else {
        targetList.push(dragged);
      }
    } else {
      targetList.push(dragged);
    }

    targetList.forEach((b, idx) => {
      b.order = idx;
    });

    if (oldGroupId !== targetGroupId) {
      this.state.bookmarks
        .filter((b) => b.groupId === oldGroupId)
        .sort((a, b) => a.order - b.order)
        .forEach((b, idx) => {
          b.order = idx;
        });
    }

    this.save();
  }

  exportJson(): string {
    return JSON.stringify(this.state, null, 2);
  }

  importJson(raw: string): boolean {
    try {
      const parsed = JSON.parse(raw) as Partial<StartpageState>;
      if (!Array.isArray(parsed.groups) || !Array.isArray(parsed.bookmarks)) {
        return false;
      }
      this.state = {
        groups: parsed.groups,
        bookmarks: parsed.bookmarks,
        settings: {
          ...DEFAULT_SETTINGS,
          ...(parsed.settings ?? {}),
          widgetOffsets: {
            ...DEFAULT_WIDGET_OFFSETS,
            ...(parsed.settings?.widgetOffsets ?? {}),
          },
          gistSync: {
            token: parsed.settings?.gistSync?.token ?? '',
            gistId: parsed.settings?.gistSync?.gistId ?? '',
            lastSyncedAt: parsed.settings?.gistSync?.lastSyncedAt,
          },
        },
      };
      this.save();
      return true;
    } catch {
      return false;
    }
  }

  resetDefaults(): void {
    this.state = createDefaultState();
    this.save();
  }
}

export const store = new Store();

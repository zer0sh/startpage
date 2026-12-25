import { pullFromGist, pushToGist } from '../services/gistSync';
import { UI_ICONS, createSvgIcon } from '../services/icons';
import { store } from '../services/storage';
import { searchCities } from '../services/weather';
import type {
  BackgroundStyle,
  BookmarkLayout,
  ColorPaletteId,
  FontPreset,
  ThemeMode,
} from '../types';

const PALETTE_PRESETS: {
  id: ColorPaletteId;
  name: string;
  bg: string;
  surface: string;
  accent: string;
}[] = [
  { id: 'default', name: 'Hypr Default', bg: '#131313', surface: '#1f1f1f', accent: '#3fa5dc' },
  { id: 'catppuccin', name: 'Catppuccin', bg: '#1e1e2e', surface: '#313244', accent: '#cba6f7' },
  { id: 'nord', name: 'Nord', bg: '#2e3440', surface: '#3b4252', accent: '#88c0d0' },
  { id: 'tokyo', name: 'Tokyo Night', bg: '#1a1b26', surface: '#24283b', accent: '#7aa2f7' },
  { id: 'gruvbox', name: 'Gruvbox', bg: '#282828', surface: '#3c3836', accent: '#fabd2f' },
  { id: 'rosepine', name: 'Rosé Pine', bg: '#191724', surface: '#26233a', accent: '#ebbcba' },
];

const COLOR_PRESETS: { name: string; hex: string }[] = [
  { name: 'Ocean Teal', hex: '#0b4c6f' },
  { name: 'Hypr Cyan', hex: '#3fa5dc' },
  { name: 'Lavender', hex: '#a196bc' },
  { name: 'Emerald', hex: '#2ea07b' },
  { name: 'Coral', hex: '#e06c75' },
  { name: 'Amber', hex: '#d99b38' },
];

export class SettingsModal {
  private overlay: HTMLElement;

  constructor() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'modal-overlay';
    this.overlay.hidden = true;
    document.body.appendChild(this.overlay);

    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) this.close();
    });
  }

  open(): void {
    this.render();
    this.overlay.hidden = false;
  }

  close(): void {
    this.overlay.hidden = true;
    this.overlay.innerHTML = '';
  }

  private render(): void {
    const { settings } = store.getState();

    const card = document.createElement('div');
    card.className = 'modal-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');

    const header = document.createElement('div');
    header.className = 'modal-header';
    const title = document.createElement('h2');
    title.textContent = 'Settings';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'icon-btn';
    closeBtn.appendChild(createSvgIcon(UI_ICONS.X, 18));
    closeBtn.addEventListener('click', () => this.close());
    header.append(title, closeBtn);

    const body = document.createElement('div');
    body.className = 'settings-body';

    // Theme selector
    const themeGroup = document.createElement('div');
    themeGroup.className = 'settings-section';
    const themeLabel = document.createElement('span');
    themeLabel.className = 'form-label';
    themeLabel.textContent = 'Appearance';

    const themeTabs = document.createElement('div');
    themeTabs.className = 'segmented-tabs';
    const themes: { id: ThemeMode; label: string }[] = [
      { id: 'light', label: 'Light' },
      { id: 'dark', label: 'Hypr Dark' },
      { id: 'system', label: 'System' },
    ];
    themes.forEach((t) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = settings.theme === t.id ? 'is-active' : '';
      btn.textContent = t.label;
      btn.addEventListener('click', () => {
        store.updateSettings({ theme: t.id });
        this.render();
      });
      themeTabs.appendChild(btn);
    });
    themeGroup.append(themeLabel, themeTabs);

    // Predefined Color Palettes
    const paletteGroup = document.createElement('div');
    paletteGroup.className = 'settings-section';
    const paletteLabel = document.createElement('span');
    paletteLabel.className = 'form-label';
    paletteLabel.textContent = 'Color Palette';
    const paletteGrid = document.createElement('div');
    paletteGrid.className = 'palette-grid';

    PALETTE_PRESETS.forEach((p) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className =
        settings.colorPalette === p.id ? 'palette-chip is-active' : 'palette-chip';
      chip.addEventListener('click', () => {
        store.updateSettings({ colorPalette: p.id });
        this.render();
      });

      const dots = document.createElement('span');
      dots.className = 'palette-dots';
      [p.bg, p.surface, p.accent].forEach((col) => {
        const dot = document.createElement('span');
        dot.className = 'palette-dot';
        dot.style.backgroundColor = col;
        dots.appendChild(dot);
      });

      const name = document.createElement('span');
      name.textContent = p.name;
      chip.append(dots, name);
      paletteGrid.appendChild(chip);
    });
    paletteGroup.append(paletteLabel, paletteGrid);

    // Accent color presets + custom color picker + manual hex input
    const colorGroup = document.createElement('div');
    colorGroup.className = 'settings-section';
    const colorHeader = document.createElement('div');
    colorHeader.className = 'range-header';
    const colorLabel = document.createElement('span');
    colorLabel.className = 'form-label';
    colorLabel.textContent = 'Accent Color';

    const colorHex = document.createElement('span');
    colorHex.className = 'range-value';
    colorHex.textContent = settings.accentColor ? settings.accentColor.toUpperCase() : 'Auto';
    colorHeader.append(colorLabel, colorHex);

    const swatchRow = document.createElement('div');
    swatchRow.className = 'color-swatches';

    const autoBtn = document.createElement('button');
    autoBtn.type = 'button';
    autoBtn.className = !settings.accentColor ? 'color-auto-btn is-active' : 'color-auto-btn';
    autoBtn.textContent = 'Auto';
    autoBtn.title = 'Use theme default accent';
    autoBtn.addEventListener('click', () => {
      store.updateSettings({ accentColor: '' });
      this.render();
    });
    swatchRow.appendChild(autoBtn);

    COLOR_PRESETS.forEach((preset) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSelected = settings.accentColor.toLowerCase() === preset.hex.toLowerCase();
      btn.className = isSelected ? 'color-swatch is-active' : 'color-swatch';
      btn.style.backgroundColor = preset.hex;
      btn.title = preset.name;
      btn.setAttribute('aria-label', preset.name);
      btn.addEventListener('click', () => {
        store.updateSettings({ accentColor: preset.hex });
        this.render();
      });
      swatchRow.appendChild(btn);
    });

    const colorInput = document.createElement('input');
    colorInput.type = 'color';
    colorInput.className = 'color-picker-input';
    colorInput.title = 'Custom color';
    colorInput.value = settings.accentColor || '#3fa5dc';
    colorInput.addEventListener('input', () => {
      colorHex.textContent = colorInput.value.toUpperCase();
      hexManualInput.value = colorInput.value.toUpperCase();
      store.updateSettings({ accentColor: colorInput.value });
    });

    const hexManualInput = document.createElement('input');
    hexManualInput.type = 'text';
    hexManualInput.className = 'color-hex-input';
    hexManualInput.placeholder = '#3FA5DC';
    hexManualInput.maxLength = 7;
    hexManualInput.value = settings.accentColor ? settings.accentColor.toUpperCase() : '';
    hexManualInput.addEventListener('input', () => {
      const val = hexManualInput.value.trim();
      if (/^#[0-9a-f]{6}$/i.test(val)) {
        colorInput.value = val;
        colorHex.textContent = val.toUpperCase();
        store.updateSettings({ accentColor: val });
      }
    });

    swatchRow.append(colorInput, hexManualInput);

    colorGroup.append(colorHeader, swatchRow);

    // Font preset selector
    const fontGroup = document.createElement('div');
    fontGroup.className = 'settings-section';
    const fontLabel = document.createElement('span');
    fontLabel.className = 'form-label';
    fontLabel.textContent = 'Typography';
    const fontTabs = document.createElement('div');
    fontTabs.className = 'segmented-tabs';
    const fonts: { id: FontPreset; label: string }[] = [
      { id: 'rounded', label: 'Rounded' },
      { id: 'geometric', label: 'Geometric' },
      { id: 'mono', label: 'Mono' },
    ];
    fonts.forEach((f) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = settings.fontPreset === f.id ? 'is-active' : '';
      btn.textContent = f.label;
      btn.addEventListener('click', () => {
        store.updateSettings({ fontPreset: f.id });
        this.render();
      });
      fontTabs.appendChild(btn);
    });
    fontGroup.append(fontLabel, fontTabs);

    // Bookmark card layout selector
    const bmLayoutGroup = document.createElement('div');
    bmLayoutGroup.className = 'settings-section';
    const bmLayoutLabel = document.createElement('span');
    bmLayoutLabel.className = 'form-label';
    bmLayoutLabel.textContent = 'Bookmark Cards';
    const bmLayoutTabs = document.createElement('div');
    bmLayoutTabs.className = 'segmented-tabs';
    const layouts: { id: BookmarkLayout; label: string }[] = [
      { id: 'compact', label: 'Compact Row' },
      { id: 'square', label: 'Square Cards' },
    ];
    layouts.forEach((l) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = settings.bookmarkLayout === l.id ? 'is-active' : '';
      btn.textContent = l.label;
      btn.addEventListener('click', () => {
        store.updateSettings({ bookmarkLayout: l.id });
        this.render();
      });
      bmLayoutTabs.appendChild(btn);
    });
    bmLayoutGroup.append(bmLayoutLabel, bmLayoutTabs);

    // Background style selector
    const bgGroup = document.createElement('div');
    bgGroup.className = 'settings-section';
    const bgLabel = document.createElement('span');
    bgLabel.className = 'form-label';
    bgLabel.textContent = 'Background';
    const bgTabs = document.createElement('div');
    bgTabs.className = 'segmented-tabs segmented-tabs-wrap';
    const bgStyles: { id: BackgroundStyle; label: string }[] = [
      { id: 'mountains', label: 'Mountains' },
      { id: 'starry', label: 'Starry Night' },
      { id: 'gradient', label: 'Gradient' },
      { id: 'clean', label: 'Clean' },
      { id: 'wallpaper', label: 'Wallpaper' },
    ];
    bgStyles.forEach((bg) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = settings.backgroundStyle === bg.id ? 'is-active' : '';
      btn.textContent = bg.label;
      btn.addEventListener('click', () => {
        store.updateSettings({ backgroundStyle: bg.id });
        this.render();
      });
      bgTabs.appendChild(btn);
    });
    bgGroup.append(bgLabel, bgTabs);

    if (settings.backgroundStyle === 'wallpaper') {
      const wpRow = document.createElement('div');
      wpRow.className = 'settings-city-row';
      const wpInput = document.createElement('input');
      wpInput.type = 'url';
      wpInput.className = 'icon-custom-url-input';
      wpInput.placeholder = 'https://example.com/wallpaper.jpg';
      wpInput.value = settings.wallpaperUrl;
      const wpSave = document.createElement('button');
      wpSave.type = 'button';
      wpSave.className = 'btn btn-primary';
      wpSave.textContent = 'Set';
      wpSave.addEventListener('click', () => {
        store.updateSettings({ wallpaperUrl: wpInput.value.trim() });
      });
      wpRow.append(wpInput, wpSave);
      bgGroup.appendChild(wpRow);
    }

    // Clock size slider
    const sizeGroup = document.createElement('div');
    sizeGroup.className = 'settings-section';
    const sizeHeader = document.createElement('div');
    sizeHeader.className = 'range-header';
    const sizeLabel = document.createElement('span');
    sizeLabel.className = 'form-label';
    sizeLabel.textContent = 'Clock Font Size';
    const sizeValue = document.createElement('span');
    sizeValue.className = 'range-value';
    sizeValue.textContent = `${settings.clockSize}px`;
    sizeHeader.append(sizeLabel, sizeValue);

    const sizeInput = document.createElement('input');
    sizeInput.type = 'range';
    sizeInput.className = 'range-slider';
    sizeInput.min = '96';
    sizeInput.max = '480';
    sizeInput.step = '4';
    sizeInput.value = String(settings.clockSize);
    sizeInput.addEventListener('input', () => {
      const nextSize = Number(sizeInput.value);
      sizeValue.textContent = `${nextSize}px`;
      store.updateSettings({ clockSize: nextSize });
    });
    sizeGroup.append(sizeHeader, sizeInput);

    // City input with live available results
    const cityWrap = document.createElement('div');
    cityWrap.className = 'form-field city-autocomplete-wrap';
    const cityLabel = document.createElement('span');
    cityLabel.textContent = 'Weather City';

    const cityInput = document.createElement('input');
    cityInput.type = 'text';
    cityInput.value = settings.weatherCity;
    cityInput.placeholder = 'Search city (e.g. Bogota, Tulua, Madrid)...';
    cityInput.autocomplete = 'off';

    const cityDropdown = document.createElement('div');
    cityDropdown.className = 'city-suggestions';
    cityDropdown.hidden = true;

    let cityDebounce = 0;
    cityInput.addEventListener('input', () => {
      clearTimeout(cityDebounce);
      const q = cityInput.value.trim();
      if (q.length < 2) {
        cityDropdown.hidden = true;
        return;
      }
      cityDebounce = window.setTimeout(async () => {
        const results = await searchCities(q);
        cityDropdown.innerHTML = '';
        if (results.length === 0) {
          const empty = document.createElement('div');
          empty.className = 'city-suggestion-empty';
          empty.textContent = 'No matching cities found';
          cityDropdown.appendChild(empty);
        } else {
          results.forEach((city) => {
            const opt = document.createElement('button');
            opt.type = 'button';
            opt.className = 'city-suggestion-item';
            const nameSpan = document.createElement('span');
            nameSpan.textContent = city.name;
            const subSpan = document.createElement('span');
            subSpan.className = 'city-suggestion-sub';
            subSpan.textContent = [city.admin1, city.country].filter(Boolean).join(', ');
            opt.append(nameSpan, subSpan);
            opt.addEventListener('click', () => {
              cityInput.value = city.name;
              cityDropdown.hidden = true;
              store.updateSettings({ weatherCity: city.name });
            });
            cityDropdown.appendChild(opt);
          });
        }
        cityDropdown.hidden = false;
      }, 240);
    });

    cityInput.addEventListener('blur', () => {
      setTimeout(() => {
        cityDropdown.hidden = true;
      }, 180);
    });

    cityWrap.append(cityLabel, cityInput, cityDropdown);

    // Toggles
    const toggles = document.createElement('div');
    toggles.className = 'settings-toggles';
    toggles.append(
      this.createToggle('24-hour clock', settings.use24Hour, (v) =>
        store.updateSettings({ use24Hour: v }),
      ),
      this.createToggle('Show time prompt', settings.showPrompt, (v) =>
        store.updateSettings({ showPrompt: v }),
      ),
      this.createToggle('Open links in new tab', settings.openInNewTab, (v) =>
        store.updateSettings({ openInNewTab: v }),
      ),
      this.createToggle('Forest parallax effect', settings.parallaxEnabled, (v) =>
        store.updateSettings({ parallaxEnabled: v }),
      ),
    );

    // Backup / Restore
    const backupSection = document.createElement('div');
    backupSection.className = 'settings-section';
    const backupLabel = document.createElement('span');
    backupLabel.className = 'form-label';
    backupLabel.textContent = 'Backup & Data (localStorage)';

    const backupRow = document.createElement('div');
    backupRow.className = 'settings-backup-row';

    const exportBtn = document.createElement('button');
    exportBtn.type = 'button';
    exportBtn.className = 'btn btn-ghost';
    exportBtn.append(createSvgIcon(UI_ICONS.Download, 15), document.createTextNode('Export JSON'));
    exportBtn.addEventListener('click', () => {
      const blob = new Blob([store.exportJson()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'startpage-backup.json';
      a.click();
      URL.revokeObjectURL(url);
    });

    const importBtn = document.createElement('button');
    importBtn.type = 'button';
    importBtn.className = 'btn btn-ghost';
    importBtn.append(createSvgIcon(UI_ICONS.Upload, 15), document.createTextNode('Import JSON'));

    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'application/json';
    fileInput.hidden = true;
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      const text = await file.text();
      if (!store.importJson(text)) {
        window.alert('Invalid startpage backup file.');
      } else {
        this.render();
      }
    });
    importBtn.addEventListener('click', () => fileInput.click());

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'btn btn-danger';
    resetBtn.textContent = 'Reset';
    resetBtn.addEventListener('click', () => {
      if (window.confirm('Reset all bookmarks and settings to defaults?')) {
        store.resetDefaults();
        this.render();
      }
    });

    backupRow.append(exportBtn, importBtn, fileInput, resetBtn);
    backupSection.append(backupLabel, backupRow);

    // GitHub Gist Sync
    const gistSection = document.createElement('div');
    gistSection.className = 'settings-section';
    const gistLabel = document.createElement('span');
    gistLabel.className = 'form-label';
    gistLabel.textContent = 'GitHub Gist Sync (Optional)';

    const tokenInput = document.createElement('input');
    tokenInput.type = 'password';
    tokenInput.className = 'icon-custom-url-input';
    tokenInput.placeholder = 'GitHub Personal Access Token (gist scope)';
    tokenInput.value = settings.gistSync.token;
    tokenInput.addEventListener('change', () => {
      store.updateSettings({
        gistSync: { ...store.getState().settings.gistSync, token: tokenInput.value.trim() },
      });
    });

    const gistIdInput = document.createElement('input');
    gistIdInput.type = 'text';
    gistIdInput.className = 'icon-custom-url-input';
    gistIdInput.placeholder = 'Gist ID (leave empty to create new on Push)';
    gistIdInput.value = settings.gistSync.gistId;
    gistIdInput.addEventListener('change', () => {
      store.updateSettings({
        gistSync: { ...store.getState().settings.gistSync, gistId: gistIdInput.value.trim() },
      });
    });

    const gistActions = document.createElement('div');
    gistActions.className = 'settings-backup-row';

    const gistStatus = document.createElement('span');
    gistStatus.className = 'gist-status-text';
    if (settings.gistSync.lastSyncedAt) {
      gistStatus.textContent = `Last synced: ${new Date(settings.gistSync.lastSyncedAt).toLocaleString()}`;
    }

    const pushGistBtn = document.createElement('button');
    pushGistBtn.type = 'button';
    pushGistBtn.className = 'btn btn-primary';
    pushGistBtn.textContent = 'Push to Gist';
    pushGistBtn.addEventListener('click', async () => {
      try {
        gistStatus.textContent = 'Uploading...';
        const res = await pushToGist(
          tokenInput.value,
          gistIdInput.value,
          store.exportJson(),
        );
        gistIdInput.value = res.gistId;
        store.updateSettings({
          gistSync: {
            token: tokenInput.value.trim(),
            gistId: res.gistId,
            lastSyncedAt: Date.now(),
          },
        });
        gistStatus.textContent = `Synced to Gist ${res.gistId}`;
      } catch (err) {
        gistStatus.textContent = err instanceof Error ? err.message : 'Push failed';
      }
    });

    const pullGistBtn = document.createElement('button');
    pullGistBtn.type = 'button';
    pullGistBtn.className = 'btn btn-ghost';
    pullGistBtn.textContent = 'Pull from Gist';
    pullGistBtn.addEventListener('click', async () => {
      try {
        gistStatus.textContent = 'Downloading...';
        const content = await pullFromGist(tokenInput.value, gistIdInput.value);
        if (store.importJson(content)) {
          store.updateSettings({
            gistSync: {
              token: tokenInput.value.trim(),
              gistId: gistIdInput.value.trim(),
              lastSyncedAt: Date.now(),
            },
          });
          this.render();
        } else {
          gistStatus.textContent = 'Invalid backup in Gist.';
        }
      } catch (err) {
        gistStatus.textContent = err instanceof Error ? err.message : 'Pull failed';
      }
    });

    gistActions.append(pushGistBtn, pullGistBtn);
    gistSection.append(gistLabel, tokenInput, gistIdInput, gistActions, gistStatus);

    body.append(
      themeGroup,
      paletteGroup,
      colorGroup,
      fontGroup,
      bmLayoutGroup,
      bgGroup,
      sizeGroup,
      cityWrap,
      toggles,
      backupSection,
      gistSection,
    );
    card.append(header, body);

    this.overlay.innerHTML = '';
    this.overlay.appendChild(card);
  }

  private createToggle(label: string, checked: boolean, onChange: (val: boolean) => void) {
    const row = document.createElement('label');
    row.className = 'toggle-row';
    const text = document.createElement('span');
    text.textContent = label;
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = checked;
    input.addEventListener('change', () => onChange(input.checked));
    row.append(text, input);
    return row;
  }
}

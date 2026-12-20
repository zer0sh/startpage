import { UI_ICONS, createSvgIcon } from '../services/icons';
import { store } from '../services/storage';
import type { ThemeMode } from '../types';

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

    // Accent color presets + custom color picker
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
      store.updateSettings({ accentColor: colorInput.value });
    });
    swatchRow.appendChild(colorInput);

    colorGroup.append(colorHeader, swatchRow);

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

    // City input
    const cityWrap = document.createElement('label');
    cityWrap.className = 'form-field';
    const cityLabel = document.createElement('span');
    cityLabel.textContent = 'Weather City';
    const cityRow = document.createElement('div');
    cityRow.className = 'settings-city-row';
    const cityInput = document.createElement('input');
    cityInput.type = 'text';
    cityInput.value = settings.weatherCity;
    cityInput.placeholder = 'e.g. Bogota, Madrid, Tokyo...';
    const citySaveBtn = document.createElement('button');
    citySaveBtn.type = 'button';
    citySaveBtn.className = 'btn btn-primary';
    citySaveBtn.textContent = 'Apply';
    citySaveBtn.addEventListener('click', () => {
      const next = cityInput.value.trim();
      if (next) store.updateSettings({ weatherCity: next });
    });
    cityRow.append(cityInput, citySaveBtn);
    cityWrap.append(cityLabel, cityRow);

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

    body.append(themeGroup, colorGroup, sizeGroup, cityWrap, toggles, backupSection);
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

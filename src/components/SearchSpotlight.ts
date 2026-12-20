import { UI_ICONS, createBookmarkIconElement, createSvgIcon } from '../services/icons';
import { SEARCH_ENGINES, store } from '../services/storage';
import type { Bookmark } from '../types';

export class SearchSpotlight {
  private el: HTMLElement;
  private formEl: HTMLFormElement;
  private triggerBtn: HTMLButtonElement;
  private engineBtn: HTMLButtonElement;
  private engineDropdown: HTMLElement;
  private resultsDropdown: HTMLElement;
  private inputEl: HTMLInputElement;
  private closeBtn: HTMLButtonElement;
  private expanded = false;
  private dropdownOpen = false;
  private matchedBookmarks: Bookmark[] = [];
  private activeResultIndex = -1;

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'search-spotlight';

    this.formEl = document.createElement('form');
    this.formEl.className = 'search-pill';
    this.formEl.setAttribute('role', 'search');

    // Magnifying glass trigger
    this.triggerBtn = document.createElement('button');
    this.triggerBtn.type = 'button';
    this.triggerBtn.className = 'search-trigger-btn';
    this.triggerBtn.title = 'Search (/ or Ctrl+K)';
    this.triggerBtn.setAttribute('aria-label', 'Open search');
    this.triggerBtn.appendChild(createSvgIcon(UI_ICONS.Search, 18));

    // Engine selector
    const engineWrap = document.createElement('div');
    engineWrap.className = 'search-engine-wrap';

    this.engineBtn = document.createElement('button');
    this.engineBtn.type = 'button';
    this.engineBtn.className = 'search-engine-btn';
    this.engineBtn.title = 'Choose search engine';

    this.engineDropdown = document.createElement('div');
    this.engineDropdown.className = 'search-engine-dropdown';
    this.engineDropdown.hidden = true;

    engineWrap.append(this.engineBtn, this.engineDropdown);

    // Search input
    this.inputEl = document.createElement('input');
    this.inputEl.type = 'text';
    this.inputEl.className = 'search-input';
    this.inputEl.autocomplete = 'off';
    this.inputEl.spellcheck = false;

    // Close button
    this.closeBtn = document.createElement('button');
    this.closeBtn.type = 'button';
    this.closeBtn.className = 'search-close-btn';
    this.closeBtn.title = 'Close (Esc)';
    this.closeBtn.setAttribute('aria-label', 'Close search');
    this.closeBtn.appendChild(createSvgIcon(UI_ICONS.X, 16));

    // Hybrid Bookmark Results Dropdown
    this.resultsDropdown = document.createElement('div');
    this.resultsDropdown.className = 'search-results-dropdown';
    this.resultsDropdown.hidden = true;

    this.formEl.append(this.triggerBtn, engineWrap, this.inputEl, this.closeBtn);
    this.el.append(this.formEl, this.resultsDropdown);
    parent.appendChild(this.el);

    this.renderEngines();
    this.bindEvents();
  }

  private getActiveEngine() {
    const id = store.getState().settings.searchEngineId;
    return SEARCH_ENGINES.find((e) => e.id === id) ?? SEARCH_ENGINES[0];
  }

  renderEngines(): void {
    const active = this.getActiveEngine();
    this.engineBtn.innerHTML = '';
    const label = document.createElement('span');
    label.textContent = active.shortLabel;
    this.engineBtn.append(label, createSvgIcon(UI_ICONS.ChevronDown, 13));
    this.inputEl.placeholder = `Search bookmarks or ${active.name}...`;

    this.engineDropdown.innerHTML = '';
    SEARCH_ENGINES.forEach((engine) => {
      const opt = document.createElement('button');
      opt.type = 'button';
      opt.className =
        engine.id === active.id ? 'search-engine-opt is-active' : 'search-engine-opt';
      opt.textContent = engine.name;
      opt.addEventListener('click', (e) => {
        e.stopPropagation();
        store.updateSettings({ searchEngineId: engine.id });
        this.dropdownOpen = false;
        this.engineDropdown.hidden = true;
        this.renderEngines();
        this.inputEl.focus();
      });
      this.engineDropdown.appendChild(opt);
    });
  }

  expand(): void {
    if (this.expanded) {
      this.inputEl.focus();
      return;
    }
    this.expanded = true;
    this.el.classList.add('is-expanded');
    setTimeout(() => this.inputEl.focus(), 80);
  }

  collapse(): void {
    if (!this.expanded) return;
    this.expanded = false;
    this.dropdownOpen = false;
    this.engineDropdown.hidden = true;
    this.resultsDropdown.hidden = true;
    this.matchedBookmarks = [];
    this.activeResultIndex = -1;
    this.el.classList.remove('is-expanded');
    this.inputEl.value = '';
    this.inputEl.blur();
  }

  private updateResults(): void {
    const q = this.inputEl.value.trim().toLowerCase();
    if (!q) {
      this.matchedBookmarks = [];
      this.activeResultIndex = -1;
      this.resultsDropdown.hidden = true;
      return;
    }

    const { bookmarks } = store.getState();
    this.matchedBookmarks = bookmarks
      .filter((b) => b.title.toLowerCase().includes(q) || b.url.toLowerCase().includes(q))
      .slice(0, 5);

    this.activeResultIndex = -1;
    this.renderResults();
  }

  private renderResults(): void {
    if (this.matchedBookmarks.length === 0) {
      this.resultsDropdown.hidden = true;
      return;
    }

    this.resultsDropdown.innerHTML = '';
    this.matchedBookmarks.forEach((bm, idx) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className =
        idx === this.activeResultIndex ? 'search-result-row is-active' : 'search-result-row';

      const iconEl = createBookmarkIconElement(bm.icon, bm.url, bm.title, 16);
      const title = document.createElement('span');
      title.className = 'search-result-title';
      title.textContent = bm.title;

      const host = document.createElement('span');
      host.className = 'search-result-url';
      host.textContent = bm.url.replace(/^https?:\/\//, '');

      row.append(iconEl, title, host);
      row.addEventListener('click', () => this.openUrl(bm.url));
      this.resultsDropdown.appendChild(row);
    });

    this.resultsDropdown.hidden = false;
  }

  private openUrl(targetUrl: string): void {
    const { openInNewTab } = store.getState().settings;
    if (openInNewTab) {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    } else {
      window.location.href = targetUrl;
    }
  }

  private bindEvents(): void {
    this.triggerBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!this.expanded) {
        this.expand();
      } else if (this.inputEl.value.trim()) {
        this.submitSearch();
      } else {
        this.inputEl.focus();
      }
    });

    this.engineBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.dropdownOpen = !this.dropdownOpen;
      this.engineDropdown.hidden = !this.dropdownOpen;
    });

    this.closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.collapse();
    });

    this.inputEl.addEventListener('input', () => {
      this.updateResults();
    });

    this.inputEl.addEventListener('keydown', (e) => {
      if (this.matchedBookmarks.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        this.activeResultIndex = (this.activeResultIndex + 1) % this.matchedBookmarks.length;
        this.renderResults();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        this.activeResultIndex =
          this.activeResultIndex <= 0
            ? this.matchedBookmarks.length - 1
            : this.activeResultIndex - 1;
        this.renderResults();
      }
    });

    this.formEl.addEventListener('submit', (e) => {
      e.preventDefault();
      if (this.activeResultIndex >= 0 && this.matchedBookmarks[this.activeResultIndex]) {
        this.openUrl(this.matchedBookmarks[this.activeResultIndex].url);
        return;
      }
      this.submitSearch();
    });

    document.addEventListener('click', (e) => {
      if (!this.el.contains(e.target as Node)) {
        this.dropdownOpen = false;
        this.engineDropdown.hidden = true;
        this.resultsDropdown.hidden = true;
        if (this.expanded && !this.inputEl.value.trim()) {
          this.collapse();
        }
      }
    });

    window.addEventListener('keydown', (e) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if ((e.key === '/' && !isTyping) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        this.expand();
      } else if (e.key === 'Escape' && this.expanded) {
        if (this.dropdownOpen) {
          this.dropdownOpen = false;
          this.engineDropdown.hidden = true;
        } else {
          this.collapse();
        }
      }
    });
  }

  private submitSearch(): void {
    const query = this.inputEl.value.trim();
    if (!query) return;

    let targetUrl: string;
    if (/^https?:\/\//i.test(query)) {
      targetUrl = query;
    } else if (/^[a-z0-9-]+(\.[a-z]{2,})+(:\d+)?(\/.*)?$/i.test(query)) {
      targetUrl = `https://${query}`;
    } else {
      const engine = this.getActiveEngine();
      targetUrl = engine.urlTemplate.replace('%s', encodeURIComponent(query));
    }

    this.openUrl(targetUrl);
  }
}

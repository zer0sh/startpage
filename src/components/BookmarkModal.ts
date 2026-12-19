import {
  PACK_ICONS,
  UI_ICONS,
  createBookmarkIconElement,
  createSvgIcon,
  getPackIconNames,
} from '../services/icons';
import { store } from '../services/storage';
import type { Bookmark, BookmarkIcon, IconSourceType } from '../types';

export class BookmarkModal {
  private overlay: HTMLElement;
  private editingBookmark: Bookmark | null = null;
  private selectedType: IconSourceType = 'pack';
  private selectedPackIcon = 'Globe';
  private customIconUrl = '';
  private iconSearchQuery = '';

  constructor() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'modal-overlay';
    this.overlay.hidden = true;
    document.body.appendChild(this.overlay);

    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) this.close();
    });
  }

  openNew(defaultGroupId?: string): void {
    this.editingBookmark = null;
    this.selectedType = 'pack';
    this.selectedPackIcon = 'Globe';
    this.customIconUrl = '';
    this.iconSearchQuery = '';
    this.render(defaultGroupId);
    this.overlay.hidden = false;
  }

  openEdit(bookmark: Bookmark): void {
    this.editingBookmark = bookmark;
    this.selectedType = bookmark.icon.type;
    this.selectedPackIcon = bookmark.icon.type === 'pack' ? bookmark.icon.value : 'Globe';
    this.customIconUrl = bookmark.icon.type === 'url' ? bookmark.icon.value : '';
    this.iconSearchQuery = '';
    this.render(bookmark.groupId);
    this.overlay.hidden = false;
  }

  close(): void {
    this.overlay.hidden = true;
    this.overlay.innerHTML = '';
  }

  private render(defaultGroupId?: string): void {
    const { groups } = store.getState();
    const sortedGroups = [...groups].sort((a, b) => a.order - b.order);
    const activeGroupId =
      this.editingBookmark?.groupId ?? defaultGroupId ?? sortedGroups[0]?.id ?? '';

    const card = document.createElement('div');
    card.className = 'modal-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');

    // Header
    const header = document.createElement('div');
    header.className = 'modal-header';
    const title = document.createElement('h2');
    title.textContent = this.editingBookmark ? 'Edit Bookmark' : 'New Bookmark';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'icon-btn';
    closeBtn.appendChild(createSvgIcon(UI_ICONS.X, 18));
    closeBtn.addEventListener('click', () => this.close());
    header.append(title, closeBtn);

    // Form
    const form = document.createElement('form');
    form.className = 'modal-form';

    // Name & URL row
    const nameField = this.createField('Title', 'text', 'e.g. GitHub', this.editingBookmark?.title ?? '');
    const urlField = this.createField(
      'URL',
      'text',
      'https://github.com',
      this.editingBookmark?.url ?? '',
    );

    // Group select
    const groupWrap = document.createElement('label');
    groupWrap.className = 'form-field';
    const groupLabel = document.createElement('span');
    groupLabel.textContent = 'Group';
    const groupSelect = document.createElement('select');
    sortedGroups.forEach((g) => {
      const opt = document.createElement('option');
      opt.value = g.id;
      opt.textContent = g.name;
      if (g.id === activeGroupId) opt.selected = true;
      groupSelect.appendChild(opt);
    });
    groupWrap.append(groupLabel, groupSelect);

    // Icon Picker section
    const iconSection = document.createElement('div');
    iconSection.className = 'icon-picker-section';

    const iconHeader = document.createElement('div');
    iconHeader.className = 'icon-picker-header';
    const iconTitle = document.createElement('span');
    iconTitle.className = 'form-label';
    iconTitle.textContent = 'Icon';

    const previewBox = document.createElement('div');
    previewBox.className = 'icon-live-preview';

    iconHeader.append(iconTitle, previewBox);

    // Tabs
    const tabs = document.createElement('div');
    tabs.className = 'segmented-tabs';
    const tabDefs: { id: IconSourceType; label: string }[] = [
      { id: 'pack', label: 'Icon Pack' },
      { id: 'favicon', label: 'Site Favicon' },
      { id: 'url', label: 'Custom URL' },
    ];

    const tabBody = document.createElement('div');
    tabBody.className = 'icon-tab-body';

    const updatePreview = () => {
      previewBox.innerHTML = '';
      const icon: BookmarkIcon = {
        type: this.selectedType,
        value:
          this.selectedType === 'pack'
            ? this.selectedPackIcon
            : this.selectedType === 'url'
              ? this.customIconUrl
              : '',
      };
      previewBox.appendChild(
        createBookmarkIconElement(
          icon,
          urlField.input.value.trim(),
          nameField.input.value.trim() || 'Preview',
          20,
        ),
      );
    };

    const renderTabBody = () => {
      tabBody.innerHTML = '';
      tabs.querySelectorAll('button').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.tab === this.selectedType);
      });

      if (this.selectedType === 'pack') {
        const searchInput = document.createElement('input');
        searchInput.type = 'text';
        searchInput.className = 'icon-search-input';
        searchInput.placeholder = 'Filter icons (e.g. git, mail, code)...';
        searchInput.value = this.iconSearchQuery;

        const grid = document.createElement('div');
        grid.className = 'icon-pack-grid';

        const renderGrid = () => {
          grid.innerHTML = '';
          const q = this.iconSearchQuery.trim().toLowerCase();
          const names = getPackIconNames().filter((n) => n.toLowerCase().includes(q));
          names.forEach((name) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className =
              name === this.selectedPackIcon ? 'pack-icon-btn is-selected' : 'pack-icon-btn';
            btn.title = name;
            btn.appendChild(createSvgIcon(PACK_ICONS[name], 18));
            btn.addEventListener('click', () => {
              this.selectedPackIcon = name;
              renderGrid();
              updatePreview();
            });
            grid.appendChild(btn);
          });
        };

        searchInput.addEventListener('input', () => {
          this.iconSearchQuery = searchInput.value;
          renderGrid();
        });

        renderGrid();
        tabBody.append(searchInput, grid);
      } else if (this.selectedType === 'favicon') {
        const hint = document.createElement('p');
        hint.className = 'icon-tab-hint';
        hint.textContent =
          'Automatically fetches the official favicon from the website URL above.';
        tabBody.appendChild(hint);
      } else {
        const customInput = document.createElement('input');
        customInput.type = 'url';
        customInput.className = 'icon-custom-url-input';
        customInput.placeholder = 'https://example.com/icon.png or .svg';
        customInput.value = this.customIconUrl;
        customInput.addEventListener('input', () => {
          this.customIconUrl = customInput.value;
          updatePreview();
        });
        tabBody.appendChild(customInput);
      }

      updatePreview();
    };

    tabDefs.forEach((t) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.tab = t.id;
      btn.textContent = t.label;
      btn.addEventListener('click', () => {
        this.selectedType = t.id;
        renderTabBody();
      });
      tabs.appendChild(btn);
    });

    urlField.input.addEventListener('input', () => {
      if (this.selectedType === 'favicon') updatePreview();
    });

    iconSection.append(iconHeader, tabs, tabBody);
    renderTabBody();

    // Footer actions
    const footer = document.createElement('div');
    footer.className = 'modal-footer';

    if (this.editingBookmark) {
      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'btn btn-danger';
      deleteBtn.textContent = 'Delete';
      deleteBtn.addEventListener('click', () => {
        if (this.editingBookmark) {
          store.deleteBookmark(this.editingBookmark.id);
          this.close();
        }
      });
      footer.appendChild(deleteBtn);
    }

    const spacer = document.createElement('div');
    spacer.style.flex = '1';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'btn btn-ghost';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.addEventListener('click', () => this.close());

    const saveBtn = document.createElement('button');
    saveBtn.type = 'submit';
    saveBtn.className = 'btn btn-primary';
    saveBtn.textContent = this.editingBookmark ? 'Save Changes' : 'Add Bookmark';

    footer.append(spacer, cancelBtn, saveBtn);

    form.append(nameField.wrap, urlField.wrap, groupWrap, iconSection, footer);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const rawTitle = nameField.input.value.trim();
      let rawUrl = urlField.input.value.trim();
      if (!rawTitle || !rawUrl) return;
      if (!/^https?:\/\//i.test(rawUrl)) {
        rawUrl = `https://${rawUrl}`;
      }

      const icon: BookmarkIcon = {
        type: this.selectedType,
        value:
          this.selectedType === 'pack'
            ? this.selectedPackIcon
            : this.selectedType === 'url'
              ? this.customIconUrl.trim()
              : '',
      };

      if (this.editingBookmark) {
        store.updateBookmark(this.editingBookmark.id, {
          title: rawTitle,
          url: rawUrl,
          groupId: groupSelect.value,
          icon,
        });
      } else {
        store.addBookmark({
          title: rawTitle,
          url: rawUrl,
          groupId: groupSelect.value,
          icon,
        });
      }
      this.close();
    });

    card.append(header, form);
    this.overlay.innerHTML = '';
    this.overlay.appendChild(card);

    setTimeout(() => nameField.input.focus(), 40);
  }

  private createField(labelText: string, type: string, placeholder: string, value: string) {
    const wrap = document.createElement('label');
    wrap.className = 'form-field';
    const label = document.createElement('span');
    label.textContent = labelText;
    const input = document.createElement('input');
    input.type = type;
    input.placeholder = placeholder;
    input.value = value;
    input.required = true;
    wrap.append(label, input);
    return { wrap, input };
  }
}

import { UI_ICONS, createBookmarkIconElement, createSvgIcon } from '../services/icons';
import { store } from '../services/storage';
import type { Bookmark, BookmarkGroup } from '../types';
import type { BookmarkModal } from './BookmarkModal';

export class BookmarksDock {
  private el: HTMLElement;
  private modal: BookmarkModal;
  private editMode = false;
  private draggedBookmarkId: string | null = null;
  private draggedGroupId: string | null = null;

  constructor(parent: HTMLElement, modal: BookmarkModal) {
    this.modal = modal;
    this.el = document.createElement('section');
    this.el.className = 'bookmarks-dock';
    this.el.setAttribute('aria-label', 'Bookmarks');
    parent.appendChild(this.el);

    this.render();
    store.subscribe(() => this.render());
  }

  render(): void {
    const { groups, bookmarks, settings } = store.getState();
    const sortedGroups = [...groups].sort((a, b) => a.order - b.order);

    this.el.innerHTML = '';
    this.el.classList.toggle('is-edit-mode', this.editMode);
    this.el.classList.toggle('is-square-cards', settings.bookmarkLayout === 'square');

    // Subtle toolbar
    const toolbar = document.createElement('div');
    toolbar.className = 'dock-toolbar';

    const addBmBtn = document.createElement('button');
    addBmBtn.type = 'button';
    addBmBtn.className = 'dock-pill-btn';
    addBmBtn.append(createSvgIcon(UI_ICONS.Plus, 14), document.createTextNode('Bookmark'));
    addBmBtn.addEventListener('click', () => this.modal.openNew());

    const addGrpBtn = document.createElement('button');
    addGrpBtn.type = 'button';
    addGrpBtn.className = 'dock-pill-btn';
    addGrpBtn.append(createSvgIcon(UI_ICONS.Folder, 14), document.createTextNode('Group'));
    addGrpBtn.addEventListener('click', () => {
      const name = window.prompt('New group name:', 'Workspace');
      if (name && name.trim()) {
        store.addGroup(name.trim());
      }
    });

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = this.editMode ? 'dock-pill-btn is-active' : 'dock-pill-btn';
    editBtn.append(
      createSvgIcon(this.editMode ? UI_ICONS.Check : UI_ICONS.Edit3, 14),
      document.createTextNode(this.editMode ? 'Done' : 'Organize'),
    );
    editBtn.addEventListener('click', () => {
      this.editMode = !this.editMode;
      this.render();
    });

    toolbar.append(addBmBtn, addGrpBtn, editBtn);
    this.el.appendChild(toolbar);

    // Groups Grid
    const groupsGrid = document.createElement('div');
    groupsGrid.className = 'groups-grid';

    sortedGroups.forEach((group) => {
      const groupBms = bookmarks
        .filter((b) => b.groupId === group.id)
        .sort((a, b) => a.order - b.order);

      const groupCard = this.createGroupCard(group, groupBms, settings.openInNewTab, sortedGroups.length > 1);
      groupsGrid.appendChild(groupCard);
    });

    this.el.appendChild(groupsGrid);
  }

  private createGroupCard(
    group: BookmarkGroup,
    groupBms: Bookmark[],
    openInNewTab: boolean,
    canDeleteGroup: boolean,
  ): HTMLElement {
    const card = document.createElement('div');
    card.className = 'group-card';
    card.dataset.groupId = group.id;

    // Group Header
    const header = document.createElement('div');
    header.className = 'group-header';

    if (this.editMode) {
      header.draggable = true;
      header.addEventListener('dragstart', (e) => {
        this.draggedGroupId = group.id;
        this.draggedBookmarkId = null;
        e.dataTransfer?.setData('text/plain', `group:${group.id}`);
        card.classList.add('is-dragging');
      });
      header.addEventListener('dragend', () => {
        this.draggedGroupId = null;
        card.classList.remove('is-dragging');
      });
    }

    const titleWrap = document.createElement('div');
    titleWrap.className = 'group-title-wrap';

    if (this.editMode) {
      const grip = document.createElement('span');
      grip.className = 'drag-grip';
      grip.appendChild(createSvgIcon(UI_ICONS.GripVertical, 14));
      titleWrap.appendChild(grip);
    }

    const titleBtn = document.createElement('button');
    titleBtn.type = 'button';
    titleBtn.className = 'group-title-btn';
    titleBtn.textContent = group.name;
    titleBtn.title = group.collapsed ? 'Expand group' : 'Collapse group';
    titleBtn.addEventListener('click', () => {
      if (this.editMode) {
        const nextName = window.prompt('Rename group:', group.name);
        if (nextName && nextName.trim()) {
          store.renameGroup(group.id, nextName.trim());
        }
      } else {
        store.toggleGroupCollapsed(group.id);
      }
    });
    titleWrap.appendChild(titleBtn);

    const actions = document.createElement('div');
    actions.className = 'group-actions';

    const quickAdd = document.createElement('button');
    quickAdd.type = 'button';
    quickAdd.className = 'group-action-btn';
    quickAdd.title = `Add bookmark to ${group.name}`;
    quickAdd.appendChild(createSvgIcon(UI_ICONS.Plus, 14));
    quickAdd.addEventListener('click', () => this.modal.openNew(group.id));
    actions.appendChild(quickAdd);

    if (this.editMode && canDeleteGroup) {
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'group-action-btn is-danger';
      delBtn.title = 'Delete group (moves bookmarks to first group)';
      delBtn.appendChild(createSvgIcon(UI_ICONS.Trash2, 13));
      delBtn.addEventListener('click', () => store.deleteGroup(group.id));
      actions.appendChild(delBtn);
    }

    header.append(titleWrap, actions);
    card.appendChild(header);

    // Group Drag-over / Drop handling (for both bookmarks and group reordering)
    card.addEventListener('dragover', (e) => {
      e.preventDefault();
      card.classList.add('is-drop-target');
    });
    card.addEventListener('dragleave', (e) => {
      if (!card.contains(e.relatedTarget as Node)) {
        card.classList.remove('is-drop-target');
      }
    });
    card.addEventListener('drop', (e) => {
      e.preventDefault();
      card.classList.remove('is-drop-target');
      if (this.draggedGroupId && this.draggedGroupId !== group.id) {
        store.reorderGroups(this.draggedGroupId, group.id);
        this.draggedGroupId = null;
      } else if (this.draggedBookmarkId) {
        store.moveBookmark(this.draggedBookmarkId, group.id);
        this.draggedBookmarkId = null;
      }
    });

    if (!group.collapsed) {
      const list = document.createElement('div');
      list.className = 'bookmarks-list';

      if (groupBms.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'group-empty';
        empty.textContent = 'Drop bookmarks here';
        list.appendChild(empty);
      } else {
        groupBms.forEach((bm) => {
          list.appendChild(this.createBookmarkItem(bm, openInNewTab));
        });
      }

      card.appendChild(list);
    }

    return card;
  }

  private createBookmarkItem(bm: Bookmark, openInNewTab: boolean): HTMLElement {
    const item = document.createElement('div');
    item.className = 'bm-item';
    item.draggable = true;
    item.dataset.bmId = bm.id;

    item.addEventListener('dragstart', (e) => {
      e.stopPropagation();
      this.draggedBookmarkId = bm.id;
      this.draggedGroupId = null;
      e.dataTransfer?.setData('text/plain', bm.id);
      item.classList.add('is-dragging');
    });

    item.addEventListener('dragend', () => {
      this.draggedBookmarkId = null;
      item.classList.remove('is-dragging');
    });

    item.addEventListener('dragover', (e) => {
      if (!this.draggedBookmarkId || this.draggedBookmarkId === bm.id) return;
      e.preventDefault();
      e.stopPropagation();
      item.classList.add('is-drop-before');
    });

    item.addEventListener('dragleave', () => {
      item.classList.remove('is-drop-before');
    });

    item.addEventListener('drop', (e) => {
      if (!this.draggedBookmarkId || this.draggedBookmarkId === bm.id) return;
      e.preventDefault();
      e.stopPropagation();
      item.classList.remove('is-drop-before');
      store.moveBookmark(this.draggedBookmarkId, bm.groupId, bm.id);
      this.draggedBookmarkId = null;
    });

    const link = document.createElement('a');
    link.className = 'bm-link';
    link.href = bm.url;
    if (openInNewTab) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }

    const isSquare = store.getState().settings.bookmarkLayout === 'square';
    const iconEl = createBookmarkIconElement(bm.icon, bm.url, bm.title, isSquare ? 26 : 18);
    const titleEl = document.createElement('span');
    titleEl.className = 'bm-title';
    titleEl.textContent = bm.title;

    link.append(iconEl, titleEl);

    const editTrigger = document.createElement('button');
    editTrigger.type = 'button';
    editTrigger.className = 'bm-edit-btn';
    editTrigger.title = 'Edit bookmark';
    editTrigger.appendChild(createSvgIcon(UI_ICONS.Edit3, 13));
    editTrigger.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.modal.openEdit(bm);
    });

    item.append(link, editTrigger);
    return item;
  }
}

import { UI_ICONS, createSvgIcon } from '../services/icons';
import { store } from '../services/storage';
import type { WidgetId } from '../types';

interface RegisteredWidget {
  id: WidgetId;
  label: string;
  el: HTMLElement;
}

export class LayoutEditor {
  private widgets: RegisteredWidget[] = [];
  private active = false;
  private bannerEl: HTMLElement;
  private toggleFab: HTMLButtonElement;

  constructor(toggleFab: HTMLButtonElement) {
    this.toggleFab = toggleFab;

    this.bannerEl = document.createElement('div');
    this.bannerEl.className = 'layout-edit-banner';
    this.bannerEl.hidden = true;

    const label = document.createElement('span');
    label.className = 'layout-edit-text';
    label.textContent = 'Edit Layout · Drag any widget to move';

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'btn btn-ghost layout-edit-btn';
    resetBtn.textContent = 'Reset';
    resetBtn.addEventListener('click', () => {
      store.resetWidgetOffsets();
      this.applyOffsets();
    });

    const doneBtn = document.createElement('button');
    doneBtn.type = 'button';
    doneBtn.className = 'btn btn-primary layout-edit-btn';
    doneBtn.append(createSvgIcon(UI_ICONS.Check, 14), document.createTextNode('Done'));
    doneBtn.addEventListener('click', () => this.setActive(false));

    this.bannerEl.append(label, resetBtn, doneBtn);
    document.body.appendChild(this.bannerEl);

    this.toggleFab.addEventListener('click', () => this.setActive(!this.active));

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.active) {
        this.setActive(false);
      }
    });
  }

  register(id: WidgetId, label: string, el: HTMLElement): void {
    el.classList.add('movable-widget');
    el.dataset.widgetId = id;
    el.dataset.widgetLabel = label;

    this.widgets.push({ id, label, el });
    this.bindDrag(id, el);
    this.applyOffsets();
  }

  setActive(next: boolean): void {
    this.active = next;
    document.body.classList.toggle('is-layout-editing', next);
    this.bannerEl.hidden = !next;
    this.toggleFab.classList.toggle('is-active', next);
  }

  applyOffsets(): void {
    const offsets = store.getState().settings.widgetOffsets;
    this.widgets.forEach(({ id, el }) => {
      const pos = offsets[id] ?? { x: 0, y: 0 };
      el.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
    });
  }

  private bindDrag(id: WidgetId, el: HTMLElement): void {
    let dragging = false;
    let startPointerX = 0;
    let startPointerY = 0;
    let originX = 0;
    let originY = 0;
    let currentX = 0;
    let currentY = 0;

    el.addEventListener(
      'pointerdown',
      (e) => {
        if (!this.active) return;
        if (e.button !== 0) return;

        e.preventDefault();
        e.stopPropagation();

        const saved = store.getState().settings.widgetOffsets[id] ?? { x: 0, y: 0 };
        originX = saved.x;
        originY = saved.y;
        currentX = originX;
        currentY = originY;
        startPointerX = e.clientX;
        startPointerY = e.clientY;
        dragging = true;

        el.classList.add('is-widget-dragging');
        el.setPointerCapture(e.pointerId);
      },
      true,
    );

    el.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startPointerX;
      const dy = e.clientY - startPointerY;
      currentX = Math.round(originX + dx);
      currentY = Math.round(originY + dy);
      el.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
    });

    const finishDrag = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      el.classList.remove('is-widget-dragging');
      if (el.hasPointerCapture(e.pointerId)) {
        el.releasePointerCapture(e.pointerId);
      }
      store.setWidgetOffset(id, { x: currentX, y: currentY });
    };

    el.addEventListener('pointerup', finishDrag);
    el.addEventListener('pointercancel', finishDrag);
  }
}

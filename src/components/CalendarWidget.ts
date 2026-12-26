import { UI_ICONS, createSvgIcon } from '../services/icons';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export class CalendarWidget {
  private el: HTMLElement;
  private viewYear: number;
  private viewMonth: number;

  constructor(parent: HTMLElement) {
    const now = new Date();
    this.viewYear = now.getFullYear();
    this.viewMonth = now.getMonth();

    this.el = document.createElement('section');
    this.el.className = 'calendar-widget';
    this.el.setAttribute('aria-label', 'Calendar');
    parent.appendChild(this.el);

    this.render();
  }

  private shiftMonth(delta: number): void {
    const d = new Date(this.viewYear, this.viewMonth + delta, 1);
    this.viewYear = d.getFullYear();
    this.viewMonth = d.getMonth();
    this.render();
  }

  private resetToday(): void {
    const now = new Date();
    this.viewYear = now.getFullYear();
    this.viewMonth = now.getMonth();
    this.render();
  }

  render(): void {
    const today = new Date();
    const isCurrentMonth =
      today.getFullYear() === this.viewYear && today.getMonth() === this.viewMonth;

    const monthTitle = new Date(this.viewYear, this.viewMonth, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });

    const firstDayOfWeek = new Date(this.viewYear, this.viewMonth, 1).getDay();
    const daysInMonth = new Date(this.viewYear, this.viewMonth + 1, 0).getDate();

    this.el.innerHTML = '';

    const header = document.createElement('div');
    header.className = 'cal-header';

    const miniPill = document.createElement('button');
    miniPill.type = 'button';
    miniPill.className = 'cal-mini-pill';
    miniPill.textContent = today.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
    miniPill.title = 'Toggle full calendar';
    miniPill.addEventListener('click', () => {
      this.el.classList.toggle('is-mini-expanded');
    });
    this.el.appendChild(miniPill);

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'cal-nav-btn';
    prevBtn.title = 'Previous month';
    prevBtn.appendChild(createSvgIcon(UI_ICONS.ChevronLeft, 14));
    prevBtn.addEventListener('click', () => this.shiftMonth(-1));

    const titleBtn = document.createElement('button');
    titleBtn.type = 'button';
    titleBtn.className = 'cal-title';
    titleBtn.textContent = monthTitle;
    titleBtn.title = 'Jump to current month';
    titleBtn.addEventListener('click', () => this.resetToday());

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'cal-nav-btn';
    nextBtn.title = 'Next month';
    nextBtn.appendChild(createSvgIcon(UI_ICONS.ChevronRight, 14));
    nextBtn.addEventListener('click', () => this.shiftMonth(1));

    header.append(prevBtn, titleBtn, nextBtn);
    this.el.appendChild(header);

    const grid = document.createElement('div');
    grid.className = 'cal-grid';

    WEEKDAYS.forEach((day) => {
      const cell = document.createElement('div');
      cell.className = 'cal-weekday';
      cell.textContent = day;
      grid.appendChild(cell);
    });

    for (let i = 0; i < firstDayOfWeek; i++) {
      const empty = document.createElement('div');
      empty.className = 'cal-day cal-day-empty';
      grid.appendChild(empty);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const cell = document.createElement('div');
      const isToday = isCurrentMonth && d === today.getDate();
      cell.className = isToday ? 'cal-day cal-day-today' : 'cal-day';
      cell.textContent = String(d);
      grid.appendChild(cell);
    }

    this.el.appendChild(grid);
  }
}

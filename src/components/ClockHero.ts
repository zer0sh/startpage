export class ClockHero {
  private el: HTMLElement;
  private clockDisplayEl: HTMLElement;
  private hoursEl: HTMLElement;
  private minsEl: HTMLElement;
  private barFillEl: HTMLElement;
  private percentEl: HTMLElement;
  private promptEl: HTMLElement;
  private use24Hour = true;
  private showPrompt = true;
  private timerId: number | null = null;

  constructor(parent: HTMLElement) {
    this.el = document.createElement('section');
    this.el.className = 'clock-hero';
    this.el.setAttribute('aria-label', 'Clock and day progress');

    this.clockDisplayEl = document.createElement('div');
    this.clockDisplayEl.className = 'clock-display';

    this.hoursEl = document.createElement('span');
    const dotEl = document.createElement('span');
    dotEl.className = 'clock-dot';
    dotEl.textContent = '•';
    this.minsEl = document.createElement('span');

    this.clockDisplayEl.append(this.hoursEl, dotEl, this.minsEl);

    const progressWrap = document.createElement('div');
    progressWrap.className = 'day-progress-wrap';

    const progressTrack = document.createElement('div');
    progressTrack.className = 'day-progress-track';
    this.barFillEl = document.createElement('div');
    this.barFillEl.className = 'day-progress-fill';
    progressTrack.appendChild(this.barFillEl);

    this.percentEl = document.createElement('div');
    this.percentEl.className = 'day-progress-label';

    progressWrap.append(progressTrack, this.percentEl);

    this.promptEl = document.createElement('p');
    this.promptEl.className = 'clock-prompt';

    this.el.append(this.clockDisplayEl, progressWrap, this.promptEl);
    parent.appendChild(this.el);

    this.update();
    this.timerId = window.setInterval(() => this.update(), 1000);
  }

  configure(use24Hour: boolean, showPrompt: boolean, clockSize: number): void {
    this.use24Hour = use24Hour;
    this.showPrompt = showPrompt;
    this.clockDisplayEl.style.fontSize = `clamp(3rem, ${Math.round(clockSize * 0.1)}vw, ${clockSize}px)`;
    this.promptEl.style.display = showPrompt ? '' : 'none';
    this.update();
  }

  private getPromptText(now: Date): string {
    const h = now.getHours();
    const hh = String(h).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const timeStr = `${hh}:${mm}`;

    if (h < 5) return `It's ${timeStr}. Late night focus?`;
    if (h < 12) return `It's ${timeStr}. Good morning, ready to build?`;
    if (h < 18) return `It's ${timeStr}. Keep the momentum going.`;
    return `It's ${timeStr}. What are you doing?`;
  }

  private update(): void {
    const now = new Date();
    let hours = now.getHours();
    if (!this.use24Hour) {
      hours = hours % 12 || 12;
    }

    this.hoursEl.textContent = String(hours).padStart(2, '0');
    this.minsEl.textContent = String(now.getMinutes()).padStart(2, '0');

    const secondsToday = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    const pct = Math.max(0, Math.min(100, Math.round((secondsToday / 86400) * 100)));

    this.barFillEl.style.width = `${pct}%`;
    this.percentEl.textContent = `${pct}%`;

    if (this.showPrompt) {
      this.promptEl.textContent = this.getPromptText(now);
    }
  }

  destroy(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
    }
  }
}

import type { BackgroundStyle } from '../types';

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildSmoothMountainPath(
  width: number,
  height: number,
  baseY: number,
  amplitudeA: number,
  amplitudeB: number,
  freqA: number,
  freqB: number,
  phase: number,
): string {
  const points: { x: number; y: number }[] = [];
  const step = 120;

  for (let x = -step; x <= width + step * 2; x += step) {
    const y =
      baseY +
      Math.sin(x * freqA + phase) * amplitudeA +
      Math.cos(x * freqB + phase * 1.7) * amplitudeB;
    points.push({ x, y: Math.max(24, Math.min(height - 30, y)) });
  }

  const d: string[] = [`M 0 ${height}`, `L ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`];

  for (let i = 0; i < points.length - 1; i++) {
    const curr = points[i];
    const next = points[i + 1];
    const midX = (curr.x + next.x) / 2;
    const midY = (curr.y + next.y) / 2;
    d.push(`Q ${curr.x.toFixed(1)} ${curr.y.toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`);
  }

  const last = points[points.length - 1];
  d.push(`L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`, `L ${width} ${height}`, 'Z');
  return d.join(' ');
}

export class ForestBackground {
  private container: HTMLElement;
  private layers: HTMLElement[] = [];
  private parallaxEnabled = true;
  private currentStyle: BackgroundStyle = 'mountains';
  private currentWallpaper = '';

  constructor(parent: HTMLElement) {
    this.container = document.createElement('div');
    this.container.className = 'forest-bg';
    this.container.setAttribute('aria-hidden', 'true');
    parent.appendChild(this.container);
    this.render();
    this.bindParallax();
  }

  setParallax(enabled: boolean): void {
    this.parallaxEnabled = enabled;
    if (!enabled) {
      this.layers.forEach((layer) => {
        layer.style.transform = 'translate3d(0, 0, 0)';
      });
    }
  }

  configure(style: BackgroundStyle, wallpaperUrl: string, parallaxEnabled: boolean): void {
    this.setParallax(parallaxEnabled);
    if (style === this.currentStyle && wallpaperUrl === this.currentWallpaper) return;
    this.currentStyle = style;
    this.currentWallpaper = wallpaperUrl;
    this.render();
  }

  private render(): void {
    this.container.innerHTML = '';
    this.layers = [];
    this.container.dataset.bgStyle = this.currentStyle;

    if (this.currentStyle === 'mountains') {
      this.renderMountains();
    } else if (this.currentStyle === 'starry') {
      this.renderStarryNight();
    } else if (this.currentStyle === 'gradient') {
      const grad = document.createElement('div');
      grad.className = 'bg-gradient-layer';
      this.container.appendChild(grad);
    } else if (this.currentStyle === 'wallpaper' && this.currentWallpaper.trim()) {
      const wp = document.createElement('div');
      wp.className = 'bg-wallpaper-layer';
      wp.style.backgroundImage = `url("${this.currentWallpaper.trim()}")`;
      this.layers.push(wp);
      this.container.appendChild(wp);
    }
  }

  private renderMountains(): void {
    const W = 1920;
    const H = 560;
    const svgNS = 'http://www.w3.org/2000/svg';

    const layerConfigs = [
      {
        className: 'forest-layer forest-layer-1',
        d: buildSmoothMountainPath(W, H, 140, 48, 24, 0.0028, 0.0062, 0.4),
        depth: 0.4,
      },
      {
        className: 'forest-layer forest-layer-2',
        d: buildSmoothMountainPath(W, H, 210, 44, 22, 0.0034, 0.0074, 1.9),
        depth: 0.8,
      },
      {
        className: 'forest-layer forest-layer-3',
        d: buildSmoothMountainPath(W, H, 285, 40, 18, 0.0031, 0.0068, 3.5),
        depth: 1.3,
      },
      {
        className: 'forest-layer forest-layer-4',
        d: buildSmoothMountainPath(W, H, 360, 34, 16, 0.0038, 0.0081, 5.1),
        depth: 1.9,
      },
      {
        className: 'forest-layer forest-layer-5',
        d: buildSmoothMountainPath(W, H, 435, 28, 14, 0.0032, 0.007, 6.8),
        depth: 2.6,
      },
    ];

    layerConfigs.forEach((cfg) => {
      const svg = document.createElementNS(svgNS, 'svg');
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.setAttribute('preserveAspectRatio', 'none');
      svg.setAttribute('class', cfg.className);
      svg.dataset.depth = String(cfg.depth);

      const path = document.createElementNS(svgNS, 'path');
      path.setAttribute('d', cfg.d);
      svg.appendChild(path);

      this.layers.push(svg as unknown as HTMLElement);
      this.container.appendChild(svg);
    });
  }

  private renderStarryNight(): void {
    const W = 1920;
    const H = 1080;
    const svgNS = 'http://www.w3.org/2000/svg';

    const sky = document.createElement('div');
    sky.className = 'bg-starry-sky';
    this.container.appendChild(sky);

    const starLayers = [
      { count: 140, minR: 0.7, maxR: 1.3, minOp: 0.25, maxOp: 0.6, depth: 0.5, seed: 701 },
      { count: 80, minR: 1.1, maxR: 1.8, minOp: 0.45, maxOp: 0.85, depth: 1.2, seed: 802 },
      { count: 35, minR: 1.6, maxR: 2.4, minOp: 0.7, maxOp: 1.0, depth: 2.2, seed: 903 },
    ];

    starLayers.forEach((cfg) => {
      const rand = mulberry32(cfg.seed);
      const svg = document.createElementNS(svgNS, 'svg');
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
      svg.setAttribute('class', 'starry-layer');
      svg.dataset.depth = String(cfg.depth);

      for (let i = 0; i < cfg.count; i++) {
        const circle = document.createElementNS(svgNS, 'circle');
        const cx = (rand() * W).toFixed(1);
        const cy = (rand() * H).toFixed(1);
        const r = (cfg.minR + rand() * (cfg.maxR - cfg.minR)).toFixed(2);
        const op = (cfg.minOp + rand() * (cfg.maxOp - cfg.minOp)).toFixed(2);

        circle.setAttribute('cx', cx);
        circle.setAttribute('cy', cy);
        circle.setAttribute('r', r);
        circle.setAttribute('fill', '#ffffff');
        circle.setAttribute('opacity', op);
        svg.appendChild(circle);
      }

      this.layers.push(svg as unknown as HTMLElement);
      this.container.appendChild(svg);
    });
  }

  private bindParallax(): void {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    let targetX = 0;
    let targetY = 0;

    window.addEventListener(
      'mousemove',
      (e) => {
        if (!this.parallaxEnabled) return;
        targetX = (e.clientX / window.innerWidth - 0.5) * 2;
        targetY = (e.clientY / window.innerHeight - 0.5) * 2;
        if (!rafId) {
          rafId = requestAnimationFrame(() => {
            rafId = 0;
            this.layers.forEach((layer) => {
              const depth = Number(layer.dataset.depth ?? 1);
              const tx = (-targetX * depth * 7).toFixed(2);
              const ty = (-targetY * depth * 3).toFixed(2);
              layer.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
            });
          });
        }
      },
      { passive: true },
    );
  }
}

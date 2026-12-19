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
  private layers: SVGElement[] = [];
  private parallaxEnabled = true;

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

  private render(): void {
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

      this.layers.push(svg);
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

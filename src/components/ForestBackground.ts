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

function buildMountainPath(width: number, height: number, baseY: number, seed: number): string {
  const rand = mulberry32(seed);
  const points: string[] = [`M 0 ${height}`, `L 0 ${baseY}`];
  const step = 45;

  let y = baseY;
  for (let x = 0; x <= width + step; x += step) {
    const wave =
      Math.sin(x * 0.004 + seed) * 28 +
      Math.cos(x * 0.011 + seed * 2) * 16 +
      (rand() - 0.5) * 18;
    y = Math.max(25, Math.min(height - 40, baseY + wave));
    points.push(`L ${x.toFixed(1)} ${y.toFixed(1)}`);
  }

  points.push(`L ${width} ${height}`, 'Z');
  return points.join(' ');
}

function buildPineRidgePath(
  width: number,
  height: number,
  baseY: number,
  treeHeightMin: number,
  treeHeightMax: number,
  treeWidth: number,
  seed: number,
): string {
  const rand = mulberry32(seed);
  const points: string[] = [`M 0 ${height}`, `L 0 ${baseY}`];

  let x = -10;
  while (x < width + 20) {
    const w = treeWidth * (0.72 + rand() * 0.6);
    const h = treeHeightMin + rand() * (treeHeightMax - treeHeightMin);
    const ridgeWave = Math.sin(x * 0.0035 + seed) * 24 + Math.cos(x * 0.009) * 12;
    const valleyY = baseY + ridgeWave;
    const peakY = Math.max(12, valleyY - h);
    const peakX = x + w * 0.5;
    const rightX = x + w;

    // Slight jagged pine branch notches on left and right slopes
    const notch1X = x + w * 0.22;
    const notch1Y = valleyY - h * 0.42;
    const notch2X = x + w * 0.28;
    const notch2Y = valleyY - h * 0.36;

    const notch3X = x + w * 0.72;
    const notch3Y = valleyY - h * 0.38;
    const notch4X = x + w * 0.78;
    const notch4Y = valleyY - h * 0.45;

    points.push(`L ${x.toFixed(1)} ${valleyY.toFixed(1)}`);
    points.push(`L ${notch1X.toFixed(1)} ${notch1Y.toFixed(1)}`);
    points.push(`L ${notch2X.toFixed(1)} ${notch2Y.toFixed(1)}`);
    points.push(`L ${peakX.toFixed(1)} ${peakY.toFixed(1)}`);
    points.push(`L ${notch3X.toFixed(1)} ${notch3Y.toFixed(1)}`);
    points.push(`L ${notch4X.toFixed(1)} ${notch4Y.toFixed(1)}`);
    points.push(`L ${rightX.toFixed(1)} ${(valleyY + (rand() - 0.5) * 6).toFixed(1)}`);

    x += w * (0.62 + rand() * 0.25);
  }

  points.push(`L ${width + 20} ${height}`, 'Z');
  return points.join(' ');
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
        d: buildMountainPath(W, H, 130, 101),
        depth: 0.4,
      },
      {
        className: 'forest-layer forest-layer-2',
        d: buildPineRidgePath(W, H, 190, 42, 85, 34, 202),
        depth: 0.8,
      },
      {
        className: 'forest-layer forest-layer-3',
        d: buildPineRidgePath(W, H, 265, 48, 92, 36, 303),
        depth: 1.3,
      },
      {
        className: 'forest-layer forest-layer-4',
        d: buildPineRidgePath(W, H, 345, 52, 96, 38, 404),
        depth: 1.9,
      },
      {
        className: 'forest-layer forest-layer-5',
        d: buildPineRidgePath(W, H, 430, 56, 104, 42, 505),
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

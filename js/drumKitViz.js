import { DRUM_MAP } from './songData.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}, text = null) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) node.setAttribute(k, String(v));
  }
  if (text !== null) node.textContent = text;
  return node;
}

const KIT_PIECES = [
  { id: 'BD', cx: 340, cy: 175, r: 46, kind: 'drum', label: 'Kick', sub: 'BD' },
  { id: 'T1', cx: 286, cy: 102, r: 34, kind: 'drum', label: 'High Tom', sub: 'T1' },
  { id: 'T2', cx: 394, cy: 102, r: 36, kind: 'drum', label: 'Mid Tom', sub: 'T2' },
  { id: 'SD', cx: 224, cy: 168, r: 38, kind: 'drum', label: 'Snare', sub: 'SD / RS' },
  { id: 'FT', cx: 468, cy: 164, r: 44, kind: 'drum', label: 'Floor Tom', sub: 'FT' },
  { id: 'HH', cx: 132, cy: 144, r: 35, kind: 'cymbal', label: 'Hi-Hat', sub: 'HH / HO / HF' },
  { id: 'CR', cx: 184, cy: 62, r: 42, kind: 'cymbal', label: 'Crash 1', sub: 'CR1' },
  { id: 'RD', cx: 492, cy: 78, r: 48, kind: 'cymbal', label: 'Ride / Bell', sub: 'RD / RB' },
  { id: 'CR2', cx: 586, cy: 122, r: 40, kind: 'cymbal', label: 'Crash 2', sub: 'CR2' },
  { id: 'TB', cx: 88, cy: 72, r: 24, kind: 'perc', label: 'Tamb', sub: 'TB' }
];

// Map sub-articulations to visual kit piece ID
const CODE_TO_PIECE = {
  CR: 'CR',
  CR2: 'CR2',
  RD: 'RD',
  RB: 'RD',
  HH: 'HH',
  HO: 'HH',
  HF: 'HH',
  T1: 'T1',
  T2: 'T2',
  SD: 'SD',
  RS: 'SD',
  FT: 'FT',
  BD: 'BD',
  TB: 'TB'
};

export class DrumKitVisualizer {
  constructor(containerEl, onAudition) {
    this.container = containerEl;
    this.onAudition = onAudition;
    this.pieceGroups = new Map();
    this.hitTimers = new Map();
    this.lastHitEl = null;
    this.render();
  }

  render() {
    this.container.innerHTML = '';
    this.pieceGroups.clear();

    const header = document.createElement('div');
    header.className = 'kit-viz-header';
    header.innerHTML = `
      <div class="kit-viz-title">
        <span class="kit-viz-dot"></span>
        <span>Interactive 5-Piece Kit Visualizer</span>
        <span class="kit-viz-hint">Click any drum or cymbal to audition sound</span>
      </div>
      <div class="kit-viz-status">
        <span id="kit-last-hit" class="kit-last-hit-badge">Ready</span>
        <div class="kit-articulation-pills">
          <button type="button" class="kit-mini-btn" data-audition="HO" title="Open Hi-Hat">Open HH</button>
          <button type="button" class="kit-mini-btn" data-audition="HF" title="Hi-Hat Pedal">HH Pedal</button>
          <button type="button" class="kit-mini-btn" data-audition="RS" title="Snare Cross-Stick">Cross-Stick</button>
          <button type="button" class="kit-mini-btn" data-audition="RB" title="Ride Bell">Ride Bell</button>
        </div>
      </div>
    `;
    this.container.appendChild(header);
    this.lastHitEl = header.querySelector('#kit-last-hit');

    header.querySelectorAll('[data-audition]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const code = btn.getAttribute('data-audition');
        if (this.onAudition) this.onAudition(code);
      });
    });

    const svg = el('svg', {
      class: 'kit-svg',
      viewBox: '0 0 680 236',
      role: 'img',
      'aria-label': 'Interactive 5-piece drum kit visualizer'
    });

    // Subtle drum rug silhouette
    svg.appendChild(
      el('rect', {
        class: 'kit-rug',
        x: 34,
        y: 14,
        width: 612,
        height: 210,
        rx: 18
      })
    );

    // Hardware stands
    const stands = [
      [112, 174, 94, 206],
      [184, 62, 238, 128],
      [492, 78, 434, 130],
      [586, 122, 520, 162],
      [286, 102, 340, 142],
      [394, 102, 340, 142]
    ];
    stands.forEach(([x1, y1, x2, y2]) => {
      svg.appendChild(el('line', { class: 'kit-hardware-arm', x1, y1, x2, y2 }));
    });

    // Render pieces
    KIT_PIECES.forEach((p) => {
      const g = el('g', {
        class: `kit-piece kit-piece-${p.kind}`,
        'data-piece': p.id,
        tabindex: '0',
        role: 'button',
        'aria-label': `Play ${p.label}`
      });

      // Ripple ring (animates on trigger)
      const ripple = el('circle', {
        class: 'kit-hit-ripple',
        cx: p.cx,
        cy: p.cy,
        r: p.r
      });
      g.appendChild(ripple);

      if (p.kind === 'cymbal') {
        g.appendChild(el('circle', { class: 'kit-cymbal-body', cx: p.cx, cy: p.cy, r: p.r }));
        g.appendChild(el('circle', { class: 'kit-cymbal-grooves', cx: p.cx, cy: p.cy, r: p.r * 0.72 }));
        g.appendChild(el('circle', { class: 'kit-cymbal-bell', cx: p.cx, cy: p.cy, r: p.r * 0.25 }));
        g.appendChild(el('circle', { class: 'kit-cymbal-hole', cx: p.cx, cy: p.cy, r: 3.2 }));
      } else if (p.kind === 'perc') {
        g.appendChild(el('circle', { class: 'kit-perc-ring', cx: p.cx, cy: p.cy, r: p.r }));
        for (let a = 0; a < 6; a++) {
          const rad = (a * Math.PI) / 3;
          g.appendChild(
            el('circle', {
              class: 'kit-perc-jingle',
              cx: p.cx + Math.cos(rad) * (p.r - 4),
              cy: p.cy + Math.sin(rad) * (p.r - 4),
              r: 3.5
            })
          );
        }
      } else {
        g.appendChild(el('circle', { class: 'kit-drum-shell', cx: p.cx, cy: p.cy, r: p.r + 3 }));
        g.appendChild(el('circle', { class: 'kit-drum-head', cx: p.cx, cy: p.cy, r: p.r - 1 }));
        if (p.id === 'BD') {
          g.appendChild(
            el('rect', {
              class: 'kit-kick-pedal',
              x: p.cx - 12,
              y: p.cy + p.r - 6,
              width: 24,
              height: 22,
              rx: 4
            })
          );
        }
      }

      // Labels
      g.appendChild(
        el(
          'text',
          {
            class: 'kit-piece-label',
            x: p.cx,
            y: p.kind === 'cymbal' ? p.cy + p.r * 0.56 : p.cy - 2,
            'text-anchor': 'middle'
          },
          p.label
        )
      );
      g.appendChild(
        el(
          'text',
          {
            class: 'kit-piece-sub',
            x: p.cx,
            y: p.kind === 'cymbal' ? p.cy + p.r * 0.8 : p.cy + 12,
            'text-anchor': 'middle'
          },
          p.sub
        )
      );

      const triggerAudition = () => {
        if (this.onAudition) this.onAudition(p.id);
      };
      g.addEventListener('click', triggerAudition);
      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerAudition();
        }
      });

      this.pieceGroups.set(p.id, { group: g, ripple, baseR: p.r });
      svg.appendChild(g);
    });

    this.container.appendChild(svg);
  }

  triggerHit(drumCode, vel = 0.85) {
    const pieceId = CODE_TO_PIECE[drumCode] || drumCode;
    const entry = this.pieceGroups.get(pieceId);
    if (!entry) return;

    if (this.lastHitEl && DRUM_MAP[drumCode]) {
      this.lastHitEl.textContent = `${DRUM_MAP[drumCode].name} (${drumCode})`;
    }

    entry.group.classList.remove('hit-active');
    // Force reflow for crisp re-trigger on rapid 16th fills
    void entry.group.getBoundingClientRect();
    entry.group.classList.add('hit-active');
    entry.group.style.setProperty('--hit-intensity', Math.min(1, Math.max(0.35, vel)));

    const prevTimer = this.hitTimers.get(pieceId);
    if (prevTimer) window.clearTimeout(prevTimer);

    const timer = window.setTimeout(() => {
      entry.group.classList.remove('hit-active');
      this.hitTimers.delete(pieceId);
    }, 150);
    this.hitTimers.set(pieceId, timer);
  }
}

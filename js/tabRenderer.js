import { SONG_META, DRUM_MAP, TAB_ROW_ORDER, MEASURES } from './songData.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const STAFF_LINE_GAP = 10;
const TAB_ROW_GAP = 14;
const STEPS_PER_BAR = 16;

function svgEl(tag, attrs = {}, textContent = null) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) {
      el.setAttribute(k, String(v));
    }
  }
  if (textContent !== null) {
    el.textContent = textContent;
  }
  return el;
}

export class TabRenderer {
  constructor(containerEl, callbacks = {}) {
    this.container = containerEl;
    this.callbacks = callbacks;

    this.viewMode = 'staff'; // 'staff' | 'tab' | 'both'
    this.showLyrics = true;
    this.showLabels = false;
    this.autoScroll = true;
    this.zoom = 1.0;

    this.loopEnabled = false;
    this.loopStartBar = 1;
    this.loopEndBar = SONG_META.totalMeasures;

    this.measureLayouts = [];
    this.systems = [];
    this.svgEl = null;
    this.playheadGroup = null;
    this.playheadCursor = null;
    this.playheadSlotBox = null;
    this.activeMeasureHighlight = null;
    this.loopOverlayGroup = null;
    this.measureGroupMap = new Map();

    this.lastAutoScrollSystem = -1;
    this.dragState = null;

    this._bindContainerEvents();
  }

  setOptions(opts) {
    let needsRender = false;
    if (opts.viewMode && opts.viewMode !== this.viewMode) {
      this.viewMode = opts.viewMode;
      needsRender = true;
    }
    if (typeof opts.showLyrics === 'boolean' && opts.showLyrics !== this.showLyrics) {
      this.showLyrics = opts.showLyrics;
      needsRender = true;
    }
    if (typeof opts.showLabels === 'boolean' && opts.showLabels !== this.showLabels) {
      this.showLabels = opts.showLabels;
      needsRender = true;
    }
    if (typeof opts.autoScroll === 'boolean') {
      this.autoScroll = opts.autoScroll;
    }
    if (typeof opts.zoom === 'number' && opts.zoom !== this.zoom) {
      this.zoom = opts.zoom;
      needsRender = true;
    }
    if (needsRender) {
      this.render();
    }
  }

  setLoopRange(enabled, startBar, endBar) {
    this.loopEnabled = Boolean(enabled);
    this.loopStartBar = startBar;
    this.loopEndBar = endBar;
    this._renderLoopOverlays();
  }

  _getBarsPerSystem(availWidth) {
    if (availWidth >= 960) return 4;
    if (availWidth >= 560) return 2;
    if (availWidth >= 390) return 2;
    return 1;
  }

  render() {
    const rawWidth = Math.max(300, this.container.clientWidth || 980);
    const barsPerSystem = this._getBarsPerSystem(rawWidth);
    const logicalWidth = Math.round(rawWidth / this.zoom);

    const sidePad = 14;
    const clefGutterWidth = this.viewMode === 'tab' ? 46 : 44;
    const usableMeasuresWidth = Math.max(220, logicalWidth - sidePad * 2 - clefGutterWidth);

    const hasStaff = this.viewMode === 'staff' || this.viewMode === 'both';
    const hasTab = this.viewMode === 'tab' || this.viewMode === 'both';

    const topSectionY = 18;
    const chordY = 38;
    const lyricY = 55;
    const staffTopRel = 98;
    const staffHeight = 40; // 5 lines * 10px gap
    const tabTopRel = this.viewMode === 'both' ? 186 : 72;
    const tabHeight = (TAB_ROW_ORDER.length - 1) * TAB_ROW_GAP; // 9 * 14 = 126

    let systemContentHeight;
    if (this.viewMode === 'staff') {
      systemContentHeight = staffTopRel + staffHeight + 40; // 178
    } else if (this.viewMode === 'tab') {
      systemContentHeight = tabTopRel + tabHeight + 42; // 240
    } else {
      systemContentHeight = tabTopRel + tabHeight + 42; // 354
    }
    const systemGap = 16;

    const totalSystems = Math.ceil(MEASURES.length / barsPerSystem);
    const totalHeight = 14 + totalSystems * (systemContentHeight + systemGap) + 16;

    const svg = svgEl('svg', {
      class: 'score-svg',
      viewBox: `0 0 ${logicalWidth} ${totalHeight}`,
      width: rawWidth,
      height: Math.round(totalHeight * this.zoom),
      role: 'img',
      'aria-label': `${SONG_META.title} by ${SONG_META.artist} drum tab notation`
    });

    const defs = svgEl('defs');
    svg.appendChild(defs);

    const loopLayer = svgEl('g', { class: 'score-loop-layer' });
    const activeMeasureLayer = svgEl('g', { class: 'score-active-measure-layer' });
    const systemsLayer = svgEl('g', { class: 'score-systems-layer' });
    const playheadLayer = svgEl('g', { class: 'score-playhead-layer' });

    this.activeMeasureHighlight = svgEl('rect', {
      class: 'active-measure-rect',
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      rx: 4,
      opacity: 0
    });
    activeMeasureLayer.appendChild(this.activeMeasureHighlight);

    this.playheadSlotBox = svgEl('rect', {
      class: 'playhead-slot-highlight',
      x: 0,
      y: 0,
      width: 14,
      height: 60,
      rx: 2,
      opacity: 0
    });
    this.playheadMover = svgEl('g', {
      class: 'playhead-mover',
      style: 'will-change: transform;'
    });
    this.playheadCursor = svgEl('line', {
      class: 'playhead-cursor-line',
      x1: 0,
      y1: 0,
      x2: 0,
      y2: 88
    });
    this.playheadCap = svgEl('polygon', {
      class: 'playhead-cursor-cap',
      points: '-5,-6 5,-6 0,2'
    });
    this.playheadMover.appendChild(this.playheadCursor);
    this.playheadMover.appendChild(this.playheadCap);

    playheadLayer.appendChild(this.playheadSlotBox);
    playheadLayer.appendChild(this.playheadMover);

    svg.appendChild(loopLayer);
    svg.appendChild(activeMeasureLayer);
    svg.appendChild(systemsLayer);
    svg.appendChild(playheadLayer);

    this.measureLayouts = [];
    this.systems = [];
    this.measureGroupMap.clear();

    for (let sysIdx = 0; sysIdx < totalSystems; sysIdx++) {
      const startM = sysIdx * barsPerSystem;
      const endM = Math.min(MEASURES.length, startM + barsPerSystem);
      const countInSys = endM - startM;

      const sysY = 10 + sysIdx * (systemContentHeight + systemGap);
      const staffTop = sysY + staffTopRel;
      const tabTop = sysY + tabTopRel;

      const sysGroup = svgEl('g', { class: 'score-system', 'data-system': sysIdx });
      const gutterX = sidePad;
      const measuresStartX = gutterX + clefGutterWidth;
      // Keep final partial system proportionate instead of stretching 2 bars across whole page
      const effectiveMeasureWidth =
        countInSys === barsPerSystem
          ? usableMeasuresWidth / barsPerSystem
          : Math.min(usableMeasuresWidth / barsPerSystem, usableMeasuresWidth / Math.max(countInSys, 1));
      const sysRightX = measuresStartX + effectiveMeasureWidth * countInSys;

      // Draw continuous system lines across gutter + measures
      if (hasStaff) {
        for (let line = 0; line < 5; line++) {
          const ly = staffTop + line * STAFF_LINE_GAP;
          sysGroup.appendChild(
            svgEl('line', {
              class: 'staff-line',
              x1: gutterX,
              y1: ly,
              x2: sysRightX,
              y2: ly
            })
          );
        }
        // Left system barline & percussion clef
        sysGroup.appendChild(
          svgEl('line', {
            class: 'barline',
            x1: gutterX,
            y1: staffTop,
            x2: gutterX,
            y2: staffTop + staffHeight
          })
        );
        this._drawPercussionClef(sysGroup, gutterX + 12, staffTop + 11);

        // Bar 1 time signature & tempo marking
        if (sysIdx === 0) {
          sysGroup.appendChild(
            svgEl('text', { class: 'time-sig-text', x: gutterX + 29, y: staffTop + 17 }, '4')
          );
          sysGroup.appendChild(
            svgEl('text', { class: 'time-sig-text', x: gutterX + 29, y: staffTop + 36 }, '4')
          );
          this._drawTempoMark(sysGroup, gutterX + 2, sysY + topSectionY - 4);
        }
      }

      if (hasTab) {
        TAB_ROW_ORDER.forEach((rowCode, rIdx) => {
          const ry = tabTop + rIdx * TAB_ROW_GAP;
          sysGroup.appendChild(
            svgEl('line', {
              class: 'tab-grid-line',
              x1: gutterX,
              y1: ry,
              x2: sysRightX,
              y2: ry
            })
          );
          sysGroup.appendChild(
            svgEl('text', { class: 'tab-row-label', x: gutterX + 6, y: ry + 3.5 }, rowCode)
          );
        });
        sysGroup.appendChild(
          svgEl('line', {
            class: 'barline',
            x1: gutterX,
            y1: tabTop,
            x2: gutterX,
            y2: tabTop + tabHeight
          })
        );
      }

      // Render each measure in this system
      for (let i = 0; i < countInSys; i++) {
        const mIdx = startM + i;
        const measure = MEASURES[mIdx];
        const mx = measuresStartX + i * effectiveMeasureWidth;
        const mw = effectiveMeasureWidth;

        // First slot starts with breathing room after barline/clef
        const innerLeft = mx + (i === 0 ? 18 : 16);
        const innerRight = mx + mw - 12;
        const slotSpacing = (innerRight - innerLeft) / STEPS_PER_BAR;
        const slotX = [];
        for (let s = 0; s < STEPS_PER_BAR; s++) {
          slotX.push(innerLeft + s * slotSpacing + slotSpacing * 0.35);
        }

        const layout = {
          number: measure.number,
          index: mIdx,
          x: mx,
          y: sysY,
          width: mw,
          height: systemContentHeight,
          staffTop,
          tabTop,
          slotX,
          innerRight: mx + mw,
          systemIdx: sysIdx
        };
        this.measureLayouts.push(layout);

        const mGroup = svgEl('g', {
          class: 'measure-group',
          'data-measure': measure.number,
          'data-index': mIdx
        });
        this.measureGroupMap.set(measure.number, mGroup);

        // Transparent hit box for click/drag selection
        mGroup.appendChild(
          svgEl('rect', {
            class: 'measure-hitbox',
            x: mx,
            y: sysY + 2,
            width: mw,
            height: systemContentHeight - 4
          })
        );

        // Left & right barlines
        const drawBarlinesAt = (bx, isEndSong = false) => {
          if (hasStaff) {
            if (isEndSong) {
              mGroup.appendChild(
                svgEl('line', {
                  class: 'barline',
                  x1: bx - 5,
                  y1: staffTop,
                  x2: bx - 5,
                  y2: staffTop + staffHeight
                })
              );
              mGroup.appendChild(
                svgEl('line', {
                  class: 'barline-thick',
                  x1: bx,
                  y1: staffTop,
                  x2: bx,
                  y2: staffTop + staffHeight
                })
              );
            } else {
              mGroup.appendChild(
                svgEl('line', {
                  class: 'barline',
                  x1: bx,
                  y1: staffTop,
                  x2: bx,
                  y2: staffTop + staffHeight
                })
              );
            }
          }
          if (hasTab) {
            if (isEndSong) {
              mGroup.appendChild(
                svgEl('line', {
                  class: 'barline',
                  x1: bx - 5,
                  y1: tabTop,
                  x2: bx - 5,
                  y2: tabTop + tabHeight
                })
              );
              mGroup.appendChild(
                svgEl('line', {
                  class: 'barline-thick',
                  x1: bx,
                  y1: tabTop,
                  x2: bx,
                  y2: tabTop + tabHeight
                })
              );
            } else {
              mGroup.appendChild(
                svgEl('line', {
                  class: 'barline',
                  x1: bx,
                  y1: tabTop,
                  x2: bx,
                  y2: tabTop + tabHeight
                })
              );
            }
          }
        };

        drawBarlinesAt(mx, false);
        if (i === countInSys - 1) {
          drawBarlinesAt(mx + mw, measure.number === MEASURES.length);
        }

        // Measure number
        mGroup.appendChild(
          svgEl(
            'text',
            {
              class: 'measure-num-text',
              x: mx + 5,
              y: (hasStaff ? staffTop : tabTop) - 6
            },
            String(measure.number)
          )
        );

        // Section badge
        if (measure.section) {
          const badgeW = Math.max(54, measure.section.length * 7 + 16);
          const badgeX = mx + (sysIdx === 0 && i === 0 ? 18 : 2);
          mGroup.appendChild(
            svgEl('rect', {
              class: 'section-badge-rect',
              x: badgeX,
              y: sysY + topSectionY - 12,
              width: badgeW,
              height: 17,
              rx: 4
            })
          );
          mGroup.appendChild(
            svgEl(
              'text',
              {
                class: 'section-badge-text',
                x: badgeX + 8,
                y: sysY + topSectionY
              },
              measure.section
            )
          );
        }

        // Chord symbol + dynamic marking
        if (measure.chord) {
          mGroup.appendChild(
            svgEl(
              'text',
              {
                class: 'chord-label-text',
                x: mx + 26,
                y: sysY + chordY
              },
              measure.chord
            )
          );
        }

        if (measure.dynamic) {
          mGroup.appendChild(
            svgEl(
              'text',
              {
                class: 'dynamic-label-text',
                x: mx + mw - 8,
                y: sysY + chordY,
                'text-anchor': 'end'
              },
              measure.dynamic
            )
          );
        }

        // Lyric cue (clipped gently to bar width)
        if (this.showLyrics && measure.lyric) {
          const maxChars = Math.max(12, Math.floor((mw - 14) / 6.2));
          const displayLyric =
            measure.lyric.length > maxChars
              ? measure.lyric.slice(0, maxChars - 1) + '…'
              : measure.lyric;
          mGroup.appendChild(
            svgEl(
              'text',
              {
                class: 'lyric-label-text',
                x: mx + 8,
                y: sysY + lyricY
              },
              displayLyric
            )
          );
        }

        // Engrave Staff &/or Classic Drum Tab
        if (hasStaff) {
          this._renderStaffMeasure(mGroup, measure, slotX, staffTop);
        }
        if (hasTab) {
          this._renderTabMeasure(mGroup, measure, slotX, tabTop, tabHeight);
        }

        sysGroup.appendChild(mGroup);
      }

      this.systems.push({
        idx: sysIdx,
        y: sysY,
        height: systemContentHeight,
        startBar: MEASURES[startM].number,
        endBar: MEASURES[endM - 1].number,
        staffTop,
        tabTop,
        staffHeight,
        tabHeight
      });

      systemsLayer.appendChild(sysGroup);
    }

    this.svgEl = svg;
    this.loopOverlayGroup = loopLayer;
    this.playheadGroup = playheadLayer;

    this.container.innerHTML = '';
    this.container.appendChild(svg);

    this._renderLoopOverlays();
  }

  _drawPercussionClef(parent, x, y) {
    parent.appendChild(
      svgEl('rect', { class: 'clef-bar', x: x, y: y, width: 3.2, height: 18, rx: 0.6 })
    );
    parent.appendChild(
      svgEl('rect', { class: 'clef-bar', x: x + 6, y: y, width: 3.2, height: 18, rx: 0.6 })
    );
  }

  _drawTempoMark(parent, x, y) {
    const g = svgEl('g', { class: 'tempo-mark' });
    g.appendChild(svgEl('ellipse', { cx: x + 4, cy: y, rx: 3.6, ry: 2.6, transform: `rotate(-18 ${x + 4} ${y})` }));
    g.appendChild(svgEl('line', { x1: x + 7.2, y1: y, x2: x + 7.2, y2: y - 11, 'stroke-width': 1.5 }));
    g.appendChild(svgEl('text', { x: x + 11, y: y + 1, class: 'tempo-mark-text' }, `= ${SONG_META.bpm}`));
    parent.appendChild(g);
  }

  _renderStaffMeasure(group, measure, slotX, staffTop) {
    // Process each of the 4 beats
    for (let beat = 0; beat < 4; beat++) {
      const baseStep = beat * 4;
      const upSlots = [];
      const downSlots = [];

      for (let off = 0; off < 4; off++) {
        const s = baseStep + off;
        const hits = measure.steps[s];
        if (!hits || hits.length === 0) continue;

        const upHits = [];
        const downHits = [];
        hits.forEach((h) => {
          const info = DRUM_MAP[h.drum];
          if (!info) return;
          if (info.voice === 'down') {
            downHits.push({ ...h, info });
          } else {
            upHits.push({ ...h, info });
          }
        });

        if (upHits.length > 0) upSlots.push({ off, step: s, x: slotX[s], hits: upHits });
        if (downHits.length > 0) downSlots.push({ off, step: s, x: slotX[s], hits: downHits });
      }

      // Draw Voice 1 (Hands / Cymbals)
      if (upSlots.length === 0) {
        this._drawQuarterRest(group, slotX[baseStep] + 4, staffTop + 20);
      } else {
        this._renderBeatVoice(group, upSlots, baseStep, slotX, staffTop, 'up');
      }

      // Draw Voice 2 (Kick / Pedal Hi-Hat)
      if (downSlots.length > 0) {
        this._renderBeatVoice(group, downSlots, baseStep, slotX, staffTop, 'down');
      }
    }
  }

  _renderBeatVoice(group, beatSlots, baseStep, slotX, staffTop, voice) {
    // Determine rhythmic durations within the 4-slot beat
    const durations = beatSlots.map((slot, idx) => {
      const nextOff = idx + 1 < beatSlots.length ? beatSlots[idx + 1].off : 4;
      return nextOff - slot.off;
    });

    // Leading rest if voice starts after beat downbeat (only for Voice 1 or explicit off-beat)
    if (voice === 'up' && beatSlots[0].off > 0) {
      if (beatSlots[0].off >= 2) {
        this._drawEighthRest(group, slotX[baseStep], staffTop + 18);
      } else {
        this._drawSixteenthRest(group, slotX[baseStep], staffTop + 18);
      }
    }

    // Compute uniform beam Y for the beat
    let beamY;
    if (voice === 'up') {
      const minY = Math.min(
        ...beatSlots.flatMap((sl) => sl.hits.map((h) => staffTop + h.info.staffY))
      );
      beamY = Math.min(staffTop - 26, minY - 15);
    } else {
      const maxY = Math.max(
        ...beatSlots.flatMap((sl) => sl.hits.map((h) => staffTop + h.info.staffY))
      );
      beamY = Math.max(staffTop + 56, maxY + 17);
    }

    // Single hit in beat: quarter note, single 8th, or single 16th
    const isSingle = beatSlots.length === 1;
    const stemPositions = [];

    beatSlots.forEach((slot, idx) => {
      const dur = durations[idx];
      const stemX = voice === 'up' ? slot.x + 4.3 : slot.x - 4.3;

      // Sort hits top-to-bottom
      const ys = slot.hits.map((h) => staffTop + h.info.staffY);
      const anchorY = voice === 'up' ? Math.max(...ys) : Math.min(...ys);
      const stemEndY = isSingle && dur === 4 ? (voice === 'up' ? Math.min(...ys) - 24 : Math.max(...ys) + 22) : beamY;

      // Draw noteheads, ledger lines, articulations, labels
      slot.hits.forEach((h) => {
        const ny = staffTop + h.info.staffY;
        this._drawNoteHead(group, slot.x, ny, h, h.info, voice, stemX);
        if (this.showLabels) {
          group.appendChild(
            svgEl(
              'text',
              {
                class: 'note-beginner-label',
                x: slot.x,
                y: voice === 'up' ? ny - 8 : ny + 14,
                'text-anchor': 'middle'
              },
              h.info.short
            )
          );
        }
      });

      // Draw stem
      group.appendChild(
        svgEl('line', {
          class: 'note-stem',
          x1: stemX,
          y1: anchorY,
          x2: stemX,
          y2: stemEndY
        })
      );

      // Dotted quarter/8th dot if duration == 3
      if (dur === 3) {
        const dotY = staffTop + slot.hits[0].info.staffY - (slot.hits[0].info.staffY % 10 === 0 ? 3 : 0);
        group.appendChild(svgEl('circle', { class: 'note-dot', cx: slot.x + 9, cy: dotY, r: 1.7 }));
      }

      // Single off-beat flag if unbeamed 8th/16th
      if (isSingle && dur < 4) {
        this._drawFlag(group, stemX, stemEndY, voice, dur <= 1 ? 2 : 1);
      }

      stemPositions.push({ stemX, dur, off: slot.off });
    });

    // Draw horizontal beams when >= 2 notes in the beat
    if (stemPositions.length >= 2) {
      const firstX = stemPositions[0].stemX;
      const lastX = stemPositions[stemPositions.length - 1].stemX;

      // Primary 8th-note beam spanning the whole beat group
      group.appendChild(
        svgEl('line', {
          class: 'note-beam',
          x1: firstX - 0.5,
          y1: beamY,
          x2: lastX + 0.5,
          y2: beamY
        })
      );

      // Secondary 16th-note beam segments
      const beam2Y = voice === 'up' ? beamY + 5 : beamY - 5;
      for (let i = 0; i < stemPositions.length; i++) {
        const cur = stemPositions[i];
        const prev = i > 0 ? stemPositions[i - 1] : null;
        const next = i + 1 < stemPositions.length ? stemPositions[i + 1] : null;

        // If current note is 16th (dur === 1) or reached via 16th gap from prev (prev.dur === 1)
        const isSixteenth = cur.dur === 1;
        const prevWasSixteenth = prev && prev.dur === 1;

        if (isSixteenth && next) {
          // Connect forward to next stem if consecutive 16th or ending beat
          const endX = next.off - cur.off === 1 ? next.stemX : cur.stemX + 7;
          group.appendChild(
            svgEl('line', {
              class: 'note-beam',
              x1: cur.stemX - 0.4,
              y1: beam2Y,
              x2: endX + 0.4,
              y2: beam2Y
            })
          );
        } else if (isSixteenth && !next && !prevWasSixteenth) {
          // Isolated trailing 16th (e.g. dotted-8th + 16th): inward stub left
          group.appendChild(
            svgEl('line', {
              class: 'note-beam',
              x1: cur.stemX - 7,
              y1: beam2Y,
              x2: cur.stemX + 0.4,
              y2: beam2Y
            })
          );
        }
      }
    }
  }

  _drawNoteHead(group, x, y, hit, info, voice, stemX) {
    // Ledger lines above staff (y <= -10 relative to staffTop -> check info.ledger)
    if (info.ledger) {
      const rel = info.staffY;
      const staffTop = y - rel;
      if (rel <= -10) {
        group.appendChild(
          svgEl('line', { class: 'ledger-line', x1: x - 8, y1: staffTop - 10, x2: x + 8, y2: staffTop - 10 })
        );
      }
      if (rel <= -20) {
        group.appendChild(
          svgEl('line', { class: 'ledger-line', x1: x - 8, y1: staffTop - 20, x2: x + 8, y2: staffTop - 20 })
        );
      }
    }

    // Flam grace note
    if (hit.flam) {
      const gx = x - 9;
      const gy = y + 1.5;
      group.appendChild(svgEl('ellipse', { class: 'grace-notehead', cx: gx, cy: gy, rx: 2.7, ry: 2.0 }));
      group.appendChild(svgEl('line', { class: 'grace-stem', x1: gx + 2.4, y1: gy, x2: gx + 2.4, y2: gy - 11 }));
      group.appendChild(svgEl('line', { class: 'grace-stem', x1: gx - 1, y1: gy - 4, x2: gx + 5, y2: gy - 9 }));
      group.appendChild(
        svgEl('path', {
          class: 'grace-slur',
          d: `M ${gx + 1} ${gy + 3} Q ${gx + 5} ${gy + 6} ${x - 4} ${y + 2}`
        })
      );
    }

    // Ghost parentheses
    if (hit.ghost) {
      group.appendChild(svgEl('text', { class: 'ghost-paren', x: x - 7.5, y: y + 3.5 }, '('));
      group.appendChild(svgEl('text', { class: 'ghost-paren', x: x + 5.5, y: y + 3.5 }, ')'));
    }

    const cls = hit.ghost ? 'notehead ghost' : 'notehead';

    if (info.head === 'oval') {
      group.appendChild(
        svgEl('ellipse', {
          class: cls,
          cx: x,
          cy: y,
          rx: hit.ghost ? 3.8 : 4.6,
          ry: hit.ghost ? 2.8 : 3.4,
          transform: `rotate(-18 ${x} ${y})`
        })
      );
    } else if (info.head === 'x' || info.head === 'x-open' || info.head === 'x-ring') {
      const r = 4.0;
      const xGroup = svgEl('g', { class: `${cls} x-head` });
      xGroup.appendChild(svgEl('line', { x1: x - r, y1: y - r, x2: x + r, y2: y + r }));
      xGroup.appendChild(svgEl('line', { x1: x - r, y1: y + r, x2: x + r, y2: y - r }));
      if (info.head === 'x-ring') {
        xGroup.appendChild(svgEl('circle', { class: 'cymbal-ring', cx: x, cy: y, r: 6.2 }));
      }
      group.appendChild(xGroup);

      if (info.head === 'x-open') {
        group.appendChild(svgEl('circle', { class: 'open-hat-circle', cx: x, cy: y - 9, r: 3.1 }));
      }
    } else if (info.head === 'diamond' || info.head === 'diamond-open') {
      const pts = `${x},${y - 4.4} ${x + 4.4},${y} ${x},${y + 4.4} ${x - 4.4},${y}`;
      group.appendChild(
        svgEl('polygon', {
          class: info.head === 'diamond-open' ? 'notehead-diamond-open' : 'notehead-diamond',
          points: pts
        })
      );
    }

    // Accent mark '>'
    if (hit.accent) {
      const ay = voice === 'up' ? y - (info.head === 'x-open' ? 16 : 9.5) : y + 11;
      group.appendChild(
        svgEl('path', {
          class: 'accent-mark',
          d: `M ${x - 4} ${ay - 2.6} L ${x + 4} ${ay} L ${x - 4} ${ay + 2.6}`
        })
      );
    }
  }

  _drawFlag(group, stemX, stemEndY, voice, count) {
    const dir = voice === 'up' ? 1 : -1;
    for (let f = 0; f < count; f++) {
      const fy = stemEndY + dir * (f * 5);
      group.appendChild(
        svgEl('path', {
          class: 'note-flag',
          d: `M ${stemX} ${fy} Q ${stemX + 7} ${fy + dir * 4} ${stemX + 5.5} ${fy + dir * 10}`
        })
      );
    }
  }

  _drawQuarterRest(group, x, y) {
    group.appendChild(
      svgEl('path', {
        class: 'music-rest',
        d: `M ${x - 2} ${y - 9} L ${x + 3} ${y - 4} L ${x - 2.5} ${y + 1} L ${x + 2.5} ${y + 6} Q ${x - 1} ${y + 9} ${x + 1.5} ${y + 11}`
      })
    );
  }

  _drawEighthRest(group, x, y) {
    const g = svgEl('g', { class: 'music-rest-eighth' });
    g.appendChild(svgEl('circle', { cx: x - 1.5, cy: y - 3, r: 1.9 }));
    g.appendChild(svgEl('path', { d: `M ${x - 1} ${y - 3} Q ${x + 2.5} ${y - 2} ${x + 3.2} ${y - 5} L ${x - 0.5} ${y + 6}` }));
    group.appendChild(g);
  }

  _drawSixteenthRest(group, x, y) {
    const g = svgEl('g', { class: 'music-rest-eighth' });
    g.appendChild(svgEl('circle', { cx: x - 1.5, cy: y - 4, r: 1.7 }));
    g.appendChild(svgEl('circle', { cx: x - 2.2, cy: y + 1, r: 1.7 }));
    g.appendChild(svgEl('path', { d: `M ${x + 3.2} ${y - 6} L ${x - 1} ${y + 8}` }));
    group.appendChild(g);
  }

  _renderTabMeasure(group, measure, slotX, tabTop, tabHeight) {
    const rowIdxMap = new Map(TAB_ROW_ORDER.map((code, idx) => [code, idx]));

    // Draw hit characters on rows
    for (let s = 0; s < STEPS_PER_BAR; s++) {
      const hits = measure.steps[s];
      if (!hits || hits.length === 0) continue;

      const x = slotX[s];
      hits.forEach((h) => {
        const info = DRUM_MAP[h.drum];
        if (!info) return;
        const rIdx = rowIdxMap.get(info.tabRow);
        if (rIdx === undefined) return;
        const ry = tabTop + rIdx * TAB_ROW_GAP;

        let symbol = 'o';
        if (h.drum === 'HO') symbol = '○';
        else if (h.drum === 'HH' || h.drum === 'RD' || h.drum === 'CR' || h.drum === 'CR2' || h.drum === 'HF') {
          symbol = h.accent ? 'X' : 'x';
        } else if (h.drum === 'RB') {
          symbol = 'b';
        } else if (h.drum === 'RS') {
          symbol = 'r';
        } else if (h.drum === 'TB') {
          symbol = 't';
        } else if (h.ghost) {
          symbol = 'g';
        } else if (h.flam) {
          symbol = 'f';
        } else if (h.accent) {
          symbol = 'O';
        }

        // Background mask box so character sits cleanly over row line
        group.appendChild(
          svgEl('rect', {
            class: 'tab-cell-bg',
            x: x - 5.5,
            y: ry - 6,
            width: 11,
            height: 12,
            rx: 2
          })
        );
        group.appendChild(
          svgEl(
            'text',
            {
              class: `tab-hit-char ${h.accent ? 'accent' : ''} ${h.ghost ? 'ghost' : ''}`,
              x,
              y: ry + 3.5,
              'text-anchor': 'middle'
            },
            symbol
          )
        );
      });
    }

    // Rhythmic stems & beams below the tab grid (Songsterr Classic Tab style)
    const stemBaseY = tabTop + tabHeight + 8;
    const beamY = stemBaseY + 18;
    const beam2Y = beamY - 4.5;

    for (let beat = 0; beat < 4; beat++) {
      const baseStep = beat * 4;
      const activeSlots = [];
      for (let off = 0; off < 4; off++) {
        const s = baseStep + off;
        if (measure.steps[s] && measure.steps[s].length > 0) {
          activeSlots.push({ off, step: s, x: slotX[s] });
        }
      }
      if (activeSlots.length === 0) continue;

      const durations = activeSlots.map((sl, idx) => {
        const nextOff = idx + 1 < activeSlots.length ? activeSlots[idx + 1].off : 4;
        return nextOff - sl.off;
      });

      activeSlots.forEach((sl) => {
        group.appendChild(
          svgEl('line', {
            class: 'tab-rhythm-stem',
            x1: sl.x,
            y1: stemBaseY,
            x2: sl.x,
            y2: beamY
          })
        );
      });

      if (activeSlots.length >= 2) {
        group.appendChild(
          svgEl('line', {
            class: 'tab-rhythm-beam',
            x1: activeSlots[0].x - 0.5,
            y1: beamY,
            x2: activeSlots[activeSlots.length - 1].x + 0.5,
            y2: beamY
          })
        );
        for (let i = 0; i < activeSlots.length; i++) {
          if (durations[i] === 1 && i + 1 < activeSlots.length) {
            const next = activeSlots[i + 1];
            const endX = next.off - activeSlots[i].off === 1 ? next.x : activeSlots[i].x + 7;
            group.appendChild(
              svgEl('line', {
                class: 'tab-rhythm-beam',
                x1: activeSlots[i].x - 0.4,
                y1: beam2Y,
                x2: endX + 0.4,
                y2: beam2Y
              })
            );
          }
        }
      }
    }
  }

  _renderLoopOverlays() {
    if (!this.loopOverlayGroup) return;
    this.loopOverlayGroup.innerHTML = '';
    if (!this.loopEnabled) return;

    for (const layout of this.measureLayouts) {
      if (layout.number < this.loopStartBar || layout.number > this.loopEndBar) continue;
      const bandTop =
        this.viewMode === 'tab' ? layout.tabTop - 10 : layout.staffTop - 22;
      const bandBottom =
        this.viewMode === 'staff' ? layout.staffTop + 62 : layout.tabTop + 138;
      const bandHeight = bandBottom - bandTop;

      this.loopOverlayGroup.appendChild(
        svgEl('rect', {
          class: 'loop-measure-band',
          x: layout.x,
          y: bandTop,
          width: layout.width,
          height: bandHeight,
          rx: 2
        })
      );

      if (layout.number === this.loopStartBar) {
        this.loopOverlayGroup.appendChild(
          svgEl('line', {
            class: 'loop-bracket-line',
            x1: layout.x + 1.5,
            y1: bandTop,
            x2: layout.x + 1.5,
            y2: bandBottom
          })
        );
        this.loopOverlayGroup.appendChild(
          svgEl('rect', {
            class: 'loop-bracket-flag',
            x: layout.x + 1.5,
            y: bandTop,
            width: 14,
            height: 12,
            rx: 2
          })
        );
        this.loopOverlayGroup.appendChild(
          svgEl('text', { class: 'loop-bracket-label', x: layout.x + 8.5, y: bandTop + 9, 'text-anchor': 'middle' }, 'A')
        );
      }

      if (layout.number === this.loopEndBar) {
        const rx = layout.x + layout.width - 1.5;
        this.loopOverlayGroup.appendChild(
          svgEl('line', {
            class: 'loop-bracket-line',
            x1: rx,
            y1: bandTop,
            x2: rx,
            y2: bandBottom
          })
        );
        this.loopOverlayGroup.appendChild(
          svgEl('rect', {
            class: 'loop-bracket-flag',
            x: rx - 14,
            y: bandTop,
            width: 14,
            height: 12,
            rx: 2
          })
        );
        this.loopOverlayGroup.appendChild(
          svgEl('text', { class: 'loop-bracket-label', x: rx - 7, y: bandTop + 9, 'text-anchor': 'middle' }, 'B')
        );
      }
    }
  }

  updatePlayhead(state) {
    if (!this.measureLayouts.length || !this.playheadCursor) return;

    const mLayout = this.measureLayouts[state.measureIdx];
    if (!mLayout) return;

    const stepX = mLayout.slotX[state.stepIdx];
    const nextStepX =
      state.stepIdx < STEPS_PER_BAR - 1
        ? mLayout.slotX[state.stepIdx + 1]
        : mLayout.innerRight - 6;
    const cursorX = stepX + (nextStepX - stepX) * (state.isCountingIn ? 0 : state.progressInStep);

    const topY = this.viewMode === 'tab' ? mLayout.tabTop - 16 : mLayout.staffTop - 26;
    const bottomY =
      this.viewMode === 'staff' ? mLayout.staffTop + 62 : mLayout.tabTop + 136;
    const height = bottomY - topY;

    if (this._lastCursorHeight !== height) {
      this._lastCursorHeight = height;
      this.playheadCursor.setAttribute('y2', height);
    }
    this.playheadMover.style.transform = `translate3d(${cursorX.toFixed(1)}px, ${topY}px, 0)`;

    const slotWidth = Math.max(10, nextStepX - stepX);
    this.playheadSlotBox.setAttribute('x', (stepX - slotWidth * 0.42).toFixed(1));
    this.playheadSlotBox.setAttribute('y', topY);
    this.playheadSlotBox.setAttribute('width', slotWidth.toFixed(1));
    this.playheadSlotBox.setAttribute('height', height);
    this.playheadSlotBox.setAttribute('opacity', state.isPlaying ? '1' : '0.45');

    // Active measure outline highlight
    this.activeMeasureHighlight.setAttribute('x', mLayout.x);
    this.activeMeasureHighlight.setAttribute('y', topY - 4);
    this.activeMeasureHighlight.setAttribute('width', mLayout.width);
    this.activeMeasureHighlight.setAttribute('height', height + 8);
    this.activeMeasureHighlight.setAttribute('opacity', '1');

    // Smooth auto-scroll on system transition
    if (this.autoScroll && state.isPlaying && this.lastAutoScrollSystem !== mLayout.systemIdx) {
      this.lastAutoScrollSystem = mLayout.systemIdx;
      this.scrollToMeasure(mLayout.number, 'smooth');
    }
  }

  scrollToMeasure(barNumber, behavior = 'smooth') {
    const layout = this.measureLayouts[barNumber - 1];
    if (!layout || !this.svgEl) return;

    const svgRect = this.svgEl.getBoundingClientRect();
    const targetDocY =
      window.scrollY + svgRect.top + layout.y * this.zoom - Math.max(120, window.innerHeight * 0.24);
    window.scrollTo({
      top: Math.max(0, targetDocY),
      behavior
    });
  }

  _hitTestMeasureAndStep(clientX, clientY) {
    if (!this.svgEl || !this.measureLayouts.length) return null;
    const rect = this.svgEl.getBoundingClientRect();
    const lx = (clientX - rect.left) / this.zoom;
    const ly = (clientY - rect.top) / this.zoom;

    for (const m of this.measureLayouts) {
      if (lx >= m.x && lx <= m.x + m.width && ly >= m.y && ly <= m.y + m.height) {
        let bestStep = 0;
        let bestDist = Infinity;
        for (let s = 0; s < STEPS_PER_BAR; s++) {
          const d = Math.abs(lx - m.slotX[s]);
          if (d < bestDist) {
            bestDist = d;
            bestStep = s;
          }
        }
        return { measure: m, stepIdx: bestStep };
      }
    }
    return null;
  }

  _bindContainerEvents() {
    this.container.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const hit = this._hitTestMeasureAndStep(e.clientX, e.clientY);
      if (!hit) return;

      this.dragState = {
        startBar: hit.measure.number,
        currentBar: hit.measure.number,
        startStep: hit.stepIdx,
        startX: e.clientX,
        startY: e.clientY,
        isRangeDrag: false,
        shiftKey: e.shiftKey
      };
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.dragState) return;
      const dist = Math.hypot(e.clientX - this.dragState.startX, e.clientY - this.dragState.startY);
      if (dist > 14) {
        this.dragState.isRangeDrag = true;
      }
      if (this.dragState.isRangeDrag) {
        const hit = this._hitTestMeasureAndStep(e.clientX, e.clientY);
        if (hit && hit.measure.number !== this.dragState.currentBar) {
          this.dragState.currentBar = hit.measure.number;
          const s = Math.min(this.dragState.startBar, this.dragState.currentBar);
          const en = Math.max(this.dragState.startBar, this.dragState.currentBar);
          this.setLoopRange(true, s, en);
        }
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (!this.dragState) return;
      const drag = this.dragState;
      this.dragState = null;

      if (drag.isRangeDrag) {
        const s = Math.min(drag.startBar, drag.currentBar);
        const en = Math.max(drag.startBar, drag.currentBar);
        if (this.callbacks.onLoopRange) {
          this.callbacks.onLoopRange(s, en);
        }
        return;
      }

      if (drag.shiftKey) {
        const hit = this._hitTestMeasureAndStep(e.clientX, e.clientY);
        const bar = hit ? hit.measure.number : drag.startBar;
        if (this.callbacks.onShiftSelectBar) {
          this.callbacks.onShiftSelectBar(bar);
        }
        return;
      }

      if (this.callbacks.onSeek) {
        this.callbacks.onSeek(drag.startBar - 1, drag.startStep);
      }
    });

    this.container.addEventListener('dblclick', (e) => {
      const hit = this._hitTestMeasureAndStep(e.clientX, e.clientY);
      if (!hit) return;
      if (this.callbacks.onToggleSingleBarLoop) {
        this.callbacks.onToggleSingleBarLoop(hit.measure.number);
      }
    });
  }
}

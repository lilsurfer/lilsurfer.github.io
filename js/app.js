import { SONG_META, DRUM_MAP, SECTIONS, MEASURES } from './songData.js';
import { AudioEngine } from './audioEngine.js';
import { TabRenderer } from './tabRenderer.js';
import { DrumKitVisualizer } from './drumKitViz.js';

const STORAGE_KEY = 'songsterr_christmas_kids_prefs_v1';

const DEFAULT_PREFS = {
  theme: 'light',
  viewMode: 'staff',
  showLyrics: true,
  showLabels: false,
  showKit: false,
  zoom: 1,
  autoScroll: true,
  speedPct: 100,
  metronome: false,
  countIn: false,
  tonePreset: 'lofi',
  mix: { drums: 0.9, guitarKeys: 0.45, bass: 0.55, metronome: 0.7 }
};

function loadPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFS, mix: { ...DEFAULT_PREFS.mix } };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PREFS,
      ...parsed,
      mix: { ...DEFAULT_PREFS.mix, ...(parsed.mix || {}) }
    };
  } catch {
    return { ...DEFAULT_PREFS, mix: { ...DEFAULT_PREFS.mix } };
  }
}

function savePrefs(prefs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

function formatTime(sec) {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function getSectionForBar(barNum) {
  return SECTIONS.find((sec) => barNum >= sec.startBar && barNum <= sec.endBar) || SECTIONS[0];
}

class SongsterrApp {
  constructor() {
    this.prefs = loadPrefs();
    this.rafId = null;
    this.activePopover = null;
    this.lastActiveSectionId = null;
    this.isScrubbing = false;

    this._cacheElements();
    this._initModules();
    this._renderSectionPills();
    this._renderTimelineSections();
    this._renderDrumKeyModal();
    this._applyPrefsToUI();
    this._bindEvents();

    this.renderer.render();
    this._syncUI(this.audio.getPlayheadState());
  }

  _cacheElements() {
    this.el = {
      html: document.documentElement,
      // Header & Search
      searchInput: document.getElementById('tab-search-input'),
      searchClearBtn: document.getElementById('search-clear-btn'),
      searchDropdown: document.getElementById('search-dropdown'),
      searchWrap: document.getElementById('search-wrap'),
      hdrDrumKeyBtn: document.getElementById('hdr-drum-key-btn'),
      hdrShortcutsBtn: document.getElementById('hdr-shortcuts-btn'),
      hdrPrintBtn: document.getElementById('hdr-print-btn'),
      hdrThemeBtn: document.getElementById('hdr-theme-btn'),
      hdrThemeIcon: document.getElementById('hdr-theme-icon'),
      hdrThemeLabel: document.getElementById('hdr-theme-label'),
      // Banner
      trackSelectorPill: document.getElementById('track-selector-pill'),
      metaBpmPill: document.getElementById('meta-bpm-pill'),
      sectionPills: document.getElementById('section-pills'),
      notationGroup: document.getElementById('notation-mode-group'),
      zoomGroup: document.getElementById('zoom-group'),
      toggleLyricsBtn: document.getElementById('toggle-lyrics-btn'),
      toggleLabelsBtn: document.getElementById('toggle-labels-btn'),
      toggleKitBtn: document.getElementById('toggle-kit-btn'),
      // Kit & Score
      drumKitPanel: document.getElementById('drum-kit-panel'),
      scoreSheet: document.getElementById('score-sheet'),
      countinHud: document.getElementById('countin-hud'),
      countinNumber: document.getElementById('countin-number'),
      // Timeline Scrubber
      timelineWrap: document.getElementById('timeline-scrubber-wrap'),
      timelineScrubber: document.getElementById('timeline-scrubber'),
      timelineSections: document.getElementById('timeline-sections'),
      timelineLoopHighlight: document.getElementById('timeline-loop-highlight'),
      timelinePlayhead: document.getElementById('timeline-playhead'),
      timelineTooltip: document.getElementById('timeline-tooltip'),
      // Dock Transport
      playPauseBtn: document.getElementById('play-pause-btn'),
      playIcon: document.getElementById('play-icon'),
      pauseIcon: document.getElementById('pause-icon'),
      restartBtn: document.getElementById('restart-btn'),
      timeReadout: document.getElementById('time-readout'),
      barReadout: document.getElementById('bar-readout'),
      beatLeds: document.getElementById('beat-leds'),
      loopBtn: document.getElementById('loop-btn'),
      loopBtnLabel: document.getElementById('loop-btn-label'),
      speedBtn: document.getElementById('speed-btn'),
      speedBtnLabel: document.getElementById('speed-btn-label'),
      metronomeBtn: document.getElementById('metronome-btn'),
      countinBtn: document.getElementById('countin-btn'),
      mixerBtn: document.getElementById('mixer-btn'),
      dockDrumKeyBtn: document.getElementById('dock-drum-key-btn'),
      settingsBtn: document.getElementById('settings-btn'),
      // Popovers
      loopPopover: document.getElementById('loop-popover'),
      loopEnableCheckbox: document.getElementById('loop-enable-checkbox'),
      loopStartInput: document.getElementById('loop-start-input'),
      loopEndInput: document.getElementById('loop-end-input'),
      loopStartDec: document.getElementById('loop-start-dec'),
      loopStartInc: document.getElementById('loop-start-inc'),
      loopEndDec: document.getElementById('loop-end-dec'),
      loopEndInc: document.getElementById('loop-end-inc'),
      loopCurrentSectionBtn: document.getElementById('loop-current-section-btn'),
      loopClearBtn: document.getElementById('loop-clear-btn'),

      speedPopover: document.getElementById('speed-popover'),
      speedPopoverReadout: document.getElementById('speed-popover-readout'),
      speedSlider: document.getElementById('speed-slider'),
      speedTrainerCheckbox: document.getElementById('speed-trainer-checkbox'),
      trainerStepSelect: document.getElementById('trainer-step-select'),
      trainerEverySelect: document.getElementById('trainer-every-select'),

      mixerPopover: document.getElementById('mixer-popover'),
      mixerMuteDrumsBtn: document.getElementById('mixer-mute-drums-btn'),
      mixerSoloDrumsBtn: document.getElementById('mixer-solo-drums-btn'),
      mixDrumsSlider: document.getElementById('mix-drums-slider'),
      mixGuitarSlider: document.getElementById('mix-guitar-slider'),
      mixBassSlider: document.getElementById('mix-bass-slider'),
      mixMetroSlider: document.getElementById('mix-metro-slider'),
      mixDrumsVal: document.getElementById('mix-drums-val'),
      mixGuitarVal: document.getElementById('mix-guitar-val'),
      mixBassVal: document.getElementById('mix-bass-val'),
      mixMetroVal: document.getElementById('mix-metro-val'),
      tonePresetGroup: document.getElementById('tone-preset-group'),

      settingsPopover: document.getElementById('settings-popover'),
      settingAutoScrollCheckbox: document.getElementById('setting-autoscroll-checkbox'),
      settingDarkModeCheckbox: document.getElementById('setting-darkmode-checkbox'),
      settingOpenShortcutsBtn: document.getElementById('setting-open-shortcuts-btn'),
      settingPrintBtn: document.getElementById('setting-print-btn'),
      // Modals
      drumKeyModal: document.getElementById('drum-key-modal'),
      drumKeyGrid: document.getElementById('drum-key-grid'),
      closeDrumKeyBtn: document.getElementById('close-drum-key-btn'),
      shortcutsModal: document.getElementById('shortcuts-modal'),
      closeShortcutsBtn: document.getElementById('close-shortcuts-btn')
    };
    this.el.mixerSoloDrumsBtn.classList.add('solo');
  }

  _initModules() {
    this.kitViz = new DrumKitVisualizer(this.el.drumKitPanel, (drumCode) => {
      this.audio.auditionDrum(drumCode);
    });

    this.audio = new AudioEngine({
      onDrumHits: (hits) => {
        if (!this.prefs.showKit) return;
        hits.forEach((h) => this.kitViz.triggerHit(h.drum, h.vel));
      },
      onStateChange: (state) => {
        this._syncUI(state);
        if (state.isPlaying && !this.rafId) {
          this._startRaf();
        } else if (!state.isPlaying && this.rafId) {
          this._stopRaf();
        }
      },
      onSongEnd: () => {
        this._syncUI(this.audio.getPlayheadState());
      }
    });

    this.renderer = new TabRenderer(this.el.scoreSheet, {
      onSeek: (measureIdx, stepIdx) => {
        this.audio.seek(measureIdx, stepIdx);
        this._syncUI(this.audio.getPlayheadState());
      },
      onLoopRange: (startBar, endBar) => {
        this._setLoop(true, startBar, endBar);
        this.audio.seek(startBar - 1, 0);
      },
      onShiftSelectBar: (barNum) => {
        const curBar = this.audio.getPlayheadState().currentMeasureNumber;
        const startBar = Math.min(curBar, barNum);
        const endBar = Math.max(curBar, barNum);
        this._setLoop(true, startBar, endBar);
      },
      onToggleSingleBarLoop: (barNum) => {
        const isSameSingle =
          this.audio.loopEnabled &&
          this.audio.loopStartBar === barNum &&
          this.audio.loopEndBar === barNum;
        if (isSameSingle) {
          this._setLoop(false, 1, MEASURES.length);
        } else {
          this._setLoop(true, barNum, barNum);
          this.audio.seek(barNum - 1, 0);
        }
      }
    });
  }

  _applyPrefsToUI() {
    this._applyTheme(this.prefs.theme);

    this.renderer.setOptions({
      viewMode: this.prefs.viewMode,
      showLyrics: this.prefs.showLyrics,
      showLabels: this.prefs.showLabels,
      autoScroll: this.prefs.autoScroll,
      zoom: this.prefs.zoom
    });

    this.el.notationGroup.querySelectorAll('.seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.view === this.prefs.viewMode);
    });
    this.el.zoomGroup.querySelectorAll('.seg-btn').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.zoom) === this.prefs.zoom);
    });

    this.el.toggleLyricsBtn.classList.toggle('active', this.prefs.showLyrics);
    this.el.toggleLyricsBtn.setAttribute('aria-pressed', String(this.prefs.showLyrics));

    this.el.toggleLabelsBtn.classList.toggle('active', this.prefs.showLabels);
    this.el.toggleLabelsBtn.setAttribute('aria-pressed', String(this.prefs.showLabels));

    this.el.toggleKitBtn.classList.toggle('active', this.prefs.showKit);
    this.el.toggleKitBtn.setAttribute('aria-pressed', String(this.prefs.showKit));
    this.el.drumKitPanel.classList.toggle('hidden', !this.prefs.showKit);

    this.el.settingAutoScrollCheckbox.checked = this.prefs.autoScroll;

    this.audio.setSpeed(this.prefs.speedPct);
    this.audio.setMetronome(this.prefs.metronome);
    this.audio.setCountIn(this.prefs.countIn);
    this.audio.setTonePreset(this.prefs.tonePreset);
    this.audio.setTrackMix(this.prefs.mix);

    this.el.mixDrumsSlider.value = Math.round(this.prefs.mix.drums * 100);
    this.el.mixGuitarSlider.value = Math.round(this.prefs.mix.guitarKeys * 100);
    this.el.mixBassSlider.value = Math.round(this.prefs.mix.bass * 100);
    this.el.mixMetroSlider.value = Math.round(this.prefs.mix.metronome * 100);
    this._refreshMixerLabels();

    this.el.tonePresetGroup.querySelectorAll('.seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tone === this.prefs.tonePreset);
    });
  }

  _applyTheme(theme) {
    const isDark = theme === 'dark';
    this.prefs.theme = isDark ? 'dark' : 'light';
    this.el.html.setAttribute('data-theme', this.prefs.theme);
    this.el.hdrThemeIcon.textContent = isDark ? '☀️' : '🌙';
    this.el.hdrThemeLabel.textContent = isDark ? 'Light' : 'Dark';
    this.el.settingDarkModeCheckbox.checked = isDark;
  }

  _renderSectionPills() {
    this.el.sectionPills.innerHTML = '';
    SECTIONS.forEach((sec) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'section-pill';
      btn.dataset.sectionId = sec.id;
      btn.innerHTML = `<span>${sec.name}</span><span class="section-pill-bars">m.${sec.startBar}–${sec.endBar}</span>`;
      btn.addEventListener('click', () => {
        this.audio.seek(sec.startBar - 1, 0);
        this.renderer.scrollToMeasure(sec.startBar, 'smooth');
        this._syncUI(this.audio.getPlayheadState());
      });
      this.el.sectionPills.appendChild(btn);
    });
  }

  _renderTimelineSections() {
    this.el.timelineSections.innerHTML = '';
    const total = MEASURES.length;
    SECTIONS.forEach((sec) => {
      const count = sec.endBar - sec.startBar + 1;
      const pct = (count / total) * 100;
      const block = document.createElement('div');
      block.className = 'timeline-sec-block';
      block.style.width = `${pct}%`;
      block.style.backgroundColor = sec.color;
      block.title = `${sec.name} (Bars ${sec.startBar}–${sec.endBar})`;
      this.el.timelineSections.appendChild(block);
    });
  }

  _renderDrumKeyModal() {
    this.el.drumKeyGrid.innerHTML = '';
    const tabSymbolFor = (code) => {
      if (code === 'HO') return '○';
      if (code === 'HH' || code === 'RD' || code === 'CR' || code === 'CR2' || code === 'HF') return 'x / X';
      if (code === 'RB') return 'b';
      if (code === 'RS') return 'r';
      if (code === 'TB') return 't';
      return 'o / O';
    };

    Object.values(DRUM_MAP).forEach((item) => {
      const card = document.createElement('div');
      card.className = 'drum-key-card';

      const y = 26 + item.staffY * 0.55;
      let headSvg = '';
      if (item.head === 'oval') {
        headSvg = `<ellipse cx="26" cy="${y}" rx="4.2" ry="3.0" transform="rotate(-16 26 ${y})" fill="currentColor" />`;
      } else if (item.head.startsWith('x')) {
        headSvg = `
          <line x1="22.5" y1="${y - 3.5}" x2="29.5" y2="${y + 3.5}" stroke="currentColor" stroke-width="1.8" />
          <line x1="22.5" y1="${y + 3.5}" x2="29.5" y2="${y - 3.5}" stroke="currentColor" stroke-width="1.8" />
          ${item.head === 'x-open' ? `<circle cx="26" cy="${y - 7.5}" r="2.6" fill="none" stroke="currentColor" stroke-width="1.2" />` : ''}
          ${item.head === 'x-ring' ? `<circle cx="26" cy="${y}" r="5.5" fill="none" stroke="currentColor" stroke-width="1.1" />` : ''}
        `;
      } else {
        const fill = item.head === 'diamond-open' ? 'none' : 'currentColor';
        headSvg = `<polygon points="26,${y - 4} 30,${y} 26,${y + 4} 22,${y}" fill="${fill}" stroke="currentColor" stroke-width="1.4" />`;
      }

      const ledgerSvg = item.ledger
        ? `<line x1="18" y1="${26 - 6}" x2="34" y2="${26 - 6}" stroke="currentColor" stroke-width="1.1" />`
        : '';

      card.innerHTML = `
        <div class="drum-key-preview">
          <svg viewBox="0 0 52 58" width="46" height="52" aria-hidden="true">
            ${[0, 1, 2, 3, 4]
              .map(
                (i) =>
                  `<line x1="6" y1="${26 + i * 5.5}" x2="46" y2="${26 + i * 5.5}" stroke="#94a3b8" stroke-width="0.9" />`
              )
              .join('')}
            ${ledgerSvg}
            ${headSvg}
          </svg>
          <div class="drum-key-info">
            <strong>${item.name}</strong>
            <span>Row: ${item.tabRow} · Tab: ${tabSymbolFor(item.code)}</span>
          </div>
        </div>
        <button type="button" class="drum-key-play-btn" data-play-drum="${item.code}">Play</button>
      `;

      card.querySelector('[data-play-drum]').addEventListener('click', () => {
        this.audio.auditionDrum(item.code);
      });

      this.el.drumKeyGrid.appendChild(card);
    });
  }

  _startRaf() {
    const tick = () => {
      const state = this.audio.getPlayheadState();
      this._syncUI(state);
      if (state.isPlaying) {
        this.rafId = window.requestAnimationFrame(tick);
      } else {
        this.rafId = null;
      }
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  _stopRaf() {
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _syncUI(state) {
    // Play/Pause button icons
    this.el.playIcon.classList.toggle('hidden', state.isPlaying);
    this.el.pauseIcon.classList.toggle('hidden', !state.isPlaying);

    // Count-in HUD
    this.el.countinHud.classList.toggle('hidden', !state.isCountingIn);
    if (state.isCountingIn) {
      this.el.countinNumber.textContent = String(state.countInBeat || 1);
    }

    // Readouts
    this.el.timeReadout.textContent = `${formatTime(state.elapsedSeconds)} / ${formatTime(state.totalSeconds)}`;
    this.el.barReadout.textContent = `Bar ${state.currentMeasureNumber} / ${MEASURES.length}`;

    // Beat LEDs
    const beatDots = this.el.beatLeds.querySelectorAll('.beat-dot');
    beatDots.forEach((dot) => {
      dot.classList.toggle('active', Number(dot.dataset.beat) === state.currentBeat);
    });

    // Speed readouts
    const speedLabel = `${state.speedPct}% · ${state.effectiveBpm} BPM`;
    this.el.speedBtnLabel.textContent = speedLabel;
    this.el.speedPopoverReadout.textContent = speedLabel;
    this.el.speedSlider.value = state.speedPct;
    this.el.metaBpmPill.textContent = `♩ = ${state.effectiveBpm} BPM`;
    this.el.speedPopover.querySelectorAll('.preset-chip').forEach((chip) => {
      chip.classList.toggle('active', Number(chip.dataset.speed) === state.speedPct);
    });

    // Loop button & timeline highlight
    this.el.loopEnableCheckbox.checked = this.audio.loopEnabled;
    this.el.loopStartInput.value = this.audio.loopStartBar;
    this.el.loopEndInput.value = this.audio.loopEndBar;
    this.el.loopBtn.classList.toggle('loop-on', this.audio.loopEnabled);
    this.el.loopBtnLabel.textContent = this.audio.loopEnabled
      ? `Loop ${this.audio.loopStartBar}–${this.audio.loopEndBar}`
      : 'Loop';

    if (this.audio.loopEnabled) {
      const leftPct = ((this.audio.loopStartBar - 1) / MEASURES.length) * 100;
      const widthPct = ((this.audio.loopEndBar - this.audio.loopStartBar + 1) / MEASURES.length) * 100;
      this.el.timelineLoopHighlight.style.left = `${leftPct}%`;
      this.el.timelineLoopHighlight.style.width = `${widthPct}%`;
      this.el.timelineLoopHighlight.classList.remove('hidden');
    } else {
      this.el.timelineLoopHighlight.classList.add('hidden');
    }

    // Metronome / Count-in / Mute / Solo pills
    this.el.metronomeBtn.classList.toggle('active', this.audio.metronomeEnabled);
    this.el.metronomeBtn.setAttribute('aria-pressed', String(this.audio.metronomeEnabled));
    this.el.countinBtn.classList.toggle('active', this.audio.countInEnabled);
    this.el.countinBtn.setAttribute('aria-pressed', String(this.audio.countInEnabled));
    this.el.mixerMuteDrumsBtn.classList.toggle('active', this.audio.drumsMuted);
    this.el.mixerSoloDrumsBtn.classList.toggle('active', this.audio.drumsSolo);

    // Timeline Scrubber Needle
    const progressRatio =
      (state.measureIdx + (state.stepIdx + (state.isCountingIn ? 0 : state.progressInStep)) / 16) /
      MEASURES.length;
    this.el.timelinePlayhead.style.left = `${Math.max(0, Math.min(100, progressRatio * 100))}%`;
    this.el.timelineScrubber.setAttribute('aria-valuenow', String(state.currentMeasureNumber));

    // Active section highlight
    const sec = getSectionForBar(state.currentMeasureNumber);
    if (sec && sec.id !== this.lastActiveSectionId) {
      this.lastActiveSectionId = sec.id;
      this.el.sectionPills.querySelectorAll('.section-pill').forEach((pill) => {
        pill.classList.toggle('active', pill.dataset.sectionId === sec.id);
      });
    }

    // Update SVG Score Playhead
    this.renderer.updatePlayhead(state);
  }

  _setLoop(enabled, startBar, endBar) {
    this.audio.setLoop(enabled, startBar, endBar);
    this.renderer.setLoopRange(this.audio.loopEnabled, this.audio.loopStartBar, this.audio.loopEndBar);
    this._syncUI(this.audio.getPlayheadState());
  }

  _togglePopover(popoverId) {
    const map = {
      loop: this.el.loopPopover,
      speed: this.el.speedPopover,
      mixer: this.el.mixerPopover,
      settings: this.el.settingsPopover
    };
    const next = this.activePopover === popoverId ? null : popoverId;
    Object.entries(map).forEach(([k, el]) => {
      el.classList.toggle('hidden', k !== next);
    });
    this.el.trackSelectorPill.setAttribute('aria-expanded', String(next === 'mixer'));
    this.activePopover = next;
  }

  _closeAllPopovers() {
    if (this.activePopover) {
      this._togglePopover(this.activePopover);
    }
  }

  _openModal(modalEl) {
    this._closeAllPopovers();
    modalEl.classList.remove('hidden');
  }

  _closeModals() {
    this.el.drumKeyModal.classList.add('hidden');
    this.el.shortcutsModal.classList.add('hidden');
  }

  _renderSearchDropdown() {
    const q = this.el.searchInput.value.trim();
    const norm = q.toLowerCase();
    this.el.searchClearBtn.classList.toggle('hidden', q.length === 0);

    const matchesOnlySong =
      norm === '' ||
      'christmas kids roar drums owen richard evans i cant handle change'.includes(norm) ||
      norm.includes('christmas') ||
      norm.includes('roar') ||
      norm.includes('drum');

    this.el.searchDropdown.innerHTML = '';

    if (matchesOnlySong) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'search-result-item';
      btn.setAttribute('role', 'option');
      btn.innerHTML = `
        <div>
          <div class="search-result-title">${SONG_META.artist} — ${SONG_META.title}</div>
          <div class="search-result-meta">${SONG_META.album} (${SONG_META.year}) · ${SONG_META.bpm} BPM · ${SONG_META.totalMeasures} Bars</div>
        </div>
        <span class="search-result-badge">🥁 Drums (Only Tab)</span>
      `;
      btn.addEventListener('click', () => {
        this.audio.seek(0, 0);
        this.renderer.scrollToMeasure(1, 'smooth');
        this.el.searchDropdown.classList.add('hidden');
        this.el.searchInput.blur();
      });
      this.el.searchDropdown.appendChild(btn);
    } else {
      const box = document.createElement('div');
      box.className = 'search-easter-egg';
      box.innerHTML = `
        <div class="search-easter-title">Only song on this site — nice try!</div>
        <p class="search-easter-copy">
          Zero results for "<strong>${q.replace(/[<>&"]/g, '')}</strong>". This Songsterr is 100% dedicated to
          <strong>Christmas Kids</strong> by <strong>Roar</strong> on drums.
        </p>
        <button type="button" class="search-easter-btn" id="search-back-btn">Back to Christmas Kids (Drums)</button>
      `;
      box.querySelector('#search-back-btn').addEventListener('click', () => {
        this.el.searchInput.value = '';
        this.el.searchClearBtn.classList.add('hidden');
        this.el.searchDropdown.classList.add('hidden');
        this.audio.seek(0, 0);
        this.renderer.scrollToMeasure(1, 'smooth');
      });
      this.el.searchDropdown.appendChild(box);
    }

    this.el.searchDropdown.classList.remove('hidden');
  }

  _refreshMixerLabels() {
    this.el.mixDrumsVal.textContent = `${this.el.mixDrumsSlider.value}%`;
    this.el.mixGuitarVal.textContent = `${this.el.mixGuitarSlider.value}%`;
    this.el.mixBassVal.textContent = `${this.el.mixBassSlider.value}%`;
    this.el.mixMetroVal.textContent = `${this.el.mixMetroSlider.value}%`;
  }

  _bindEvents() {
    // Search box
    this.el.searchInput.addEventListener('focus', () => this._renderSearchDropdown());
    this.el.searchInput.addEventListener('input', () => this._renderSearchDropdown());
    this.el.searchClearBtn.addEventListener('click', () => {
      this.el.searchInput.value = '';
      this._renderSearchDropdown();
      this.el.searchInput.focus();
    });

    // Header actions
    this.el.hdrDrumKeyBtn.addEventListener('click', () => this._openModal(this.el.drumKeyModal));
    this.el.dockDrumKeyBtn.addEventListener('click', () => this._openModal(this.el.drumKeyModal));
    this.el.hdrShortcutsBtn.addEventListener('click', () => this._openModal(this.el.shortcutsModal));
    this.el.settingOpenShortcutsBtn.addEventListener('click', () => this._openModal(this.el.shortcutsModal));

    const printAction = () => {
      this._closeAllPopovers();
      window.print();
    };
    this.el.hdrPrintBtn.addEventListener('click', printAction);
    this.el.settingPrintBtn.addEventListener('click', printAction);

    const toggleTheme = () => {
      this._applyTheme(this.prefs.theme === 'dark' ? 'light' : 'dark');
      savePrefs(this.prefs);
    };
    this.el.hdrThemeBtn.addEventListener('click', toggleTheme);
    this.el.settingDarkModeCheckbox.addEventListener('change', (e) => {
      this._applyTheme(e.target.checked ? 'dark' : 'light');
      savePrefs(this.prefs);
    });

    // Track pill opens mixer
    this.el.trackSelectorPill.addEventListener('click', (e) => {
      e.stopPropagation();
      this._togglePopover('mixer');
    });

    // Toolbar controls
    this.el.notationGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-view]');
      if (!btn) return;
      this.prefs.viewMode = btn.dataset.view;
      this.el.notationGroup.querySelectorAll('.seg-btn').forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
      this.renderer.setOptions({ viewMode: this.prefs.viewMode });
      this._syncUI(this.audio.getPlayheadState());
      savePrefs(this.prefs);
    });

    this.el.zoomGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-zoom]');
      if (!btn) return;
      this.prefs.zoom = Number(btn.dataset.zoom);
      this.el.zoomGroup.querySelectorAll('.seg-btn').forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
      this.renderer.setOptions({ zoom: this.prefs.zoom });
      this._syncUI(this.audio.getPlayheadState());
      savePrefs(this.prefs);
    });

    this.el.toggleLyricsBtn.addEventListener('click', () => {
      this.prefs.showLyrics = !this.prefs.showLyrics;
      this.el.toggleLyricsBtn.classList.toggle('active', this.prefs.showLyrics);
      this.el.toggleLyricsBtn.setAttribute('aria-pressed', String(this.prefs.showLyrics));
      this.renderer.setOptions({ showLyrics: this.prefs.showLyrics });
      this._syncUI(this.audio.getPlayheadState());
      savePrefs(this.prefs);
    });

    this.el.toggleLabelsBtn.addEventListener('click', () => {
      this.prefs.showLabels = !this.prefs.showLabels;
      this.el.toggleLabelsBtn.classList.toggle('active', this.prefs.showLabels);
      this.el.toggleLabelsBtn.setAttribute('aria-pressed', String(this.prefs.showLabels));
      this.renderer.setOptions({ showLabels: this.prefs.showLabels });
      this._syncUI(this.audio.getPlayheadState());
      savePrefs(this.prefs);
    });

    const toggleKitViz = () => {
      this.prefs.showKit = !this.prefs.showKit;
      this.el.toggleKitBtn.classList.toggle('active', this.prefs.showKit);
      this.el.toggleKitBtn.setAttribute('aria-pressed', String(this.prefs.showKit));
      this.el.drumKitPanel.classList.toggle('hidden', !this.prefs.showKit);
      savePrefs(this.prefs);
    };
    this.el.toggleKitBtn.addEventListener('click', toggleKitViz);

    // Transport buttons
    const togglePlay = () => {
      if (this.audio.isPlaying) {
        this.audio.pause();
      } else {
        this.audio.play();
      }
    };
    this.el.playPauseBtn.addEventListener('click', togglePlay);
    this.el.restartBtn.addEventListener('click', () => {
      this.audio.seek(0, 0);
      this.renderer.scrollToMeasure(1, 'smooth');
      this._syncUI(this.audio.getPlayheadState());
    });

    // Dock pill popovers & toggles
    this.el.loopBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this._togglePopover('loop');
    });
    this.el.speedBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this._togglePopover('speed');
    });
    this.el.mixerBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this._togglePopover('mixer');
    });
    this.el.settingsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this._togglePopover('settings');
    });

    this.el.metronomeBtn.addEventListener('click', () => {
      this.prefs.metronome = !this.audio.metronomeEnabled;
      this.audio.setMetronome(this.prefs.metronome);
      savePrefs(this.prefs);
    });

    this.el.countinBtn.addEventListener('click', () => {
      this.prefs.countIn = !this.audio.countInEnabled;
      this.audio.setCountIn(this.prefs.countIn);
      savePrefs(this.prefs);
    });

    // Loop popover controls
    this.el.loopEnableCheckbox.addEventListener('change', (e) => {
      this._setLoop(
        e.target.checked,
        Number(this.el.loopStartInput.value) || 1,
        Number(this.el.loopEndInput.value) || MEASURES.length
      );
    });

    const applyLoopInputs = () => {
      const s = Number(this.el.loopStartInput.value) || 1;
      const e = Number(this.el.loopEndInput.value) || MEASURES.length;
      this._setLoop(true, Math.min(s, e), Math.max(s, e));
    };
    const handleLoopTyping = () => {
      const s = Number(this.el.loopStartInput.value);
      const e = Number(this.el.loopEndInput.value);
      if (Number.isInteger(s) && Number.isInteger(e) && s >= 1 && e <= MEASURES.length && s <= e) {
        this._setLoop(true, s, e);
      }
    };
    this.el.loopStartInput.addEventListener('change', applyLoopInputs);
    this.el.loopEndInput.addEventListener('change', applyLoopInputs);
    this.el.loopStartInput.addEventListener('input', handleLoopTyping);
    this.el.loopEndInput.addEventListener('input', handleLoopTyping);
    this.el.loopStartDec.addEventListener('click', () => {
      this._setLoop(true, Math.max(1, this.audio.loopStartBar - 1), this.audio.loopEndBar);
    });
    this.el.loopStartInc.addEventListener('click', () => {
      const next = Math.min(this.audio.loopEndBar, this.audio.loopStartBar + 1);
      this._setLoop(true, next, this.audio.loopEndBar);
    });
    this.el.loopEndDec.addEventListener('click', () => {
      const next = Math.max(this.audio.loopStartBar, this.audio.loopEndBar - 1);
      this._setLoop(true, this.audio.loopStartBar, next);
    });
    this.el.loopEndInc.addEventListener('click', () => {
      this._setLoop(true, this.audio.loopStartBar, Math.min(MEASURES.length, this.audio.loopEndBar + 1));
    });
    this.el.loopCurrentSectionBtn.addEventListener('click', () => {
      const curBar = this.audio.getPlayheadState().currentMeasureNumber;
      const sec = getSectionForBar(curBar);
      this._setLoop(true, sec.startBar, sec.endBar);
      this.audio.seek(sec.startBar - 1, 0);
    });
    this.el.loopClearBtn.addEventListener('click', () => {
      this._setLoop(false, 1, MEASURES.length);
    });

    // Speed popover controls
    this.el.speedSlider.addEventListener('input', (e) => {
      const val = Number(e.target.value);
      this.prefs.speedPct = val;
      this.audio.setSpeed(val);
      savePrefs(this.prefs);
    });
    this.el.speedPopover.querySelectorAll('.preset-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const val = Number(chip.dataset.speed);
        this.prefs.speedPct = val;
        this.audio.setSpeed(val);
        savePrefs(this.prefs);
      });
    });

    const syncTrainer = () => {
      this.audio.setSpeedTrainer(
        this.el.speedTrainerCheckbox.checked,
        Number(this.el.trainerStepSelect.value),
        Number(this.el.trainerEverySelect.value)
      );
    };
    this.el.speedTrainerCheckbox.addEventListener('change', syncTrainer);
    this.el.trainerStepSelect.addEventListener('change', syncTrainer);
    this.el.trainerEverySelect.addEventListener('change', syncTrainer);

    // Mixer controls
    const updateMix = () => {
      this.prefs.mix = {
        drums: Number(this.el.mixDrumsSlider.value) / 100,
        guitarKeys: Number(this.el.mixGuitarSlider.value) / 100,
        bass: Number(this.el.mixBassSlider.value) / 100,
        metronome: Number(this.el.mixMetroSlider.value) / 100
      };
      this._refreshMixerLabels();
      this.audio.setTrackMix(this.prefs.mix);
      savePrefs(this.prefs);
    };
    this.el.mixDrumsSlider.addEventListener('input', updateMix);
    this.el.mixGuitarSlider.addEventListener('input', updateMix);
    this.el.mixBassSlider.addEventListener('input', updateMix);
    this.el.mixMetroSlider.addEventListener('input', updateMix);

    this.el.mixerMuteDrumsBtn.addEventListener('click', () => {
      this.audio.setDrumsMuted(!this.audio.drumsMuted);
    });
    this.el.mixerSoloDrumsBtn.addEventListener('click', () => {
      this.audio.setDrumsSolo(!this.audio.drumsSolo);
    });

    this.el.tonePresetGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tone]');
      if (!btn) return;
      this.prefs.tonePreset = btn.dataset.tone;
      this.el.tonePresetGroup.querySelectorAll('.seg-btn').forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
      this.audio.setTonePreset(this.prefs.tonePreset);
      savePrefs(this.prefs);
    });

    // Settings popover
    this.el.settingAutoScrollCheckbox.addEventListener('change', (e) => {
      this.prefs.autoScroll = e.target.checked;
      this.renderer.setOptions({ autoScroll: this.prefs.autoScroll });
      savePrefs(this.prefs);
    });

    // Timeline Scrubber
    const scrubFromClientX = (clientX, shouldSeek) => {
      const rect = this.el.timelineScrubber.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(0.999, (clientX - rect.left) / rect.width));
      const totalSteps = MEASURES.length * 16;
      const targetTotalStep = Math.floor(ratio * totalSteps);
      const mIdx = Math.floor(targetTotalStep / 16);
      const sIdx = targetTotalStep % 16;
      const barNum = mIdx + 1;
      const sec = getSectionForBar(barNum);

      this.el.timelineTooltip.textContent = `Bar ${barNum} · ${sec.name}`;
      this.el.timelineTooltip.style.left = `${ratio * 100}%`;
      this.el.timelineTooltip.classList.remove('hidden');

      if (shouldSeek) {
        this.audio.seek(mIdx, sIdx);
        this.renderer.scrollToMeasure(barNum, 'auto');
        this._syncUI(this.audio.getPlayheadState());
      }
    };

    this.el.timelineWrap.addEventListener('pointerdown', (e) => {
      this.isScrubbing = true;
      scrubFromClientX(e.clientX, true);
    });
    this.el.timelineWrap.addEventListener('pointermove', (e) => {
      scrubFromClientX(e.clientX, this.isScrubbing);
    });
    this.el.timelineWrap.addEventListener('pointerleave', () => {
      if (!this.isScrubbing) {
        this.el.timelineTooltip.classList.add('hidden');
      }
    });
    window.addEventListener('pointerup', () => {
      if (this.isScrubbing) {
        this.isScrubbing = false;
        this.el.timelineTooltip.classList.add('hidden');
      }
    });

    // Modal close events
    this.el.closeDrumKeyBtn.addEventListener('click', () => this._closeModals());
    this.el.closeShortcutsBtn.addEventListener('click', () => this._closeModals());
    [this.el.drumKeyModal, this.el.shortcutsModal].forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) this._closeModals();
      });
    });

    // Click outside popovers & search dropdown
    document.addEventListener('click', (e) => {
      if (!this.el.searchWrap.contains(e.target)) {
        this.el.searchDropdown.classList.add('hidden');
      }
      if (
        this.activePopover &&
        !e.target.closest('.dock-popover') &&
        !e.target.closest('#player-dock') &&
        !e.target.closest('#track-selector-pill')
      ) {
        this._closeAllPopovers();
      }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this._closeModals();
        this._closeAllPopovers();
        this.el.searchDropdown.classList.add('hidden');
        return;
      }

      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'Home') {
        e.preventDefault();
        this.audio.seek(0, 0);
        this.renderer.scrollToMeasure(1, 'smooth');
        this._syncUI(this.audio.getPlayheadState());
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (e.shiftKey) {
          this._setLoop(true, this.audio.loopStartBar, Math.max(this.audio.loopStartBar, this.audio.loopEndBar - 1));
        } else {
          const cur = this.audio.getPlayheadState().measureIdx;
          this.audio.seek(Math.max(0, cur - 1), 0);
          this._syncUI(this.audio.getPlayheadState());
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (e.shiftKey) {
          this._setLoop(true, this.audio.loopStartBar, Math.min(MEASURES.length, this.audio.loopEndBar + 1));
        } else {
          const cur = this.audio.getPlayheadState().measureIdx;
          this.audio.seek(Math.min(MEASURES.length - 1, cur + 1), 0);
          this._syncUI(this.audio.getPlayheadState());
        }
      } else if (e.key.toLowerCase() === 'l') {
        e.preventDefault();
        this._setLoop(!this.audio.loopEnabled, this.audio.loopStartBar, this.audio.loopEndBar);
      } else if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        this._togglePopover('speed');
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        this.prefs.metronome = !this.audio.metronomeEnabled;
        this.audio.setMetronome(this.prefs.metronome);
        savePrefs(this.prefs);
      } else if (e.key.toLowerCase() === 'c') {
        e.preventDefault();
        this.prefs.countIn = !this.audio.countInEnabled;
        this.audio.setCountIn(this.prefs.countIn);
        savePrefs(this.prefs);
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        if (e.altKey) {
          this.audio.setDrumsSolo(!this.audio.drumsSolo);
        } else {
          this.audio.setDrumsMuted(!this.audio.drumsMuted);
        }
      } else if (e.key.toLowerCase() === 't') {
        e.preventDefault();
        this._togglePopover('mixer');
      } else if (e.key.toLowerCase() === 'k') {
        e.preventDefault();
        this._openModal(this.el.drumKeyModal);
      } else if (e.key.toLowerCase() === 'v') {
        e.preventDefault();
        toggleKitViz();
      } else if (e.key.toLowerCase() === 'd') {
        e.preventDefault();
        toggleTheme();
      } else if (e.key === '?') {
        e.preventDefault();
        this._openModal(this.el.shortcutsModal);
      }
    });

    // Responsive re-render on resize
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        this.renderer.render();
        this._syncUI(this.audio.getPlayheadState());
      }, 120);
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.__songsterrApp = new SongsterrApp();
});

export const SONG_META = {
  title: 'Christmas Kids',
  artist: 'Roar',
  album: "I Can't Handle Change",
  year: 2010,
  drummer: 'Owen Richard Evans',
  bpm: 152,
  timeSignature: [4, 4],
  key: 'D Major',
  difficulty: 'Intermediate (2/5)',
  totalMeasures: 82,
  durationLabel: '2:15',
  trackLabel: 'Drums — Owen Richard Evans',
  tuning: 'Standard 5-Piece Kit'
};

export const DRUM_MAP = {
  CR: {
    code: 'CR',
    name: 'Crash Cymbal 1',
    short: 'CR1',
    staffY: -15,
    head: 'x',
    ledger: true,
    tabRow: 'CC',
    voice: 'up',
    color: '#D97706'
  },
  CR2: {
    code: 'CR2',
    name: 'Crash Cymbal 2',
    short: 'CR2',
    staffY: -20,
    head: 'x-ring',
    ledger: true,
    tabRow: 'CC',
    voice: 'up',
    color: '#B45309'
  },
  TB: {
    code: 'TB',
    name: 'Tambourine',
    short: 'TB',
    staffY: -10,
    head: 'diamond-open',
    ledger: true,
    tabRow: 'TB',
    voice: 'up',
    color: '#0D9488'
  },
  HH: {
    code: 'HH',
    name: 'Closed Hi-Hat',
    short: 'HH',
    staffY: -5,
    head: 'x',
    ledger: false,
    tabRow: 'HH',
    voice: 'up',
    color: '#0284C7'
  },
  HO: {
    code: 'HO',
    name: 'Open Hi-Hat',
    short: 'HO',
    staffY: -5,
    head: 'x-open',
    ledger: false,
    tabRow: 'HH',
    voice: 'up',
    color: '#0369A1'
  },
  RD: {
    code: 'RD',
    name: 'Ride Cymbal',
    short: 'RD',
    staffY: 0,
    head: 'x',
    ledger: false,
    tabRow: 'RD',
    voice: 'up',
    color: '#2563EB'
  },
  RB: {
    code: 'RB',
    name: 'Ride Bell',
    short: 'RB',
    staffY: 0,
    head: 'diamond',
    ledger: false,
    tabRow: 'RD',
    voice: 'up',
    color: '#1D4ED8'
  },
  T1: {
    code: 'T1',
    name: 'High Tom',
    short: 'T1',
    staffY: 5,
    head: 'oval',
    ledger: false,
    tabRow: 'T1',
    voice: 'up',
    color: '#EA580C'
  },
  T2: {
    code: 'T2',
    name: 'Mid Tom',
    short: 'T2',
    staffY: 10,
    head: 'oval',
    ledger: false,
    tabRow: 'T2',
    voice: 'up',
    color: '#C2410C'
  },
  SD: {
    code: 'SD',
    name: 'Snare Drum',
    short: 'SD',
    staffY: 15,
    head: 'oval',
    ledger: false,
    tabRow: 'SD',
    voice: 'up',
    color: '#DC2626'
  },
  RS: {
    code: 'RS',
    name: 'Cross-Stick (Rim)',
    short: 'RS',
    staffY: 15,
    head: 'x',
    ledger: false,
    tabRow: 'SD',
    voice: 'up',
    color: '#B91C1C'
  },
  FT: {
    code: 'FT',
    name: 'Floor Tom',
    short: 'FT',
    staffY: 25,
    head: 'oval',
    ledger: false,
    tabRow: 'FT',
    voice: 'up',
    color: '#9A3412'
  },
  BD: {
    code: 'BD',
    name: 'Bass Drum (Kick)',
    short: 'BD',
    staffY: 35,
    head: 'oval',
    ledger: false,
    tabRow: 'BD',
    voice: 'down',
    color: '#1E293B'
  },
  HF: {
    code: 'HF',
    name: 'Hi-Hat Pedal',
    short: 'HF',
    staffY: 45,
    head: 'x',
    ledger: false,
    tabRow: 'HF',
    voice: 'down',
    color: '#475569'
  }
};

export const TAB_ROW_ORDER = ['CC', 'RD', 'HH', 'TB', 'SD', 'T1', 'T2', 'FT', 'BD', 'HF'];

// MIDI note arrays: [bassRoot, ...upperChordTones]
export const CHORD_VOICINGS = {
  D: [38, 57, 62, 66, 69],
  Daug: [38, 58, 62, 66, 70],
  Bm: [35, 54, 59, 62, 66],
  G: [43, 55, 59, 62, 67],
  A7: [45, 55, 57, 61, 64],
  Gm: [43, 55, 58, 62, 67],
  E7: [40, 56, 59, 62, 64],
  Am: [45, 57, 60, 64, 69],
  Em: [40, 55, 59, 64, 67],
  'F#': [42, 54, 58, 61, 66],
  'F#m': [42, 54, 57, 61, 66],
  Faug: [41, 53, 57, 61, 65],
  'A/E': [40, 57, 61, 64, 69],
  D7: [38, 57, 60, 62, 66],
  Bbmaj7: [46, 57, 58, 62, 65],
  A: [45, 57, 61, 64, 69]
};

export const SECTIONS = [
  { id: 'intro', name: 'Intro', startBar: 1, endBar: 4, color: '#0095FF' },
  { id: 'verse-1', name: 'Verse 1', startBar: 5, endBar: 16, color: '#0EA5E9' },
  { id: 'chorus-1', name: 'Chorus 1', startBar: 17, endBar: 28, color: '#F59E0B' },
  { id: 'interlude', name: 'Interlude', startBar: 29, endBar: 34, color: '#10B981' },
  { id: 'bridge', name: 'Bridge', startBar: 35, endBar: 50, color: '#E11D48' },
  { id: 'breakdown', name: 'Breakdown', startBar: 51, endBar: 62, color: '#0891B2' },
  { id: 'climax', name: 'Climax', startBar: 63, endBar: 70, color: '#EF4444' },
  { id: 'outro', name: 'Final Chorus & Outro', startBar: 71, endBar: 82, color: '#F97316' }
];

function createStepBuilder() {
  const steps = {};
  const add = (step, drum, opts = {}) => {
    if (!steps[step]) steps[step] = [];
    steps[step].push({ drum, vel: opts.vel ?? 0.85, ...opts });
  };
  return { steps, add };
}

function hit(drum, vel = 0.85, extra = {}) {
  return { drum, vel, ...extra };
}

function buildPattern(patternFn) {
  const b = createStepBuilder();
  patternFn(b.add);
  return b.steps;
}

// Reusable musical groove builders tailored to Roar's "Christmas Kids"
function introGroove(withCrash = false, withFill = false) {
  return buildPattern((add) => {
    if (withCrash) add(0, 'CR', { vel: 0.92, accent: true });
    [0, 2, 4, 6, 8, 10, 12, 14].forEach((s, idx) => {
      if (withCrash && s === 0) return;
      add(s, 'HH', { vel: idx % 2 === 0 ? 0.8 : 0.6 });
    });
    // Phil Spector / Ronettes-style indie pop kick bounce
    add(0, 'BD', { vel: 0.92 });
    add(6, 'BD', { vel: 0.82 });
    add(8, 'BD', { vel: 0.88 });
    // Backbeat snare + subtle tambourine shimmer
    add(4, 'SD', { vel: 0.88 });
    add(4, 'TB', { vel: 0.65 });
    add(12, 'SD', { vel: 0.9 });
    add(12, 'TB', { vel: 0.68 });

    if (withFill) {
      add(10, 'SD', { vel: 0.72, ghost: true });
      add(11, 'SD', { vel: 0.78 });
      add(13, 'T1', { vel: 0.84 });
      add(14, 'T2', { vel: 0.86 });
      add(15, 'FT', { vel: 0.9, accent: true });
    }
  });
}

function verseGroove({ crash = false, ghostSnare = true, openEnd = false, fillType = null } = {}) {
  return buildPattern((add) => {
    if (crash) {
      add(0, 'CR', { vel: 0.92, accent: true });
    }
    const hatSteps = [0, 2, 4, 6, 8, 10, 12, 14];
    hatSteps.forEach((s, idx) => {
      if (crash && s === 0) return;
      if (fillType && s >= 12) return;
      if (openEnd && s === 14) {
        add(s, 'HO', { vel: 0.82 });
      } else {
        add(s, 'HH', { vel: idx % 2 === 0 ? 0.78 : 0.56 });
      }
    });

    // Driving verse kick: 1, 2&, 3 (plus 4& pickup on alternate bars)
    add(0, 'BD', { vel: 0.92 });
    add(6, 'BD', { vel: 0.8 });
    add(8, 'BD', { vel: 0.86 });
    if (openEnd) add(14, 'BD', { vel: 0.78 });

    // Snare on 2 & 4 + optional ghost note on "e" of 3 or "a" of 2
    add(4, 'SD', { vel: 0.88 });
    if (ghostSnare) add(7, 'SD', { vel: 0.35, ghost: true });
    if (!fillType) {
      add(12, 'SD', { vel: 0.9 });
    } else if (fillType === 'short') {
      add(12, 'SD', { vel: 0.9, accent: true });
      add(14, 'SD', { vel: 0.82 });
      add(15, 'T1', { vel: 0.85 });
    } else if (fillType === 'turnaround') {
      add(10, 'SD', { vel: 0.78 });
      add(12, 'SD', { vel: 0.88, accent: true });
      add(13, 'T1', { vel: 0.84 });
      add(14, 'T2', { vel: 0.86 });
      add(15, 'FT', { vel: 0.92 });
      add(14, 'BD', { vel: 0.8 });
    }
  });
}

function preChorusGroove(barOffset) {
  // Bars 17-20 / 71-74: G, G, Gm, Gm ("You'll change your name or change your mind...")
  return buildPattern((add) => {
    if (barOffset === 0) {
      add(0, 'CR', { vel: 0.95, accent: true });
    }
    if (barOffset < 3) {
      [0, 2, 4, 6, 8, 10, 12, 14].forEach((s, i) => {
        if (barOffset === 0 && s === 0) return;
        add(s, i === 6 ? 'HO' : 'HH', { vel: i % 2 === 0 ? 0.84 : 0.64 });
      });
      add(0, 'BD', { vel: 0.94 });
      add(6, 'BD', { vel: 0.84 });
      add(8, 'BD', { vel: 0.88 });
      add(4, 'SD', { vel: 0.9 });
      add(12, 'SD', { vel: 0.92 });
      add(4, 'TB', { vel: 0.7 });
      add(12, 'TB', { vel: 0.72 });
      if (barOffset === 2) {
        add(14, 'BD', { vel: 0.82 });
      }
    } else {
      // Bar 20 / 74: Snare + Floor tom crescendo build into the chorus!
      add(0, 'BD', { vel: 0.95 });
      add(0, 'SD', { vel: 0.76 });
      add(2, 'SD', { vel: 0.78 });
      add(4, 'SD', { vel: 0.82 });
      add(4, 'FT', { vel: 0.75 });
      add(6, 'SD', { vel: 0.85 });
      add(6, 'FT', { vel: 0.78 });
      add(8, 'SD', { vel: 0.88 });
      add(8, 'FT', { vel: 0.82 });
      add(10, 'SD', { vel: 0.92 });
      add(10, 'FT', { vel: 0.86 });
      add(12, 'SD', { vel: 0.96, accent: true });
      add(12, 'FT', { vel: 0.9 });
      add(14, 'SD', { vel: 1.0, accent: true });
      add(15, 'FT', { vel: 0.95 });
      add(8, 'BD', { vel: 0.88 });
      add(12, 'BD', { vel: 0.92 });
    }
  });
}

function chorusGroove({ crash = null, bellOnBeat = false, fillType = null } = {}) {
  return buildPattern((add) => {
    if (crash) add(0, crash, { vel: 0.96, accent: true });
    [0, 2, 4, 6, 8, 10, 12, 14].forEach((s, i) => {
      if (crash && s === 0) return;
      if (fillType && s >= 12) return;
      if (bellOnBeat && (s === 0 || s === 8)) {
        add(s, 'RB', { vel: 0.9, accent: true });
      } else {
        add(s, 'RD', { vel: i % 2 === 0 ? 0.86 : 0.68 });
      }
    });

    // Tambourine shimmer on 2 & 4
    add(4, 'TB', { vel: 0.82 });
    add(12, 'TB', { vel: 0.84 });

    // Driving indie chorus kick
    add(0, 'BD', { vel: 0.95 });
    add(6, 'BD', { vel: 0.86 });
    add(8, 'BD', { vel: 0.9 });
    add(10, 'BD', { vel: 0.8 });

    // Punchy snare
    add(4, 'SD', { vel: 0.94, accent: true });
    if (!fillType) {
      add(12, 'SD', { vel: 0.96, accent: true });
    } else if (fillType === 'chorus-mid') {
      add(12, 'SD', { vel: 0.95, flam: true });
      add(14, 'T1', { vel: 0.88 });
      add(15, 'T2', { vel: 0.9 });
    } else if (fillType === 'chorus-end') {
      add(12, 'SD', { vel: 0.95, accent: true });
      add(13, 'SD', { vel: 0.86 });
      add(14, 'T1', { vel: 0.88 });
      add(15, 'FT', { vel: 0.94 });
    } else if (fillType === 'outro-turn') {
      add(8, 'SD', { vel: 0.88 });
      add(10, 'T1', { vel: 0.88 });
      add(12, 'T2', { vel: 0.9 });
      add(13, 'T2', { vel: 0.85 });
      add(14, 'FT', { vel: 0.92 });
      add(15, 'FT', { vel: 0.96, accent: true });
    }
  });
}

function interludeGroove(barOffset) {
  // Bars 29-34: "Appearing unsightly / With devils inside me"
  return buildPattern((add) => {
    if (barOffset < 4) {
      // Tense punctuated hits with open-hat splashes + floor tom pulse
      if (barOffset === 0 || barOffset === 2) {
        add(0, 'CR', { vel: 0.92, accent: true });
      } else {
        add(0, 'HO', { vel: 0.84 });
      }
      add(0, 'BD', { vel: 0.92 });
      add(2, 'HH', { vel: 0.7 });
      add(4, 'SD', { vel: 0.9, accent: true });
      add(4, 'HO', { vel: 0.8 });
      add(6, 'HF', { vel: 0.72 });
      add(8, 'BD', { vel: 0.88 });
      add(8, 'HH', { vel: 0.76 });
      add(10, 'BD', { vel: 0.84 });
      add(10, 'HH', { vel: 0.72 });
      add(12, 'SD', { vel: 0.92, accent: true });
      add(12, 'HH', { vel: 0.78 });
      if (barOffset === 3) {
        add(14, 'SD', { vel: 0.84 });
        add(15, 'FT', { vel: 0.88 });
      }
    } else if (barOffset === 4) {
      // Bar 33: 8th-note snare + floor tom ramp
      [0, 2, 4, 6, 8, 10, 12, 14].forEach((s, i) => {
        add(s, 'SD', { vel: 0.72 + i * 0.03 });
        add(s, 'FT', { vel: 0.7 + i * 0.03 });
      });
      add(0, 'BD', { vel: 0.9 });
      add(4, 'BD', { vel: 0.86 });
      add(8, 'BD', { vel: 0.9 });
      add(12, 'BD', { vel: 0.94 });
    } else {
      // Bar 34: 16th-note explosive fill into Bridge
      add(0, 'SD', { vel: 0.88 });
      add(0, 'BD', { vel: 0.92 });
      add(2, 'SD', { vel: 0.85 });
      add(4, 'SD', { vel: 0.92, accent: true });
      add(6, 'T1', { vel: 0.86 });
      add(8, 'T1', { vel: 0.88 });
      add(9, 'T1', { vel: 0.82 });
      add(10, 'T2', { vel: 0.9 });
      add(11, 'T2', { vel: 0.85 });
      add(12, 'FT', { vel: 0.94, accent: true });
      add(13, 'FT', { vel: 0.88 });
      add(14, 'SD', { vel: 0.96, accent: true });
      add(15, 'SD', { vel: 0.98, accent: true });
      add(12, 'BD', { vel: 0.92 });
    }
  });
}

function bridgeGroove(barOffset) {
  // Bars 35-50: Am, D, G, Em x4 ("If you ever try to leave me I'll find you, Ronnie")
  return buildPattern((add) => {
    const cyclePos = barOffset % 4;
    if (barOffset === 0) add(0, 'CR', { vel: 0.95, accent: true });
    if (barOffset === 8) add(0, 'CR2', { vel: 0.96, accent: true });

    if (barOffset < 8) {
      // Bars 35-42: Driving tight hi-hat + punchy bridge beat
      [0, 2, 4, 6, 8, 10, 12, 14].forEach((s, i) => {
        if (barOffset === 0 && s === 0) return;
        add(s, i === 7 && cyclePos === 3 ? 'HO' : 'HH', { vel: i % 2 === 0 ? 0.82 : 0.62 });
      });
      add(0, 'BD', { vel: 0.92 });
      add(6, 'BD', { vel: 0.82 });
      add(8, 'BD', { vel: 0.88 });
      add(4, 'SD', { vel: 0.9 });
      add(12, 'SD', { vel: 0.92 });
      if (cyclePos === 3 && barOffset === 7) {
        add(14, 'SD', { vel: 0.84 });
        add(15, 'T1', { vel: 0.88 });
      }
    } else if (barOffset < 14) {
      // Bars 43-48: Escalated washy ride / crash pulse + tambourine
      [0, 2, 4, 6, 8, 10, 12, 14].forEach((s, i) => {
        if (barOffset === 8 && s === 0) return;
        add(s, i % 4 === 0 ? 'RB' : 'RD', { vel: i % 2 === 0 ? 0.88 : 0.72 });
      });
      add(4, 'TB', { vel: 0.8 });
      add(12, 'TB', { vel: 0.82 });
      add(0, 'BD', { vel: 0.94 });
      add(6, 'BD', { vel: 0.86 });
      add(8, 'BD', { vel: 0.9 });
      add(10, 'BD', { vel: 0.8 });
      add(4, 'SD', { vel: 0.94, accent: true });
      add(12, 'SD', { vel: 0.96, accent: true });
      if (barOffset === 11) {
        add(14, 'T2', { vel: 0.88 });
        add(15, 'FT', { vel: 0.92 });
      }
    } else if (barOffset === 14) {
      // Bar 49: Chromatic unison guitar break accents (E-Eb-D-C#-C-B-A)
      add(0, 'CR', { vel: 0.96, accent: true });
      add(0, 'BD', { vel: 0.96 });
      add(2, 'SD', { vel: 0.9, accent: true });
      add(4, 'CR2', { vel: 0.92, accent: true });
      add(4, 'BD', { vel: 0.94 });
      add(6, 'SD', { vel: 0.92, accent: true });
      add(8, 'CR', { vel: 0.95, accent: true });
      add(8, 'BD', { vel: 0.94 });
      add(10, 'T1', { vel: 0.88 });
      add(12, 'T2', { vel: 0.9 });
      add(14, 'FT', { vel: 0.94, accent: true });
      add(14, 'BD', { vel: 0.92 });
    } else {
      // Bar 50: Final chromatic cadence + decrescendo into Breakdown
      add(0, 'CR', { vel: 0.96, accent: true });
      add(0, 'BD', { vel: 0.96 });
      add(4, 'SD', { vel: 0.9, flam: true });
      add(8, 'BD', { vel: 0.86 });
      add(12, 'HF', { vel: 0.72 });
    }
  });
}

function breakdownGroove(barOffset) {
  // Bars 51-62: "I'm leaving, Phil, I'm leaving now..."
  return buildPattern((add) => {
    if (barOffset < 6) {
      // Bars 51-56: Sparse heartbeat kick + cross-stick (RS) + subtle closed hats
      [0, 4, 8, 12].forEach((s) => {
        add(s, 'HH', { vel: 0.56 });
      });
      add(0, 'BD', { vel: 0.78 });
      add(8, 'BD', { vel: 0.74 });
      if (barOffset % 2 === 1) add(14, 'BD', { vel: 0.65 });
      add(4, 'RS', { vel: 0.74 });
      add(12, 'RS', { vel: 0.76 });
      add(6, 'HF', { vel: 0.55 });
    } else if (barOffset < 10) {
      // Bars 57-60: Rebuild to full snare & 8th hi-hats ("I'll drink myself to death...")
      if (barOffset === 6) add(0, 'CR', { vel: 0.85 });
      [0, 2, 4, 6, 8, 10, 12, 14].forEach((s, i) => {
        if (barOffset === 6 && s === 0) return;
        add(s, 'HH', { vel: i % 2 === 0 ? 0.78 : 0.6 });
      });
      add(0, 'BD', { vel: 0.88 });
      add(6, 'BD', { vel: 0.8 });
      add(8, 'BD', { vel: 0.86 });
      add(4, 'SD', { vel: 0.88 });
      add(12, 'SD', { vel: 0.9 });
      if (barOffset === 9) {
        add(14, 'SD', { vel: 0.82 });
        add(15, 'SD', { vel: 0.86 });
      }
    } else if (barOffset === 10) {
      // Bar 61: Dramatic stop hit on beat 1 + breath
      add(0, 'CR', { vel: 0.96, accent: true });
      add(0, 'BD', { vel: 0.96 });
      add(0, 'SD', { vel: 0.92, flam: true });
      add(8, 'HF', { vel: 0.68 });
      add(12, 'SD', { vel: 0.55, ghost: true });
    } else {
      // Bar 62: Snare & tom crescendo launch into Climax
      add(0, 'SD', { vel: 0.7 });
      add(2, 'SD', { vel: 0.74 });
      add(4, 'SD', { vel: 0.8 });
      add(6, 'SD', { vel: 0.84 });
      add(8, 'SD', { vel: 0.88, accent: true });
      add(9, 'SD', { vel: 0.82 });
      add(10, 'T1', { vel: 0.88 });
      add(11, 'T1', { vel: 0.84 });
      add(12, 'T2', { vel: 0.92, accent: true });
      add(13, 'T2', { vel: 0.86 });
      add(14, 'FT', { vel: 0.95, accent: true });
      add(15, 'FT', { vel: 0.98, accent: true });
      add(8, 'BD', { vel: 0.88 });
      add(12, 'BD', { vel: 0.94 });
    }
  });
}

function climaxGroove(barOffset) {
  // Bars 63-70: "So get me out of here" — anthemic open-hat / crash-ride drive
  return buildPattern((add) => {
    if (barOffset === 0 || barOffset === 4) {
      add(0, 'CR', { vel: 0.98, accent: true });
    } else {
      add(0, 'CR2', { vel: 0.92, accent: true });
    }

    if (barOffset < 7) {
      [2, 4, 6, 8, 10, 12, 14].forEach((s, i) => {
        add(s, 'HO', { vel: i % 2 === 0 ? 0.78 : 0.88 });
      });
      add(4, 'TB', { vel: 0.86 });
      add(12, 'TB', { vel: 0.88 });
      add(0, 'BD', { vel: 0.98 });
      add(6, 'BD', { vel: 0.88 });
      add(8, 'BD', { vel: 0.94 });
      add(10, 'BD', { vel: 0.84 });
      add(4, 'SD', { vel: 0.98, accent: true });
      add(12, 'SD', { vel: 0.98, accent: true });
      if (barOffset === 3) {
        add(14, 'SD', { vel: 0.9 });
        add(15, 'SD', { vel: 0.92 });
      }
    } else {
      // Bar 70: Signature 16th-note tom fill (SD-SD-T1-T1-T2-T2-FT-FT) on beats 3-4
      add(2, 'HO', { vel: 0.82 });
      add(4, 'HO', { vel: 0.86 });
      add(6, 'HO', { vel: 0.84 });
      add(0, 'BD', { vel: 0.96 });
      add(4, 'SD', { vel: 0.96, accent: true });
      add(6, 'BD', { vel: 0.86 });
      add(8, 'SD', { vel: 0.92, accent: true });
      add(9, 'SD', { vel: 0.86 });
      add(10, 'T1', { vel: 0.9 });
      add(11, 'T1', { vel: 0.86 });
      add(12, 'T2', { vel: 0.92 });
      add(13, 'T2', { vel: 0.88 });
      add(14, 'FT', { vel: 0.96, accent: true });
      add(15, 'FT', { vel: 0.98, accent: true });
      add(8, 'BD', { vel: 0.9 });
      add(12, 'BD', { vel: 0.94 });
    }
  });
}

function outroFinaleBar() {
  // Bar 82: Beat 1 finale crash + kick + snare flam ring-out
  return buildPattern((add) => {
    add(0, 'CR', { vel: 1.0, accent: true });
    add(0, 'CR2', { vel: 0.95, accent: true });
    add(0, 'BD', { vel: 1.0, accent: true });
    add(0, 'SD', { vel: 0.98, accent: true, flam: true });
    add(0, 'TB', { vel: 0.9 });
  });
}

const RAW_MEASURES = [
  // Intro (1-4)
  { number: 1, section: 'Intro', chord: 'D', lyric: '(Intro)', dynamic: 'mf', steps: introGroove(true, false) },
  { number: 2, chord: 'Daug', steps: introGroove(false, false) },
  { number: 3, chord: 'Bm', steps: introGroove(false, false) },
  { number: 4, chord: 'D', steps: introGroove(false, true) },

  // Verse 1 (5-16)
  { number: 5, section: 'Verse 1', chord: 'D', lyric: 'Ronnette, my dear,', dynamic: 'mp', steps: verseGroove({ crash: true, ghostSnare: true }) },
  { number: 6, chord: 'Daug', lyric: "don't ever disappear", steps: verseGroove({ ghostSnare: true }) },
  { number: 7, chord: 'Bm', lyric: 'Do what you want', steps: verseGroove({ ghostSnare: true }) },
  { number: 8, chord: 'Bm', lyric: 'as long as you stay near', steps: verseGroove({ openEnd: true }) },
  { number: 9, chord: 'G', lyric: 'I need you now,', steps: verseGroove({ crash: true, ghostSnare: true }) },
  { number: 10, chord: 'A7', lyric: 'I love you so much', steps: verseGroove({ ghostSnare: true }) },
  { number: 11, chord: 'G', lyric: 'More than you', steps: verseGroove({ ghostSnare: true }) },
  { number: 12, chord: 'A7', lyric: 'could know...', steps: verseGroove({ fillType: 'short' }) },
  { number: 13, chord: 'D', lyric: 'The Christmas kids', dynamic: 'mf', steps: verseGroove({ crash: true, ghostSnare: true }) },
  { number: 14, chord: 'Daug', lyric: 'were nothing but a gift', steps: verseGroove({ ghostSnare: true }) },
  { number: 15, chord: 'Bm', lyric: 'And love is a tower', steps: verseGroove({ ghostSnare: true }) },
  { number: 16, chord: 'Bm', lyric: 'where all of us can live', steps: verseGroove({ fillType: 'turnaround' }) },

  // Chorus 1 (17-28)
  { number: 17, section: 'Chorus 1', chord: 'G', lyric: "You'll change your name", dynamic: 'f', steps: preChorusGroove(0) },
  { number: 18, chord: 'G', lyric: 'or change your mind', steps: preChorusGroove(1) },
  { number: 19, chord: 'Gm', lyric: 'And leave this f*cked up', steps: preChorusGroove(2) },
  { number: 20, chord: 'Gm', lyric: 'place behind...', dynamic: 'cresc.', steps: preChorusGroove(3) },
  { number: 21, chord: 'D', lyric: "But I'll know,", dynamic: 'f', steps: chorusGroove({ crash: 'CR', bellOnBeat: true }) },
  { number: 22, chord: 'Bm', lyric: "I'll know", steps: chorusGroove({ bellOnBeat: false }) },
  { number: 23, chord: 'D', lyric: "I'll know,", steps: chorusGroove({ bellOnBeat: true }) },
  { number: 24, chord: 'Bm', lyric: "I'll know", steps: chorusGroove({ fillType: 'chorus-mid' }) },
  { number: 25, chord: 'D', lyric: "I'll know,", steps: chorusGroove({ crash: 'CR2', bellOnBeat: true }) },
  { number: 26, chord: 'Bm', lyric: "I'll know", steps: chorusGroove({ bellOnBeat: false }) },
  { number: 27, chord: 'D', lyric: "I'll know,", steps: chorusGroove({ bellOnBeat: true }) },
  { number: 28, chord: 'Bm', lyric: "I'll know", steps: chorusGroove({ fillType: 'chorus-end' }) },

  // Interlude (29-34)
  { number: 29, section: 'Interlude', chord: 'G', lyric: 'Appearing', dynamic: 'mf', steps: interludeGroove(0) },
  { number: 30, chord: 'E7', lyric: 'unsightly', steps: interludeGroove(1) },
  { number: 31, chord: 'G', lyric: 'With devils', steps: interludeGroove(2) },
  { number: 32, chord: 'E7', lyric: 'inside me', steps: interludeGroove(3) },
  { number: 33, chord: 'G', lyric: '(build)', dynamic: 'cresc.', steps: interludeGroove(4) },
  { number: 34, chord: 'E7', lyric: '(fill into bridge)', steps: interludeGroove(5) },

  // Bridge (35-50)
  { number: 35, section: 'Bridge', chord: 'Am', lyric: 'If you ever try', dynamic: 'f', steps: bridgeGroove(0) },
  { number: 36, chord: 'D', lyric: 'to leave me', steps: bridgeGroove(1) },
  { number: 37, chord: 'G', lyric: "I'll find you,", steps: bridgeGroove(2) },
  { number: 38, chord: 'Em', lyric: 'Ronnie', steps: bridgeGroove(3) },
  { number: 39, chord: 'Am', lyric: 'If you ever try', steps: bridgeGroove(4) },
  { number: 40, chord: 'D', lyric: 'to leave me', steps: bridgeGroove(5) },
  { number: 41, chord: 'G', lyric: "I'll find you,", steps: bridgeGroove(6) },
  { number: 42, chord: 'Em', lyric: 'Ronnie', steps: bridgeGroove(7) },
  { number: 43, chord: 'Am', lyric: 'If you ever try', dynamic: 'ff', steps: bridgeGroove(8) },
  { number: 44, chord: 'D', lyric: 'to leave me', steps: bridgeGroove(9) },
  { number: 45, chord: 'G', lyric: "I'll find you,", steps: bridgeGroove(10) },
  { number: 46, chord: 'Em', lyric: 'Ronnie', steps: bridgeGroove(11) },
  { number: 47, chord: 'Am', lyric: 'If you ever try', steps: bridgeGroove(12) },
  { number: 48, chord: 'D', lyric: 'to leave me', steps: bridgeGroove(13) },
  { number: 49, chord: 'G', lyric: "I'll find you", steps: bridgeGroove(14) },
  { number: 50, chord: 'Em', lyric: '(chromatic break)', steps: bridgeGroove(15) },

  // Breakdown (51-62)
  { number: 51, section: 'Breakdown', chord: 'D', lyric: "I'm leaving, Phil,", dynamic: 'mp', steps: breakdownGroove(0) },
  { number: 52, chord: 'F#', lyric: "I'm leaving now", steps: breakdownGroove(1) },
  { number: 53, chord: 'G', lyric: "I'm going to escape", steps: breakdownGroove(2) },
  { number: 54, chord: 'F#m', lyric: "but you won't know how", steps: breakdownGroove(3) },
  { number: 55, chord: 'G', lyric: 'Or where to find me', steps: breakdownGroove(4) },
  { number: 56, chord: 'F#m', lyric: "when I'm gone", steps: breakdownGroove(5) },
  { number: 57, chord: 'F#m', lyric: "I'll drink myself to death", dynamic: 'mf', steps: breakdownGroove(6) },
  { number: 58, chord: 'Faug', lyric: 'inside this prison cell', steps: breakdownGroove(7) },
  { number: 59, chord: 'A/E', lyric: 'This prison', steps: breakdownGroove(8) },
  { number: 60, chord: 'D7', lyric: 'cell...', steps: breakdownGroove(9) },
  { number: 61, chord: 'G', lyric: '(stop)', dynamic: 'f', steps: breakdownGroove(10) },
  { number: 62, chord: 'A', lyric: '(crescendo build)', dynamic: 'cresc.', steps: breakdownGroove(11) },

  // Climax (63-70)
  { number: 63, section: 'Climax', chord: 'D', lyric: 'So get me out', dynamic: 'ff', steps: climaxGroove(0) },
  { number: 64, chord: 'G', lyric: 'of here,', steps: climaxGroove(1) },
  { number: 65, chord: 'D', lyric: 'So get me out', steps: climaxGroove(2) },
  { number: 66, chord: 'Bm', lyric: 'of here', steps: climaxGroove(3) },
  { number: 67, chord: 'D', lyric: 'So get me out', steps: climaxGroove(4) },
  { number: 68, chord: 'G', lyric: 'of here,', steps: climaxGroove(5) },
  { number: 69, chord: 'D', lyric: 'So get me out', steps: climaxGroove(6) },
  { number: 70, chord: 'Bm', lyric: 'of here!', steps: climaxGroove(7) },

  // Final Chorus & Outro (71-82)
  { number: 71, section: 'Final Chorus & Outro', chord: 'G', lyric: "You'll change your name", dynamic: 'f', steps: preChorusGroove(0) },
  { number: 72, chord: 'G', lyric: 'or change your mind', steps: preChorusGroove(1) },
  { number: 73, chord: 'Gm', lyric: 'And leave this f*cked up', steps: preChorusGroove(2) },
  { number: 74, chord: 'Gm', lyric: 'place behind...', dynamic: 'cresc.', steps: preChorusGroove(3) },
  { number: 75, chord: 'D', lyric: "But I'll know,", dynamic: 'ff', steps: chorusGroove({ crash: 'CR', bellOnBeat: true }) },
  { number: 76, chord: 'Bm', lyric: "I'll know", steps: chorusGroove({ bellOnBeat: false }) },
  { number: 77, chord: 'D', lyric: "I'll know,", steps: chorusGroove({ bellOnBeat: true }) },
  { number: 78, chord: 'Bm', lyric: "I'll know", steps: chorusGroove({ fillType: 'chorus-mid' }) },
  { number: 79, chord: 'D', lyric: "I'll know,", steps: chorusGroove({ crash: 'CR2', bellOnBeat: true }) },
  { number: 80, chord: 'Bm', lyric: "I'll know", steps: chorusGroove({ fillType: 'outro-turn' }) },
  { number: 81, chord: 'D', lyric: "I'll know,", steps: chorusGroove({ crash: 'CR', fillType: 'chorus-end' }) },
  { number: 82, chord: 'D', lyric: "I'll know.", dynamic: 'ffz', steps: outroFinaleBar() }
];

export const MEASURES = RAW_MEASURES.map((m) => ({
  ...m,
  lyric: m.lyric || '',
  dynamic: m.dynamic || '',
  section: m.section || null
}));

// Keep unused export check satisfied cleanly without clutter
export { hit };

// One entry per scale degree. Pitches are MIDI numbers (middle C = 60).
// Guitar strings run from low E to high e. A fret of -1 is muted, 0 is open.
function shape(name, frets, fingers) {
  return { name, frets, fingers };
}

const familiarShapes = [
  { symbol: "C", name: "C major", degree: "I", pitches: [60, 64, 67], shapes: [
    shape("Open position", [-1, 3, 2, 0, 1, 0], [0, 3, 2, 0, 1, 0]),
    shape("Eighth position", [8, 10, 10, 9, 8, 8], [1, 3, 4, 2, 1, 1])
  ] },
  { symbol: "Dm", name: "D minor", degree: "ii", pitches: [62, 65, 69], shapes: [
    shape("Open position", [-1, -1, 0, 2, 3, 1], [0, 0, 0, 2, 3, 1]),
    shape("Fifth position", [-1, 5, 7, 7, 6, 5], [0, 1, 3, 4, 2, 1])
  ] },
  { symbol: "Em", name: "E minor", degree: "iii", pitches: [64, 67, 71], shapes: [
    shape("Open position", [0, 2, 2, 0, 0, 0], [0, 2, 3, 0, 0, 0]),
    shape("Seventh position", [-1, 7, 9, 9, 8, 7], [0, 1, 3, 4, 2, 1])
  ] },
  { symbol: "F", name: "F major", degree: "IV", pitches: [65, 69, 72], shapes: [
    shape("First position", [1, 3, 3, 2, 1, 1], [1, 3, 4, 2, 1, 1]),
    shape("Fifth position", [-1, -1, 7, 5, 6, 5], [0, 0, 3, 1, 2, 1])
  ] },
  { symbol: "G", name: "G major", degree: "V", pitches: [67, 71, 74], shapes: [
    shape("Open position", [3, 2, 0, 0, 0, 3], [2, 1, 0, 0, 0, 3]),
    shape("Third position", [3, 5, 5, 4, 3, 3], [1, 3, 4, 2, 1, 1])
  ] },
  { symbol: "Am", name: "A minor", degree: "vi", pitches: [69, 72, 76], shapes: [
    shape("Open position", [-1, 0, 2, 2, 1, 0], [0, 0, 2, 3, 1, 0]),
    shape("Fifth position", [5, 7, 7, 5, 5, 5], [1, 3, 4, 1, 1, 1])
  ] },
  { symbol: "Bdim", name: "B diminished", degree: "vii°", pitches: [71, 74, 77], shapes: [
    shape("Second position", [-1, 2, 3, 4, 3, -1], [0, 1, 2, 4, 3, 0]),
    shape("Upper-string triad", [-1, -1, -1, 7, 6, 7], [0, 0, 0, 2, 1, 3])
  ] }
];

const cMajorSeventh = {
  symbol: "Cmaj7", name: "C major seventh", pitches: [60, 64, 67, 71],
  shapes: [
    shape("Open position", [-1, 3, 2, 0, 0, 0], [0, 3, 2, 0, 0, 0]),
    shape("Third position", [-1, 3, 5, 4, 5, 3], [0, 1, 3, 2, 4, 1]),
    shape("Seventh position", [-1, -1, 10, 9, 8, 7], [0, 0, 4, 3, 2, 1]),
    shape("Eighth position", [8, -1, 9, 9, 8, -1], [1, 0, 3, 4, 2, 0]),
    shape("Twelfth position", [-1, 15, 14, 12, 12, 12], [0, 4, 3, 1, 1, 1])
  ]
};

// Each scale uses its diatonic spelling, including E♯, B♯ or C♭ where needed.
const scales = {
  major: [
    "C D E F G A B", "D♭ E♭ F G♭ A♭ B♭ C", "D E F♯ G A B C♯",
    "E♭ F G A♭ B♭ C D", "E F♯ G♯ A B C♯ D♯", "F G A B♭ C D E",
    "F♯ G♯ A♯ B C♯ D♯ E♯", "G A B C D E F♯", "A♭ B♭ C D♭ E♭ F G",
    "A B C♯ D E F♯ G♯", "B♭ C D E♭ F G A", "B C♯ D♯ E F♯ G♯ A♯"
  ],
  minor: [
    "C D E♭ F G A♭ B♭", "C♯ D♯ E F♯ G♯ A B", "D E F G A B♭ C",
    "E♭ F G♭ A♭ B♭ C♭ D♭", "E F♯ G A B C D", "F G A♭ B♭ C D♭ E♭",
    "F♯ G♯ A B C♯ D E", "G A B♭ C D E♭ F", "G♯ A♯ B C♯ D♯ E F♯",
    "A B C D E F G", "B♭ C D♭ E♭ F G♭ A♭", "B C♯ D E F♯ G A"
  ]
};
const degrees = {
  major: ["I", "ii", "iii", "IV", "V", "vi", "vii°"],
  minor: ["i", "ii°", "III", "iv", "v", "VI", "VII"]
};
const natural = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function accidental(note) {
  return ({ "♯": 1, "♯♯": 2, "♭": -1, "♭♭": -2 })[note.slice(1)] || 0;
}
function pitchClass(note) {
  return (natural[note[0]] + accidental(note) + 12) % 12;
}

function moveShape(template, baseRoot, root) {
  const minimum = Math.min(...template.frets.filter(fret => fret >= 0));
  const newMinimum = 1 + (minimum - 1 + root - baseRoot + 12) % 12;
  const frets = template.frets.map(fret => fret < 0 ? fret : fret - minimum + newMinimum);
  return shape("Position " + newMinimum, frets, template.fingers);
}

// Reuse familiar fingerings first. Transpose closed shapes for the other triads.
const patterns = {
  major: [
    [5, familiarShapes[3].shapes[0]],
    [2, shape("", [-1, 5, 7, 7, 7, 5], [0, 1, 2, 3, 4, 1])]
  ],
  minor: [[9, familiarShapes[5].shapes[1]], [2, familiarShapes[1].shapes[1]]],
  diminished: familiarShapes[6].shapes.map(template => [11, template])
};
// Chord roots are numbered from C = 0. Open strings can also supply the bass
// of an inversion, for example the open A in F/A.
const openPositions = {
  major: {
    0: familiarShapes[0].shapes[0],
    2: shape("Open position", [-1,-1,0,2,3,2], [0,0,0,1,3,2]),
    3: shape("Open position", [-1,1,1,0,-1,-1], [0,1,1,0,0,0]),
    4: shape("Open position", [0,2,2,1,0,0], [0,2,3,1,0,0]),
    5: shape("Open position", [-1,0,3,2,1,1], [0,0,3,2,1,1]),
    7: familiarShapes[4].shapes[0],
    9: shape("Open position", [-1,0,2,2,2,0], [0,0,1,2,3,0]),
    10: shape("Open position", [-1,-1,0,3,3,1], [0,0,0,2,3,1]),
    11: shape("Open position", [-1,2,1,-1,0,2], [0,2,1,0,0,3])
  },
  minor: {
    0: shape("Open position", [-1,3,1,0,1,-1], [0,3,1,0,2,0]),
    1: shape("Open position", [-1,4,2,1,2,0], [0,4,2,1,3,0]),
    2: familiarShapes[1].shapes[0],
    4: familiarShapes[2].shapes[0],
    6: shape("Open position", [-1,0,4,2,2,2], [0,0,3,1,1,1]),
    7: shape("Open position", [-1,-1,0,3,3,3], [0,0,0,1,1,1]),
    8: shape("Open position", [-1,2,1,1,0,-1], [0,2,1,1,0,0]),
    9: familiarShapes[5].shapes[0],
    11: shape("Open position", [-1,2,0,4,3,2], [0,1,0,4,3,2])
  },
  diminished: {
    1: shape("Open position", [-1,4,2,0,2,0], [0,4,1,0,2,0]),
    2: shape("Open position", [-1,-1,0,1,3,1], [0,0,0,1,3,1]),
    3: shape("Open position", [-1,0,4,2,4,-1], [0,0,3,1,4,0]),
    4: shape("Open position", [0,1,2,0,-1,-1], [0,1,2,0,0,0]),
    5: shape("Open position", [-1,-1,3,1,0,1], [0,0,3,1,0,2]),
    6: shape("Open position", [-1,0,4,2,1,-1], [0,0,4,2,1,0]),
    7: shape("Open position", [-1,1,-1,0,2,-1], [0,1,0,0,2,0]),
    8: shape("Open position", [-1,2,0,1,0,-1], [0,2,0,1,0,0]),
    9: shape("Open position", [-1,0,1,2,1,-1], [0,0,1,3,2,0]),
    10: shape("Open position", [-1,-1,-1,3,2,0], [0,0,0,2,1,0]),
    11: shape("Open position", [-1,2,0,-1,0,1], [0,2,0,0,0,1])
  }
};

// Compact movable triads complement the existing full and barre shapes.
const compactTriads = {
  major: [
    shape("", [-1,-1,-1,5,5,3], [0,0,0,2,3,1]),
    shape("", [-1,-1,-1,9,8,8], [0,0,0,2,1,1]),
    shape("", [-1,-1,-1,12,13,12], [0,0,0,1,2,1]),
    shape("", [-1,-1,10,9,8,-1], [0,0,3,2,1,0])
  ],
  minor: [
    shape("", [-1,-1,-1,5,4,3], [0,0,0,3,2,1]),
    shape("", [-1,-1,-1,8,8,8], [0,0,0,1,1,1]),
    shape("", [-1,-1,-1,12,13,11], [0,0,0,2,3,1]),
    shape("", [-1,-1,10,8,8,-1], [0,0,3,1,1,0])
  ],
  diminished: [
    shape("", [-1,-1,-1,5,4,2], [0,0,0,4,3,1]),
    shape("", [-1,-1,-1,8,7,8], [0,0,0,2,1,3]),
    shape("", [-1,-1,-1,11,13,11], [0,0,0,1,3,1]),
    shape("", [-1,-1,10,8,7,-1], [0,0,4,2,1,0]),
    shape("", [-1,6,4,5,-1,-1], [0,3,1,2,0,0])
  ]
};

function guitarShapes(root, quality) {
  const familiar = familiarShapes.find(chord =>
    chord.pitches[0] % 12 === root && chord.name.endsWith(" " + quality));
  const candidates = [
    openPositions[quality][root],
    ...(familiar?.shapes || []),
    ...patterns[quality].map(([base, template]) => moveShape(template, base, root)),
    ...compactTriads[quality].map(template => moveShape(template, 0, root))
  ];
  const bySound = new Map();
  for (const candidate of candidates.filter(Boolean)) {
    const pitches = candidate.frets.flatMap((fret, i) => fret < 0 ? [] : [tuning[i] + fret]);
    const sound = pitches.sort((a, b) => a - b).join(",");
    if (!bySound.has(sound)) bySound.set(sound, candidate);
  }
  return [...bySound.values()].slice(0, 5);
}

// Intervals are semitones above the root. A ninth is written as 14 even
// when a particular instrument plays that note in a closer octave.
const catalog = [
  ["", "major", [0, 4, 7]], ["m", "minor", [0, 3, 7]],
  ["dim", "diminished", [0, 3, 6]], ["aug", "augmented", [0, 4, 8]],
  ["5", "power chord", [0, 7]], ["sus2", "suspended second", [0, 2, 7]],
  ["sus4", "suspended fourth", [0, 5, 7]], ["add9", "added ninth", [0, 4, 7, 14]],
  ["m(add9)", "minor added ninth", [0, 3, 7, 14]],
  ["6", "major sixth", [0, 4, 7, 9]], ["m6", "minor sixth", [0, 3, 7, 9]],
  ["maj7", "major seventh", [0, 4, 7, 11]], ["7", "dominant seventh", [0, 4, 7, 10]],
  ["m7", "minor seventh", [0, 3, 7, 10]], ["m7♭5", "half-diminished seventh", [0, 3, 6, 10]],
  ["dim7", "diminished seventh", [0, 3, 6, 9]], ["7sus4", "dominant seventh suspended fourth", [0, 5, 7, 10]]
];

// Search contiguous strings within a four-fret window. Assign one finger
// per fretted string so every suggested grip works without a barre.
const shapeCache = new Map();
function extendedShapes(root, suffix, tones) {
  if (root === 0 && suffix === "maj7") return cMajorSeventh.shapes;
  const key = root + suffix;
  if (shapeCache.has(key)) return shapeCache.get(key);
  const candidates = [];
  for (let position = 1; position <= 12; position++) {
    const low = position === 1 ? 0 : position;
    const high = position + 3;
    const choices = tuning.map(open => {
      const frets = [];
      for (let fret = low; fret <= high; fret++) {
        if (tones.includes((open + fret) % 12)) frets.push(fret);
      }
      return frets;
    });
    function extend(start, frets) {
      const played = frets.map((f, i) => tuning[start + i] + f);
      const stopped = frets.map((f, i) => ({ f, i })).filter(item => item.f > 0);
      if (stopped.length > 4) return;
      if (new Set(played.map(n => n % 12)).size === tones.length) {
        const first = Math.min(...stopped.map(item => item.f));
        const span = stopped.length ? Math.max(...frets) - first : 0;
        const open = frets.includes(0);
        const bass = Math.min(...played);
        const score = (open ? 25 : 0) + (bass % 12 === root ? 14 : 0)
          + 2 * frets.length - span * 2 - stopped.length;
        const full = Array(6).fill(-1);
        const fingers = Array(6).fill(0);
        frets.forEach((f, i) => { full[start + i] = f; });
        stopped.sort((a,b) => a.f - b.f || a.i - b.i)
          .forEach((item, i) => { fingers[start + item.i] = i + 1; });
        candidates.push({ score, position: open ? 0 : first,
          sound: played.sort((a,b) => a-b).join(","),
          grip: shape(open ? "Open position" : "Position " + first, full, fingers) });
      }
      const next = start + frets.length;
      if (next < 6) for (const fret of choices[next]) extend(start, [...frets, fret]);
    }
    for (let start = 0; start <= 6 - tones.length; start++) extend(start, []);
  }
  candidates.sort((a,b) => b.score - a.score || a.position - b.position);
  const sounds = new Set(), positions = new Set(), shapes = [];
  // Prefer different areas of the neck before filling any remaining slots.
  for (const distinctPosition of [true, false]) {
    for (const item of candidates) {
      if (sounds.has(item.sound) || (distinctPosition && positions.has(item.position))) continue;
      shapes.push(item.grip);
      positions.add(item.position);
      sounds.add(item.sound);
      if (shapes.length === 5) break;
    }
    if (shapes.length === 5) break;
  }
  shapeCache.set(key, shapes);
  return shapes;
}

function makeChords(root, mode) {
  const scale = scales[mode][root].split(" ");
  return scale.map((note, i) => {
    const notes = [note, scale[(i + 2) % 7], scale[(i + 4) % 7]];
    const pc = pitchClass(note);
    const pitches = notes.map(tone => 60 + pc + (pitchClass(tone) - pc + 12) % 12);
    const fifth = pitches[2] - pitches[0];
    const third = pitches[1] - pitches[0];
    const quality = fifth === 6 ? "diminished" : third === 3 ? "minor" : "major";
    const suffix = { diminished: "dim", minor: "m", major: "" }[quality];
    return { symbol: note + suffix, name: note + " " + quality, degree: degrees[mode][i],
      notes, pitches, shapes: guitarShapes(pc, quality) };
  });
}
cMajorSeventh.notes = ["C", "E", "G", "B"];
const tuning = [40, 45, 50, 55, 59, 64];

// Pitches are sorted from the bass upwards. Each voicing stores the actual
// notes played by each hand so the diagram and its expanded card agree.
function pianoVoicings(chord) {
  const tones = chord.pitches;
  const root = tones[0];
  const names = ["Root position", "First inversion", "Second inversion", "Third inversion"];
  const voicings = tones.map((_, inversion) => {
    const right = [...tones.slice(inversion), ...tones.slice(0, inversion).map(n => n + 12)];
    return { name: names[inversion], left: [], right };
  });

  voicings.push({ name: "Doubled root", left: [root - 12], right: [...tones] });
  // Move an inner voice down an octave and keep the other tones above it.
  const dropIndex = tones.length - 2;
  voicings.push({
    name: tones.length === 2 ? "Wide fifth" : "Drop two",
    left: [tones[dropIndex] - 12],
    right: tones.filter((_, i) => i !== dropIndex)
  });
  if (tones.length === 2) {
    voicings.push({ name: "Octave power chord", left: [root - 12, tones[1] - 12], right: [root] });
  }
  return voicings;
}

function label(x, y, value, size = 12, color = "#eeeeee", className = "") {
  return `<text class="${className}" x="${x}" y="${y}" text-anchor="middle" fill="${color}" font-family="inherit" font-size="${size}">${value}</text>`;
}

function line(x1, y1, x2, y2, width = 1, color = "#797580") {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}"/>`;
}

const neckX = fret => 67 + fret * 42;
const neckY = row => 55 + row * 37;

function guitarNeck(description, drawString = () => "", lastFret = 24, openLabel = "Open", fretWidth = 42) {
  const rows = [...tuning].reverse();
  const x = fret => neckX(0) + fret * fretWidth;
  const y = neckY;
  const nut = x(0) + fretWidth / 2;
  const parts = ['<rect x="' + nut + '" y="36" width="' + (fretWidth * lastFret) + '" height="223" rx="4" fill="#2b2b2b"/>'];
  for (let fret = 0; fret <= lastFret; fret++) {
    parts.push(label(x(fret), 20, fret || openLabel, 13));
    parts.push(line(x(fret) + fretWidth / 2, 37, x(fret) + fretWidth / 2, 258, fret ? 1 : 4));
  }
  const inlayY = (y(4) + y(5)) / 2;
  for (const fret of [1, 3, 5, 7, 9, 12, 15]) {
    if (fret > lastFret) break;
    parts.push(`<circle class="fret-inlay" cx="${x(fret)}" cy="${inlayY}" r="4" fill="#898989" aria-hidden="true" pointer-events="none"/>`);
  }
  rows.forEach((open, string) => {
    parts.push(label(18, y(string) + 4, ["e","B","G","D","A","E"][string], 14));
    parts.push(line(nut, y(string), x(lastFret) + fretWidth / 2, y(string), 1 + string * 0.3));
    parts.push(drawString(open, string));
  });
  return `<svg class="scale-neck" viewBox="0 0 ${104 + lastFret * fretWidth} 270" role="img" aria-label="${description}">${parts.join("")}</svg>`;
}

const flatNames = ["C","D♭","D","E♭","E","F","G♭","G","A♭","A","B♭","B"];
const sharpNames = ["C","C♯","D","D♯","E","F","F♯","G","G♯","A","A♯","B"];
let pitchNames = flatNames;
const frets = tuning.map(() => -1);

// Optional tones accommodate compact guitar voicings. The root and the
// intervals defining the quality and highest extension are always required.
const finderTypes = [
  ...catalog.map(([suffix, , steps]) => [suffix, steps.map(step => step % 12)]),
  ["m(maj7)", [0,3,7,11]], ["maj7♯5", [0,4,8,11]],
  ["7♭5", [0,4,6,10]], ["7♯5", [0,4,8,10]],
  ["6/9", [0,2,4,7,9], [7]], ["m6/9", [0,2,3,7,9], [7]],
  ["9", [0,2,4,7,10], [7]], ["maj9", [0,2,4,7,11], [7]],
  ["m9", [0,2,3,7,10], [7]], ["9sus4", [0,2,5,7,10], [7]],
  ["7♭9", [0,1,4,7,10], [7]], ["7♯9", [0,3,4,7,10], [7]],
  ["add11", [0,4,5,7]], ["m(add11)", [0,3,5,7]],
  ["11", [0,2,4,5,7,10], [2,7]], ["m11", [0,2,3,5,7,10], [2,7]],
  ["maj7♯11", [0,4,6,7,11], [7]], ["9♯11", [0,2,4,6,7,10], [7]],
  ["7sus2", [0,2,7,10]], ["maj7sus2", [0,2,7,11]], ["maj7sus4", [0,5,7,11]],
  ["sus4(add9)", [0,2,5,7]], ["6sus4", [0,5,7,9]],
  ["13sus4", [0,2,5,7,9,10], [2,7]], ["7sus4♭9", [0,1,5,7,10], [7]],
  ["(add♭9)", [0,1,4,7]], ["m(add♭9)", [0,1,3,7]],
  ["(add♯11)", [0,4,6,7]], ["(add♭13)", [0,4,7,8]],
  ["13", [0,2,4,7,9,10], [2,7]], ["maj13", [0,2,4,7,9,11], [2,7]],
  ["m13", [0,2,3,7,9,10], [2,7]], ["7♭13", [0,4,7,8,10], [7]]
];

function identifyChord(pitches) {
  if (!pitches.length) return [];
  const bass = Math.min(...pitches) % 12;
  const roots = [...new Set(pitches.map(pitch => pitch % 12))];
  const matches = [];
  for (const root of roots) {
    const played = roots.map(note => (note - root + 12) % 12);
    for (const [suffix, tones, optional = []] of finderTypes) {
      if (!played.every(tone => tones.includes(tone))) continue;
      const missing = tones.filter(tone => !played.includes(tone));
      if (!missing.every(tone => optional.includes(tone))) continue;
      const inversion = root === bass ? "" : "/" + pitchNames[bass];
      const warnings = missing.map(tone => {
        const degree = tone === 7 ? "5th" : "9th";
        return `Omitted ${degree} (${pitchNames[(root + tone) % 12]}).`;
      });
      if (suffix.includes("add♭9") || suffix.includes("add♯11") || suffix.includes("add♭13"))
        warnings.push("No 7th is played. The add symbol names the altered note over the triad.");
      matches.push({ root, warnings, name: pitchNames[root] + suffix + inversion, omitted: missing.length });
    }
  }
  matches.sort((a,b) => a.omitted - b.omitted || Number(b.root === bass) - Number(a.root === bass));
  return matches.slice(0, 3);
}

const board = document.getElementById("finder-board");
const clearButton = document.getElementById("finder-clear");
const lastFret = 15;
const shiftLeft = document.getElementById("shift-left");
const shiftRight = document.getElementById("shift-right");
function drawFinderNeck() {
  const markup = guitarNeck(tuningName() + " tuning, open strings through fret 15", undefined, lastFret, "0", 50);
  if (board.firstElementChild) board.firstElementChild.outerHTML = markup;
  else board.innerHTML = markup;
}
drawFinderNeck();
const controls = document.createElement("div");
controls.className = "finder-targets";
board.append(controls);

const matchCards = document.getElementById("match-cards");
let selectedMatch = 0;
let pianoMode = false;
const pianoPitches = new Set();
let scaleMode = false;
const scaleKeys = new Set();
const scaleFrets = tuning.map(() => new Set());

function toggleNote(notes, note) {
  if (notes.has(note)) notes.delete(note);
  else notes.add(note);
}

// Relative keys share one result only when their complete pitch sets match.
const scaleGroups = new Map();
for (const [family, definition] of Object.entries(scaleFamilies)) {
  for (const mode of ["major", "minor"]) {
    if (!supportsScaleMode(family, mode)) continue;
    for (let root = 0; root < 12; root++) {
      const tones = scaleNotesFor(root, mode, family).map(pitchClass);
      const signature = definition.section + ":" + [...tones].sort((a,b) => a-b).join(",");
      if (!scaleGroups.has(signature)) scaleGroups.set(signature, { tones, section: definition.section, scales: [] });
      scaleGroups.get(signature).scales.push({ root, mode, family });
    }
  }
}

function scaleResultName({root, mode, family}) {
  const definition = scaleFamilies[family];
  const name = definition.section === "Modes" ? definition.label :
    definition.baseMode ? definition.label.toLowerCase() : mode;
  return pitchNames[root] + " " + name;
}

function showMatchingScales(pitches) {
  if (!pitches.length) return 0;
  const notes = [...new Set(pitches.map(pitch => pitch % 12))];
  const matches = [...scaleGroups.values()].filter(group => notes.every(n => group.tones.includes(n)));
  const sections = new Map();
  for (const group of matches) {
    if (!sections.has(group.section)) {
      const section = document.createElement("section");
      section.className = "scale-result-section";
      const heading = document.createElement("h3");
      heading.textContent = group.section;
      const grid = document.createElement("div");
      grid.className = "scale-result-grid";
      section.append(heading);
      section.append(grid);
      matchCards.append(section);
      sections.set(group.section, grid);
    }
    const card = document.createElement("article");
    card.className = "tile scale-match";
    const title = document.createElement("h4");
    if (group.section === "Modes") title.className = "mode-note-row";
    title.textContent = group.section === "Modes" ? group.tones.map(pc => pitchNames[pc]).join(" · ") :
      group.scales.map(s => scaleResultName(s)).join(" / ") +
      (group.scales[0].family === "pentatonic" ? " · Pentatonic" : "");
    card.append(title);
    for (const {root, mode, family} of group.scales) {
      const link = document.createElement("a");
      link.className = "finder-link";
      link.textContent = "Explore " + scaleResultName({root, mode, family});
      link.setAttribute("aria-label", link.textContent + (family === "pentatonic" ? " pentatonic" : ""));
      link.href = `index.html?scale=${family}&root=${root}&mode=${mode}&instrument=${pianoMode ? "piano" : "guitar"}`;
      card.append(link);
    }
    sections.get(group.section).append(card);
  }
  return matches.length;
}
const pianoBoard = document.getElementById("finder-keys");
let whiteCount = 0;
for (let midi = 48; midi <= 84; midi++) {
  const black = [1,3,6,8,10].includes(midi % 12);
  const key = document.createElement("button");
  key.type = "button";
  key.className = black ? "black-key" : "white-key";
  key.dataset.midi = midi;
  key.style.left = (whiteCount - (black ? 0.32 : 0)) * 100 / 22 + "%";
  if (!black) whiteCount++;
  key.append(document.createElement("span"));
  key.onclick = () => {
    toggleNote(scaleMode ? scaleKeys : pianoPitches, midi);
    refreshFinder();
  };
  pianoBoard.append(key);
}


function selectMatch(matches, index) {
  selectedMatch = index;
  if (!scaleMode) Array.from(matchCards.children).forEach((card, i) => card.setAttribute("aria-pressed", String(i === index)));
  const root = matches[index]?.root;
  if (pianoMode) {
    for (const key of pianoBoard.children) {
      const midi = Number(key.dataset.midi);
      const active = (scaleMode ? scaleKeys : pianoPitches).has(midi);
      const name = pitchNames[midi % 12];
      const label = name + (Math.floor(midi / 12) - 1);
      key.setAttribute("aria-label", label);
      key.setAttribute("aria-pressed", String(active));
      key.dataset.root = String(active && midi % 12 === root);
      key.firstChild.textContent = midi % 12 === 0 ? label : active ? name : "";
    }
    return;
  }
  for (const button of controls.children) {
    const string = Number(button.dataset.string);
    const fret = Number(button.dataset.fret);
    button.dataset.root = String(frets[string] === fret && (tuning[string] + fret) % 12 === root);
  }
}

function refreshFinder(keepSelection = false) {
  const pitches = pianoMode ? [...(scaleMode ? scaleKeys : pianoPitches)] :
    scaleMode ? scaleFrets.flatMap((row, i) => [...row].map(fret => tuning[i] + fret)) :
    frets.flatMap((fret, i) => fret < 0 ? [] : [tuning[i] + fret]);
  const matches = scaleMode ? [] : identifyChord(pitches);
  matchCards.replaceChildren();
  matches.forEach((match, index) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "tile finder-match";
    const warning = match.warnings.length ? `<span class="chord-warning">${match.warnings.join(" ")}</span>` : "";
    card.innerHTML = `<strong>${match.name}</strong>${warning}`;
    card.onclick = () => selectMatch(matches, index);
    matchCards.append(card);
  });
  selectMatch(matches, keepSelection && matches[selectedMatch] ? selectedMatch : 0);
  const count = scaleMode ? showMatchingScales(pitches) : matches.length;
  document.getElementById("finder-empty").textContent = count ? "" :
    scaleMode && pitches.length ? "No supported scale contains all these notes." :
    pitches.length ? "No chord match for these notes" : (pianoMode ? "Choose notes on the keyboard" : "Choose notes on the fretboard");
  document.getElementById("played").textContent = pitches.length ?
    "Notes · " + [...new Set(pitches.sort((a,b) => a-b).map(pitch => pitchNames[pitch % 12]))].join(" · ") : "";
  clearButton.disabled = pitches.length === 0;
  shiftLeft.disabled = clearButton.disabled || frets.includes(0);
  shiftRight.disabled = clearButton.disabled || frets.includes(lastFret);
  for (const button of controls.children) {
    const index = Number(button.dataset.string);
    const fret = Number(button.dataset.fret);
    const active = scaleMode ? scaleFrets[index].has(fret) : frets[index] === fret;
    button.setAttribute("aria-pressed", String(active));
    const pitch = (tuning[index] + fret) % 12;
    const open = tuning[index];
    const stringName = pitchNames[open % 12] + (Math.floor(open / 12) - 1);
    const action = fret === 0 ? (scaleMode ? "open string" : "open or mute") : "fret " + fret + ", " + pitchNames[pitch];
    button.setAttribute("aria-label", stringName + " string, " + action);
    button.firstChild.textContent = active ? pitchNames[(tuning[index] + fret) % 12] :
      !scaleMode && fret === 0 && frets[index] < 0 ? "×" : "";
  }
}

function addRow(index) {
  for (let fret = 0; fret <= lastFret; fret++) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.string = index;
    button.dataset.fret = fret;
    button.append(document.createElement("span"));
    button.onclick = () => {
      if (scaleMode) toggleNote(scaleFrets[index], fret);
      else frets[index] = frets[index] === fret ? -1 : fret;
      refreshFinder();
    };
    button.tabIndex = fret === 0 ? 0 : -1;
    button.onkeydown = event => {
      const shifts = { ArrowRight: [0,1], ArrowLeft: [0,-1], ArrowUp: [1,0], ArrowDown: [-1,0] };
      const shift = shifts[event.key];
      if (!shift) return;
      if (!scaleMode && shift[1] && !event.shiftKey && !clearButton.disabled) return;
      event.stopPropagation();
      event.preventDefault();
      const next = controls.querySelector(`[data-string="${index + shift[0]}"][data-fret="${fret + shift[1]}"]`);
      if (next) next.focus();
    };
    controls.append(button);
  }
}

for (let index = tuning.length - 1; index >= 0; index--) addRow(index);
const barreControls = document.createElement("div");
barreControls.className = "finder-barres";
barreControls.setAttribute("role", "group");
barreControls.setAttribute("aria-label", "Barre all strings");
for (let fret = 0; fret <= lastFret; fret++) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = fret;
  button.setAttribute("aria-label", fret === 0 ? "Set all strings open" : "Barre all strings at fret " + fret);
  button.onpointerenter = event => {
    if (event.pointerType === "mouse") button.dataset.preview = "true";
  };
  button.onpointerleave = button.onpointercancel = () => { delete button.dataset.preview; };
  button.onclick = () => {
    frets.fill(fret);
    refreshFinder();
  };
  barreControls.append(button);
}
board.append(barreControls);

function shiftShape(direction) {
  if ((direction < 0 ? shiftLeft : shiftRight).disabled) return;
  frets.forEach((fret, index) => {
    if (fret >= 0) frets[index] += direction;
  });
  refreshFinder(true);
}
shiftLeft.onclick = () => shiftShape(-1);
shiftRight.onclick = () => shiftShape(1);
document.addEventListener("keydown", event => {
  if (scaleMode || pianoMode || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || clearButton.disabled) return;
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  event.preventDefault();
  shiftShape(event.key === "ArrowLeft" ? -1 : 1);
});
const spelling = document.getElementById("finder-spelling");
spelling.onclick = () => {
  pitchNames = pitchNames === flatNames ? sharpNames : flatNames;
  spelling.textContent = pitchNames === flatNames ? "Note names: Flats ♭" : "Note names: Sharps ♯";
  refreshFinder(true);
};
function showFinderInstrument(name) {
  pianoMode = name === "piano";
  document.getElementById("guitar-settings").hidden = pianoMode;
  document.getElementById("guitar-input").hidden = pianoMode;
  document.getElementById("piano-input").hidden = !pianoMode;
  document.getElementById("finder-guitar").setAttribute("aria-pressed", String(!pianoMode));
  document.getElementById("finder-piano").setAttribute("aria-pressed", String(pianoMode));
  clearButton.textContent = scaleMode ? "Clear notes" : pianoMode ? "Clear keys" : "Clear fingering";
  refreshFinder();
}
for (const name of ["guitar", "piano"]) {
  document.getElementById("finder-" + name).onclick = () => {
    rememberInstrument(name);
    showFinderInstrument(name);
  };
}
for (const kind of ["chord", "scale"]) {
  document.getElementById("find-" + kind).onclick = () => {
    scaleMode = kind === "scale";
    document.getElementById("finder-title").textContent = scaleMode ? "Scale finder" : "Chord finder";
    document.getElementById("finder-results-title").textContent = scaleMode ? "Possible scales" : "Possible chord names";
    document.getElementById("find-chord").setAttribute("aria-pressed", String(!scaleMode));
    document.getElementById("find-scale").setAttribute("aria-pressed", String(scaleMode));
    for (const id of ["shift-controls","chord-fret-help","chord-key-help"])
      document.getElementById(id).hidden = scaleMode;
    for (const id of ["scale-fret-help","scale-key-help"]) document.getElementById(id).hidden = !scaleMode;
    barreControls.hidden = scaleMode;
    clearButton.textContent = scaleMode ? "Clear notes" : pianoMode ? "Clear keys" : "Clear fingering";
    refreshFinder();
  };
}
clearButton.onclick = () => {
  if (pianoMode) (scaleMode ? scaleKeys : pianoPitches).clear();
  else if (scaleMode) scaleFrets.forEach(row => row.clear());
  else frets.fill(-1);
  refreshFinder();
};
showFinderInstrument(storedInstrument());
syncInstrumentOnReturn(showFinderInstrument);

setupTuningEditor(() => { drawFinderNeck(); refreshFinder(); });

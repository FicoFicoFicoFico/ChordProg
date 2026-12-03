function chordTypeInKey(base, definition) {
  const [suffix, name, intervals] = definition;
  const root = pitchClass(base.notes[0]);
  const tones = intervals.map(n => (root + n) % 12);
  const scaleNotes = chords.map(chord => chord.notes[0]);
  const notes = tones.map(pc => scaleNotes.find(note => pitchClass(note) === pc));
  if (notes.includes(undefined)) return null;
  const pitches = intervals.map(n => 60 + root + n % 12).sort((a,b) => a-b);
  return { symbol: base.notes[0] + suffix, name: base.notes[0] + " " + name,
    degree: base.degree + suffix.replace(/^m(?!aj)/, ""), notes, pitches, suffix, tones };
}

function prepareVoicings(chord) {
  chord.shapes ??= extendedShapes(pitchClass(chord.notes[0]), chord.suffix, chord.tones);
  return chord;
}

// Keep edits scoped to the current page and key. The diatonic triads also
// drive Scales and Progressions, so always leave those source objects intact.
const chordChoices = new Map();

function displayTypes(base) {
  const options = [base];
  for (const definition of catalog) {
    if (base.notes[0] + definition[0] === base.symbol) continue;
    const option = chordTypeInKey(base, definition);
    if (option) options.push(option);
  }
  byId("types").replaceChildren();
  const choices = chordChoices.get(currentKey) ?? new Map();
  for (const option of options) {
    const button = document.createElement("button");
    button.textContent = option.symbol;
    button.title = option.name;
    button.onclick = () => {
      if (option === base) choices.delete(base.symbol);
      else choices.set(base.symbol, option);
      if (choices.size) chordChoices.set(currentKey, choices);
      else chordChoices.delete(currentKey);
      selected = prepareVoicings(option);
      render();
    };
    byId("types").append(button);
  }
  selected = prepareVoicings(choices.get(base.symbol) ?? base);
  render();
}

let chords = makeChords(0, "major");
let currentKey = "C major";
const byId = id => document.getElementById(id);
let selected = chords[0];
let instrument = "guitar";

function toneName(midi) {
  return selected.notes.find(note => pitchClass(note) === midi % 12);
}
function pitchName(midi) {
  const note = toneName(midi);
  const octave = (midi - natural[note[0]] - accidental(note)) / 12 - 1;
  return note + octave;
}

function guitarDiagram({frets, fingers}) {
  const firstFret = frets.includes(0) ? 1 : Math.min(...frets.filter(fret => fret > 0));
  let diagram = "";
  for (let i = 0; i <= 4; i++) {
    diagram += line(66, 30 + i * 24, 206, 30 + i * 24, i === 0 && firstFret === 1 ? 4 : 1);
  }
  if (firstFret > 1) diagram += label(34, 47, firstFret + " fr");
  frets.forEach((fret, index) => {
    const x = 66 + index * 28;
    diagram += line(x, 30, x, 126);
    if (fret <= 0) {
      diagram += label(x, 19, fret < 0 ? "×" : "○", 17);
    } else {
      const y = 42 + (fret - firstFret) * 24;
      diagram += `<circle cx="${x}" cy="${y}" r="9" fill="var(--accent)"/>`;
      diagram += label(x, y + 4, fingers[index], 12, "#222222", "finger");
    }
    diagram += label(x, 148, stringLabel(index));
  });
  return diagram;
}

function pianoDiagram(pitches) {
  const whiteKeys = [0, 2, 4, 5, 7, 9, 11];
  const start = pitches[0] - pitches[0] % 12;
  const last = pitches[pitches.length - 1];
  const octaves = Math.max(2, Math.floor((last - start) / 12) + 1);
  const width = 266 / (7 * octaves);
  let whites = "", blacks = "", count = 0;
  for (let midi = start; midi < start + octaves * 12; midi++) {
    const x = 2 + count * width;
    if (whiteKeys.includes(midi % 12)) {
      const active = pitches.includes(midi);
      whites += `<rect x="${x}" y="29" width="${width}" height="96" rx="2" fill="${active ? "var(--accent)" : "#ffffff"}" stroke="#333333"/>`;
      if (active) whites += label(x + width / 2, 114, toneName(midi), 12, "#24202a");
      count++;
    } else {
      blacks += `<rect x="${x - width * 0.32}" y="29" width="${width * 0.64}" height="58" rx="2" fill="${pitches.includes(midi) ? "var(--accent)" : "#252525"}" stroke="#333333"/>`;
    }
  }
  return whites + blacks;
}

function voicingCard(title, diagram, caption, hint, open) {
  return `<details ${open ? "open" : ""}><summary>
    <div class="card-head"><h3>${title}</h3><span class="plus" aria-hidden="true">+</span></div>
    <svg class="diagram" viewBox="0 0 270 155" role="img" aria-label="${title}, ${caption}">${diagram}</svg>
    <div class="caption">${caption}</div>
    </summary><p class="hint">${hint}</p></details>`;
}

function renderVoicings(openCards) {
  const guitar = instrument === "guitar";
  const piano = guitar ? [] : pianoVoicings(selected);
  const shapes = guitar && !tuning.every((pitch,i) => pitch === standardTuning[i])
    ? searchShapes(pitchClass(selected.notes[0]), selected.notes.map(pitchClass), tuning)
    : selected.shapes;
  byId("voicing-count").textContent = guitar ? shapes.length : piano.length;
  byId("tuning").textContent = guitar ? tuningName() + " · " + tuning.map(stringPitchName).join(" ") : "Piano · Keyboard";
  byId("legend").textContent = guitar
    ? "× Muted string   ·   ○ Open string   ·   Expand a card for fingering"
    : "Expand a card for hand placement and note names.";
  if (guitar) {
    if (!shapes.length) return "<p>No complete compact fingering found in this tuning.</p>";
    return shapes.map((voicing, i) => {
      const caption = voicing.frets.map(fret => fret < 0 ? "×" : fret).join(" · ");
      const sounding = voicing.frets.flatMap((fret, s) => fret < 0 ? [] : [pitchName(tuning[s] + fret)]);
      const bass = Math.min(...voicing.frets.flatMap((fret, s) => fret < 0 ? [] : [tuning[s] + fret]));
      const bassName = toneName(bass);
      const title = bassName === selected.notes[0] ? voicing.name : voicing.name + " · " + selected.symbol + "/" + bassName;
      return voicingCard(title, guitarDiagram(voicing), caption,
        "Sounding notes: " + sounding.join(" · ") + ". Fingers: 1 index to 4 little.", openCards[i]);
    }).join("");
  }
  return piano.map(({ name, left, right }, i) => {
    const pitches = [...left, ...right];
    const noteList = notes => notes.map(pitchName).join(" · ");
    let hint = "Right hand: " + noteList(right);
    if (left.length) {
      hint = "Left hand: " + noteList(left) + ". " + hint;
    } else {
      const fingering = {
        2: ["1 · 5", "1 · 5"],
        3: ["1 · 3 · 5", "1 · 2 · 5", "1 · 3 · 5"],
        4: ["1 · 2 · 3 · 5", "1 · 2 · 4 · 5", "1 · 2 · 3 · 5", "1 · 2 · 3 · 5"]
      };
      hint += ". Suggested fingering: " + fingering[right.length][i];
    }
    return voicingCard(name, pianoDiagram(pitches), noteList(pitches), hint, openCards[i]);
  }).join("");
}

function render(openCards = []) {
  const choices = chordChoices.get(currentKey);
  byId("reset-chords").disabled = !choices?.size;
  for (const [index, button] of Array.from(byId("tiles").children).entries()) {
    const base = chords[index];
    const choice = choices?.get(base.symbol) ?? base;
    setTileLabel(button, choice, base.degree);
    button.setAttribute("aria-pressed", String(chords[index].notes[0] === selected.notes[0]));
  }
  for (const id of ["guitar", "piano"]) byId(id).setAttribute("aria-pressed", String(id === instrument));
  byId("symbol").textContent = selected.symbol;
  byId("name").textContent = selected.name;
  byId("notes").innerHTML = selected.pitches.map(midi => `<span>${toneName(midi)}</span>`).join("");
  for (const button of byId("types").children) {
    button.setAttribute("aria-pressed", String(button.textContent === selected.symbol));
  }
  byId("cards").innerHTML = renderVoicings(openCards);
}

function setTileLabel(tile, chord, degree, position = "") {
  tile.setAttribute("aria-label", position + chord.name + ", degree " + degree);
  tile.innerHTML = `<span>${degree}</span><strong>${chord.symbol}</strong>`;
}

function chordTile(chord, onSelect, position = "") {
  const tile = document.createElement("button");
  tile.className = "tile";
  setTileLabel(tile, chord, chord.degree, position);
  tile.onclick = onSelect;
  return tile;
}

function displayKey() {
  byId("key").textContent = currentKey;
  byId("scale-notes").textContent = chords.map(chord => chord.notes[0]).join(" · ");
  byId("tiles").setAttribute("aria-label", "Chords in " + currentKey);
  byId("tiles").replaceChildren();
  byId("types").replaceChildren();
  for (const chord of chords) {
    const tile = chordTile(chord, () => displayTypes(chord));
    byId("tiles").append(tile);
  }
  displayTypes(chords[0]);
}
for (const id of ["guitar", "piano"]) {
  byId(id).onclick = () => {
    const expanded = Array.from(byId("cards").children, card => card.open);
    instrument = id;
    byId("guitar-settings").hidden = id !== "guitar";
    render(expanded);
    if (browse === "scales" && !byId("library").hidden) displayScale();
  };
}
displayKey();

let browse = "chords";
let mode = "major";
let activePattern = null;
let stepIndex = 0;
let useVariation = false;

function alteredNote(note, change) {
  const signs = ["♭♭", "♭", "", "♯", "♯♯"];
  return note[0] + signs[2 + accidental(note) + change];
}

function variationChord(kind) {
  const dominant = kind === "dominant";
  const base = chords[dominant ? 4 : 3];
  const [name, third, fifth] = base.notes;
  const root = pitchClass(name);
  if (!dominant) {
    return { symbol: name + "m", degree: "iv", name: name + " minor",
      notes: [name, alteredNote(third, -1), fifth], pitches: [0,3,7].map(n => 60 + root + n),
      shapes: guitarShapes(root, "minor") };
  }
  const intervals = [0,4,7,10];
  return { symbol: name + "7", degree: "V7", name: name + " dominant seventh",
    notes: [name, alteredNote(third, 1), fifth, chords[3].notes[0]],
    pitches: intervals.map(n => 60 + root + n),
    shapes: extendedShapes(root, "7", intervals.map(n => (root + n) % 12)) };
}

function selectStep(sequence, index) {
  stepIndex = index;
  selected = prepareVoicings(sequence[index]);
  Array.from(byId("sequence").children).forEach((button, i) =>
    button.setAttribute("aria-pressed", String(i === index)));
  render();
}

// A plain degree uses its diatonic triad. A pair selects a specific chord type.
function patternSequence(pattern) {
  return pattern.steps.map(step => {
    if (typeof step === "number") return chords[step - 1];
    const [degree, suffix] = step;
    const definition = catalog.find(entry => entry[0] === suffix);
    return chordTypeInKey(chords[degree - 1], definition);
  });
}

function showPattern() {
  const sequence = patternSequence(activePattern);
  byId("variation-panel").hidden = !activePattern.variation;
  if (activePattern.variation) {
    const alternative = variationChord(activePattern.variation);
    const dominant = activePattern.variation === "dominant";
    if (useVariation) sequence.splice(2, dominant ? 1 : 0, alternative);
    byId("variation").textContent = "Variation · " + alternative.symbol;
    byId("variation").setAttribute("aria-pressed", String(useVariation));
    byId("variation-note").textContent = dominant
      ? alternative.symbol + " is the dominant seventh resolving to " + chords[0].symbol + "."
      : alternative.symbol + " is borrowed from the parallel minor.";
  }
  byId("filters").hidden = true;
  byId("matches").hidden = true;
  byId("progression-title").textContent = activePattern.name;
  byId("all-progressions").hidden = false;
  byId("progression-list").hidden = true;
  byId("workbench").hidden = false;
  byId("sequence").replaceChildren();
  sequence.forEach((chord, i) => {
    const button = chordTile(chord, () => selectStep(sequence, i), "Step " + (i + 1) + ", ");
    byId("sequence").append(button);
  });
  selectStep(sequence, stepIndex);
}

function showPatterns() {
  activePattern = null;
  byId("progression-title").textContent = "Progressions in " + currentKey;
  byId("progression-list").hidden = false;
  byId("all-progressions").hidden = true;
  byId("workbench").hidden = true;
  byId("variation-panel").hidden = true;
  byId("sequence").replaceChildren();
  byId("progression-list").replaceChildren();
  byId("filters").hidden = false;
  byId("matches").hidden = false;
  const matches = progressionBook[mode].filter(pattern =>
    (!byId("genre").value || pattern.genre === byId("genre").value) &&
    (!byId("mood").value || pattern.mood === byId("mood").value) &&
    (!byId("aesthetic").value || pattern.aesthetic === byId("aesthetic").value));
  byId("matches").textContent = matches.length
    ? matches.length + (matches.length === 1 ? " progression" : " progressions")
    : "No matches. Clear a filter to see more progressions.";
  for (const pattern of matches) {
    const sequence = patternSequence(pattern);
    const button = document.createElement("button");
    button.className = "progression-card";
    button.innerHTML = `<strong>${pattern.name}</strong><span class="symbols">${sequence.map(c => c.symbol).join(" → ")}</span>
      <span class="degrees">${sequence.map(c => c.degree).join(" · ")}</span>
      <span class="tags"><span>${pattern.genre}</span><span>${pattern.mood}</span>${pattern.aesthetic ? `<span>${pattern.aesthetic}</span>` : ""}</span>`;
    button.onclick = () => {
      saveScreen("replaceState", "library");
      activePattern = pattern;
      stepIndex = 0;
      useVariation = false;
      showPattern();
      saveScreen("pushState", "pattern");
      byId("progression-title").focus();
    };
    byId("progression-list").append(button);
  }
}
function setFilterChoices() {
  for (const id of ["genre", "mood", "aesthetic"]) {
    const select = byId(id);
    const previous = select.value;
    const values = [...new Set(progressionBook[mode].map(pattern => pattern[id]).filter(Boolean))].sort();
    select.replaceChildren();
    for (const value of ["", ...values]) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value || ({ genre: "All genres", mood: "All moods", aesthetic: "All aesthetics" })[id];
      select.append(option);
    }
    select.value = values.includes(previous) ? previous : "";
  }
}
byId("aesthetic").onchange = showPatterns;
byId("genre").onchange = showPatterns;
byId("mood").onchange = showPatterns;
byId("clear-filters").onclick = () => {
  byId("aesthetic").value = "";
  byId("genre").value = "";
  byId("mood").value = "";
  showPatterns();
};

byId("all-progressions").onclick = () => {
  if (globalThis.history?.state?.screen === "pattern") return history.back();
  showPatterns();
  byId("progression-title").focus();
};
byId("variation").onclick = () => {
  useVariation = !useVariation;
  stepIndex = 2;
  showPattern();
};

const selection = byId("selection");

function updatePicker() {
  const values = selection.elements;
  const view = values.browse.value;

  const keyName = scales[values.mode.value][values.root.value].split(" ")[0] + " " + values.mode.value;

  byId("preview-key").textContent = keyName;
  byId("preview-notes").textContent = scales[values.mode.value][values.root.value].split(" ").join(" · ");
  byId("enter").textContent = ({ chords: "Open chord library", progressions: "Open progressions", scales: "Open scale viewer" })[view];
  return true;
}

function showLibrary(open) {
  byId("key-label").textContent = browse === "scales" ? "Scale" : "Key";
  document.body.dataset.view = open ? browse : "picker";
  byId("picker").hidden = open;
  byId("library").hidden = !open;
  byId(open ? "key" : "start-title").focus();
}

selection.onchange = updatePicker;
function openLibrary() {
  const nextMode = selection.elements.mode.value;
  const nextBrowse = selection.elements.browse.value;
  const root = Number(selection.elements.root.value);
  const nextKey = scales[nextMode][root].split(" ")[0] + " " + nextMode;
  const changedKey = nextKey !== currentKey;
  const changedBrowse = nextBrowse !== browse;
  if (mode !== nextMode || changedBrowse) activePattern = null;
  mode = nextMode;
  browse = nextBrowse;
  if (changedKey) {
    chords = makeChords(root, mode);
    currentKey = nextKey;
  }
  if (changedKey || changedBrowse) displayKey();
  const isChords = browse === "chords";
  byId("chord-browser").hidden = !isChords;
  byId("progression-browser").hidden = browse !== "progressions";
  byId("scale-browser").hidden = browse !== "scales";
  byId("types-label").hidden = !isChords;
  byId("types").hidden = !isChords;
  byId("workbench").hidden = browse === "scales";
  if (browse === "progressions") {
    setFilterChoices();
    if (activePattern) showPattern();
    else showPatterns();
  }
  showLibrary(true);
  if (browse === "scales") displayScale(true);
}

const filterIds = ["genre", "mood", "aesthetic"];

function saveScreen(method, screen) {
  if (!globalThis.history) return;
  const {root, mode, browse} = selection.elements;
  history[method]({
    app: "chord-prog", screen, root: root.value, mode: mode.value, browse: browse.value,
    filters: filterIds.map(id => byId(id).value),
    pattern: screen === "pattern" ? activePattern.name : null,
    variation: useVariation, step: stepIndex,
    degree: chords.findIndex(chord => chord.notes[0] === selected.notes[0])
  }, "");
}

function restoreScreen(state) {
  if (state?.app !== "chord-prog") return;
  for (const id of ["root", "mode", "browse"]) selection.elements[id].value = state[id];
  updatePicker();
  if (state.screen === "picker") {
    showLibrary(false);
    return;
  }
  activePattern = null;
  openLibrary();
  if (browse === "chords" && chords[state.degree]) displayTypes(chords[state.degree]);
  if (browse !== "progressions") return;
  filterIds.forEach((id, i) => { byId(id).value = state.filters[i]; });
  showPatterns();
  const pattern = progressionBook[mode].find(item => item.name === state.pattern);
  if (state.screen === "pattern" && pattern) {
    activePattern = pattern;
    useVariation = state.variation;
    stepIndex = state.step;
    showPattern();
    byId("progression-title").focus();
  }
}

selection.onsubmit = event => {
  event.preventDefault();
  saveScreen("replaceState", "picker");
  openLibrary();
  saveScreen("pushState", "library");
  if (browse === "progressions" && activePattern) saveScreen("pushState", "pattern");
};
byId("home").onclick = byId("back").onclick = () => {
  const screen = globalThis.history?.state?.screen;
  if (screen === "pattern") history.go(-2);
  else if (screen === "library") history.back();
  else showLibrary(false);
};
byId("reset-chords").onclick = () => {
  chordChoices.delete(currentKey);
  const base = chords.find(chord => chord.notes[0] === selected.notes[0]);
  displayTypes(base);
};
updatePicker();

byId("back").textContent = "← Key selection";
byId("all-progressions").textContent = "← All progressions";
if (globalThis.history) {
  if (history.state?.app === "chord-prog") restoreScreen(history.state);
  else saveScreen("replaceState", "picker");
  window.addEventListener("popstate", event => restoreScreen(event.state));
  // Update the current entry for inline edits without adding Back steps.
  byId("library").addEventListener("click", event => {
    if (event.target.closest("#tiles, #sequence, #variation, #clear-filters"))
      saveScreen("replaceState", history.state.screen);
  });
  byId("filters").addEventListener("change", () => saveScreen("replaceState", "library"));
}

setupTuningEditor(() => {
  if (instrument === "guitar") {
    render();
    if (browse === "scales" && !byId("library").hidden) displayScale();
  }
});

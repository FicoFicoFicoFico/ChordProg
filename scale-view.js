// Display uses the scale spellings supplied by chords.js in both instruments.
let fullFretboard = false;
let scaleFamily = "full";
let positionFamily;
let scaleTypeControls;
let positionControls;
let rangePicker;

// Each row runs from low E to high e in standard tuning.
const cMajorShapes = [
  [[5,7,8], [5,7,8], [5,7], [4,5,7], [5,6,8], [5,7,8]],
  [[7,8,10], [7,8,10], [7,9,10], [7,9,10], [8,10], [7,8,10]],
  [[10,12,13], [10,12], [9,10,12], [9,10,12], [10,12,13], [10,12,13]],
  [[12,13,15], [12,14,15], [12,14,15], [12,14], [12,13,15], [12,13,15]],
  [[15,17], [14,15,17], [14,15,17], [14,16,17], [15,17,18], [15,17]]
];
let positions = [];
let positionTuning = "";
let rangeIndex = 0;

function setScalePositions(notes) {
  const root = notes[0];
  const scale = new Set(notes.map(pitchClass));
  const offset = standardTuning[0] - tuning[0];
  const parallel = tuning.every((open,i) => (open + offset - standardTuning[i]) % 12 === 0);
  // A natural minor shares the reference shapes with C major.
  const shift = (pitchClass(root) + (mode === "minor" ? 3 : 0) + offset + 144) % 12;
  const rootFret = (pitchClass(root) - tuning[0] % 12 + 12) % 12;
  const preferredShape = mode === "minor" ? 0 : 1;
  positions = [];
  cMajorShapes.forEach((shape, shapeIndex) => {
    const first = Math.min(...shape.flat());
    const span = Math.max(...shape.flat()) - first;
    for (let low = (first + shift) % 12 - 12; low + span <= 24; low += 12) {
      // Keep the root shape playable at the nut when its usual range starts below zero.
      if (low < 0 && (shapeIndex !== preferredShape || low + 1 !== rootFret)) continue;
      const start = Math.max(0, low);
      const frets = parallel && !scaleFamilies[scaleFamily].baseMode ? shape.map((row, i) => row.map(fret => fret - first + low)
          .filter(fret => fret >= 0 && scale.has((tuning[i] + fret) % 12)))
        : tuning.map(open => Array.from({length: low + span - start + 1}, (_,i) => start + i)
            .filter(fret => scale.has((open + fret) % 12)));
      positions.push({ root, first: start, shapeIndex, frets,
        name: `${start ? "Frets " + start : "Open"}–${low + span}` });
    }
  });
  positions.sort((a, b) => a.first - b.first);
  rangeIndex = positions.findIndex(position => position.shapeIndex === preferredShape && position.frets[0].includes(rootFret));
  fullFretboard = false;
}

function movePosition(direction) {
  const next = rangeIndex + direction;
  if (!positions[next]) return;
  rangeIndex = next;
  fullFretboard = false;
  displayScale();
}

function scaleControls() {
  if (positionControls) return positionControls;
  const bar = document.createElement("div");
  bar.className = "scale-positions";
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", "Guitar scale position");
  bar.innerHTML = `<button type="button" data-move="-1" aria-label="Previous position">←</button>
    <strong aria-live="polite"></strong>
    <button type="button" data-move="1" aria-label="Next position">→</button>
    <button type="button" class="full-neck">Full fretboard</button>`;
  for (const button of bar.querySelectorAll("[data-move]")) {
    button.onclick = () => movePosition(Number(button.dataset.move));
  }
  bar.onkeydown = event => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    movePosition(event.key === "ArrowLeft" ? -1 : 1);
  };
  bar.querySelector(".full-neck").onclick = () => { fullFretboard = !fullFretboard; displayScale(); };
  byId("scale-map").before(bar);
  positionControls = bar;
  return bar;
}

function updateScaleTypeControls(bar, visible) {
  if (!scaleTypeControls) {
    scaleTypeControls = document.createElement("div");
    scaleTypeControls.className = "scale-positions scale-type";
    scaleTypeControls.setAttribute("role", "group");
    scaleTypeControls.setAttribute("aria-label", "Scale type");
    for (const [family, definition] of Object.entries(scaleFamilies)) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = definition.label;
      button.value = family;
      button.onclick = () => {
        const map = byId("scale-map");
        const scroll = map.scrollLeft;
        scaleFamily = family;
        displayScale();
        map.scrollLeft = scroll;
      };
      scaleTypeControls.append(button);
    }
    bar.before(scaleTypeControls);
  }
  scaleTypeControls.hidden = !visible;
  for (const button of scaleTypeControls.children) {
    button.hidden = !supportsScaleMode(button.value, mode);
    button.setAttribute("aria-pressed", String(scaleFamily === button.value));
  }
}

function updateRangePicker(visible, rebuild) {
  if (!rangePicker && visible) {
    rangePicker = document.createElement("div");
    rangePicker.className = "scale-positions fret-ranges";
    rangePicker.setAttribute("role", "group");
    byId("scale-map").after(rangePicker);
    rebuild = true;
  }
  if (rangePicker && rebuild) {
    rangePicker.replaceChildren();
    rangePicker.setAttribute("aria-label", "Choose a fret range for " + currentKey);
    positions.forEach((position, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = position.name;
      button.onclick = () => {
        rangeIndex = index;
        fullFretboard = false;
        displayScale();
      };
      rangePicker.append(button);
    });
  }
  if (!rangePicker) return;
  rangePicker.hidden = !visible;
  if (!visible) return;
  Array.from(rangePicker.children).forEach((button, index) =>
    button.setAttribute("aria-pressed", String(!fullFretboard && index === rangeIndex)));
  if (!fullFretboard) {
    const active = rangePicker.children[rangeIndex];
    const left = active.offsetLeft - rangePicker.scrollLeft;
    if (left < 0) rangePicker.scrollLeft += left;
    else if (left + active.offsetWidth > rangePicker.clientWidth)
      rangePicker.scrollLeft += left + active.offsetWidth - rangePicker.clientWidth;
  }
}

function fretboardScale(notes, position) {
  const scale = new Map(notes.map(note => [pitchClass(note), note]));
  return guitarNeck(`${position?.name ?? currentKey} on six strings from open to fret 24`, (open, string) => {
    const parts = [];
    for (let fret = 0; fret <= 24; fret++) {
      const note = scale.get((open + fret) % 12);
      if (!note) continue;
      const active = fullFretboard || position.frets[5 - string].includes(fret);
      const root = active && note === (position?.root ?? notes[0]);
      parts.push(`<g data-string="${string + 1}" data-fret="${fret}" data-note="${note}" opacity="${active ? 1 : 0.22}">
        <circle cx="${neckX(fret)}" cy="${neckY(string)}" r="13" fill="${root ? "var(--yellow)" : "var(--blue)"}"/>
        ${root ? `<circle cx="${neckX(fret)}" cy="${neckY(string)}" r="16" fill="none" stroke="var(--yellow)" stroke-width="2"/>` : ""}
        ${label(neckX(fret), neckY(string) + 4.5, note, 13, "#222")}
        </g>`);
    }
    return parts.join("");
  });
}

function keyboardScale(notes) {
  const start = pitchClass(notes[0]);
  const end = start + 12;
  const scale = new Map(notes.map(note => [pitchClass(note), note]));
  const isWhite = pitch => [0,2,4,5,7,9,11].includes(pitch % 12);
  const whites = [], blacks = [];
  let x = 0;
  // Keep both C–B octaves visible while marking one root-to-root scale.
  for (let pitch = 0; pitch < 24; pitch++) {
    const white = isWhite(pitch);
    const note = pitch >= start && pitch <= end ? scale.get(pitch % 12) : null;
    const root = note === notes[0];
    const left = white ? x : x - 15;
    const width = white ? 50 : 30;
    const height = white ? 150 : 94;
    const mid = left + width / 2;
    const markY = height - 19;
    const marker = root
      ? `<path class="root-marker" d="M ${mid} ${markY-15} l 14 15 -14 15 -14 -15 Z" fill="var(--yellow)" stroke="#222" stroke-width="1.5"/>`
      : `<circle class="scale-marker" cx="${mid}" cy="${markY}" r="12" fill="var(--blue)" stroke="#222" stroke-width="1.5"/>`;
    const keys = white ? whites : blacks;
    keys.push(`<g${note ? ` data-pitch="${pitch}" data-note="${note}"` : ""}>
      <rect x="${left}" y="2" width="${width}" height="${height}" rx="3" fill="${white ? "#fff" : "#222"}" stroke="#333"/>
      ${note ? marker + label(mid, markY + 4.5, note, 13, "#222") : ""}
      </g>`);
    if (white) x += width;
  }
  return `<svg class="scale-keys" viewBox="-1 0 ${x+2} 155" role="img" aria-label="${byId("key").textContent} scale highlighted from ${notes[0]} to ${notes[0]} on a two-octave keyboard">${whites.join("")}${blacks.join("")}</svg>`;
}

function displayScale(resetPosition = false, keepOptions = false) {
  const root = Number(selection.elements.root.value);
  if ((resetPosition && !keepOptions) || !supportsScaleMode(scaleFamily, mode))
    scaleFamily = "full";
  const shownNotes = scaleNotesFor(root, mode, scaleFamily);
  const guitar = instrument === "guitar";
  const familyChange = positionFamily !== scaleFamily;
  const rebuild = resetPosition || familyChange || !positions.length || positionTuning !== tuning.join(",");
  if (rebuild) {
    const wasFull = fullFretboard;
    const previousIndex = rangeIndex;
    positionTuning = tuning.join(",");
    positionFamily = scaleFamily;
    setScalePositions(shownNotes);
    if (!resetPosition && familyChange && positions[previousIndex]) rangeIndex = previousIndex;
    if (keepOptions || (!resetPosition && familyChange)) fullFretboard = wasFull;
  }
  const definition = scaleFamilies[scaleFamily];
  const familyLabel = definition.section === "Modes" ? definition.label : definition.label.toLowerCase();
  byId("key").textContent = definition.baseMode ? keyRootLabels[root] + " " + familyLabel :
    scaleFamily === "pentatonic" ? currentKey + " pentatonic" : currentKey;
  byId("key-summary").textContent = definition.section === "Modes" ? byId("key").textContent : currentKey;
  byId("scale-notes").textContent = shownNotes.join(" · ");
  const position = guitar ? positions[rangeIndex] : null;
  const bar = scaleControls();
  bar.hidden = !guitar;
  updateScaleTypeControls(bar, true);
  updateRangePicker(guitar, rebuild);
  bar.querySelector('[data-move="-1"]').disabled = rangeIndex === 0;
  bar.querySelector('[data-move="1"]').disabled = rangeIndex === positions.length - 1;
  bar.querySelector("strong").textContent = fullFretboard ? "Full fretboard" : position?.name ?? "All positions";
  bar.querySelector(".full-neck").textContent = fullFretboard ? "Show selected range" : "Show full fretboard";
  byId("scale-title").textContent = guitar ? "Guitar fretboard" : "Piano keyboard";
  byId("scale-range").textContent = guitar ? tuningName() + " · 24 frets" : "Two octaves · Scale marked root to root";
  byId("scale-map").innerHTML = guitar ? fretboardScale(shownNotes, position) : keyboardScale(shownNotes);
  if (position && !fullFretboard) {
    const map = byId("scale-map");
    const width = map.querySelector("svg").getBoundingClientRect().width;
    const frets = position.frets.flat();
    const center = 67 + 42 * (Math.min(...frets) + Math.max(...frets)) / 2;
    map.scrollLeft = center / 1112 * width - map.clientWidth / 2;
  }
  byId("scale-legend").innerHTML =
    `<span><i class="legend-root ${guitar ? "ring" : ""}"></i> Root · ${shownNotes[0]}</span>
     <span><i class="legend-tone"></i> Scale tone</span>
     <span>${position && !fullFretboard ? "Dim notes are outside this fingering." : guitar ? "Unmarked frets are outside the scale." : "Markers trace one octave of the scale."}</span>`;
}

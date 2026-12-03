// Display uses the scale spellings supplied by chords.js in both instruments.
function fretboardScale(notes) {
  const scale = new Map(notes.map(note => [pitchClass(note), note]));
  const rows = [...tuning].reverse();
  const x = fret => 67 + fret * 42;
  const y = string => 55 + string * 37;
  const nut = x(0) + 21;
  const parts = ['<rect x="' + nut + '" y="36" width="1008" height="223" rx="4" fill="#2b2b2b"/>'];
  for (let fret = 0; fret <= 24; fret++) {
    parts.push(label(x(fret), 20, fret || "Open", 13));
    parts.push(line(x(fret) + 21, 37, x(fret) + 21, 258, fret ? 1 : 4));
  }
  rows.forEach((open, string) => {
    parts.push(label(18, y(string) + 4, ["e","B","G","D","A","E"][string], 14));
    parts.push(line(nut, y(string), x(24) + 21, y(string), 1 + string * 0.3));
    for (let fret = 0; fret <= 24; fret++) {
      const note = scale.get((open + fret) % 12);
      if (!note) continue;
      const root = note === notes[0];
      parts.push(`<g data-string="${string + 1}" data-fret="${fret}" data-note="${note}">
        <circle cx="${x(fret)}" cy="${y(string)}" r="13" fill="${root ? "var(--yellow)" : "var(--blue)"}"/>
        ${root ? `<circle cx="${x(fret)}" cy="${y(string)}" r="16" fill="none" stroke="var(--yellow)" stroke-width="2"/>` : ""}
        ${label(x(fret), y(string) + 4.5, note, 13, "#222")}
        </g>`);
    }
  });
  return `<svg class="scale-neck" viewBox="0 0 1112 270" role="img" aria-label="${currentKey} scale on six strings from open to fret 24">${parts.join("")}</svg>`;
}

function keyboardScale(notes) {
  const start = pitchClass(notes[0]);
  const end = start + 12;
  const scale = new Map(notes.map(note => [pitchClass(note), note]));
  const isWhite = pitch => [0,2,4,5,7,9,11].includes(pitch % 12);
  const whites = [], blacks = [];
  let x = 0;
  // Include supporting white keys on either end when the root is a black key.
  for (let pitch = isWhite(start) ? start : start - 1; pitch <= (isWhite(end) ? end : end + 1); pitch++) {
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
  return `<svg class="scale-keys" viewBox="-1 0 ${x+2} 155" role="img" aria-label="${currentKey} scale from ${notes[0]} to ${notes[0]}">${whites.join("")}${blacks.join("")}</svg>`;
}

function displayScale() {
  const notes = scales[mode][Number(selection.elements.root.value)].split(" ");
  const guitar = instrument === "guitar";
  byId("scale-title").textContent = guitar ? "Guitar fretboard" : "Piano keyboard";
  byId("scale-range").textContent = guitar ? "Standard tuning · 24 frets" : "One octave · Root to root";
  byId("scale-map").innerHTML = guitar ? fretboardScale(notes) : keyboardScale(notes);
  byId("scale-legend").innerHTML =
    `<span><i class="legend-root ${guitar ? "ring" : ""}"></i> Root · ${notes[0]}</span>
     <span><i class="legend-tone"></i> Scale tone</span>
     <span>${guitar ? "Unmarked frets" : "Unmarked keys"} are outside the scale.</span>`;
}

const NATURAL_NOTES = [
  "C4",
  "D4",
  "E4",
  "F4",
  "G4",
  "A4",
  "B4",
  "C5",
  "D5",
  "E5",
  "F5",
  "G5",
  "A5",
  "B5",
  "C6"
];

const NATURAL_ANSWERS = ["C", "D", "E", "F", "G", "A", "B"];
const ACCIDENTAL_ANSWERS = [
  "C",
  "C#/Db",
  "D",
  "D#/Eb",
  "E",
  "F",
  "F#/Gb",
  "G",
  "G#/Ab",
  "A",
  "A#/Bb",
  "B"
];

const ANSWER_LABELS = {
  C: "Do",
  "C#/Db": "Do# / Reb",
  D: "Re",
  "D#/Eb": "Re# / Mib",
  E: "Mi",
  F: "Fa",
  "F#/Gb": "Fa# / Solb",
  G: "Sol",
  "G#/Ab": "Sol# / Lab",
  A: "La",
  "A#/Bb": "La# / Sib",
  B: "Si"
};

const LETTER_INDEX = {
  C: 0,
  D: 1,
  E: 2,
  F: 3,
  G: 4,
  A: 5,
  B: 6
};

const SEMITONE_BY_LETTER = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11
};

const SHARP_ANSWER = {
  C: "C#/Db",
  D: "D#/Eb",
  F: "F#/Gb",
  G: "G#/Ab",
  A: "A#/Bb"
};

const FLAT_ANSWER = {
  D: "C#/Db",
  E: "D#/Eb",
  G: "F#/Gb",
  A: "G#/Ab",
  B: "A#/Bb"
};

const state = {
  view: "settings",
  countOption: "20",
  settings: {
    questionCount: 20,
    noteMode: "natural",
    minNote: "C4",
    maxNote: "C6",
    soundEnabled: true
  },
  session: {
    questions: [],
    currentIndex: 0,
    attempts: [],
    locked: false,
    records: []
  },
  result: {
    firstTryCorrectCount: 0,
    totalCount: 20,
    score: 0
  },
  audioContext: null,
  activeOscillator: null
};

const elements = {
  soundToggle: document.querySelector("#soundToggle"),
  settingsView: document.querySelector("#settingsView"),
  practiceView: document.querySelector("#practiceView"),
  resultView: document.querySelector("#resultView"),
  customCount: document.querySelector("#customCount"),
  customCountWrap: document.querySelector(".custom-count"),
  minNote: document.querySelector("#minNote"),
  maxNote: document.querySelector("#maxNote"),
  rangeError: document.querySelector("#rangeError"),
  startButton: document.querySelector("#startButton"),
  progressText: document.querySelector("#progressText"),
  feedbackText: document.querySelector("#feedbackText"),
  staffHost: document.querySelector("#staffHost"),
  answerGrid: document.querySelector("#answerGrid"),
  backToSettingsButton: document.querySelector("#backToSettingsButton"),
  scoreText: document.querySelector("#scoreText"),
  totalText: document.querySelector("#totalText"),
  firstTryText: document.querySelector("#firstTryText"),
  retryText: document.querySelector("#retryText"),
  retryButton: document.querySelector("#retryButton"),
  settingsButton: document.querySelector("#settingsButton")
};

function init() {
  populateNoteSelects();
  bindEvents();
  validateSettings();
  renderView();
}

function populateNoteSelects() {
  for (const id of NATURAL_NOTES) {
    elements.minNote.append(new Option(id, id));
    elements.maxNote.append(new Option(id, id));
  }
  elements.minNote.value = state.settings.minNote;
  elements.maxNote.value = state.settings.maxNote;
}

function bindEvents() {
  document.querySelectorAll("[data-count-option]").forEach((button) => {
    button.addEventListener("click", () => {
      state.countOption = button.dataset.countOption;
      if (state.countOption !== "custom") {
        state.settings.questionCount = Number(state.countOption);
        elements.customCount.value = state.settings.questionCount;
      } else {
        state.settings.questionCount = clampQuestionCount(elements.customCount.value);
      }
      updateSegmentButtons("[data-count-option]", state.countOption, "countOption");
      elements.customCountWrap.classList.toggle("hidden", state.countOption !== "custom");
      validateSettings();
    });
  });

  document.querySelectorAll("[data-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      state.settings.noteMode = button.dataset.mode;
      updateSegmentButtons("[data-mode]", state.settings.noteMode, "mode");
      renderAnswerButtons();
    });
  });

  elements.customCount.addEventListener("input", () => {
    state.settings.questionCount = clampQuestionCount(elements.customCount.value);
    validateSettings();
  });

  elements.minNote.addEventListener("change", () => {
    state.settings.minNote = elements.minNote.value;
    validateSettings();
  });

  elements.maxNote.addEventListener("change", () => {
    state.settings.maxNote = elements.maxNote.value;
    validateSettings();
  });

  elements.soundToggle.addEventListener("change", () => {
    state.settings.soundEnabled = elements.soundToggle.checked;
  });

  elements.startButton.addEventListener("click", startPractice);
  elements.retryButton.addEventListener("click", startPractice);
  elements.settingsButton.addEventListener("click", () => setView("settings"));
  elements.backToSettingsButton.addEventListener("click", () => setView("settings"));
}

function updateSegmentButtons(selector, activeValue, dataKey) {
  document.querySelectorAll(selector).forEach((button) => {
    button.classList.toggle("active", button.dataset[dataKey] === activeValue);
  });
}

function clampQuestionCount(value) {
  const count = Number.parseInt(value, 10);
  if (Number.isNaN(count)) {
    return 20;
  }
  return Math.min(100, Math.max(1, count));
}

function validateSettings() {
  const minIndex = NATURAL_NOTES.indexOf(state.settings.minNote);
  const maxIndex = NATURAL_NOTES.indexOf(state.settings.maxNote);
  const validRange = minIndex <= maxIndex;
  const validCount = state.settings.questionCount >= 1 && state.settings.questionCount <= 100;

  elements.rangeError.textContent = validRange ? "" : "最低音不能高于最高音";
  elements.startButton.disabled = !validRange || !validCount;
}

function setView(view) {
  state.view = view;
  renderView();
}

function renderView() {
  elements.settingsView.classList.toggle("hidden", state.view !== "settings");
  elements.practiceView.classList.toggle("hidden", state.view !== "practice");
  elements.resultView.classList.toggle("hidden", state.view !== "result");

  if (state.view === "practice") {
    renderPractice();
  }

  if (state.view === "result") {
    renderResult();
  }
}

function startPractice() {
  state.settings.soundEnabled = elements.soundToggle.checked;
  state.settings.minNote = elements.minNote.value;
  state.settings.maxNote = elements.maxNote.value;
  state.settings.questionCount =
    state.countOption === "custom" ? clampQuestionCount(elements.customCount.value) : Number(state.countOption);
  elements.customCount.value = state.settings.questionCount;

  validateSettings();
  if (elements.startButton.disabled) {
    return;
  }

  state.session.questions = generateQuestions();
  state.session.currentIndex = 0;
  state.session.attempts = [];
  state.session.locked = false;
  state.session.records = [];
  setView("practice");
}

function generateQuestions() {
  const candidates = getCandidateNotes();
  return Array.from({ length: state.settings.questionCount }, () => {
    const index = Math.floor(Math.random() * candidates.length);
    return { ...candidates[index] };
  });
}

function getCandidateNotes() {
  const minIndex = NATURAL_NOTES.indexOf(state.settings.minNote);
  const maxIndex = NATURAL_NOTES.indexOf(state.settings.maxNote);
  const naturalRange = NATURAL_NOTES.slice(minIndex, maxIndex + 1).map(createNaturalNote);

  if (state.settings.noteMode === "natural") {
    return naturalRange;
  }

  return naturalRange.flatMap((note) => {
    const variants = [note];
    if (SHARP_ANSWER[note.letter]) {
      variants.push(createAccidentalNote(note, "sharp"));
    }
    if (FLAT_ANSWER[note.letter]) {
      variants.push(createAccidentalNote(note, "flat"));
    }
    return variants;
  });
}

function createNaturalNote(id) {
  const parsed = parseNoteId(id);
  const midiNumber = getMidiNumber(parsed.letter, parsed.octave, 0);

  return {
    id,
    letter: parsed.letter,
    octave: parsed.octave,
    accidental: null,
    answerKey: parsed.letter,
    staffStep: getStaffStep(parsed.letter, parsed.octave),
    frequency: midiToFrequency(midiNumber)
  };
}

function createAccidentalNote(baseNote, accidental) {
  const offset = accidental === "sharp" ? 1 : -1;
  const symbol = accidental === "sharp" ? "#" : "b";
  const midiNumber = getMidiNumber(baseNote.letter, baseNote.octave, offset);

  return {
    ...baseNote,
    id: `${baseNote.letter}${symbol}${baseNote.octave}`,
    accidental,
    answerKey: accidental === "sharp" ? SHARP_ANSWER[baseNote.letter] : FLAT_ANSWER[baseNote.letter],
    frequency: midiToFrequency(midiNumber)
  };
}

function parseNoteId(id) {
  const match = id.match(/^([A-G])(\d)$/);
  return {
    letter: match[1],
    octave: Number(match[2])
  };
}

function getStaffStep(letter, octave) {
  const e4Absolute = 4 * 7 + LETTER_INDEX.E;
  const noteAbsolute = octave * 7 + LETTER_INDEX[letter];
  return noteAbsolute - e4Absolute;
}

function getMidiNumber(letter, octave, accidentalOffset) {
  return (octave + 1) * 12 + SEMITONE_BY_LETTER[letter] + accidentalOffset;
}

function midiToFrequency(midiNumber) {
  return 440 * Math.pow(2, (midiNumber - 69) / 12);
}

function renderPractice() {
  const current = getCurrentQuestion();
  elements.progressText.textContent = `${state.session.currentIndex + 1} / ${state.session.questions.length}`;
  renderStaff(current);
  renderAnswerButtons();
}

function renderStaff(note) {
  const lineGap = 18;
  const stepGap = lineGap / 2;
  const bottomLineY = 142;
  const noteY = bottomLineY - note.staffStep * stepGap;
  const noteX = 350;
  const staffLeft = 90;
  const staffRight = 560;
  const lineYs = [70, 88, 106, 124, 142];
  const ledgerLines = getLedgerLines(noteY, lineYs, lineGap);
  const accidentalText = note.accidental === "sharp" ? "♯" : note.accidental === "flat" ? "♭" : "";

  elements.staffHost.innerHTML = `
    <svg viewBox="0 0 640 240" role="img" aria-label="高音谱号 ${escapeHtml(note.id)}">
      <rect width="640" height="240" fill="#ffffff"></rect>
      ${lineYs
        .map(
          (y) =>
            `<line class="staff-line" x1="${staffLeft}" y1="${y}" x2="${staffRight}" y2="${y}" stroke="#111111" stroke-width="2" />`
        )
        .join("")}
      <text x="118" y="133" font-family="Georgia, 'Times New Roman', serif" font-size="92" fill="#111111">𝄞</text>
      ${ledgerLines
        .map(
          (y) =>
            `<line class="ledger-line" x1="${noteX - 34}" y1="${y}" x2="${noteX + 34}" y2="${y}" stroke="#111111" stroke-width="2" />`
        )
        .join("")}
      ${
        accidentalText
          ? `<text x="${noteX - 64}" y="${noteY + 15}" font-family="Georgia, 'Times New Roman', serif" font-size="42" fill="#111111">${accidentalText}</text>`
          : ""
      }
      <g transform="rotate(-18 ${noteX} ${noteY})">
        <ellipse class="note-outline" cx="${noteX}" cy="${noteY}" rx="14" ry="8" fill="none" stroke="#111111" stroke-width="2.5"></ellipse>
      </g>
    </svg>
  `;
}

function getLedgerLines(noteY, lineYs, lineGap) {
  const topLine = lineYs[0];
  const bottomLine = lineYs[lineYs.length - 1];
  const lines = [];

  if (noteY > bottomLine) {
    for (let y = bottomLine + lineGap; y <= noteY + 1; y += lineGap) {
      lines.push(y);
    }
  }

  if (noteY < topLine) {
    for (let y = topLine - lineGap; y >= noteY - 1; y -= lineGap) {
      lines.push(y);
    }
  }

  return lines;
}

function renderAnswerButtons() {
  const answers = state.settings.noteMode === "natural" ? NATURAL_ANSWERS : ACCIDENTAL_ANSWERS;
  elements.answerGrid.classList.toggle("accidental", state.settings.noteMode !== "natural");
  elements.answerGrid.innerHTML = answers
    .map(
      (answer) =>
        `<button class="answer-button" type="button" data-answer="${answer}">${ANSWER_LABELS[answer]}</button>`
    )
    .join("");
  elements.answerGrid.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => handleAnswer(button.dataset.answer, button));
  });
}

function handleAnswer(answer, button) {
  if (state.session.locked) {
    return;
  }

  const current = getCurrentQuestion();
  state.session.attempts.push(answer);

  if (answer !== current.answerKey) {
    setFeedback("再试一次", "wrong");
    flashButton(button, "wrong");
    return;
  }

  const firstTry = state.session.attempts.length === 1;
  state.session.records.push({
    noteId: current.id,
    answerKey: current.answerKey,
    attempts: [...state.session.attempts],
    firstTry
  });

  state.session.locked = true;
  setFeedback("正确", "correct");
  flashButton(button, "correct");
  playCurrentNote();

  window.setTimeout(() => {
    if (state.session.currentIndex >= state.session.questions.length - 1) {
      finishPractice();
      return;
    }
    state.session.currentIndex += 1;
    state.session.attempts = [];
    state.session.locked = false;
    setFeedback("请选择音名", "neutral");
    renderPractice();
  }, 600);
}

function flashButton(button, className) {
  button.classList.add(className);
  window.setTimeout(() => {
    button.classList.remove(className);
  }, 420);
}

function setFeedback(text, tone) {
  elements.feedbackText.textContent = text;
  elements.feedbackText.className = `feedback ${tone}`;
}

function getCurrentQuestion() {
  return state.session.questions[state.session.currentIndex];
}

function finishPractice() {
  const total = state.session.questions.length;
  const firstTryCorrectCount = state.session.records.filter((record) => record.firstTry).length;
  const score = Math.round((firstTryCorrectCount / total) * 100);
  state.result = {
    totalCount: total,
    firstTryCorrectCount,
    score
  };
  state.session.locked = false;
  setView("result");
}

function renderResult() {
  const retryCount = state.result.totalCount - state.result.firstTryCorrectCount;
  elements.scoreText.textContent = state.result.score;
  elements.totalText.textContent = state.result.totalCount;
  elements.firstTryText.textContent = state.result.firstTryCorrectCount;
  elements.retryText.textContent = retryCount;
}

function playCurrentNote() {
  const note = getCurrentQuestion();
  if (note) {
    playFrequency(note.frequency);
  }
}

function playFrequency(frequency) {
  if (!state.settings.soundEnabled) {
    return;
  }

  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) {
    return;
  }

  if (!state.audioContext) {
    state.audioContext = new AudioContext();
  }

  if (state.audioContext.state === "suspended") {
    state.audioContext.resume().catch(() => {});
  }

  const now = state.audioContext.currentTime;
  if (state.activeOscillator) {
    try {
      state.activeOscillator.stop(now);
    } catch (error) {
      // The previous note may already have stopped.
    }
    state.activeOscillator = null;
  }

  const duration = 2;
  const masterGain = state.audioContext.createGain();
  const filter = state.audioContext.createBiquadFilter();
  const partials = [
    { ratio: 1, gain: 0.2 },
    { ratio: 2, gain: 0.08 },
    { ratio: 3, gain: 0.035 },
    { ratio: 4, gain: 0.018 }
  ];
  const oscillators = partials.map((partial) => {
    const oscillator = state.audioContext.createOscillator();
    const partialGain = state.audioContext.createGain();

    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(frequency * partial.ratio, now);
    partialGain.gain.setValueAtTime(partial.gain, now);
    oscillator.connect(partialGain);
    partialGain.connect(filter);
    return oscillator;
  });

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(3600, now);
  filter.frequency.exponentialRampToValueAtTime(900, now + duration);

  masterGain.gain.setValueAtTime(0.0001, now);
  masterGain.gain.exponentialRampToValueAtTime(0.9, now + 0.012);
  masterGain.gain.exponentialRampToValueAtTime(0.22, now + 0.22);
  masterGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  filter.connect(masterGain);
  masterGain.connect(state.audioContext.destination);
  oscillators.forEach((oscillator) => {
    oscillator.start(now);
    oscillator.stop(now + duration + 0.03);
  });

  state.activeOscillator = {
    stop(stopTime) {
      oscillators.forEach((oscillator) => {
        try {
          oscillator.stop(stopTime);
        } catch (error) {
          // The previous note may already have stopped.
        }
      });
    }
  };

  oscillators[0].addEventListener("ended", () => {
    state.activeOscillator = null;
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

init();

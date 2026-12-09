
"use strict";

const $ = (id) => document.getElementById(id);

const TOTAL_QUESTIONS = 10;
const START_HP = 3;
const GAME_TIME = 600;

const STORAGE_KEYS = {
  weak: "studySiteWeakWordsV11",
  sound: "studySiteSoundV11",
  bgm: "studySiteBgmV11"
};

let questions = [];
let currentIndex = 0;
let score = 0;
let hp = START_HP;
let combo = 0;
let maxCombo = 0;
let timeLeft = GAME_TIME;
let timerId = null;
let answered = false;
let finished = false;

let soundEnabled = readSetting(STORAGE_KEYS.sound, true);
let bgmEnabled = readSetting(STORAGE_KEYS.bgm, false);

let audioContext = null;
let bgmTimer = null;
let bgmStep = 0;

function readSetting(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : value === "true";
  } catch {
    return fallback;
  }
}

function saveSetting(key, value) {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // 保存できない環境でもゲームは続行する
  }
}

function shuffle(array) {
  const result = [...array];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

// -------------------------
// オーディオ
// -------------------------

function getAudioContext() {
  const AudioContextClass =
    window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) return null;

  if (!audioContext) {
    audioContext = new AudioContextClass();
  }

  if (audioContext.state === "suspended") {
    audioContext.resume().catch(() => {});
  }

  return audioContext;
}

function playTone(frequency, duration, type = "sine", volume = 0.08) {
  if (!soundEnabled) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);

  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(
    0.001,
    ctx.currentTime + duration
  );

  oscillator.connect(gain);
  gain.connect(ctx.destination);

  oscillator.start();
  oscillator.stop(ctx.currentTime + duration);
}

function playCorrectSound() {
  playTone(660, 0.12);
  setTimeout(() => playTone(880, 0.18), 100);
}

function playWrongSound() {
  playTone(220, 0.25, "triangle", 0.07);
}

function playComboSound() {
  playTone(660, 0.12);
  setTimeout(() => playTone(880, 0.12), 100);
  setTimeout(() => playTone(1100, 0.2), 200);
}

function startBGM() {
  stopBGM();

  if (!bgmEnabled) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const notes = [261.63, 329.63, 392.00, 329.63];

  bgmTimer = setInterval(() => {
    if (!bgmEnabled) return;

    const frequency = notes[bgmStep % notes.length];
    bgmStep++;

    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(0.018, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      ctx.currentTime + 0.65
    );

    oscillator.connect(gain);
    gain.connect(ctx.destination);

    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.65);
  }, 700);
}

function stopBGM() {
  if (bgmTimer !== null) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

function updateSoundButtons() {
  $("soundToggle").textContent =
    soundEnabled ? "🔊 効果音 ON" : "🔇 効果音 OFF";

  $("bgmToggle").textContent =
    bgmEnabled ? "🎵 BGM ON" : "🎵 BGM OFF";
}

// -------------------------
// 苦手単語の保存
// -------------------------

function getWeakWords() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEYS.weak) || "{}"
    );

    return saved && typeof saved === "object" ? saved : {};
  } catch {
    return {};
  }
}

function saveWeakWord(question) {
  const weakWords = getWeakWords();
  const key = question.word;

  if (!weakWords[key]) {
    weakWords[key] = {
      word: question.word,
      meaning: question.meaning,
      explanation: question.explanation,
      missCount: 0,
      lastMissed: ""
    };
  }

  weakWords[key].missCount++;
  weakWords[key].meaning = question.meaning;
  weakWords[key].explanation = question.explanation;
  weakWords[key].lastMissed = new Date().toLocaleDateString("ja-JP");

  try {
    localStorage.setItem(
      STORAGE_KEYS.weak,
      JSON.stringify(weakWords)
    );
  } catch {
    // 保存できない場合もゲームは続行する
  }

  renderWeakWords();
}

function renderWeakWords() {
  const weakWords = Object.values(getWeakWords())
    .sort((a, b) => b.missCount - a.missCount);

  $("weakWordCount").textContent =
    `${weakWords.length}単語`;

  const container = $("weakWords");
  container.replaceChildren();

  if (weakWords.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-message";
    empty.textContent = "まだ苦手単語はありません。";
    container.appendChild(empty);
    return;
  }

  weakWords.forEach((item) => {
    const row = document.createElement("div");
    row.className = "weak-item";

    const info = document.createElement("div");

    const word = document.createElement("strong");
    word.textContent = `${item.word} - ${item.meaning}`;

    const explanation = document.createElement("small");
    explanation.textContent = item.explanation || "";

    info.append(word, explanation);

    const count = document.createElement("span");
    count.className = "miss-count";
    count.textContent = `${item.missCount}回ミス`;

    row.append(info, count);
    container.appendChild(row);
  });
}

// -------------------------
// ゲーム開始
// -------------------------

function createQuestions() {
  if (!Array.isArray(WORDS) || WORDS.length < 4) {
    alert("words.js に4単語以上登録してください。");
    return false;
  }

  const shuffled = shuffle(WORDS);
  questions = shuffled.slice(
    0,
    Math.min(TOTAL_QUESTIONS, shuffled.length)
  );

  return true;
}

function startGame() {
  if (!createQuestions()) return;

  currentIndex = 0;
  score = 0;
  hp = START_HP;
  combo = 0;
  maxCombo = 0;
  timeLeft = GAME_TIME;
  answered = false;
  finished = false;

  clearInterval(timerId);
  $("game").classList.remove("hidden");
  $("result").classList.add("hidden");
  document.body.classList.remove("answer-locked");

  updateStatus();
  showQuestion();

  startTimer();

  if (bgmEnabled) {
    startBGM();
  }
}

function showQuestion() {
  if (finished) return;

  answered = false;
  document.body.classList.remove("answer-locked");

  const question = questions[currentIndex];

  $("number").textContent =
    `${currentIndex + 1} / ${questions.length}`;

  $("word").textContent = question.word;
  $("feedback").classList.add("hidden");
  $("nextBtn").classList.add("hidden");
  $("comboMessage").textContent = "";

  const card = $("questionCard");
  card.classList.remove("correct-animation", "wrong-animation");

  const meanings = [...new Set(
    WORDS
      .map(item => item.meaning)
      .filter(meaning => meaning !== question.meaning)
  )];

  const choices = shuffle([
    question.meaning,
    ...shuffle(meanings).slice(0, 3)
  ]);

  const choiceContainer = $("choices");
  choiceContainer.replaceChildren();

  choices.forEach((meaning) => {
    const button = document.createElement("button");
    button.className = "choice";
    button.textContent = meaning;
    button.addEventListener("click", () => {
      answerQuestion(meaning, button);
    });

    choiceContainer.appendChild(button);
  });

  updateStatus();
}

function answerQuestion(selectedMeaning, selectedButton) {
  if (answered || finished) return;

  answered = true;

  const question = questions[currentIndex];
  const isCorrect = selectedMeaning === question.meaning;

  const buttons = [...$("choices").querySelectorAll("button")];

  buttons.forEach((button) => {
    button.disabled = true;

    if (button.textContent === question.meaning) {
      button.classList.add("correct");
    }
  });

  if (isCorrect) {
    score++;
    combo++;
    maxCombo = Math.max(maxCombo, combo);

    selectedButton.classList.add("correct");
    $("feedbackTitle").textContent = "⭕ 正解！";
    $("feedbackText").textContent = "その調子！次の問題も頑張ろう。";

    $("questionCard").classList.add("correct-animation");
    playCorrectSound();

    if (combo === 5 || combo === 10) {
      $("comboMessage").textContent =
        combo === 10 ? "🔥 PERFECT 10 COMBO!" : "✨ 5 COMBO!";
      $("combo").classList.remove("combo-animation");
      void $("combo").offsetWidth;
      $("combo").classList.add("combo-animation");
      playComboSound();
    }
  } else {
    hp--;
    combo = 0;

    selectedButton.classList.add("wrong");
    $("feedbackTitle").textContent = "❌ 不正解";

    $("feedbackText").textContent =
      `正解は「${question.meaning}」です。${question.explanation || ""}`;

    $("questionCard").classList.add("wrong-animation");
    $("game").classList.remove("damage-animation");
    void $("game").offsetWidth;
    $("game").classList.add("damage-animation");

    saveWeakWord(question);
    playWrongSound();
  }

  $("feedback").classList.remove("hidden");
  $("nextBtn").classList.remove("hidden");

  document.body.classList.add("answer-locked");

  $("nextBtn").textContent =
    currentIndex === questions.length - 1 || hp <= 0
      ? "結果を見る"
      : "次の問題へ";

  updateStatus();
}

// -------------------------
// 表示更新
// -------------------------

function updateStatus() {
  $("hp").textContent =
    "❤️".repeat(Math.max(0, hp)) +
    "🖤".repeat(Math.max(0, START_HP - hp));

  $("combo").textContent = combo;

  $("progressBar").style.width =
    `${(currentIndex / questions.length) * 100}%`;
}

// -------------------------
// タイマー
// -------------------------

function startTimer() {
  updateTimerDisplay();

  timerId = setInterval(() => {
    if (finished) return;

    timeLeft--;
    updateTimerDisplay();

    if (timeLeft <= 0) {
      finishGame("時間切れ！");
    }
  }, 1000);
}

function updateTimerDisplay() {
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  $("time").textContent =
    `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

// -------------------------
// 次の問題・結果
// -------------------------

function nextQuestion() {
  if (!answered || finished) return;

  if (hp <= 0 || currentIndex >= questions.length - 1) {
    finishGame(
      hp <= 0 ? "HPがなくなりました！" : "10問終了！"
    );
    return;
  }

  currentIndex++;
  showQuestion();
}

function finishGame(message) {
  if (finished) return;

  finished = true;
  clearInterval(timerId);
  stopBGM();

  document.body.classList.remove("answer-locked");

  $("game").classList.add("hidden");
  $("result").classList.remove("hidden");

  $("resultMessage").textContent = message;
  $("resultScore").textContent =
    `${score} / ${questions.length}`;

  $("resultHP").textContent =
    "❤️".repeat(Math.max(0, hp)) +
    "🖤".repeat(Math.max(0, START_HP - hp));

  $("resultCombo").textContent = maxCombo;

  $("progressBar").style.width = "100%";

  renderWeakWords();
}

// -------------------------
// イベント設定
// -------------------------

$("nextBtn").addEventListener("click", nextQuestion);

$("restartBtn").addEventListener("click", startGame);

$("soundToggle").addEventListener("click", () => {
  getAudioContext();

  soundEnabled = !soundEnabled;
  saveSetting(STORAGE_KEYS.sound, soundEnabled);
  updateSoundButtons();

  if (soundEnabled) playTone(660, 0.12);
});

$("bgmToggle").addEventListener("click", () => {
  getAudioContext();

  bgmEnabled = !bgmEnabled;
  saveSetting(STORAGE_KEYS.bgm, bgmEnabled);
  updateSoundButtons();

  if (bgmEnabled) {
    startBGM();
  } else {
    stopBGM();
  }
});

$("clearWeakBtn").addEventListener("click", () => {
  const confirmed = confirm(
    "保存した苦手単語をすべて削除しますか？"
  );

  if (!confirmed) return;

  try {
    localStorage.removeItem(STORAGE_KEYS.weak);
  } catch {
    // 保存領域が使えない場合
  }

  renderWeakWords();
});

// -------------------------
// 初期化
// -------------------------

updateSoundButtons();
renderWeakWords();
startGame();

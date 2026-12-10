
"use strict";

const $ = id => document.getElementById(id);

const TOTAL = 10;
const MAX_HP = 3;
const GAME_TIME = 180;

const KEYS = {
  stats: "studySiteStatsV12",
  sound: "studySiteSoundV11",
  bgm: "studySiteBgmV11"
};

let questions = [];
let index = 0;
let score = 0;
let hp = MAX_HP;
let combo = 0;
let bestCombo = 0;
let timeLeft = GAME_TIME;
let timer = null;
let advanceTimer = null;
let countdownInterval = null;
let answered = false;
let finished = false;

let soundOn = readSetting(KEYS.sound, true);
let bgmOn = false;

let audio = null;
let bgmTimer = null;
let bgmIndex = 0;

// 保存
function readSetting(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : value === "true";
  } catch {
    return fallback;
  }
}

function readData(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function saveData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

// 画面切り替え
function showPage(id) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.toggle("hidden", page.id !== id);
  });

  if (id === "wordsPage") renderWordList();
  if (id === "statsPage") renderStats();
}

// 音声
function getAudio() {
  const AudioClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioClass) return null;

  if (!audio) audio = new AudioClass();

  if (audio.state === "suspended") {
    audio.resume().catch(() => {});
  }

  return audio;
}

function tone(freq, duration = 0.15, volume = 0.07) {
  if (!soundOn) return;

  const ctx = getAudio();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(
    0.001,
    ctx.currentTime + duration
  );

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

function playCorrect() {
  tone(660);
  setTimeout(() => tone(880), 100);
}

function playWrong() {
  tone(220, 0.25);
}

function playCombo() {
  tone(660);
  setTimeout(() => tone(880), 100);
  setTimeout(() => tone(1100), 200);
}

// BGM
function startBGM() {
  stopBGM();
  if (!bgmOn) return;

  const notes = [261.63, 329.63, 392, 329.63];

  bgmTimer = setInterval(() => {
    if (!bgmOn || finished) return;

    const ctx = getAudio();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.frequency.value = notes[bgmIndex++ % notes.length];
    gain.gain.setValueAtTime(0.015, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      ctx.currentTime + 0.5
    );

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
  }, 700);
}

function stopBGM() {
  if (bgmTimer !== null) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

function updateSoundButtons() {
  $("soundToggle").textContent = soundOn
    ? "🔊 効果音 ON"
    : "🔇 効果音 OFF";
}

// 配列シャッフル
function shuffle(array) {
  const result = [...array];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

// 問題生成
function createQuestions() {
  if (!Array.isArray(WORDS) || WORDS.length < 4) {
    alert("単語を4種類以上登録してください。");
    return false;
  }

  const meanings = new Set(WORDS.map(item => item.meaning));

  if (meanings.size < 4) {
    alert("異なる日本語訳を4種類以上登録してください。");
    return false;
  }

  questions = shuffle(WORDS).slice(0, TOTAL);
  return true;
}

// ゲーム開始
function startGame() {
  if (!createQuestions()) return;

  clearInterval(timer);
  timer = null;
  clearTimeout(advanceTimer);
  advanceTimer = null;
  clearInterval(countdownInterval);
  countdownInterval = null;
  stopBGM();

  index = 0;
  score = 0;
  hp = MAX_HP;
  combo = 0;
  bestCombo = 0;
  timeLeft = GAME_TIME;
  answered = false;
  finished = false;
  bgmIndex = 0;

  $("game").classList.remove("hidden");
  $("result").classList.add("hidden");

  showPage("playPage");
  updateSoundButtons();
  showQuestion();
  updateTimer();

  timer = setInterval(() => {
    if (finished) return;

    timeLeft--;
    updateTimer();

    if (timeLeft <= 0) finishGame("時間切れ！");
  }, 1000);

  if (bgmOn) startBGM();
}

// 問題表示
function showQuestion() {
  answered = false;

  const item = questions[index];

  $("number").textContent = `${index + 1} / ${questions.length}`;
  $("word").textContent = item.word;
  $("feedback").classList.add("hidden");
  $("nextBtn").classList.add("hidden");
  clearInterval(countdownInterval);
  countdownInterval = null;
  const oldCountdown = $("feedback").querySelector(".answer-countdown");
  if (oldCountdown) oldCountdown.remove();
  $("comboMessage").textContent = "";

  $("questionCard").classList.remove(
    "correct-animation",
    "wrong-animation"
  );

  const meanings = [...new Set(
    WORDS
      .map(item => item.meaning)
      .filter(meaning => meaning !== item.meaning)
  )];

  const options = shuffle([
    item.meaning,
    ...shuffle(meanings).slice(0, 3)
  ]);

  const choices = $("choices");
  choices.replaceChildren();

  options.forEach(meaning => {
    const button = document.createElement("button");
    button.className = "choice";
    button.textContent = meaning;
    button.addEventListener("click", () => answer(meaning, button));
    choices.appendChild(button);
  });

  updateStatus();
}

// 回答
function answer(selected, selectedButton) {
  if (answered || finished) return;
  answered = true;

  const item = questions[index];
  const correct = selected === item.meaning;

  $("choices").querySelectorAll("button").forEach(button => {
    button.disabled = true;

    if (button.textContent === item.meaning) {
      button.classList.add("correct");
    }
  });

  if (correct) {
    score++;
    combo++;
    bestCombo = Math.max(bestCombo, combo);

    selectedButton.classList.add("correct");
    $("feedbackTitle").textContent = "⭕ 正解！";
    $("feedbackText").textContent = "その調子！次の問題も頑張ろう。";

    $("questionCard").classList.add("correct-animation");
    playCorrect();

    if (combo === 5 || combo === 10) {
      $("comboMessage").textContent =
        combo === 10 ? "🔥 PERFECT 10!" : "✨ 5 COMBO!";

      $("combo").classList.remove("combo-animation");
      void $("combo").offsetWidth;
      $("combo").classList.add("combo-animation");

      playCombo();
    }
  } else {
    hp--;
    combo = 0;

    selectedButton.classList.add("wrong");
    $("feedbackTitle").textContent = "❌ 不正解";

    const explanationLines = [
      `正解：${item.meaning}`,
      item.explanation ? `解説：${item.explanation}` : "",
      item.example ? `例文：${item.example}` : "",
      item.exampleMeaning ? `日本語：${item.exampleMeaning}` : ""
    ].filter(Boolean);

    $("feedbackText").textContent = explanationLines.join("\n");

    $("questionCard").classList.add("wrong-animation");
    $("game").classList.remove("damage-animation");
    void $("game").offsetWidth;
    $("game").classList.add("damage-animation");

    playWrong();
  }

  $("feedback").classList.remove("hidden");
  $("nextBtn").classList.add("hidden");

  updateStatus();

  // 正解なら即時、不正解なら解説を3秒表示してから次へ進む
  clearTimeout(advanceTimer);
  advanceTimer = null;

  if (correct) {
    nextQuestion();
  } else {
    // 3秒カウントダウンを表示
    const oldCountdown = $("feedback").querySelector(".answer-countdown");
    if (oldCountdown) oldCountdown.remove();

    const countdown = document.createElement("div");
    countdown.className = "answer-countdown";

    const countdownLabel = document.createElement("div");
    countdownLabel.className = "answer-countdown-label";

    const countdownNumber = document.createElement("strong");
    countdownNumber.className = "answer-countdown-number";
    countdownNumber.textContent = "3";

    const countdownCaption = document.createElement("span");
    countdownCaption.textContent = "秒後に次の問題へ";

    countdownLabel.append(countdownNumber, countdownCaption);

    const countdownTrack = document.createElement("div");
    countdownTrack.className = "answer-countdown-track";

    const countdownBar = document.createElement("div");
    countdownBar.className = "answer-countdown-bar";
    countdownTrack.appendChild(countdownBar);

    countdown.append(countdownLabel, countdownTrack);
    $("feedback").appendChild(countdown);

    let remaining = 3;
    countdownInterval = setInterval(() => {
      remaining--;
      countdownNumber.textContent = String(Math.max(remaining, 0));
      if (remaining <= 0) {
        clearInterval(countdownInterval);
        countdownInterval = null;
      }
    }, 1000);

    advanceTimer = setTimeout(() => {
      advanceTimer = null;
      clearInterval(countdownInterval);
      countdownInterval = null;
      nextQuestion();
    }, 3000);
  }
}

// ステータス
function updateStatus() {
  $("hp").textContent =
    "❤️".repeat(Math.max(0, hp)) +
    "🖤".repeat(Math.max(0, MAX_HP - hp));

  $("combo").textContent = combo;
  $("progressBar").style.width =
    `${(index + (answered ? 1 : 0)) / questions.length * 100}%`;
}

function updateTimer() {
  const min = Math.floor(timeLeft / 60);
  const sec = timeLeft % 60;

  $("time").textContent =
    `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

// 次の問題
function nextQuestion() {
  if (!answered || finished) return;

  if (hp <= 0 || index >= questions.length - 1) {
    finishGame(hp <= 0 ? "HPがなくなりました！" : "10問終了！");
    return;
  }

  index++;
  showQuestion();
}

// 統計
function getStats() {
  return readData(KEYS.stats, {
    plays: 0,
    correct: 0,
    bestCombo: 0,
    lastScore: 0
  });
}

function saveStats() {
  const stats = getStats();

  stats.plays++;
  stats.correct += score;
  stats.bestCombo = Math.max(stats.bestCombo, bestCombo);
  stats.lastScore = score;

  saveData(KEYS.stats, stats);
}

function renderStats() {
  const stats = getStats();

  $("statPlays").textContent = stats.plays;
  $("statCorrect").textContent = stats.correct;
  $("statCombo").textContent = stats.bestCombo;
  $("statLastScore").textContent = `${stats.lastScore} / ${TOTAL}`;
}

// ゲーム終了
function finishGame(message) {
  if (finished) return;

  finished = true;
  clearInterval(timer);
  timer = null;
  clearTimeout(advanceTimer);
  advanceTimer = null;
  clearInterval(countdownInterval);
  countdownInterval = null;
  stopBGM();

  saveStats();

  $("game").classList.add("hidden");
  $("result").classList.remove("hidden");

  $("resultMessage").textContent = message;
  $("resultScore").textContent = `${score} / ${questions.length}`;
  $("resultHP").textContent =
    "❤️".repeat(Math.max(0, hp)) +
    "🖤".repeat(Math.max(0, MAX_HP - hp));
  $("resultCombo").textContent = bestCombo;
  $("progressBar").style.width = "100%";
}

// 単語一覧
function renderWordList() {
  const search = $("wordSearch");
  const list = $("wordList");
  const count = $("wordListCount");

  if (!search || !list || !count) return;

  const keyword = search.value.trim().toLowerCase();

  const filtered = WORDS.filter(item => [
    item.word,
    item.meaning,
    item.example,
    item.exampleMeaning
  ].some(value => String(value || "").toLowerCase().includes(keyword)));

  count.textContent = `${filtered.length} / ${WORDS.length} 単語`;
  list.replaceChildren();

  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "word-empty";
    empty.textContent = "該当する単語が見つかりませんでした。";
    list.appendChild(empty);
    return;
  }

  const fragment = document.createDocumentFragment();

  filtered.forEach((item, i) => {
    const card = document.createElement("article");
    card.className = "word-card";

    const number = document.createElement("span");
    number.className = "word-card-number";
    number.textContent = `WORD ${i + 1}`;

    const word = document.createElement("strong");
    word.className = "word-card-title";
    word.textContent = item.word;

    const meaning = document.createElement("div");
    meaning.className = "word-card-meaning";
    meaning.textContent = item.meaning;

    card.append(number, word, meaning);

    if (item.example) {
      const example = document.createElement("div");
      example.className = "word-example";

      const label = document.createElement("span");
      label.className = "word-example-label";
      label.textContent = "EXAMPLE";

      const sentence = document.createElement("p");
      sentence.className = "word-example-sentence";
      sentence.textContent = item.example;

      example.append(label, sentence);

      if (item.exampleMeaning) {
        const translation = document.createElement("p");
        translation.className = "word-example-meaning";
        translation.textContent = item.exampleMeaning;
        example.appendChild(translation);
      }

      card.appendChild(example);
    }

    fragment.appendChild(card);
  });

  list.appendChild(fragment);
}

// メニュー操作
document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => {
    const target = button.dataset.page;

    if (target === "playPage") {
      startGame();
      return;
    }

    if (target === "menuPage" && timer !== null) {
      clearInterval(timer);
      timer = null;
      clearTimeout(advanceTimer);
      advanceTimer = null;
      stopBGM();
    }

    showPage(target);
  });
});

// ボタン操作
$("restartBtn").addEventListener("click", startGame);
$("wordSearch").addEventListener("input", renderWordList);

$("soundToggle").addEventListener("click", () => {
  soundOn = !soundOn;

  try {
    localStorage.setItem(KEYS.sound, String(soundOn));
  } catch {}

  updateSoundButtons();
  if (soundOn) tone(660);
});


// 初期化
updateSoundButtons();
showPage("menuPage");

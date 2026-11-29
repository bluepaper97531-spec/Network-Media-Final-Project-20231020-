// =========================================================
// 디지털 일기장 — 동작 스크립트
// 구현됨: 탭 전환, 날짜/시간, 밝기 슬라이더,
//         일기 저장·불러오기·삭제(localStorage), 임시 저장,
//         이전 일기 카드·명언 카드 페이지 넘김, 글쓰기 유도 문구,
//         txt 다운로드/업로드,
//         배경 영상(YouTube/mp4) 재생·정지·탐색·밝기·음량, 설정 저장
//         효과음(Web Audio 합성) + Effects 음량 슬라이더
// 다음 단계: 배포(GitHub Pages)
// =========================================================

// ---------- 공통 유틸 ----------
const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, "0");

function formatDate(date) {
  return `${date.getFullYear()}. ${pad(date.getMonth() + 1)}. ${pad(date.getDate())}`;
}

// localStorage는 시크릿 모드 등에서 실패할 수 있으므로 try/catch로 감쌈
const store = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },
  remove(key) {
    try { localStorage.removeItem(key); } catch { /* 무시 */ }
  },
};

const KEYS = {
  entries: "diary.entries",   // 저장된 일기 배열
  draft: "diary.draft",       // 작성 중인 글(임시 저장)
  settings: "diary.settings", // 배경 URL, 밝기, 음량
};

// =========================================================
// 효과음 — 음원 파일 없이 Web Audio API로 직접 합성
// (저작권 걱정 없음, 파일 로딩 없음)
// 사용: sfx.type() / sfx.save() / sfx.tab() / sfx.open() / sfx.remove() / sfx.error() / sfx.tick()
// =========================================================
const sfx = (() => {
  let ctx = null;
  let master = null;
  let volume = 0.6; // 0~1, Effects 슬라이더로 조절

  // AudioContext는 사용자가 처음 클릭/입력한 뒤에만 소리를 낼 수 있음
  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = volume;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  // 부드러운 종소리 한 음 (사인파 + 약한 배음, 천천히 사라짐)
  function bell(freq, { delay = 0, duration = 1.4, gain = 0.18 } = {}) {
    if (!ensure() || volume === 0) return;
    const t = ctx.currentTime + delay;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(gain, t + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    env.connect(master);
    [[1, 1], [2, 0.25], [3, 0.08]].forEach(([mult, amp]) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq * mult;
      g.gain.value = amp;
      osc.connect(g).connect(env);
      osc.start(t);
      osc.stop(t + duration + 0.05);
    });
  }

  // 필터를 거친 짧은 잡음 (타자 소리, 바람 소리 등에 사용)
  function noise({ duration = 0.04, gain = 0.05, freq = 2500, q = 1, sweepTo = null, type = "bandpass" } = {}) {
    if (!ensure() || volume === 0) return;
    const t = ctx.currentTime;
    const len = Math.ceil(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t);
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t + duration);
    filter.Q.value = q;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(gain, t + Math.min(0.005, duration / 4));
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter).connect(env).connect(master);
    src.start(t);
  }

  // 낮게 떨어지는 짧은 음 (삭제/오류용)
  function drop(from, to, { duration = 0.25, gain = 0.12 } = {}) {
    if (!ensure() || volume === 0) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + duration);
    env.gain.setValueAtTime(gain, t);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(env).connect(master);
    osc.start(t);
    osc.stop(t + duration + 0.05);
  }

  let lastType = 0;
  return {
    unlock: ensure,
    setVolume(v) {
      volume = Math.max(0, Math.min(1, v));
      if (master) master.gain.value = volume;
    },
    // 키 입력: 아주 작은 '톡' 소리 (너무 잦으면 건너뜀)
    type() {
      const now = performance.now();
      if (now - lastType < 45) return;
      lastType = now;
      noise({ duration: 0.035, gain: 0.035, freq: 1800 + Math.random() * 1400, q: 2.5 });
    },
    // 저장 완료: 위로 올라가는 세 음 종소리 (C장조 9화음 일부)
    save() {
      bell(523.25, { gain: 0.14 });                 // C5
      bell(659.25, { delay: 0.11, gain: 0.12 });    // E5
      bell(987.77, { delay: 0.22, gain: 0.11, duration: 2.2 }); // B5
    },
    // 화면 전환: 부드러운 바람 소리
    tab() { noise({ duration: 0.28, gain: 0.05, freq: 500, sweepTo: 2200, q: 0.8 }); },
    // 카드 열기 / 새 글
    open() { bell(783.99, { gain: 0.08, duration: 0.9 }); }, // G5
    // 페이지 넘김 점
    tick() { noise({ duration: 0.02, gain: 0.04, freq: 3500, q: 4 }); },
    // 삭제
    remove() { drop(420, 140, { duration: 0.3, gain: 0.1 }); },
    // 빈 글 저장 등 오류
    error() { drop(220, 150, { duration: 0.18, gain: 0.12 }); },
  };
})();

// ---------- 탭(화면) 전환 ----------
const tabs = document.querySelectorAll(".tab");
const screens = document.querySelectorAll(".screen");

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const target = tab.dataset.target;
    if (!tab.classList.contains("is-active")) sfx.tab();

    tabs.forEach((t) => {
      const active = t === tab;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", active);
    });

    screens.forEach((screen) => {
      const active = screen.id === target;
      screen.classList.toggle("is-active", active);
      screen.setAttribute("aria-hidden", !active);
    });
  });
});

// ---------- 하단 날짜/시간 ----------
function updateClock() {
  const now = new Date();
  $("clock-date").textContent = formatDate(now);
  // 시안 표기(PM 14:23)를 따름: AM/PM + 24시간제
  const ampm = now.getHours() < 12 ? "AM" : "PM";
  $("clock-time").textContent = `${ampm} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
}
updateClock();
setInterval(updateClock, 1000);

// =========================================================
// 페이지 넘김 점(dots) — 명언 카드와 이전 일기 카드가 함께 사용
// =========================================================
function renderDots(container, pageCount, currentPage, onSelect) {
  container.innerHTML = "";
  if (pageCount <= 1) return; // 한 페이지뿐이면 점을 숨김
  for (let i = 0; i < pageCount; i++) {
    const dot = document.createElement("button");
    dot.className = "dot" + (i === currentPage ? " is-active" : "");
    dot.setAttribute("aria-label", `${i + 1}페이지`);
    dot.addEventListener("click", () => {
      sfx.tick();
      onSelect(i);
    });
    container.appendChild(dot);
  }
}

// =========================================================
// 명언 카드 (왼쪽)
// =========================================================
const QUOTES = [
  { author: "어니스트 헤밍웨이", text: "해야 할 일은 단 하나의 진실된 문장을 쓰는 것이다.\n당신이 아는 가장 진실된 문장을 써라." },
  { author: "매튜 매커너히", text: "기억하기 위해 적은 적은 없다.\n털어버리고 가벼워지기 위해 적었다." },
  { author: "안네 프랑크", text: "종이는 사람보다 참을성이 있다." },
  { author: "플래너리 오코너", text: "나는 내가 무슨 말을 하는지 읽어보기 전까지는\n내가 무슨 생각을 하는지 모른다." },
  { author: "오스카 와일드", text: "나는 일기장 없이는 여행하지 않는다.\n기차 안에서는 늘 자극적인 읽을거리가 있어야 하니까." },
  { author: "조앤 디디온", text: "나는 내가 무엇을 생각하는지,\n무엇을 보고 있는지 알아내기 위해 쓴다." },
];
const QUOTES_PER_PAGE = 2;
let quotePage = 0;

function renderQuotes() {
  const list = $("quote-list");
  const pageCount = Math.ceil(QUOTES.length / QUOTES_PER_PAGE);
  const start = quotePage * QUOTES_PER_PAGE;

  list.innerHTML = "";
  QUOTES.slice(start, start + QUOTES_PER_PAGE).forEach((q, i) => {
    const card = document.createElement("article");
    card.className = "card card--dark";
    card.style.animationDelay = `${i * 0.08}s`;

    const meta = document.createElement("p");
    meta.className = "card__meta";
    const author = document.createElement("span");
    author.className = "card__author";
    author.textContent = q.author;
    meta.appendChild(author);

    const body = document.createElement("p");
    body.className = "card__body";
    body.textContent = `"${q.text}"`;
    body.style.whiteSpace = "pre-line"; // \n 줄바꿈 표시

    card.append(meta, body);
    list.appendChild(card);
  });

  renderDots($("quote-dots"), pageCount, quotePage, (page) => {
    quotePage = page;
    renderQuotes();
    restartQuoteTimer();
  });
}

// 20초마다 다음 명언으로 자동 넘김 (사용자가 넘기면 타이머 재시작)
let quoteTimer;
function restartQuoteTimer() {
  clearInterval(quoteTimer);
  quoteTimer = setInterval(() => {
    quotePage = (quotePage + 1) % Math.ceil(QUOTES.length / QUOTES_PER_PAGE);
    renderQuotes();
  }, 20000);
}
renderQuotes();
restartQuoteTimer();

// =========================================================
// 일기 작성 영역 요소
// =========================================================
const editorEl = document.querySelector(".editor");
const titleEl = $("diary-title");
const textEl = $("diary-text");
const saveBtn = $("save-btn");
const statusEl = $("editor-status");
const promptEl = $("writing-prompt");

// =========================================================
// 글쓰기 유도 문구 (작성 영역 위)
// =========================================================
const PROMPTS = [
  "오늘 하루, 마음에 남은 장면 하나를 적어볼까요?",
  "잘 쓰지 않아도 괜찮아요. 한 문장이면 충분해요.",
  "오늘 가장 오래 머문 생각은 무엇이었나요?",
  "누군가에게 하지 못한 말을 여기에 남겨도 좋아요.",
  "지금 들리는 소리, 보이는 풍경부터 적어보세요.",
];
const PRAISES = [
  "오늘도 한 페이지를 채웠어요. 수고했어요.",
  "잘 적어두었어요. 마음이 조금 가벼워졌길.",
  "기록 완료. 오늘의 당신이 여기에 남았어요.",
  "좋은 문장이었어요. 내일도 기다릴게요.",
];
let promptIndex = 0;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// 문구를 부드럽게 바꿈
function setPrompt(text, success = false) {
  promptEl.classList.add("is-fading");
  setTimeout(() => {
    promptEl.textContent = text;
    promptEl.classList.toggle("is-success", success);
    promptEl.classList.remove("is-fading");
  }, 300);
}

// 아무것도 쓰지 않은 채로 있으면 30초마다 다른 유도 문구를 보여줌
setInterval(() => {
  if (textEl.value.trim() === "" && !promptEl.classList.contains("is-success")) {
    promptIndex = (promptIndex + 1) % PROMPTS.length;
    setPrompt(PROMPTS[promptIndex]);
  }
}, 30000);

// =========================================================
// 일기 저장 · 불러오기
// =========================================================
let entries = store.get(KEYS.entries, []); // [{ id, title, content, createdAt, updatedAt }]
let editingId = null;                      // 기존 일기를 수정 중이면 그 id

function setStatus(text) {
  statusEl.textContent = text;
}

function persistEntries() {
  if (!store.set(KEYS.entries, entries)) {
    setStatus("저장 공간에 쓸 수 없어요 (시크릿 모드인지 확인해 주세요)");
    return false;
  }
  return true;
}

// 작성 영역을 새 글 상태로
function resetEditor() {
  editingId = null;
  titleEl.value = "";
  textEl.value = "";
  saveBtn.textContent = "Save";
  setStatus("");
  store.remove(KEYS.draft);
  renderEntries();
}

// 일기를 작성 영역으로 불러옴
function loadEntry(entry) {
  editingId = entry.id;
  titleEl.value = entry.title;
  textEl.value = entry.content;
  saveBtn.textContent = "Update";
  setStatus(`${formatDate(new Date(entry.createdAt))}의 일기를 수정 중`);
  sfx.open();
  renderEntries();
  textEl.focus();
}

// 애니메이션 클래스를 다시 붙여 재생
function replay(el, className) {
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
}

function saveEntry() {
  const content = textEl.value.trim();
  if (!content) {
    // 빈 글은 저장하지 않고 살짝 흔들어 알려줌
    replay(editorEl, "is-shake");
    sfx.error();
    setPrompt("한 글자라도 적어야 저장할 수 있어요.");
    textEl.focus();
    return;
  }

  const now = new Date().toISOString();
  const title = titleEl.value.trim() || "제목 없는 하루";

  if (editingId) {
    const entry = entries.find((e) => e.id === editingId);
    if (entry) Object.assign(entry, { title, content, updatedAt: now });
  } else {
    entries.unshift({ id: Date.now().toString(36), title, content, createdAt: now, updatedAt: now });
  }

  if (!persistEntries()) return;

  // 저장 성공 피드백
  replay(editorEl, "is-saved");
  sfx.save();
  setPrompt(pick(PRAISES), true);
  setTimeout(() => setPrompt(PROMPTS[promptIndex]), 6000);

  entryPage = 0;
  resetEditor();
}

saveBtn.addEventListener("click", saveEntry);
$("new-btn").addEventListener("click", () => {
  resetEditor();
  sfx.open();
  setPrompt(PROMPTS[promptIndex]);
  textEl.focus();
});

// Ctrl+S (Mac은 Cmd+S)로 저장
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
    e.preventDefault();
    saveEntry();
  }
});

// 작성 중인 글 임시 저장 — 새로고침해도 사라지지 않게
let draftTimer;
function saveDraft() {
  clearTimeout(draftTimer);
  draftTimer = setTimeout(() => {
    store.set(KEYS.draft, { editingId, title: titleEl.value, content: textEl.value });
  }, 400);
}
titleEl.addEventListener("input", saveDraft);
textEl.addEventListener("input", saveDraft);

// 글자를 칠 때마다 작은 타자 소리 (한글 조합 중에도 반응)
textEl.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key.length === 1 || ["Enter", "Backspace", "Process"].includes(e.key)) sfx.type();
});
titleEl.addEventListener("keydown", (e) => {
  if (!e.ctrlKey && !e.metaKey && (e.key.length === 1 || e.key === "Process")) sfx.type();
});

function restoreDraft() {
  const draft = store.get(KEYS.draft, null);
  if (!draft || (!draft.title && !draft.content)) return;
  titleEl.value = draft.title;
  textEl.value = draft.content;
  if (draft.editingId && entries.some((e) => e.id === draft.editingId)) {
    editingId = draft.editingId;
    saveBtn.textContent = "Update";
  }
  setStatus("작성 중이던 글을 불러왔어요");
}

// =========================================================
// 이전 일기 카드 (오른쪽)
// =========================================================
const ENTRIES_PER_PAGE = 3;
let entryPage = 0;

function deleteEntry(id) {
  sfx.remove();
  entries = entries.filter((e) => e.id !== id);
  persistEntries();
  if (editingId === id) resetEditor();
  const pageCount = Math.max(1, Math.ceil(entries.length / ENTRIES_PER_PAGE));
  entryPage = Math.min(entryPage, pageCount - 1);
  renderEntries();
}

function createEntryCard(entry, index) {
  const card = document.createElement("article");
  card.className = "card card--light card--entry" + (entry.id === editingId ? " is-editing" : "");
  card.style.animationDelay = `${index * 0.06}s`;
  card.tabIndex = 0;
  card.title = "클릭하면 작성 영역에서 다시 열어요";

  const meta = document.createElement("p");
  meta.className = "card__meta";
  const title = document.createElement("span");
  title.className = "card__title";
  title.textContent = entry.title;
  const date = document.createElement("span");
  date.className = "card__date";
  date.textContent = formatDate(new Date(entry.createdAt));
  meta.append(title, date);

  const body = document.createElement("p");
  body.className = "card__body card__body--clamp";
  body.textContent = entry.content;

  // 삭제 버튼: 한 번 누르면 "삭제?"로 바뀌고, 2.5초 안에 한 번 더 누르면 삭제
  const del = document.createElement("button");
  del.className = "card__delete";
  del.textContent = "×";
  del.setAttribute("aria-label", "이 일기 삭제");
  del.addEventListener("click", (e) => {
    e.stopPropagation();
    if (del.classList.contains("is-confirm")) {
      deleteEntry(entry.id);
    } else {
      del.classList.add("is-confirm");
      del.textContent = "삭제?";
      setTimeout(() => {
        del.classList.remove("is-confirm");
        del.textContent = "×";
      }, 2500);
    }
  });

  card.append(del, meta, body);
  card.addEventListener("click", () => loadEntry(entry));
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter") loadEntry(entry);
  });
  return card;
}

function renderEntries() {
  const list = $("entry-list");
  list.innerHTML = "";

  if (entries.length === 0) {
    const empty = document.createElement("article");
    empty.className = "card card--empty";
    empty.textContent = "아직 저장된 일기가 없어요.\n첫 페이지를 채워보세요.";
    empty.style.whiteSpace = "pre-line";
    list.appendChild(empty);
    $("entry-dots").innerHTML = "";
    return;
  }

  const pageCount = Math.ceil(entries.length / ENTRIES_PER_PAGE);
  const start = entryPage * ENTRIES_PER_PAGE;
  entries.slice(start, start + ENTRIES_PER_PAGE).forEach((entry, i) => {
    list.appendChild(createEntryCard(entry, i));
  });

  renderDots($("entry-dots"), pageCount, entryPage, (page) => {
    entryPage = page;
    renderEntries();
  });
}

// =========================================================
// txt 다운로드 / 업로드
// 형식: 1줄 "# 제목", 2줄 "날짜", 빈 줄, 본문
// =========================================================
$("download-btn").addEventListener("click", () => {
  const content = textEl.value;
  if (!content.trim()) {
    setPrompt("내려받을 내용이 아직 없어요.");
    return;
  }
  const title = titleEl.value.trim() || "제목 없는 하루";
  const entry = editingId && entries.find((e) => e.id === editingId);
  const date = entry ? new Date(entry.createdAt) : new Date();

  const text = `# ${title}\n${formatDate(date)}\n\n${content}\n`;
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  // 파일명에 쓸 수 없는 문자는 _로 바꿈
  const safeTitle = title.replace(/[\\/:*?"<>|]/g, "_");
  a.download = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}_${safeTitle}.txt`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  setStatus("txt 파일로 내려받았어요");
  sfx.open();
});

$("upload-input").addEventListener("change", (e) => {
  const file = e.target.files[0];
  e.target.value = ""; // 같은 파일을 다시 고를 수 있게 초기화
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    const lines = String(reader.result).replace(/^﻿/, "").replace(/\r\n/g, "\n").split("\n");
    let title = file.name.replace(/\.txt$/i, "");
    let body = lines;

    // 이 앱에서 내려받은 형식이면 제목/날짜 줄을 분리
    if (lines[0] && lines[0].startsWith("# ")) {
      title = lines[0].slice(2).trim();
      body = lines.slice(1);
      if (body[0] && /^\d{4}\. \d{2}\. \d{2}$/.test(body[0].trim())) body = body.slice(1);
      if (body[0] === "") body = body.slice(1);
    }

    // 불러온 글은 새 일기로 작성 영역에 넣음 (저장은 사용자가 Save로)
    editingId = null;
    saveBtn.textContent = "Save";
    titleEl.value = title;
    textEl.value = body.join("\n").trimEnd();
    setStatus(`"${file.name}"을 불러왔어요. Save를 눌러 저장하세요`);
    sfx.open();
    saveDraft();
    renderEntries();
  };
  reader.onerror = () => setStatus("파일을 읽지 못했어요");
  reader.readAsText(file, "utf-8");
});

// =========================================================
// 배경 영상 (Background 화면)
// YouTube → IFrame Player API / 그 외 직접 링크(mp4, webm) → <video>
// 두 방식을 같은 함수(play, pause, seek, setVolume ...)로 감싸서
// 아래 UI 코드는 어느 쪽인지 신경 쓰지 않도록 함
// =========================================================
const videoEl = $("bg-video");
const playBtn = $("play-btn");
const progressBar = $("progress-bar");
const urlInput = $("url-input");
const urlMessage = $("url-message");
const lightingEl = $("lighting");
const soundEl = $("sound");
const effectsEl = $("effects");

const URL_HINT = "YouTube 또는 mp4 링크를 붙여넣고 Enter를 누르세요.";
let settings = Object.assign({ url: "", lighting: 70, sound: 50, effects: 60 }, store.get(KEYS.settings, {}));
let activeBackend = null;  // 현재 재생 중인 방식 (html5Backend 또는 youtubeBackend)
let soundUnlocked = false; // 브라우저 자동재생 정책: 첫 클릭 전에는 음소거로만 재생 가능

function saveSettings() {
  store.set(KEYS.settings, settings);
}

function showUrlMessage(text, isError = false) {
  urlMessage.textContent = text;
  urlMessage.style.color = isError ? "var(--accent-red)" : "";
}

// ---------- YouTube 주소에서 영상 ID 꺼내기 ----------
function getYouTubeId(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtu.be") return u.pathname.slice(1, 12) || null;
    if (host === "youtube.com" || host === "music.youtube.com" || host === "youtube-nocookie.com") {
      if (u.searchParams.get("v")) return u.searchParams.get("v");
      const m = u.pathname.match(/^\/(?:shorts|embed|live|v)\/([\w-]{11})/);
      return m ? m[1] : null;
    }
  } catch { /* 잘못된 주소 */ }
  return null;
}

// ---------- 방식 1: HTML5 <video> ----------
const html5Backend = {
  load(url) {
    videoEl.classList.remove("is-hidden");
    videoEl.src = url;
    videoEl.muted = !soundUnlocked || settings.sound == 0;
    videoEl.volume = settings.sound / 100;
    videoEl.play().catch(() => {}); // 자동재생이 막혀도 재생 버튼으로 시작 가능
  },
  unload() {
    videoEl.pause();
    videoEl.removeAttribute("src");
    videoEl.load();
    videoEl.classList.add("is-hidden");
  },
  play() { videoEl.play().catch(() => {}); },
  pause() { videoEl.pause(); },
  isPlaying() { return !videoEl.paused && !videoEl.ended; },
  getTime() { return videoEl.currentTime || 0; },
  getDuration() { return Number.isFinite(videoEl.duration) ? videoEl.duration : 0; },
  seek(sec) { videoEl.currentTime = sec; },
  setVolume(v, muted) { videoEl.volume = v / 100; videoEl.muted = muted; },
};

videoEl.addEventListener("play", updatePlayButton);
videoEl.addEventListener("pause", updatePlayButton);
videoEl.addEventListener("loadeddata", () => {
  if (activeBackend === html5Backend) showUrlMessage("배경 영상을 바꿨어요.");
});
videoEl.addEventListener("error", () => {
  if (activeBackend !== html5Backend || !videoEl.getAttribute("src")) return;
  showUrlMessage("영상을 불러오지 못했어요. mp4/webm 직접 링크인지 확인해 주세요.", true);
  clearBackground();
});

// ---------- 방식 2: YouTube IFrame Player API ----------
let ytPlayer = null;
let ytApiPromise = null;

// YouTube API 스크립트는 처음 필요할 때 한 번만 불러옴
function loadYouTubeApi() {
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise((resolve, reject) => {
    if (window.YT && window.YT.Player) return resolve();
    window.onYouTubeIframeAPIReady = resolve;
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.onerror = () => {
      ytApiPromise = null; // 다음에 다시 시도할 수 있게
      reject(new Error("YouTube API를 불러오지 못했어요."));
    };
    document.head.appendChild(s);
  });
  return ytApiPromise;
}

function ytFrame() {
  // YT.Player는 #bg-youtube div를 같은 id의 iframe으로 바꿔 끼움
  return $("bg-youtube");
}

const youtubeBackend = {
  async load(url) {
    const id = getYouTubeId(url);
    await loadYouTubeApi();
    ytFrame().classList.remove("is-hidden");

    if (ytPlayer) {
      ytPlayer.loadVideoById(id);
      this.setVolume(settings.sound, !soundUnlocked || settings.sound == 0);
      return;
    }
    await new Promise((resolve) => {
      ytPlayer = new YT.Player("bg-youtube", {
        videoId: id,
        playerVars: {
          autoplay: 1, mute: 1, controls: 0, disablekb: 1,
          playsinline: 1, rel: 0, iv_load_policy: 3, fs: 0,
        },
        events: {
          onReady: () => {
            youtubeBackend.setVolume(settings.sound, !soundUnlocked || settings.sound == 0);
            ytPlayer.playVideo();
            resolve();
          },
          onStateChange: (e) => {
            if (e.data === YT.PlayerState.ENDED) { // 끝나면 처음부터 반복
              ytPlayer.seekTo(0);
              ytPlayer.playVideo();
            }
            if (e.data === YT.PlayerState.PLAYING && activeBackend === youtubeBackend) {
              showUrlMessage("배경 영상을 바꿨어요.");
            }
            updatePlayButton();
          },
          onError: (e) => {
            const reasons = {
              2: "주소의 영상 ID가 올바르지 않아요.",
              100: "영상을 찾을 수 없어요 (삭제되었거나 비공개).",
              101: "영상 주인이 다른 사이트에서의 재생을 막아두었어요.",
              150: "영상 주인이 다른 사이트에서의 재생을 막아두었어요.",
              153: "로컬 파일로 열면 YouTube가 재생되지 않아요. 로컬 서버나 배포 주소에서 열어주세요.",
            };
            showUrlMessage(reasons[e.data] || `YouTube 재생 오류 (${e.data})`, true);
            clearBackground();
          },
        },
      });
    });
  },
  unload() {
    if (ytPlayer && ytPlayer.stopVideo) ytPlayer.stopVideo();
    ytFrame().classList.add("is-hidden");
  },
  play() { ytPlayer && ytPlayer.playVideo(); },
  pause() { ytPlayer && ytPlayer.pauseVideo(); },
  isPlaying() { return !!ytPlayer && ytPlayer.getPlayerState?.() === 1; },
  getTime() { return ytPlayer?.getCurrentTime?.() || 0; },
  getDuration() { return ytPlayer?.getDuration?.() || 0; },
  seek(sec) { ytPlayer && ytPlayer.seekTo(sec, true); },
  setVolume(v, muted) {
    if (!ytPlayer?.setVolume) return;
    ytPlayer.setVolume(v);
    muted ? ytPlayer.mute() : ytPlayer.unMute();
  },
};

// ---------- 배경 바꾸기 ----------
function clearBackground() {
  if (activeBackend) activeBackend.unload();
  activeBackend = null;
  updatePlayButton();
  updateProgress();
}

async function setBackground(url, { save = true } = {}) {
  url = url.trim();
  if (!url) {
    showUrlMessage(URL_HINT);
    return;
  }

  // 주소 형식 검사
  let parsed;
  try { parsed = new URL(url); } catch { parsed = null; }
  if (!parsed || !/^https?:$/.test(parsed.protocol)) {
    showUrlMessage("http:// 또는 https://로 시작하는 주소를 넣어주세요.", true);
    return;
  }
  // https 페이지에서는 http 영상이 차단됨 (mixed content)
  if (location.protocol === "https:" && parsed.protocol === "http:") {
    showUrlMessage("https:// 주소만 쓸 수 있어요. (http 영상은 브라우저가 막아요)", true);
    return;
  }

  const isYouTube = !!getYouTubeId(url);
  if (isYouTube && location.protocol === "file:") {
    showUrlMessage("파일을 더블클릭해서 열면 YouTube가 재생되지 않을 수 있어요. 로컬 서버나 배포 주소에서 열어주세요.", true);
    // 그래도 시도는 해 봄
  } else {
    showUrlMessage("영상을 불러오는 중…");
  }

  const next = isYouTube ? youtubeBackend : html5Backend;
  if (activeBackend && activeBackend !== next) activeBackend.unload();
  activeBackend = next;

  try {
    await next.load(url);
  } catch (err) {
    showUrlMessage(err.message + " 인터넷 연결을 확인해 주세요.", true);
    clearBackground();
    return;
  }

  if (save) {
    settings.url = url;
    saveSettings();
  }
  updatePlayButton();
}

$("url-form").addEventListener("submit", (e) => {
  e.preventDefault();
  setBackground(urlInput.value);
});

// ---------- 재생/정지 버튼 ----------
function updatePlayButton() {
  const playing = !!activeBackend && activeBackend.isPlaying();
  playBtn.classList.toggle("is-playing", playing);
  playBtn.setAttribute("aria-label", playing ? "일시정지" : "재생");
}

playBtn.addEventListener("click", () => {
  if (!activeBackend) {
    showUrlMessage("먼저 배경으로 쓸 영상 주소를 넣어주세요.", true);
    urlInput.focus();
    return;
  }
  activeBackend.isPlaying() ? activeBackend.pause() : activeBackend.play();
  setTimeout(updatePlayButton, 150); // YouTube는 상태 반영이 조금 늦음
});

// ---------- 진행 바 ----------
function formatTime(sec) {
  sec = Math.floor(sec);
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

let isSeeking = false; // 사용자가 진행 바를 끄는 중에는 자동 갱신을 멈춤

function updateProgress() {
  const duration = activeBackend ? activeBackend.getDuration() : 0;
  const current = activeBackend ? activeBackend.getTime() : 0;
  $("time-total").textContent = duration ? formatTime(duration) : (activeBackend ? "LIVE" : "0:00");
  if (!isSeeking) {
    $("time-current").textContent = formatTime(current);
    progressBar.value = duration ? (current / duration) * 100 : 0;
  }
  // 진행된 부분을 흰색으로 채워 보이게
  progressBar.style.background =
    `linear-gradient(to right, #fff ${progressBar.value}%, #777 ${progressBar.value}%)`;
}
setInterval(() => {
  updateProgress();
  updatePlayButton();
}, 250);

progressBar.addEventListener("input", () => {
  isSeeking = true;
  const duration = activeBackend ? activeBackend.getDuration() : 0;
  $("time-current").textContent = formatTime((progressBar.value / 100) * duration);
});
progressBar.addEventListener("change", () => {
  const duration = activeBackend ? activeBackend.getDuration() : 0;
  if (duration) activeBackend.seek((progressBar.value / 100) * duration);
  isSeeking = false;
});

// ---------- 밝기 · 음량 ----------
function applyLighting() {
  // 밝기 100 → 막 투명, 밝기 0 → 막 거의 검정
  $("bg-dim").style.opacity = ((100 - lightingEl.value) / 100) * 0.9;
}

function applySound() {
  const v = Number(soundEl.value);
  if (activeBackend) activeBackend.setVolume(v, !soundUnlocked || v === 0);
}

lightingEl.addEventListener("input", () => {
  applyLighting();
  settings.lighting = Number(lightingEl.value);
  saveSettings();
});
soundEl.addEventListener("input", () => {
  soundUnlocked = true; // 슬라이더를 만졌다면 소리를 원한다는 뜻
  settings.sound = Number(soundEl.value);
  applySound();
  saveSettings();
});

effectsEl.addEventListener("input", () => {
  settings.effects = Number(effectsEl.value);
  sfx.setVolume(settings.effects / 100);
  saveSettings();
});
effectsEl.addEventListener("change", () => sfx.open()); // 놓았을 때 크기 미리 듣기

// 페이지 어디든 처음 클릭하거나 키를 누르면 그때부터 소리를 켬
function unlockSound() {
  sfx.unlock();
  if (soundUnlocked) return;
  soundUnlocked = true;
  applySound();
}
document.addEventListener("pointerdown", unlockSound, { once: true });
document.addEventListener("keydown", unlockSound, { once: true });

// ---------- 저장된 배경 설정 복원 ----------
function restoreBackground() {
  lightingEl.value = settings.lighting;
  soundEl.value = settings.sound;
  effectsEl.value = settings.effects;
  sfx.setVolume(settings.effects / 100);
  applyLighting();
  videoEl.classList.add("is-hidden");
  if (settings.url) {
    urlInput.value = settings.url;
    setBackground(settings.url, { save: false });
  } else {
    showUrlMessage(URL_HINT);
  }
}

// ---------- 시작 ----------
restoreDraft();
renderEntries();
restoreBackground();

// =========================================================
// 디지털 일기장 — 동작 스크립트
// Writing: 왼쪽 위 작성 칸(제목·내용), +(새로 쓰기), Posts(일기 목록), Save,
//          명언(화면이 어두워지며 가운데에), 게이지·별(최대 5개), 별 개수에 따른 글쓰기 제한
// Background: 배경 영상(YouTube/mp4) 재생·정지·탐색·밝기·음량·효과음, 영상 조작 모드
// 저장: 브라우저 localStorage (일기, 작성 중인 글, 배경 설정, 게이지·별)
// =========================================================

// ---------- 공통 유틸 ----------
const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, "0");

function formatDate(date) {
  return `${date.getFullYear()}. ${pad(date.getMonth() + 1)}. ${pad(date.getDate())}`;
}

// ---------- 언어 (한국어 ↔ English) ----------
// 처음 접속: 브라우저 언어를 따름(한국어 브라우저 → 한국어, 그 밖 → 영어).
// Ctrl+L 로 바꾸면 기억해 두고, 다음 접속부터는 마지막으로 고른 언어로 시작.
const LANG_KEY = "diary.lang";
function loadLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === "ko" || saved === "en") return saved;
  } catch {}
  return /^ko\b/i.test(navigator.language || "") ? "ko" : "en";
}
let LANG = loadLang();
const STR = {
  ko: {
    doc_title: "디지털 일기장",
    title_aria: "제목", text_aria: "내용", save_title: "저장 (Ctrl+S)", save_aria: "저장",
    badge_count: "글자 수", badge_grammar: "문법 오류 개수",
    posts_btn: "일기 목록", gauge_label: "일기 작성량", points: "포인트",
    progress_aria: "재생 위치", play: "재생", pause: "일시정지",
    url_ph: "배경으로 띄울 영상의 URL을 입력해 주십시오",
    video_mode_btn: "영상 건너뛰기", video_mode_title: "UI를 숨기고 유튜브 화면을 직접 누를 수 있게 합니다",
    video_mode_hint: "광고가 나오면 눌러서 '건너뛰기'를 직접 눌러 주십시오.",
    slider_lighting: "화면 밝기", slider_sound: "음량", slider_effects: "효과음",
    credit_maker: "제작자: 김형석 (20231020)",
    video_exit: "돌아가기", video_exit_title: "Esc 키로도 돌아갈 수 있습니다",
    stars_label: "별 {n}개{max}", stars_max: " (최대)",
    title_ph: "제목", title_locked_ph: "(오늘 날짜로 자동 배정됨. 수정 불가.)",
    reason_chars: "글자 수가 부족합니다 ({n}/{min})", reason_bad: "욕설이나 비속어가 있습니다",
    reason_grammar: "맞춤법 오류가 {n}개 있습니다", cant_save: "저장할 수 없습니다: {r}",
    storage_fail: "저장 공간에 쓸 수 없습니다 (시크릿 모드인지 확인해 주십시오)",
    editing: "{d}의 일기를 수정 중", need_text: "한 글자라도 적어야 저장할 수 있습니다.",
    untitled: "제목 없는 하루", saved: "저장했습니다.", draft_loaded: "작성 중이던 글을 불러왔습니다",
    card_title: "클릭하면 작성 칸에서 다시 엽니다", del_aria: "이 일기 삭제", del_confirm: "정말 삭제하시겠습니까?",
    posts_empty: "아직 저장된 일기가 없습니다.\n첫 페이지를 채워 주십시오.",
    url_hint: "YouTube 또는 mp4 링크를 붙여넣고 Enter를 눌러 주십시오.",
    url_last: "지난번 배경 주소입니다. Enter를 누르면 다시 재생합니다.",
    url_changed: "배경 영상을 바꿨습니다.",
    url_load_fail: "영상을 불러오지 못했습니다. mp4/webm 직접 링크인지 확인해 주십시오.",
    yt_api_fail: "YouTube API를 불러오지 못했습니다. 인터넷 연결을 확인해 주십시오.",
    yt_bad_id: "주소의 영상 ID가 올바르지 않습니다.",
    yt_not_found: "영상을 찾을 수 없습니다 (삭제되었거나 비공개).",
    yt_blocked: "영상 주인이 다른 사이트에서의 재생을 막아 두었습니다.",
    yt_local: "로컬 파일로 열면 YouTube가 재생되지 않습니다. 로컬 서버나 배포 주소에서 열어 주십시오.",
    yt_error: "YouTube 재생 오류 ({code})",
    url_need_http: "http:// 또는 https://로 시작하는 주소를 넣어 주십시오.",
    url_https_only: "https:// 주소만 쓸 수 있습니다. (http 영상은 브라우저가 막습니다)",
    url_file: "파일을 더블클릭해서 열면 YouTube가 재생되지 않을 수 있습니다. 로컬 서버나 배포 주소에서 열어 주십시오.",
    url_loading: "영상을 불러오는 중…",
    url_need_video: "먼저 배경으로 쓸 영상 주소를 넣어 주십시오.",
    need_video_first: "먼저 배경 영상을 틀어 주십시오.",
  },
  en: {
    doc_title: "Digital Diary",
    title_aria: "Title", text_aria: "Body", save_title: "Save (Ctrl+S)", save_aria: "Save",
    badge_count: "Characters", badge_grammar: "Spelling errors",
    posts_btn: "Diary list", gauge_label: "Diary amount", points: "points",
    progress_aria: "Playback position", play: "Play", pause: "Pause",
    url_ph: "Enter the URL of a video to use as the background",
    video_mode_btn: "Skip Video", video_mode_title: "Hides the UI so you can click the YouTube player directly",
    video_mode_hint: "When an ad plays, press this and click ‘Skip’ yourself.",
    slider_lighting: "Brightness", slider_sound: "Volume", slider_effects: "Sound effects",
    credit_maker: "Created by: Kim Hyeongseok (20231020)",
    video_exit: "Back", video_exit_title: "You can also press Esc to go back.",
    stars_label: "{n} stars{max}", stars_max: " (max)",
    title_ph: "Title", title_locked_ph: "(Set to today’s date automatically. Cannot be edited.)",
    reason_chars: "Not enough characters ({n}/{min})", reason_bad: "Contains swear words or slang",
    reason_grammar: "{n} spelling error(s)", cant_save: "Cannot save: {r}",
    storage_fail: "Cannot write to storage (check whether this is a private window)",
    editing: "Editing the diary from {d}", need_text: "Write at least one character to save.",
    untitled: "An untitled day", saved: "Saved.", draft_loaded: "Loaded the entry you were writing",
    card_title: "Click to open it again in the writing box", del_aria: "Delete this entry", del_confirm: "Delete this entry?",
    posts_empty: "No saved entries yet.\nPlease fill in the first page.",
    url_hint: "Paste a YouTube or mp4 link and press Enter.",
    url_last: "This is your last background address. Press Enter to play it again.",
    url_changed: "Background video changed.",
    url_load_fail: "Could not load the video. Please check that it is a direct mp4/webm link.",
    yt_api_fail: "Could not load the YouTube API. Please check your internet connection.",
    yt_bad_id: "The video ID in the address is not valid.",
    yt_not_found: "Video not found (deleted or private).",
    yt_blocked: "The owner of this video does not allow playback on other sites.",
    yt_local: "YouTube does not play when opened as a local file. Please open it from a local server or the deployed address.",
    yt_error: "YouTube playback error ({code})",
    url_need_http: "Please enter an address starting with http:// or https://.",
    url_https_only: "Only https:// addresses can be used. (Browsers block http videos.)",
    url_file: "YouTube may not play when the file is opened by double-clicking. Please open it from a local server or the deployed address.",
    url_loading: "Loading the video…",
    url_need_video: "Please enter the address of a background video first.",
    need_video_first: "Please play a background video first.",
  },
};
function t(key, vars = {}) {
  const s = (STR[LANG] && STR[LANG][key]) ?? STR.ko[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : `{${k}}`));
}
// HTML 안의 고정 문구: data-i18n="키" (글자), data-i18n-attr="속성:키;속성:키"
function applyStaticLanguage() {
  document.documentElement.lang = LANG;
  document.title = t("doc_title");
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-attr]").forEach((el) => {
    el.dataset.i18nAttr.split(";").forEach((pair) => {
      const [attr, key] = pair.split(":");
      if (attr && key) el.setAttribute(attr.trim(), t(key.trim()));
    });
  });
}
applyStaticLanguage();
// 언어가 바뀌면 다시 그릴 것들 (각 기능이 등록)
const languageHooks = [];
function onLanguageChange(fn) { languageHooks.push(fn); }
function toggleLanguage() {
  LANG = LANG === "ko" ? "en" : "ko";
  try { localStorage.setItem(LANG_KEY, LANG); } catch {}
  applyStaticLanguage();
  languageHooks.forEach((fn) => { try { fn(); } catch (err) { console.error(err); } });
}
// Ctrl+L: 언어 바꾸기 (브라우저 주소창으로 가는 기본 동작은 막음)
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.code === "KeyL" || e.key.toLowerCase() === "l")) {
    e.preventDefault();
    toggleLanguage();
  }
}, true);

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
  progress: "diary.progress", // 게이지 포인트, 별 개수
};

// =========================================================
// 효과음
// - 버튼/카드 클릭, 저장, 탭 전환, 삭제·오류, 명언 갱신: 레인월드 UI 효과음 (assets/sfx)
//   Sound effects: Rain World © Videocult — 과제용 비상업적 사용, 출처 표기
// - 타자 소리: Web Audio API로 직접 합성 (짧고 빨라야 해서)
// 사용: sfx.click() / sfx.save() / sfx.tab() / sfx.error() / sfx.remove() / sfx.quote() / sfx.type()
// =========================================================
const sfx = (() => {
  const SAMPLES = {
    click1: "assets/sfx/click1.mp3", // UIWood1
    click2: "assets/sfx/click2.mp3", // UIWood2
    click3: "assets/sfx/click3.mp3", // UIWood3
    click4: "assets/sfx/click4.mp3", // UIWood4
    click5: "assets/sfx/click5.mp3", // UIWood5
    save: "assets/sfx/save.mp3",     // UIArp
    tab: "assets/sfx/tab.mp3",       // UIPitch1
    quote: "assets/sfx/quote.mp3",   // UIPitch2
    error: "assets/sfx/error.mp3",   // UIMetal3
  };
  const rawData = {};  // 내려받은 원본 데이터 (ArrayBuffer)
  const buffers = {};  // 재생 가능한 형태로 풀어둔 소리 (AudioBuffer)

  let ctx = null;
  let master = null;
  let volume = 0.6; // 0~1, Effects 슬라이더로 조절

  // 페이지가 열리면 소리 파일을 미리 받아 둠 (첫 클릭 때 지연이 없도록)
  // file://로 열면 fetch가 막힐 수 있음 → 그때는 아래 fallbackPlay로 재생
  Object.entries(SAMPLES).forEach(([name, url]) => {
    fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
      .then((data) => {
        rawData[name] = data;
        if (ctx) decode(name);
      })
      .catch(() => {});
  });

  function decode(name) {
    const data = rawData[name];
    if (!data || buffers[name]) return;
    delete rawData[name];
    ctx.decodeAudioData(data).then((buf) => (buffers[name] = buf)).catch(() => {});
  }

  // AudioContext는 사용자가 처음 클릭/입력한 뒤에만 소리를 낼 수 있음
  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = volume;
      master.connect(ctx.destination);
      Object.keys(rawData).forEach(decode);
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function fallbackPlay(name, gain) {
    const audio = new Audio(SAMPLES[name]);
    audio.volume = Math.min(1, volume * gain);
    audio.play().catch(() => {});
  }

  // 소리 파일 재생 (rate: 재생 속도 — 살짝 바꾸면 매번 미묘하게 다르게 들림)
  function sample(name, { gain = 1, rate = 1 } = {}) {
    if (volume === 0) return;
    if (!ensure()) return fallbackPlay(name, gain);
    const buf = buffers[name];
    if (!buf) return fallbackPlay(name, gain);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(g).connect(master);
    src.start();
  }

  // 타자 소리: 필터를 거친 아주 짧은 잡음 + 낮은 '톡'
  function typeTick() {
    if (!ensure() || volume === 0) return;
    const t = ctx.currentTime;
    const duration = 0.045;
    const len = Math.ceil(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1500 + Math.random() * 1200;
    filter.Q.value = 1.8;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(0.22, t + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    noise.connect(filter).connect(env).connect(master);
    noise.start(t);

    const thump = ctx.createOscillator();
    const tEnv = ctx.createGain();
    thump.frequency.setValueAtTime(320 + Math.random() * 60, t);
    thump.frequency.exponentialRampToValueAtTime(140, t + 0.05);
    tEnv.gain.setValueAtTime(0.12, t);
    tEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    thump.connect(tEnv).connect(master);
    thump.start(t);
    thump.stop(t + 0.08);
  }

  let lastType = 0;
  let lastClick = 0;
  return {
    unlock: ensure,
    setVolume(v) {
      volume = Math.max(0, Math.min(1, v));
      if (master) master.gain.value = volume;
    },
    // 버튼·카드 클릭: Wood 1~5 중 무작위
    click() {
      const now = performance.now();
      if (now - lastClick < 60) return; // 한 번의 동작에 두 번 울리지 않게
      lastClick = now;
      sample(`click${1 + Math.floor(Math.random() * 5)}`, { gain: 0.8, rate: 0.97 + Math.random() * 0.06 });
    },
    save() { sample("save", { gain: 0.9 }); },
    tab() { sample("tab", { gain: 0.7 }); },
    quote() { sample("quote", { gain: 0.45 }); }, // 글 쓰는 중에 울리므로 작게
    error() { sample("error", { gain: 0.9 }); },
    remove() { sample("error", { gain: 0.9, rate: 0.85 }); },
    // 키 입력 (너무 잦으면 건너뜀)
    type() {
      const now = performance.now();
      if (now - lastType < 40) return;
      lastType = now;
      typeTick();
    },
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
    if (target === "writing") requestAnimationFrame(autosize);
    else closePosts();
    idle.reset(); // Background 탭은 '다른 페이지'로 치지 않음 → 멈춤 시간 처음부터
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
// Writing 화면 — 요소
// =========================================================
const titleEl = $("diary-title");
const textEl = $("diary-text");
const saveBtn = $("save-btn");
const statusEl = $("editor-status");      // 화면 낭독기용 안내 (화면에는 안 보임)
const composeEl = document.querySelector(".compose");

function setStatus(text) {
  statusEl.textContent = text;
}

// 애니메이션 클래스를 다시 붙여 처음부터 재생
function replay(el, className) {
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
}

// =========================================================
// 작성 칸: 글자를 꾸밀 수 있는 편집 칸 (contenteditable)
// textarea는 단어마다 색·굵기를 바꿀 수 없어서, 별 3개(욕설: 빨강·굵게)와
// 별 4개(문법 오류: 회색·기울임)를 보여주려고 편집 칸으로 바꿈.
// 다른 코드는 예전처럼 titleEl.value / textEl.value 로 글을 읽고 씀.
// =========================================================
let STARS = 0; // 지금 별 개수 (gauge가 갱신). 제한 규칙이 참고함

function makeEditor(el, { singleLine = false, maxLength = Infinity, decorate = () => [] } = {}) {
  // 일반 글자만 붙여 넣기·입력되게 (지원하지 않는 브라우저는 true로)
  el.contentEditable = "plaintext-only";
  if (el.contentEditable !== "plaintext-only") el.contentEditable = "true";

  let composing = false;   // 한글을 조합하는 중에는 다시 그리지 않음 (입력이 끊기지 않게)
  let lastHTML = null;

  // 편집 칸 안의 글: 글자 노드는 그대로, <br>은 줄바꿈.
  // 여러 줄 칸은 맨 끝에 '커서 자리용 줄바꿈' 하나를 항상 붙여 그리므로, 읽을 때 하나를 뺌
  function readText() {
    let out = "";
    const walk = (node) => {
      for (const child of node.childNodes) {
        if (child.nodeType === Node.TEXT_NODE) out += child.data;
        else if (child.nodeName === "BR") out += "\n";
        else if (child.nodeName === "DIV" || child.nodeName === "P") {
          if (out && !out.endsWith("\n")) out += "\n";
          walk(child);
        } else walk(child);
      }
    };
    walk(el);
    out = out.replace(/\u00a0/g, " ");
    if (!singleLine && out.endsWith("\n")) out = out.slice(0, -1);
    return out;
  }

  // 커서 위치를 '글자 몇 번째'로 저장했다가 다시 그린 뒤 되돌림
  function caretOffset() {
    const sel = window.getSelection();
    if (!sel.rangeCount || !el.contains(sel.focusNode)) return null;
    const r = document.createRange();
    r.selectNodeContents(el);
    r.setEnd(sel.focusNode, sel.focusOffset);
    const frag = r.cloneContents();
    const tmp = document.createElement("div");
    tmp.appendChild(frag);
    let n = 0;
    tmp.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
    n = tmp.textContent.length;
    return n;
  }
  function setCaret(offset) {
    if (offset === null) return;
    let left = offset;
    const sel = window.getSelection();
    const range = document.createRange();
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (left <= node.data.length) {
        range.setStart(node, left);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
        return;
      }
      left -= node.data.length;
    }
    range.selectNodeContents(el);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);
  }

  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  function toHTML(text) {
    const marks = decorate(text); // [{ start, end, cls }] 겹치지 않게 정렬된 구간
    let html = "";
    let pos = 0;
    for (const m of marks) {
      if (m.start < pos) continue;
      html += esc(text.slice(pos, m.start));
      html += `<span class="${m.cls}">${esc(text.slice(m.start, m.end))}</span>`;
      pos = m.end;
    }
    html += esc(text.slice(pos));
    // 여러 줄 칸: 커서 자리용 줄바꿈 (마지막 빈 줄도 보이게, 브라우저가 따로 줄을 덧붙이지 않게)
    if (text !== "" && !singleLine) html += "\n";
    return html;
  }

  function render(textArg) {
    if (composing) return;
    let text = textArg !== undefined ? textArg : readText();
    if (singleLine) text = text.replace(/\n/g, " ");
    if ([...text].length > maxLength) text = [...text].slice(0, maxLength).join("");
    const html = toHTML(text);
    if (html === lastHTML && textArg === undefined) return;
    const focused = document.activeElement === el;
    const caret = focused ? caretOffset() : null;
    el.innerHTML = html;
    lastHTML = html;
    if (focused) setCaret(caret);
  }

  el.addEventListener("compositionstart", () => (composing = true));
  // 조합이 끝나면 바로 다음 글자의 조합이 이어서 시작될 수 있어서(Windows 한글 입력기),
  // 한 박자 늦게 '조합 중이 아닐 때만' 다시 그림
  el.addEventListener("compositionend", () => {
    composing = false;
    setTimeout(() => {
      if (composing) return;
      render();
      el.dispatchEvent(new Event("input")); // 글자 수·저장 등 다른 처리도 갱신
    }, 0);
  });
  el.addEventListener("input", (e) => {
    if (e.isComposing) return;
    composing = false; // 조합 끝 신호를 놓쳤어도 여기서 풀림
    render();
  });
  // 안전장치: 키를 뗐을 때·칸을 떠날 때도 조합 중이 아니면 다시 그림
  el.addEventListener("keyup", (e) => {
    if (e.isComposing) return;
    composing = false;
    render();
  });
  el.addEventListener("blur", () => {
    composing = false;
    render();
  });
  // 붙여 넣기는 꾸밈 없는 글자만
  el.addEventListener("paste", (e) => {
    e.preventDefault();
    const t = (e.clipboardData || window.clipboardData).getData("text/plain");
    document.execCommand("insertText", false, singleLine ? t.replace(/\s*\n\s*/g, " ") : t);
  });
  // 줄바꿈은 <div>가 아니라 글자 \n으로 (plaintext-only가 안 되는 브라우저 대비)
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !singleLine && !e.isComposing && el.contentEditable === "true") {
      e.preventDefault();
      document.execCommand("insertText", false, "\n");
    }
  });

  Object.defineProperty(el, "value", {
    get: () => readText(),
    set: (v) => render(String(v ?? "")),
  });
  return { render };
}

// =========================================================
// 별에 따른 글쓰기 제한
//  ★1 화면 중앙 하단에 명언이 항상 떠 있음
//  ★2 본문이 최소 글자 수(공백 제외 500자)를 넘어야 저장
//  ★3 제목·본문에 욕설·비속어가 있으면 저장 거부 (해당 글자: 빨강·굵게)
//  ★4 본문에 문법(맞춤법) 오류가 0개여야 저장 (해당 글자: 회색·기울임)
//  ★5 제목 작성 불가(빨간 칸), 저장하면 제목은 오늘 날짜
//  (별이 늘수록 제한이 쌓임)
// =========================================================
const MIN_CHARS = 500;

// ---------- 욕설·비속어 (★3) ----------
// 목록: npm "badwords-ko" (MIT, © Michael Price) — 일반 글에서 오감지되는 몇 단어는 뺌
const PROFANITY_EXCLUDE = new Set(["앰", "덬", "🚬"]);
// 목록에 없던 흔한 욕설·초성 욕설·영어 욕설·영문 자판으로 친 욕설(tlqkf=시발) 보강
const PROFANITY_EXTRA = [
  "ㅅㅂ", "ㅂㅅ", "ㅄ", "ㅆㅂ", "ㅈㄹ", "ㄲㅈ", "ㄷㅊ", "ㅈㄴ", "ㅁㅊ", "ㅅㄲ",
  "씹", "시바", "씨바", "씨팔", "시팔", "씨빨", "시빨", "씨벌", "시벌", "십팔", "썅", "쌍년", "쌍놈",
  "미친", "미친놈", "미친년", "새끼", "개새", "개색기", "개색히", "등신", "병신", "븅신", "빙신",
  "꺼져", "닥쳐", "닥치라", "엿먹", "엿이나", "니미", "느금", "니애미", "니엄마", "지랄", "존나", "졸라",
  "fuck", "shit", "bitch", "asshole", "bastard", "damn", "motherfucker", "wtf", "stfu",
  "tlqkf", "qudtls", "wlfkf", "whssk", "tlqk", "ssibal", "sibal", "shibal",
];
const PROFANITY = [...new Set([...BADWORDS_KO, ...PROFANITY_EXTRA])]
  .filter((w) => !PROFANITY_EXCLUDE.has(w))
  .map((w) => w.toLowerCase())
  .sort((a, b) => b.length - a.length); // 긴 단어부터
// 욕설이 들어 있지만 정상적인 낱말
const PROFANITY_ALLOW = [
  "시발점", "시발역", "시발택시", "시발자동차", "병신년",
  "새끼고양이", "새끼 고양이", "새끼손가락", "새끼발가락", "새끼줄", "새끼강아지", "새끼 강아지",
  "미친듯", "미친 듯", "시바견", "시바 견", "닥치는",
  "씹다", "씹어", "씹고", "씹는", "씹었", "씹을", "씹으", "씹히", "곱씹",
];

// 숫자·기호로 끼워 넣은 변형(시1발, 시.발)도 잡도록 한글·자모·영문(소문자로)·이모지만 남기고 비교
function findProfanity(text) {
  const keep = [];   // 남긴 글자의 원래 위치
  let norm = "";
  const chars = [...text];
  let idx = 0;
  for (const ch of chars) {
    const len = ch.length;
    if (/[가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z☀-⟿\u{1F300}-\u{1FAFF}凸\s]/u.test(ch)) {
      norm += ch.toLowerCase();
      for (let k = 0; k < len; k++) keep.push(idx + k);
    }
    idx += len;
  }
  // 허용 낱말이 차지하는 자리
  const allowed = new Array(norm.length).fill(false);
  for (const a of PROFANITY_ALLOW) {
    let i = norm.indexOf(a);
    while (i !== -1) {
      for (let k = i; k < i + a.length; k++) allowed[k] = true;
      i = norm.indexOf(a, i + 1);
    }
  }
  const hit = new Array(norm.length).fill(false);
  for (const w of PROFANITY) {
    let i = norm.indexOf(w);
    while (i !== -1) {
      const end = i + w.length;
      let ok = false;
      for (let k = i; k < end; k++) if (!allowed[k]) ok = true;
      if (ok && !/\s/.test(norm.slice(i, end))) for (let k = i; k < end; k++) hit[k] = true;
      i = norm.indexOf(w, i + 1);
    }
  }
  // 이어진 구간으로 묶어 원래 글의 위치로
  const marks = [];
  for (let k = 0; k < norm.length; k++) {
    if (!hit[k]) continue;
    let e = k;
    while (e + 1 < norm.length && hit[e + 1]) e++;
    marks.push({ start: keep[k], end: keep[e] + 1, cls: "mark-bad" });
    k = e;
  }
  return marks;
}

// ---------- 맞춤법 (★4) ----------
// 자주 틀리는 맞춤법·띄어쓰기 규칙. 완벽한 검사기는 아님 (공개 API가 없어 직접 규칙으로)
const hasRieul = (ch) => {
  const c = ch.charCodeAt(0) - 0xac00;
  return c >= 0 && c < 11172 && c % 28 === 8; // 받침이 ㄹ인 글자
};
const B = "(?=[\\s.,!?~…\"')]|$)"; // 낱말이 끝나는 자리
const GRAMMAR_RULES = [
  [/되요/g, "돼요"], [/되서/g, "돼서"], [/됬/g, "됐"], [/(?<=^|\s)되(?=[.!?,~])/g, "돼"],
  [/않되|않돼/g, "안 돼"], [/(?<=^|\s)안되(?=[.!?,~]|$)/gm, "안 돼"],
  [/몇\s?일/g, "며칠"], [/웬지/g, "왠지"], [/왠만/g, "웬만"], [/왠일/g, "웬일"], [/왠(?= [가-힣])/g, "웬"],
  [/금새/g, "금세"], [/오랫만/g, "오랜만"], [/어떻해/g, "어떡해"], [/어떻하/g, "어떡하"],
  [/설겆이/g, "설거지"], [/희안/g, "희한"], [/어의없/g, "어이없"], [/일부로/g, "일부러"],
  [/역활/g, "역할"], [/곰곰히/g, "곰곰이"], [/깨끗히/g, "깨끗이"], [/일일히/g, "일일이"],
  [/틈틈히/g, "틈틈이"], [/꼼꼼이/g, "꼼꼼히"], [/솔직이/g, "솔직히"], [/내노라/g, "내로라"],
  [/읍니다/g, "습니다"], [new RegExp("(?<=^|\\s)구지" + B, "gm"), "굳이"], [/아니예요/g, "아니에요"],
  [/뵈요/g, "봬요"], [/짜집기/g, "짜깁기"], [/닥달/g, "닦달"], [/어줍잖/g, "어쭙잖"],
  [/잠궜|잠궈/g, "잠갔/잠가"], [/담궜|담궈/g, "담갔/담가"], [/치뤘|치뤄/g, "치렀/치러"],
  [/애띠/g, "앳되"], [/넓직/g, "널찍"], [/바램(?=[이을은도]|[\s.!?,]|$)/gm, "바람"],
  [/(할|갈|볼|올|줄|잘|쓸|놀)려고/g, "하려고 등"], [/햇다|햇어|갓다|왓다/g, "했다/갔다/왔다"],
  [/것같/g, "것 같"], [/(?<=[가-힣])  +(?=[가-힣])/g, "띄어쓰기 한 칸"],
  // 보강
  [/거에요|꺼에요|꺼예요/g, "거예요"], [/뭐에요/g, "뭐예요"], [/있슴|없슴/g, "있음/없음"],
  [/수 밖에/g, "수밖에"], [/몇개/g, "몇 개"], [/몇칠/g, "며칠"], [/가르키/g, "가리키"],
  [/설레임/g, "설렘"], [/삼가하/g, "삼가"], [/되뇌이/g, "되뇌"], [/내꺼|너꺼|니꺼/g, "내 거"],
  [/일찌기/g, "일찍이"], [/어떡게/g, "어떻게"], [/괜찬/g, "괜찮"], [/그렇치/g, "그렇지"],
  [/어떻튼|아뭏든/g, "아무튼"], [/번번히/g, "번번이"], [/깊숙히/g, "깊숙이"], [/가까히/g, "가까이"],
  [/꾸준이/g, "꾸준히"], [/조용이/g, "조용히"], [/천천이/g, "천천히"], [/건들이/g, "건드리"],
  [/됀/g, "된"], [/됄/g, "될"], [/햇(?=[다어고지네])/g, "했"], [/(?<=[가-힣])엇(?=[다어고지네])/g, "었"],
  [/(?<=[가-힣])겟(?=[다어고지네습])/g, "겠"], [/않(?=하|해|했|함|할)/g, "안"], [/어의가/g, "어이가"],
  // English: 흔한 오타·맞춤법 실수 (대소문자 구분 없음)
  ...[
    ["teh", "the"], ["recieve\\w*", "receive"], ["beleive\\w*", "believe"], ["acheive\\w*", "achieve"],
    ["wierd", "weird"], ["freind\\w*", "friend"], ["thier", "their"], ["becuase|becasue|beacuse", "because"],
    ["definately|definatly", "definitely"], ["seperate\\w*", "separate"], ["occured", "occurred"],
    ["untill", "until"], ["wich", "which"], ["alot", "a lot"], ["tommorow|tomorow|tommorrow", "tomorrow"],
    ["goverment", "government"], ["enviroment", "environment"], ["accomodat\\w*", "accommodate"],
    ["adress\\w*", "address"], ["begining", "beginning"], ["calender", "calendar"], ["commited", "committed"],
    ["existance", "existence"], ["familar", "familiar"], ["finaly", "finally"], ["foward", "forward"],
    ["happend", "happened"], ["independant", "independent"], ["knowlege", "knowledge"],
    ["neccessary|necessery|neccesary", "necessary"], ["noticable", "noticeable"], ["occassion\\w*", "occasion"],
    ["persue", "pursue"], ["prefered", "preferred"], ["realy", "really"], ["recomend\\w*", "recommend"],
    ["succesful\\w*|successfull", "successful"], ["suprise\\w*", "surprise"], ["truely", "truly"],
    ["writting", "writing"], ["arguement", "argument"], ["embarass\\w*", "embarrass"], ["grammer", "grammar"],
    ["libary", "library"], ["maintainance", "maintenance"], ["millenium", "millennium"], ["mispell\\w*", "misspell"],
    ["posession", "possession"], ["publically", "publicly"], ["refered", "referred"], ["remeber\\w*", "remember"],
    ["sincerly", "sincerely"], ["thru", "through"], ["togehter|togather", "together"],
    ["dont", "don't"], ["doesnt", "doesn't"], ["didnt", "didn't"], ["isnt", "isn't"], ["wasnt", "wasn't"],
    ["couldnt", "couldn't"], ["shouldnt", "shouldn't"], ["wouldnt", "wouldn't"], ["havent", "haven't"],
    ["could of", "could have"], ["should of", "should have"], ["would of", "would have"],
  ].map(([w, fix]) => [new RegExp(`\\b(?:${w})\\b`, "gi"), fix]),
];
function findGrammar(text) {
  const marks = [];
  for (const [re, fix] of GRAMMAR_RULES) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text))) {
      marks.push({ start: m.index, end: m.index + m[0].length, cls: "mark-grammar", fix });
      if (m[0].length === 0) re.lastIndex++;
    }
  }
  // ㄹ께 → ㄹ게 (할께, 갈께요…): 받침이 ㄹ인 글자 뒤의 '께'
  for (const m of text.matchAll(/([가-힣])께(?=요|[\s.!?,~]|$)/gm)) {
    if (hasRieul(m[1])) marks.push({ start: m.index, end: m.index + 2, cls: "mark-grammar", fix: "ㄹ게" });
  }
  // ㄹ꺼야 → ㄹ 거야, ㄹ껄 → ㄹ걸, ㄹ때 → ㄹ 때 (받침 ㄹ 뒤)
  for (const m of text.matchAll(/([가-힣])(꺼(?=야|예|에|다|라|니|지)|껄|때(?=[\s,.!?]|$|마다|는|도|가|에|까지|부터|면|쯤))/gm)) {
    if (hasRieul(m[1])) marks.push({ start: m.index, end: m.index + m[0].length, cls: "mark-grammar", fix: "ㄹ 거/ㄹ걸/ㄹ 때" });
  }
  // 율/률: 받침이 없거나 ㄴ이면 '율', 그 밖의 받침이면 '률' (비율, 확률, 백분율)
  for (const m of text.matchAll(/([가-힣])(율|률)/g)) {
    const c = m[1].charCodeAt(0) - 0xac00;
    const fin = c % 28;
    const wantYul = fin === 0 || fin === 4;
    if ((m[2] === "율") !== wantYul) marks.push({ start: m.index, end: m.index + 2, cls: "mark-grammar", fix: wantYul ? "율" : "률" });
  }
  // ㄹ수있다 → ㄹ 수 있다 (할수있다, 갈수없다…)
  for (const m of text.matchAll(/([가-힣])수(있|없)/g)) {
    if (hasRieul(m[1])) marks.push({ start: m.index, end: m.index + m[0].length, cls: "mark-grammar", fix: "ㄹ 수 있다" });
  }
  return marks;
}

// 두 꾸밈을 합침: 욕설이 겹치면 욕설 우선
function mergeMarks(bad, grammar) {
  const all = [...bad];
  for (const g of grammar) {
    if (!bad.some((b) => g.start < b.end && b.start < g.end)) all.push(g);
  }
  all.sort((a, b) => a.start - b.start || b.end - a.end);
  const out = [];
  let end = -1;
  for (const m of all) {
    if (m.start >= end) {
      out.push(m);
      end = m.end;
    }
  }
  return out;
}

const countChars = (text) => text.replace(/\s/g, "").length; // 공백·줄바꿈 제외

const titleEditor = makeEditor(titleEl, {
  singleLine: true,
  maxLength: 40,
  decorate: (t) => (STARS >= 3 ? findProfanity(t) : []),
});
const textEditor = makeEditor(textEl, {
  decorate: (t) => mergeMarks(STARS >= 3 ? findProfanity(t) : [], STARS >= 4 ? findGrammar(t) : []),
});

// 글자 수·문법 오류 표시 (본문 칸 아래 빨간 칸)
const badgeCount = $("badge-count");
const badgeGrammar = $("badge-grammar");
function updateBadges() {
  $("count-now").textContent = countChars(textEl.value);
  $("grammar-now").textContent = STARS >= 4 ? findGrammar(textEl.value).length : 0;
  badgeCount.hidden = STARS < 2;
  badgeGrammar.hidden = STARS < 4;
  $("compose-badges").hidden = STARS < 2;
}
textEl.addEventListener("input", updateBadges);

// 저장해도 되는지: 안 되면 이유(화면 낭독기용)를, 되면 null
function saveBlockReason() {
  const text = textEl.value;
  if (STARS >= 2 && countChars(text) < MIN_CHARS) return t("reason_chars", { n: countChars(text), min: MIN_CHARS });
  if (STARS >= 3 && (findProfanity(text).length || findProfanity(titleEl.value).length)) return t("reason_bad");
  if (STARS >= 4 && findGrammar(text).length) return t("reason_grammar", { n: findGrammar(text).length });
  return null;
}

// 별 개수가 바뀌면 제한을 다시 적용
// 별 개수(0~5)에 따라 바뀌는 본문 칸 안내 문구
const TEXT_PLACEHOLDERS_KO = [
  "적고 싶은 내용을 적으세요.\n이 일기는 누구보다 당신을 위해 써내려 가는 글입니다.",
  "타인의 도움을 구하는 것은 부끄러운 일이 아닙니다.\n좋은 글을 쓰고자 하는 바람을 이뤄내세요.",
  "자신을 되돌아보는 것은 단순한 문장 몇 개로 그칠 문제가 아닙니다.\n일기를 쓰는 이 순간에는 자신을 깊이 되돌아보세요.",
  "올바르지 못한 표현을 사용해야만 자신을 드러낼 수 있는 건 아닙니다.\n자기 자신을 소중히 여기는 글을 써내려 가세요.",
  "자신의 부족한 모습을 직시하는 것은 부끄러운 일이 아닙니다.\n일기를 쓰면서 자신의 잘못된 마음 뿐만 아니라 지식까지 함께 고쳐 나가세요.",
  "단순한 하나의 문장으로 자신을 정의하는 것은 잘못된 행동입니다.\n더 이상 부적절한 방식으로 자신을 얽매는 글쓰기를 이어 나가지 마세요.",
];
const TEXT_PLACEHOLDERS_EN = [
  "Write what you want to write.\nThis diary is writing for you, more than anyone.",
  "There is no shame in asking others for help.\nFulfill your wish to write well.",
  "Looking back on yourself is not something a few simple sentences can finish.\nIn this moment of writing, look deep into yourself.",
  "You do not need improper words to show who you are.\nWrite in a way that values yourself.",
  "There is no shame in facing your own shortcomings.\nAs you write, correct not only your wrong mind but your knowledge too.",
  "Defining yourself with a single simple sentence is wrong.\nStop continuing writing that binds yourself in improper ways.",
];
function applyRestrictions() {
  // ★5: 제목 칸 잠금
  const locked = STARS >= 5;
  titleEl.classList.toggle("is-locked", locked);
  titleEl.contentEditable = locked ? "false" : "plaintext-only";
  if (!locked && titleEl.contentEditable !== "plaintext-only") titleEl.contentEditable = "true";
  titleEl.dataset.placeholder = locked ? t("title_locked_ph") : t("title_ph");
  titleEl.setAttribute("aria-disabled", locked);
  if (locked && !editingId) titleEl.value = "";
  textEl.dataset.placeholder = (LANG === "en" ? TEXT_PLACEHOLDERS_EN : TEXT_PLACEHOLDERS_KO)[Math.min(STARS, 5)];
  // ★1: 상시 명언
  quoteDock.setVisible(STARS >= 1);
  // Background 제한 (슬라이더 상한, ★5 URL 잠금·영상 정지)
  applyBackgroundLimits();
  // ★3·★4: 글자 꾸밈 다시 그리기
  titleEditor.render(titleEl.value);
  textEditor.render(textEl.value);
  updateBadges();
  autosize();
}

// 저장 거부: 본문 칸에 빨간 띠가 왼쪽에서 오른쪽으로 지나감
// (alphardex, "Button Collection" CodePen의 Through 효과를 빨간색으로)
function rejectSave(reason) {
  replay($("text-wrap"), "is-through");
  // 글자 수 부족: 글자 수 칸에 URL 칸과 같은 Cross Bar
  if (STARS >= 2 && countChars(textEl.value) < MIN_CHARS) replay($("badge-count"), "is-crossbar");
  // 맞춤법 오류가 있으면: 문법 오류 개수 칸에도 같은 Cross Bar (둘 다 걸리면 둘 다)
  if (STARS >= 4 && findGrammar(textEl.value).length) replay($("badge-grammar"), "is-crossbar");
  sfx.error();
  setStatus(t("cant_save", { r: reason }));
}

// =========================================================
// 작성 칸 크기: 제목·내용 칸 모두 폭은 고정, 글이 길어지면 아래로 자라남
// (편집 칸은 저절로 자라므로, 내용 칸이 화면 아래를 넘지 않게 최대 높이만 정함)
// =========================================================
// 본문 안내 문구는 줄마다 접지 않고 한 줄 그대로. 칸보다 길면 문구 전체 글자 크기를 줄임
// (--ph-size는 안내 문구(::before)에만 쓰여서, 글을 쓰기 시작하면 원래 크기로 돌아감)
const phCanvas = document.createElement("canvas").getContext("2d");
function fitPlaceholder() {
  if (!textEl.clientWidth) return; // 탭이 숨겨져 있으면 다음 기회에
  const cs = getComputedStyle(textEl);
  const ps = getComputedStyle(textEl, "::before");
  const avail = textEl.clientWidth - (parseFloat(ps.left) || 0) - (parseFloat(ps.right) || 0);
  phCanvas.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const lines = (textEl.dataset.placeholder || "").split("\n");
  const widest = Math.max(1, ...lines.map((l) => phCanvas.measureText(l).width));
  const scale = Math.min(1, (avail * 0.98) / widest);
  textEl.style.setProperty("--ph-size", `${scale.toFixed(3)}em`);
}
if (document.fonts) document.fonts.ready.then(() => fitPlaceholder());
function autosize() {
  fitPlaceholder();
  const top = textEl.getBoundingClientRect().top;
  const badges = $("compose-badges").hidden ? 0 : $("compose-badges").offsetHeight + 16;
  textEl.style.maxHeight = `${Math.max(120, window.innerHeight - top - 80 - badges)}px`;
}
window.addEventListener("resize", autosize);
titleEl.addEventListener("input", autosize);
// 제목에서 Enter를 누르면 줄을 바꾸지 않고 내용 칸으로
titleEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.isComposing) {
    e.preventDefault();
    textEl.focus();
  }
});

// =========================================================
// 일기 저장 · 불러오기
// =========================================================
let entries = store.get(KEYS.entries, []); // [{ id, title, content, createdAt, updatedAt }]
let editingId = null;                      // 기존 일기를 수정 중이면 그 id

function persistEntries() {
  if (!store.set(KEYS.entries, entries)) {
    setStatus(t("storage_fail"));
    return false;
  }
  return true;
}

// + 버튼: 제목·내용을 비우고 완전히 새로 쓰기
function resetEditor() {
  editingId = null;
  titleEl.value = "";
  textEl.value = "";
  store.remove(KEYS.draft);
  updateBadges();
  autosize();
  idle.reset();
}

// 일기를 작성 칸으로 불러옴
function loadEntry(entry) {
  editingId = entry.id;
  titleEl.value = entry.title;
  textEl.value = entry.content;
  setStatus(t("editing", { d: formatDate(new Date(entry.createdAt)) }));
  sfx.click();
  closePosts();
  updateBadges();
  autosize();
  idle.reset();
  textEl.focus();
}

function saveEntry() {
  if (quoteOverlay.isShowing()) return; // 명언이 나오는 동안은 저장하지 않음
  const content = textEl.value.trim();
  if (!content) {
    // 빈 글은 저장하지 않고 살짝 흔들어 알려줌
    replay(composeEl, "is-shake");
    sfx.error();
    setStatus(t("need_text"));
    textEl.focus();
    return;
  }

  // 별에 따른 제한(글자 수·욕설·맞춤법)에 걸리면 저장하지 않음
  const blocked = saveBlockReason();
  if (blocked) {
    rejectSave(blocked);
    return;
  }

  const now = new Date().toISOString();
  let title = titleEl.value.trim() || t("untitled");
  if (STARS >= 5) {
    // ★5: 제목을 쓸 수 없음 → 새 일기는 오늘 날짜, 고치는 일기는 원래 제목
    const old = editingId && entries.find((e) => e.id === editingId);
    title = old ? old.title : formatDate(new Date());
  }
  let earned = true;

  if (editingId) {
    const entry = entries.find((e) => e.id === editingId);
    if (entry) {
      // 내용이 그대로인 채 다시 저장하면 포인트는 주지 않음
      earned = entry.content !== content || entry.title !== title;
      Object.assign(entry, { title, content, updatedAt: now });
    }
  } else {
    entries.unshift({ id: Date.now().toString(36), title, content, createdAt: now, updatedAt: now });
  }
  if (!persistEntries()) return;

  // 1) 화면 전체가 밝아지며 흐려졌다가 돌아옴 (약 1초)
  sfx.save();
  replay($("save-flash"), "is-on");
  setStatus(t("saved"));
  resetEditor();
  renderEntries();

  // 2) 이어서 화면이 어두워지며 명언 → 3) 어둠이 걷히면 게이지 +25
  setTimeout(() => {
    quoteOverlay.show().then(() => {
      if (earned) gauge.add(25);
    });
  }, SAVE_FLASH_MS);
}
const SAVE_FLASH_MS = 1050; // style.css의 .save-flash 애니메이션 길이와 같게

saveBtn.addEventListener("click", saveEntry);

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

function restoreDraft() {
  const draft = store.get(KEYS.draft, null);
  if (!draft || (!draft.title && !draft.content)) return;
  if (STARS < 5) titleEl.value = draft.title; // ★5면 제목 칸은 잠겨 있음
  textEl.value = draft.content;
  if (draft.editingId && entries.some((e) => e.id === draft.editingId)) editingId = draft.editingId;
  setStatus(t("draft_loaded"));
}

// 글자를 칠 때마다 작은 타자 소리 (한글 조합 중에도 반응)
textEl.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key.length === 1 || ["Enter", "Backspace", "Process"].includes(e.key)) sfx.type();
});
titleEl.addEventListener("keydown", (e) => {
  if (!e.ctrlKey && !e.metaKey && (e.key.length === 1 || e.key === "Process")) sfx.type();
});

// =========================================================
// 일기 목록 카드 — 글자 굴림 (Aaron Iker, "Button Hover Effects" 참고)
// 마우스를 올리면 제목 → 본문 순서로 왼쪽부터 한 글자씩 위로 굴러 올라감
// =========================================================
const ROLL_STEP = 0.04;      // 글자 사이 간격(초)
const BODY_ROLL_MAX = 1.2;   // 본문이 길어도 이 시간 안에 다 굴러가도록
const BODY_MAX_LINES = 3;

// 한 줄짜리(제목): .roll 안에 글자 span
function makeRoll(text, startIndex = 0) {
  const frag = document.createDocumentFragment();
  const sr = document.createElement("span");
  sr.className = "sr-only";           // 화면 낭독기는 원래 문장 그대로 읽음
  sr.textContent = text;
  const wrap = document.createElement("span");
  wrap.className = "roll";
  wrap.setAttribute("aria-hidden", "true");
  [...text].forEach((ch, i) => {
    const span = document.createElement("span");
    span.textContent = ch;
    span.style.transitionDelay = `${((startIndex + i) * ROLL_STEP).toFixed(2)}s`;
    wrap.appendChild(span);
  });
  frag.append(sr, wrap);
  return frag;
}

// 여러 줄(본문): 글자마다 자기 칸(.ch)에서 굴러 올라가게 해서 줄이 바뀌어도 동작
function makeRollLines(text, startDelay) {
  const frag = document.createDocumentFragment();
  const sr = document.createElement("span");
  sr.className = "sr-only";
  sr.textContent = text;
  const wrap = document.createElement("span");
  wrap.className = "roll-lines";
  wrap.setAttribute("aria-hidden", "true");
  const chars = [...text];
  const step = Math.min(ROLL_STEP, BODY_ROLL_MAX / Math.max(1, chars.length));
  // 단어 단위로 묶어서 줄바꿈은 단어 사이에서만 일어나게 함 (컨셉 이미지처럼)
  let word = null;
  chars.forEach((ch, i) => {
    const cell = document.createElement("span");
    cell.className = "ch";
    const inner = document.createElement("span");
    inner.textContent = ch;
    inner.style.transitionDelay = `${(startDelay + i * step).toFixed(3)}s`;
    cell.appendChild(inner);
    if (ch.trim() === "") {
      word = null;
      // 공백은 굴릴 필요가 없으니 보통 띄어쓰기로 → 여기서 줄이 바뀌고, 줄 첫머리엔 안 보임
      wrap.appendChild(document.createTextNode(" "));
    } else {
      if (!word) {
        word = document.createElement("span");
        word.className = "word";
        wrap.appendChild(word);
      }
      word.appendChild(cell);
    }
  });
  frag.append(sr, wrap);
  return frag;
}

// 일기 카드 본문 미리보기: 첫 문단만
function firstParagraph(text) {
  return (text.split(/\n/).find((p) => p.trim()) || "").trim();
}

// 본문을 3줄까지만 보이게 하고, 넘치면 끝에 …
// (CSS 말줄임은 굴러 올라오는 글자까지 잘라버려서 글자 위치를 재서 직접 처리)
function layoutEntryBody(body) {
  const wrap = body.querySelector(".roll-lines");
  if (!wrap || !body.isConnected || body.offsetWidth === 0) return; // 안 보이면 나중에

  wrap.querySelectorAll(".ch.is-ellipsis").forEach((e) => e.remove());
  const cells = [...wrap.querySelectorAll(".ch")];
  cells.forEach((c) => (c.hidden = false));
  if (cells.length === 0) return;

  const lineTops = [];
  for (const c of cells) {
    const t = c.offsetTop;
    if (!lineTops.includes(t)) lineTops.push(t);
  }
  if (lineTops.length <= BODY_MAX_LINES) return;

  const lastTop = lineTops[BODY_MAX_LINES - 1];
  let lastVisible = -1;
  cells.forEach((c, i) => {
    if (c.offsetTop > lastTop) c.hidden = true;
    else lastVisible = i;
  });
  const ell = cells[lastVisible].cloneNode(true);
  ell.classList.add("is-ellipsis");
  ell.firstChild.textContent = "…";
  cells[lastVisible].after(ell);
  // …가 3줄 안에 들어올 때까지 앞 글자를 하나씩 숨김
  for (let i = lastVisible; i >= 0 && ell.offsetTop > lastTop; i--) {
    cells[i].hidden = true;
    // 단어 하나가 통째로 다음 줄로 밀리는 경우를 대비해 …를 직전 보이는 글자 뒤로 옮김
    const prev = cells.slice(0, i).reverse().find((c) => !c.hidden);
    if (prev) prev.after(ell);
  }
  // … 바로 앞 공백은 숨김
  for (let i = lastVisible; i >= 0; i--) {
    if (cells[i].hidden) continue;
    if (cells[i].textContent.trim() === "") cells[i].hidden = true;
    break;
  }
}

function layoutAllEntryBodies() {
  document.querySelectorAll("#entry-list .card__body").forEach(layoutEntryBody);
}
let relayoutTimer;
window.addEventListener("resize", () => {
  clearTimeout(relayoutTimer);
  relayoutTimer = setTimeout(layoutAllEntryBodies, 150);
});
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => {
  layoutAllEntryBodies();
  autosize();
});

// =========================================================
// 일기 목록 (Posts 버튼을 눌렀을 때만 나타남)
// =========================================================
const postsEl = $("posts");
const postsScroll = $("posts-scroll");
const postsThumb = $("posts-thumb");

function deleteEntry(id) {
  sfx.remove();
  entries = entries.filter((e) => e.id !== id);
  persistEntries();
  if (editingId === id) resetEditor();
  renderEntries({ animate: true });
}

function createEntryCard(entry, index) {
  const card = document.createElement("article");
  card.className = "card card--entry" + (entry.id === editingId ? " is-editing" : "");
  card.dataset.id = entry.id;
  card.style.animationDelay = `${Math.min(index, 6) * 0.12}s`; // 위 카드부터 차례로 내려옴
  card.tabIndex = 0;
  card.title = t("card_title");

  const meta = document.createElement("p");
  meta.className = "card__meta";
  const title = document.createElement("span");
  title.className = "card__title";
  title.appendChild(makeRoll(entry.title));
  const date = document.createElement("span");
  date.className = "card__date";
  date.textContent = formatDate(new Date(entry.createdAt)); // 날짜는 굴리지 않음
  meta.append(title, date);

  // 본문: 첫 문단 3줄. 글자는 제목에 이어 굴러 올라감
  const preview = firstParagraph(entry.content).slice(0, 200);
  const body = document.createElement("p");
  body.className = "card__body";
  body.appendChild(makeRollLines(preview, [...entry.title].length * ROLL_STEP));

  // 삭제 버튼: 한 번 누르면 "정말 삭제하시겠습니까?"로 바뀌고, 3초 안에 한 번 더 누르면 삭제
  const del = document.createElement("button");
  del.className = "card__delete";
  del.textContent = "×";
  del.setAttribute("aria-label", t("del_aria"));
  del.addEventListener("click", (e) => {
    e.stopPropagation();
    if (del.classList.contains("is-confirm")) {
      deleteEntry(entry.id);
    } else {
      sfx.click();
      del.classList.add("is-confirm");
      del.textContent = t("del_confirm");
      setTimeout(() => {
        del.classList.remove("is-confirm");
        del.textContent = "×";
      }, 3000);
    }
  });

  card.append(del, meta, body);
  card.addEventListener("click", () => loadEntry(entry));
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter") loadEntry(entry);
  });
  return card;
}

// animate: true면 카드가 위에서 천천히 내려오며 나타남
function renderEntries({ animate = false } = {}) {
  const list = $("entry-list");
  list.innerHTML = "";
  list.classList.remove("is-dropping");
  if (animate) {
    void list.offsetWidth;
    list.classList.add("is-dropping");
  }

  if (entries.length === 0) {
    const empty = document.createElement("article");
    empty.className = "card card--empty";
    empty.textContent = t("posts_empty");
    list.appendChild(empty);
  } else {
    entries.forEach((entry, i) => list.appendChild(createEntryCard(entry, i)));
  }
  layoutAllEntryBodies();
  updatePostsThumb();
}

// 왼쪽 흰 세로줄: 목록의 스크롤 위치 표시
function updatePostsThumb() {
  const { scrollTop, scrollHeight, clientHeight } = postsScroll;
  if (scrollHeight <= clientHeight + 2) {
    postsThumb.style.opacity = "0";
    return;
  }
  const track = clientHeight;
  const thumbH = Math.max(40, (clientHeight / scrollHeight) * track);
  const top = (scrollTop / (scrollHeight - clientHeight)) * (track - thumbH);
  postsThumb.style.opacity = "1";
  postsThumb.style.height = `${thumbH}px`;
  postsThumb.style.transform = `translateY(${top}px)`;
}
postsScroll.addEventListener("scroll", updatePostsThumb);

function openPosts() {
  if (quoteOverlay.isShowing()) return;
  sfx.click();
  postsEl.hidden = false;
  void postsEl.offsetWidth;
  postsEl.classList.add("is-open");
  postsScroll.scrollTop = 0;
  renderEntries({ animate: true });
}
function closePosts() {
  if (postsEl.hidden) return;
  postsEl.classList.remove("is-open");
  setTimeout(() => {
    if (!postsEl.classList.contains("is-open")) postsEl.hidden = true;
  }, 350);
}
$("posts-btn").addEventListener("click", openPosts);
// 목록(카드)이 아닌 바탕 아무 데나 누르면 닫힘
postsEl.addEventListener("click", (e) => {
  if (!e.target.closest(".card")) closePosts();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closePosts();
});

// =========================================================
// 명언 (왼쪽 패널 대신, 화면 전체가 어두워지며 가운데에 하나씩)
// 나오는 때: 일기를 저장할 때 / 쓰다가 1분 이상 멈췄을 때 /
//           쓰다가 브라우저의 다른 탭·창에 1분 이상 있다가 돌아왔을 때
// 글쓰기·일기·마음을 주제로, 출처가 확인되는 문장만 골라 번역해 넣음
// =========================================================
const QUOTES = [
  { author: "어니스트 헤밍웨이", source: "『파리는 날마다 축제』", text: "해야 할 일은 진실한 문장 하나를 쓰는 것뿐이다. 네가 아는 가장 진실한 문장을 써라." },
  { author: "매튜 매커너히", source: "『그린라이트』", text: "나는 기억하려고 적은 적이 없다. 잊기 위해 적었다." },
  { author: "안네 프랑크", source: "『안네의 일기』 1942.6.20", text: "종이는 사람보다 참을성이 있다." },
  { author: "안네 프랑크", source: "「주라!」 1944", text: "세상을 더 낫게 만드는 일을 시작하기 위해 한순간도 기다릴 필요가 없다니, 얼마나 멋진 일인가." },
  { author: "플래너리 오코너", source: "편지 모음 『존재의 습관』", text: "나는 내가 한 말을 눈으로 보기 전까지는 내가 무슨 생각을 하는지 잘 모른다." },
  { author: "오스카 와일드", source: "『진지함의 중요성』", text: "나는 일기장 없이는 여행하지 않는다. 기차 안에서는 늘 자극적인 읽을거리가 있어야 하니까." },
  { author: "조앤 디디온", source: "「나는 왜 쓰는가」", text: "나는 오로지 내가 무엇을 생각하는지, 무엇을 보고 있는지 알아내기 위해 쓴다." },
  { author: "아나이스 닌", source: "『아나이스 닌의 일기』 5권", text: "우리는 삶을 두 번 맛보기 위해 쓴다. 그 순간에 한 번, 돌아보며 또 한 번." },
  { author: "수전 손택", source: "일기 『다시 태어나다』", text: "일기 속에서 나는 누구에게보다 솔직하게 나를 드러낼 뿐 아니라, 나 자신을 만들어 간다." },
  { author: "버지니아 울프", source: "일기, 1933", text: "나는 계속 모험하고, 변하고, 마음과 눈을 열 것이다. 틀에 찍혀 굳어지기를 거부하면서." },
  { author: "마르쿠스 아우렐리우스", source: "『명상록』 5권", text: "영혼은 생각의 빛깔로 물든다." },
  { author: "마르쿠스 아우렐리우스", source: "『명상록』 7권", text: "행복한 삶에 필요한 것은 아주 적다. 그것은 모두 네 안에, 네가 생각하는 방식 안에 있다." },
  { author: "쇠렌 키르케고르", source: "일기, 1843", text: "삶은 뒤돌아볼 때 이해되지만, 앞을 향해 살아야 한다." },
  { author: "랄프 왈도 에머슨", source: "『사회와 고독』", text: "매일이 한 해 중 가장 좋은 날이라는 것을 마음에 새겨라." },
  { author: "헨리 데이비드 소로", source: "일기, 1851", text: "살기 위해 일어서 본 적도 없으면서 쓰려고 앉는 것은 얼마나 헛된가." },
  { author: "프란츠 카프카", source: "오스카 폴락에게 보낸 편지, 1904", text: "책은 우리 안의 얼어붙은 바다를 깨는 도끼여야 한다." },
  { author: "조라 닐 허스턴", source: "『길 위의 먼지 자국』", text: "말하지 못한 이야기를 품고 있는 것만큼 괴로운 일은 없다." },
  { author: "레이 브래드버리", source: "『글쓰기의 선』", text: "현실이 너를 무너뜨리지 못하도록, 글쓰기에 취해 있어라." },
  { author: "앤 라모트", source: "『쓰기의 감각』", text: "좋은 글은 거의 모두 형편없는 첫 시도에서 시작된다." },
  { author: "실비아 플라스", source: "『엄마에게 보낸 편지』", text: "삶의 모든 것은 글로 쓸 수 있다. 해낼 배짱과 즉흥으로 상상할 힘만 있다면." },
  { author: "알베르 카뮈", source: "「티파사로의 귀환」", text: "한겨울에, 나는 마침내 내 안에 꺾이지 않는 여름이 있다는 것을 알았다." },
  { author: "노자", source: "『도덕경』 64장", text: "천 리 길도 한 걸음에서 시작된다." },
  { author: "세네카", source: "『루킬리우스에게 보내는 편지』", text: "살아 있는 한, 어떻게 살아야 하는지 계속 배워라." },
  { author: "에픽테토스", source: "『엥케이리디온』", text: "사람을 괴롭히는 것은 일 그 자체가 아니라, 그 일에 대한 생각이다." },
  { author: "빅터 프랭클", source: "『죽음의 수용소에서』", text: "더 이상 상황을 바꿀 수 없을 때, 우리는 우리 자신을 바꾸라는 도전을 받는다." },
  { author: "라이너 마리아 릴케", source: "『젊은 시인에게 보내는 편지』", text: "당신 안으로 들어가십시오. 당신에게 쓰라고 명하는 그 이유를 찾으십시오." },
  { author: "빈센트 반 고흐", source: "테오에게 보낸 편지, 1882", text: "위대한 일은 충동으로 되는 것이 아니라, 작은 일들이 모여 이루어진다." },
  { author: "미셸 드 몽테뉴", source: "『수상록』 「고독에 대하여」", text: "세상에서 가장 중요한 일은 자기 자신에게 속하는 법을 아는 것이다." },
];
// 영어 명언 (QUOTES와 같은 순서)
const QUOTES_EN = [
  { author: "Ernest Hemingway", source: "A Moveable Feast", text: "All you have to do is write one true sentence. Write the truest sentence that you know." },
  { author: "Matthew McConaughey", source: "Greenlights", text: "I have never written to remember. I wrote to forget." },
  { author: "Anne Frank", source: "The Diary of a Young Girl, 20 June 1942", text: "Paper has more patience than people." },
  { author: "Anne Frank", source: "“Give!”, 1944", text: "How wonderful it is that nobody need wait a single moment before starting to improve the world." },
  { author: "Flannery O’Connor", source: "The Habit of Being (letters)", text: "I don’t know what I think until I read what I say." },
  { author: "Oscar Wilde", source: "The Importance of Being Earnest", text: "I never travel without my diary. One should always have something sensational to read in the train." },
  { author: "Joan Didion", source: "“Why I Write”", text: "I write entirely to find out what I’m thinking, what I’m looking at." },
  { author: "Anaïs Nin", source: "The Diary of Anaïs Nin, Vol. 5", text: "We write to taste life twice, in the moment and in retrospect." },
  { author: "Susan Sontag", source: "Reborn (journals)", text: "In the journal I do not just express myself more openly than I could to any person; I create myself." },
  { author: "Virginia Woolf", source: "Diary, 1933", text: "I will go on adventuring, changing, opening my mind and my eyes, refusing to be stamped and stereotyped." },
  { author: "Marcus Aurelius", source: "Meditations, Book 5", text: "The soul becomes dyed with the colour of its thoughts." },
  { author: "Marcus Aurelius", source: "Meditations, Book 7", text: "Very little is needed to make a happy life; it is all within yourself, in your way of thinking." },
  { author: "Søren Kierkegaard", source: "Journals, 1843", text: "Life can only be understood backwards; but it must be lived forwards." },
  { author: "Ralph Waldo Emerson", source: "Society and Solitude", text: "Write it on your heart that every day is the best day in the year." },
  { author: "Henry David Thoreau", source: "Journal, 1851", text: "How vain it is to sit down to write when you have not stood up to live." },
  { author: "Franz Kafka", source: "Letter to Oskar Pollak, 1904", text: "A book must be the axe for the frozen sea inside us." },
  { author: "Zora Neale Hurston", source: "Dust Tracks on a Road", text: "There is no agony like bearing an untold story inside you." },
  { author: "Ray Bradbury", source: "Zen in the Art of Writing", text: "You must stay drunk on writing so reality cannot destroy you." },
  { author: "Anne Lamott", source: "Bird by Bird", text: "Almost all good writing begins with terrible first efforts." },
  { author: "Sylvia Plath", source: "Letters Home", text: "Everything in life is writable about if you have the outgoing guts to do it, and the imagination to improvise." },
  { author: "Albert Camus", source: "“Return to Tipasa”", text: "In the midst of winter, I found there was, within me, an invincible summer." },
  { author: "Laozi", source: "Tao Te Ching, Chapter 64", text: "A journey of a thousand miles begins with a single step." },
  { author: "Seneca", source: "Letters to Lucilius", text: "As long as you live, keep learning how to live." },
  { author: "Epictetus", source: "Enchiridion", text: "Men are disturbed not by things, but by the opinions about things." },
  { author: "Viktor Frankl", source: "Man’s Search for Meaning", text: "When we are no longer able to change a situation, we are challenged to change ourselves." },
  { author: "Rainer Maria Rilke", source: "Letters to a Young Poet", text: "Go into yourself. Search for the reason that bids you to write." },
  { author: "Vincent van Gogh", source: "Letter to Theo, 1882", text: "Great things are not done by impulse, but by a series of small things brought together." },
  { author: "Michel de Montaigne", source: "Essays, “Of Solitude”", text: "The greatest thing in the world is to know how to belong to oneself." },
];
QUOTES.forEach((q, i) => { q.en = QUOTES_EN[i]; });
// 지금 언어의 명언 글·지은이·출처
const qText = (q) => (LANG === "en" && q.en ? q.en.text : q.text);
const qAuthor = (q) => (LANG === "en" && q.en ? q.en.author : q.author);
const qSource = (q) => (LANG === "en" && q.en ? q.en.source : q.source);


const quoteOverlay = (() => {
  const el = $("quote-overlay");
  const textOut = $("quote-text");
  const authorOut = $("quote-author");
  const SHOW_MS = 8000;  // 그냥 두면 이 시간 뒤 자동으로 닫힘
  const CLICKABLE_AFTER = 750; // 글씨가 다 나타난 뒤부터 클릭으로 닫을 수 있음 (style.css 페이드인 시간)
  const FADE_MS = 1000;  // 어둠이 걷히며 글이 사라지는 시간 (style.css와 같게)
  let deck = [];
  let lastShown = null;
  let showing = false;
  let chain = Promise.resolve();
  // 언어가 바뀌면 떠 있는 명언도 그 언어로
  onLanguageChange(() => {
    if (!showing || !lastShown) return;
    textOut.textContent = `"${qText(lastShown)}"`;
    authorOut.textContent = qAuthor(lastShown);
    el.title = `${qAuthor(lastShown)}, ${qSource(lastShown)}`;
  });

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  // 전체를 한 번씩 다 보여준 뒤에야 다시 섞음
  function nextQuote() {
    if (deck.length === 0) deck = shuffle(QUOTES);
    return deck.shift();
  }

  function play() {
    return new Promise((resolve) => {
      const q = nextQuote();
      lastShown = q;
      textOut.textContent = `"${qText(q)}"`;
      authorOut.textContent = qAuthor(q);
      el.title = `${qAuthor(q)}, ${qSource(q)}`;
      showing = true;
      el.hidden = false;
      void el.offsetWidth;
      el.classList.add("is-on");     // 화면이 어두워지고, 곧바로 글이 빠르게 나타남
      sfx.quote();

      let closed = false;
      function close() {
        if (closed) return;
        closed = true;
        clearTimeout(autoTimer);
        el.removeEventListener("click", onClick);
        el.classList.remove("is-on"); // 어둠이 걷히며 글도 함께 사라짐
        setTimeout(() => {
          el.hidden = true;
          showing = false;
          quoteDock.next(lastShown); // ★1: 방금 가운데에 뜬 명언이 그대로 아래로 옮겨감
          resolve();
        }, FADE_MS);
      }
      const shownAt = performance.now();
      function onClick(e) {
        e.stopPropagation();
        if (performance.now() - shownAt >= CLICKABLE_AFTER) close();
      }
      el.addEventListener("click", onClick);
      const autoTimer = setTimeout(close, SHOW_MS);
    });
  }

  return {
    // 겹치면 차례로 보여줌. 끝나면(어둠이 걷히면) 이어지는 일을 할 수 있게 Promise를 돌려줌
    show() {
      chain = chain.then(play);
      return chain;
    },
    isShowing: () => showing,
    pick: nextQuote,
    last: () => lastShown,
  };
})();

// ★1부터: 화면 중앙 하단에 명언이 항상 떠 있음. 가운데 명언이 나올 때마다 그 명언이 그대로 옮겨옴
const quoteDock = (() => {
  const el = $("quote-dock");
  const textOut = $("dock-text");
  const authorOut = $("dock-author");
  let current = null;

  function show(q) {
    current = q;
    el.classList.add("is-changing");          // 잠깐 흐려졌다가
    setTimeout(() => {
      textOut.textContent = `"${qText(q)}"`;
      authorOut.textContent = qAuthor(q);
      el.title = `${qAuthor(q)}, ${qSource(q)}`;
      el.classList.remove("is-changing");     // 새 명언으로 다시 선명하게
    }, current && textOut.textContent ? 400 : 0);
  }
  // 언어가 바뀌면 지금 명언을 그 언어로 (흐려졌다 다시 선명하게)
  onLanguageChange(() => { if (current && !el.hidden) { const q = current; current = null; show(q); } });
  return {
    setVisible(on) {
      el.hidden = !on;
      if (on && !current) show(quoteOverlay.last() || quoteOverlay.pick());
    },
    // 방금 가운데에 나온 명언을 그대로 아래로
    next(q) {
      if (!q) return;
      if (el.hidden) { current = null; return; } // 다음에 보일 때 quoteOverlay.last()로 채움
      if (q === current) return;
      show(q);
    },
  };
})();

// =========================================================
// 포인트 알림: 포인트가 오르내릴 때 본문 칸 아래 오른쪽에 잠깐 나타남
// 왼쪽→오른쪽으로 닦이며 나타나고, 4초 뒤 다시 왼쪽→오른쪽으로 닦이며 사라짐
// =========================================================
const pointPop = (() => {
  const el = $("point-pop");
  const STAY_MS = 2400; // 예전 4초의 60%
  const WIPE_MS = 450; // style.css pop-wipe 애니메이션 길이와 같게
  let stayTimer = null;
  let endTimer = null;
  function show(n) {
    clearTimeout(stayTimer);
    clearTimeout(endTimer);
    el.textContent = `${n > 0 ? "+" : "−"} ${Math.abs(n)} ${t("points")}`;
    el.classList.remove("is-in", "is-out", "is-plus", "is-minus");
    void el.offsetWidth;
    el.classList.add(n > 0 ? "is-plus" : "is-minus", "is-in");
    stayTimer = setTimeout(() => {
      el.classList.remove("is-in");
      el.classList.add("is-out");
      endTimer = setTimeout(() => el.classList.remove("is-out"), WIPE_MS);
    }, WIPE_MS + STAY_MS);
  }
  return { show };
})();

// =========================================================
// 별 안내 메시지: 별 개수가 바뀌거나 별을 누르면 일기 목록 버튼 위에 나타남
// 10초 뒤 자동으로, 또는 누르면 바로 페이드아웃
// =========================================================
const STAR_NOTICES_KO = [
  null,
  ["별이 1개가 되었습니다.", "명언은 더 이상 사라지지 않고 화면 하단에 상시 표시됩니다.\n배경에서 재생되는 영상의 밝기와 음량, 웹페이지의 효과음의 음량 모두\n최대 80까지 조정이 가능합니다."],
  ["별이 2개가 되었습니다.", "일기를 저장하기 위해서는 글자 수 최소 500개를 충족해야 합니다.\n배경에서 재생되는 영상의 밝기와 음량, 웹페이지의 효과음의 음량 모두\n최대 60까지 조정이 가능합니다."],
  ["별이 3개가 되었습니다.", "일기의 제목, 본문에 비속어나 욕설이 포함되어 있을 경우 저장이 거부됩니다.\n배경에서 재생되는 영상의 밝기와 음량, 웹페이지의 효과음의 음량 모두\n최대 40까지 조정이 가능합니다."],
  ["별이 4개가 되었습니다.", "일기의 본문에 맞춤법 오류가 존재할 경우 저장이 거부됩니다.\n배경에서 재생되는 영상의 밝기와 음량, 웹페이지의 효과음의 음량 모두\n최대 20까지 조정이 가능합니다."],
  ["별이 5개가 되었습니다.", "더 이상 제목을 수정할 수 없으며, 자동으로 제목에는 오늘의 날짜가 배정됩니다.\n배경 화면의 영상 기능과 이에 연동되는 영상의 밝기와 음량,\n그리고 효과음의 음량 모두 활성화할 수 없습니다."],
];
const STAR_NOTICES_EN = [
  null,
  ["You now have 1 star.", "Quotes no longer disappear and always stay at the bottom of the screen.\nThe brightness and volume of the background video, and the volume of the sound effects,\ncan be set up to 80."],
  ["You now have 2 stars.", "To save a diary, it must have at least 500 characters.\nThe brightness and volume of the background video, and the volume of the sound effects,\ncan be set up to 60."],
  ["You now have 3 stars.", "Saving is refused if the title or body contains swear words or slang.\nThe brightness and volume of the background video, and the volume of the sound effects,\ncan be set up to 40."],
  ["You now have 4 stars.", "Saving is refused if the body contains spelling errors.\nThe brightness and volume of the background video, and the volume of the sound effects,\ncan be set up to 20."],
  ["You now have 5 stars.", "You can no longer edit the title; today’s date is set as the title automatically.\nThe background video, its brightness and volume,\nand the volume of the sound effects can no longer be turned on."],
];
const starNotice = (() => {
  const el = $("star-notice");
  const SHOW_MS = 10000;
  const FADE_MS = 600; // style.css .star-notice transition과 같게
  let autoTimer = null;
  let hideTimer = null;

  function hide() {
    clearTimeout(autoTimer);
    if (el.hidden) return;
    el.classList.remove("is-on");
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      el.hidden = true;
      el.classList.remove("is-drawing");
    }, FADE_MS);
  }
  let shownStars = 0;
  function show(stars) {
    const msg = (LANG === "en" ? STAR_NOTICES_EN : STAR_NOTICES_KO)[stars];
    if (!msg) { hide(); return; }
    shownStars = stars;
    clearTimeout(autoTimer);
    clearTimeout(hideTimer);
    $("star-notice-title").textContent = msg[0];
    $("star-notice-body").textContent = msg[1];
    el.hidden = false;
    el.classList.remove("is-on", "is-drawing");
    void el.offsetWidth;
    el.classList.add("is-on", "is-drawing"); // 외곽선이 그려지며 내용이 페이드인 → 외곽선은 사라짐
    autoTimer = setTimeout(hide, SHOW_MS);
  }
  el.addEventListener("click", hide);
  // 언어가 바뀌면 떠 있는 메시지의 글만 바꿈 (효과는 다시 재생하지 않음)
  onLanguageChange(() => {
    if (el.hidden) return;
    const msg = (LANG === "en" ? STAR_NOTICES_EN : STAR_NOTICES_KO)[shownStars];
    if (msg) { $("star-notice-title").textContent = msg[0]; $("star-notice-body").textContent = msg[1]; }
  });
  return { show, hide };
})();

// =========================================================
// 게이지(일기 작성량)와 별
// - 일기를 저장하면 +25
// - 쓰다가 30초 멈추면 / 다른 탭에 30초 있다 오면: 게이지가 5초간 깜빡임
// - 1분 이상 멈추거나 / 다른 탭에 1분 이상 있다 오면: 명언 후 -3
//   (멈춘 채로 계속 있으면 1분마다 명언 없이 -3)
// - 100이 되면 오른쪽 위에 별이 하나 생기고 게이지는 0으로
// - 별은 최대 5개(오른쪽부터 왼쪽으로, 한 줄). 5개가 되면 별은 회색, 게이지는 100에 고정
// - 시연용 숨은 기능: 별 자리를 Shift+클릭 → 별 +1, Alt+클릭 → 별 -1
// =========================================================
const MAX_STARS = 5;
const gauge = (() => {
  const fill = $("gauge-fill");
  const pointsOut = $("gauge-points");
  const box = $("gauge");
  const state = Object.assign({ points: 0, stars: 0 }, store.get(KEYS.progress, {}));
  state.stars = Math.max(0, Math.min(MAX_STARS, state.stars));
  if (state.stars >= MAX_STARS) state.points = 100;
  const isMax = () => state.stars >= MAX_STARS;

  function save() {
    store.set(KEYS.progress, state);
  }
  function render() {
    fill.style.width = `${state.points}%`;
    pointsOut.textContent = state.points;
    renderStars();
  }
  // 별 개수가 바뀌었을 때: 제한 규칙 다시 적용
  function starsChanged(newOne = false) {
    STARS = state.stars;
    if (isMax()) state.points = 100;
    save();
    renderStars(newOne);
    fill.style.width = `${state.points}%`;
    pointsOut.textContent = state.points;
    applyRestrictions();
    starNotice.show(state.stars); // 별이 늘든 줄든 그 단계의 제한을 알려 줌
  }
  function renderStars(newOne = false) {
    const box = $("stars");
    box.innerHTML = "";
    for (let i = 0; i < state.stars; i++) {
      const star = document.createElement("span");
      star.className = "star" + (newOne && i === state.stars - 1 ? " is-new" : "");
      star.textContent = "★";
      box.appendChild(star);
    }
    box.classList.toggle("is-max", isMax()); // 5개가 되면 회색
    $("gauge").classList.toggle("is-max", isMax()); // 게이지: 빨간 줄무늬, 항상 선명
    box.setAttribute("aria-label", t("stars_label", { n: state.stars, max: isMax() ? t("stars_max") : "" }));
  }
  // 수치가 바뀌는 동안에는 마우스를 올린 것처럼 선명하게
  let movingTimer = null;
  function moving(ms) {
    box.classList.add("is-moving");
    clearTimeout(movingTimer);
    movingTimer = setTimeout(() => box.classList.remove("is-moving"), ms);
  }
  // 숫자가 차오르는 모습
  function countTo(from, to) {
    const start = performance.now();
    const dur = 900;
    function step(now) {
      const t = Math.min(1, (now - start) / dur);
      pointsOut.textContent = Math.round(from + (to - from) * t);
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  // 시연용 숨은 기능
  $("stars").addEventListener("click", (e) => {
    if (!e.shiftKey && !e.altKey) {
      // 그냥 누르면: 지금 단계의 안내 메시지를 다시 보여 줌
      if (state.stars > 0) { sfx.click(); starNotice.show(state.stars); }
      return;
    }
    e.preventDefault();
    const before = state.stars;
    state.stars = Math.max(0, Math.min(MAX_STARS, state.stars + (e.shiftKey ? 1 : -1)));
    if (state.stars === before) return;
    if (before >= MAX_STARS && state.stars < MAX_STARS) state.points = 0; // 5개에서 내려오면 0부터
    sfx.click();
    starsChanged(state.stars > before);
  });

  return {
    render() {
      STARS = state.stars;
      render();
    },
    stars: () => state.stars,
    add(n) {
      if (isMax()) return; // 별 5개: 100에 고정
      const from = state.points;
      const to = Math.max(0, Math.min(100, from + n));
      if (to === from) return;
      pointPop.show(n); // 본문 칸 아래 "+ 25 포인트" / "− 3 포인트"
      moving(to >= 100 ? 1100 + 800 : 950); // 가득 차면 0으로 돌아가는 것까지
      fill.style.width = `${to}%`;
      countTo(from, to);
      if (to >= 100) {
        // 가득 차면 → 별 하나 추가, 게이지는 0으로
        setTimeout(() => {
          state.stars = Math.min(MAX_STARS, state.stars + 1);
          state.points = state.stars >= MAX_STARS ? 100 : 0;
          sfx.save();
          starsChanged(true);
          if (isMax()) return; // 5개째: 게이지는 100 그대로
          box.classList.add("is-resetting");
          fill.style.width = "0%";
          pointsOut.textContent = 0;
          setTimeout(() => box.classList.remove("is-resetting"), 700);
        }, 1100);
      }
      state.points = to;
      save();
    },
    blink() {
      if (isMax()) return; // 별 5개: 게이지 멈춤
      replay(box, "is-blink"); // 5초간 깜빡임 (style.css)
    },
  };
})();

// =========================================================
// 쓰다가 멈춤 / 다른 탭에 갔다 옴 감지
// (제목이나 내용에 글이 있고, Writing 화면에 있을 때만)
// =========================================================
const idle = (() => {
  const BLINK_AFTER = 30 * 1000;
  const PENALTY_AFTER = 60 * 1000;
  let lastActive = Date.now();
  let stage = 0;        // 0: 아직, 1: 깜빡임 했음, 2 이상: 감소한 횟수 + 1
  let hiddenAt = null;

  const writingActive = () => $("writing").classList.contains("is-active");
  const hasWriting = () => titleEl.value.trim() !== "" || textEl.value.trim() !== "";

  function reset() {
    lastActive = Date.now();
    stage = 0;
  }
  function penalty(withQuote) {
    if (withQuote) quoteOverlay.show().then(() => gauge.add(-3));
    else gauge.add(-3);
  }

  // 1초마다 확인
  setInterval(() => {
    if (document.hidden || quoteOverlay.isShowing()) return;   // 잠시 멈춤 (시간은 이어서 셈)
    if (STARS < 3 || !writingActive() || !hasWriting() || !postsEl.hidden) {  // 별 3개 미만이거나 쓰는 중이 아니면 처음부터
      reset();
      return;
    }
    const idleMs = Date.now() - lastActive;
    if (stage === 0 && idleMs >= BLINK_AFTER) {
      stage = 1;
      gauge.blink();
    } else if (stage >= 1 && idleMs >= PENALTY_AFTER * stage) {
      penalty(stage === 1);   // 처음 1분은 명언과 함께, 그 뒤 1분마다는 명언 없이
      stage += 1;
    }
  }, 1000);

  // 다른 탭·창에 갔다가 돌아왔을 때
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      hiddenAt = Date.now();
      return;
    }
    if (hiddenAt === null) return;
    const away = Date.now() - hiddenAt;
    hiddenAt = null;
    if (STARS >= 3 && writingActive() && hasWriting() && !quoteOverlay.isShowing()) {
      if (away >= PENALTY_AFTER) penalty(true);
      else if (away >= BLINK_AFTER) gauge.blink();
    }
    reset();
  });

  // 글을 쓰면 멈춤 시간을 처음부터
  ["input", "keydown"].forEach((ev) => {
    titleEl.addEventListener(ev, reset);
    textEl.addEventListener(ev, reset);
  });

  return { reset };
})();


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

const URL_HINT = "url_hint"; // 키 (showUrlMessage가 번역)
const SETTINGS_DEFAULTS = { url: "", lighting: 80, sound: 50, effects: 50 };
const SETTINGS_VERSION = 2; // 기본값을 80/50/50으로 바꾸면서 모두 한 번 초기화 (2026-12-09)
let settings = Object.assign({}, SETTINGS_DEFAULTS, store.get(KEYS.settings, {}));
if (settings.v !== SETTINGS_VERSION) {
  settings = Object.assign({}, settings, { lighting: 80, sound: 50, effects: 50, v: SETTINGS_VERSION });
  store.set(KEYS.settings, settings);
}
let activeBackend = null;  // 현재 재생 중인 방식 (html5Backend 또는 youtubeBackend)
let soundUnlocked = false; // 브라우저 자동재생 정책: 첫 클릭 전에는 음소거로만 재생 가능

function saveSettings() {
  store.set(KEYS.settings, settings);
}

// text: STR의 키면 지금 언어로 번역(언어를 바꾸면 다시 그림), 아니면 그대로
let lastUrlMessage = ["", false, {}];
function showUrlMessage(text, isError = false, vars = {}) {
  lastUrlMessage = [text, isError, vars];
  urlMessage.textContent = text in STR.ko ? t(text, vars) : text;
  urlMessage.style.color = isError ? "var(--accent-red)" : "";
}
onLanguageChange(() => showUrlMessage(...lastUrlMessage));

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
  if (activeBackend === html5Backend) showUrlMessage("url_changed");
});
videoEl.addEventListener("error", () => {
  if (activeBackend !== html5Backend || !videoEl.getAttribute("src")) return;
  showUrlMessage("url_load_fail", true);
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
      reject(new Error("yt_api_fail"));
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
              showUrlMessage("url_changed");
            }
            updatePlayButton();
          },
          onError: (e) => {
            const reasons = {
              2: "yt_bad_id",
              100: "yt_not_found",
              101: "yt_blocked",
              150: "yt_blocked",
              153: "yt_local",
            };
            showUrlMessage(reasons[e.data] || "yt_error", true, { code: e.data });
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
    showUrlMessage("url_need_http", true);
    return;
  }
  // https 페이지에서는 http 영상이 차단됨 (mixed content)
  if (location.protocol === "https:" && parsed.protocol === "http:") {
    showUrlMessage("url_https_only", true);
    return;
  }

  const isYouTube = !!getYouTubeId(url);
  if (isYouTube && location.protocol === "file:") {
    showUrlMessage("url_file", true);
    // 그래도 시도는 해 봄
  } else {
    showUrlMessage("url_loading");
  }

  const next = isYouTube ? youtubeBackend : html5Backend;
  if (activeBackend && activeBackend !== next) activeBackend.unload();
  activeBackend = next;

  try {
    await next.load(url);
  } catch (err) {
    showUrlMessage(err.message, true);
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
  if (STARS >= 5) {
    rejectUrl();
    return;
  }
  sfx.click();
  setBackground(urlInput.value);
});

// ---------- 재생/정지 버튼 ----------
function updatePlayButton() {
  applyLighting(); // 영상이 생기거나 없어질 때 어둡게 하는 막도 함께
  const playing = !!activeBackend && activeBackend.isPlaying();
  playBtn.classList.toggle("is-playing", playing);
  playBtn.setAttribute("aria-label", playing ? t("pause") : t("play"));
}

playBtn.addEventListener("click", () => {
  sfx.click();
  if (!activeBackend) {
    showUrlMessage("url_need_video", true);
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
  // 밝기 100 → 막 투명, 밝기 0 → 막 거의 검정. 영상이 없을 때는 바탕을 어둡게 하지 않음
  const dim = activeBackend ? ((100 - lightingEl.value) / 100) * 0.9 : 0;
  $("bg-dim").style.opacity = dim;
}

function applySound() {
  const v = Number(soundEl.value);
  if (activeBackend) activeBackend.setVolume(v, !soundUnlocked || v === 0);
}

// ---------- 별에 따른 상한 (별이 늘수록 쌓임) ----------
//  ★1 사운드·이펙트 ≤ 60 / ★2 라이팅 ≤ 50 / ★3 셋 다 ≤ 30 / ★4 라이팅·사운드 ≤ 15
//  ★5 셋 다 0으로 고정 + URL 칸 잠금 + 틀어져 있던 영상 정지
function bgLimits() {
  const lim = { lighting: 100, sound: 100, effects: 100 };
  // ★1: 80, ★2: 60, ★3: 40, ★4: 20, ★5: 0 (화면 밝기·음량·효과음 모두)
  const cap = [100, 80, 60, 40, 20, 0][Math.min(STARS, 5)];
  for (const k of Object.keys(lim)) lim[k] = cap;
  return lim;
}
const sliderOf = { lighting: lightingEl, sound: soundEl, effects: effectsEl };

// 넘을 수 없는 구간을 빨간 줄무늬로 (style.css의 input.is-limited)
function paintLimit(el, limit) {
  el.style.setProperty("--limit", `${limit}%`);
  el.classList.toggle("is-limited", limit < 100);
  el.disabled = limit <= 0;
}

function setSetting(key, value) {
  settings[key] = value;
  sliderOf[key].value = value;
  if (key === "lighting") applyLighting();
  if (key === "sound") applySound();
  if (key === "effects") sfx.setVolume(value / 100);
  saveSettings();
}

let bgLockedVideo = false;
function applyBackgroundLimits() {
  const lim = bgLimits();
  for (const key of Object.keys(sliderOf)) {
    paintLimit(sliderOf[key], lim[key]);
    if (settings[key] > lim[key]) setSetting(key, lim[key]); // 지금 값이 상한보다 높으면 강제로 맞춤
  }
  // ★5: URL 칸 잠금 + 영상 정지
  const locked = STARS >= 5;
  urlInput.readOnly = locked;
  $("url-form").classList.toggle("is-locked", locked);
  // 영상 건너뛰기 버튼·안내 문구도 흐려지고 작동 안 함
  const modeRow = document.querySelector(".video-mode-row");
  modeRow.classList.toggle("is-locked", locked);
  $("video-mode-btn").disabled = locked;
  $("video-mode-btn").setAttribute("aria-disabled", locked);
  if (locked && activeBackend && !bgLockedVideo) clearBackground();
  if (locked) {
    // ★5: URL 칸은 비우고 아래 안내도 없앰 (저장된 주소는 남겨 둠)
    urlInput.value = "";
    showUrlMessage("");
  } else if (bgLockedVideo) {
    // 별이 줄어 잠김이 풀리면: 지난 주소와 안내를 되돌림
    showUrlIntro();
  }
  bgLockedVideo = locked;
}

// 슬라이더를 상한보다 높게 끌면 상한에서 멈춤
function bindSlider(key, onChange) {
  sliderOf[key].addEventListener("input", () => {
    const lim = bgLimits()[key];
    let v = Number(sliderOf[key].value);
    if (v > lim) {
      v = lim;
      sliderOf[key].value = lim;
    }
    onChange(v);
  });
}
bindSlider("lighting", (v) => setSetting("lighting", v));
bindSlider("sound", (v) => {
  soundUnlocked = true; // 슬라이더를 만졌다면 소리를 원한다는 뜻
  setSetting("sound", v);
});
bindSlider("effects", (v) => setSetting("effects", v));

// ★5에서 URL 칸을 누르면: 빨간 Cross Bar 효과(위 절반은 왼쪽에서, 아래 절반은 오른쪽에서) + 변화 없음
// 참고: alphardex, "Button Collection" (CodePen VwwVLdM) 의 Cross Bar
function rejectUrl() {
  replay($("url-form"), "is-crossbar");
  sfx.error();
  showUrlMessage("");
}
urlInput.addEventListener("pointerdown", (e) => {
  if (STARS < 5) return;
  e.preventDefault();
  rejectUrl();
});
urlInput.addEventListener("focus", () => {
  if (STARS < 5) return;
  urlInput.blur();
});
effectsEl.addEventListener("change", () => sfx.click()); // 놓았을 때 크기 미리 듣기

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
  ytFrame().classList.add("is-hidden");
  // 처음 들어왔을 때는 아무 영상도 재생하지 않음.
  // 지난번 주소는 입력칸에만 채워 두어 Enter 한 번이면 다시 틀 수 있게 함.
  if (STARS >= 5) return; // ★5: URL 칸 잠김 — 지난 주소·안내를 보여 주지 않음
  showUrlIntro();
}
// 지난번 주소가 있으면 칸에 채워 두고 안내, 없으면 기본 안내
function showUrlIntro() {
  if (settings.url) {
    urlInput.value = settings.url;
    showUrlMessage("url_last");
  } else {
    urlInput.value = "";
    showUrlMessage(URL_HINT);
  }
}

// =========================================================
// 영상 조작 모드 — 유튜브 광고의 '건너뛰기'를 직접 누를 수 있게 함
// (유튜브 정책상 광고를 코드로 건너뛰거나 막을 수는 없음)
// 켜면: UI를 숨기고, 영상이 잘리지 않게 화면 안에 다 보이도록 맞추고,
//       영상이 클릭을 받도록 함. Esc나 '돌아가기'로 원래대로.
// =========================================================
const videoModeBtn = $("video-mode-btn");
const videoModeExit = $("video-mode-exit");

function setVideoMode(on) {
  if (on && STARS >= 5) return; // ★5: 영상 기능 잠김
  if (on && !activeBackend) {
    showUrlMessage("need_video_first", true);
    sfx.error();
    return;
  }
  document.body.classList.toggle("is-video-mode", on);
  videoModeExit.hidden = !on;
  sfx.click();
  if (on) videoModeExit.focus();
  else videoModeBtn.focus();
}

videoModeBtn.addEventListener("click", () => setVideoMode(true));
videoModeExit.addEventListener("click", () => setVideoMode(false));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && document.body.classList.contains("is-video-mode")) setVideoMode(false);
});


// ---------- 시작 ----------
// 접속 화면: 주소로 열거나 새로고침할 때마다 먼저 나타남. 아무 데나 누르면(또는 Enter) 사라짐
(() => {
  const intro = $("intro");
  if (!intro) return;
  intro.focus({ preventScroll: true });
  // 제목을 글자 하나씩 나눔 → 4초 뒤(바탕이 다 걷힌 뒤) 위에서 아래로 한 글자씩 내려옴, 안내 문구는 페이드인
  const title = intro.querySelector(".intro__title");
  const text = title.textContent;
  title.setAttribute("aria-label", text);
  title.textContent = "";
  [...text].forEach((ch, i) => {
    const box = document.createElement("span");
    box.className = "intro__ch";
    box.setAttribute("aria-hidden", "true");
    const inner = document.createElement("span");
    inner.textContent = ch === " " ? "\u00a0" : ch;
    inner.style.animationDelay = `${i * 95}ms`;
    box.appendChild(inner);
    title.appendChild(box);
  });
  setTimeout(() => intro.classList.add("is-ready"), 4000); // 바탕이 완전 검정 → 반투명으로 바뀐 뒤
  let done = false;
  function enter(e) {
    if (done) return;
    if (e.type === "keydown" && !["Enter", " "].includes(e.key)) return;
    e.preventDefault();
    done = true;
    sfx.click();
    intro.classList.add("is-leaving");
    setTimeout(() => intro.remove(), 600);
    idle.reset();
  }
  intro.addEventListener("click", enter);
  intro.addEventListener("keydown", enter);
})();
gauge.render();
applyRestrictions();
restoreDraft();
updateBadges();
autosize();
renderEntries();
restoreBackground();
// 언어가 바뀌면: 안내 문구(별 단계별)·일기 목록·별·재생 버튼 이름을 다시 그림
onLanguageChange(() => {
  applyRestrictions();
  renderEntries();
  gauge.render();
  updatePlayButton();
});

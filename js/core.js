'use strict';
// ===== Hilfsfunktionen =====
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const DAY = 864e5;
const dk = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const svg = p => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
const IC = {
  spk: svg('<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>'),
  mic: svg('<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v1a7 7 0 0 0 14 0v-1M12 18v4"/>'),
  x: svg('<path d="M18 6 6 18M6 6l12 12"/>'),
  send: svg('<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  back: svg('<path d="m15 18-6-6 6-6"/>'),
  trash: svg('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>'),
  edit: svg('<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'),
  spark: svg('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>'),
  check: svg('<path d="M20 6 9 17l-5-5"/>')
};

// ===== Sprachen =====
const LANGS = {
  en: { name: 'Englisch', self: 'English', code: 'EN', tts: 'en-US', color: '#2f5bd3', en: 'English' },
  fr: { name: 'Französisch', self: 'Français', code: 'FR', tts: 'fr-FR', color: '#c8363d', en: 'French' },
  nl: { name: 'Niederländisch', self: 'Nederlands', code: 'NL', tts: 'nl-NL', color: '#d9650f', en: 'Dutch' },
  ko: { name: 'Koreanisch', self: '한국어', code: 'KO', tts: 'ko-KR', color: '#0f7f68', en: 'Korean' }
};

// ===== Lerninhalte aufbereiten =====
const CONCEPTS = [];
{
  let u = 0;
  for (const line of RAW_DE.split('\n')) {
    if (!line.trim()) continue;
    if (line[0] === '#') { u++; continue; }
    const [de, exDe] = line.split('|');
    CONCEPTS.push({ id: 'c' + (CONCEPTS.length + 1), unit: u, de, exDe });
  }
}
const CMAP = Object.fromEntries(CONCEPTS.map(c => [c.id, c]));
const VOCAB = {};
for (const l in RAW) {
  VOCAB[l] = {};
  RAW[l].split('\n').forEach((line, i) => { const [w, ex, note] = line.split('|'); if (CONCEPTS[i]) VOCAB[l][CONCEPTS[i].id] = { w, ex, note: note || '' }; });
}

// ===== Koreanische Umschrift (vereinfachte Revidierte Romanisierung) =====
const RI = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
const RM = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
const RF = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];
const RLIA = { 1: 'g', 2: 'kk', 4: 'n', 7: 'd', 8: 'r', 16: 'm', 17: 'b', 19: 's', 20: 'ss', 22: 'j', 23: 'ch', 24: 'k', 25: 't', 26: 'p', 27: '' };
const JI = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JM = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
function roman(s) {
  const parts = []; let prevF = -1;
  for (const ch of s) {
    const c = ch.charCodeAt(0) - 0xAC00;
    if (c >= 0 && c < 11172) {
      const i = Math.floor(c / 588), m = Math.floor((c % 588) / 28), f = c % 28;
      if (i === 11 && prevF > 0 && RLIA[prevF] !== undefined) { const p = parts[parts.length - 1]; p.f = ''; p.i2 = RLIA[prevF]; }
      parts.push({ i: RI[i], m: RM[m], f: RF[f] }); prevF = f;
    } else { parts.push({ raw: ch }); prevF = -1; }
  }
  let out = '';
  parts.forEach((p, k) => { if (p.raw !== undefined) { out += p.raw; return; } out += p.i + p.m + p.f; if (p.i2 !== undefined && parts[k + 1]) parts[k + 1].i = p.i2; });
  return out;
}
const syl = (i, m) => String.fromCharCode(0xAC00 + (JI.indexOf(i) * 21 + JM.indexOf(m)) * 28);

// ===== Speicher =====
const KEY = 'polyglott-v1';
const DEF = () => ({
  v: 1, active: null,
  settings: {
    goalMin: 15, newPerDay: 10, assistant: 'chatgpt', rate: 0.9, autoSpeak: true, romanize: true, voice: {},
    ai: { provider: 'none', gemini: { key: '', model: 'gemini-flash-latest' }, groq: { key: '', model: 'llama-3.3-70b-versatile' },
      openai: { url: 'http://localhost:11434/v1', key: '', model: 'llama3.2' }, webllm: { model: 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC' } }
  },
  langs: {}
});
function deepMerge(a, b) {
  for (const k in b) {
    if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) deepMerge(a[k], b[k]);
    else a[k] = b[k];
  }
  return a;
}
let S = DEF();
let storageOK = true;
try { const raw = localStorage.getItem(KEY); if (raw) S = deepMerge(DEF(), JSON.parse(raw)); } catch (e) { storageOK = false; }
let saveT;
function save() { clearTimeout(saveT); saveT = setTimeout(saveNow, 250); }
function saveNow() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { storageOK = false; } }
addEventListener('pagehide', saveNow);
const L = (l = S.active) => S.langs[l] || (S.langs[l] = { since: Date.now(), cards: {}, custom: {}, log: {}, hangul: {}, chat: [], scene: null, tutor: [], dict: [], cefr: '' });
const LG = (l = S.active) => { const g = L(l).log, k = dk(); return g[k] || (g[k] = { sec: 0, rev: 0, neu: 0, ok: 0 }); };

function item(id, l = S.active) {
  if (id[0] === 'c') { const c = CMAP[id], v = VOCAB[l]?.[id]; if (!c || !v) return null; return { id, w: v.w, de: c.de, ex: v.ex, exDe: c.exDe, note: v.note, unit: c.unit, builtin: true }; }
  const u = L(l).custom[id]; return u ? { id, ...u } : null;
}
const allItems = (l = S.active) => [...CONCEPTS.map(c => item(c.id, l)), ...Object.keys(L(l).custom).map(id => item(id, l))].filter(Boolean);
function addCard(id, l = S.active) {
  const cs = L(l).cards;
  if (!cs[id]) cs[id] = { reps: 0, lapses: 0, s: 0, d: 0, last: 0, due: Date.now(), added: Date.now() };
  save(); return cs[id];
}
const learned = (l = S.active) => Object.values(L(l).cards).filter(c => c.reps > 0).length;
const solid = (l = S.active) => Object.values(L(l).cards).filter(c => c.reps > 0 && c.s >= 21).length;
const dueIds = (l = S.active) => { const now = Date.now(), cs = L(l).cards; return Object.keys(cs).filter(id => cs[id].reps > 0 && cs[id].due <= now && item(id, l)).sort((a, b) => cs[a].due - cs[b].due); };
function newPool(l = S.active, unit = null) {
  const cs = L(l).cards;
  const added = Object.keys(cs).filter(id => cs[id].reps === 0 && item(id, l) && (!unit || item(id, l).unit === unit));
  const fresh = CONCEPTS.filter(c => !cs[c.id] && (!unit || c.unit === unit)).map(c => c.id);
  return [...added, ...fresh];
}
const newLeft = (l = S.active) => Math.max(0, S.settings.newPerDay - LG(l).neu);
function streak(l = S.active) {
  const g = L(l).log, d = new Date(); let n = 0;
  const has = k => g[k] && (g[k].sec >= 60 || g[k].rev > 0);
  if (!has(dk(d))) d.setDate(d.getDate() - 1);
  while (has(dk(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function level(l = S.active) {
  const k = learned(l), s = solid(l);
  const n = k * 0.6 + s * 0.4;
  return n < 50 ? 'A0' : n < 300 ? 'A1' : n < 800 ? 'A2' : n < 1600 ? 'B1' : n < 3000 ? 'B2' : 'C1';
}
const cefr = (l = S.active) => L(l).cefr || level(l);

// ===== FSRS-Algorithmus (Free Spaced Repetition Scheduler, Standardparameter) =====
const W = [0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192, 1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621];
const FACTOR = 19 / 81, DECAY = -0.5;
const retrievability = (t, s) => Math.pow(1 + FACTOR * t / s, DECAY);
const clampD = d => Math.min(10, Math.max(1, d));
const initD = g => clampD(W[4] - Math.exp(W[5] * (g - 1)) + 1);
// g: 1 = nicht gewusst, 2 = schwer, 3 = gut, 4 = leicht
function review(c, g, now = Date.now()) {
  if (!c.reps) { c.s = W[g - 1]; c.d = initD(g); }
  else {
    const t = Math.max(0, (now - c.last) / DAY), r = retrievability(t, c.s);
    if (t < 1) c.s = c.s * Math.exp(W[17] * (g - 3 + W[18]));
    else if (g === 1) { c.s = Math.min(c.s, W[11] * Math.pow(c.d, -W[12]) * (Math.pow(c.s + 1, W[13]) - 1) * Math.exp(W[14] * (1 - r))); c.lapses++; }
    else c.s = c.s * (1 + Math.exp(W[8]) * (11 - c.d) * Math.pow(c.s, -W[9]) * (Math.exp(W[10] * (1 - r)) - 1) * (g === 2 ? W[15] : 1) * (g === 4 ? W[16] : 1));
    const d2 = c.d - W[6] * (g - 3) * (10 - c.d) / 9;
    c.d = clampD(W[7] * initD(4) + (1 - W[7]) * d2);
  }
  c.s = Math.min(36500, Math.max(0.1, c.s));
  c.reps++; c.last = now;
  if (g === 1) c.due = now + 10 * 60e3;
  else c.due = now + Math.min(365, Math.max(1, Math.round(c.s))) * DAY - 2 * 3600e3; // Zielbehaltensquote 90 %
  return c;
}
const fmtDue = c => { const d = Math.round((c.due - Date.now()) / DAY); return c.reps === 0 ? 'neu' : c.due <= Date.now() ? 'fällig' : d <= 1 ? 'morgen' : 'in ' + d + ' Tagen'; };

// ===== Sprachausgabe =====
let voices = [];
const loadVoices = () => { try { voices = speechSynthesis.getVoices(); } catch (e) { } };
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
const langVoices = l => voices.filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(l));
const hasTTS = l => 'speechSynthesis' in window && (langVoices(l).length > 0 || voices.length === 0);
const clean = w => String(w).replace(/\s*\(.*?\)/g, '').split(/\s+\/\s+/)[0].replace('…', '').trim();
function say(text, l = S.active, rate) {
  if (!('speechSynthesis' in window) || !text) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = LANGS[l].tts;
    const pref = S.settings.voice[l];
    const vs = langVoices(l);
    const v = vs.find(v => v.voiceURI === pref) || vs.find(v => v.lang.replace('_', '-') === LANGS[l].tts) || vs[0];
    if (v) u.voice = v;
    u.rate = rate || S.settings.rate;
    speechSynthesis.speak(u);
  } catch (e) { }
}

// ===== Spracherkennung =====
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let recog = null;
function listen(l = S.active) {
  return new Promise((res, rej) => {
    if (!SR) return rej(new Error('Spracherkennung wird in diesem Browser nicht unterstützt. Am besten Chrome oder Edge nutzen.'));
    try { speechSynthesis.cancel(); } catch (e) { }
    const r = new SR(); recog = r;
    r.lang = LANGS[l].tts; r.interimResults = false; r.maxAlternatives = 5;
    let done = false;
    r.onresult = e => { done = true; res([...e.results[0]].map(a => a.transcript)); };
    r.onerror = e => { done = true; rej(new Error(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Kein Zugriff aufs Mikrofon. Bitte im Browser erlauben.' : e.error === 'no-speech' ? 'Nichts gehört. Versuch es noch einmal.' : e.error === 'network' ? 'Die Spracherkennung braucht eine Internetverbindung.' : 'Spracherkennung: ' + e.error)); };
    r.onend = () => { recog = null; if (!done) res([]); };
    try { r.start(); } catch (e) { rej(e); }
  });
}

// ===== Antworten prüfen =====
const ARTS = { en: ['the ', 'a ', 'an ', 'to '], fr: ['le ', 'la ', 'les ', "l'", 'un ', 'une ', 'du ', 'de la '], nl: ['de ', 'het ', 'een '], ko: [] };
const unaccent = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC');
const norm = s => String(s).toLowerCase().replace(/[’`´]/g, "'").replace(/[.,!?¿¡;:"«»„“”()…\-–]/g, ' ').replace(/\s+/g, ' ').trim();
const variants = w => String(w).replace(/\s*\(.*?\)/g, '').split(/\s*\/\s*/).map(norm).filter(Boolean);
function lev(a, b) {
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let p = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return p[n];
}
const similarity = (a, b) => { a = unaccent(norm(a)).replace(/\s/g, ''); b = unaccent(norm(b)).replace(/\s/g, ''); return 1 - lev(a, b) / Math.max(a.length, b.length, 1); };
function check(input, w, l = S.active) {
  const a = norm(input); if (!a) return { g: 1 };
  const vs = variants(w);
  const noArt = s => { for (const p of ARTS[l]) if (s.startsWith(p)) return s.slice(p.length); return s; };
  const sq = s => l === 'ko' ? s.replace(/\s/g, '') : s;
  for (const v of vs) if (sq(a) === sq(v)) return { g: 3, msg: 'Richtig!' };
  for (const v of vs) if (sq(unaccent(a)) === sq(unaccent(v))) return { g: 2, msg: 'Fast richtig. Achte auf die Akzente.' };
  for (const v of vs) if (noArt(unaccent(a)) === noArt(unaccent(v))) {
    const missing = noArt(v) !== v && noArt(a) === a && (l === 'fr' || l === 'nl');
    return { g: missing ? 2 : 3, msg: missing ? 'Richtig, aber lerne den Artikel mit!' : 'Richtig!' };
  }
  for (const v of vs) { const x = noArt(unaccent(a)), y = noArt(unaccent(v)); const d = lev(x, y); if ((d === 1 && y.length >= 4) || (d === 2 && y.length >= 9)) return { g: 2, msg: 'Fast richtig. Kleiner Tippfehler.' }; }
  return { g: 1 };
}

// ===== KI-Anbindung =====
const AI_NAMES = { none: 'Keine KI', gemini: 'Google Gemini', groq: 'Groq', openai: 'Ollama / OpenAI-kompatibel', webllm: 'Im Browser (WebLLM)' };
const aiOn = () => S.settings.ai.provider !== 'none';
let webEngine = null, webEngineP = null;
async function webllmEngine() {
  if (webEngine) return webEngine;
  if (!navigator.gpu) throw new Error('Dieser Browser unterstützt kein WebGPU. WebLLM braucht ein aktuelles Chrome oder Edge, am besten am PC.');
  webEngineP = webEngineP || (async () => {
    const w = await import('https://esm.run/@mlc-ai/web-llm');
    return w.CreateMLCEngine(S.settings.ai.webllm.model, { initProgressCallback: r => progress(r.text, r.progress) });
  })();
  try { webEngine = await webEngineP; } catch (e) { webEngineP = null; throw e; } finally { progress(null); }
  return webEngine;
}
function progress(text, p) {
  let el = $('#prog');
  if (text == null) { el && el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'prog'; el.className = 'toast'; el.style.bottom = '150px'; document.body.append(el); }
  el.innerHTML = '<div class="small">' + esc(text) + '</div><div class="bar" style="margin-top:6px;background:rgb(127 127 127/.4)"><i style="width:' + Math.round((p || 0) * 100) + '%"></i></div>';
}
async function ai(system, msgs, { json = false, temp = 0.7 } = {}) {
  const A = S.settings.ai, p = A.provider;
  if (p === 'none') throw new Error('Noch keine KI eingerichtet. Unter Einstellungen → KI-Tutor kannst du einen kostenlosen Anbieter wählen.');
  try {
    if (p === 'gemini') {
      if (!A.gemini.key) throw new Error('Bitte zuerst den Gemini-API-Key in den Einstellungen eintragen.');
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(A.gemini.model.trim()) + ':generateContent', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': A.gemini.key.trim() },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: msgs.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })), generationConfig: { temperature: temp, ...(json ? { responseMimeType: 'application/json' } : {}) } })
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error('Gemini meldet: ' + (d.error?.message || 'Fehler ' + r.status));
      return (d.candidates?.[0]?.content?.parts || []).map(x => x.text || '').join('');
    }
    if (p === 'groq' || p === 'openai') {
      const c = p === 'groq' ? { url: 'https://api.groq.com/openai/v1', key: A.groq.key, model: A.groq.model } : A.openai;
      if (p === 'groq' && !c.key) throw new Error('Bitte zuerst den Groq-API-Key in den Einstellungen eintragen.');
      const h = { 'Content-Type': 'application/json' }; if (c.key) h.Authorization = 'Bearer ' + c.key.trim();
      const send = async useJson => {
        const body = { model: c.model.trim(), messages: [{ role: 'system', content: system }, ...msgs], temperature: temp };
        if (useJson) body.response_format = { type: 'json_object' };
        const r = await fetch(c.url.trim().replace(/\/$/, '') + '/chat/completions', { method: 'POST', headers: h, body: JSON.stringify(body) });
        const d = await r.json().catch(() => ({}));
        return { r, d };
      };
      let { r, d } = await send(json);
      if (!r.ok && json && r.status === 400) ({ r, d } = await send(false));
      if (!r.ok) throw new Error(AI_NAMES[p] + ' meldet: ' + (d.error?.message || d.error || 'Fehler ' + r.status));
      return d.choices?.[0]?.message?.content || '';
    }
    if (p === 'webllm') {
      const eng = await webllmEngine();
      const out = await eng.chat.completions.create({ messages: [{ role: 'system', content: system }, ...msgs], temperature: temp, ...(json ? { response_format: { type: 'json_object' } } : {}) });
      return out.choices[0].message.content;
    }
  } catch (e) {
    if (e instanceof TypeError) throw new Error('Keine Verbindung zum KI-Dienst. Prüfe die Internetverbindung (bei Ollama: läuft es und ist OLLAMA_ORIGINS gesetzt?). In der Claude-Vorschau sind externe Verbindungen gesperrt.');
    throw e;
  }
}
function parseJSON(t) {
  t = String(t || '').replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
  try { return JSON.parse(t); } catch (e) { }
  const m = t.match(/\{[\s\S]*\}/); if (m) { try { return JSON.parse(m[0]); } catch (e) { } }
  return null;
}
async function aiJSON(system, msgs, opts = {}) {
  const t = await ai(system, msgs, { ...opts, json: true });
  const j = parseJSON(t);
  if (!j) throw new Error('Die KI hat keine verwertbare Antwort geliefert. Bitte nochmal versuchen (kleine Modelle scheitern manchmal am Format).');
  return j;
}

// ===== Mini-Markdown für KI-Texte =====
function md(t) {
  const h = esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*\w])\*(?!\s)([^*\n]+?)\*/g, '$1<i>$2</i>').replace(/`([^`\n]+)`/g, '<code>$1</code>');
  let out = '', inL = false;
  for (const ln of h.split('\n')) {
    const m = ln.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)/);
    if (m) { if (!inL) { out += '<ul>'; inL = true; } out += '<li>' + m[1] + '</li>'; continue; }
    if (inL) { out += '</ul>'; inL = false; }
    const hm = ln.match(/^#{1,4}\s+(.*)/);
    if (hm) out += '<h3>' + hm[1] + '</h3>'; else if (ln.trim()) out += '<p>' + ln + '</p>';
  }
  return out + (inL ? '</ul>' : '');
}

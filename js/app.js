'use strict';
{
// ===== Zustand der Oberfläche =====
const ui = { unit: null, lsub: null, ksearch: '', dictDir: 'de', dictQ: '', dictRes: null, dictBusy: false, talk: 'chat', busy: false, reading: null, readTr: false };
let view = 'heute';

const SCENES = [
  { id: 'vorstellen', t: 'Sich vorstellen', d: 'Name, Herkunft, Beruf, Hobbys' },
  { id: 'cafe', t: 'Im Café bestellen', d: 'Getränke und Snacks bestellen, bezahlen' },
  { id: 'weg', t: 'Nach dem Weg fragen', d: 'Bahnhof, Hotel, Museum finden' },
  { id: 'hotel', t: 'Im Hotel einchecken', d: 'Reservierung, Zimmer, Frühstück' },
  { id: 'markt', t: 'Einkaufen', d: 'Auf dem Markt oder im Laden, Preise erfragen' },
  { id: 'restaurant', t: 'Im Restaurant', d: 'Tisch, Speisekarte, Wünsche, Rechnung' },
  { id: 'arzt', t: 'Beim Arzt', d: 'Beschwerden beschreiben' },
  { id: 'wochenende', t: 'Smalltalk', d: 'Wetter, Wochenende, Pläne' },
  { id: 'frei', t: 'Freies Gespräch', d: 'Über alles, was dich interessiert' }
];
const LEVELS = [['', 'Automatisch (nach Lernstand)'], ['A0', 'A0 – ganz ohne Vorkenntnisse'], ['A1', 'A1 – Anfänger'], ['A2', 'A2 – Grundlagen'], ['B1', 'B1 – Mittelstufe'], ['B2', 'B2 – gute Kenntnisse'], ['C1', 'C1 – fortgeschritten']];

// ===== Kleine Bausteine =====
const spk = (text, l = S.active, cls = 'speak') => '<button class="' + cls + '" data-act="say" data-t="' + esc(text) + '" data-l="' + l + '" aria-label="Vorlesen">' + IC.spk + '</button>';
const rom = w => S.active === 'ko' && S.settings.romanize ? '<span class="muted small"> [' + esc(roman(w)) + ']</span>' : '';
const ko = () => S.active === 'ko' ? ' ko' : '';
const romLine = (t, cls = 'muted small') => S.active === 'ko' && S.settings.romanize && /[\uAC00-\uD7A3]/.test(t || '') ? '<span class="' + cls + '" style="display:block">[' + esc(roman(t)) + ']</span>' : '';
// Koreanische Stellen in deutschen Texten (z. B. Notizen) antippbar machen, mit Umschrift
function linkKo(t) {
  const re = /[\uAC00-\uD7A3]+(?:\s+[\uAC00-\uD7A3]+)*/g; let out = '', last = 0, m;
  while ((m = re.exec(t))) {
    out += esc(t.slice(last, m.index)) + '<span class="kt ko" data-act="say" data-t="' + esc(m[0]) + '" data-l="ko">' + esc(m[0]) + '</span>' + (S.settings.romanize ? ' <span class="muted">[' + esc(roman(m[0])) + ']</span>' : '');
    last = m.index + m[0].length;
  }
  return out + esc(t.slice(last));
}
function pronScore(alts, it) {
  const r = x => S.active === 'ko' ? roman(x) : x; // Koreanisch buchstabenweise vergleichen (feiner als Silben)
  const best = Math.max(0, ...alts.map(a => Math.max(...variants(it.w).map(v => similarity(r(a), r(v))))));
  const pct = Math.round(best * 100);
  const lvl = best >= 0.9 ? 'ok' : best >= 0.6 ? 'hard' : 'bad';
  return { best, pct, lvl, html: '<div class="pron ' + lvl + '"><b>' + pct + ' %</b><span>' + (lvl === 'ok' ? 'Sehr gut ausgesprochen!' : lvl === 'hard' ? 'Fast! Hör dir das Original nochmal an.' : 'Das klang noch anders. Nochmal versuchen?') + '<br><span class="tiny">Erkannt: „' + esc(alts[0] || '') + '“</span></span></div>' };
}
function toast(msg, ms = 2600) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.append(t);
  setTimeout(() => t.remove(), ms);
}
function modal(html, cls = '') {
  closeModal();
  const m = document.createElement('div'); m.className = 'modal'; m.id = 'modal';
  m.innerHTML = '<div class="sheet ' + cls + '" role="dialog" aria-modal="true">' + html + '</div>';
  m.addEventListener('click', e => { if (e.target === m) closeModal(); });
  document.body.append(m);
  setTimeout(() => $('#modal input,#modal textarea')?.focus(), 50);
  return m;
}
const closeModal = () => $('#modal')?.remove();
function ask(text, ok = 'OK', danger = false) {
  return new Promise(res => {
    const m = modal('<p style="font-size:18px">' + esc(text) + '</p><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn" id="aN">Abbrechen</button><button class="btn pri" id="aY" ' + (danger ? 'style="background:var(--bad);border-color:var(--bad)"' : '') + '>' + esc(ok) + '</button></div>');
    $('#aN', m).onclick = () => { closeModal(); res(false); };
    $('#aY', m).onclick = () => { closeModal(); res(true); };
  });
}

// ===== Sprache anwenden =====
function applyLang() {
  const l = S.active, c = l ? LANGS[l].color : '#2f5bd3';
  document.documentElement.style.setProperty('--acc', c);
  $('meta[name=theme-color]').content = c;
  $('#langBadge').textContent = l ? LANGS[l].code : '–';
  $('#langName').textContent = l ? LANGS[l].name : 'Sprache wählen';
}
function setLang(l) {
  S.active = l; L(l); save(); closeModal(); ui.unit = null; ui.lsub = null; ui.dictRes = null; ui.reading = null;
  applyLang(); render();
  toast('Aktive Sprache: ' + LANGS[l].name);
}
function langPicker() {
  modal('<h2>Welche Sprache lernst du jetzt?</h2><p class="muted">Du kannst jederzeit wechseln. Jede Sprache hat ihren eigenen Lernstand.</p>' +
    Object.entries(LANGS).map(([k, v]) => {
      const st = S.langs[k];
      const info = st ? learned(k) + ' Wörter gelernt · Serie ' + streak(k) + ' Tage' : 'Noch nicht begonnen';
      return '<button class="langopt ' + (S.active === k ? 'on' : '') + '" style="--c:' + v.color + '" data-act="setLang" data-l="' + k + '"><span class="badge">' + v.code + '</span><span style="flex:1"><b style="font-size:17px">' + v.name + '</b> <span class="muted' + (k === 'ko' ? ' ko' : '') + '">' + v.self + '</span><br><span class="small muted">' + info + '</span></span>' + (S.active === k ? '<span class="chip acc">aktiv</span>' : '') + '</button>';
    }).join(''));
}

// ===== Ansicht: Willkommen =====
function welcome() {
  return '<div class="hero" style="--acc:#17171c;background:linear-gradient(135deg,#2f5bd3,#0f7f68)"><div><h1>Willkommen bei Polyglott</h1><p>Lerne Sprachen von null an: mit Wiederholungen im richtigen Moment, echten Sätzen, Hören, Sprechen und einem KI-Tutor.</p></div></div>' +
    '<h2>Mit welcher Sprache möchtest du anfangen?</h2><p class="muted">Weitere Sprachen kannst du jederzeit oben über den Sprachknopf hinzufügen.</p>' +
    '<div class="grid2">' + Object.entries(LANGS).map(([k, v]) => '<button class="langopt" style="--c:' + v.color + ';margin:0" data-act="setLang" data-l="' + k + '"><span class="badge">' + v.code + '</span><span><b style="font-size:18px">' + v.name + '</b><br><span class="muted' + (k === 'ko' ? ' ko' : '') + '">' + v.self + '</span></span></button>').join('') + '</div>' +
    '<div class="card soft" style="margin-top:18px"><h3>So lernst du mit Polyglott</h3><ul class="small" style="margin:0;padding-left:1.2em"><li><b>Verteilte Wiederholung (FSRS):</b> Jedes Wort kommt genau dann wieder, wenn du es sonst vergessen würdest.</li><li><b>Aktives Abrufen:</b> Du schreibst oder sprichst die Antwort selbst, statt nur zu lesen.</li><li><b>Häufigste Wörter zuerst</b>, immer mit Beispielsatz.</li><li><b>Gemischtes Üben:</b> Hören, Lesen, Schreiben und Sprechen wechseln sich ab.</li><li><b>Gespräche mit Korrektur</b> und ein Tutor, der dir alles auf Deutsch erklärt.</li></ul></div>';
}

// ===== Ansicht: Heute =====
function vHeute() {
  const l = S.active, lg = LG(), due = dueIds().length, nl = Math.min(newLeft(), newPool().length);
  const min = Math.floor(lg.sec / 60), goal = S.settings.goalMin, pct = Math.min(1, min / goal), C = 2 * Math.PI * 52;
  const done = min >= goal;
  const head = done ? 'Tagesziel erreicht!' : due + nl === 0 ? 'Alles erledigt für jetzt' : 'Bereit für ' + LANGS[l].name + '?';
  const sub = due + nl === 0 ? 'Keine Wiederholungen fällig. Übe frei mit Gesprächen, Lesetexten oder neuen Lektionen.' : (due ? due + ' Wiederholung' + (due > 1 ? 'en' : '') + ' fällig' : 'Keine Wiederholungen fällig') + (nl ? ' · ' + nl + ' neue Wörter warten' : '');
  // letzte 7 Tage und Prognose
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); const g = L().log[dk(d)]; return { lab: d.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', ''), v: g ? Math.round(g.sec / 60) : 0 }; });
  const mx = Math.max(goal, ...days.map(d => d.v));
  const fc = [...Array(7)].map((_, i) => { const d0 = new Date(); d0.setHours(0, 0, 0, 0); const a = d0.getTime() + i * DAY, b = a + DAY; return { lab: i === 0 ? 'heute' : new Date(a).toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', ''), v: Object.values(L().cards).filter(c => c.reps > 0 && (i === 0 ? c.due < b : c.due >= a && c.due < b)).length }; });
  const fmx = Math.max(1, ...fc.map(d => d.v));
  const nextUnit = UNIT_TITLES.findIndex((u, i) => CONCEPTS.some(c => c.unit === i + 1 && !(L().cards[c.id]?.reps > 0)));
  let tips = '';
  if (l === 'ko' && !Object.keys(L().hangul).length) tips += '<div class="notice info"><b>Tipp:</b> Lerne zuerst die koreanische Schrift Hangul. Das dauert nur wenige Sitzungen. <a href="#lektionen" data-act="openHangul">Zum Hangul-Kurs</a></div>';
  if (!storageOK) tips += '<div class="notice">Dein Browser erlaubt hier keine Speicherung. Der Fortschritt geht beim Schließen verloren.</div>';
  return '<section class="hero"><div><h1>' + head + '</h1><p>' + sub + '</p><div class="row">' +
    (due + nl ? '<button class="btn pri big" data-act="start">Tageslektion starten</button>' : '<a class="btn pri big" href="#sprechen">Gespräch üben</a>') +
    (due && nl ? '<button class="btn" data-act="start" data-mode="review">Nur wiederholen</button>' : '') + '</div></div>' +
    '<div class="ring" role="img" aria-label="' + min + ' von ' + goal + ' Minuten"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="rgb(255 255 255/.25)" stroke-width="12"/><circle cx="60" cy="60" r="52" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + C + '" stroke-dashoffset="' + C * (1 - pct) + '"/></svg><div class="lbl"><b>' + min + '</b><span>von ' + goal + ' Min.</span></div></div></section>' +
    tips +
    '<div class="stats"><div class="stat"><b>' + streak() + '</b><span>Tage in Folge</span></div><div class="stat"><b>' + learned() + '</b><span>Wörter gelernt</span></div><div class="stat"><b>' + solid() + '</b><span>sicher im Gedächtnis</span></div><div class="stat"><b>' + cefr() + '</b><span>Niveau (geschätzt)</span></div></div>' +
    (nextUnit >= 0 ? '<button class="unit" data-act="openUnit" data-u="' + (nextUnit + 1) + '"><span class="n">' + (nextUnit + 1) + '</span><span><b>Weiter mit: ' + UNIT_TITLES[nextUnit][0] + '</b><br><span class="small muted">' + UNIT_TITLES[nextUnit][1] + '</span></span><span class="chip acc">Lektion</span></button>' : '') +
    '<div class="grid2"><div class="card"><h3>Lernzeit, letzte 7 Tage</h3><div class="bars">' + days.map(d => '<div><em>' + (d.v || '') + '</em><i style="height:' + (d.v / mx * 100) + '%"></i><small>' + d.lab + '</small></div>').join('') + '</div></div>' +
    '<div class="card"><h3>Anstehende Wiederholungen</h3><div class="bars">' + fc.map(d => '<div><em>' + (d.v || '') + '</em><i class="fc" style="height:' + (d.v / fmx * 100) + '%"></i><small>' + d.lab + '</small></div>').join('') + '</div></div></div>';
}

// ===== Ansicht: Lektionen =====
function vLektionen() {
  if (ui.lsub === 'hangul') return vHangul();
  if (ui.lsub === 'lesen') return vLesen();
  if (ui.unit) return vUnit(ui.unit);
  const l = S.active;
  return '<h1>Lektionen</h1><p class="muted">Die Einheiten bauen aufeinander auf. Wörter, die du in einer Einheit lernst, kommen automatisch in deine Wiederholungen.</p>' +
    (l === 'ko' ? '<button class="unit' + (Object.keys(L().hangul).length >= 4 ? ' done' : '') + '" data-act="openHangul"><span class="n ko">한</span><span><b>Hangul: die koreanische Schrift</b><br><span class="small muted">Vokale, Konsonanten und Silben lesen lernen</span></span><span class="chip acc">Start hier</span></button>' : '') +
    UNIT_TITLES.map((u, i) => {
      const n = i + 1, ids = CONCEPTS.filter(c => c.unit === n), k = ids.filter(c => L().cards[c.id]?.reps > 0).length;
      return '<button class="unit' + (k === ids.length ? ' done' : '') + '" data-act="openUnit" data-u="' + n + '"><span class="n">' + n + '</span><span><b>' + u[0] + '</b><br><span class="small muted">' + u[1] + '</span><div class="bar" style="margin-top:8px;max-width:240px"><i style="width:' + (k / ids.length * 100) + '%"></i></div></span><span class="small muted">' + k + '/' + ids.length + '</span></button>';
    }).join('') +
    '<div class="card soft" style="margin-top:18px"><h3>Lesen und Hören</h3><p class="small muted">Verständlicher Input gehört zu den wirksamsten Methoden: kurze Texte knapp über deinem Niveau, die vor allem deine bekannten Wörter nutzen. Der KI-Tutor schreibt sie für dich.</p><button class="btn pri" data-act="openLesen">Lesetext öffnen</button></div>';
}
function vUnit(n) {
  const ids = CONCEPTS.filter(c => c.unit === n).map(c => c.id);
  const cs = L().cards;
  return '<button class="btn ghost sm" data-act="backL">' + IC.back + ' Alle Lektionen</button>' +
    '<h1 style="margin-top:8px">' + n + '. ' + UNIT_TITLES[n - 1][0] + '</h1><p class="muted">' + UNIT_TITLES[n - 1][1] + '</p>' +
    '<div class="row" style="margin-bottom:16px"><button class="btn pri big" data-act="start" data-unit="' + n + '">Einheit lernen</button><button class="btn" data-act="sayAll" data-u="' + n + '">' + IC.spk + ' Alle anhören</button></div>' +
    '<div class="card soft"><h3>Grammatik-Tipp</h3><p>' + esc(GRAMMAR[S.active][n - 1]) + '</p><button class="btn sm" data-act="askTutor" data-q="' + esc('Erkläre mir ausführlicher und mit Beispielen: ' + GRAMMAR[S.active][n - 1]) + '">' + IC.spark + ' Tutor erklärt mehr</button></div>' +
    '<div class="list">' + ids.map(id => {
      const it = item(id), c = cs[id];
      const st = !c ? '<span class="chip">neu</span>' : c.reps === 0 ? '<span class="chip">bereit</span>' : c.s >= 21 ? '<span class="chip acc">sicher</span>' : '<span class="chip acc">gelernt</span>';
      return '<div class="li">' + spk(clean(it.w)) + '<div class="grow"><div class="w' + ko() + '">' + esc(it.w) + rom(clean(it.w)) + '</div><div class="small">' + esc(it.de) + '</div><div class="tiny muted' + ko() + '">' + esc(it.ex) + romLine(it.ex, 'tiny muted') + '</div></div>' + st + '</div>';
    }).join('') + '</div>';
}
function vHangul() {
  const sc = L().hangul;
  return '<button class="btn ghost sm" data-act="backL">' + IC.back + ' Alle Lektionen</button><h1 style="margin-top:8px">Hangul lesen lernen</h1>' +
    '<p class="muted">Hangul ist eine Lautschrift. Jede Silbe ist ein Block aus Konsonant + Vokal (+ evtl. Schlusskonsonant): ㅎ + ㅏ + ㄴ = 한. Tippe auf ein Zeichen, um es zu hören, und teste dich dann im Quiz.</p>' +
    HANGUL.map((g, gi) => '<div class="card"><div class="row between"><h3 style="margin:0">' + (gi + 1) + '. ' + g.title + '</h3><span class="row">' + (sc[gi] != null ? '<span class="chip acc">Bestwert ' + sc[gi] + '/10</span>' : '') + '<button class="btn sm pri" data-act="hangulQuiz" data-g="' + gi + '">Quiz</button></span></div><div class="hg" style="margin-top:12px">' +
      g.items.map(it => '<button data-act="say" data-t="' + it[2] + '" data-l="ko" title="' + esc(it[3]) + '"><b>' + it[0] + '</b><span>' + esc(it[1]) + ' · ' + it[2] + '</span><br><span class="tiny">' + esc(it[3]) + '</span></button>').join('') + '</div></div>').join('') +
    '<div class="card soft"><h3>Schlusskonsonanten (Batchim)</h3><p class="small">Am Silbenende werden Konsonanten nicht ausgesprochen, sondern „angehalten“. Es bleiben nur 7 Laute: k, n, t, l, m, p, ng. Beispiel: 밥 (bap, Reis), 옷 (ot, Kleidung). Folgt eine Silbe mit stummem ㅇ, rutscht der Konsonant hinüber: 먹어요 = meo-geo-yo.</p><button class="btn sm" data-act="hangulQuiz" data-g="9">Gemischtes Quiz mit allen Zeichen</button></div>';
}
function vLesen() {
  const r = ui.reading = ui.reading || L().reading || null;
  return '<button class="btn ghost sm" data-act="backL">' + IC.back + ' Alle Lektionen</button><h1 style="margin-top:8px">Lesen und Hören</h1>' +
    (!aiOn() ? '<div class="card soft"><p class="small">' + esc(asst().name) + ' schreibt dir einen kurzen Text auf deinem Niveau (' + cefr() + '), der vor allem deine gelernten Wörter nutzt.</p><label class="f" for="rdTopic">Thema (optional)</label><input id="rdTopic" type="text" placeholder="z. B. Ein Tag in Paris, Frühstück, Mein Hobby"><ol class="small" style="padding-left:1.2em;margin:12px 0"><li>Tippe auf „Text in ' + esc(asst().name) + ' erstellen“. ' + openHint() + '</li><li>Kopiere die Antwort dort (Kopieren-Symbol unter der Antwort).</li><li>Tippe hier auf „Text übernehmen“.</li></ol><div class="row"><button class="btn pri" data-act="extReading">' + IC.spark + ' Text in ' + esc(asst().name) + ' erstellen</button><button class="btn" data-act="pasteReading">Text übernehmen</button></div></div>' :
    '<div class="card soft"><label class="f" for="rdTopic">Thema (optional)</label><input id="rdTopic" type="text" placeholder="z. B. Ein Tag in Paris, Frühstück, Mein Hobby"><div class="row" style="margin-top:12px"><button class="btn pri" data-act="genReading"' + (ui.busy ? ' disabled' : '') + '>' + IC.spark + (ui.busy ? ' Wird geschrieben …' : ' Neuen Text erstellen') + '</button><span class="small muted">Niveau: ' + cefr() + '</span></div></div>') +
    (r ? '<div class="card read' + ko() + '"><div class="row between"><h2 style="margin:0">' + esc(r.title) + '</h2><span class="row"><button class="btn sm" data-act="readAll">' + IC.spk + ' Alles vorlesen</button><button class="btn sm" data-act="toggleTr">' + (ui.readTr ? 'Übersetzung aus' : 'Übersetzung an') + '</button></span></div><p class="tiny muted" style="margin:6px 0 12px">Tippe auf einen Satz, um ihn zu hören.</p>' +
      r.sentences.map((s, i) => '<p data-act="sayIdx" data-i="' + i + '">' + esc(s.t) + romLine(s.t, 'small muted') + (ui.readTr ? '<br><span class="small muted" style="font-family:Figtree">' + esc(s.de) + '</span>' : '') + '</p>').join('') + '</div>' +
      (r.words?.length ? '<h3>Wörter aus dem Text</h3><div class="list">' + r.words.map((w, i) => '<div class="li">' + spk(w.w) + '<div class="grow"><div class="w' + ko() + '">' + esc(w.w) + rom(w.w) + '</div><div class="small">' + esc(w.de) + '</div></div><button class="btn sm" data-act="addReadWord" data-i="' + i + '">' + IC.plus + ' Karte</button></div>').join('') + '</div>' : '') +
      (r.questions?.length ? '<div class="card" style="margin-top:14px"><h3>Verständnisfragen</h3>' + r.questions.map(q => '<details style="margin-bottom:8px"><summary>' + esc(q.q) + '</summary><p class="small muted" style="margin-top:4px">' + esc(q.a) + '</p></details>').join('') + '</div>' : '')
      : '<div class="empty">Noch kein Text. Erstelle einen Text, der zu deinem Wortschatz passt.</div>');
}

// ===== Ansicht: Karten =====
function vKarten() {
  const cs = L().cards, q = unaccent(norm(ui.ksearch));
  let ids = Object.keys(cs).filter(id => item(id));
  const total = ids.length;
  if (q) ids = ids.filter(id => { const it = item(id); return unaccent(norm(it.w + ' ' + it.de)).includes(q); });
  ids.sort((a, b) => cs[b].added - cs[a].added);
  const shown = ids.slice(0, 300);
  return '<h1>Karteikarten</h1><p class="muted">' + total + ' Karten im Stapel · ' + dueIds().length + ' fällig</p>' +
    '<div class="row" style="margin-bottom:14px"><button class="btn pri" data-act="flipSession">Karteikarten üben</button><button class="btn" data-act="editCard">' + IC.plus + ' Neue Karte</button><button class="btn" data-act="aiPack">' + IC.spark + ' Wortpaket mit KI</button></div>' +
    '<input type="search" id="ksearch" placeholder="Karten durchsuchen …" value="' + esc(ui.ksearch) + '" style="margin-bottom:12px">' +
    (shown.length ? '<div class="list">' + shown.map(id => {
      const it = item(id), c = cs[id];
      return '<div class="li">' + spk(clean(it.w)) + '<div class="grow"><div class="w' + ko() + '">' + esc(it.w) + '</div><div class="small">' + esc(it.de) + '</div></div><span class="chip' + (c.due <= Date.now() && c.reps ? ' acc' : '') + '">' + fmtDue(c) + '</span>' +
        (it.builtin ? '' : '<button class="iconbtn" data-act="editCard" data-id="' + id + '" aria-label="Bearbeiten">' + IC.edit + '</button>') +
        '<button class="iconbtn" data-act="delCard" data-id="' + id + '" aria-label="Entfernen">' + IC.trash + '</button></div>';
    }).join('') + '</div>' + (ids.length > 300 ? '<p class="small muted">Es werden 300 von ' + ids.length + ' Karten angezeigt. Nutze die Suche.</p>' : '')
      : '<div class="empty">' + (total ? 'Keine Treffer.' : 'Noch keine Karten. Starte eine Lektion oder füge eigene Wörter hinzu, z. B. aus dem Wörterbuch.') + '</div>');
}
function cardEditor(id) {
  const it = id ? item(id) : { w: '', de: '', ex: '', exDe: '', note: '' };
  modal('<h2>' + (id ? 'Karte bearbeiten' : 'Neue Karte') + '</h2>' +
    '<label class="f" for="ceW">' + LANGS[S.active].name + '</label><input id="ceW" type="text" value="' + esc(it.w) + '" class="' + ko() + '">' +
    '<label class="f" for="ceD">Deutsch</label><input id="ceD" type="text" value="' + esc(it.de) + '">' +
    '<label class="f" for="ceE">Beispielsatz (optional)</label><input id="ceE" type="text" value="' + esc(it.ex) + '">' +
    '<label class="f" for="ceX">Übersetzung des Beispiels</label><input id="ceX" type="text" value="' + esc(it.exDe) + '">' +
    '<label class="f" for="ceN">Notiz</label><input id="ceN" type="text" value="' + esc(it.note) + '">' +
    '<div class="row between" style="margin-top:16px">' + (aiOn() ? '<button class="btn" data-act="aiFill">' + IC.spark + ' Mit KI ergänzen</button>' : '<span></span>') + '<span class="row"><button class="btn" data-act="closeModal">Abbrechen</button><button class="btn pri" data-act="saveCard" data-id="' + (id || '') + '">Speichern</button></span></div>');
}
function addCustom(o, l = S.active) {
  const dup = allItems(l).find(it => norm(it.w) === norm(o.w));
  if (dup) { addCard(dup.id, l); return dup.id; }
  const id = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  L(l).custom[id] = { w: o.w, de: o.de || '', ex: o.ex || '', exDe: o.exDe || '', note: o.note || '', unit: 0 };
  addCard(id, l); return id;
}

// ===== Ansicht: Wörterbuch =====
function vWoerterbuch() {
  const ln = LANGS[S.active].name, de = ui.dictDir === 'de';
  return '<h1>Wörterbuch und Übersetzer</h1>' +
    '<div class="seg"><button class="' + (de ? 'on' : '') + '" data-act="dictDir" data-d="de">Deutsch → ' + ln + '</button><button class="' + (!de ? 'on' : '') + '" data-act="dictDir" data-d="t">' + ln + ' → Deutsch</button></div>' +
    '<form id="dictForm" class="row" style="flex-wrap:nowrap"><input id="dictQ" type="search" autocomplete="off" placeholder="' + (de ? 'Wort oder Satz auf Deutsch' : 'Wort oder Satz auf ' + ln) + '" value="' + esc(ui.dictQ) + '" class="' + (de ? '' : ko()) + '"><button class="btn pri" type="submit">Übersetzen</button></form>' +
    (!aiOn() ? '<div class="row" style="margin-top:10px"><button class="btn sm" data-act="dictExt">' + IC.spark + ' Ausführlich erklären lassen (' + esc(asst().name) + ')</button></div>' : '') +
    '<div id="dictLocal" style="margin-top:14px">' + dictLocal() + '</div><div id="dictRes">' + dictResHTML() + '</div>' +
    (!ui.dictQ && L().dict.length ? '<h3 style="margin-top:20px">Zuletzt gesucht</h3><div class="row">' + L().dict.map(h => '<button class="chip" data-act="dictAgain" data-q="' + esc(h.q) + '" data-d="' + h.d + '">' + esc(h.q) + '</button>').join('') + '</div>' : '');
}
function dictLocal() {
  const q = unaccent(norm(ui.dictQ)); if (q.length < 2) return '';
  const de = ui.dictDir === 'de';
  const hits = allItems().filter(it => unaccent(norm(de ? it.de : it.w)).includes(q)).slice(0, 8);
  if (!hits.length) return '';
  return '<h3>Aus deinem Kurs</h3><div class="list">' + hits.map(it => {
    const c = L().cards[it.id];
    return '<div class="li">' + spk(clean(it.w)) + '<div class="grow"><div class="w' + ko() + '">' + esc(it.w) + rom(clean(it.w)) + '</div><div class="small">' + esc(it.de) + '</div><div class="tiny muted' + ko() + '">' + esc(it.ex) + romLine(it.ex, 'tiny muted') + '</div></div>' + (c ? '<span class="chip acc">' + fmtDue(c) + '</span>' : '<button class="btn sm" data-act="learnId" data-id="' + it.id + '">' + IC.plus + ' Lernen</button>') + '</div>';
  }).join('') + '</div>';
}
function dictResHTML() {
  if (ui.dictBusy) return '<p class="muted" style="margin-top:16px">Wird übersetzt …</p>';
  const r = ui.dictRes; if (!r) return '';
  if (r.error) return '<div class="notice" style="margin-top:16px">' + esc(r.error) + '</div>';
  const de = r.dir === 'de';
  let h = '<div class="card" style="margin-top:16px"><div class="small muted">' + (r.src === 'mm' ? 'Maschinelle Übersetzung (MyMemory)' : 'KI-Wörterbuch') + '</div>';
  h += (r.translations || []).map((t, i) => '<div class="li" style="padding-left:0;padding-right:0">' + (de ? spk(t.text) : '') + '<div class="grow"><div class="w' + (de ? ko() : '') + '">' + esc(t.text) + (de ? rom(t.text) : '') + '</div>' + (t.info ? '<div class="small muted">' + esc(t.info) + '</div>' : '') + '</div><button class="btn sm" data-act="dictAdd" data-i="' + i + '">' + IC.plus + ' Karte</button></div>').join('');
  if (!de) h = h.replace('<div class="small muted">', '<div class="row" style="margin-bottom:6px">' + spk(r.q) + '<b class="' + ko().trim() + '" style="font-size:20px">' + esc(r.q) + rom(r.q) + '</b></div><div class="small muted">');
  if (r.pron) h += '<p class="small"><b>Aussprache:</b> ' + esc(r.pron) + '</p>';
  if (r.examples?.length) h += '<h3 style="margin-top:12px">Beispiele</h3>' + r.examples.map(e => '<div class="li" style="padding-left:0;padding-right:0">' + spk(e.t) + '<div class="grow"><div class="' + ko().trim() + '">' + esc(e.t) + '</div><div class="small muted">' + esc(e.de) + '</div></div></div>').join('');
  if (r.notes) h += '<p class="small" style="margin-top:10px"><b>Hinweis:</b> ' + esc(r.notes) + '</p>';
  return h + '</div>';
}
async function dictLookup() {
  const q = ui.dictQ.trim(); if (!q) return;
  const l = S.active, de = ui.dictDir === 'de', ln = LANGS[l];
  ui.dictBusy = true; ui.dictRes = null; $('#dictRes').innerHTML = dictResHTML();
  const hist = L().dict.filter(h => h.q !== q); hist.unshift({ q, d: ui.dictDir }); L().dict = hist.slice(0, 12); save();
  try {
    if (aiOn()) {
      const sys = 'You are a precise bilingual dictionary German <-> ' + ln.en + ' for German-speaking learners. Answer only with JSON.';
      const prompt = 'Translate from ' + (de ? 'German to ' + ln.en : ln.en + ' to German') + ': "' + q + '".\nReturn JSON: {"translations":[{"text":"translation","info":"in German: word type, gender/article, register (formal/informal), or nuance"}],"examples":[{"t":"example sentence in ' + ln.en + '","de":"German translation"}],"pron":"' + (l === 'ko' ? 'romanization and simple pronunciation hint for Germans' : 'simple pronunciation hint for Germans (German spelling), for the ' + ln.en + ' word') + '","notes":"short helpful note in German (usage, false friends, grammar) or empty"}\nGive 1-4 translations (most common first; for sentences just 1-2 natural translations), and 2 short simple examples.' + (l === 'ko' ? ' Use polite 해요 style Korean in examples.' : '');
      const j = await aiJSON(sys, [{ role: 'user', content: prompt }], { temp: 0.2 });
      ui.dictRes = { q, dir: ui.dictDir, src: 'ai', translations: (j.translations || []).filter(t => t && t.text), examples: j.examples || [], pron: j.pron || '', notes: j.notes || '' };
    } else {
      const pair = de ? 'de|' + l : l + '|de';
      let r;
      try { r = await fetch('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(q) + '&langpair=' + pair); }
      catch (e) { throw new Error('Keine Verbindung zum Übersetzungsdienst. Ohne Internet funktioniert nur die Suche in deinem Kurs. (In der Claude-Vorschau sind externe Verbindungen gesperrt.)'); }
      const d = await r.json();
      const list = [d.responseData?.translatedText, ...(d.matches || []).map(m => m.translation)].filter(Boolean);
      const uniq = [...new Map(list.map(t => [norm(t), t])).values()].slice(0, 4);
      if (!uniq.length) throw new Error('Keine Übersetzung gefunden.');
      ui.dictRes = { q, dir: ui.dictDir, src: 'mm', translations: uniq.map(text => ({ text })), notes: 'Für Beispiele, Grammatik und Aussprache tippe oben auf „Ausführlich erklären lassen“.' };
    }
  } catch (e) { ui.dictRes = { error: e.message }; }
  ui.dictBusy = false;
  if (view === 'woerterbuch') $('#dictRes').innerHTML = dictResHTML();
}

// ===== Ansicht: Sprechen (Gespräch und Tutor) =====
function vSprechen() {
  const t = ui.talk;
  return '<div class="seg"><button class="' + (t === 'chat' ? 'on' : '') + '" data-act="talkTab" data-t="chat">Gespräch</button><button class="' + (t === 'tutor' ? 'on' : '') + '" data-act="talkTab" data-t="tutor">Tutor</button></div>' +
    (t === 'chat' ? (aiOn() ? vChat() : vChatExt()) : (aiOn() ? vTutor() : vTutorExt()));
}
function vChat() {
  const st = L(), lv = '<label class="f" for="lvl">Dein Niveau</label><select id="lvl" data-set="cefr">' + LEVELS.map(([v, t]) => '<option value="' + v + '"' + (st.cefr === v ? ' selected' : '') + '>' + t + (v === '' ? ' – jetzt ' + level() : '') + '</option>').join('') + '</select>';
  if (!st.scene) return '<h1>Gespräche üben</h1><p class="muted">Wähle eine Situation. Dein Gesprächspartner antwortet auf ' + LANGS[S.active].name + ', passt sich deinem Niveau an und korrigiert deine Fehler. Du kannst tippen oder sprechen. Wenn dir ein Wort fehlt, schreib es einfach auf Deutsch.</p>' + lv +
    '<div class="grid2" style="margin-top:16px">' + SCENES.map(s => '<button class="unit" style="grid-template-columns:minmax(0,1fr);margin:0" data-act="scene" data-s="' + s.id + '"><span><b>' + s.t + '</b><br><span class="small muted">' + s.d + '</span></span></button>').join('') + '</div>';
  const sc = SCENES.find(s => s.id === st.scene) || SCENES[0];
  return '<div class="row between"><div><h2 style="margin:0">' + sc.t + '</h2><span class="small muted">Niveau ' + cefr() + ' · ' + LANGS[S.active].name + '</span></div><span class="row"><button class="btn sm" data-act="chatReset">Neu starten</button><button class="btn sm" data-act="chatEnd">Andere Situation</button></span></div>' +
    '<div class="chat" id="chat" style="margin-top:14px">' + st.chat.map(chatMsg).join('') + (ui.busy ? '<div class="typing">schreibt …</div>' : '') + '</div>' +
    '<div id="sugg"></div>' +
    '<form class="composer" id="chatForm"><button type="button" class="iconbtn" data-act="chatMic" aria-label="Sprechen" style="background:var(--acc-soft);color:var(--acc)">' + IC.mic + '</button><textarea id="chatIn" rows="1" placeholder="Antworte auf ' + LANGS[S.active].name + ' …" class="' + ko() + '"></textarea><button type="button" class="btn sm" data-act="chatHelp" title="Antwortvorschläge">Hilfe</button><button class="iconbtn" type="submit" aria-label="Senden" style="background:var(--acc);color:#fff">' + IC.send + '</button></form>';
}
function chatMsg(m, i) {
  if (m.role === 'user') {
    let h = '<div class="msg me' + ko() + '">' + esc(m.content) + '</div>';
    if (m.corr?.length || m.praise) h += '<div class="corr">' + (m.praise ? '<div>' + esc(m.praise) + '</div>' : '') + (m.corr || []).map((c, k) => '<div style="margin-top:6px"><s class="' + ko().trim() + '">' + esc(c.wrong) + '</s> → <ins class="' + ko().trim() + '">' + esc(c.right) + '</ins> ' + spk(c.right, S.active, 'speak') + '<br><span class="small">' + esc(c.why || '') + '</span> <button class="btn sm ghost" data-act="corrCard" data-i="' + i + '" data-k="' + k + '">' + IC.plus + ' Karte</button></div>').join('') + '</div>';
    return h;
  }
  if (m.hidden) return '';
  return '<div class="msg ai"><div class="row" style="flex-wrap:nowrap;align-items:flex-start;gap:8px"><span class="' + ko().trim() + '" style="flex:1">' + esc(m.content) + '</span>' + spk(m.content) + '</div>' + (m.tr ? '<details class="tr"><summary>Übersetzung</summary>' + esc(m.tr) + '</details>' : '') + '</div>';
}
function chatSystem() {
  const l = S.active, ln = LANGS[l].en, sc = SCENES.find(s => s.id === L().scene) || SCENES[0], lv = cefr();
  return 'You are a friendly native-speaker conversation partner for a German-speaking learner of ' + ln + '. Learner level (CEFR): ' + lv + '.\nScenario (role-play, you play the fitting role, e.g. waiter, receptionist, passer-by, new acquaintance): ' + sc.t + ' – ' + sc.d + ' (described in German).\nRules:\n- Stay in the role. Reply ONLY in ' + ln + ', 1-3 short sentences, natural, adapted to the level. For A0/A1 use very simple, frequent words and short sentences.' + (l === 'ko' ? ' Use polite 해요 style.' : '') + '\n- Usually end with a simple question to keep the conversation going.\n- Check the learner\'s LAST message for mistakes (grammar, vocabulary, spelling, word order, unnatural phrasing). List each in "corrections". If the learner wrote German words, show in corrections how to say them in ' + ln + '. Don\'t correct missing final punctuation or capitalization.\n- "praise": very short German encouragement or one helpful tip (max 1 sentence), or "".\nAnswer ONLY with JSON: {"reply":"...","translation":"German translation of reply","corrections":[{"wrong":"...","right":"...","de":"German meaning of the corrected phrase","why":"short explanation in German"}],"praise":"..."}';
}
async function chatSend(text) {
  const st = L(); if (ui.busy) return;
  if (text) st.chat.push({ role: 'user', content: text });
  ui.busy = true; rerenderChat();
  try {
    const msgs = st.chat.map(m => ({ role: m.role, content: m.content }));
    if (!msgs.length) msgs.push({ role: 'user', content: '(Start the conversation now with a short greeting and opening question.)' });
    if (msgs[0].role === 'assistant') msgs.unshift({ role: 'user', content: '(Start the conversation.)' });
    const j = await aiJSON(chatSystem(), msgs, { temp: 0.7 });
    const last = st.chat[st.chat.length - 1];
    if (last && last.role === 'user') { last.corr = (j.corrections || []).filter(c => c && c.right && norm(c.right) !== norm(c.wrong || '')); last.praise = j.praise || ''; }
    const reply = String(j.reply || '').trim() || '…';
    st.chat.push({ role: 'assistant', content: reply, tr: j.translation || '' });
    save();
    if (S.settings.autoSpeak) say(reply);
  } catch (e) { toast(e.message, 6000); if (text) { const m = st.chat.pop(); if ($('#chatIn')) setTimeout(() => { $('#chatIn').value = m.content; }, 0); } }
  ui.busy = false; rerenderChat();
}
function rerenderChat() {
  if (view !== 'sprechen' || ui.talk !== 'chat') return;
  const keep = $('#chatIn')?.value || '';
  $('#view').innerHTML = vSprechen();
  if ($('#chatIn')) $('#chatIn').value = keep;
  const c = $('#chat'); if (c) c.lastElementChild?.scrollIntoView({ block: 'end', behavior: 'smooth' });
}
const TUTOR_QUICK = ['Wie funktioniert die Aussprache?', 'Erkläre mir die wichtigste Grammatik für Anfänger.', 'Gib mir 5 kurze Übungssätze zum Übersetzen.', 'Welche Wörter brauche ich für meinen ersten Urlaub?', 'Wie lerne ich diese Sprache am effektivsten?', 'Erkläre mir den Unterschied zwischen …'];
function vTutor() {
  const st = L();
  return '<div class="row between"><div><h1 style="margin:0">Dein Tutor</h1><span class="small muted">Erklärt alles auf Deutsch · Niveau ' + cefr() + '</span></div>' + (st.tutor.length ? '<button class="btn sm" data-act="tutorReset">Neues Thema</button>' : '') + '</div>' +
    '<div class="chat" id="chat" style="margin-top:14px">' + (st.tutor.length ? st.tutor.map(m => m.role === 'user' ? '<div class="msg me">' + esc(m.content) + '</div>' : '<div class="msg ai">' + md(m.content) + '</div>').join('') : '<div class="empty">Frag mich alles zu ' + LANGS[S.active].name + ': Grammatik, Aussprache, Wörter, Kultur. Ich kann dir auch Übungen geben und sie korrigieren.</div>') + (ui.busy ? '<div class="typing">denkt nach …</div>' : '') + '</div>' +
    '<div class="row" style="margin-top:12px">' + TUTOR_QUICK.map(q => '<button class="chip" data-act="tutorQuick" data-q="' + esc(q) + '">' + esc(q) + '</button>').join('') + '</div>' +
    '<form class="composer" id="tutorForm"><button type="button" class="iconbtn" data-act="saySel" title="Markierten Text vorlesen" aria-label="Markierten Text vorlesen">' + IC.spk + '</button><textarea id="tutorIn" rows="1" placeholder="Deine Frage …"></textarea><button class="iconbtn" type="submit" aria-label="Senden" style="background:var(--acc);color:#fff">' + IC.send + '</button></form>' +
    '<p class="tiny muted">Tipp: Text in einer Antwort markieren und auf den Lautsprecher tippen, um ihn auf ' + LANGS[S.active].name + ' zu hören.</p>';
}
async function tutorSend(text) {
  const st = L(), l = S.active; if (ui.busy || !text) return;
  st.tutor.push({ role: 'user', content: text }); ui.busy = true; rerenderTutor();
  const known = shuffle(Object.keys(st.cards).filter(id => st.cards[id].reps > 0)).slice(0, 60).map(id => item(id)?.w).filter(Boolean);
  const sys = 'Du bist ein geduldiger, motivierender Sprachlehrer für ' + LANGS[l].name + '. Der Lernende spricht Deutsch und ist auf Niveau ' + cefr() + ' (GER).' + (known.length ? ' Er kennt unter anderem: ' + known.join(', ') + '.' : ' Er fängt gerade erst an.') +
    '\nErkläre auf Deutsch, klar, freundlich und knapp. Nutze viele kurze Beispiele auf ' + LANGS[l].name + ' mit deutscher Übersetzung.' + (l === 'ko' ? ' Gib bei koreanischen Beispielen die Umschrift in Klammern an.' : '') +
    ' Arbeite mit bewährten Lernmethoden: aktives Abrufen (stell am Ende oft eine kleine Übungsfrage), Verknüpfung mit Bekanntem und dem Deutschen, Eselsbrücken. Wenn der Lernende Übungen beantwortet, korrigiere freundlich und erkläre die Fehler. Formatiere mit kurzen Absätzen, **fett** für Schlüsselwörter und Listen mit "- ".';
  try {
    const out = await ai(sys, st.tutor.slice(-16).map(m => ({ role: m.role, content: m.content })), { temp: 0.6 });
    st.tutor.push({ role: 'assistant', content: out || '…' }); save();
  } catch (e) { st.tutor.pop(); toast(e.message, 6000); setTimeout(() => { if ($('#tutorIn')) $('#tutorIn').value = text; }, 0); }
  ui.busy = false; rerenderTutor();
}
function rerenderTutor() {
  if (view !== 'sprechen' || ui.talk !== 'tutor') return;
  $('#view').innerHTML = vSprechen();
  const c = $('#chat'); c?.lastElementChild?.scrollIntoView({ block: 'end', behavior: 'smooth' });
}


// ===== Externe KI-Apps (ChatGPT, Ecosia, Gemini, Le Chat) =====
const ASSIST = {
  chatgpt: { name: 'ChatGPT', url: p => 'https://chatgpt.com/?q=' + encodeURIComponent(p), base: 'https://chatgpt.com/', prefill: true },
  ecosia: { name: 'Ecosia KI-Chat', base: 'https://www.ecosia.org/' },
  gemini: { name: 'Gemini', base: 'https://gemini.google.com/app' },
  lechat: { name: 'Le Chat', url: p => 'https://chat.mistral.ai/chat?q=' + encodeURIComponent(p), base: 'https://chat.mistral.ai/chat', prefill: true },
  copy: { name: 'deine KI-App' }
};
const asst = () => ASSIST[S.settings.assistant] || ASSIST.chatgpt;
function openHint() {
  const a = asst();
  if (a.prefill) return 'Die Anleitung wird kopiert und meist direkt eingefügt. Ist das Eingabefeld leer: lange hineintippen → „Einfügen“ → Senden.';
  if (S.settings.assistant === 'ecosia') return 'Die Anleitung wird kopiert und Ecosia geöffnet. Wechsle dort zum KI-Chat (Stern-Symbol), tippe lange ins Eingabefeld → „Einfügen“ → Senden.';
  if (a.base) return 'Die Anleitung wird kopiert und ' + a.name + ' geöffnet. Lange ins Eingabefeld tippen → „Einfügen“ → Senden.';
  return 'Die Anleitung wird kopiert. Öffne deine KI-App, tippe lange ins Eingabefeld → „Einfügen“ → Senden.';
}
function openAssistant(prompt) {
  const a = asst();
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(prompt).catch(() => promptModal(prompt)); else promptModal(prompt);
  if (a.base) {
    let url = a.url ? a.url(prompt) : a.base;
    if (url.length > 7500) url = a.base;
    try { window.open(url, '_blank', 'noopener'); } catch (e) { }
    toast('Anleitung kopiert. ' + a.name + ' wird geöffnet …', 4000);
  } else toast('Anleitung kopiert. Öffne jetzt deine KI-App und füge sie ein.', 5000);
  }
function promptModal(prompt) {
  modal('<h2>Anleitung kopieren</h2><p class="small">Das automatische Kopieren hat nicht geklappt. Markiere den Text (lange tippen → „Alles auswählen“ → „Kopieren“) und füge ihn in ' + esc(asst().name) + ' ein.</p><textarea id="pmT" readonly style="min-height:200px;font-size:13px">' + esc(prompt) + '</textarea><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn pri" data-act="closeModal">Fertig</button></div>');
  setTimeout(() => $('#pmT')?.select(), 80);
}
function learnerCtx() {
  const l = S.active, st = L();
  const known = shuffle(Object.keys(st.cards).filter(id => st.cards[id].reps > 0)).slice(0, 80).map(id => item(id)?.w).filter(Boolean);
  return 'Ich spreche Deutsch und lerne ' + LANGS[l].name + '. Mein Niveau: ' + cefr() + ' (Europäischer Referenzrahmen' + (cefr() === 'A0' ? ', also absoluter Anfänger' : '') + ').' +
    (known.length ? ' Diese Wörter kenne ich schon: ' + known.join(', ') + '.' : ' Ich kenne noch kaum Wörter.');
}
const koHint = () => S.active === 'ko' ? ' Benutze die höfliche 해요-Form und schreib bei koreanischen Sätzen die Umschrift in lateinischen Buchstaben dazu.' : '';
const easy = () => ['A0', 'A1'].includes(cefr());
const CARD_FMT = () => 'Wort oder Ausdruck auf ' + LANGS[S.active].name + ' | Deutsch | kurzer Beispielsatz auf ' + LANGS[S.active].name + ' | deutsche Übersetzung des Beispiels\n(Keine Tabelle und keine Nummerierung, sondern ein Codeblock mit reinem Text. Trenne die vier Teile jeweils mit genau einem senkrechten Strich |. Schicke die gesamte Liste in einer einzigen Nachricht, nicht aufgeteilt.)';
const FIX_REQ = () => 'Gib mir die komplette Liste bitte noch einmal in einer einzigen Nachricht als Codeblock mit reinem Text, ohne Tabelle und ohne Nummerierung. Eine Zeile pro Karte, die vier Teile jeweils mit genau einem senkrechten Strich | getrennt:\n' + 'Wort oder Ausdruck auf ' + LANGS[S.active].name + ' | Deutsch | kurzer Beispielsatz | deutsche Übersetzung';
function chatPrompt(sid) {
  const sc = SCENES.find(s => s.id === sid) || SCENES[0], ln = LANGS[S.active].name;
  return learnerCtx() + '\n\nLass uns ein Gespräch auf ' + ln + ' als Rollenspiel üben. Situation: ' + sc.t + ' (' + sc.d + '). Du spielst die passende Rolle, z. B. Kellner, Rezeptionistin, Passant oder neue Bekanntschaft. Ich spiele mich selbst.\n\nRegeln:\n' +
    '1. Sprich mit mir auf ' + ln + ', in 1 bis 3 kurzen Sätzen, passend zu meinem Niveau.' + (easy() ? ' Nutze sehr einfache, häufige Wörter.' : '') + ' Übersetze deine Nachrichten NICHT automatisch ins Deutsche. Nur wenn ich „Übersetzung“ oder „Was heißt das?“ sage, übersetze deine letzte Nachricht kurz. Wenn ich etwas offensichtlich nicht verstehe, sag es noch einmal einfacher auf ' + ln + '.' + koHint() + '\n' +
    '2. Stell mir meistens eine einfache Frage, damit das Gespräch weitergeht.\n' +
    '3. Wenn ich Fehler mache, korrigiere sie kurz, bevor du antwortest: „Korrektur: falsch → richtig“ mit einer kurzen Erklärung auf Deutsch. Wenn alles stimmt, lob mich kurz.\n' +
    '4. Wenn ich ein Wort nicht weiß, schreibe ich es auf Deutsch. Sag mir dann, wie es auf ' + ln + ' heißt.\n' +
    '5. Wenn ich „Fertig“ sage oder schreibe, beende das Rollenspiel. Falls wir gerade im Sprachmodus sprechen, sag mir zuerst, dass ich den Sprachmodus beenden und „Fertig“ schriftlich schicken soll, denn die Liste muss schriftlich kommen. Gib mir dann in einem Codeblock meine Fehler und die neuen Wörter aus dem Gespräch als Lernkarten, eine pro Zeile, genau in diesem Format:\n' + CARD_FMT() + '\n\nFang jetzt bitte an und begrüße mich.';
}
function tutorPrompt(q) {
  const ln = LANGS[S.active].name;
  return learnerCtx() + '\n\nSei mein geduldiger, motivierender Sprachlehrer für ' + ln + '. Erkläre auf Deutsch, klar und knapp, mit kurzen Beispielen auf ' + ln + ' und deutscher Übersetzung.' + (S.active === 'ko' ? ' Gib bei koreanischen Beispielen die Umschrift an.' : '') +
    ' Nutze bewährte Lernmethoden: Stell am Ende eine kleine Übungsfrage, verknüpfe Neues mit Bekanntem und dem Deutschen, gib Eselsbrücken. Wenn ich Übungen beantworte, korrigiere freundlich und erkläre meine Fehler.\n\nMeine Frage: ' + q;
}
function readingPrompt(topic) {
  const ln = LANGS[S.active].name;
  return learnerCtx() + '\n\nSchreib mir einen kurzen, interessanten Lesetext auf ' + ln + ' für mein Niveau' + (topic ? ' zum Thema „' + topic + '“' : ' über ein Alltagsthema') + '. ' + (easy() ? '5 bis 7 sehr kurze, einfache Sätze im Präsens. ' : '6 bis 10 Sätze. ') + 'Etwa 90 % der Wörter sollen Wörter sein, die ich schon kenne, oder sehr häufige Wörter.' + (S.active === 'ko' ? ' Benutze die höfliche 해요-Form.' : '') +
    '\n\nAntworte NUR mit einem Codeblock in genau diesem Format, ohne weitere Erklärungen:\nTITEL: Titel auf ' + ln + '\nS: ein Satz auf ' + ln + ' | deutsche Übersetzung\n(eine S-Zeile pro Satz)\nW: wichtiges neues Wort auf ' + ln + ' | Deutsch\n(3 bis 6 W-Zeilen)\nF: einfache Verständnisfrage auf Deutsch | Antwort auf Deutsch\n(2 bis 3 F-Zeilen)';
}
function packPrompt(topic, n) {
  const ln = LANGS[S.active].name;
  return learnerCtx() + '\n\nErstelle ' + n + ' nützliche, häufige Wörter oder Ausdrücke auf ' + ln + ' zum Thema „' + topic + '“, passend zu meinem Niveau. Lass Wörter weg, die ich schon kenne.' + (S.active === 'fr' || S.active === 'nl' ? ' Schreib Nomen immer mit Artikel.' : '') + (S.active === 'ko' ? ' Benutze in Beispielen die höfliche 해요-Form.' : '') +
    '\n\nAntworte NUR mit einem Codeblock, eine Zeile pro Wort, genau in diesem Format:\n' + CARD_FMT();
}
function dictPrompt(q, de) {
  const ln = LANGS[S.active].name;
  return 'Ich spreche Deutsch und lerne ' + ln + ' (Niveau ' + cefr() + '). Erkläre mir bitte kurz ' + (de ? 'wie man „' + q + '“ auf ' + ln + ' sagt' : 'was „' + q + '“ (' + ln + ') auf Deutsch bedeutet') + ': die häufigsten Übersetzungen (mit Wortart, ggf. Artikel/Geschlecht, förmlich oder locker), ein Aussprache-Hinweis für Deutschsprachige, zwei kurze Beispielsätze mit Übersetzung und Hinweise auf typische Fehler.' + (S.active === 'ko' ? ' Gib die Umschrift an.' : '') +
    '\n\nGib zum Schluss in einem Codeblock die wichtigsten Übersetzungen als Lernkarten, eine pro Zeile, in genau diesem Format:\n' + CARD_FMT();
}
// Format aus dem Sprachmodus: alles in einer Zeile, Karten mit || getrennt,
// Wort und Beispiel oft als getrennte Paare: „Wort | Deutsch || Satz | Übersetzung“
function parseSegments(txt, clean1, isHead) {
  const out = []; let cur = null;
  const words = x => x.split(/\s+/).filter(Boolean).length;
  const isSent = x => (/[.?!]$/.test(x) && words(x) >= 3) || words(x) >= 5;
  const segs = txt.replace(/```\w*/g, '\n').split(/\s*\|\|\s*|\n+/).map(x => x.trim()).filter(Boolean);
  for (const sg of segs) {
    let p = sg.replace(/^(?:[-*•]|\d+[.)])\s+/, '').split(/\s*\|\s*/).map(clean1).filter(Boolean);
    if (!p.length || (p.length > 1 && isHead(p[0], p[1]))) continue;
    if (p.length >= 4) { cur = { w: p[0], de: p[1], ex: p[2], exDe: p[3] }; out.push(cur); continue; }
    if (p.length === 1) {
      if (isSent(p[0])) { if (cur && !cur.ex) cur.ex = p[0]; continue; }
      const tk = p[0].split(/\s+/);
      p = tk.length === 2 ? tk : [p[0], p[0]];
    }
    if (p.length === 3) p = [p[0], p[1]];
    if (isSent(p[0])) { if (cur && !cur.ex) { cur.ex = p[0]; cur.exDe = p[1]; } else { cur = { w: p[0], de: p[1], ex: '', exDe: '' }; out.push(cur); } continue; }
    cur = { w: p[0], de: p[1].replace(/\.$/, ''), ex: '', exDe: '' }; out.push(cur);
  }
  // angehängtes Lob am Ende abschneiden („… haben? Great job today!“)
  const last = out[out.length - 1];
  if (last) { if (last.exDe) last.exDe = last.exDe.replace(/([.?!])\s+\S.*$/, '$1'); else last.de = last.de.replace(/([.?!])\s+\S.*$/, '$1'); }
  return out.filter(o => o.w && o.de);
}
function parseCardLines(t) {
  const out = [];
  const clean1 = x => x.trim().replace(/^\*\*(.*)\*\*$/, '$1').replace(/^\*(.*)\*$/, '$1').replace(/^`(.*)`$/, '$1').replace(/^["„“](.*)["“”]$/, '$1').trim();
  const isHead = (a, b) => /^(wort|word|ausdruck|vokabel|französisch|englisch|niederländisch|koreanisch|english|français)/i.test(a) && /^(deutsch|bedeutung|german|übersetzung)/i.test(b);
  const lines = String(t || '').replace(/\r/g, '').split('\n').map(x => x.trim());
  const txt = String(t || '');
  if (/\|\|/.test(txt) && /[^|]\|[^|]/.test(txt)) { const seg = parseSegments(txt, clean1, isHead); if (seg.length) return seg; }
  for (let ln of lines) {
    if (!ln || ln.startsWith('```') || /^\|?[\s:|-]*-{3,}[\s:|-]*$/.test(ln)) continue;
    ln = ln.replace(/^(?:[-*•]|\d+[.)])\s+/, '').replace(/^[A-ZÄÖÜ]{1,5}:\s+/, '');
    // Trenner: | oder || , Tabulator, Gedankenstrich mit Leerzeichen, Semikolon
    let p;
    if (/\|/.test(ln)) p = ln.replace(/^\|+/, '').replace(/\|+$/, '').split(/\s*\|+\s*/);
    else if (/\t/.test(ln)) p = ln.split(/\t+/);
    else if (/\s[–—]\s/.test(ln)) p = ln.split(/\s+[–—]\s+/);
    else if (/\s-\s/.test(ln)) p = ln.split(/\s+-\s+/);
    else if ((ln.match(/;/g) || []).length >= 1 && !/[.!?]\s*;/.test(ln)) p = ln.split(/\s*;\s*/);
    else continue;
    p = p.map(clean1);
    if (p.length < 2 || !p[0] || !p[1] || p[0].length > 80) continue;
    if (isHead(p[0], p[1])) continue;
    if (/^(korrektur|fehler|richtig|falsch)\b/i.test(p[0])) continue;
    out.push({ w: p[0], de: p[1], ex: p[2] || '', exDe: p[3] || '' });
  }
  if (out.length) return out;
  // Tabelle, bei der jede Zelle in einer eigenen Zeile gelandet ist
  const ls = lines.filter(Boolean).filter(x => !x.startsWith('```'));
  for (let i = 0; i < ls.length - 1; i++) {
    if (!isHead(clean1(ls[i]), clean1(ls[i + 1]))) continue;
    let n = 2; while (i + n < ls.length && /^(beispiel|example|satz|übersetzung|translation|deutsche)/i.test(clean1(ls[i + n])) && n < 4) n++;
    for (let k = i + n; k + 1 < ls.length; k += n) out.push({ w: clean1(ls[k]), de: clean1(ls[k + 1] || ''), ex: n > 2 ? clean1(ls[k + 2] || '') : '', exDe: n > 3 ? clean1(ls[k + 3] || '') : '' });
    break;
  }
  return out.filter(o => o.w && o.de);
}
function parseReading(t) {
  const r = { title: '', sentences: [], words: [], questions: [] };
  for (let ln of String(t || '').split('\n')) {
    ln = ln.trim().replace(/^\*\*|\*\*$/g, ''); if (!ln || ln.startsWith('```')) continue;
    const m = ln.match(/^(TITEL|TITLE|S|W|F)\s*:\s*(.*)$/i);
    const body = m ? m[2] : ln, [a, b] = body.split('|').map(x => (x || '').trim());
    const k = m ? m[1].toUpperCase() : (body.includes('|') ? 'S' : '');
    if (k === 'TITEL' || k === 'TITLE') r.title = a;
    else if (k === 'S' && a) r.sentences.push({ t: a, de: b || '' });
    else if (k === 'W' && a) r.words.push({ w: a, de: b || '' });
    else if (k === 'F' && a) r.questions.push({ q: a, a: b || '' });
  }
  if (!r.title) r.title = 'Lesetext';
  return r.sentences.length ? r : null;
}
function pasteModal(title, hint, cb) {
  ui.pasteCb = cb;
  modal('<h2>' + esc(title) + '</h2><p class="small">' + hint + '</p><button class="btn wide" data-act="clipPaste" style="margin-bottom:6px">Aus Zwischenablage einfügen</button><p class="tiny muted" style="margin:0 0 10px">Hat die KI die Antwort auf mehrere Nachrichten verteilt? Kopiere einfach jede Nachricht nacheinander und tippe jedes Mal auf „Aus Zwischenablage einfügen“. Die Teile werden aneinandergehängt.</p><textarea id="pasteT" placeholder="… oder hier lange tippen → Einfügen" style="min-height:140px"></textarea><div id="pasteRes"></div><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-act="closeModal">Abbrechen</button><button class="btn pri" data-act="pasteOk" id="pasteGo">Übernehmen</button></div>');
}
function resetPaste() {
  const g = $('#pasteGo'); if (!g || g.dataset.act === 'pasteOk') return;
  g.dataset.act = 'pasteOk'; g.textContent = 'Übernehmen'; $('#pasteRes').innerHTML = '';
}
function importCards(hint) {
  pasteModal('Karten übernehmen', hint || 'Kopiere die Lernkarten-Liste aus ' + esc(asst().name) + ' (Kopieren-Symbol unter der Antwort) und füge sie hier ein.', txt => {
    const list = parseCardLines(txt);
    if (!list.length) { $('#pasteRes').innerHTML = '<div class="notice" style="margin-top:12px"><b>Keine Karten erkannt.</b> Kein Problem: Tippe auf den Knopf. Er kopiert eine Bitte an ' + esc(asst().name) + ', die Liste im passenden Format zu schicken. Füge sie im selben Chat ein, kopiere die neue Antwort und versuche es hier noch einmal.<div class="row" style="margin-top:10px"><button class="btn sm pri" data-act="fixReq">Bitte kopieren</button></div></div>'; return; }
    ui.pack = list;
    $('#pasteRes').innerHTML = '<p class="small" style="margin-top:12px"><b>' + list.length + ' Karten erkannt.</b> Prüfe sie kurz: Du kannst jedes Feld antippen und korrigieren oder eine Karte abwählen.</p><div class="list" style="max-height:46vh;overflow:auto">' + list.map((o, i) => '<div class="li" style="align-items:flex-start"><input type="checkbox" value="' + i + '" checked aria-label="Karte übernehmen" style="width:22px;height:22px;margin-top:12px;accent-color:var(--acc);flex:none"><div class="grow pv" data-i="' + i + '" style="display:grid;gap:6px">' +
      '<input type="text" data-f="w" value="' + esc(o.w) + '" placeholder="' + esc(LANGS[S.active].name) + '" class="' + ko().trim() + '" style="font-weight:700;min-height:40px;padding:6px 10px">' +
      '<input type="text" data-f="de" value="' + esc(o.de) + '" placeholder="Deutsch" style="min-height:40px;padding:6px 10px">' +
      '<details><summary class="tiny muted" style="cursor:pointer">' + (o.ex ? 'Beispiel: ' + esc(o.ex) : 'Beispielsatz hinzufügen') + '</summary><div style="display:grid;gap:6px;margin-top:6px"><input type="text" data-f="ex" value="' + esc(o.ex) + '" placeholder="Beispielsatz" class="' + ko().trim() + '" style="min-height:40px;padding:6px 10px"><input type="text" data-f="exDe" value="' + esc(o.exDe) + '" placeholder="Übersetzung des Beispiels" style="min-height:40px;padding:6px 10px"></div></details></div></div>').join('') + '</div>';
    const g = $('#pasteGo'); g.textContent = 'Auswahl hinzufügen'; g.dataset.act = 'packAdd';
  });
}
function vChatExt() {
  const st = L(), a = esc(asst().name), sc = SCENES.find(s => s.id === st.extScene);
  const lv = '<label class="f" for="lvl">Dein Niveau</label><select id="lvl" data-set="cefr">' + LEVELS.map(([v, t]) => '<option value="' + v + '"' + (st.cefr === v ? ' selected' : '') + '>' + t + (v === '' ? ' – jetzt ' + level() : '') + '</option>').join('') + '</select>';
  return '<h1>Gespräche üben</h1><p class="muted">Du übst mit ' + a + '. Polyglott schreibt die Anleitung dafür: Rolle, dein Niveau, deine gelernten Wörter und dass deine Fehler korrigiert werden.</p>' + lv +
    (sc ? '<div class="card" style="margin-top:16px;border:2px solid var(--acc)"><h2>' + sc.t + '</h2><ol class="small" style="padding-left:1.2em">' +
      '<li>Tippe auf <b>„In ' + a + ' starten“</b>. ' + openHint() + '</li>' +
      '<li>Antworte schriftlich oder tippe in ' + a + ' auf das <b>Sprach-Symbol</b> und sprich frei, wie am Telefon. Verstehst du etwas nicht, sag oder schreib <b>„Übersetzung“</b>.</li>' +
      '<li>Zum Schluss: Beende den Sprachmodus (falls aktiv) und <b>schreib „Fertig“</b>. Im Sprachmodus kommt die Liste sonst ohne Zeilen an. Dann bekommst du deine Fehler und neuen Wörter als Liste. Kopiere sie und tippe hier auf <b>„Karten übernehmen“</b>, damit sie in deine Wiederholungen kommen.</li></ol>' +
      '<div class="row"><button class="btn pri big" data-act="extChat" data-s="' + sc.id + '">In ' + a + ' starten</button><button class="btn" data-act="importCards">Karten übernehmen</button></div></div>' : '') +
    '<h3 style="margin-top:20px">' + (sc ? 'Andere Situation' : 'Situation wählen') + '</h3><div class="grid2">' + SCENES.map(s => '<button class="unit" style="grid-template-columns:minmax(0,1fr);margin:0' + (s.id === st.extScene ? ';border-color:var(--acc);background:var(--acc-soft)' : '') + '" data-act="extScene" data-s="' + s.id + '"><span><b>' + s.t + '</b><br><span class="small muted">' + s.d + '</span></span></button>').join('') + '</div>';
}
function vTutorExt() {
  const a = esc(asst().name);
  return '<h1>Dein Tutor</h1><p class="muted">Dein Tutor ist ' + a + '. Polyglott gibt deine Frage zusammen mit deinem Niveau (' + cefr() + ') und deinen gelernten Wörtern weiter. So bekommst du Erklärungen auf Deutsch, die zu dir passen, mit Beispielen und kleinen Übungen.</p>' +
    '<form id="tutorForm"><label class="f" for="tutorIn">Deine Frage</label><textarea id="tutorIn" placeholder="z. B. Wann benutze ich … ?"></textarea><button class="btn pri big" type="submit" style="margin-top:12px">In ' + a + ' fragen</button></form>' +
    '<p class="small muted" style="margin-top:10px">' + openHint() + '</p>' +
    '<h3 style="margin-top:18px">Schnellstart</h3><div class="row">' + TUTOR_QUICK.map(q => '<button class="chip" data-act="tutorQuick" data-q="' + esc(q) + '">' + esc(q) + '</button>').join('') + '</div>' +
    '<div class="card soft" style="margin-top:18px"><h3>Neue Wörter aus dem Tutor-Gespräch?</h3><p class="small">Bitte ' + a + ' am Ende: „Gib mir die neuen Wörter als Lernkarten im Format Wort | Deutsch | Beispiel | Übersetzung.“ Dann kopieren und hier übernehmen.</p><button class="btn" data-act="importCards">Karten übernehmen</button></div>';
}

// ===== Ansicht: Einstellungen =====
function vEinstellungen() {
  const s = S.settings, A = s.ai, p = A.provider, l = S.active;
  const vs = l ? langVoices(l) : [];
  const prov = {
    gemini: '<p class="small">1. Öffne <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> und melde dich mit einem Google-Konto an.<br>2. Klicke auf „Create API key“ und kopiere den Schlüssel hierher.<br><span class="muted">Kostenlos mit Tageslimit, das für das Lernen reicht. Hinweis: Im Gratis-Tarif darf Google die Eingaben zur Verbesserung nutzen. Gib also keine privaten Daten ein.</span></p>' +
      '<label class="f" for="gk">API-Key</label><input id="gk" type="password" data-set="ai.gemini.key" value="' + esc(A.gemini.key) + '" autocomplete="off"><label class="f" for="gm">Modell</label><input id="gm" type="text" list="gml" data-set="ai.gemini.model" value="' + esc(A.gemini.model) + '"><datalist id="gml"><option value="gemini-flash-latest"><option value="gemini-flash-lite-latest"><option value="gemini-2.5-flash"><option value="gemini-2.5-flash-lite"></datalist>',
    groq: '<p class="small">1. Öffne <a href="https://console.groq.com/keys" target="_blank" rel="noopener">console.groq.com/keys</a> und registriere dich kostenlos.<br>2. Klicke auf „Create API Key“ und kopiere den Schlüssel hierher.<br><span class="muted">Sehr schnell, kostenlos mit Limits. Bei Koreanisch ist Gemini meist besser.</span></p>' +
      '<label class="f" for="qk">API-Key</label><input id="qk" type="password" data-set="ai.groq.key" value="' + esc(A.groq.key) + '" autocomplete="off"><label class="f" for="qm">Modell</label><input id="qm" type="text" list="qml" data-set="ai.groq.model" value="' + esc(A.groq.model) + '"><datalist id="qml"><option value="llama-3.3-70b-versatile"><option value="openai/gpt-oss-120b"><option value="llama-3.1-8b-instant"></datalist>',
    openai: '<p class="small">Für <a href="https://ollama.com" target="_blank" rel="noopener">Ollama</a> auf deinem PC (kostenlos, privat, offline): Ollama installieren, ein Modell laden (z. B. <code>ollama pull qwen2.5:7b</code>) und Ollama mit der Umgebungsvariable <code>OLLAMA_ORIGINS=*</code> starten. Geht auch mit anderen OpenAI-kompatiblen Diensten wie OpenRouter.</p>' +
      '<label class="f" for="ou">Adresse</label><input id="ou" type="url" data-set="ai.openai.url" value="' + esc(A.openai.url) + '"><label class="f" for="om">Modell</label><input id="om" type="text" data-set="ai.openai.model" value="' + esc(A.openai.model) + '"><label class="f" for="ok">API-Key (optional)</label><input id="ok" type="password" data-set="ai.openai.key" value="' + esc(A.openai.key) + '" autocomplete="off">',
    webllm: '<p class="small">Die KI läuft komplett in deinem Browser: ohne Konto, privat und nach dem ersten Laden auch offline. Du brauchst Chrome oder Edge mit WebGPU (am besten am PC). Beim ersten Start wird das Modell einmalig heruntergeladen (ca. 1–5 GB). Kleine Modelle machen mehr Fehler als Gemini.</p>' +
      '<label class="f" for="wm">Modell</label><select id="wm" data-set="ai.webllm.model">' + [['Qwen2.5-1.5B-Instruct-q4f16_1-MLC', 'Qwen 2.5 1.5B – klein und schnell (ca. 1 GB)'], ['Llama-3.2-3B-Instruct-q4f16_1-MLC', 'Llama 3.2 3B – ausgewogen (ca. 2 GB)'], ['gemma-2-2b-it-q4f16_1-MLC', 'Gemma 2 2B – gut für Sprachen (ca. 1,5 GB)'], ['Qwen2.5-7B-Instruct-q4f16_1-MLC', 'Qwen 2.5 7B – beste Qualität (ca. 5 GB)']].map(([v, t]) => '<option value="' + v + '"' + (A.webllm.model === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>'
  };
  return '<h1>Einstellungen</h1>' +
    '<div class="card"><h2>Lernziel</h2>' +
    '<label class="f" for="sg">Tagesziel: <span id="sgv">' + s.goalMin + '</span> Minuten</label><input id="sg" type="range" min="5" max="90" step="5" value="' + s.goalMin + '" data-set="goalMin" data-num data-out="sgv">' +
    '<label class="f" for="sn">Neue Wörter pro Tag: <span id="snv">' + s.newPerDay + '</span></label><input id="sn" type="range" min="0" max="40" step="1" value="' + s.newPerDay + '" data-set="newPerDay" data-num data-out="snv">' +
    '<p class="tiny muted">Empfehlung: 5–15 neue Wörter pro Tag. Jedes neue Wort erzeugt in den Folgetagen einige Wiederholungen.</p></div>' +
    '<div class="card"><h2>Hören und Sprechen</h2>' +
    '<label class="f" for="sr">Sprechtempo: <span id="srv">' + s.rate + '</span></label><input id="sr" type="range" min="0.5" max="1.3" step="0.05" value="' + s.rate + '" data-set="rate" data-num data-out="srv">' +
    '<label class="row" style="margin-top:12px;min-height:44px"><input type="checkbox" data-set="autoSpeak"' + (s.autoSpeak ? ' checked' : '') + ' style="width:22px;height:22px;accent-color:var(--acc)"> Wörter und Antworten automatisch vorlesen</label>' +
    '<label class="row" style="min-height:44px"><input type="checkbox" data-set="romanize"' + (s.romanize ? ' checked' : '') + ' style="width:22px;height:22px;accent-color:var(--acc)"> Koreanisch: Umschrift in lateinischen Buchstaben anzeigen</label>' +
    (l ? '<label class="f" for="sv">Stimme für ' + LANGS[l].name + '</label>' + (vs.length ? '<div class="row" style="flex-wrap:nowrap"><select id="sv" data-set="voice.' + l + '"><option value="">Automatisch</option>' + vs.map(v => '<option value="' + esc(v.voiceURI) + '"' + (s.voice[l] === v.voiceURI ? ' selected' : '') + '>' + esc(v.name) + ' (' + esc(v.lang) + ')</option>').join('') + '</select><button class="btn" data-act="say" data-t="' + esc(clean(VOCAB[l].c1.ex)) + '" data-l="' + l + '">Test</button></div>' : '<div class="notice">Auf diesem Gerät wurde keine Stimme für ' + LANGS[l].name + ' gefunden. Installiere sie in den Systemeinstellungen unter Sprache/Text-zu-Sprache oder nutze Chrome bzw. Edge.</div>') : '') +
    '<p class="tiny muted">Spracherkennung: ' + (SR ? 'verfügbar' : 'in diesem Browser nicht verfügbar (Chrome, Edge oder Safari nutzen)') + '.</p></div>' +
    '<div class="card"><h2>KI-Assistent</h2><p class="small">Für Gespräche, Tutor, Lesetexte, Wortpakete und ausführliche Wörterbuch-Erklärungen nutzt Polyglott eine kostenlose KI-App deiner Wahl. Polyglott schreibt die passende Anleitung und öffnet die App. Dort kannst du auch per Sprache üben.</p>' +
    '<label class="f" for="as">Meine KI-App</label><select id="as" data-set="assistant">' + Object.entries({ chatgpt: 'ChatGPT (empfohlen, Text wird direkt eingefügt)', ecosia: 'Ecosia KI-Chat', gemini: 'Gemini', lechat: 'Le Chat (Mistral)', copy: 'Andere KI-App (nur kopieren)' }).map(([k, t]) => '<option value="' + k + '"' + ((s.assistant || 'chatgpt') === k ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>' +
    '<p class="tiny muted" style="margin-top:8px">Tipp: Für Sprechübungen ist ChatGPT mit seinem Sprachmodus besonders gut.</p></div>' +
    '<details class="card"><summary style="cursor:pointer;min-height:32px"><b>Für Fortgeschrittene: KI direkt in der App</b> <span class="small muted">(API-Schlüssel, eigener PC)</span></summary><p class="small muted" style="margin-top:10px">Statt einer KI-App kann Polyglott auch direkt eine KI ansprechen. Diese Schnittstellen sind meist für Entwickler gedacht. Prüfe die Nutzungsbedingungen des Anbieters. Ist hier ein Anbieter gewählt, laufen Gespräche und Tutor direkt in Polyglott.</p>' +
    '<label class="f" for="ap">Anbieter</label><select id="ap" data-set="ai.provider" data-rerender>' + Object.entries({ none: 'Keine KI', gemini: 'Google Gemini – beste Qualität, kostenloser Key (empfohlen)', groq: 'Groq – sehr schnell, kostenloser Key', webllm: 'Im Browser (WebLLM) – privat, ohne Konto', openai: 'Ollama / OpenAI-kompatibel – auf deinem PC' }).map(([k, t]) => '<option value="' + k + '"' + (p === k ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>' +
    (prov[p] ? '<div style="margin-top:12px">' + prov[p] + '</div><div class="row" style="margin-top:14px"><button class="btn pri" data-act="testAI">Verbindung testen</button><span id="aiTest" class="small"></span></div>' : '') + '</details>' +
    '<div class="card"><h2>Daten</h2><p class="small muted">Dein Fortschritt wird nur auf diesem Gerät gespeichert. Mit Export und Import überträgst du ihn auf ein anderes Gerät oder sicherst ihn. API-Keys werden nicht exportiert.</p><div class="row"><button class="btn" data-act="exportData">Exportieren</button><button class="btn" data-act="importData">Importieren</button>' + (l ? '<button class="btn" data-act="resetLang" style="color:var(--bad)">' + LANGS[l].name + ' zurücksetzen</button>' : '') + '</div></div>' +
    '<div class="card soft"><h2>Die Lernmethode</h2><ul class="small" style="padding-left:1.2em;margin:0">' +
    '<li><b>Verteilte Wiederholung mit FSRS:</b> Ein modernes Gedächtnismodell berechnet für jedes Wort Stabilität und Schwierigkeit und plant die Wiederholung so, dass du dich mit etwa 90 % Wahrscheinlichkeit erinnerst.</li>' +
    '<li><b>Abruf statt Wiedererkennen:</b> Mit wachsender Sicherheit werden die Übungen schwerer: erst auswählen, dann hören, schreiben und sprechen.</li>' +
    '<li><b>Gemischtes Üben (Interleaving)</b> und kurze tägliche Einheiten wirken besser als seltenes Pauken.</li>' +
    '<li><b>Wortschatz nach Häufigkeit</b> und immer im Satzzusammenhang.</li>' +
    '<li><b>Verständlicher Input und Output:</b> Lesetexte auf deinem Niveau und Gespräche mit sofortiger Korrektur.</li></ul></div>' +
    '<div class="card soft"><h2>Als App installieren</h2><p class="small">Am Handy in Chrome: Menü (⋮) → „Zum Startbildschirm hinzufügen“. Auf dem iPhone in Safari: Teilen → „Zum Home-Bildschirm“. Am PC in Chrome/Edge: Installieren-Symbol in der Adressleiste.</p></div>';
}
function setPath(path, val) {
  if (path === 'cefr') { L().cefr = val; save(); return; }
  const ks = path.split('.'); let o = S.settings;
  ks.slice(0, -1).forEach(k => { o = o[k] = o[k] || {}; });
  o[ks[ks.length - 1]] = val; save();
}
function exportData() {
  const copy = JSON.parse(JSON.stringify(S));
  copy.settings.ai.gemini.key = ''; copy.settings.ai.groq.key = ''; copy.settings.ai.openai.key = '';
  const txt = JSON.stringify(copy);
  let ok = false;
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = 'polyglott-' + dk() + '.json'; document.body.append(a); a.click(); a.remove(); ok = true; } catch (e) { }
  modal('<h2>Daten exportieren</h2><p class="small">' + (ok ? 'Der Download wurde gestartet. Falls nichts passiert ist, kopiere' : 'Kopiere') + ' den Text und speichere ihn, z. B. in einer Notiz oder Mail an dich selbst.</p><textarea id="expT" readonly style="min-height:140px;font-size:12px">' + esc(txt) + '</textarea><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-act="closeModal">Schließen</button><button class="btn pri" data-act="copyExp">Kopieren</button></div>');
}
function importData() {
  modal('<h2>Daten importieren</h2><p class="small">Wähle eine Export-Datei oder füge den exportierten Text ein. <b>Achtung:</b> Der aktuelle Fortschritt auf diesem Gerät wird ersetzt (API-Keys bleiben erhalten).</p><input type="file" id="impF" accept=".json,application/json" style="margin-bottom:10px"><textarea id="impT" placeholder="oder Text hier einfügen"></textarea><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-act="closeModal">Abbrechen</button><button class="btn pri" data-act="doImport">Importieren</button></div>');
  $('#impF').onchange = async e => { const f = e.target.files[0]; if (f) $('#impT').value = await f.text(); };
}

// ===== Lernsitzung =====
let sess = null;
function startSession(opts = {}) {
  const l = S.active, cs = L().cards;
  let q = [];
  if (opts.mode === 'flip') {
    let ids = dueIds();
    if (ids.length < 5) ids = [...ids, ...shuffle(Object.keys(cs).filter(id => cs[id].reps > 0 && !ids.includes(id) && item(id)))].slice(0, 20);
    if (!ids.length) return toast('Noch keine gelernten Karten. Starte zuerst eine Lektion.');
    q = ids.slice(0, 40).map(id => ({ id, type: 'flip' }));
  } else {
    const due = dueIds().slice(0, opts.unit ? 20 : 80);
    let fresh = [];
    if (opts.mode !== 'review') fresh = newPool(l, opts.unit || null).slice(0, opts.unit ? 8 : Math.min(newLeft(), 15));
    if (!due.length && !fresh.length) {
      if (opts.unit) return toast('Alle Wörter dieser Einheit sind gelernt. Sie kommen automatisch zur Wiederholung.');
      return toast('Heute ist nichts mehr fällig. Super!');
    }
    const rev = shuffle(due).map(id => ({ id, type: null }));
    // neue Wörter in Dreiergruppen: vorstellen, dann sofort abfragen; Wiederholungen dazwischen
    const groups = [];
    for (let i = 0; i < fresh.length; i += 3) { const g = fresh.slice(i, i + 3); groups.push([...g.map(id => ({ id, type: 'intro' })), ...shuffle(g).map(id => ({ id, type: 'mc', isNew: true }))]); }
    const per = groups.length ? Math.ceil(rev.length / (groups.length + 1)) : rev.length;
    q.push(...rev.splice(0, per));
    for (const g of groups) { q.push(...g); q.push(...rev.splice(0, per)); }
    q.push(...rev);
    // zum Abschluss neue Wörter aktiv abrufen
    q.push(...shuffle(fresh).map(id => ({ id, type: 'recall' })));
  }
  sess = { q, i: 0, ok: 0, bad: 0, rated: new Set(), newc: 0, noSpeak: false, retries: {}, start: Date.now(), mode: opts.mode, kind: 'vocab' };
  renderSession();
}
function hangulSession(gi) {
  const vowelsAll = [...HANGUL[0].items, ...HANGUL[3].items].map(x => x[0]);
  const consAll = [...HANGUL[1].items, ...HANGUL[2].items].map(x => x[0]);
  const q = [];
  for (let n = 0; n < 10; n++) {
    let c, v;
    if (gi === 9) { c = pick(consAll); v = pick(vowelsAll); }
    else if (gi === 0 || gi === 3) { c = Math.random() < .5 ? 'ㅇ' : pick(HANGUL[1].items.map(x => x[0])); v = pick(HANGUL[gi].items.map(x => x[0])); }
    else { c = pick(HANGUL[gi].items.map(x => x[0])); v = pick(HANGUL[0].items.slice(0, 6).map(x => x[0])); }
    const s = syl(c, v);
    q.push({ type: Math.random() < .5 ? 'hgRead' : 'hgListen', s, g: gi, c, v });
  }
  sess = { q, i: 0, ok: 0, bad: 0, rated: new Set(), newc: 0, retries: {}, start: Date.now(), kind: 'hangul', g: gi, pool: { c: gi === 9 ? consAll : gi === 0 || gi === 3 ? ['ㅇ', ...HANGUL[1].items.map(x => x[0])] : HANGUL[gi].items.map(x => x[0]), v: gi === 9 ? vowelsAll : gi === 0 || gi === 3 ? HANGUL[gi].items.map(x => x[0]) : HANGUL[0].items.slice(0, 6).map(x => x[0]) } };
  renderSession();
}
function pickType(id) {
  const c = L().cards[id], s = c?.s || 0, it = item(id), l = S.active;
  const tts = hasTTS(l), speak = SR && !sess.noSpeak;
  const cloze = !!clozeOf(it);
  let pool;
  if (s < 3) pool = ['mc', 'mc2', tts && 'listen'];
  else if (s < 12) pool = ['type', 'mc2', tts && 'dict', cloze && 'cloze', speak && 'speak'];
  else pool = ['type', tts && 'dict', cloze && 'cloze', speak && 'speak', 'type'];
  if (l === 'ko' && s < 6) pool = pool.map(t => t === 'type' ? 'mc2' : t);
  return pick(pool.filter(Boolean));
}
function clozeOf(it) {
  if (!it?.ex) return null;
  for (const v of String(it.w).replace(/\s*\(.*?\)/g, '').split(/\s*\/\s*/)) {
    const w = v.replace('…', '').trim(); if (w.length < 2 || /\s{2}/.test(w)) continue;
    const pat = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = S.active === 'ko' ? new RegExp(pat, 'iu') : new RegExp('(^|[^\\p{L}\'])(' + pat + ')(?=$|[^\\p{L}])', 'iu');
    const m = it.ex.match(re);
    if (m) return S.active === 'ko' ? { idx: m.index, len: m[0].length } : { idx: m.index + m[1].length, len: m[2].length };
  }
  return null;
}
function distract(it, n = 3, field = 'w') {
  const all = allItems().filter(x => x.id !== it.id && norm(x[field]) !== norm(it[field]));
  const same = shuffle(all.filter(x => x.unit === it.unit)), rest = shuffle(all);
  const out = []; for (const x of [...same, ...rest]) { if (out.length >= n) break; if (!out.some(o => norm(o[field]) === norm(x[field]))) out.push(x); }
  return out;
}
function renderSession() {
  const s = sess; if (!s) return;
  if (s.i >= s.q.length) return sessionEnd();
  const cur = s.q[s.i]; s.answered = false; s.cur = cur;
  if (s.kind === 'vocab' && !cur.type) cur.type = pickType(cur.id);
  if (s.kind === 'vocab' && cur.type === 'recall') cur.type = S.active === 'ko' ? (hasTTS('ko') ? pick(['mc2', 'listen']) : 'mc2') : pick(['type', hasTTS(S.active) ? 'dict' : 'type']);
  const base = s.q.filter(x => !x.retry).length, doneBase = s.q.slice(0, s.i).filter(x => !x.retry).length;
  const pct = doneBase / Math.max(1, base) * 100;
  const label = cur.retry ? 'Wiederholung' : (doneBase + 1) + '/' + base;
  let el = $('#sess');
  if (!el) { el = document.createElement('div'); el.id = 'sess'; el.className = 'session'; document.body.append(el); document.body.style.overflow = 'hidden'; }
  const ex = s.kind === 'hangul' ? hangulEx(cur) : exercise(cur);
  el.innerHTML = '<div class="shead"><button class="iconbtn" data-act="quitSess" aria-label="Beenden">' + IC.x + '</button><div class="bar"><i style="width:' + pct + '%"></i></div><span class="small muted">' + label + '</span></div>' +
    '<div class="sbody">' + (cur.retry ? '<div><span class="chip acc" style="margin-bottom:10px">Noch einmal üben</span></div>' : '') + ex.body + '</div><div class="sfoot" id="sfoot"><div class="in">' + ex.foot + '</div></div>';
  ex.mount?.();
  const inp = $('#ans'); if (inp) setTimeout(() => inp.focus(), 60);
}
function exercise(cur) {
  const it = item(cur.id), l = S.active, w = clean(it.w);
  const exLine = it.ex ? '<p class="q-ex' + ko() + '" style="margin-top:14px">' + esc(it.ex) + ' ' + spk(it.ex) + '</p>' + romLine(it.ex) + '<p class="muted">' + esc(it.exDe) + '</p>' : '';
  const speakBox = '<div class="card soft" style="margin-top:14px;padding:14px"><div class="row"><button class="btn" data-act="introSpeak" id="micBtn">' + IC.mic + ' Nachsprechen</button><span class="small muted">' + (SR ? 'Sprich das Wort, die App bewertet deine Aussprache.' : 'Aussprache-Bewertung: In diesem Browser ist keine Spracherkennung verfügbar.') + '</span></div><div id="heard"></div></div>';
  const checkFoot = '<div class="row between"><button class="btn ghost" data-act="dontKnow">Weiß ich nicht</button><button class="btn pri big" data-act="checkAns">Prüfen</button></div>';
  switch (cur.type) {
    case 'intro':
      return {
        body: '<div class="q-kind">Neues Wort</div><div class="row" style="align-items:center">' + spk(w) + '<div class="q-word' + ko() + '">' + esc(it.w) + '</div></div>' + (l === 'ko' && S.settings.romanize ? '<div class="muted">[' + esc(roman(w)) + ']</div>' : '') +
          '<p style="font-size:22px;font-weight:650;margin:6px 0">' + esc(it.de) + '</p>' + exLine + (it.note ? '<div class="notice info small">' + linkKo(it.note) + '</div>' : '') + speakBox,
        foot: '<div class="row" style="justify-content:flex-end"><button class="btn pri big" data-act="next">Weiter</button></div>',
        mount: () => { if (!L().cards[cur.id]) { addCard(cur.id); sess.newc++; LG().neu++; save(); } if (S.settings.autoSpeak) say(w); }
      };
    case 'mc': case 'mc2': case 'listen': {
      const toDe = cur.type === 'mc';
      const field = toDe ? 'de' : 'w';
      const opts = shuffle([it, ...distract(it, 3, field)]);
      cur.opts = opts.map(o => o.id);
      const head = cur.type === 'mc' ? '<div class="q-kind">Was bedeutet das?</div><div class="row">' + spk(w) + '<div class="q-word' + ko() + '">' + esc(it.w) + '</div></div>' + (l === 'ko' && S.settings.romanize ? '<div class="muted">[' + esc(roman(w)) + ']</div>' : '')
        : cur.type === 'mc2' ? '<div class="q-kind">Wie sagt man das auf ' + LANGS[l].name + '?</div><div class="q-word">' + esc(it.de) + '</div>'
          : '<div class="q-kind">Hör zu: Welches Wort ist das?</div><button class="mic" data-act="say" data-t="' + esc(w) + '" data-l="' + l + '" aria-label="Nochmal hören">' + IC.spk + '</button>';
      return {
        body: head + '<div class="opts">' + opts.map((o, k) => '<button class="opt' + (field === 'w' ? ko() : '') + '" data-act="mcPick" data-id="' + o.id + '"><span class="muted tiny">' + (k + 1) + '</span>&nbsp; ' + esc(o[field]) + (field === 'w' ? romLine(clean(o.w), 'muted small optrom') : '') + '</button>').join('') + '</div>',
        foot: '<div class="row" style="justify-content:flex-start"><button class="btn ghost" data-act="dontKnow">Weiß ich nicht</button></div>',
        mount: () => { if (cur.type !== 'mc2' && S.settings.autoSpeak || cur.type === 'listen') say(w); }
      };
    }
    case 'type':
      return { body: '<div class="q-kind">Übersetze ins ' + LANGS[l].name + 'e</div><div class="q-word">' + esc(it.de) + '</div><p class="muted small">' + esc(it.exDe) + '</p><input id="ans" class="answer' + ko() + '" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Deine Antwort"><div class="row" style="margin-top:10px"><button class="btn sm" data-act="hint">Tipp</button>' + (l === 'fr' ? ['é', 'è', 'ê', 'à', 'ç', 'ù', 'ô', 'î', 'œ'].map(c => '<button class="btn sm" data-act="ins" data-c="' + c + '">' + c + '</button>').join('') : '') + '</div>', foot: checkFoot };
    case 'dict':
      return { body: '<div class="q-kind">Hör zu und schreib, was du hörst</div><button class="mic" data-act="say" data-t="' + esc(w) + '" data-l="' + l + '" aria-label="Nochmal hören">' + IC.spk + '</button><button class="btn sm ghost" style="align-self:center" data-act="slow" data-t="' + esc(w) + '">Langsam</button><input id="ans" class="answer' + ko() + '" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Was hast du gehört?">', foot: checkFoot, mount: () => say(w) };
    case 'cloze': {
      const cz = clozeOf(it);
      cur.answer = it.ex.slice(cz.idx, cz.idx + cz.len);
      const gap = esc(it.ex.slice(0, cz.idx)) + '<span style="display:inline-block;min-width:80px;border-bottom:3px solid var(--acc)">&nbsp;</span>' + esc(it.ex.slice(cz.idx + cz.len));
      return { body: '<div class="q-kind">Ergänze die Lücke</div><p class="q-ex' + ko() + '" style="font-size:24px;font-weight:650">' + gap + '</p><p class="muted">' + esc(it.exDe) + '</p><p class="small">Gesucht: <b>' + esc(it.de) + '</b></p><input id="ans" class="answer' + ko() + '" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Fehlendes Wort">', foot: checkFoot };
    }
    case 'speak':
      return {
        body: '<div class="q-kind">Sprich das Wort aus</div><div class="q-word' + ko() + '">' + esc(it.w) + '</div><p class="muted">' + esc(it.de) + '</p><div class="row">' + spk(w) + '<span class="small muted">Erst anhören, dann sprechen</span></div><button class="mic" id="micBtn" data-act="speakTry" aria-label="Aufnahme starten">' + IC.mic + '</button><p class="center small muted" id="heard" style="text-align:center">Tippe aufs Mikrofon und sprich.</p>',
        foot: '<div class="row between"><button class="btn ghost" data-act="noSpeak">Kann gerade nicht sprechen</button><button class="btn" data-act="dontKnow">Überspringen</button></div>'
      };
    case 'flip':
      return {
        body: '<div class="q-kind">Karteikarte · Erinnerst du dich?</div><div class="flash" data-act="flip" id="flash"><div class="q-word">' + esc(it.de) + '</div><p class="muted small">Tippen zum Umdrehen</p></div>',
        foot: '<button class="btn pri big wide" data-act="flip">Umdrehen <kbd>Leertaste</kbd></button>'
      };
  }
}
function hangulEx(cur) {
  const opts = new Set([cur.s]); let guard = 0;
  while (opts.size < 4 && guard++ < 50) opts.add(syl(pick(sess.pool.c), pick(sess.pool.v)));
  cur.opts = shuffle([...opts]);
  if (cur.type === 'hgRead') return {
    body: '<div class="q-kind">Wie liest man diese Silbe?</div><div class="q-word ko" style="font-size:72px;text-align:center">' + cur.s + '</div><div class="opts">' + cur.opts.map(o => '<button class="opt" data-act="hgPick" data-s="' + o + '">' + esc(roman(o)) + '</button>').join('') + '</div>',
    foot: '<span class="small muted">Tipp: Konsonant + Vokal zusammensetzen.</span>'
  };
  return {
    body: '<div class="q-kind">Hör zu: Welche Silbe ist das?</div><button class="mic" data-act="say" data-t="' + cur.s + '" data-l="ko">' + IC.spk + '</button><div class="opts" style="grid-template-columns:1fr 1fr">' + cur.opts.map(o => '<button class="opt ko" style="font-size:34px;text-align:center" data-act="hgPick" data-s="' + o + '">' + o + '</button>').join('') + '</div>',
    foot: '<span class="small muted">Die Aussprache kommt aus der Sprachausgabe deines Geräts.</span>', mount: () => say(cur.s, 'ko', 0.8)
  };
}
function grade(g, msg, extra = '') {
  const s = sess, cur = s.cur; if (s.answered) return; s.answered = true;
  if (s.kind === 'vocab') {
    const c = L().cards[cur.id] || addCard(cur.id);
    if (cur.type !== 'flip' || g) {
      const isRetry = (s.retries[cur.id] || 0) > 0;
      if (!isRetry || g === 1) review(c, g);
      LG().rev++; if (g > 1) LG().ok++;
      if (!s.rated.has(cur.id)) { s.rated.add(cur.id); g > 1 ? s.ok++ : s.bad++; }
      if (g === 1 && !cur.retry && (s.retries[cur.id] || 0) < 1) {
        s.retries[cur.id] = (s.retries[cur.id] || 0) + 1;
        s.q.splice(Math.min(s.q.length, s.i + 4), 0, { id: cur.id, type: s.mode === 'flip' ? 'flip' : 'mc2', retry: true });
      }
      save();
    }
  } else { g > 1 ? s.ok++ : s.bad++; }
  if (cur.type === 'flip') { next(); return; }
  const it = s.kind === 'vocab' ? item(cur.id) : null;
  const foot = $('#sfoot');
  foot.className = 'sfoot ' + (g === 1 ? 'bad' : g === 2 ? 'hard' : 'ok');
  const sol = it ? '<div class="row" style="margin-top:4px">' + spk(clean(it.w)) + '<span><b class="' + ko().trim() + '" style="font-size:19px">' + esc(it.w) + '</b>' + rom(clean(it.w)) + ' = ' + esc(it.de) + '<br><span class="small' + ko() + '">' + esc(it.ex) + '</span>' + romLine(it.ex, 'tiny muted') + '</span></div>' : '';
  foot.innerHTML = '<div class="in"><div class="row between" style="align-items:flex-end"><div style="flex:1"><b style="font-size:19px;color:' + (g === 1 ? 'var(--bad)' : g === 2 ? 'var(--warn)' : 'var(--ok)') + '">' + esc(msg || (g === 1 ? 'Noch nicht ganz.' : 'Richtig!')) + '</b>' + extra + (g < 3 || cur.type === 'type' || cur.type === 'dict' || cur.type === 'cloze' ? sol : '') + '</div><button class="btn pri big" data-act="next" id="nextBtn">Weiter</button></div></div>';
  if (it && g > 1 && S.settings.autoSpeak && cur.type !== 'listen' && cur.type !== 'mc') say(clean(it.w));
  $('#ans')?.setAttribute('readonly', '');
  $('#nextBtn')?.focus();
}
function next() { if (!sess) return; sess.i++; renderSession(); }
function sessionEnd() {
  const s = sess, el = $('#sess'), n = s.ok + s.bad, mins = Math.max(1, Math.round((Date.now() - s.start) / 60000));
  if (s.kind === 'hangul') { const prev = L().hangul[s.g]; L().hangul[s.g] = Math.max(prev || 0, s.ok); save(); }
  const rate = n ? Math.round(s.ok / n * 100) : 0;
  el.innerHTML = '<div class="sbody" style="justify-content:center;text-align:center;align-items:center"><div class="badge" style="width:84px;height:84px;font-size:30px;margin-bottom:16px">' + IC.check + '</div><h1>' + (rate >= 80 ? 'Großartig!' : rate >= 50 ? 'Gut gemacht!' : 'Dranbleiben lohnt sich!') + '</h1>' +
    '<div class="stats" style="width:100%;max-width:520px;grid-template-columns:repeat(3,minmax(0,1fr))"><div class="stat"><b>' + n + '</b><span>' + (s.kind === 'hangul' ? 'Fragen' : 'Wörter geübt') + '</span></div><div class="stat"><b>' + rate + ' %</b><span>auf Anhieb richtig</span></div><div class="stat"><b>' + (s.kind === 'hangul' ? mins : s.newc) + '</b><span>' + (s.kind === 'hangul' ? 'Minuten' : 'neue Wörter') + '</span></div></div>' +
    '<p class="muted" style="max-width:440px">' + (s.kind === 'hangul' ? 'Wiederhole das Quiz, bis du sicher 9 von 10 schaffst.' : 'Die Wörter werden jetzt im besten Abstand wieder vorgelegt: schwierige bald, sichere später.') + '</p>' +
    '<button class="btn pri big" data-act="closeSess">Fertig</button></div>';
  sess = null;
}
function closeSess() { sess = null; $('#sess')?.remove(); document.body.style.overflow = ''; try { speechSynthesis.cancel(); } catch (e) { } render(); }

// ===== Aktionen =====
const ACT = {
  pickLang: langPicker,
  setLang: el => setLang(el.dataset.l),
  say: el => say(el.dataset.t, el.dataset.l || S.active),
  slow: el => say(el.dataset.t, S.active, 0.6),
  closeModal,
  start: el => startSession({ mode: el.dataset.mode, unit: el.dataset.unit ? +el.dataset.unit : null }),
  flipSession: () => startSession({ mode: 'flip' }),
  openUnit: el => { ui.unit = +el.dataset.u; ui.lsub = null; if (view !== 'lektionen') location.hash = 'lektionen'; else render(); scrollTo(0, 0); },
  openHangul: (el, e) => { e.preventDefault(); ui.lsub = 'hangul'; ui.unit = null; if (view !== 'lektionen') location.hash = 'lektionen'; else render(); scrollTo(0, 0); },
  openLesen: () => { ui.lsub = 'lesen'; render(); scrollTo(0, 0); },
  backL: () => { ui.unit = null; ui.lsub = null; render(); },
  sayAll: async el => {
    const ids = CONCEPTS.filter(c => c.unit === +el.dataset.u).map(c => c.id);
    for (const id of ids) { if (view !== 'lektionen' || ui.unit !== +el.dataset.u) break; await new Promise(r => { say(clean(item(id).w)); setTimeout(r, 1700); }); }
  },
  askTutor: el => { if (!aiOn()) return openAssistant(tutorPrompt(el.dataset.q)); ui.talk = 'tutor'; location.hash = 'sprechen'; setTimeout(() => tutorSend(el.dataset.q), 50); },
  extScene: el => { L().extScene = el.dataset.s; save(); render(); scrollTo(0, 0); },
  extChat: el => openAssistant(chatPrompt(el.dataset.s)),
  extReading: () => openAssistant(readingPrompt($('#rdTopic')?.value.trim())),
  pasteReading: () => pasteModal('Lesetext übernehmen', 'Kopiere die Antwort aus ' + esc(asst().name) + ' (Kopieren-Symbol unter der Antwort) und füge sie hier ein.', txt => {
    const r = parseReading(txt);
    if (!r) return toast('Kein Text erkannt. Erwartet werden Zeilen wie „S: Satz | Übersetzung“.', 6000);
    ui.reading = L().reading = r; ui.readTr = false; save(); closeModal(); render(); scrollTo(0, 0);
  }),
  importCards: () => importCards(),
  fixReq: async () => { try { await navigator.clipboard.writeText(FIX_REQ()); toast('Bitte kopiert. Jetzt in ' + asst().name + ' einfügen und senden.', 5000); } catch (e) { promptModal(FIX_REQ()); } },
  clipPaste: async () => { try { const t = await navigator.clipboard.readText(); if (!t) throw 0; const a = $('#pasteT'); if (a.value.trim() && a.value.includes(t.trim())) return toast('Dieser Teil ist schon eingefügt.'); const add = !!a.value.trim(); a.value = add ? a.value.replace(/\s+$/, '') + '\n' + t : t; resetPaste(); if (add) toast('Teil angehängt'); } catch (e) { toast('Zugriff auf die Zwischenablage nicht möglich. Bitte lange ins Feld tippen → Einfügen.', 5000); $('#pasteT').focus(); } },
  pasteOk: () => ui.pasteCb?.($('#pasteT').value),
  packAdd: () => {
    $$('#pasteRes .pv').forEach(d => { const o = ui.pack[+d.dataset.i]; $$('input[data-f]', d).forEach(inp => { o[inp.dataset.f] = inp.value.trim(); }); });
    const sel = $$('#pasteRes input[type=checkbox]:checked, #apRes input:checked').map(c => ui.pack[+c.value]).filter(o => o.w && o.de); sel.forEach(o => addCustom(o)); closeModal(); render(); toast(sel.length + ' Wörter hinzugefügt. Sie kommen in deinen nächsten Lerneinheiten.'); },
  dictExt: () => { const q = ($('#dictQ')?.value || '').trim(); if (!q) return toast('Gib zuerst ein Wort oder einen Satz ein.'); openAssistant(dictPrompt(q, ui.dictDir === 'de')); setTimeout(() => importCards('Wenn du die Lernkarten aus ' + esc(asst().name) + ' übernehmen möchtest: dort kopieren und hier einfügen.'), 400); },
  aiPackExt: () => { const t = $('#apT').value.trim(); if (!t) return toast('Bitte ein Thema eingeben.'); openAssistant(packPrompt(t, $('#apN').value)); importCards('Wenn ' + esc(asst().name) + ' die Liste erstellt hat: dort kopieren (Kopieren-Symbol unter der Antwort) und hier einfügen.'); },
  hangulQuiz: el => hangulSession(+el.dataset.g),
  genReading: async () => {
    const topic = $('#rdTopic')?.value.trim();
    const known = shuffle(Object.keys(L().cards).filter(id => L().cards[id].reps > 0)).slice(0, 80).map(id => item(id)?.w).filter(Boolean);
    const ln = LANGS[S.active].en, lv = cefr();
    ui.busy = true; render();
    try {
      const j = await aiJSON('You write graded readers for German-speaking language learners. Answer only with JSON.', [{ role: 'user', content: 'Write a short, engaging text in ' + ln + ' for a learner at CEFR level ' + lv + '. ' + (lv === 'A0' || lv === 'A1' ? '5-7 very short, simple sentences in present tense. ' : '6-10 sentences. ') + (topic ? 'Topic: ' + topic + '. ' : 'Choose an everyday topic. ') + (known.length ? 'Mainly use these known words (about 90% of the text should be known or very common words): ' + known.join(', ') + '. ' : 'Use only the most frequent basic words. ') + (S.active === 'ko' ? 'Use polite 해요 style. ' : '') + 'Return JSON: {"title":"title in ' + ln + '","sentences":[{"t":"sentence","de":"German translation"}],"words":[{"w":"new or important word (dictionary form)","de":"German"}],"questions":[{"q":"simple comprehension question in German","a":"answer in German"}]} with 3-6 words and 2-3 questions.' }], { temp: 0.8 });
      if (!j.sentences?.length) throw new Error('Die KI hat keinen Text geliefert. Bitte nochmal versuchen.');
      ui.reading = L().reading = { title: j.title || 'Lesetext', sentences: j.sentences.filter(s => s && s.t), words: (j.words || []).filter(w => w && w.w), questions: j.questions || [] }; ui.readTr = false;
    } catch (e) { toast(e.message, 6000); }
    ui.busy = false; if (view === 'lektionen') render();
  },
  readAll: async () => { const ss = ui.reading?.sentences || []; for (const s of ss) { if (view !== 'lektionen' || ui.lsub !== 'lesen') break; await new Promise(r => { const u = s.t; say(u); const t0 = Date.now(); const iv = setInterval(() => { if (!speechSynthesis.speaking && Date.now() - t0 > 400) { clearInterval(iv); setTimeout(r, 350); } }, 150); }); } },
  sayIdx: el => say(ui.reading.sentences[+el.dataset.i].t),
  toggleTr: () => { ui.readTr = !ui.readTr; render(); },
  addReadWord: el => { const w = ui.reading.words[+el.dataset.i]; addCustom({ w: w.w, de: w.de }); toast('Zu deinen Karten hinzugefügt'); el.disabled = true; },
  editCard: el => cardEditor(el.dataset.id || null),
  saveCard: el => {
    const o = { w: $('#ceW').value.trim(), de: $('#ceD').value.trim(), ex: $('#ceE').value.trim(), exDe: $('#ceX').value.trim(), note: $('#ceN').value.trim() };
    if (!o.w || !o.de) return toast('Bitte Wort und deutsche Bedeutung ausfüllen.');
    const id = el.dataset.id;
    if (id) { Object.assign(L().custom[id], o); save(); } else addCustom(o);
    closeModal(); render(); toast('Gespeichert');
  },
  aiFill: async el => {
    const w = $('#ceW').value.trim(), de = $('#ceD').value.trim(); if (!w && !de) return toast('Gib zuerst ein Wort ein (' + LANGS[S.active].name + ' oder Deutsch).');
    el.disabled = true; el.textContent = 'Wird ergänzt …';
    try {
      const j = await aiJSON('You help German speakers create flashcards. Answer only with JSON.', [{ role: 'user', content: 'Create a flashcard for a learner of ' + LANGS[S.active].en + '. ' + (w ? 'Word: "' + w + '". ' : '') + (de ? 'German meaning: "' + de + '". ' : '') + 'Return JSON {"w":"word in ' + LANGS[S.active].en + ' (dictionary form; for French/Dutch nouns include the article)","de":"German meaning","ex":"short simple example sentence in ' + LANGS[S.active].en + '","exDe":"German translation","note":"very short German tip (gender, irregular forms, usage) or empty"}' }], { temp: 0.3 });
      if (j.w) $('#ceW').value = j.w; if (j.de) $('#ceD').value = j.de; $('#ceE').value = j.ex || ''; $('#ceX').value = j.exDe || ''; $('#ceN').value = j.note || '';
    } catch (e) { toast(e.message, 6000); }
    el.disabled = false; el.innerHTML = IC.spark + ' Mit KI ergänzen';
  },
  delCard: async el => {
    const id = el.dataset.id, it = item(id);
    if (!await ask('„' + it.w + '“ aus deinen Karten entfernen? Der Lernfortschritt für dieses Wort geht verloren.', 'Entfernen', true)) return;
    delete L().cards[id]; if (!it.builtin) delete L().custom[id]; save(); render();
  },
  aiPack: () => {
    if (!aiOn()) return modal('<h2>Wortpaket erstellen</h2><p class="small muted">' + esc(asst().name) + ' erstellt dir passende Wörter mit Beispielsätzen zu einem Thema deiner Wahl. Danach übernimmst du die Liste mit einem Tipp in deine Karten.</p><label class="f" for="apT">Thema</label><input id="apT" type="text" placeholder="z. B. Reisen, Arbeit im Büro, Kochen, Gefühle"><label class="f" for="apN">Anzahl</label><select id="apN"><option>10</option><option selected>15</option><option>20</option><option>30</option></select><p class="small muted" style="margin-top:12px">' + openHint() + '</p><div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn" data-act="closeModal">Abbrechen</button><button class="btn pri" data-act="aiPackExt">' + IC.spark + ' In ' + esc(asst().name) + ' erstellen</button></div>');
    modal('<h2>Wortpaket mit KI</h2><p class="small muted">Die KI erstellt passende Wörter mit Beispielsätzen zu einem Thema deiner Wahl.</p><label class="f" for="apT">Thema</label><input id="apT" type="text" placeholder="z. B. Reisen, Arbeit im Büro, Kochen, Gefühle"><label class="f" for="apN">Anzahl</label><select id="apN"><option>10</option><option selected>15</option><option>20</option></select><div id="apRes"></div><div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn" data-act="closeModal">Schließen</button><button class="btn pri" data-act="aiPackGo" id="apGo">' + IC.spark + ' Erstellen</button></div>');
  },
  aiPackGo: async el => {
    const t = $('#apT').value.trim(); if (!t) return toast('Bitte ein Thema eingeben.');
    if (el.dataset.ready) {
      const sel = $$('#apRes input:checked').map(c => ui.pack[+c.value]);
      sel.forEach(o => addCustom(o)); closeModal(); render(); return toast(sel.length + ' Wörter hinzugefügt. Sie kommen in deinen nächsten Lerneinheiten.');
    }
    el.disabled = true; el.textContent = 'Wird erstellt …';
    try {
      const have = allItems().map(i => i.w).slice(0, 200).join(', ');
      const j = await aiJSON('You create vocabulary lists for German-speaking learners. Answer only with JSON.', [{ role: 'user', content: 'Create ' + $('#apN').value + ' useful, frequent words/phrases in ' + LANGS[S.active].en + ' about the topic "' + t + '" for a learner at CEFR level ' + cefr() + '. Avoid these known words: ' + have + '. For French/Dutch nouns include the article.' + (S.active === 'ko' ? ' Use polite 해요 style in examples.' : '') + ' Return JSON {"words":[{"w":"word","de":"German meaning","ex":"short example sentence","exDe":"German translation","note":"short German tip or empty"}]}' }], { temp: 0.5 });
      ui.pack = (j.words || []).filter(x => x && x.w && x.de);
      if (!ui.pack.length) throw new Error('Keine Wörter erhalten. Bitte nochmal versuchen.');
      $('#apRes').innerHTML = '<div class="list" style="margin-top:14px;max-height:45vh;overflow:auto">' + ui.pack.map((o, i) => '<label class="li" style="cursor:pointer"><input type="checkbox" value="' + i + '" checked style="width:20px;height:20px;accent-color:var(--acc)"><div class="grow"><div class="w' + ko() + '">' + esc(o.w) + '</div><div class="small">' + esc(o.de) + '</div></div></label>').join('') + '</div>';
      el.dataset.ready = '1'; el.disabled = false; el.textContent = 'Auswahl hinzufügen';
    } catch (e) { toast(e.message, 6000); el.disabled = false; el.innerHTML = IC.spark + ' Erstellen'; }
  },
  dictDir: el => { ui.dictDir = el.dataset.d; ui.dictRes = null; render(); $('#dictQ')?.focus(); },
  dictAgain: el => { ui.dictQ = el.dataset.q; ui.dictDir = el.dataset.d; render(); dictLookup(); },
  dictAdd: el => {
    const r = ui.dictRes, t = r.translations[+el.dataset.i], de = r.dir === 'de';
    const ex = r.examples?.[0];
    addCustom({ w: de ? t.text : r.q, de: de ? r.q : t.text, ex: ex?.t || '', exDe: ex?.de || '', note: t.info || '' });
    toast('Zu deinen Karten hinzugefügt'); el.disabled = true;
  },
  learnId: el => { addCard(el.dataset.id); toast('Kommt in deine nächste Lerneinheit'); $('#dictLocal').innerHTML = dictLocal(); },
  talkTab: el => { ui.talk = el.dataset.t; render(); },
  scene: el => { L().scene = el.dataset.s; L().chat = []; save(); render(); chatSend(null); },
  chatReset: () => { L().chat = []; save(); render(); chatSend(null); },
  chatEnd: () => { L().scene = null; L().chat = []; save(); render(); },
  chatMic: async el => {
    if (recog) { recog.stop(); return; }
    el.classList.add('mic-live'); el.style.background = 'var(--acc)'; el.style.color = '#fff';
    try { const r = await listen(); if (r[0]) { $('#chatIn').value = ($('#chatIn').value + ' ' + r[0]).trim(); $('#chatIn').focus(); } }
    catch (e) { toast(e.message, 5000); }
    el.style.background = 'var(--acc-soft)'; el.style.color = 'var(--acc)';
  },
  chatHelp: async el => {
    el.disabled = true; el.textContent = '…';
    try {
      const hist = L().chat.slice(-6).map(m => (m.role === 'user' ? 'Learner: ' : 'Partner: ') + m.content).join('\n');
      const j = await aiJSON('You help German-speaking learners in conversations. Answer only with JSON.', [{ role: 'user', content: 'Conversation in ' + LANGS[S.active].en + ':\n' + hist + '\n\nSuggest 3 possible short replies for the learner (level ' + cefr() + ')' + (S.active === 'ko' ? ' in polite 해요 style' : '') + '. JSON: {"s":[{"t":"reply","de":"German translation"}]}' }], { temp: 0.7 });
      $('#sugg').innerHTML = '<div class="card soft" style="margin:10px 0"><div class="small muted" style="margin-bottom:6px">Tippe auf einen Vorschlag, um ihn zu übernehmen und anzupassen:</div>' + (j.s || []).map(x => '<button class="btn sm" style="margin:0 6px 6px 0;white-space:normal;text-align:left;height:auto" data-act="useSugg" data-t="' + esc(x.t) + '"><span class="' + ko().trim() + '">' + esc(x.t) + '</span>&nbsp;<span class="muted">(' + esc(x.de) + ')</span></button>').join('') + '</div>';
    } catch (e) { toast(e.message, 6000); }
    el.disabled = false; el.textContent = 'Hilfe';
  },
  useSugg: el => { $('#chatIn').value = el.dataset.t; $('#sugg').innerHTML = ''; $('#chatIn').focus(); say(el.dataset.t); },
  corrCard: el => { const c = L().chat[+el.dataset.i].corr[+el.dataset.k]; addCustom({ w: c.right, de: c.de || c.right, note: c.why || '' }); toast('Korrektur als Karte gespeichert'); el.disabled = true; },
  tutorQuick: el => { const q = el.dataset.q; if (q.endsWith('…')) { $('#tutorIn').value = q.slice(0, -1); $('#tutorIn').focus(); } else if (!aiOn()) openAssistant(tutorPrompt(q)); else tutorSend(q); },
  tutorReset: () => { L().tutor = []; save(); render(); },
  saySel: () => { const t = String(getSelection()).trim(); if (t) say(t); else toast('Markiere zuerst einen Text in einer Antwort.'); },
  testAI: async () => {
    const o = $('#aiTest'); o.textContent = 'Teste …'; o.style.color = '';
    try { const r = await ai('Reply with exactly one short friendly sentence.', [{ role: 'user', content: 'Say hello in ' + (S.active ? LANGS[S.active].en : 'English') + '.' }], { temp: 0.2 }); o.textContent = 'Funktioniert: ' + r.trim().slice(0, 80); o.style.color = 'var(--ok)'; }
    catch (e) { o.textContent = e.message; o.style.color = 'var(--bad)'; }
  },
  exportData, importData,
  copyExp: async () => { try { await navigator.clipboard.writeText($('#expT').value); toast('Kopiert'); } catch (e) { $('#expT').select(); toast('Bitte manuell kopieren (Text ist markiert).'); } },
  doImport: async () => {
    const j = parseJSON($('#impT').value);
    if (!j || !j.langs) return toast('Das sieht nicht nach einer Polyglott-Sicherung aus.');
    if (!await ask('Aktuellen Fortschritt durch die Sicherung ersetzen?', 'Ersetzen', true)) return;
    const keys = S.settings.ai; S = deepMerge(DEF(), j);
    for (const p of ['gemini', 'groq', 'openai']) if (!S.settings.ai[p].key) S.settings.ai[p].key = keys[p].key;
    saveNow(); applyLang(); render(); toast('Import erfolgreich');
  },
  resetLang: async () => {
    const l = S.active;
    if (!await ask('Den gesamten Lernstand für ' + LANGS[l].name + ' löschen? Das kann nicht rückgängig gemacht werden.', 'Löschen', true)) return;
    delete S.langs[l]; L(l); save(); render(); toast('Zurückgesetzt');
  },
  // Sitzung
  quitSess: async () => { if (sess && sess.i > 0 && sess.i < sess.q.length) { if (!await ask('Lerneinheit beenden? Dein Fortschritt bis hierher ist gespeichert.', 'Beenden')) return; } closeSess(); },
  closeSess,
  next: () => next(),
  mcPick: el => {
    if (sess.answered) return;
    const cur = sess.cur, ok = el.dataset.id === cur.id;
    $$('.opt').forEach(b => { if (b.dataset.id === cur.id) b.classList.add('ok'); });
    if (!ok) el.classList.add('bad');
    grade(ok ? 3 : 1, ok ? 'Richtig!' : 'Leider falsch.');
  },
  hgPick: el => {
    if (sess.answered) return;
    const cur = sess.cur, ok = el.dataset.s === cur.s;
    $$('.opt').forEach(b => { if (b.dataset.s === cur.s) b.classList.add('ok'); });
    if (!ok) el.classList.add('bad');
    say(cur.s, 'ko', 0.8);
    grade(ok ? 3 : 1, ok ? 'Richtig!' : 'Richtig wäre: ' + cur.s + ' = ' + roman(cur.s), '<div class="small">' + cur.c + ' + ' + cur.v + ' = ' + cur.s + ' [' + roman(cur.s) + ']</div>');
  },
  checkAns: () => {
    if (sess.answered) return;
    const cur = sess.cur, it = item(cur.id), v = $('#ans').value;
    const target = cur.type === 'cloze' ? cur.answer : it.w;
    const r = check(v, target);
    if (cur.hinted && r.g === 3) r.g = 2;
    grade(r.g, r.g === 1 ? (v.trim() ? 'Leider falsch.' : 'Kein Problem, so heißt es:') : r.msg, r.g === 1 && v.trim() ? '<div class="small">Deine Antwort: <s>' + esc(v) + '</s></div>' : '');
  },
  dontKnow: () => grade(1, 'So heißt es:'),
  hint: () => {
    const it = item(sess.cur.id), w = variants(it.w)[0] || '', a = $('#ans');
    const n = Math.max(1, Math.min(w.length - 1, (a.value.length || 0) + 1));
    a.value = w.slice(0, n); a.focus(); sess.cur.hinted = true;
  },
  ins: el => { const a = $('#ans'); const p = a.selectionStart ?? a.value.length; a.value = a.value.slice(0, p) + el.dataset.c + a.value.slice(a.selectionEnd ?? p); a.focus(); a.setSelectionRange(p + 1, p + 1); },
  flip: () => {
    if (sess.flipped) return; sess.flipped = true;
    const it = item(sess.cur.id), w = clean(it.w);
    $('#flash').outerHTML = '<div class="flash" id="flash"><div class="q-word' + ko() + '">' + esc(it.w) + '</div>' + (S.active === 'ko' && S.settings.romanize ? '<div class="muted">[' + esc(roman(w)) + ']</div>' : '') + '<div style="margin:6px 0 12px">' + spk(w) + '</div><p class="muted">' + esc(it.de) + '</p><p class="' + ko().trim() + '">' + esc(it.ex) + romLine(it.ex) + '</p><p class="small muted">' + esc(it.exDe) + '</p></div>';
    $('#sfoot').innerHTML = '<div class="in"><div class="rate"><button class="btn" data-act="rate" data-g="1" style="color:var(--bad)">Nochmal<small>vergessen · 1</small></button><button class="btn" data-act="rate" data-g="2">Schwer<small>mit Mühe · 2</small></button><button class="btn" data-act="rate" data-g="3" style="color:var(--ok)">Gut<small>gewusst · 3</small></button><button class="btn" data-act="rate" data-g="4">Leicht<small>sofort · 4</small></button></div></div>';
    if (S.settings.autoSpeak) say(w);
  },
  rate: el => { sess.flipped = false; grade(+el.dataset.g); },
  noSpeak: () => { sess.noSpeak = true; sess.answered = true; next(); },
  introSpeak: async el => {
    if (recog) { recog.stop(); return; }
    const it = item(sess.cur.id);
    el.classList.add('pri'); el.innerHTML = IC.mic + ' Ich höre zu …';
    try {
      const alts = await listen();
      $('#heard').innerHTML = alts.length ? pronScore(alts, it).html : '<p class="small muted" style="margin:10px 0 0">Nichts erkannt. Nochmal versuchen?</p>';
    } catch (e) { $('#heard').innerHTML = '<p class="small" style="margin:10px 0 0;color:var(--bad)">' + esc(e.message) + '</p>'; }
    if (el.isConnected) { el.classList.remove('pri'); el.innerHTML = IC.mic + ' Nochmal sprechen'; }
  },
  speakTry: async el => {
    if (sess.answered) return;
    if (recog) { recog.stop(); return; }
    const it = item(sess.cur.id), target = clean(it.w);
    el.classList.add('live'); $('#heard').textContent = 'Ich höre zu …';
    try {
      const alts = await listen();
      el.classList.remove('live');
      if (!alts.length) { $('#heard').textContent = 'Nichts erkannt. Nochmal versuchen?'; return; }
      const r = pronScore(alts, it), g = r.lvl === 'ok' ? 3 : r.lvl === 'hard' ? 2 : 1;
      grade(g, g === 3 ? 'Sehr gut ausgesprochen!' : g === 2 ? 'Fast!' : 'Das klang noch anders.', r.html);
    } catch (e) { el.classList.remove('live'); $('#heard').textContent = e.message; }
  }
};

// ===== Rendern und Navigation =====
const VIEWS = { heute: vHeute, lektionen: vLektionen, karten: vKarten, woerterbuch: vWoerterbuch, sprechen: vSprechen, einstellungen: vEinstellungen };
function render() {
  const h = location.hash.slice(1);
  view = VIEWS[h] ? h : 'heute';
  $$('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.v === view));
  applyLang();
  $('#view').innerHTML = !S.active && view !== 'einstellungen' ? welcome() : VIEWS[view]();
  if (view === 'sprechen') { const c = $('#chat'); c?.lastElementChild?.scrollIntoView({ block: 'end' }); }
}
addEventListener('hashchange', () => { render(); scrollTo(0, 0); });

document.addEventListener('click', e => {
  const nav = e.target.closest('#tabs a');
  if (nav) { ui.unit = null; ui.lsub = null; if (location.hash === nav.getAttribute('href')) { render(); scrollTo(0, 0); } return; }
  const el = e.target.closest('[data-act]'); if (!el) return;
  const f = ACT[el.dataset.act]; if (!f) return;
  if (el.tagName === 'A') e.preventDefault();
  f(el, e);
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'ksearch') { ui.ksearch = t.value; const p = t.selectionStart; $('#view').innerHTML = vKarten(); const n = $('#ksearch'); n.focus(); n.setSelectionRange(p, p); return; }
  if (t.id === 'pasteT') { resetPaste(); return; }
  if (t.id === 'dictQ') { ui.dictQ = t.value; $('#dictLocal').innerHTML = dictLocal(); return; }
  if (t.matches('textarea#chatIn,textarea#tutorIn')) { t.style.height = 'auto'; t.style.height = Math.min(140, t.scrollHeight) + 'px'; }
  if (t.dataset.set && t.type === 'range') { const v = +t.value; setPath(t.dataset.set, v); if (t.dataset.out) $('#' + t.dataset.out).textContent = v; }
});
document.addEventListener('change', e => {
  const t = e.target; if (!t.dataset.set) return;
  const v = t.type === 'checkbox' ? t.checked : t.dataset.num != null ? +t.value : t.value;
  setPath(t.dataset.set, v);
  if (t.dataset.rerender != null) render();
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  if (f.id === 'dictForm') { ui.dictQ = $('#dictQ').value; dictLookup(); }
  if (f.id === 'chatForm') { const v = $('#chatIn').value.trim(); if (v) { $('#chatIn').value = ''; chatSend(v); } }
  if (f.id === 'tutorForm') { const v = $('#tutorIn').value.trim(); if (!v) return; if (!aiOn()) { openAssistant(tutorPrompt(v)); return; } $('#tutorIn').value = ''; tutorSend(v); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#modal')) return closeModal();
  if (e.key === 'Enter' && !e.shiftKey && e.target.matches('#chatIn,#tutorIn') && aiOn()) { e.preventDefault(); e.target.form.requestSubmit(); return; }
  if (!sess || !$('#sess')) return;
  const cur = sess.cur;
  if (e.key === 'Enter') {
    e.preventDefault();
    if (sess.answered || cur?.type === 'intro') return $('#nextBtn') ? next() : (cur?.type === 'intro' ? next() : null);
    if ($('#ans')) ACT.checkAns();
    return;
  }
  if (e.target.tagName === 'INPUT') return;
  if (cur?.type === 'flip') {
    if (e.key === ' ' && !sess.flipped) { e.preventDefault(); ACT.flip(); }
    else if (sess.flipped && '1234'.includes(e.key)) { sess.flipped = false; grade(+e.key); }
    return;
  }
  if (/^[1-4]$/.test(e.key)) { const b = $$('.opt')[+e.key - 1]; if (b) b.click(); }
});

// Lernzeit messen (nur bei aktiver Nutzung)
let lastAct = Date.now();
for (const ev of ['pointerdown', 'keydown', 'scroll', 'touchstart']) addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true, capture: true });
setInterval(() => {
  if (S.active && document.visibilityState === 'visible' && Date.now() - lastAct < 90e3) { LG().sec += 10; save(); }
}, 10e3);

// Offline-Fähigkeit (nur wenn die App normal im Web läuft)
if ('serviceWorker' in navigator && location.protocol === 'https:') { try { navigator.serviceWorker.register('sw.js').catch(() => { }); } catch (e) { } }

render();
}

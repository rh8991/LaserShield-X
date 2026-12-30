/* =========================================================
   מנוע האתר – ניווט, שמירת התקדמות ואינטראקציות
   ========================================================= */
const STORE_KEY = "lasershield-x-v3";
const app = document.getElementById("app");

let state = load();
function load() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY)) || fresh(); }
  catch { return fresh(); }
}
function fresh() { return { team: "", started: false, done: {}, order: [], slide: {}, solved: {}, data: {}, lockUntil: {}, finalDone: false }; }
function save() { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const norm = s => String(s).trim().toLowerCase().replace(/["'״׳\s.\-]/g, "");

/* ---------- ניתוב ---------- */
window.addEventListener("hashchange", route);
function go(hash) { location.hash = hash; }
function route() {
  window.scrollTo(0, 0);
  const h = location.hash.replace("#", "");
  if (!state.started) return renderIntro();
  if (h.startsWith("m")) {
    const m = MISSIONS.find(x => x.id === h);
    if (m) return renderMission(m);
  }
  if (h === "final") return renderFinal();
  renderHub();
}

/* ---------- מסך פתיחה ---------- */
function renderIntro() {
  app.innerHTML = `
  <section class="intro card">
    <div class="badge">מסווג • סודי ביותר</div>
    <h1 class="glitch">${INTRO.title}</h1>
    <p class="sub">${INTRO.subtitle}</p>
    <div class="body">${INTRO.html}</div>
    <label class="field">שם הצוות
      <input id="team" maxlength="30" placeholder="הקלידו את שם הצוות" value="${esc(state.team)}">
    </label>
    <button class="btn primary big" id="start">מתחילים במשימה ⟵</button>
  </section>`;
  $("#start").onclick = () => {
    state.team = $("#team").value.trim() || "צוות ללא שם";
    state.started = true; save(); go("hub"); route();
  };
}

/* ---------- מפקדה (בחירת משימה) ---------- */
function renderHub() {
  const doneCount = MISSIONS.filter(m => state.done[m.id]).length;
  app.innerHTML = `
  <header class="hub-head">
    <div>
      <div class="badge">צוות</div>
      <h1>${esc(state.team)}</h1>
    </div>
    ${stripsButton()}
  </header>
  <p class="muted center">בחרו משימה. אפשר לבצע את המשימות בכל סדר.</p>
  <div class="grid">
    ${MISSIONS.map(m => {
      const d = state.done[m.id];
      const started = state.slide[m.id] > 0;
      return `<a class="mission ${d ? "done" : ""}" href="#${m.id}" style="--mc:${m.color}">
        <span class="m-num">${m.num}</span>
        <span class="m-name">${m.name}</span>
        ${digitsHtml(m)}
        <span class="m-status">${d ? "✔ הושלמה" : started ? "בתהליך…" : "טרם התחילה"}</span>
      </a>`;
    }).join("")}
  </div>
  ${doneCount === MISSIONS.length ? `<a class="btn primary big final-btn" href="#final">🎉 סיום – לרצועות שאספנו</a>` : ""}
  <footer class="foot"><button class="link" id="reset">איפוס (למדריך)</button></footer>`;
  $("#reset").onclick = teacherReset;
  $(".strips-btn").onclick = showStrips;
}

/* ---------- רצועות ---------- */
// לפי סדר הביצוע של הקבוצה, לא לפי מספר המשימה
function collectedStrips() { return state.order.map(id => MISSIONS.find(m => m.id === id)); }

function stripsHtml() {
  return `<div class="strips">${collectedStrips().map(m => `<div class="strip" style="--mc:${m.color}">${m.strip}</div>`).join("")}</div>`;
}

function stripsButton() {
  return `<button class="strips-btn" aria-haspopup="dialog">
    <span class="sb-icon" aria-hidden="true">📜</span>
    <span class="sb-text"><b>הרצועות שלי</b><small>${state.order.length} מתוך ${MISSIONS.length} רצועות</small></span>
    <span aria-hidden="true">▾</span>
  </button>`;
}

function showStrips() {
  const n = state.order.length, left = MISSIONS.length - n;
  const m = document.createElement("div");
  m.className = "modal-back";
  m.innerHTML = `<div class="modal strips-modal" role="dialog" aria-modal="true" aria-label="הרצועות שלי">
    <h2>📜 הרצועות שלי</h2>
    <p class="muted">${n} מתוך ${MISSIONS.length} רצועות${n > 1 ? " · לפי הסדר שבו אספתם אותן" : ""}</p>
    ${n ? stripsHtml() : `<p>עוד לא אספתם רצועות. בסוף כל משימה מחכה לכם רצועה בתוך תיבה נעולה.</p>`}
    ${n && left ? `<p class="muted strips-left">${left === 1 ? "נותרה עוד רצועה אחת" : `נותרו עוד ${left} רצועות`}</p>` : ""}
    <button class="btn primary">סגירה</button></div>`;
  document.body.appendChild(m);
  const onKey = e => { if (e.key === "Escape") close(); };
  const close = () => { m.remove(); document.removeEventListener("keydown", onKey); };
  document.addEventListener("keydown", onKey);
  m.onclick = e => { if (e.target === m) close(); };
  $(".btn", m).onclick = close;
  $(".btn", m).focus();
}

/* ---------- תיבת הקודים ---------- */
function collectedDigits(m) {
  let digits = [], unordered = false;
  screens(m).forEach((s, i) => {
    const key = `${m.id}-${i}`, ix = s.interaction;
    if (!state.solved[key]) return;
    if (ix && ix.boxCode) { digits = [...state.data[key]]; unordered = false; }
    else {
      const d = s.digits || (ix && ix.digits);
      if (d) { digits.push(...d); unordered = !!(ix && ix.unordered); }
    }
  });
  return { digits, unordered };
}

function codeLength(ix) { return ix.length || (ix.answer != null ? String(ix.answer).length : 3); }

function digitsHtml(m) {
  const { digits } = collectedDigits(m);
  const code = m.slides.map(s => s.interaction).find(ix => ix && ix.boxCode);
  const len = Math.max(digits.length, codeLength(code || {}));
  const label = digits.length ? "הספרות שנאספו: " + digits.join(", ") : "עוד לא נאספו ספרות";
  return `<span class="digits" role="img" aria-label="${esc(label)}">${Array.from({ length: len }, (_, k) =>
    `<i class="${k < digits.length ? "got" : ""}">${esc(digits[k] ?? "?")}</i>`).join("")}</span>`;
}

function drawCodeBar(m) {
  const bar = $("#codebar");
  if (!bar) return;
  const { digits, unordered } = collectedDigits(m);
  bar.innerHTML = `<span class="cb-label">🔒 תיבת הקודים${unordered ? "<small>הסדר עוד לא ידוע</small>" : ""}</span>${digitsHtml(m)}`;
  if (+bar.dataset.n < digits.length) { bar.classList.remove("pulse"); void bar.offsetWidth; bar.classList.add("pulse"); }
  bar.dataset.n = digits.length;
}

function teacherReset() {
  const pin = prompt("הזינו קוד מדריך לאיפוס הטאבלט:");
  if (pin === null) return;
  if (pin !== CONFIG.teacherPin) return alert("קוד שגוי");
  localStorage.removeItem(STORE_KEY); state = fresh(); go(""); route();
}

/* ---------- משימה ---------- */
// רצף המסכים: ציוד (לכל חלק), השקופיות של החלק, ומסך סיום
function screens(m) {
  const out = [];
  (m.parts || [{ equipment: m.equipment }]).forEach((p, pi) => {
    out.push({ kind: "equip", part: pi, title: "בדיקת ציוד", equipment: p.equipment });
    out.push(...m.slides.filter(s => (s.part || 0) === pi));
  });
  if (!out.some(s => s.kind === "finish")) out.push({ kind: "finish", part: m.parts ? m.parts.length - 1 : 0 });
  return out;
}

const FINISH_STEPS = [
  "<b>הזינו את הקוד</b> במנעול שעל התיבה.",
  "<b>קחו את הרצועה</b> שמחכה בפנים ושמרו עליה. תזדקקו לה בסוף!",
  "<b>סגרו את התיבה ונעלו אותה מחדש</b>, כדי שגם הקבוצה הבאה תצטרך לפתוח אותה בעצמה."
];

function finishHtml(m, s) {
  return `<div class="s-side"><p>אספתם את כל הספרות! זה הקוד של התיבה שלכם:</p>
      <div class="wood-box"><div class="lid"></div><div class="lock"><span class="shackle"></span>${digitsHtml(m)}</div></div></div>
    <ol class="steps s-text">${(s.steps || FINISH_STEPS).map(t => `<li><span>${t}</span></li>`).join("")}</ol>`;
}

function partHtml(m, s) {
  const pi = s.part || 0, p = m.parts && m.parts[pi], loc = (p && p.location) || m.location;
  return (p ? `<div class="part-tag">חלק ${pi + 1} מתוך ${m.parts.length} · ${p.title}</div>` : "")
    + (loc ? `<div class="location">📍 ${p ? "החלק הזה מתבצע" : "המשימה הזו מתבצעת"} <b>${loc}</b></div>` : "");
}

function renderMission(m) {
  const list = screens(m), total = list.length;
  const i = Math.min(state.slide[m.id] || 0, total - 1);
  const s = list[i], key = `${m.id}-${i}`;
  let inner, canNext = true, slideTitle = s.title;

  if (s.kind === "equip") {
    inner = `<p>${s.part ? "ודאו שבעמדה נמצא הציוד הבא:" : "לפני שמתחילים – ודאו שקיבלתם מהמדריך את הציוד הבא:"}</p>
      <ul class="equip">${s.equipment.map(e => `<li><label><input type="checkbox"> ${e}</label></li>`).join("")}</ul>`;
  } else if (s.kind === "finish") {
    slideTitle = "פותחים את התיבה!";
    inner = finishHtml(m, s);
  } else {
    inner = `<div class="s-text ${s.layout || ""}"><div class="body">${s.html}</div>
      ${s.svg ? `<div class="illus">${SVGS[s.svg]}</div>` : ""}
      ${s.html2 ? `<div class="body">${s.html2}</div>` : ""}
      ${s.image ? photo(s.image) : ""}
      ${s.images ? `<div class="photos">${s.images.map(photo).join("")}</div>` : ""}</div>
      ${s.interaction ? `<div class="interaction s-side" id="ix"></div><div id="reveal" aria-live="polite"></div>` : ""}`;
    if (s.interaction && !state.solved[key]) canNext = false;
    if (s.digits && !s.interaction && !state.solved[key]) { state.solved[key] = true; save(); }
  }

  app.innerHTML = `
  <div class="mission-view" style="--mc:${m.color}">
    <div class="topbar">
      <a href="#hub" class="btn ghost">⟶ מפקדה</a>
      <div class="m-title"><span class="m-num sm">${m.num}</span> ${m.name}</div>
      ${stripsButton()}
    </div>
    <div class="dots">${list.map((_, k) => `<span class="${k < i ? "past" : k === i ? "cur" : ""}"></span>`).join("")}</div>
    ${s.kind === "finish" ? "" : `<div class="codebar" id="codebar"></div>`}
    <section class="card slide ${s.interaction || s.kind === "finish" ? "cols" : ""}">
      <div class="s-head">${partHtml(m, s)}
        <h2>${slideTitle}</h2></div>
      ${inner}
    </section>
    <nav class="slide-nav">
      <button class="btn ghost" id="prev" ${i === 0 ? "disabled" : ""}>⟶ הקודם</button>
      <button class="btn primary" id="next" ${canNext ? "" : "disabled"}>${i === total - 1 ? "הרצועה אצלנו והתיבה נעולה ✔" : "הבא ⟵"}</button>
    </nav>
  </div>`;

  drawCodeBar(m);
  $(".strips-btn").onclick = showStrips;
  $("#prev").onclick = () => { state.slide[m.id] = i - 1; save(); renderMission(m); window.scrollTo(0, 0); };
  $("#next").onclick = () => {
    if (i === total - 1) {
      state.done[m.id] = true;
      if (!state.order.includes(m.id)) state.order.push(m.id);
      save(); go("hub"); return;
    }
    state.slide[m.id] = i + 1; save(); renderMission(m); window.scrollTo(0, 0);
  };

  if (s.interaction) {
    const r = s.interaction.reveal;
    const reveal = () => {
      if (r) $("#reveal").innerHTML = `<div class="reveal"><div class="body">${r.html}</div><div class="illus">${SVGS[r.svg]}</div></div>`;
    };
    if (state.solved[key]) reveal();
    mountInteraction(s.interaction, key, () => {
      $("#next").disabled = false;
      drawCodeBar(m);
      reveal();
      fitText();
      if (r) $("#reveal").scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }
  fitText();
}

/* הכתב הגדול ביותר שנכנס במסך בלי גלילה */
function fitText() {
  const slide = $(".mission-view .slide");
  if (!slide) return;
  slide.style.fontSize = "";
  const base = parseFloat(getComputedStyle(slide).fontSize);
  if (window.innerWidth < 700) return;                       // בטלפון גוללים
  for (let px = 29; px >= base - 3; px--) {
    slide.style.fontSize = px + "px";
    if (document.documentElement.scrollHeight <= window.innerHeight) return;
  }
  slide.style.fontSize = "";
}
let fitWidth = window.innerWidth;
window.addEventListener("resize", () => {                    // סיבוב המסך; פתיחת מקלדת לא משנה את הרוחב
  if (window.innerWidth !== fitWidth) { fitWidth = window.innerWidth; fitText(); }
});
if (document.fonts) document.fonts.ready.then(fitText);

function photo(img) {
  return `<figure class="photo">
    <img src="${img.src}" alt="${img.caption}" onload="fitText()" onerror="this.parentNode.classList.add('missing');this.remove()">
    <div class="ph">📷 ${img.caption}<br><small>(יש להוסיף קובץ ${img.src})</small></div>
  </figure>`;
}

/* ---------- אינטראקציות ---------- */
function mountInteraction(ix, key, onSolved) {
  const box = $("#ix");
  const solved = !!state.solved[key];
  const win = (html) => {
    state.solved[key] = true; save();
    onSolved();
    if (html) showModal(html, true);
    const fb = $(".feedback", box); if (fb) { fb.className = "feedback ok"; fb.innerHTML = "✔ נכון!"; }
  };
  const fail = (msg = "לא נכון, נסו שוב") => {
    const fb = $(".feedback", box);
    fb.className = "feedback bad"; fb.textContent = msg;
    box.classList.remove("shake"); void box.offsetWidth; box.classList.add("shake");
  };

  switch (ix.type) {
    case "code": {
      const len = codeLength(ix);
      const unknown = ix.boxCode && ix.answer == null;   // הקוד עוד לא הוגדר ב-CONFIG
      const okText = unknown ? "✔ הקוד נשמר" : "✔ נכון!";
      const value = solved ? (ix.answer ?? state.data[key] ?? "") : "";
      box.innerHTML = `<label class="ix-label">${ix.label}</label>
        <div class="code-row">
          <input class="code" inputmode="numeric" maxlength="${len}" placeholder="${"•".repeat(len)}" value="${esc(value)}">
          <button class="btn primary">${key === "final" ? "פתיחה 🔓" : "בדיקה"}</button>
        </div><div class="feedback ${solved ? "ok" : ""}">${solved ? okText : ""}</div>`;
      const inp = $("input", box);
      const check = () => {
        const v = inp.value.replace(/\D/g, "");
        if (!v) return fail("הזינו קוד");
        if (unknown && v.length < len) return fail(`הקוד צריך להכיל ${len} ספרות`);
        if (ix.answer == null || v === String(ix.answer)) {
          state.data[key] = v;
          win(ix.success);
          $(".feedback", box).textContent = okText;
        } else fail(key === "final" ? "הקוד שגוי… הכספת נשארת נעולה" : "לא נכון, נסו שוב");
      };
      $("button", box).onclick = check;
      inp.onkeydown = e => { if (e.key === "Enter") check(); };
      break;
    }

    case "text": {
      box.innerHTML = `<label class="ix-label">${ix.label}</label>
        ${ix.multiline ? `<textarea rows="3"></textarea>` : `<input type="text">`}
        <button class="btn primary">בדיקה</button><div class="feedback">${solved ? "✔ נכון!" : ""}</div>`;
      const inp = $(ix.multiline ? "textarea" : "input", box);
      if (state.data[key]) inp.value = state.data[key];
      $("button", box).onclick = () => {
        const v = inp.value; state.data[key] = v; save();
        if (!v.trim()) return fail("כתבו תשובה");
        const n = norm(v);
        const ok = ix.answers ? ix.answers.some(a => n === norm(a))
                 : ix.keywords ? ix.keywords.some(k => n.includes(norm(k))) : true;
        ok ? win(ix.success) : fail(ix.keywords ? "בדקו שוב את הרמז שעל הקיר" : "לא נכון, נסו שוב");
      };
      break;
    }

    case "mc": {
      const multi = Array.isArray(ix.correct);
      const opts = ix.options.map(o => typeof o === "string" ? { label: o } : o);
      box.innerHTML = `<label class="ix-label">${ix.label}</label>
        <div class="options ${ix.compact ? "compact" : ""}">${opts.map((o, k) =>
          `<button class="opt" data-k="${k}" ${o.color ? `style="--oc:${o.color}"` : ""}>${o.color ? `<i></i>` : ""}${o.label}</button>`).join("")}</div>
        ${multi ? `<button class="btn primary check">בדיקה</button>` : ""}
        <div class="feedback">${solved ? "✔ נכון!" : ""}</div>`;
      const btns = [...box.querySelectorAll(".opt")];
      if (solved) {
        (multi ? ix.correct : [ix.correct]).forEach(k => btns[k].classList.add("right"));
        break;
      }
      btns.forEach(b => b.onclick = () => {
        const k = +b.dataset.k;
        if (multi) { b.classList.toggle("sel"); return; }
        btns.forEach(x => x.classList.remove("wrong"));
        if (k === ix.correct) { b.classList.add("right"); win(ix.success); }
        else { b.classList.add("wrong"); fail(); }
      });
      if (multi) $(".check", box).onclick = () => {
        const sel = btns.filter(b => b.classList.contains("sel")).map(b => +b.dataset.k).sort();
        const want = [...ix.correct].sort();
        if (sel.length !== want.length) return fail(`יש לבחור בדיוק ${want.length}`);
        if (sel.every((v, k) => v === want[k])) { btns.forEach(b => b.classList.contains("sel") && b.classList.add("right")); win(ix.success); }
        else fail();
      };
      break;
    }

    case "order": {
      const items = ix.items;
      let seq = solved ? items.map((_, k) => k) : [];
      const pool = shuffle(items.map((_, k) => k));
      const draw = () => {
        box.innerHTML = `<label class="ix-label">${ix.label}</label>
          <div class="slots">${items.map((_, k) => {
            const it = seq[k] != null ? items[seq[k]] : null;
            return `<button class="slot ${it ? "filled" : ""}" data-k="${k}" ${it ? `style="--oc:${it.color}"` : ""}>${it ? it.label : k + 1}</button>`;
          }).join("")}</div>
          <div class="options">${pool.filter(p => !seq.includes(p)).map(p =>
            `<button class="opt" data-p="${p}" style="--oc:${items[p].color}"><i></i>${items[p].label}</button>`).join("")}</div>
          <div class="row-btns">
            <button class="btn ghost clear">ניקוי</button>
            <button class="btn primary check" ${seq.length < items.length ? "disabled" : ""}>בדיקה</button>
          </div>
          <div class="feedback">${state.solved[key] ? "✔ נכון!" : ""}</div>`;
        if (state.solved[key]) { box.querySelectorAll("button").forEach(b => b.disabled = true); return; }
        box.querySelectorAll(".opt").forEach(b => b.onclick = () => { seq.push(+b.dataset.p); draw(); });
        box.querySelectorAll(".slot.filled").forEach(b => b.onclick = () => { seq.splice(+b.dataset.k, 1); draw(); });
        $(".clear", box).onclick = () => { seq = []; draw(); };
        $(".check", box).onclick = () => {
          const fwd = seq.every((v, k) => v === k);
          const rev = ix.allowReverse && seq.every((v, k) => v === items.length - 1 - k);
          if (fwd || rev) { win(ix.success); draw(); }
          else fail("הסדר לא נכון. הסתכלו שוב על הדיסק");
        };
      };
      draw();
      break;
    }

    case "angles": {
      const saved = state.data["m1-angles"] || ix.rows.map(() => ["", ""]);
      box.innerHTML = `<table class="angles">
          <thead><tr><th></th><th>זווית פגיעה</th><th>זווית החזרה</th></tr></thead>
          <tbody>${ix.rows.map((r, k) => `<tr style="--c:${r.color}">
            <th><i></i>${r.label}</th>
            <td><input inputmode="numeric" maxlength="3" data-r="${k}" data-c="0" value="${esc(saved[k][0])}">°</td>
            <td><input inputmode="numeric" maxlength="3" data-r="${k}" data-c="1" value="${esc(saved[k][1])}">°</td>
          </tr>`).join("")}</tbody></table>
        <button class="btn primary">שמירה</button><div class="feedback">${solved ? "✔ נשמר" : ""}</div>`;
      $("button", box).onclick = () => {
        const vals = ix.rows.map(() => ["", ""]);
        box.querySelectorAll("input").forEach(inp => vals[inp.dataset.r][inp.dataset.c] = inp.value.replace(/\D/g, ""));
        if (vals.some(r => !r[0] || !r[1])) return fail("מלאו את כל הזוויות");
        if (vals.flat().some(v => +v < 10 || +v > 89)) return fail("כל זווית צריכה להיות מספר דו־ספרתי, בין 10 ל־89");
        const uneven = vals.findIndex(r => +r[0] !== +r[1]);
        if (uneven >= 0) return fail(`${ix.rows[uneven].label}: זווית ההחזרה צריכה להיות שווה לזווית הפגיעה. מדדו שוב`);
        if (new Set(vals.map(r => +r[1])).size < vals.length) return fail("לכל צבע יש זווית אחרת. בדקו שוב את המדידות");
        if (CONFIG.redBoxCode && tensCode(vals) !== String(CONFIG.redBoxCode)) return fail("אחת המדידות לא מדויקת. ודאו שהקרן עוברת בדיוק דרך החור ומדדו שוב");
        // מדידה חדשה משנה את הקוד, ולכן פותרים אותו מחדש
        screens(MISSIONS[0]).forEach((s, k) => { if (s.interaction && s.interaction.type === "traffic" && state.data[`m1-${k}`] !== tensCode(vals)) delete state.solved[`m1-${k}`]; });
        state.data["m1-angles"] = vals;
        win(null); $(".feedback", box).innerHTML = "✔ נשמר";
      };
      break;
    }

    // הזוויות מוצגות בסדר אקראי; הרמזור והספרות משמאל לימין: אדום, צהוב, ירוק
    case "traffic": {
      const rows = MISSIONS[0].slides.find(s => s.interaction && s.interaction.type === "angles").interaction.rows;
      const vals = state.data["m1-angles"] || [];
      const answer = String(ix.answer ?? tensCode(vals));
      const mixed = rows.map((_, k) => k);
      do shuffle(mixed); while (mixed.every((v, k) => v === k));   // אף פעם לא בסדר הנכון
      const value = solved ? answer : "";
      box.innerHTML = `<label class="ix-label">זוויות ההחזרה שמדדתם:</label>
        <div class="angle-recap">${mixed.map(k => `<span style="--c:${rows[k].color}">${esc(vals[k] ? vals[k][1] : "?")}°</span>`).join("")}</div>
        <label class="ix-label">${ix.label}</label>
        <div class="traffic">${rows.map((r, k) => `<div style="--c:${r.color}"><i></i>
          <input class="code" inputmode="numeric" maxlength="1" aria-label="ספרת העשרות של ${r.label}" value="${esc(value[k] || "")}"></div>`).join("")}</div>
        <button class="btn primary">בדיקה</button><div class="feedback ${solved ? "ok" : ""}">${solved ? "✔ נכון!" : ""}</div>`;
      const inputs = [...box.querySelectorAll("input")];
      const check = () => {
        const v = inputs.map(x => x.value).join("");
        if (v.length < inputs.length) return fail("הזינו ספרה מתחת לכל אור");
        if (v !== answer) return fail("לא נכון. זכרו: רק ספרת העשרות, לפי סדר הרמזור");
        state.data[key] = v; win(null);
      };
      inputs.forEach((inp, k) => {
        inp.oninput = () => { inp.value = inp.value.replace(/\D/g, ""); if (inp.value && inputs[k + 1]) inputs[k + 1].focus(); };
        inp.onkeydown = e => { if (e.key === "Enter") check(); };
      });
      $("button", box).onclick = check;
      break;
    }

    case "pics": {
      box.innerHTML = `<div class="pics">${ix.options.map((o, k) =>
        `<button class="pic" data-k="${k}"><span class="pic-n">${"אבג"[k]}</span>${SVGS[o]}</button>`).join("")}</div>
        <div class="feedback">${solved ? "✔ נכון!" : ""}</div>`;
      const btns = [...box.querySelectorAll(".pic")];
      if (solved) { btns[ix.correct].classList.add("right"); break; }
      const lockCheck = () => {
        const left = Math.ceil(((state.lockUntil[key] || 0) - Date.now()) / 1000);
        const fb = $(".feedback", box);
        if (left > 0) {
          btns.forEach(b => b.disabled = true);
          fb.className = "feedback bad"; fb.textContent = `⏳ תשובה שגויה – המערכת נעולה עוד ${left} שניות`;
          setTimeout(() => { if (document.body.contains(box)) lockCheck(); }, 500);
        } else { btns.forEach(b => b.disabled = false); if (fb.textContent.startsWith("⏳")) fb.textContent = "נסו שוב"; }
      };
      btns.forEach(b => b.onclick = () => {
        const k = +b.dataset.k;
        if (k === ix.correct) { b.classList.add("right"); btns.forEach(x => x.classList.remove("wrong")); win(ix.success); }
        else {
          b.classList.add("wrong");
          if (ix.penalty) { state.lockUntil[key] = Date.now() + CONFIG.wrongAnswerDelay * 1000; save(); lockCheck(); }
          else fail();
        }
      });
      lockCheck();
      break;
    }
  }
}

/* ---------- כספת ראשית ---------- */
function renderFinal() {
  if (MISSIONS.some(m => !state.done[m.id])) return go("hub");
  app.innerHTML = `
  <div class="topbar"><a href="#hub" class="btn ghost">⟶ מפקדה</a></div>
  <section class="card slide final ${state.finalDone ? "open" : ""}">
    <div class="f-main"><div class="vault">🔐</div>
      <h2>${FINAL.title}</h2>
      <div class="body">${FINAL.html}</div></div>
    <div class="f-strips"><h3 class="section-title">הרצועות שאספתם</h3>
      ${stripsHtml()}</div>
    <div class="interaction" id="ix"></div>
  </section>`;
  mountInteraction({ type: "code", label: "קוד הכספת הראשית", answer: CONFIG.finalCode, length: 6, success: FINAL.success }, "final", () => {
    state.finalDone = true; save(); $(".final").classList.add("open"); $(".vault").textContent = "🔓"; confetti();
  });
  confetti();   // חוגגים גם בכניסה למסך, על איסוף כל הרצועות
}

/* ---------- עזרים ---------- */
// ספרת העשרות של כל זווית החזרה, לפי סדר השורות (אדום, צהוב, ירוק)
function tensCode(vals) { return vals.map(r => Math.floor(+r[1] / 10)).join(""); }

function showModal(html, ok) {
  const m = document.createElement("div");
  m.className = "modal-back";
  m.innerHTML = `<div class="modal ${ok ? "ok" : ""}"><div class="modal-icon">${ok ? "✨" : "!"}</div>
    <div class="body">${html}</div><button class="btn primary">המשך</button></div>`;
  document.body.appendChild(m);
  $("button", m).onclick = () => m.remove();
}

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function confetti() {
  const colors = ["#e5484d", "#f76b15", "#f5c542", "#30a46c", "#3e63dd", "#3a2a8c", "#8e4ec6"];
  for (let k = 0; k < 80; k++) {
    const c = document.createElement("i");
    c.className = "confetti";
    c.style.cssText = `left:${Math.random() * 100}vw;background:${colors[k % 7]};animation-delay:${Math.random()}s;animation-duration:${2 + Math.random() * 2}s`;
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 5000);
  }
}

route();

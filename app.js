// 🌅 رجال الفجر ونساء الفجر — صفحةٌ واحدة: التسجيل (?c=) · صفحة الطفل (?k=) · المدير (?admin)
{
const API = 'https://g0a3378e3bd0d3a-dbcpc2023.adb.me-abudhabi-1.oraclecloudapps.com/ords/cpcws/qmc/fajr/';
const DEF_CODE = 'amerat';
const $ = id => document.getElementById(id);
const app = $('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// 🔢 أرقامٌ عربية (0-9) لا هندية: صفر الهندية نقطةٌ فيُقرأ «٤٠» «٤» — كإعلانات الوقفية
const ar = n => Number(n).toLocaleString('ar-u-nu-latn');
// 🏛 شعار الوقفية الراعية بجانب اسمها أينما ورد (رقعةٌ بيضاء: الشعار داكنٌ شفّاف). شعار التطبيق لا يتغيّر.
const SPONSOR_LOGO = 'waqf.png?v=1';
const orgLogo = () => `<span class="spl"><img src="${SPONSOR_LOGO}" alt="شعار المدرسة القرآنية الوقفية"></span>`;
const qs = new URLSearchParams(location.search);
const CODE = (qs.get('c') || DEF_CODE).toLowerCase().replace(/[^a-z0-9_-]/g, '');
const BASE = location.origin + location.pathname;

// 🎬 نسخة الشرح (?demo=1) لتسجيل فيديو تعليم الأولياء: كأنّ المبادرة في يومها الثالث،
//    ولا يصل الخادمَ شيءٌ إلا قراءة الحملة والمساجد؛ وتخزينها منفصلٌ عن الحقيقيّ
const DEMO = qs.get('demo') === '1';
const DEMO_DAY = 3;
const store = {
  get(k, d) { try { const v = localStorage.getItem((DEMO ? 'demo:' : '') + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem((DEMO ? 'demo:' : '') + k, JSON.stringify(v)); } catch {} }
};
let demoCamp = null;
async function demoApi(path, body) {
  if (!demoCamp) { const j = await realApi('c/' + CODE); demoCamp = j; demoCamp.campaign.today = DEMO_DAY; demoCamp.campaign.reg_open = 'Y'; }
  const c = demoCamp.campaign, kid = store.get('fajr_demo_kid', null);
  const kidReply = () => ({ status: 'success', http: 200, campaign: c,
    kid: { name: kid.name, gender: kid.g, age: kid.age, city: kid.city, place: kid.place, place_pending: 'N' }, days: kid.days });
  if (/^c\/[^/]+$/.test(path)) return demoCamp;
  if (/\/register$/.test(path)) {
    const place = body.place_id ? (demoCamp.places.find(p => String(p.id) === body.place_id) || {}).name : body.place_name || null;
    store.set('fajr_demo_kid', { name: body.name.trim().replace(/\s+/g, ' '), g: body.gender, age: body.age, city: body.city, place, days: [{ d: 1, s: 'P', n: null }] });
    return { status: 'success', http: 200, message: 'de30de30de30de30de30de30' };
  }
  if (!kid) { const e = new Error('ابدأ الشرح من صفحة التسجيل'); e.http = 400; throw e; }
  if (/\/mark$/.test(path) && body.state === 'N') { kid.name = body.name; store.set('fajr_demo_kid', kid); return kidReply(); }
  if (/\/mark$/.test(path)) {
    kid.days = kid.days.filter(x => x.d !== body.day);
    if (body.state !== 'C') kid.days.push({ d: body.day, s: body.state, n: body.note || null });
    store.set('fajr_demo_kid', kid);
  }
  return kidReply();
}
if (DEMO) {
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a');
    if (a && a.href.startsWith(BASE) && !a.href.includes('demo=1')) { e.preventDefault(); location.href = a.href + (a.href.includes('?') ? '&' : '?') + 'demo=1'; }
  });
  const bar = document.createElement('div'); bar.className = 'demobar';
  bar.innerHTML = 'نسخة الشرح — لا يُحفظ شيء ولا يصل إلى المشرف · <a href="' + BASE + '?demo=1&new=1">من البداية</a>';
  document.body.prepend(bar);
}

async function api(path, body) { return DEMO ? demoApi(path, body) : realApi(path, body); }
async function realApi(path, body) {
  let r;
  try {
    r = await fetch(API + path, body
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
      : { cache: 'no-store' });
  } catch { throw new Error('تعذّر الاتصال بالخادم — تأكّد من الإنترنت ثم أعد المحاولة'); }
  let j;
  try { j = await r.json(); } catch { throw new Error('ردٌّ غير متوقّع من الخادم (' + r.status + ')'); }
  if (j.status !== 'success') { const e = new Error(j.message || 'حدث خطأ'); e.http = j.http || r.status; throw e; }
  return j;
}

// التواريخ: يوم الحملة رقم i من تاريخ البداية، بلا انزياح المنطقة الزمنية
function dayDate(start, i) {
  const [y, m, d] = start.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + i - 1, 12));
}
const fmtG = new Intl.DateTimeFormat('ar-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
let fmtH;
try { fmtH = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); } catch { fmtH = null; }
const hijri = dt => { try { return fmtH ? fmtH.format(dt) : ''; } catch { return ''; } };

function shortName(full) {
  const w = String(full || '').trim().split(/\s+/);
  return ['عبد', 'أبو', 'ابو', 'أم', 'ام'].includes(w[0]) && w[1] ? w[0] + ' ' + w[1] : w[0];
}

/* ───────────────────────── صفحة الطفل ───────────────────────── */
const PRAISE = [
  [['أحسنت يا بطل!', 'أحسنتِ يا بطلة!'], ['خانةٌ ذهبيةٌ جديدة في دائرتك', 'خانةٌ ذهبيةٌ جديدة في دائرتكِ']],
  [['ما شاء الله عليك!', 'ما شاء الله عليكِ!'], ['بارك الله فيك وفي والديك', 'بارك الله فيكِ وفي والديكِ']],
  [['الله يحفظك', 'الله يحفظكِ'], ['«من صلّى الصبح فهو في ذمّة الله» رواه مسلم', '«من صلّى الصبح فهو في ذمّة الله» رواه مسلم']],
  [['أنت من رجال الفجر حقًّا', 'أنتِ من نساء الفجر حقًّا'], ['استمرّ، والدائرة تكتمل بك', 'استمرّي، والدائرة تكتمل بكِ']],
  [['نورٌ على نور', 'نورٌ على نور'], ['«بشّر المشّائين في الظُّلَم إلى المساجد بالنور التامّ يوم القيامة»', '«ركعتا الفجر خيرٌ من الدنيا وما فيها» رواه مسلم']],
  [['فرحنا بك اليوم', 'فرحنا بكِ اليوم'], ['قمتَ والناس نيام، ما أجملك!', 'قمتِ والناس نيام، ما أجملكِ!']]
];
const COMFORT = [
  [['لا بأس عليك', 'لا بأس عليكِ'], ['أكمل، وغدًا فجرٌ جديد بإذن الله', 'أكملي، وغدًا فجرٌ جديد بإذن الله']],
  [['لا تحزن', 'لا تحزني'], ['العدّ مستمرّ، والمهمّ أن تكمل الطريق', 'العدّ مستمرّ، والمهمّ أن تكملي الطريق']],
  [['لا بأس، كلّنا نتعب أحيانًا', 'لا بأس، كلّنا نتعب أحيانًا'], ['اضبط منبّهك الليلة ونَم مبكّرًا', 'اضبطي منبّهكِ الليلة ونامي مبكّرًا']],
  [['ما زال الطريق أمامك', 'ما زال الطريق أمامكِ'], ['غدًا تضيء خانتك الذهبية إن شاء الله', 'غدًا تضيء خانتكِ الذهبية إن شاء الله']]
];
const EXCUSE = [['عذرك مقبول بإذن الله', 'عذركِ مقبول بإذن الله'], ['حفظك الله، وغدًا نلتقي مع الفجر', 'حفظكِ الله، وغدًا نلتقي مع الفجر']];

let K = null, kBusy = false, kExcuse = null, kErr = '';

async function kidPage(token) {
  try { K = await api('k/' + encodeURIComponent(token)); kErr = ''; }
  catch (e) {
    // 🧹 رابطٌ أُغلق (أخفاه المشرف أو خاطئ) ⇒ يُزال من «أبناؤنا» على هذا الجهاز فلا يبقى عالقًا
    if (e.http === 404) {
      const mine = store.get('fajr_kids', []), gone = mine.find(x => x.t === token);
      store.set('fajr_kids', mine.filter(x => x.t !== token));
      app.innerHTML = `<div class="card"><h2>${gone ? 'هذا التسجيل لم يعد فعّالًا' : 'الرابط غير صحيح'}</h2>
        <p>${gone ? `أُزيل «${esc(gone.n)}» من قائمة أبنائك على هذا الجوال. إن كان ذلك خطأً فراجع إدارة المبادرة لتعيده.` : 'تأكّد من الرابط كاملًا، أو اطلبه من إدارة المبادرة.'}</p>
        <a class="btn dark" href="${esc(BASE)}">${store.get('fajr_kids', []).length ? 'أبناؤنا' : 'صفحة التسجيل'}</a></div>`;
      return;
    }
    app.innerHTML = `<div class="card"><h2>تعذّر فتح الصفحة</h2><p>${esc(e.message)}</p><button class="btn dark" id="k-retry">إعادة المحاولة</button></div>`;
    $('k-retry').onclick = () => kidPage(token);
    return;
  }
  // يُحفظ في «أطفالي» على هذا الجهاز
  saveMine(token);
  renderKid(token);
}
// «أبناؤنا» على هذا الجهاز: يُضاف الابن، ويُحدَّث اسمه إن صُحّح (من الوليّ أو المشرف)
function saveMine(token) {
  const mine = store.get('fajr_kids', []), x = mine.find(m => m.t === token);
  if (!x) mine.push({ t: token, n: K.kid.name, g: K.kid.gender });
  else if (x.n === K.kid.name) return;
  else x.n = K.kid.name;
  store.set('fajr_kids', mine);
}
// شرط الاسم كاملًا — كشرط الخادم (name_bad): ثلاثة أجزاءٍ فأكثر، كلٌّ حرفان فأكثر، بلا أرقامٍ ولا رموز
function nameErr(n) {
  const parts = n.split(' ');
  if (!n || parts.length < 3 || parts.some(w => w.length < 2) || n.length > 120 || /[0-9٠-٩۰-۹@#$%^&*()_+=<>?/|{}~":;!]/.test(n)) return 'اكتب الاسم كاملًا، بالحروف وحدها';
  return '';
}
let kRename = false, kRenameErr = '', kInfo = '';
async function renameKid(token) {
  const n = $('rn').value.trim().replace(/\s+/g, ' ');
  if (n === K.kid.name) { kRename = false; kRenameErr = ''; return renderKid(token); }
  const bad = nameErr(n);
  if (bad) { kRenameErr = bad; renderKid(token); $('rn').value = n; $('rn').focus(); return; }
  if (kBusy) return;
  kBusy = true; $('rn-save').disabled = true; $('rn-save').textContent = 'جارٍ الحفظ…';
  try {
    K = await api('k/' + encodeURIComponent(token) + '/mark', { state: 'N', name: n });
    kRename = false; kRenameErr = ''; kInfo = 'حُفظ الاسم ✓';
    saveMine(token);
  } catch (e) { kRenameErr = e.message; }
  kBusy = false;
  renderKid(token);
  if (kRename && $('rn')) { $('rn').value = n; $('rn').focus(); }
  kInfo = '';
}

function kidModel() {
  const c = K.campaign, N = c.days, T = c.today, G = c.grace;
  const m = {}; (K.days || []).forEach(d => m[d.d] = d);
  const st = i => m[i] ? m[i].s : (i < T - G ? 'L' : (i < T ? 'O' : (i === T ? 'T' : '')));
  let p = 0, miss = 0, e = 0;
  for (let i = 1; i <= Math.min(T, N); i++) { const s = st(i); if (s === 'P') p++; else if (s === 'M' || s === 'L') miss++; else if (s === 'E') e++; }
  return { c, N, T, G, m, st, p, miss, e };
}

function ringSvg(M) {
  const seg = 360 / M.N, gap = Math.min(1.6, seg * .2);
  const pt = (r, a) => [150 + r * Math.sin(a * Math.PI / 180), 150 - r * Math.cos(a * Math.PI / 180)];
  const arc = (r, a0, a1) => { const [x0, y0] = pt(r, a0), [x1, y1] = pt(r, a1); return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 0 0 ${x1.toFixed(2)} ${y1.toFixed(2)}`; };
  let s = '<svg viewBox="0 0 300 300" aria-hidden="true">';
  for (let i = 1; i <= M.N; i++) {
    const a0 = -((i - 1) * seg + gap / 2), a1 = -(i * seg - gap / 2);
    const v = M.st(i);
    let col = 'rgba(255,255,255,.16)', w = 16, cls = '';
    if (v === 'P') { col = '#f5c04a'; w = 20; }
    else if (v === 'M' || v === 'L') { col = 'rgba(226,122,98,.75)'; w = 10; }
    else if (v === 'E') { col = 'rgba(185,165,240,.85)'; w = 12; }
    else if (v === 'O') { col = 'rgba(245,192,74,.45)'; cls = ' class="pulse"'; }
    else if (v === 'T') { cls = ' class="pulse"'; col = 'rgba(255,255,255,.35)'; }
    s += `<path d="${arc(128, a0, a1)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"${cls}/>`;
    if (v === 'T' || (i === M.T && v)) s += `<path d="${arc(128, a0, a1)}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".9"/>`;
  }
  for (let k = 0; k < 4; k++) {
    const i = Math.round(k * M.N / 4) + 1, a = -((i - 1) * seg + seg / 2), [x, y] = pt(104, a);
    s += `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle" font-size="11" fill="rgba(255,255,255,.55)">${ar(i)}</text>`;
  }
  return s + '</svg>';
}

function renderKid(token) {
  const M = kidModel(), F = K.kid.gender === 'F', w = (a, b) => F ? b : a;
  const nm = shortName(K.kid.name);
  $('dawn').style.opacity = (M.p / M.N).toFixed(2);
  const started = M.T >= 1, done = M.T > M.N;
  const todayDt = dayDate(M.c.start, Math.max(1, Math.min(M.T, M.N)));
  let dayTxt = done ? 'اكتملت الأيام' : started ? `اليوم ${ar(M.T)} من ${ar(M.N)}` : 'لم تبدأ بعد';
  let h = `<div class="top"><span>${esc(M.c.title)}</span><span>${started && !done ? esc(hijri(todayDt)) : ''}</span></div>
  <div class="who">${esc(K.kid.name)}</div>
  ${kRename ? `<div class="rename"><label for="rn">الاسم كاملًا كما يُكتب في الشهادة</label>
    <input id="rn" value="${esc(K.kid.name)}" maxlength="120" autocomplete="off">
    ${kRenameErr ? `<p class="err">${esc(kRenameErr)}</p>` : ''}
    <div class="rn-acts"><button class="btn go" id="rn-save">حفظ الاسم</button><button class="btn ghost" id="rn-x">إلغاء</button></div>
    <p class="note">يبقى الرابط كما هو، ولا يتغيّر شيءٌ من الأيام المعلَّمة</p></div>`
  : ''}
  <div class="meta">${esc(K.kid.place || (F ? 'تصلّي في بيتها' : ''))}${K.kid.place_pending === 'Y' ? ' · ينتظر اعتماد المسجد' : ''}${K.kid.city ? ' · ' + esc(K.kid.city) : ''}${kRename ? '' : ` · <button type="button" class="linkbtn" id="rn-open">${kInfo ? esc(kInfo) : 'تصحيح الاسم'}</button>`}</div>
  <div class="ring${M.T >= 2 && M.T <= M.N && Array.from({ length: M.G }, (_, j) => M.T - 1 - j).some(i => i >= 1 && M.st(i) === 'O') ? ' sm' : ''}">${ringSvg(M)}<div class="mid"><div class="big">${ar(M.p)}</div><div class="of">صلاةَ فجرٍ من ${ar(M.N)}</div><div class="day">${dayTxt}</div></div></div>
  <div class="row3"><div><b>${ar(M.p)}</b><span>${w('صلّاها', 'صلّتها')}</span></div><div><b>${ar(M.miss)}</b><span>${w('فاتته', 'فاتتها')}</span></div><div><b>${ar(done ? 0 : Math.max(0, M.N - Math.max(M.T, 0)))}</b><span>يومًا بقيت</span></div></div>`;

  if (!started) {
    const s = dayDate(M.c.start, 1), left = 1 - M.T;
    h += `<div class="cheer soft"><b>تبدأ المبادرة فجر ${esc(fmtG.format(s))}</b><span>${esc(hijri(s))}${left > 0 ? ' · بعد ' + (left === 1 ? 'يومٍ واحد' : left === 2 ? 'يومين' : ar(left) + ' أيام') : ''}</span></div>
    <p class="note">${w('نَم مبكّرًا، واضبط منبّهك', 'نامي مبكّرًا، واضبطي منبّهكِ')} — وفي صباح كل يومٍ ${w('علِّم', 'علِّمي')} صلاتك هنا</p>`;
  } else if (done) {
    const full = M.p === M.N;
    h += `<div class="cheer ${full ? 'yes' : 'soft'}"><b>${full ? w('أتممتَ الأربعين كاملة!', 'أتممتِ الأربعين كاملة!') : w('أتممتَ رحلة الأربعين', 'أتممتِ رحلة الأربعين')}</b><span>${w('صلّيتَ', 'صلّيتِ')} ${ar(M.p)} فجرًا من ${ar(M.N)} — ما شاء الله تبارك الله</span></div>
    <p class="note">التكريم في الحفل الختاميّ الذي تعلنه إدارة المبادرة</p>`;
  } else {
    // أيّامٌ سابقة ما زالت في المهلة
    for (let i = Math.max(1, M.T - M.G); i < M.T; i++) {
      if (M.st(i) !== 'O') continue;
      const lbl = i === M.T - 1 ? 'أمس' : fmtG.format(dayDate(M.c.start, i));
      h += `<div class="late">فجر ${esc(lbl)} لم يُعلَّم بعد
        <div class="acts"><button class="y" data-mk="${i}:P">${w('صلّيتُه', 'صلّيتُه')}</button><button class="n" data-mk="${i}:M">فاتني</button><button class="n" data-ex="${i}">لي عذر</button></div></div>`;
    }
    const tv = M.st(M.T);
    if (kExcuse) {
      h += `<div class="excuse"><b>العذر لفجر ${kExcuse === M.T ? 'اليوم' : esc(fmtG.format(dayDate(M.c.start, kExcuse)))}</b>
        <textarea id="exnote" maxlength="300" placeholder="مثل: مرض، سفر…"></textarea>
        <button class="btn go" id="exsave" style="margin-top:8px">حفظ العذر</button><button class="btn ghost" id="excancel">إلغاء</button></div>`;
    } else if (tv === 'T') {
      h += `<button class="btn go" data-mk="${M.T}:P">${w('صلّيتُ الفجر في المسجد', 'صلّيتُ الفجر في وقتها')}</button>
        <button class="btn ghost" data-mk="${M.T}:M">فاتتني اليوم</button>
        <button class="btn ghost" data-ex="${M.T}">لي عذر</button>
        <div class="note">${M.G > 0 ? 'إن نسيتَ التعليم اليوم فلك أن تعلّمه غدًا' : 'علِّم صلاتك اليوم قبل منتصف الليل'}</div>`;
    } else {
      let t1, t2;
      const mile = { 10: ['عشر صلوات! ما شاء الله', w('قطعتَ ربع الطريق، أحسنت', 'قطعتِ ربع الطريق، أحسنتِ')], 20: ['نصف الأربعين!', w('ما شاء الله عليك، أنت قدوةٌ لأصحابك', 'ما شاء الله عليكِ، أنتِ قدوةٌ لصاحباتكِ')], 30: ['ثلاثون فجرًا!', w('بقي القليل يا بطل، لا تتوقّف', 'بقي القليل يا بطلة، لا تتوقّفي')] }[M.p];
      if (tv === 'P' && mile) [t1, t2] = mile;
      else if (tv === 'P') { const x = PRAISE[M.T % PRAISE.length]; t1 = w(...x[0]); t2 = w(...x[1]); }
      else if (tv === 'E') { t1 = w(...EXCUSE[0]); t2 = w(...EXCUSE[1]); }
      else { const x = COMFORT[M.T % COMFORT.length]; t1 = w(...x[0]); t2 = w(...x[1]); }
      if (tv === 'P' && !mile && M.T % 3 === 0) t1 = t1.replace(/!$/, '') + ' يا ' + nm + '!';
      h += `<div class="cheer ${tv === 'P' ? 'yes' : tv === 'E' ? 'exc' : 'soft'}"><b>${esc(t1)}</b><span>${esc(t2)}</span></div>
        <button class="btn ghost" data-mk="${M.T}:C">تصحيح تعليم اليوم</button>`;
    }
  }
  if (kErr) h += `<p class="err" style="color:#ffd2c6;text-align:center">${esc(kErr)}</p>`;
  h += `<div class="legend"><span><i style="background:#f5c04a"></i>صلّى</span><span><i style="background:#e27a62"></i>فاتته</span><span><i style="background:#b9a5f0"></i>عذر</span></div>
    <div class="foot"><span class="orgl">${orgLogo()}<span>${esc(M.c.org || '')}</span></span><br><a href="${esc(BASE)}?c=${esc(M.c.code)}">أبناؤنا · تسجيل آخر</a></div>`;
  app.innerHTML = h;

  app.querySelectorAll('[data-mk]').forEach(b => b.onclick = () => { const [d, s] = b.dataset.mk.split(':'); mark(token, +d, s, null); });
  app.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => { kExcuse = +b.dataset.ex; renderKid(token); $('exnote')?.focus(); });
  if ($('excancel')) $('excancel').onclick = () => { kExcuse = null; renderKid(token); };
  if ($('exsave')) $('exsave').onclick = () => { const n = $('exnote').value.trim(); if (n.length < 2) { $('exnote').focus(); return; } mark(token, kExcuse, 'E', n); };
  if ($('rn-open')) $('rn-open').onclick = () => { kRename = true; kRenameErr = ''; renderKid(token); const i = $('rn'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); };
  if ($('rn-x')) $('rn-x').onclick = () => { kRename = false; kRenameErr = ''; renderKid(token); };
  if ($('rn-save')) $('rn-save').onclick = () => renameKid(token);
  if ($('rn')) $('rn').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); renameKid(token); } };
}

async function mark(token, day, state, note) {
  if (kBusy) return;
  kBusy = true;
  app.querySelectorAll('button').forEach(b => b.disabled = true);
  try { K = await api('k/' + encodeURIComponent(token) + '/mark', { day, state, note }); kErr = ''; kExcuse = null; }
  catch (e) { kErr = e.message; }
  kBusy = false;
  renderKid(token);
}

/* ───────────────────────── التسجيل ───────────────────────── */
let C = null;
const f = Object.assign({ name: '', g: '', age: '', city: '', place: null, q: '', dial: '', mobile: '' }, store.get('fajr_last', {}));
f.name = ''; f.age = ''; f.q = ''; f.g = '';

async function regPage() {
  try { C = await api('c/' + CODE); }
  catch (e) { app.innerHTML = `<div class="card"><h2>تعذّر فتح الصفحة</h2><p>${esc(e.message)}</p></div>`; return; }
  if (!f.dial) f.dial = (C.dials.find(d => d.iso === C.campaign.country) || {}).dial || '968';
  if (!f.city) f.city = C.campaign.city || '';
  const mine = store.get('fajr_kids', []);
  if (mine.length && !qs.has('new')) return homeList(mine);
  renderReg();
}

function head() {
  const c = C.campaign, s = dayDate(c.start, 1);
  const when = c.today < 1 ? `يبدأ فجر ${fmtG.format(s)}` : c.today > c.days ? 'انتهت المبادرة' : `اليوم ${ar(c.today)} من ${ar(c.days)}`;
  return `<header class="hero"><div class="org orgl">${orgLogo()}<span>${esc(c.org || '')}</span></div><h1>${esc(c.title)}</h1>
  <div class="chips"><span>${esc(when)}</span><span>${ar(c.days)} فجرًا متتالية</span>${c.today < 1 ? `<span>${esc(hijri(s))}</span>` : ''}</div></header>`;
}
const ICON = {
  M: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 6c-1 3-4 4-4 7a4 4 0 0 0 8 0c0-3-3-4-4-7z" fill="currentColor"/><path d="M10 40V26a14 12 0 0 1 28 0v14z" fill="currentColor" opacity=".85"/><rect x="20" y="31" width="8" height="9" rx="4" fill="#fff" opacity=".9"/><rect x="4" y="18" width="3" height="22" fill="currentColor"/><rect x="41" y="18" width="3" height="22" fill="currentColor"/><rect x="2" y="40" width="44" height="3" rx="1" fill="currentColor"/></svg>',
  F: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 22 24 9l16 13v19H8z" fill="currentColor" opacity=".85"/><path d="M27 15a7 7 0 1 0 6 9 5.5 5.5 0 1 1-6-9z" fill="#fff" opacity=".9"/><rect x="19" y="30" width="10" height="11" rx="2" fill="#fff" opacity=".9"/><rect x="4" y="40" width="40" height="3" rx="1" fill="currentColor"/></svg>'
};

// 📜 إعلان المبادرة وتعليماتها (من الوقفية): ظاهرٌ قبل التسجيل، ومطويٌّ لمن سجّل
//    لكل مبادرةٍ إعلانها: رجال الفجر (المسجد) · نساء الفجر (البيت في وقتها)
const POSTER = {
  M: { src: 'poster.jpg', t: 'تعليمات رجال الفجر',
       alt: 'تعليمات المشاركين في مبادرة رجال الفجر: المحافظة على صلاة الفجر جماعةً في المسجد أربعين يومًا تبدأ فجر الثلاثاء 21 جمادى الآخرة 1448هـ الموافق 1 ديسمبر 2026م، ووليّ الأمر يرافق الطالب ويعبّئ استمارة المتابعة يوميًّا بصدق، ومن تعذّر حضوره لعذرٍ يوضّحه في الاستمارة، وفي الختام حفلٌ لتكريم من أتمّ المبادرة' },
  // البطاقة تعرض إعلان «40 صلاة فجر»، والنافذة تفتح لوحة التعليمات الستّ عشرة (full)
  F: { src: 'poster_f.jpg', full: 'poster_f_info.jpg', t: 'تعليمات نساء الفجر',
       alt: 'تعليمات المشاركات في مبادرة نساء الفجر: المحافظة على صلاة الفجر يوميًّا في وقتها في المنزل أربعين يومًا تبدأ فجر الثلاثاء 21 جمادى الآخرة 1448هـ الموافق 1 ديسمبر 2026م، ووليّ الأمر يتابع الطالبة ويعبّئ استمارة المتابعة اليومية بدقّةٍ وصدق، ومن تعذّر أداؤها للصلاة في وقتها يوضّح ذلك في الاستمارة دون تسجيل التزام، وفي الختام فعاليةٌ لتكريم من أتممن المبادرة' }
};
// بطاقةٌ مضغوطة: رأس الإعلان + «اقرأ التعليمات كاملة» ⇒ نافذةٌ فوق الصفحة (لا صفحةٌ جديدة)
function posterHtml(open, g) {
  const p = POSTER[g] || POSTER.M;
  return `<button type="button" class="pcard${open ? '' : ' small'}" data-poster="${g === 'F' ? 'F' : 'M'}" aria-label="${esc(p.t)}">
    <img src="${p.src}?v=1" alt="" loading="lazy"><span class="pbar"><b>${p.t}</b><span>اقرأ التعليمات كاملة ‹</span></span></button>`;
}
function bindPosters() {
  app.querySelectorAll('[data-poster]').forEach(b => b.onclick = () => { const p = POSTER[b.dataset.poster]; openLightbox((p.full || p.src) + '?v=1', p.alt); });
}

/* نافذة الصورة: تكبيرٌ بإصبعين أو بلمستين أو بالزرّ، و«رجوع» الجوال يغلقها */
let lb = null;
function openLightbox(src, alt) {
  if (!lb) {
    lb = document.createElement('div');
    lb.className = 'lb'; lb.hidden = true;
    lb.innerHTML = `<div class="lb-top"><button type="button" id="lb-z">تكبير</button><button type="button" id="lb-x" aria-label="إغلاق">✕</button></div>
      <div class="lb-s" id="lb-s"><img id="lb-img" alt=""></div><p class="lb-hint">كبّر بإصبعين أو المس مرّتين</p>`;
    document.body.appendChild(lb);
    const s = $('lb-s'), img = $('lb-img');
    let w = 100, d0 = 0, w0 = 100;
    const setW = (v, cx, cy) => {
      const old = w; w = Math.max(100, Math.min(400, v));
      const r = s.getBoundingClientRect(), fx = (s.scrollLeft + (cx ?? r.width / 2)) / s.scrollWidth, fy = (s.scrollTop + (cy ?? r.height / 2)) / s.scrollHeight;
      img.style.width = w + '%';
      s.scrollLeft = fx * s.scrollWidth - (cx ?? r.width / 2); s.scrollTop = fy * s.scrollHeight - (cy ?? r.height / 2);
      $('lb-z').textContent = w > 100 ? 'تصغير' : 'تكبير';
      return old;
    };
    lb.reset = () => setW(100);
    $('lb-z').onclick = () => setW(w > 100 ? 100 : 220);
    img.ondblclick = e => { const r = s.getBoundingClientRect(); setW(w > 100 ? 100 : 220, e.clientX - r.left, e.clientY - r.top); };
    s.addEventListener('touchstart', e => { if (e.touches.length === 2) { d0 = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); w0 = w; } }, { passive: true });
    s.addEventListener('touchmove', e => {
      if (e.touches.length !== 2 || !d0) return;
      e.preventDefault();
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY), r = s.getBoundingClientRect();
      setW(w0 * d / d0, (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left, (e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top);
    }, { passive: false });
    s.addEventListener('touchend', () => { d0 = 0; });
    $('lb-x').onclick = () => history.state && history.state.lb ? history.back() : closeLightbox();
    lb.onclick = e => { if (e.target === lb || e.target === s) $('lb-x').click(); };
    addEventListener('keydown', e => { if (e.key === 'Escape' && !lb.hidden) $('lb-x').click(); });
    addEventListener('popstate', () => { if (!lb.hidden) closeLightbox(); });
  }
  $('lb-img').src = src; $('lb-img').alt = alt || '';
  lb.reset(); lb.hidden = false; document.body.style.overflow = 'hidden';
  try { history.pushState({ lb: 1 }, ''); } catch {}
}
function closeLightbox() { if (lb) { lb.hidden = true; document.body.style.overflow = ''; } }

// 📲 روابط «أبناؤنا» كلّها في رسالة واتساب واحدة — المحادثات تنتقل مع الجوال الجديد، والتخزين المحلّيّ لا
function waAll(mine) {
  const lines = mine.map(k => `${k.n}:\n${BASE}?k=${k.t}`).join('\n\n');
  return 'https://wa.me/?text=' + encodeURIComponent(`روابط أبنائنا في ${C.campaign.title} (يُعلَّم منها الفجر كل صباح):\n\n${lines}`);
}
function homeList(mine) {
  const gs = [...new Set(mine.map(k => k.g || 'M'))].sort().reverse();
  app.innerHTML = `${head()}${gs.map(g => posterHtml(false, g)).join('')}<div class="card"><h2>أبناؤنا</h2><p class="muted">المسجّلون من هذا الجوال — اضغط الاسم لفتح صفحته</p>
    <div class="kids">${mine.map(k => `<a href="${esc(BASE)}?k=${esc(k.t)}"><span>${esc(k.n)}</span><span>‹</span></a>`).join('')}</div>
    <a class="btn light" style="margin-top:14px" id="h-wa" href="${esc(waAll(mine))}">📲 احفظ ${mine.length > 1 ? 'روابطهم' : 'رابطه'} في واتساب</a>
    <p class="muted" style="margin:6px 2px 0">أرسلها لنفسك أو لزوجتك، فإن غيّرت جوالك فتحتَها من المحادثة وعادت صفحاتهم كما هي.</p>
    <a class="btn dark" style="margin-top:14px" href="${esc(BASE)}?c=${esc(CODE)}&new=1">سجّل ابنًا أو ابنةً أخرى</a></div>`;
  bindPosters();
}

function citiesOf() {
  const set = new Set(C.places.filter(p => p.country === C.campaign.country).map(p => p.city));
  if (C.campaign.city) set.add(C.campaign.city);
  return [...set].sort((a, b) => a.localeCompare(b, 'ar'));
}

function renderReg(msg) {
  const c = C.campaign;
  if (c.reg_open !== 'Y' || c.today > c.days) {
    app.innerHTML = `${head()}<div class="card"><h2>التسجيل مغلق</h2><p>راجع إدارة المبادرة.</p></div>`;
    return;
  }
  const late = c.today > 1 ? `<p class="muted">المبادرة بدأت؛ ما فات قبل التسجيل يُحسب من الأربعين.</p>` : '';
  const seen = store.get('fajr_kids', []).length > 0;
  // 📱 جهازٌ جديد بلا «أبناؤنا»: التسجيل بالاسم والجوال نفسيهما يعيد الرابط القديم بصلواته (again)، فلا يظنّ الوليّ أنّها ضاعت
  const back = seen ? '' : `<p class="ok" style="margin:0 0 12px">📱 <b>سجّلتَ أبناءك من قبل وغيّرتَ جهازك؟</b> سجّلهم هنا بالاسم والجوال نفسيهما، فتعود صفحاتهم وصلواتهم كما هي. وإن غيّرت رقم جوالك فاطلب روابطهم من مشرف المبادرة.</p>`;
  // ① الاختيار أوّلًا ⇒ ② إعلان المبادرة المختارة ⇒ ③ النموذج
  const choose = `<section class="card">${back}<h2>في أيّ مبادرةٍ تسجّل؟</h2>
    <div class="pick">
      <button type="button" id="g-M" aria-pressed="${f.g === 'M'}">${ICON.M}<b>رجال الفجر</b><small>للأبناء · الصلاة جماعةً في المسجد</small></button>
      <button type="button" id="g-F" aria-pressed="${f.g === 'F'}">${ICON.F}<b>نساء الفجر</b><small>للبنات · الصلاة في وقتها بالبيت</small></button>
    </div></section>`;
  if (!f.g) {
    const how = `<section class="card how"><h2>كيف تعمل المبادرة؟</h2><ol>
      <li><b>سجّل مرّةً واحدة</b><span>اسم المشارك وعمره وجوال وليّ الأمر، فتصلك صفحته الخاصّة.</span></li>
      <li><b>علِّم الفجر كل صباح</b><span>بلمسة: صلّى، أو فاتته، أو له عذر — وتضيء خانةٌ في دائرة الأربعين.</span></li>
      <li><b>أكمل الأربعين</b><span>والملتزمون يُكرَّمون في الحفل الختاميّ بإذن الله.</span></li></ol></section>`;
    app.innerHTML = `${head()}${choose}${how}`;
    // لا قفز بعد الاختيار: الإعلان والنموذج يظهران تحته في مكانه، والقفز كان يُخفي الاختيار والإعلان
    ['M', 'F'].forEach(g => $('g-' + g).onclick = () => { f.g = g; renderReg(); });
    return;
  }
  app.innerHTML = `${head()}${choose}${posterHtml(true, f.g)}<form class="card" id="rf" novalidate>
    <h2>تسجيل ${f.g === 'F' ? 'طالبة في نساء الفجر' : 'طالبٍ في رجال الفجر'}</h2><p class="muted" style="margin:0">يملؤه وليّ الأمر مرّةً واحدة، ثم يصله رابط الصفحة الخاصّة</p>${late}
    <label for="r-name">${f.g === 'F' ? 'اسم الطالبة كاملًا' : 'اسم الطالب كاملًا'}</label><input id="r-name" autocomplete="name" value="${esc(f.name)}" placeholder="${f.g === 'F' ? 'مثل: مريم بنت أحمد بن محمود العمانية' : 'مثل: محمد بن أحمد بن محمود العماني'}">
    <label for="r-age">العمر</label><input id="r-age" inputmode="numeric" value="${esc(f.age)}" placeholder="بالسنوات" style="max-width:140px">
    <label for="r-city">المدينة أو الولاية</label><input id="r-city" list="cities" value="${esc(f.city)}" autocomplete="off"><datalist id="cities">${citiesOf().map(x => `<option value="${esc(x)}">`).join('')}</datalist>
    ${f.g === 'M' ? '<label for="r-q">المسجد الذي يصلّي فيه الفجر</label><div id="placebox"></div>' : ''}
    <label for="r-mobile">جوال وليّ الأمر</label>
    <div class="phone"><select id="r-dial" aria-label="مفتاح الدولة">${C.dials.map(d => `<option value="${esc(d.dial)}"${d.dial === f.dial ? ' selected' : ''}>+${esc(d.dial)} ${esc(d.name)}</option>`).join('')}</select>
    <input id="r-mobile" inputmode="tel" autocomplete="tel" value="${esc(f.mobile)}" placeholder="9xxxxxxx"></div>
    <button class="btn dark" id="r-go" type="submit" style="margin-top:18px">سجّل</button>
    <p class="err" id="r-err" ${msg ? '' : 'hidden'}>${esc(msg || '')}</p></form>`;
  const keep = () => { f.name = $('r-name').value; f.age = $('r-age').value; f.city = $('r-city').value.trim(); f.dial = $('r-dial').value; f.mobile = $('r-mobile').value; };
  ['M', 'F'].forEach(g => $('g-' + g).onclick = () => { keep(); f.g = g; renderReg(); });
  $('r-city').oninput = () => { keep(); renderPlaces(); };
  $('rf').onsubmit = e => { e.preventDefault(); keep(); submitReg(); };
  bindPosters();
  renderPlaces();
}

// 🕌 المسجد لرجال الفجر وحدهم — نساء الفجر يصلّين في البيت فلا يُسألن عنه
function renderPlaces() {
  const box = $('placebox');
  if (!box) return;
  if (f.place) {
    box.innerHTML = `<span class="chip">${esc(f.place.name)}${f.place.id ? '' : ' <small>(جديد، ينتظر الاعتماد)</small>'} <button type="button" id="p-chg">تغيير</button></span>`;
    $('p-chg').onclick = () => { f.place = null; renderPlaces(); $('r-q')?.focus(); };
    return;
  }
  const city = (f.city || '').trim(), q = (f.q || '').trim();
  let pool = C.places.filter(p => p.country === C.campaign.country);
  const inCity = pool.filter(p => p.city === city);
  if (inCity.length) pool = inCity;
  const hits = pool.filter(p => !q || p.name.includes(q)).slice(0, 40);
  box.innerHTML = `<input id="r-q" autocomplete="off" value="${esc(f.q)}" placeholder="ابحث باسم المسجد">
    <div class="list">${hits.map(p => `<button type="button" data-p="${p.id}">${esc(p.name)}${p.city !== city ? ' <small style="color:#5f5880">· ' + esc(p.city) + '</small>' : ''}</button>`).join('') || '<div class="none">لا مساجد مسجّلة بعد في هذه المدينة</div>'}
    <button type="button" class="add" id="p-add">مسجدٌ آخر غير موجود${q ? ': «' + esc(q) + '»' : ' — اكتب اسمه في البحث ثم اضغط هنا'}</button></div>`;
  const qi = $('r-q');
  qi.oninput = () => { f.q = qi.value; renderPlaces(); const n = $('r-q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
  box.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const p = C.places.find(x => String(x.id) === b.dataset.p); f.place = { id: p.id, name: p.name }; if (!f.city) f.city = p.city; renderPlaces(); });
  $('p-add').onclick = () => { const n = (f.q || '').trim(); if (n.length < 3) { qi.focus(); return; } f.place = { id: null, name: n }; renderPlaces(); };
}

let regBusy = false;
async function submitReg() {
  if (regBusy) return;
  const err = (m, id) => {
    const e = $('r-err'); e.textContent = m; e.hidden = false;
    const fld = id && $(id);
    if (fld) { fld.scrollIntoView({ behavior: 'smooth', block: 'center' }); fld.focus({ preventScroll: true }); fld.classList.add('bad'); fld.addEventListener('input', () => fld.classList.remove('bad'), { once: true }); }
    else e.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  const parts = f.name.trim().split(/\s+/);
  if (parts.length < 3 || parts.some(w => w.length < 2)) return err(f.g === 'F' ? 'اكتب اسم الطالبة كاملًا' : 'اكتب اسم الطالب كاملًا', 'r-name');
  const age = Number(String(f.age).trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  if (!f.age || !Number.isInteger(age) || age < 3 || age > 25) return err('اكتب العمر بالسنوات', 'r-age');
  if (f.city.length < 2) return err('اكتب المدينة أو الولاية', 'r-city');
  if (!f.place && f.g === 'M') return err('اختر المسجد، أو اكتب اسمه في البحث واضغط «مسجدٌ آخر»', 'r-q');
  if (f.mobile.replace(/\D/g, '').length < 6) return err('اكتب جوال وليّ الأمر', 'r-mobile');
  regBusy = true; $('r-go').disabled = true; $('r-go').textContent = 'جارٍ التسجيل…';
  if (f.g === 'F') f.place = null;
  try {
    const j = await api('c/' + CODE + '/register', {
      name: f.name, gender: f.g, age: f.age, country: C.campaign.country, city: f.city,
      place_id: f.place && f.place.id ? String(f.place.id) : '', place_name: f.place && !f.place.id ? f.place.name : '',
      dial: f.dial, mobile: f.mobile
    });
    // again = مسجّلٌ من قبل بهذا الجوال ⇒ رابطه نفسه، بالاسم والمبادرة المحفوظين لا المكتوبين الآن
    const again = j.again === 'Y';
    const token = j.message, name = again && j.name ? j.name : f.name.trim().replace(/\s+/g, ' ');
    const g = again && (j.gender === 'M' || j.gender === 'F') ? j.gender : f.g;
    const mine = store.get('fajr_kids', []);
    if (!mine.some(x => x.t === token)) mine.push({ t: token, n: name, g });
    store.set('fajr_kids', mine);
    const last = store.get('fajr_last', {});
    store.set('fajr_last', { city: f.city, place: f.place && f.place.id ? f.place : (f.g === 'F' ? last.place || null : null), dial: f.dial, mobile: f.mobile });
    regDone(token, name, again, g);
  } catch (e) { err(e.message); }
  regBusy = false;
  if ($('r-go')) { $('r-go').disabled = false; $('r-go').textContent = 'سجّل'; }
}

function regDone(token, name, again, g) {
  const url = BASE + '?k=' + token;
  const wa = 'https://wa.me/?text=' + encodeURIComponent('صفحة ' + name + ' في ' + C.campaign.title + ':\n' + url);
  const ini = (g || f.g) === 'F' ? 'نساء الفجر' : 'رجال الفجر';
  app.innerHTML = `${head()}<div class="card"><h2>${again ? 'مسجّلٌ من قبل' : 'تمّ التسجيل'}</h2>
    <div class="ok">${again ? `<b>${esc(name)}</b> مسجّلٌ في ${ini} بهذا الجوال من قبل، فلم يُكرَّر تسجيله.` : `سُجِّل <b>${esc(name)}</b> في ${ini}.`}</div>
    <p>هذا رابط صفحته الخاصّة. احفظه، فبه يعلّم صلاته كل صباح:</p>
    <div class="link">${esc(url)}</div>
    <a class="btn go" href="${esc(url)}">افتح صفحة ${esc(shortName(name))}</a>
    <button class="btn light" id="d-copy">نسخ الرابط</button>
    <a class="btn light" href="${esc(wa)}">أرسله لنفسي على واتساب</a>
    <a class="btn dark" href="${esc(BASE)}?c=${esc(CODE)}&new=1">سجّل ابنًا أو ابنةً أخرى</a>
    <p class="muted" style="margin-top:12px">في الصفحة الخاصّة: من قائمة المتصفّح اختر «إضافة إلى الشاشة الرئيسية» فتصير كالتطبيق.</p></div>`;
  $('d-copy').onclick = async e => { try { await navigator.clipboard.writeText(url); e.target.textContent = 'نُسخ ✓'; } catch { e.target.textContent = 'انسخه من الإطار أعلاه'; } };
}

/* ───────────────────────── المدير ───────────────────────── */
let A = null, aKey = store.get('fajr_admin_' + CODE, ''), aQ = '', aG = '', aPlace = '', aSort = 'p', aThr = null, aMsg = '', aHidden = false, aDup = false;
// قائمة المسجّلين صفحاتٌ: 40 ثم «اعرض آخرين» — وكل تغييرٍ في البحث أو التصفية يعيدها إلى 40
const PAGE = 40;
let aLim = PAGE, aAt = null, aTab = store.get('fajr_admin_tab', 'kids') === 'places' ? 'places' : 'kids';
// ⏳ مهلة تعليم الأيام السابقة: القيمة المختارة تنتظر التأكيد (null = لا تغيير معلَّق)
let aGrace = null;
const graceTxt = n => n === 1 ? 'يومٌ واحد (الأمس)' : n === 2 ? 'يومان' : ar(n) + ' أيام';
const graceGen = n => n === 1 ? 'يومٍ واحد' : n === 2 ? 'يومين' : ar(n) + ' أيام';
const graceRule = n => n === 1 ? 'اليوم أو الأمس فقط' : 'اليوم أو ' + (n === 2 ? 'اليومين السابقين' : 'الأيام ' + ar(n) + ' السابقة');
// أيام from..to (داخل المبادرة) بأسمائها: «فجر الثلاثاء 1 ديسمبر (اليوم 1)»
function dayList(c, from, to) {
  const out = [];
  for (let i = Math.max(1, from); i <= Math.min(to, c.days); i++) out.push(`فجر ${fmtG.format(dayDate(c.start, i))} (اليوم ${ar(i)})`);
  return out;
}
// التنبيه قبل تغيير المهلة: ماذا يُفتح أو يُغلق الآن بالأيام نفسها
function graceWarn(c, g, nKids) {
  const T = c.today, old = c.grace, up = g > old;
  const days = T < 1 ? [] : up ? dayList(c, T - g, T - old - 1) : dayList(c, T - old, T - g - 1);
  let h = `<div class="gwarn${up ? '' : ' down'}" role="alert"><b>⚠️ تنبيه: تغيير المهلة من ${esc(graceGen(old))} إلى ${esc(graceGen(g))}</b>
    <p>يسري فورًا على كل المسجّلين (${ar(nKids)})، فيستطيع الوليّ تعليم ${esc(graceRule(g))}. ومن كانت صفحة ابنه مفتوحة يراه بعد تحديثها.</p>`;
  if (T < 1) h += '<p>لم تبدأ المبادرة بعد، فلا يتغيّر شيءٌ الآن.</p>';
  else if (!days.length) h += '<p>لا يتغيّر يومٌ الآن، ويظهر أثره في الأيام القادمة.</p>';
  else if (up) h += `<p><b>يُفتح للتعليم من جديد:</b> ${days.map(esc).join(' · ')}.</p>
    <p>من لم يُعلَّم له شيءٌ فيها يستطيع تعليمه الآن، وتبقى «بانتظار التعليم» حتى تنتهي مهلتها ثم تُحسب فائتة. وأعداد هذه الأيام في «الصلاة يومًا بيوم» قد تزيد.</p>`;
  else h += `<p><b>🔴 يُغلق فورًا:</b> ${days.map(esc).join(' · ')}.</p>
    <p>لا يستطيع أحدٌ تعليمها بعد الآن، ومن لم يعلّمها تُحسب له فائتة. وما عُلِّم فيها يبقى كما هو.</p>`;
  return h + `<div class="tools"><button type="button" class="mini ${up ? 'y' : 'r'}" id="g-ok">نعم، غيّرها إلى ${esc(graceGen(g))}</button><button type="button" class="mini" id="g-no">إلغاء</button></div></div>`;
}
// مفتاح الشخص: الاسم الأوّل واسم الأب بعد التوحيد — يطابق name_key في QMC_FAJR_PKG حرفًا بحرف
function nameNorm(s) {
  let l = String(s || '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ً-ْـ]/g, '');
  l = (' ' + l.replace(/عبد\s+/g, 'عبد').trim().replace(/\s+/g, '  ') + ' ').replace(/ (بن|بنت|ابن|ابنه) /g, ' ');
  return l.trim().replace(/\s+/g, ' ');
}
function nameKey(s) { return nameNorm(s).split(' ').slice(0, 2).join(' '); }
// المتشابهون: الجوال نفسه والأوّل واسم الأب نفسهما، أو الاسم كاملًا نفسه بجوالين ⇒ يراجعهم المشرف
function dupIds(kids) {
  const by = new Map(), add = (key, k) => { if (!by.has(key)) by.set(key, []); by.get(key).push(k.id); };
  kids.forEach(k => { add('m|' + k.g + '|' + k.mobile + '|' + nameKey(k.name), k); add('f|' + k.g + '|' + nameNorm(k.name), k); });
  const ids = new Set();
  by.forEach(v => { if (v.length > 1) v.forEach(i => ids.add(i)); });
  return ids;
}
// 📘 الدليل مفتوحٌ أوّل مرّة على هذا الجهاز، ثم مطويٌّ ويُفتح باللمس
let aGuide = !store.get('fajr_guide_seen_' + CODE, false);

function guideHtml(c) {
  const reg = BASE + (CODE === DEF_CODE ? '' : '?c=' + CODE);
  return `<details class="card guide" id="guide"${aGuide ? ' open' : ''}><summary>دليل الاستخدام</summary>
  <ol>
    <li><b>أضِف المساجد قبل نشر الرابط.</b> في «المساجد» ← «إضافة مساجد»: اكتب المدينة، ثم اسم كل مسجدٍ في سطر، واضغط «إضافة المساجد». تظهر للأولياء فورًا، والمكرّر يُتخطّى.</li>
    <li><b>انشر رابط التسجيل للأولياء</b> في مجموعات واتساب:
      <div class="link">${esc(reg)}</div><button class="mini" id="g-copy" type="button">نسخ رابط التسجيل</button> <button class="mini y" id="g-poster" type="button">📣 ملصق برمز QR</button></li>
    <li><b>الوليّ يسجّل ابنه أو ابنته مرّةً واحدة</b>، فيصله رابطٌ خاصٌّ يعلّم منه كل صباح: صلّى، أو فاتته، أو له عذر. يُعلَّم ${esc(graceRule(c.grace))} (تغيّرها من «مهلة تعليم الأيام السابقة»)، والفائتة تُحسب ولا يبدأ العدّ من جديد.</li>
    <li><b>لا حاجة لإرسال الروابط:</b> الوليّ الذي سجّل بنفسه يصله الرابط فورًا، ويُحفظون على جواله في «أبناؤنا». ترسل أنت فقط إن سجّلتَ المشارك نيابةً عن وليّه، أو ضاع الرابط: ابحث عنه في «المسجّلون» واضغط «أرسل رابطه لوليّه» فيفتح واتساب برسالةٍ جاهزة، وإن تغيّر رقم وليّه فاضغط «نسخ رابطه» وأرسله إلى رقمه الجديد. ولو أعاد الوليّ التسجيل بالاسم والجوال نفسيهما وصله الرابط نفسه.</li>
    <li><b>مساجد أضافها الأولياء:</b> تظهر في «تنتظر الاعتماد». اضغط «اعتماد» إن كان الاسم صحيحًا، أو اختر من «دمج في…» المسجدَ الصحيح إن كان مكرّرًا أو مكتوبًا بإملاءٍ آخر، فيُنقل المسجّلون عليه إليه.</li>
    <li><b>المتابعة اليومية:</b> «علّموا اليوم» و«صلّوا فجر اليوم» في أعلى الصفحة، ومخطّط الصلاة يومًا بيوم. ومن قلّت صلاته: رتّب «المسجّلون» بالأكثر صلاة، وتواصل مع وليّه بلمس رقم جواله (يفتح واتساب).</li>
    <li><b>تسجيلٌ خاطئ أو مكرّر:</b> «إخفاء» يُغلق رابطه ويُخرجه من الأعداد، و«إظهار» يعيده كما كان.</li>
    <li><b>التكريم:</b> حرّك مؤشّر «مستحقّو التكريم» إلى الحدّ المعتمد فيظهر عددهم، ثم «تنزيل الكشف» يعطيك ملفًّا يُفتح في Excel بالأسماء والأعداد والجوالات. صفِّ بـ«بحث» والمسجد والمبادرة قبل التنزيل لكشفٍ جزئيّ.</li>
    <li><b>إغلاق التسجيل</b> متى أردتم بزرّ «إغلاق التسجيل»، ويُفتح ثانيةً بالزرّ نفسه. ويُغلق تلقائيًّا بعد اليوم الأخير.</li>
    <li><b>المفتاح أمانة:</b> من يملكه يرى جوالات الأولياء وروابط المشاركين، فلا تنشره. إن تسرّب فاطلب مفتاحًا جديدًا، فيبطل القديم فورًا.</li>
  </ol>
  <p class="muted">للدعم الفنّيّ: راسل مسؤول النظام في الوقفية.</p></details>`;
}

async function adminPage() {
  document.querySelector('main').classList.add('wide');
  if (!aKey) return adminLogin();
  await adminCall({});
}
function adminLogin(msg) {
  app.innerHTML = `<form class="card" id="af"><h2>إدارة المبادرة</h2><label for="a-key">مفتاح المدير</label><input id="a-key" autocomplete="off" dir="ltr">
    <button class="btn dark" style="margin-top:14px">دخول</button>${msg ? `<p class="err">${esc(msg)}</p>` : ''}</form>`;
  $('af').onsubmit = e => { e.preventDefault(); aKey = $('a-key').value.trim().toLowerCase(); adminCall({}); };
}
async function adminCall(extra) {
  try {
    A = await api('admin/' + CODE, Object.assign({ key: aKey, action: '' }, extra));
    store.set('fajr_admin_' + CODE, aKey);
    if (aThr === null) aThr = A.campaign.days;
    aAt = new Date();
    renderAdmin();
  } catch (e) {
    if (/مفتاح/.test(e.message)) { store.set('fajr_admin_' + CODE, ''); aKey = ''; return adminLogin(e.message); }
    aMsg = e.message; if (A) renderAdmin(); else adminLogin(e.message);
  }
}
function renderAdmin() {
  const c = A.campaign, N = c.days, T = Math.min(Math.max(c.today, 0), N);
  const kids = A.kids.filter(k => k.active === 'Y');
  const m = kids.filter(k => k.g === 'M').length;
  const todayRow = A.daily.find(d => d.d === c.today) || { p: 0, m: 0, e: 0 };
  const marked = todayRow.p + todayRow.m + todayRow.e;
  const elig = kids.filter(k => k.p >= aThr).length;
  const approved = A.places.filter(p => p.status === 'A'), pending = A.places.filter(p => p.status === 'P');
  const nHidden = A.kids.filter(k => k.active !== 'Y').length;
  // المتشابهون يُكشفون من الجميع، ثم يُعدّون ويُعرضون بالتصفية نفسها (المبادرة والمسجد والبحث) — فالعدد على الزرّ = ما يظهر عند لمسه
  const allDups = dupIds(kids);
  const passes = k => (!aQ || k.name.includes(aQ) || String(k.mobile).includes(aQ)) && (!aG || k.g === aG) && (!aPlace || String(k.place_id) === aPlace);
  const dups = new Set(kids.filter(k => allDups.has(k.id) && passes(k)).map(k => k.id));
  if (!allDups.size) aDup = false;
  let rows = A.kids.filter(k => (aHidden ? k.active !== 'Y' : k.active === 'Y') && (!aDup || dups.has(k.id)) && passes(k));
  if (aDup) rows.sort((a, b) => nameKey(a.name).localeCompare(nameKey(b.name), 'ar') || a.id - b.id);
  else rows.sort(aSort === 'p' ? (a, b) => b.p - a.p || a.name.localeCompare(b.name, 'ar') : (a, b) => a.name.localeCompare(b.name, 'ar'));
  const days = []; for (let i = 1; i <= T; i++) days.push(A.daily.find(d => d.d === i) || { d: i, p: 0 });
  const mx = Math.max(1, kids.length);
  app.innerHTML = `<h1>${esc(c.title)}</h1><div class="org orgl">${orgLogo()}<span>${esc(c.org || '')} · البداية ${esc(c.start)} · ${c.today < 1 ? 'لم تبدأ' : c.today > N ? 'انتهت' : 'اليوم ' + ar(c.today) + ' من ' + ar(N)}</span></div>
  <div class="arow"><button type="button" class="mini y" id="a-ref">↻ تحديث</button><button type="button" class="mini y" id="a-poster">📣 ملصق التسجيل (QR)</button><span>آخر تحديث ${aAt ? aAt.toLocaleTimeString('ar-u-nu-latn', { hour: 'numeric', minute: '2-digit' }) : ''}</span></div>
  ${aMsg ? `<p class="err" style="color:#ffd2c6">${esc(aMsg)}</p>` : ''}
  ${guideHtml(c)}
  <div class="card">
    <div class="kpis"><div><b>${ar(kids.length)}</b><span>مسجّلون</span></div><div><b>${ar(m)}</b><span>رجال الفجر</span></div><div><b>${ar(kids.length - m)}</b><span>نساء الفجر</span></div>
    <div><b>${ar(marked)}</b><span>علّموا اليوم</span></div><div><b>${ar(todayRow.p)}</b><span>صلّوا فجر اليوم</span></div></div>
    <div class="grid2" style="margin-top:14px">
      <div><b>مستحقّو التكريم</b><label for="thr" style="margin:6px 0">من صلّى <b>${ar(aThr)}</b> فجرًا فأكثر: <b>${ar(elig)}</b> ${elig === 1 ? 'مشارك' : 'مشاركًا'}</label>
        <input type="range" id="thr" min="${Math.max(1, N - 15)}" max="${N}" value="${aThr}" style="padding:0;border:0;accent-color:#7d5aa8">
        <div class="tools"><button class="mini y" id="a-cprev">👁 معاينة الشهادة</button><button class="mini" id="a-csv">تنزيل الكشف (CSV)</button>
        <button class="mini ${c.reg_open === 'Y' ? 'r' : 'y'}" id="a-reg">${c.reg_open === 'Y' ? 'إغلاق التسجيل' : 'فتح التسجيل'}</button></div></div>
      <div><b>الصلاة يومًا بيوم</b> <span class="muted">(من ${ar(kids.length)})</span>
        ${T < 1 ? '<p class="muted">لم تبدأ بعد</p>' : (() => { const last = days[days.length - 1]; const pc = Math.round(last.p / mx * 100);
          return `<p class="bsum">${last.d === c.today ? 'اليوم' : 'اليوم ' + ar(last.d)}: <b>${ar(last.p)}</b> صلّوا · <bdi dir="ltr">${ar(pc)}%</bdi> من المسجّلين</p>
        <div class="dgrid">${Array.from({ length: N }, (_, i) => { const d = days[i];
          if (!d) return `<i class="f" title="اليوم ${ar(i + 1)}"><small>${ar(i + 1)}</small></i>`;
          const r = d.p / mx, t = d.d === c.today;
          return `<i class="${t ? 't' : r >= .5 ? 'dk' : ''}"${t ? '' : ` style="background:rgba(125,90,168,${(.12 + .88 * r).toFixed(2)})"`} title="اليوم ${ar(d.d)}: ${ar(d.p)} صلّوا"><small>${ar(d.d)}</small><b>${ar(d.p)}</b></i>`; }).join('')}</div>`; })()}</div>
    </div>
    <div class="grace"><label for="a-grace"><b>مهلة تعليم الأيام السابقة</b></label>
      <select id="a-grace">${[1, 2, 3, 4, 5, 6, 7].map(n => `<option value="${n}"${n === (aGrace ?? c.grace) ? ' selected' : ''}>${graceTxt(n)}</option>`).join('')}</select>
      <span class="muted">الوليّ يعلّم ${esc(graceRule(c.grace))}</span>
      ${aGrace !== null && aGrace !== c.grace ? graceWarn(c, aGrace, kids.length) : ''}</div>
  </div>
  <div class="tabs" role="tablist">
    <button type="button" role="tab" data-tab="kids" aria-selected="${aTab === 'kids'}">المسجّلون <small>${ar(kids.length)}</small></button>
    <button type="button" role="tab" data-tab="places" aria-selected="${aTab === 'places'}">المساجد <small>${ar(approved.length)}</small>${pending.length ? `<i>${ar(pending.length)} تنتظر</i>` : ''}</button></div>
  ${aTab === 'places' ? `<div class="card"><h2>المساجد</h2>
    ${pending.length ? `<p class="muted">أضافها الأولياء وتنتظر الاعتماد (${ar(pending.length)}):</p>` + pending.map(p => `<div class="pend"><span>${esc(p.name)} <small class="muted">· ${esc(p.city)} · ${ar(p.kids)}</small></span>
      <span class="a"><button class="mini y" data-ap="${p.id}">اعتماد</button><select data-mg="${p.id}"><option value="">دمج في…</option>${approved.map(x => `<option value="${x.id}">${esc(x.name)} · ${esc(x.city)}</option>`).join('')}</select></span></div>`).join('') : '<p class="muted">لا مساجد تنتظر الاعتماد.</p>'}
    <form id="a-add" style="margin-top:12px"><b>إضافة مساجد</b> <span class="muted">— اسم كل مسجدٍ في سطر، وتُعتمد مباشرة</span>
      <input id="a-city" placeholder="المدينة أو الولاية" value="${esc(c.city || '')}" style="margin-top:6px">
      <textarea id="a-pnames" placeholder="جامع العامرات الكبير&#10;مسجد الرحمة&#10;…" style="margin-top:6px;min-height:110px"></textarea>
      <button class="mini y" id="a-addbtn" style="margin-top:6px">إضافة المساجد</button></form>
    <h3 class="sub">المعتمدة (${ar(approved.length)}) <span class="muted">— بعدد المسجّلين عليها</span></h3>
    ${approved.length ? `<ul class="plist">${approved.slice().sort((a, b) => b.kids - a.kids || a.name.localeCompare(b.name, 'ar')).map(p => `<li><span>${esc(p.name)}</span><b>${ar(p.kids)}</b></li>`).join('')}</ul>` : '<p class="muted">لا شيء بعد</p>'}</div>` : ''}
  ${aTab === 'kids' ? `<div class="card"><h2>المسجّلون</h2>
    <div class="tools" id="f-tools"><input id="f-q" placeholder="بحث بالاسم أو الجوال" value="${esc(aQ)}">
      <select id="f-g"><option value="">الجميع</option><option value="M"${aG === 'M' ? ' selected' : ''}>رجال الفجر</option><option value="F"${aG === 'F' ? ' selected' : ''}>نساء الفجر</option></select>
      <select id="f-p"><option value="">كل المساجد</option>${approved.concat(pending).map(p => `<option value="${p.id}"${aPlace === String(p.id) ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
      <select id="f-s"><option value="p">الأكثر صلاة</option><option value="n"${aSort === 'n' ? ' selected' : ''}>بالاسم</option></select>
      ${(dups.size || aDup) && !aHidden ? `<button type="button" class="mini ${aDup ? '' : 'r'}" id="f-d">${aDup ? 'رجوع إلى المسجّلين' : 'أسماء متشابهة (' + ar(dups.size) + ')'}</button>` : ''}
      ${nHidden && !aDup ? `<button type="button" class="mini" id="f-h">${aHidden ? 'رجوع إلى المسجّلين' : 'المخفيّون (' + ar(nHidden) + ')'}</button>` : ''}</div>
    ${aDup ? '<p class="muted">لعلّ الابن نفسه سُجّل مرّتين باسمٍ مكتوبٍ بصيغتين. تأكّد من وليّه، ثم أبقِ التسجيل الذي يعلّم منه وأخفِ الآخر (رابط المخفيّ يتوقّف).</p>' : ''}
    <p class="muted" id="f-n">${rows.length > aLim ? 'يظهر ' + ar(aLim) + ' من ' + ar(rows.length) : ar(rows.length) + (rows.length === 1 ? ' مسجّل' : ' مسجّلًا')}${aQ || aG || aPlace ? ' (بحسب البحث)' : ''}</p>
    <div class="scroll"><table class="stack"><thead><tr><th>الاسم</th><th>المسجد</th><th>صلّى</th><th>فاتته</th><th>عذر</th><th>الجوال</th><th></th></tr></thead><tbody>
    ${rows.slice(0, aLim).map(k => `<tr style="${k.active === 'Y' ? '' : 'opacity:.45'}"><td class="nm">${esc(k.name)}<br><small class="muted">${k.g === 'F' ? 'نساء الفجر' : 'رجال الفجر'}${k.age ? ' · ' + ar(k.age) + ' سنة' : ''}</small></td><td class="pl" data-l="المسجد">${esc(k.place || '—')}</td>
      <td class="n st" data-l="صلّى"><b>${ar(k.p)}</b></td><td class="n st" data-l="فاتته">${ar(k.m)}</td><td class="n st" data-l="عذر">${ar(k.e)}</td>
      <td class="n mb" data-l="الجوال"><a dir="ltr" href="https://wa.me/${esc(k.mobile)}">+${esc(k.mobile)}</a></td>
      <td class="acts"><a class="mini" href="https://wa.me/${esc(k.mobile)}?text=${encodeURIComponent('السلام عليكم، هذا رابط صفحة ' + k.name + ' في ' + c.title + '، يعلّم منه صلاة الفجر كل صباح:\n' + BASE + '?k=' + k.token)}">أرسل رابطه لوليّه</a> <button class="mini" data-cp="${esc(k.token)}">نسخ رابطه</button>${k.active === 'Y' ? ` <button class="mini" data-rn="${k.id}">تعديل الاسم</button>` : ''} <button class="mini ${k.active === 'Y' ? 'r' : 'y'}" data-hd="${k.id}" data-act="${k.active}">${k.active === 'Y' ? 'إخفاء' : 'إظهار'}</button></td></tr>`).join('') || '<tr><td colspan="8" class="muted">لا أحد بعد</td></tr>'}
    </tbody></table></div>
    ${rows.length > aLim ? `<button type="button" class="mini y more" id="f-more">اعرض ${ar(Math.min(PAGE, rows.length - aLim))} آخرين (بقي ${ar(rows.length - aLim)})</button>` : ''}</div>
  <button type="button" class="ftop" id="f-top" hidden>↑ البحث</button>` : ''}`;
  aMsg = '';
  store.set('fajr_guide_seen_' + CODE, true);
  $('guide').ontoggle = e => { aGuide = e.target.open; };
  $('g-copy').onclick = async e => { try { await navigator.clipboard.writeText(BASE + (CODE === DEF_CODE ? '' : '?c=' + CODE)); e.target.textContent = 'نُسخ ✓'; } catch { e.target.textContent = 'انسخه من الإطار أعلاه'; } };
  $('a-poster').onclick = $('g-poster').onclick = () => posterView(c);
  $('thr').oninput = e => { aThr = +e.target.value; renderAdmin(); $('thr').focus(); };
  $('a-reg').onclick = () => adminCall({ action: 'REG_OPEN', value: c.reg_open === 'Y' ? 'N' : 'Y' });
  // ⏳ الاختيار لا يحفظ: يعرض التنبيه، والحفظ بـ«نعم» وحدها
  $('a-grace').onchange = e => { const g = +e.target.value; aGrace = g === c.grace ? null : g; renderAdmin(); if ($('g-ok')) $('g-ok').scrollIntoView({ block: 'nearest' }); };
  if ($('g-no')) $('g-no').onclick = () => { aGrace = null; renderAdmin(); };
  if ($('g-ok')) $('g-ok').onclick = async e => {
    const g = aGrace; e.target.disabled = true; e.target.textContent = 'جارٍ الحفظ…';
    await adminCall({ action: 'GRACE_SET', value: String(g) });
    if (A.campaign.grace !== g) return;   // الخطأ ظاهرٌ أعلى اللوحة، والتنبيه باقٍ لإعادة المحاولة
    aGrace = null;
    renderAdmin();
    if ($('a-grace')) { const s = $('a-grace').parentNode.querySelector('.muted'); s.textContent = '✓ حُفظت: الوليّ يعلّم ' + graceRule(g); s.classList.add('gsaved'); }
  };
  $('a-csv').onclick = () => csv(rows);
  // 👁 معاينة الشهادة باسم مشاركٍ حقيقيّ: صاحب أكثر الصلوات حتى الآن (وبالاسم عند التعادل)
  $('a-cprev').onclick = () => {
    const k = kids.slice().sort((a, b) => b.p - a.p || a.name.localeCompare(b.name, 'ar'))[0];
    certs(c, [k || { name: 'اسم المشارك كاملًا', g: 'M', p: aThr }], true);
  };
  $('a-ref').onclick = e => { e.target.disabled = true; e.target.textContent = 'جارٍ التحديث…'; adminCall({}); };
  app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
    if (aTab === b.dataset.tab) return;
    aTab = b.dataset.tab; store.set('fajr_admin_tab', aTab); renderAdmin();
    document.querySelector('.tabs').scrollIntoView({ block: 'start' });
  });
  if ($('a-add')) $('a-add').onsubmit = async e => {
    e.preventDefault();
    const cy = $('a-city').value.trim().replace(/\s+/g, ' ');
    if (cy.length < 2) { $('a-city').focus(); return; }
    const have = new Set(A.places.filter(p => p.city === cy).map(p => p.name));
    const names = [...new Set($('a-pnames').value.split('\n').map(s => s.trim().replace(/\s+/g, ' ')).filter(s => s.length >= 3 && !have.has(s)))];
    if (!names.length) { aMsg = 'لا أسماء جديدة لإضافتها (المكرّر يُتخطّى)'; return renderAdmin(); }
    const btn = $('a-addbtn'); btn.disabled = true;
    let done = 0, bad = [];
    for (const n of names) {
      btn.textContent = `جارٍ الإضافة ${ar(done + 1)} من ${ar(names.length)}…`;
      try { await api('admin/' + CODE, { key: aKey, action: 'PLACE_ADD', name: n, city: cy }); done++; }
      catch (x) { bad.push(n); }
    }
    aMsg = bad.length ? `أُضيف ${ar(done)}، وتعذّر: ${bad.join('، ')}` : '';
    await adminCall({});
  };
  app.querySelectorAll('[data-ap]').forEach(b => b.onclick = () => adminCall({ action: 'PLACE_APPROVE', place_id: b.dataset.ap }));
  app.querySelectorAll('[data-mg]').forEach(s => s.onchange = () => { if (s.value) adminCall({ action: 'PLACE_MERGE', place_id: s.dataset.mg, into_id: s.value }); });
  app.querySelectorAll('[data-hd]').forEach(b => b.onclick = () => adminCall({ action: b.dataset.act === 'Y' ? 'KID_HIDE' : 'KID_SHOW', kid_id: b.dataset.hd }));
  app.querySelectorAll('[data-rn]').forEach(b => b.onclick = () => {
    const k = A.kids.find(x => String(x.id) === b.dataset.rn);
    if (!k) return;
    let n = prompt('الاسم كاملًا كما يُكتب في الشهادة', k.name);
    if (n === null) return;
    n = n.trim().replace(/\s+/g, ' ');
    if (n === k.name) return;
    const bad = nameErr(n);
    if (bad) { alert(bad); return; }
    adminCall({ action: 'KID_RENAME', kid_id: k.id, name: n });
  });
  app.querySelectorAll('[data-cp]').forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(BASE + '?k=' + b.dataset.cp); b.textContent = 'نُسخ ✓'; } catch { prompt('الرابط', BASE + '?k=' + b.dataset.cp); } });
  topBtnSync();
  if (!window.__fajrTop) { window.__fajrTop = true; addEventListener('scroll', topBtnSync, { passive: true }); }
  if (aTab !== 'kids') return;
  const fq = $('f-q'); fq.oninput = () => { aQ = fq.value.trim(); aLim = PAGE; renderAdmin(); const n = $('f-q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
  $('f-g').onchange = e => { aG = e.target.value; aLim = PAGE; renderAdmin(); };
  $('f-p').onchange = e => { aPlace = e.target.value; aLim = PAGE; renderAdmin(); };
  $('f-s').onchange = e => { aSort = e.target.value; aLim = PAGE; renderAdmin(); };
  if ($('f-h')) $('f-h').onclick = () => { aHidden = !aHidden; aLim = PAGE; renderAdmin(); };
  if ($('f-d')) $('f-d').onclick = () => { aDup = !aDup; aLim = PAGE; renderAdmin(); };
  if ($('f-more')) $('f-more').onclick = () => { aLim += PAGE; renderAdmin(); };
  // ↑ البحث: يظهر حين يُتجاوز مربّع البحث نزولًا، فيعود إليه بلمسة
  $('f-top').onclick = () => { $('f-q').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
}
function topBtnSync() {
  const b = $('f-top'), q = $('f-q');
  if (b && q) b.hidden = q.getBoundingClientRect().bottom > 0;
}
function csv(rows) {
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const lines = [['الاسم', 'المبادرة', 'العمر', 'المدينة', 'المسجد', 'صلّى', 'فاتته', 'عذر', 'الجوال', 'الرابط'].map(q).join(',')]
    .concat(rows.map(k => [k.name, k.g === 'F' ? 'نساء الفجر' : 'رجال الفجر', k.age, k.city, k.place, k.p, k.m, k.e, '+' + k.mobile, BASE + '?k=' + k.token].map(q).join(',')));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = 'fajr-' + CODE + '.csv';
  a.click();
}

/* ─────────── 🏅 شهادات المستحقّين: صفحةٌ لكلٍّ، تُطبع أو تُحفظ PDF من المتصفّح ─────────── */
const fmtCert = new Intl.DateTimeFormat('ar-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
// العدد مع المعدود: يومًا واحدًا · يومين · 3 أيام · 37 يومًا
const certDays = n => n === 1 ? 'يومًا واحدًا' : n === 2 ? 'يومين' : n >= 3 && n <= 10 ? ar(n) + ' أيام' : ar(n) + ' يومًا';
// زخرفة الركن: نجمةٌ ثمانية وخطّان على الحافّتين (تُقلب لكل ركن)
const CERT_CORNER = '<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 70V3h67"/><path d="M11 44V11h33"/></g><g transform="translate(27 27)" fill="currentColor"><rect x="-10" y="-10" width="20" height="20"/><rect x="-10" y="-10" width="20" height="20" transform="rotate(45)"/></g><circle cx="27" cy="27" r="4.5" fill="#fffdf7"/></svg>';
function certs(c, list, preview) {
  const N = c.days, end = dayDate(c.start, N), logo = 'icon-512.png';
  const where = '';
  const page = k => {
    const f = k.g === 'F', who = f ? 'نساء الفجر' : 'رجال الفجر';
    const all = k.p >= N;
    return `<section class="c"><div class="fr">
      ${['tr', 'tl', 'br', 'bl'].map(p => `<i class="cn ${p}">${CERT_CORNER}</i>`).join('')}
      <div class="hd"><div class="arc"></div>${logo ? `<img class="lg" src="${esc(logo)}" alt="">` : '<div class="sun">🌅</div>'}</div>
      <div class="org"><img class="sl" src="${SPONSOR_LOGO}" alt=""><span>${esc(c.org || '')}${where ? ' · ' + esc(where) : ''}</span></div>
      <div class="bd"><h1>شهادة تكريم</h1>
      <p class="pre">تُهدى إلى ${f ? 'نجمة الفجر' : 'فارس الفجر'}</p>
      <p class="nm">${esc(k.name)}</p>
      ${k.place && k.place !== c.org ? `<p class="pl">${esc(k.place)}</p>` : ''}
      <p class="tx">${f ? 'التي حافظت' : 'الذي حافظ'} على صلاة الفجر في حملة <b class="who">${who}</b>،<br>
        ${all ? `فلم ${f ? 'تفتها' : 'تفته'} صلاةُ فجرٍ طوال ${certDays(N)}` : `فصلّى${f ? 'ت' : ''} الفجر <b>${certDays(k.p)}</b> من أصل ${certDays(N)}`}.</p>
      <p class="du">«مَن صلّى الصبحَ فهو في ذمّة الله» — رواه مسلم · نسأل الله أن ${f ? 'يثبّتها ويجعلها' : 'يثبّته ويجعله'} من أهل الفجر دائمًا</p>
      </div>
      <div class="ft">
        <div class="dt">${esc(fmtCert.format(end))}${hijri(end) ? '<small>' + esc(hijri(end)) + '</small>' : ''}</div>
        <div class="seal"><b>${ar(k.p)}</b><span>فجرًا من ${ar(N)}</span></div>
        <div class="sg">مشرف الحملة<i></i></div>
      </div>
    </div></section>`;
  };
  // تُعرض في الصفحة نفسها (النافذة المنبثقة يحجبها المتصفّح، وفي التطبيق المثبَّت تفتح متصفّحًا آخر بلا الشعار)
  closeCerts();
  const box = document.createElement('div');
  box.id = 'certs';
  box.innerHTML = `<style>
@page{size:A4 landscape;margin:0}
#certs *{box-sizing:border-box;margin:0}
#certs{position:fixed;inset:0;z-index:50;overflow:auto;direction:rtl;font:16px/1.7 "IBM Plex Sans Arabic",Tahoma,sans-serif;color:#1f1838;background:#ece8f3}
#certs .bar{position:sticky;top:0;display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap;padding:10px;background:#24164f;color:#fff;font-size:14px;z-index:2}
#certs .bar button{font:inherit;font-weight:700;padding:8px 18px;border:0;border-radius:10px;background:#f5c04a;color:#10262c;cursor:pointer}
#certs .bar .bk{background:#fff}
#certs .c{width:297mm;height:210mm;padding:7mm;background:#7d5aa8;margin:12px auto;page-break-after:always;break-after:page;overflow:hidden}
#certs .c:last-child{page-break-after:auto;break-after:auto}
#certs .fr{position:relative;height:100%;padding:8mm 24mm 7mm;display:flex;flex-direction:column;align-items:center;text-align:center;border-radius:2mm;
  background:radial-gradient(ellipse 60% 45% at 50% 0,#fbecc4 0,rgba(251,236,196,0) 100%),#fffdf7;
  box-shadow:inset 0 0 0 2.2mm #fffdf7,inset 0 0 0 2.7mm #d4a537}
#certs .cn{position:absolute;width:24mm;height:24mm;color:#d4a537;line-height:0}
#certs .cn svg{width:100%;height:100%}
#certs .cn.tl{top:4mm;left:4mm}
#certs .cn.tr{top:4mm;right:4mm;transform:scaleX(-1)}
#certs .cn.bl{bottom:4mm;left:4mm;transform:scaleY(-1)}
#certs .cn.br{bottom:4mm;right:4mm;transform:scale(-1,-1)}
#certs .hd{position:relative;width:60mm;height:27mm;display:flex;align-items:flex-end;justify-content:center}
#certs .arc{position:absolute;inset:auto 0 0;height:30mm;border-radius:30mm 30mm 0 0;background:radial-gradient(circle at 50% 100%,#f5c04a 0,#f8d98a 38%,rgba(248,217,138,0) 72%);opacity:.75}
#certs .lg{position:relative;width:24mm;height:24mm;object-fit:contain;border-radius:5mm;background:#fff;padding:1mm;box-shadow:0 1mm 3mm rgba(0,0,0,.15)}
#certs .sun{position:relative;font-size:18mm;line-height:1}
#certs .org{display:flex;align-items:center;justify-content:center;gap:3mm;font-weight:700;font-size:4.5mm;color:#5b4a78;margin-top:2.5mm}
#certs .org .sl{height:14mm;width:auto}
#certs .bd{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding-bottom:2mm}
#certs h1{font:700 17mm/1.2 "Reem Kufi",serif;color:#5b3f86;margin-top:2mm}
#certs .pre{font-size:5.4mm;color:#5b4a78;margin-top:1mm}
#certs .nm{font:700 13mm/1.4 "IBM Plex Sans Arabic",Tahoma,sans-serif;color:#a87410;margin-top:1mm;padding:0 14mm 1.5mm;
  background:linear-gradient(90deg,rgba(212,165,55,0),#d4a537 20%,#d4a537 80%,rgba(212,165,55,0)) bottom/100% .6mm no-repeat}
#certs .pl{font-size:4.6mm;color:#5b4a78;margin-top:1.5mm}
#certs .tx{font-size:6.2mm;line-height:1.8;margin-top:4mm}
#certs .tx b{color:#5b3f86}
#certs .du{font-size:4.3mm;color:#5b4a78;margin-top:4mm}
#certs .ft{margin-top:auto;width:100%;display:grid;grid-template-columns:1fr auto 1fr;align-items:end;font-size:4mm;color:#5b4a78}
#certs .dt{text-align:right}
#certs .dt small{display:block;font-size:3.5mm}
#certs .sg{text-align:center;justify-self:end}
#certs .sg i{display:block;width:52mm;height:11mm;border-bottom:.4mm solid #b3a6c9}
#certs .seal{width:28mm;height:28mm;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;
  background:radial-gradient(circle at 35% 30%,#7d5aa8,#5b3f86);box-shadow:0 0 0 1mm #fffdf7,0 0 0 1.5mm #d4a537,inset 0 0 0 1.6mm rgba(255,255,255,.35)}
#certs .seal b{font-size:10mm;line-height:1}
#certs .seal span{font-size:3.2mm;line-height:1.3;margin-top:.8mm}
body.certon{overflow:hidden}
@media print{body.certon{background:#fff;overflow:visible}body.certon>*:not(#certs){display:none!important}#certs{position:static;overflow:visible;background:#fff}#certs .bar{display:none}#certs .c{margin:0;zoom:1!important}#certs *{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style>
<div class="bar"><span>${preview ? 'معاينة: هكذا تبدو الشهادة باسم مشاركٍ حقيقيّ وعدد صلواته حتى الآن' : ar(list.length) + ' ' + (list.length === 1 ? 'شهادة' : list.length <= 10 ? 'شهادات' : 'شهادة') + ' — اختر «حفظ بصيغة PDF» من نافذة الطباعة'}</span>${preview ? '' : '<button type="button" id="ct-p">طباعة / حفظ PDF</button>'}<button type="button" class="bk" id="ct-x">رجوع</button></div>
${list.map(page).join('')}`;
  document.body.appendChild(box);
  document.body.classList.add('certon');
  // على الجوال تُصغَّر الصفحات لتُرى كاملة؛ والطباعة بمقاسها A4
  const fit = () => { const z = Math.min(1, (innerWidth - 16) / 1123); box.querySelectorAll('.c').forEach(x => x.style.zoom = z); };
  fit(); addEventListener('resize', fit); box._fit = fit;
  $('ct-x').onclick = closeCerts;
  if ($('ct-p')) $('ct-p').onclick = () => print();
}
/* ─────────── 📣 ملصق التسجيل: رمز QR صورةً تُشارك على واتساب، ونسخةٌ فاتحة تُطبع A4 (كأهل الفجر بألوان العامرات) ─────────── */
const regLink = () => BASE + (CODE === DEF_CODE ? '' : '?c=' + CODE);
let qrP = null;
function loadQr() {
  if (window.qrcode) return Promise.resolve();
  return qrP || (qrP = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'vendor/qrcode.js?v=144';
    s.onload = ok; s.onerror = () => { qrP = null; no(new Error('تعذّر تحميل مولّد الرمز — تأكّد من الإنترنت')); };
    document.head.appendChild(s);
  }));
}
const loadImg = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
function rrect(x, l, t, w, h, r) { x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); }
// يصغّر الخطّ حتى يتّسع النصّ للعرض
function fitText(x, txt, weight, size, family, maxW) { let s = size; do { x.font = `${weight} ${s}px ${family}`; s -= 2; } while (x.measureText(txt).width > maxW && s > 20); }
// light: للطباعة (خلفيةٌ بيضاء توفّر الحبر)؛ وإلا بنفسجيّةٌ داكنة كالموقع للمشاركة
async function posterCanvas(c, url, scale, light) {
  await loadQr();
  try { await Promise.all(['700 80px "Reem Kufi"', '700 36px "IBM Plex Sans Arabic"', '500 30px "IBM Plex Sans Arabic"'].map(f => document.fonts.load(f))); } catch {}
  const W = 1080, H = 1350, cv = document.createElement('canvas');
  cv.width = W * scale; cv.height = H * scale;
  const x = cv.getContext('2d'); x.scale(scale, scale); x.textAlign = 'center'; x.direction = 'rtl';
  const P = light ? { ink: '#1d1640', soft: '#5f5880', title: '#5b3f86', gold: '#a87410', url: '#5f5880' }
                  : { ink: '#ffffff', soft: 'rgba(255,255,255,.82)', title: '#ffffff', gold: '#f5c04a', url: 'rgba(255,255,255,.75)' };
  const PLEX = '"IBM Plex Sans Arabic", Tahoma, sans-serif', KUFI = '"Reem Kufi", "IBM Plex Sans Arabic", sans-serif';
  if (light) {
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    const g = x.createLinearGradient(0, 0, 0, H * .45); g.addColorStop(0, '#f1ecfa'); g.addColorStop(1, '#ffffff'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#7d5aa8'; x.lineWidth = 6; rrect(x, 26, 26, W - 52, H - 52, 36); x.stroke();
    x.strokeStyle = '#d4a537'; x.lineWidth = 2; rrect(x, 40, 40, W - 80, H - 80, 28); x.stroke();
  } else {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#120b30'); g.addColorStop(.55, '#2a1b63'); g.addColorStop(1, '#7d5aa8'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  }
  const r = x.createRadialGradient(W / 2, H + 160, 40, W / 2, H + 160, 760);
  r.addColorStop(0, light ? 'rgba(245,192,74,.35)' : 'rgba(245,192,74,.55)'); r.addColorStop(1, 'rgba(245,192,74,0)'); x.fillStyle = r; x.fillRect(0, 0, W, H);
  let y = 86;
  const lg = await loadImg('icon-512.png');
  if (lg) {
    x.save(); x.shadowColor = 'rgba(0,0,0,.18)'; x.shadowBlur = 18; x.fillStyle = '#fff'; rrect(x, W / 2 - 80, y, 160, 160, 34); x.fill(); x.restore();
    if (light) { x.strokeStyle = '#ddd5f2'; x.lineWidth = 2; rrect(x, W / 2 - 80, y, 160, 160, 34); x.stroke(); }
    const k = Math.min(136 / lg.width, 136 / lg.height); x.drawImage(lg, W / 2 - lg.width * k / 2, y + 80 - lg.height * k / 2, lg.width * k, lg.height * k);
    y += 210;
  } else y += 40;
  // اسم الوقفية وشعارها قبله (يمينه) في رقعةٍ بيضاء، والمجموعة في الوسط
  const sp = await loadImg(SPONSOR_LOGO), org = c.org || '';
  if (sp) y += 28;
  fitText(x, org, 600, 36, PLEX, W - 160 - (sp ? 96 : 0));
  const tw = x.measureText(org).width, chip = 76, gap = 20, gw = tw + (sp ? chip + gap : 0), gl = (W - gw) / 2;
  x.fillStyle = P.soft; x.fillText(org, gl + tw / 2, y);
  if (sp) {
    const cl = gl + tw + gap, ct = y - 52;
    x.save(); x.shadowColor = 'rgba(0,0,0,.18)'; x.shadowBlur = light ? 0 : 12; x.fillStyle = '#fff'; rrect(x, cl, ct, chip, chip, 16); x.fill(); x.restore();
    if (light) { x.strokeStyle = '#ddd5f2'; x.lineWidth = 2; rrect(x, cl, ct, chip, chip, 16); x.stroke(); }
    const k = Math.min((chip - 10) / sp.width, (chip - 10) / sp.height); x.drawImage(sp, cl + chip / 2 - sp.width * k / 2, ct + chip / 2 - sp.height * k / 2, sp.width * k, sp.height * k);
  }
  y += 108; x.fillStyle = P.title; if ('wordSpacing' in x) x.wordSpacing = '16px';
  fitText(x, c.title || '', 700, 88, KUFI, W - 140); x.fillText(c.title || '', W / 2, y);
  if ('wordSpacing' in x) x.wordSpacing = '0px';
  // الحملة بدأت ⇒ «انطلقت» لا «تبدأ»
  const sub = (c.today >= 1 ? 'انطلقت ' : 'تبدأ ') + fmtG.format(dayDate(c.start, 1)) + ' · ' + certDays(c.days);
  y += 72; x.fillStyle = P.gold; fitText(x, sub, 700, 36, PLEX, W - 160); x.fillText(sub, W / 2, y);
  // الرمز في بطاقةٍ بيضاء (حدٌّ أبيض حوله يلزم لقراءته)
  y += 44;
  const q = window.qrcode(0, 'M'); q.addData(url); q.make();
  const n = q.getModuleCount(), cell = Math.floor(440 / n), qs2 = cell * n, card = qs2 + 2 * 44, cx = (W - card) / 2;
  x.save(); x.shadowColor = 'rgba(0,0,0,.22)'; x.shadowBlur = light ? 0 : 26; x.fillStyle = '#fff'; rrect(x, cx, y, card, card, 34); x.fill(); x.restore();
  if (light) { x.strokeStyle = '#ddd5f2'; x.lineWidth = 3; rrect(x, cx, y, card, card, 34); x.stroke(); }
  x.fillStyle = '#1a1140';
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect(cx + 44 + j * cell, y + 44 + i * cell, cell, cell);
  y += card + 72;
  x.fillStyle = P.ink; x.font = `700 44px ${PLEX}`; x.fillText('امسح الرمز بكاميرا جوّالك', W / 2, y);
  y += 54; x.fillStyle = P.soft; x.font = `500 32px ${PLEX}`; x.fillText('وسجّل ابنك أو ابنتك في دقيقة', W / 2, y);
  y += 56; x.direction = 'ltr'; x.fillStyle = P.url; const u = url.replace(/^https?:\/\//, '').replace(/\/$/, ''); fitText(x, u, 500, 30, PLEX, W - 180); x.fillText(u, W / 2, y);
  x.direction = 'rtl';
  return cv;
}
async function posterView(c) {
  const url = regLink();
  closePoster();
  const box = document.createElement('div');
  box.id = 'poster';
  box.innerHTML = `<style>
#poster{position:fixed;inset:0;z-index:50;overflow:auto;background:#ece8f3;direction:rtl;font:16px/1.6 "IBM Plex Sans Arabic",Tahoma,sans-serif;color:#1d1640}
#poster .bar{position:sticky;top:0;display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;padding:10px;background:#24164f;color:#fff;font-size:14px;z-index:2}
#poster .bar button{font:inherit;font-weight:700;padding:9px 16px;border:0;border-radius:10px;cursor:pointer;background:#fff;color:#1d1640}
#poster .bar .wa{background:#1f9e57;color:#fff}
#poster .bar .pr{background:#f5c04a}
#poster .pv{display:block;width:min(92vw,460px);margin:14px auto;border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.25)}
#poster .msg{text-align:center;margin:10px 16px;font-size:14.5px}
#poster .pp{display:none}
body.poston{overflow:hidden}
@page{size:A4 portrait;margin:10mm}
@media print{body.poston{background:#fff;overflow:visible}body.poston>*:not(#poster){display:none!important}#poster{position:static;overflow:visible;background:#fff}
  #poster .bar,#poster .pv,#poster .msg{display:none!important}#poster .pp{display:block;width:100%;max-height:277mm;object-fit:contain;margin:0 auto}}
</style>
<div class="bar"><button type="button" class="wa" id="ps-wa">مشاركة على واتساب</button><button type="button" class="pr" id="ps-pr">طباعة / PDF</button><button type="button" id="ps-dl">تنزيل الصورة</button><button type="button" id="ps-x">رجوع</button></div>
<p class="msg" id="ps-msg">جارٍ تجهيز الملصق…</p><img class="pv" id="ps-img" alt="ملصق التسجيل"><img class="pp" id="ps-print" alt="">`;
  document.body.appendChild(box);
  document.body.classList.add('poston');
  $('ps-x').onclick = closePoster;
  let dark, blob;
  try {
    dark = await posterCanvas(c, url, 1, false);
    $('ps-img').src = dark.toDataURL('image/png');
    blob = await new Promise(ok => dark.toBlob(ok, 'image/png'));
    $('ps-msg').textContent = 'أرسله في مجموعات الأولياء، أو اطبعه وعلّقه في المساجد والمدارس';
  } catch (e) { $('ps-msg').textContent = e.message; return; }
  const name = 'fajr-' + CODE + '.png';
  const text = `${c.title} — ${c.org || ''}\nسجّل ابنك أو ابنتك من هنا:\n${url}`;
  const download = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); };
  $('ps-dl').onclick = download;
  // الجوال: مشاركة الصورة مع النصّ إلى واتساب مباشرة؛ وإلا تُنزَّل الصورة ويُفتح واتساب بالنصّ والرابط
  $('ps-wa').onclick = async () => {
    const file = new File([blob], name, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], text }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    download();
    $('ps-msg').textContent = 'نُزّلت صورة الملصق — أرفقها في محادثة واتساب التي فُتحت';
    open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  };
  $('ps-pr').onclick = async e => {
    const b = e.target; b.disabled = true; b.textContent = 'لحظة…';
    try { if (!$('ps-print').src) { $('ps-print').src = (await posterCanvas(c, url, 2, true)).toDataURL('image/png'); await $('ps-print').decode(); } print(); }
    catch (x) { $('ps-msg').textContent = x.message; }
    b.disabled = false; b.textContent = 'طباعة / PDF';
  };
}
function closePoster() { const b = $('poster'); if (b) { b.remove(); document.body.classList.remove('poston'); } }
function closeCerts() {
  const b = $('certs'); if (!b) return;
  removeEventListener('resize', b._fit); b.remove(); document.body.classList.remove('certon');
}

/* ───────────────────────── التوجيه ───────────────────────── */
if (qs.get('k')) kidPage(qs.get('k').trim().toLowerCase());
else if (qs.has('admin')) adminPage();
else regPage();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}

'use strict';

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const AR_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const WEEK = [6, 0, 1, 2, 3, 4, 5];
const CURRENCY = 'ج.م';

const GRADE_OPTIONS = ['٤', '٥', '٦', '٧', '٨', '٩', '١٠', '١١', '١٢'];
const FLOOR_OPTIONS = ['الأرضي', 'الأول', 'التاني', 'التالت', 'الرابع', 'الخامس', 'السادس', 'السابع', 'التامن', 'التاسع', 'العاشر', 'الحادي عشر', 'التاني عشر', 'التالت عشر', 'الرابع عشر', 'الخامس عشر'];
const RELATION_OPTIONS = ['أب', 'أم'];
const MEMORIZE_OPTIONS = ['ممتاز', 'جيد جدًا', 'جيد', 'محتاج مراجعة'];
const HOMEWORK_OPTIONS = ['عمله كله', 'عمله جزء', 'معملهوش'];

function pickList(id, field, options, current, placeholder) {
    const value = current == null ? '' : String(current);
    const list = options.slice();
    if (value && list.indexOf(value) === -1) list.unshift(value);
    const first = `<option value=""${value ? '' : ' selected'}>${esc(placeholder || 'اختار')}</option>`;
    return `<select class="sa-field" id="${id}" data-field="${field}">${first}${list.map((option) => `<option value="${esc(option)}"${option === value ? ' selected' : ''}>${esc(option)}</option>`).join('')}</select>`;
}


const pad = (n) => String(n).padStart(2, '0');
const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayISO = () => isoOf(new Date());
const parseISO = (iso) => {
    const [y, m, d] = String(iso || '').split('-').map(Number);
    return new Date(y || 1970, (m || 1) - 1, d || 1);
};
const fmtDate = (iso) => (iso ? `${AR_DAYS[parseISO(iso).getDay()]} ${parseISO(iso).getDate()} ${AR_MONTHS[parseISO(iso).getMonth()]}` : 'من غير تاريخ');
const dateNumeric = (iso) => {
    const d = parseISO(iso);
    return `\u200E${d.getDate()}-${d.getMonth() + 1}-${d.getFullYear()}\u200E`;
};
const relDate = (iso) => {
    if (!iso) return 'من غير تاريخ';
    if (iso === todayISO()) return 'النهاردة';
    const back = new Date();
    back.setDate(back.getDate() - 1);
    if (iso === isoOf(back)) return 'امبارح';
    return fmtDate(iso);
};
const fmtTime = (time) => {
    const [h, m] = String(time || '').split(':').map(Number);
    if (!h && !m) return '';
    const suffix = h < 12 ? 'ص' : 'م';
    const hour = h % 12 === 0 ? 12 : h % 12;
    return `${hour}:${pad(m || 0)} ${suffix}`;
};
const money = (n) => `${Number(n || 0).toLocaleString('en-US')} ${CURRENCY}`;
const sessionsWord = (count) => {
    if (count === 1) return 'حصة واحدة';
    if (count === 2) return 'حصتين';
    if (count >= 3 && count <= 10) return `${count} حصص`;
    return `${count} حصة`;
};
const typeLabel = (type) => (type === 'online' ? 'أون لاين' : 'حضوري');
const appointmentsText = (day, time, day2, time2, perWeek) => {
    const one = day === '' ? '' : `${AR_DAYS[Number(day)]}${time ? ` · ${fmtTime(time)}` : ''}`;
    const two = day2 === '' ? '' : `${AR_DAYS[Number(day2)]}${time2 ? ` · ${fmtTime(time2)}` : ''}`;
    const parts = [one, perWeek === 2 ? two : ''].filter(Boolean);
    return parts.join(' و ');
};
const weekStartISO = () => {
    const now = new Date();
    const dow = now.getDay();
    const back = (dow + 2) % 7;
    const start = new Date(now);
    start.setDate(now.getDate() - back);
    return isoOf(start);
};
const intlDigits = (phone) => {
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.startsWith('00')) return digits.slice(2);
    if (digits.startsWith('0') && digits.length === 11) return `20${digits.slice(1)}`;
    return digits;
};
const waHref = (phone, text) => `https://wa.me/${intlDigits(phone)}?text=${encodeURIComponent(text)}`;
const esc = (value) => String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const uid = () => `s${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;

const amountOf = (session) => (Number(session.count) || 0) * (Number(session.price) || 0);
const sumOf = (list) => list.reduce((total, session) => total + amountOf(session), 0);
const countOf = (list) => list.reduce((total, session) => total + (Number(session.count) || 0), 0);
const duesFor = (sessions, studentId) => sessions
    .filter((session) => session.studentId === studentId && !session.paid)
    .reduce((total, session) => total + amountOf(session), 0);
const perStudent = (list, students) => {
    const map = new Map();
    list.forEach((session) => map.set(session.studentId, (map.get(session.studentId) || 0) + amountOf(session)));
    return Array.from(map.entries())
        .map(([id, amount]) => ({ id, name: studentName(students, id), amount }))
        .sort((a, b) => b.amount - a.amount);
};

function arDigits(value) {
    return String(value).replace(/[0-9]/g, (digit) => '٠١٢٣٤٥٦٧٨٩'[Number(digit)]);
}

function scoreLabel(value) {
    if (value === 0 || value === '' || value == null) return '';
    if (typeof value === 'number') return `${value}/10`;
    return String(value);
}

function scoreLine(label, value) {
    const text = scoreLabel(value);
    return text ? `${label} : ${text}` : `${label} :`;
}

function guardianText(student, session) {
    const memorize = session ? session.memorize : 0;
    const homework = session ? session.homework : 0;
    const exam = session ? Number(session.exam) || 0 : 0;
    const examTotal = Number(session && session.examTotal) || 10;
    const date = session ? parseISO(session.date) : new Date();
    const dayName = AR_DAYS[date.getDay()].replace('أ', 'ا');
    const lines = [
        'السيد ولي أمر الطالب :',
        'تحية طيبة وبعد ..',
        '',
        'مستوى الطالب في الحصة :',
        scoreLine('الحفظ', memorize),
        scoreLine('الواجب', homework),
        exam ? `درجة الامتحان : ${exam}/${examTotal}` : 'درجة الامتحان : لا يوجد',
        '',
        `حصة اليوم (${dayName} ${arDigits(date.getDate())} ${AR_MONTHS[date.getMonth()]} ${arDigits(date.getFullYear())})`,
        'ما تم شرحه :',
    ];
    if (session && session.details) lines.push(session.details);
    lines.push('', 'الواجب :', session && session.next ? session.next : '...');
    lines.push('', 'مع أطيب الأمنيات بالنجاح والتوفيق', '*أ. ياسمين صبري*');
    return lines.join('\n');
}

/* ------------------------------------------------------------------ */
/* Storage                                                             */
/* ------------------------------------------------------------------ */

const DB_NAME = 'yasmeen-students';
const STORE = 'kv';
const KEY = 'yasmeen-data';
let storageKind = 'idb';
let db = { students: [], sessions: [] };

function openDb() {
    return new Promise((resolve, reject) => {
        if (!('indexedDB' in window)) { reject(new Error('no idb')); return; }
        const request = indexedDB.open(DB_NAME, 1);
        request.onupgradeneeded = () => {
            const idb = request.result;
            if (!idb.objectStoreNames.contains(STORE)) idb.createObjectStore(STORE);
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error('idb error'));
    });
}

async function loadData() {
    try {
        const idb = await Promise.race([
            openDb(),
            new Promise((resolve, reject) => setTimeout(() => reject(new Error('idb timeout')), 3000)),
        ]);
        const value = await new Promise((resolve, reject) => {
            const tx = idb.transaction(STORE, 'readonly');
            const get = tx.objectStore(STORE).get(KEY);
            get.onsuccess = () => resolve(get.result);
            get.onerror = () => reject(get.error);
        });
        storageKind = 'idb';
        return value || null;
    } catch (error) {
        storageKind = 'local';
        try {
            const raw = localStorage.getItem(KEY);
            return raw ? JSON.parse(raw) : null;
        } catch (inner) {
            return null;
        }
    }
}

async function saveData() {
    const payload = { students: db.students, sessions: db.sessions, savedAt: new Date().toISOString() };
    if (storageKind === 'idb') {
        try {
            const idb = await openDb();
            await new Promise((resolve, reject) => {
                const tx = idb.transaction(STORE, 'readwrite');
                tx.objectStore(STORE).put(payload, KEY);
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error);
            });
            return;
        } catch (error) {
            storageKind = 'local';
        }
    }
    try {
        localStorage.setItem(KEY, JSON.stringify(payload));
    } catch (error) {
        console.warn('تعذر الحفظ', error);
    }
}

function normalizeStudent(raw) {
    return {
        id: String(raw && raw.id ? raw.id : uid()),
        name: String((raw && raw.name) || '').trim() || 'طالب من غير اسم',
        price: Number(raw && raw.price) || 0,
        type: raw && raw.type === 'online' ? 'online' : 'onsite',
        grade: raw && raw.grade ? String(raw.grade) : '',
        mark: raw && raw.mark ? String(raw.mark) : '',
        school: raw && raw.school ? String(raw.school) : '',
        address: raw && raw.address ? String(raw.address) : (raw && raw.place ? String(raw.place) : ''),
        floor: raw && raw.floor ? String(raw.floor) : '',
        guardianPhone: raw && raw.guardianPhone ? String(raw.guardianPhone) : '',
        guardianName: raw && raw.guardianName ? String(raw.guardianName) : '',
        guardianRelation: raw && raw.guardianRelation ? String(raw.guardianRelation) : '',
        startDate: raw && raw.startDate ? String(raw.startDate) : '',
        day: raw && (raw.day === 0 || raw.day) ? String(raw.day) : '',
        time: raw && raw.time ? String(raw.time) : '',
        perWeek: Number(raw && raw.perWeek) === 2 ? 2 : 1,
        day2: raw && (raw.day2 === 0 || raw.day2) ? String(raw.day2) : '',
        time2: raw && raw.time2 ? String(raw.time2) : '',
        payEvery: Math.min(20, Math.max(1, Math.floor(Number(raw && raw.payEvery) || 1))),
        note: raw && raw.note ? String(raw.note) : '',
    };
}

function normalizeSession(raw) {
    return {
        id: String(raw && raw.id ? raw.id : uid()),
        studentId: String((raw && raw.studentId) || ''),
        date: String((raw && raw.date) || ''),
        time: raw && raw.time ? String(raw.time) : '',
        count: Math.max(1, Number(raw && raw.count) || 1),
        price: Number(raw && raw.price) || 0,
        details: raw && raw.details ? String(raw.details) : '',
        memorize: typeof (raw && raw.memorize) === 'string' ? raw.memorize
            : (Number(raw && (raw.memorize != null ? raw.memorize : raw.recall)) || 0),
        homework: typeof (raw && raw.homework) === 'string' ? raw.homework : (Number(raw && raw.homework) || 0),
        exam: Number(raw && raw.exam) || 0,
        examTotal: Number(raw && raw.examTotal) || 10,
        next: raw && raw.next ? String(raw.next) : '',
        paid: Boolean(raw && raw.paid),
        cancelled: Boolean(raw && raw.cancelled),
    };
}

function sortSessions(list) {
    return list.slice().sort((a, b) => {
        if (a.date !== b.date) return a.date < b.date ? 1 : -1;
        return (a.time || '') < (b.time || '') ? 1 : -1;
    });
}

function studentName(students, id) {
    const found = students.find((student) => student.id === id);
    return found ? found.name : 'طالب محذوف';
}

function latestCovered(sessions, studentId) {
    return sessions.find((session) => session.studentId === studentId
        && (session.details || session.memorize || session.homework || session.exam || session.next));
}

/* ------------------------------------------------------------------ */
/* UI state                                                            */
/* ------------------------------------------------------------------ */

const ui = {
    tab: 'today',
    openStudent: null,
    query: '',
    addOpen: false,
    codeDraft: '',
    logOpen: false,
    logStudent: '',
    when: 'today',
    more: false,
    editingSession: null,
    msgStudent: null,
    evalSession: null,
    eval: null,
    evalNote: '',
    evalDraft: null,
    editStudent: false,
    deleteStudent: false,
    deleteSession: null,
    backupOpen: false,
    note: '',
    error: '',
    draft: {},
    copied: '',
    installDismissed: false,
};

const app = document.getElementById('app');

let installPrompt = null;

function standaloneMode() {
    try {
        if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
        if (window.navigator.standalone === true) return true;
    } catch (error) { /* ignore */ }
    return false;
}

(function ensureInstallStyles() {
    if (document.getElementById('sa-install-style')) return;
    const style = document.createElement('style');
    style.id = 'sa-install-style';
    style.textContent = '.sa-install{margin:0 0 14px;padding:14px 16px;border-radius:18px;border:1px solid #e7ded6;background:#fffdfa;box-shadow:0 6px 18px rgba(77,53,51,0.08)}.sa-install-note{margin:0 0 10px;font-size:14px;line-height:1.6;color:#6b5c58}.sa-install-btn{width:100%}';
    document.head.appendChild(style);
})();

function installBanner() {
    if (!installPrompt || ui.installDismissed || standaloneMode()) return '';
    return `<section class="sa-install" aria-label="ثبّت التطبيق">
      <p class="sa-install-note">افتح الدفتر من على شاشتك زي أي أبلكيشن، من غير ما تدور في قايمة المتصفح.</p>
      <div class="sa-actions">
        <button type="button" class="sa-btn sa-install-btn" data-act="install-app">ثبّت التطبيق على شاشتك</button>
        <button type="button" class="sa-btn is-ghost is-compact" data-act="dismiss-install">مش دلوقتي</button>
      </div>
    </section>`;
}

function activeSessions() {
    return db.sessions.filter((session) => !session.cancelled);
}

function findStudent(id) {
    return db.students.find((student) => student.id === id) || null;
}

/* ------------------------------------------------------------------ */
/* Building blocks                                                     */
/* ------------------------------------------------------------------ */

const logo = `<svg class="sa-logo" viewBox="0 0 72 72" role="img" aria-label="Y.S">
  <circle cx="36" cy="36" r="36" fill="var(--ds-ink)"></circle>
  <circle cx="36" cy="36" r="29" fill="var(--ds-teal)"></circle>
  <g stroke="var(--ds-page)" stroke-opacity="0.45" stroke-width="0.9" fill="none">
    <circle cx="36" cy="36" r="29"></circle>
    <ellipse cx="36" cy="36" rx="11" ry="29"></ellipse>
    <ellipse cx="36" cy="36" rx="20" ry="29" opacity="0.6"></ellipse>
    <line x1="7" y1="36" x2="65" y2="36"></line>
    <line x1="12" y1="24" x2="60" y2="24" opacity="0.5"></line>
    <line x1="12" y1="48" x2="60" y2="48" opacity="0.5"></line>
  </g>
  <text x="36" y="44" text-anchor="middle" font-family="Georgia, serif" font-size="22" font-weight="700" fill="var(--ds-page)">Y.S</text>
</svg>`;

function header() {
    return `<header class="sa-hero">
    <div class="sa-brand">${logo}
      <div class="sa-brand-text">
        <h1 class="sa-brand-name">Y.S Students HUB</h1>
        <p class="sa-brand-sub">Ms Yasmeen Sabry</p>
      </div>
    </div>
    <p class="sa-brand-start">البداية: السبت <span style="direction:ltr;unicode-bidi:bidi-override">١٢-١٢-٢٠٢٦</span></p>
    ${db.students.length && !ui.logOpen ? `<div class="sa-hero-actions">
      <button class="sa-btn" data-act="open-log" data-id="">سجّل حصة</button>
    </div>` : ''}
  </header>`;
}

function groupBox(title, body, extraHead) {
    return `<section class="sa-group">
    <div class="sa-group-head"><span class="sa-group-title">${esc(title)}</span>${extraHead || ''}</div>
    ${body}
  </section>`;
}

function facts(items) {
    const rows = items.filter((item) => item && item.value !== '' && item.value != null);
    if (!rows.length) return '';
    return `<div class="sa-facts">${rows.map((item) => `<div class="sa-fact">
      <span class="sa-fact-label">${esc(item.label)}</span>
      <span class="sa-fact-value">${esc(item.value)}</span>
    </div>`).join('')}</div>`;
}

function rowsList(rows) {
    if (!rows.length) return '';
    return `<div class="sa-facts">${rows.map((row) => `<div class="sa-fact">
      <span class="sa-fact-label">${esc(row.name)}${row.detail ? `<br><span class="sa-hint">${esc(row.detail)}</span>` : ''}</span>
      <span class="sa-fact-value">${esc(row.value)}</span>
    </div>`).join('')}</div>`;
}

function choiceGroup(field, options, value) {
    return `<div class="sa-pills" data-choice="${field}">
      ${options.map((option) => `<button type="button" class="sa-pill${String(option.value) === String(value) ? ' is-on' : ''}" data-pick="${esc(option.value)}">${esc(option.label)}</button>`).join('')}
    </div>
    <input type="hidden" data-field="${field}" value="${esc(value)}">`;
}

function dayPills(field, value) {
    return `<div class="sa-pills" data-choice="${field}">
      ${WEEK.map((day) => `<button type="button" class="sa-pill${String(day) === String(value) ? ' is-on' : ''}" data-pick="${day}">${AR_DAYS[day]}</button>`).join('')}
    </div>
    <input type="hidden" data-field="${field}" value="${esc(value)}">`;
}

function optionRow(field, value, options) {
    const current = scoreLabel(value);
    const list = current && options.indexOf(current) === -1 ? [current].concat(options) : options;
    return `<div class="sa-control">
      <span class="sa-label">${field === 'memorize' ? 'الحفظ' : 'الواجب'}</span>
      <div class="sa-pills" data-choice="${field}">
        ${list.map((option) => `<button type="button" class="sa-pill${option === current ? ' is-on' : ''}" data-pick="${esc(option)}">${esc(option)}</button>`).join('')}
      </div>
      <input type="hidden" data-field="${field}" value="${esc(current)}">
    </div>`;
}

function examField(value, total) {
    return `<div class="sa-control">
      <label class="sa-label" for="f-exam">درجة الامتحان (اختياري)</label>
      <input class="sa-field" id="f-exam" data-field="exam" type="number" inputmode="numeric" min="0" value="${value ? esc(value) : ''}" placeholder="سيبه فاضي لو مفيش امتحان">
      <span class="sa-label">الامتحان من كام؟</span>
      ${choiceGroup('examTotal', [10, 20, 30, 50].map((n) => ({ value: n, label: String(n) })), total || 10)}
    </div>`;
}

/* ------------------------------------------------------------------ */
/* Forms                                                               */
/* ------------------------------------------------------------------ */

function addStudentForm() {
    const d = ui.draft;
    return `<div class="sa-form" id="add-form">
    <div class="sa-control">
      <label class="sa-label" for="f-name">الاسم</label>
      <input class="sa-field" id="f-name" data-field="name" value="${esc(d.name || '')}" autocomplete="off">
    </div>
    <div class="sa-control">
      <label class="sa-label" for="f-price">سعر الحصة (${CURRENCY})</label>
      <input class="sa-field" id="f-price" data-field="price" type="number" inputmode="decimal" value="${esc(d.price || '')}">
    </div>
    <div class="sa-control">
      <span class="sa-label">نوع الحصة</span>
      ${choiceGroup('type', [{ value: 'onsite', label: 'حضوري' }, { value: 'online', label: 'أون لاين' }], d.type || 'onsite')}
    </div>
    <div class="sa-control">
      <label class="sa-label" for="f-grade">الصف</label>
      ${pickList('f-grade', 'grade', GRADE_OPTIONS, d.grade || '', 'اختار الصف')}
    </div>
    <div class="sa-control">
      <label class="sa-label" for="f-school">المدرسة</label>
      <input class="sa-field" id="f-school" data-field="school" value="${esc(d.school || '')}">
    </div>
    <div class="sa-control">
      <label class="sa-label" for="f-address">العنوان</label>
      <input class="sa-field" id="f-address" data-field="address" value="${esc(d.address || '')}">
    </div>
    <div class="sa-control">
      <label class="sa-label" for="f-floor">الدور</label>
      ${pickList('f-floor', 'floor', FLOOR_OPTIONS, d.floor || '', 'اختار الدور')}
    </div>
    <div class="sa-control">
      <label class="sa-label" for="f-guardianName">اسم ولي الأمر (اختياري)</label>
      <input class="sa-field" id="f-guardianName" data-field="guardianName" value="${esc(d.guardianName || '')}">
      <label class="sa-label" for="f-guardianRelation">صلة القرابة</label>
      ${pickList('f-guardianRelation', 'guardianRelation', RELATION_OPTIONS, d.guardianRelation || '', 'أب / أم')}
      <label class="sa-label" for="f-guardianPhone">رقم ولي الأمر (اختياري)</label>
      <input class="sa-field" id="f-guardianPhone" data-field="guardianPhone" type="tel" inputmode="tel" dir="ltr" value="${esc(d.guardianPhone || '')}">
      <div class="sa-actions"><button type="button" class="sa-btn is-secondary is-compact" data-act="pick-contact">اختار من الأرقام</button></div>
      <p class="sa-hint" id="pick-note"></p>
    </div>
    <div class="sa-control">
      <span class="sa-label">المواعيد</span>
      ${choiceGroup('perWeek', [{ value: '1', label: 'ميعاد واحد' }, { value: '2', label: 'ميعادين' }], d.perWeek || '1')}
      <span class="sa-label">${d.perWeek === '2' ? 'الميعاد الأول' : 'اليوم'}</span>
      ${dayPills('day', d.day || '')}
      <label class="sa-label" for="f-time">الساعة</label>
      <input class="sa-field" id="f-time" data-field="time" type="time" value="${esc(d.time || '')}">
      ${d.perWeek === '2' ? `<span class="sa-label">الميعاد التاني</span>
        ${dayPills('day2', d.day2 || '')}
        <label class="sa-label" for="f-time2">الساعة</label>
        <input class="sa-field" id="f-time2" data-field="time2" type="time" value="${esc(d.time2 || '')}">` : ''}
      <p class="sa-hint">اختار اليوم، وتقدر تسيبه فاضي.</p>
    </div>
    <div class="sa-control">
      <label class="sa-label" for="f-payEvery">بيحاسبني كل كام حصة (من 1 لـ 20)</label>
      <input class="sa-field" id="f-payEvery" data-field="payEvery" type="number" inputmode="numeric" value="${esc(d.payEvery || '1')}">
      <p class="sa-hint">بيدفع كل كام حصة، والتطبيق بيحسب فاضل كام حصة على الدفعة الجاية.</p>
    </div>
    ${ui.error ? `<p class="sa-error">${esc(ui.error)}</p>` : ''}
    <div class="sa-actions">
      <button class="sa-btn" data-act="save-student">أضف الطالب</button>
    </div>
  </div>`;
}

function editStudentForm(student) {
    const d = ui.draft;
    return `<div class="sa-form sa-form-inset">
    <div class="sa-control"><label class="sa-label" for="e-name">الاسم</label>
      <input class="sa-field" id="e-name" data-field="name" value="${esc(d.name != null ? d.name : student.name)}"></div>
    <div class="sa-control"><label class="sa-label" for="e-price">سعر الحصة (${CURRENCY})</label>
      <input class="sa-field" id="e-price" data-field="price" type="number" inputmode="decimal" value="${esc(d.price != null ? d.price : student.price)}"></div>
    <div class="sa-control"><span class="sa-label">نوع الحصة</span>
      ${choiceGroup('type', [{ value: 'onsite', label: 'حضوري' }, { value: 'online', label: 'أون لاين' }], d.type || student.type)}</div>
    <div class="sa-control"><label class="sa-label" for="e-grade">الصف</label>
      ${pickList('e-grade', 'grade', GRADE_OPTIONS, d.grade != null ? d.grade : student.grade, 'اختار الصف')}</div>
    <div class="sa-control"><label class="sa-label" for="e-school">المدرسة</label>
      <input class="sa-field" id="e-school" data-field="school" value="${esc(d.school != null ? d.school : student.school)}"></div>
    <div class="sa-control"><label class="sa-label" for="e-address">العنوان</label>
      <input class="sa-field" id="e-address" data-field="address" value="${esc(d.address != null ? d.address : student.address)}"></div>
    <div class="sa-control"><label class="sa-label" for="e-floor">الدور</label>
      ${pickList('e-floor', 'floor', FLOOR_OPTIONS, d.floor != null ? d.floor : student.floor, 'اختار الدور')}</div>
    <div class="sa-control"><label class="sa-label" for="e-guardianName">اسم ولي الأمر</label>
      <input class="sa-field" id="e-guardianName" data-field="guardianName" value="${esc(d.guardianName != null ? d.guardianName : student.guardianName)}">
      <label class="sa-label" for="e-guardianRelation">صلة القرابة</label>
      ${pickList('e-guardianRelation', 'guardianRelation', RELATION_OPTIONS, d.guardianRelation != null ? d.guardianRelation : student.guardianRelation, 'أب / أم')}
      <label class="sa-label" for="e-guardianPhone">رقم ولي الأمر</label>
      <input class="sa-field" id="e-guardianPhone" data-field="guardianPhone" type="tel" inputmode="tel" dir="ltr" value="${esc(d.guardianPhone != null ? d.guardianPhone : student.guardianPhone)}"></div>
    <div class="sa-control"><span class="sa-label">المواعيد</span>
      ${choiceGroup('perWeek', [{ value: '1', label: 'ميعاد واحد' }, { value: '2', label: 'ميعادين' }], String(d.perWeek || student.perWeek))}
      <span class="sa-label">${(d.perWeek || String(student.perWeek)) === '2' ? 'الميعاد الأول' : 'اليوم'}</span>
      ${dayPills('day', d.day != null ? d.day : student.day)}
      <label class="sa-label" for="e-time">الساعة</label>
      <input class="sa-field" id="e-time" data-field="time" type="time" value="${esc(d.time != null ? d.time : student.time)}">
      ${(d.perWeek || String(student.perWeek)) === '2' ? `<span class="sa-label">الميعاد التاني</span>
        ${dayPills('day2', d.day2 != null ? d.day2 : student.day2)}
        <label class="sa-label" for="e-time2">الساعة</label>
        <input class="sa-field" id="e-time2" data-field="time2" type="time" value="${esc(d.time2 != null ? d.time2 : student.time2)}">` : ''}
    </div>
    <div class="sa-control"><label class="sa-label" for="e-payEvery">بيحاسبني كل كام حصة (من 1 لـ 20)</label>
      <input class="sa-field" id="e-payEvery" data-field="payEvery" type="number" inputmode="numeric" value="${esc(d.payEvery != null ? d.payEvery : student.payEvery)}"></div>
    ${ui.error ? `<p class="sa-error">${esc(ui.error)}</p>` : ''}
    <div class="sa-actions">
      <button class="sa-btn" data-act="save-edit-student" data-id="${student.id}">احفظ التعديل</button>
      <button class="sa-btn is-ghost" data-act="cancel-edit-student">إلغاء</button>
    </div>
  </div>`;
}

function sessionForm() {
    const d = ui.draft;
    const student = findStudent(ui.logStudent) || null;
    return `<div class="sa-form sa-form-inset" id="log-form">
    <div class="sa-control">
      <label class="sa-label" for="s-student">الطالب</label>
      <select class="sa-field" id="s-student" data-field="studentId">
        <option value="">اختار الطالب</option>
        ${db.students.map((entry) => `<option value="${entry.id}"${entry.id === (d.studentId || ui.logStudent) ? ' selected' : ''}>${esc(entry.name)}</option>`).join('')}
      </select>
    </div>
    <div class="sa-control">
      <label class="sa-label" for="s-date">التاريخ</label>
      <input class="sa-field" id="s-date" data-field="date" type="date" value="${esc(d.date || todayISO())}">
    </div>
    <div class="sa-control">
      <label class="sa-label" for="s-time">الساعة (اختياري)</label>
      <input class="sa-field" id="s-time" data-field="time" type="time" value="${esc(d.time || (student ? student.time : ''))}">
    </div>
    <div class="sa-control">
      <label class="sa-label" for="s-count">عدد الحصص</label>
      <input class="sa-field" id="s-count" data-field="count" type="number" inputmode="numeric" min="1" value="${esc(d.count || '1')}">
    </div>
    <div class="sa-control">
      <label class="sa-label" for="s-price">سعر الحصة (${CURRENCY})</label>
      <input class="sa-field" id="s-price" data-field="price" type="number" inputmode="decimal" value="${esc(d.price != null ? d.price : (student ? student.price : ''))}">
    </div>
    <div class="sa-control">
      <span class="sa-label">الدفع</span>
      ${choiceGroup('paid', [{ value: 'unpaid', label: 'لسه متدفعتش' }, { value: 'paid', label: 'مدفوع' }], d.paid || 'unpaid')}
    </div>
    <div class="sa-control">
      <label class="sa-label" for="s-details">اللي اتشرح في الحصة</label>
      <textarea class="sa-field" id="s-details" data-field="details" rows="3">${esc(d.details || '')}</textarea>
    </div>
    ${optionRow('memorize', d.memorize, MEMORIZE_OPTIONS)}
    ${optionRow('homework', d.homework, HOMEWORK_OPTIONS)}
    ${examField(d.exam, d.examTotal)}
    <div class="sa-control">
      <label class="sa-label" for="s-next">اللي جاي في الحصة اللي بعدها</label>
      <textarea class="sa-field" id="s-next" data-field="next" rows="3">${esc(d.next || '')}</textarea>
    </div>
    ${ui.error ? `<p class="sa-error">${esc(ui.error)}</p>` : ''}
    <div class="sa-actions">
      <button class="sa-btn" data-act="save-session">احفظ الحصة</button>
      <button class="sa-btn is-ghost" data-act="close-session">إغلاق</button>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Cards and panels                                                    */
/* ------------------------------------------------------------------ */

function evalSheet(session) {
    const student = findStudent(session.studentId);
    if (!student) return '';
    const v = ui.eval || {};
    const live = Object.assign({}, session, v);
    const text = ui.evalDraft == null ? guardianText(student, live) : ui.evalDraft;
    const scores = (field, value, options) => {
        const current = scoreLabel(value);
        const list = current && options.indexOf(current) === -1 ? [current].concat(options) : options;
        return `<div class="sa-control">
        <span class="sa-label">${field === 'memorize' ? 'الحفظ' : 'الواجب'}</span>
        <div class="sa-pills">${list.map((option) => `<button type="button" class="sa-pill${option === current ? ' is-on' : ''}" data-act="eval-score" data-field="${field}" data-value="${esc(option)}">${esc(option)}</button>`).join('')}</div>
      </div>`;
    };
    const totals = [10, 20, 30, 50].map((n) => `<button type="button" class="sa-score${Number(v.examTotal || 10) === n ? ' is-on' : ''}" data-act="eval-total" data-value="${n}">${n}</button>`).join('');
    return `<div class="sa-form sa-form-inset" id="eval-sheet">
      <div class="sa-card-top">
        <span class="sa-name">${esc('قيّم وابعت · ' + student.name)}</span>
        <span class="sa-meta">${esc(relDate(session.date))}${session.time ? ' · ' + esc(fmtTime(session.time)) : ''}</span>
      </div>
      ${scores('memorize', v.memorize, MEMORIZE_OPTIONS)}
      ${scores('homework', v.homework, HOMEWORK_OPTIONS)}
      <div class="sa-control">
        <label class="sa-label" for="eval-exam">درجة الامتحان (اختياري)</label>
        <input class="sa-field" id="eval-exam" data-eval="exam" type="number" inputmode="numeric" min="0" value="${v.exam ? esc(v.exam) : ''}" placeholder="سيبه فاضي لو مفيش امتحان">
        <span class="sa-label">الامتحان من كام؟</span>
        <div class="sa-scores">${totals}</div>
      </div>
      <div class="sa-control">
        <label class="sa-label" for="eval-details">ما تم شرحه</label>
        <textarea class="sa-field" id="eval-details" data-eval="details" rows="3">${esc(v.details || '')}</textarea>
      </div>
      <div class="sa-control">
        <label class="sa-label" for="eval-next">الواجب</label>
        <textarea class="sa-field" id="eval-next" data-eval="next" rows="3">${esc(v.next || '')}</textarea>
      </div>
      <div class="sa-actions">
        <button class="sa-btn is-compact" data-act="save-eval-sheet">احفظ التقييم</button>
        ${ui.evalNote ? `<span class="sa-ok">${esc(ui.evalNote)}</span>` : ''}
      </div>
      <div class="sa-control">
        <label class="sa-label" for="eval-msg">الرسالة اللي هتتبعت</label>
        <textarea class="sa-field" id="eval-msg" rows="14" maxlength="1200">${esc(text)}</textarea>
      </div>
      <div class="sa-actions">
        <a class="sa-wa" id="eval-wa" href="${esc(waHref(student.guardianPhone, text))}" target="_blank" rel="noopener noreferrer" data-act="save-eval-sheet">افتح واتساب</a>
        <button class="sa-btn is-ghost is-compact" data-act="copy-eval-msg">انسخ</button>
        <button class="sa-btn is-ghost is-compact" data-act="close-eval-sheet">إغلاق</button>
      </div>
    </div>`;
}

function evalButton(session) {
    if (!session) return '';
    const student = findStudent(session.studentId);
    if (!student || !student.guardianPhone) return '';
    const open = ui.evalSession === session.id;
    return `<div class="sa-actions"><button class="sa-btn is-compact${open ? ' is-on' : ''}" data-act="open-eval" data-id="${session.id}">${open ? 'اقفل' : 'قيّم وابعت لولي الأمر'}</button></div>`;
}

function sessionCard(session, editable) {
    const name = studentName(db.students, session.studentId);
    const editing = ui.editingSession === session.id;
    const badges = [];
    if (session.memorize) badges.push(`الحفظ ${scoreLabel(session.memorize)}`);
    if (session.homework) badges.push(`الواجب ${scoreLabel(session.homework)}`);
    if (session.exam) badges.push(`الامتحان ${session.exam}/${session.examTotal || 10}`);
    const confirming = ui.deleteSession === session.id;
    return `<div class="sa-card">
    <div class="sa-card-top">
      <span class="sa-name">${esc(name)}</span>
      <span class="sa-amount ${session.paid ? 'is-paid' : 'is-due'}">${money(amountOf(session))}</span>
    </div>
    <div class="sa-meta">${esc(relDate(session.date))}${session.time ? ` · ${esc(fmtTime(session.time))}` : ''}${session.count > 1 ? ` · ${esc(sessionsWord(session.count))}` : ''}</div>
    <div class="sa-badges">
      <span class="sa-badge ${session.paid ? 'is-paid' : 'is-unpaid'}">${session.paid ? 'مدفوع' : 'لسه متدفعتش'}</span>
      ${session.cancelled ? '<span class="sa-badge is-unpaid">ملغاة</span>' : ''}
    </div>
    ${badges.length ? `<div class="sa-badges">${badges.map((text) => `<span class="sa-badge is-teal">${esc(text)}</span>`).join('')}</div>` : ''}
    ${session.details ? `<div class="sa-text"><span class="sa-text-label">اللي اتشرح: </span>${esc(session.details)}</div>` : ''}
    ${session.next ? `<div class="sa-text"><span class="sa-text-label">اللي جاي: </span>${esc(session.next)}</div>` : ''}
    ${editing ? `<div class="sa-form sa-form-inset" id="edit-${session.id}">
      <div class="sa-control">
        <label class="sa-label" for="ed-details-${session.id}">اللي اتشرح في الحصة</label>
        <textarea class="sa-field" id="ed-details-${session.id}" data-field="details" rows="3">${esc(session.details)}</textarea>
      </div>
      ${optionRow('memorize', session.memorize, MEMORIZE_OPTIONS)}
      ${optionRow('homework', session.homework, HOMEWORK_OPTIONS)}
      ${examField(session.exam, session.examTotal)}
      <div class="sa-control">
        <label class="sa-label" for="ed-next-${session.id}">اللي جاي في الحصة اللي بعدها</label>
        <textarea class="sa-field" id="ed-next-${session.id}" data-field="next" rows="3">${esc(session.next)}</textarea>
      </div>
      <div class="sa-actions">
        <button class="sa-btn is-compact" data-act="save-eval" data-id="${session.id}">احفظ التقييم</button>
        <button class="sa-btn is-ghost is-compact" data-act="close-eval">إلغاء</button>
      </div>
    </div>` : ''}
    ${evalButton(session)}
    ${ui.evalSession === session.id ? evalSheet(session) : ''}
    ${editable ? `<div class="sa-actions">
      <button class="sa-btn is-secondary is-compact${session.paid ? ' is-on' : ''}" data-act="toggle-paid" data-id="${session.id}">${session.paid ? 'مدفوع' : 'علّم كمدفوع'}</button>
      <button class="sa-btn is-ghost is-compact" data-act="toggle-eval" data-id="${session.id}">${editing ? 'اقفل' : 'قيّم'}</button>
      ${confirming
            ? `<button class="sa-btn is-secondary is-compact" data-act="delete-session" data-id="${session.id}">متأكد؟ امسح</button>
               <button class="sa-btn is-ghost is-compact" data-act="cancel-delete-session">إلغاء</button>`
            : `<button class="sa-btn is-ghost is-compact" data-act="ask-delete-session" data-id="${session.id}">حذف</button>`}
    </div>` : ''}
  </div>`;
}

function guardianLine(student) {
    const parts = [];
    if (student.guardianName) parts.push(student.guardianName);
    if (student.guardianRelation) parts.push(`(${student.guardianRelation})`);
    if (student.guardianPhone) parts.push(student.guardianPhone);
    return parts.join(' · ');
}

function guardianPanel(student, covered) {
    const open = ui.msgStudent === student.id;
    if (!open) {
        return `<div class="sa-actions"><button class="sa-btn is-secondary" data-act="open-msg" data-id="${student.id}">رسالة لولي الأمر</button></div>`;
    }
    const text = guardianText(student, covered);
    return `<div class="sa-form sa-form-inset">
    <label class="sa-label" for="msg-text">عدّل الرسالة زي ما تحب</label>
    <textarea class="sa-field" id="msg-text" rows="18" maxlength="1200">${esc(text)}</textarea>
    <div class="sa-actions">
      <a class="sa-wa" id="msg-wa" href="${esc(waHref(student.guardianPhone, text))}" target="_blank" rel="noopener noreferrer">افتح واتساب</a>
      <button class="sa-btn is-ghost is-compact" data-act="copy-msg">انسخ الرسالة</button>
      <button class="sa-btn is-ghost is-compact" data-act="close-msg">إغلاق</button>
    </div>
    ${ui.copied ? `<p class="sa-ok">${esc(ui.copied)}</p>` : ''}
  </div>`;
}

function attendancePanel() {
    const today = todayISO();
    const back = new Date();
    back.setDate(back.getDate() - 1);
    const yesterday = isoOf(back);
    const date = ui.when === 'yesterday' ? yesterday : today;
    const dow = parseISO(date).getDay();
    const daySessions = db.sessions.filter((session) => session.date === date);
    const onToday = (student) => (student.day !== '' && Number(student.day) === dow)
        || (student.perWeek === 2 && student.day2 !== '' && Number(student.day2) === dow);
    const timeOf = (student) => (student.day !== '' && Number(student.day) === dow ? student.time : student.time2) || '';
    const byTime = (a, b) => {
        const ta = timeOf(a);
        const tb = timeOf(b);
        if (ta && tb && ta !== tb) return ta < tb ? -1 : 1;
        if (ta && !tb) return -1;
        if (!ta && tb) return 1;
        return a.name.localeCompare(b.name, 'ar');
    };
    const scheduled = db.students.filter(onToday).sort(byTime);
    const rest = db.students.filter((student) => !onToday(student)).sort(byTime);
    const stateOf = (studentId) => {
        const found = daySessions.find((session) => session.studentId === studentId);
        if (!found) return '';
        return found.cancelled ? 'cancelled' : 'confirmed';
    };
    const confirmed = daySessions.filter((session) => !session.cancelled);
    const cancelled = daySessions.filter((session) => session.cancelled);
    const confirmedTotal = confirmed.reduce((sum, session) => sum + amountOf(session), 0);

    const row = (student) => {
        const state = stateOf(student.id);
        const meta = [
            state === 'confirmed' ? 'خد الحصة' : state === 'cancelled' ? 'الحصة ملغاة' : [student.grade, student.school].filter(Boolean).join(' · '),
            timeOf(student) ? fmtTime(timeOf(student)) : '',
        ].filter(Boolean).join(' · ');
        return `<div class="sa-attend-row${state === 'confirmed' ? ' is-done' : state === 'cancelled' ? ' is-off' : ''}">
      <div class="sa-attend-head">
        <span class="sa-pick-name">${esc(student.name)}</span>
        <span class="sa-meta">${esc(meta)}</span>
        <span class="sa-pick-amount">${money(student.price)}</span>
      </div>
      <div class="sa-attend-actions">
        <button class="sa-btn is-compact ${state === 'confirmed' ? 'is-on' : 'is-secondary'}" data-act="mark" data-id="${student.id}" data-value="confirm">تأكيد</button>
        <button class="sa-btn is-compact ${state === 'cancelled' ? 'is-on' : 'is-ghost'}" data-act="mark" data-id="${student.id}" data-value="cancel">إلغاء</button>
      </div>
      ${state === 'confirmed' && student.guardianPhone ? evalButton(daySessions.find((session) => session.studentId === student.id)) : ''}
      ${ui.evalSession && daySessions.some((session) => session.id === ui.evalSession && session.studentId === student.id) ? evalSheet(daySessions.find((session) => session.id === ui.evalSession)) : ''}
    </div>`;
    };

    return `<div class="sa-attend">
    <span class="sa-label">حصص النهاردة · ${esc(fmtDate(date))}</span>
    <div class="sa-control">
      <span class="sa-label">بنسجل حصص أنهي يوم؟</span>
      ${choiceGroup('when', [{ value: 'today', label: 'النهاردة' }, { value: 'yesterday', label: 'امبارح' }], ui.when)}
    </div>
    <p class="sa-hint">تحت اسم كل طالب: «تأكيد» لو خد الحصة، أو «إلغاء» لو محصلتش. الحصة الملغاة مش بتتحسب في الفلوس ولا في عدد الحصص.</p>
    <div class="sa-picks">
      ${scheduled.length ? scheduled.map(row).join('') : '<p class="sa-empty">مفيش حد في جدول النهاردة.</p>'}
    </div>
    ${rest.length ? `<div class="sa-actions"><button class="sa-btn is-ghost is-compact" data-act="toggle-more">${ui.more ? 'اقفل الباقي' : 'ضيف طالب مش في جدول النهاردة'}</button></div>` : ''}
    ${ui.more ? `<div class="sa-picks">${rest.map(row).join('')}</div>` : ''}
    <div class="sa-attend-total">
      <span class="sa-meta">اتأكدت ${esc(sessionsWord(confirmed.length))} · اتلغت ${cancelled.length ? esc(sessionsWord(cancelled.length)) : 'ولا حصة'}</span>
      <span class="sa-amount">${money(confirmedTotal)}</span>
    </div>
    ${ui.note ? `<p class="sa-ok">${esc(ui.note)}</p>` : ''}
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Tabs                                                                */
/* ------------------------------------------------------------------ */

function studentsTab() {
    const sessions = activeSessions();
    if (ui.openStudent) {
        const student = findStudent(ui.openStudent);
        if (student) return studentDetail(student);
        ui.openStudent = null;
    }
    const search = ui.query.trim();
    const list = search
        ? db.students.filter((student) => [student.name, student.grade, student.school, student.address, student.floor]
            .some((value) => value && value.includes(search)))
        : db.students;

    const cards = list.map((student) => {
        const due = duesFor(sessions, student.id);
        const mine = sessions.filter((session) => session.studentId === student.id);
        const detail = [
            typeLabel(student.type),
            student.grade,
            student.school,
            mine.length ? sessionsWord(countOf(mine)) : 'مفيش حصص',
        ].filter(Boolean).join(' · ');
        const covered = mine.find((session) => session.details);
        const upcoming = mine.find((session) => session.next);
        return `<button type="button" class="sa-card-click" data-act="open-student" data-id="${student.id}">
      <span class="sa-card-top">
        <span class="sa-name">${esc(student.name)}</span>
        <span class="sa-amount ${due > 0 ? 'is-due' : 'is-paid'}">${due > 0 ? money(due) : 'دفع كامل'}</span>
      </span>
      <span class="sa-meta">${esc(detail)}</span>
      ${covered ? `<span class="sa-text"><span class="sa-text-label">اتشرح ${esc(fmtDate(covered.date))}: </span>${esc(covered.details)}</span>` : ''}
      ${upcoming ? `<span class="sa-text"><span class="sa-text-label">الحصة الجاية: </span>${esc(upcoming.next)}</span>` : ''}
    </button>`;
    }).join('');

    return groupBox('الطلبة', `
    ${db.students.length ? `<div class="sa-control">
      <label class="sa-label" for="search">دوّر بالاسم أو المدرسة أو المكان</label>
      <input class="sa-field" id="search" data-field="query" value="${esc(ui.query)}">
    </div>` : ''}
    ${list.length ? `<div class="sa-list">${cards}</div>`
            : `<p class="sa-empty">${db.students.length ? 'مفيش طالب بالاسم ده.' : 'لسه مفيش طلبة. ابدأ بإضافة طالب من فوق.'}</p>`}`);
}

function studentDetail(student) {
    const sessions = activeSessions();
    const all = db.sessions;
    const mine = sessions.filter((session) => session.studentId === student.id);
    const cancelledCount = all.filter((session) => session.cancelled && session.studentId === student.id).length;
    const sessionCount = countOf(mine);
    const total = sumOf(mine);
    const paid = mine.filter((session) => session.paid).reduce((sum, session) => sum + amountOf(session), 0);
    const due = total - paid;
    const unpaidSessions = mine.filter((session) => !session.paid).reduce((sum, session) => sum + (Number(session.count) || 0), 0);
    const payEvery = student.payEvery || 0;
    const untilPayment = payEvery > 0 ? payEvery - unpaidSessions : 0;
    const covered = latestCovered(mine, student.id);
    const lastMemorize = mine.find((session) => session.memorize);
    const lastHomework = mine.find((session) => session.homework);
    const lastExam = mine.find((session) => session.exam);
    const nextRequirement = mine.find((session) => session.next);

    const info = [
        { label: 'نوع الحصة', value: typeLabel(student.type) },
        { label: 'الصف', value: student.grade },
        { label: 'المدرسة', value: student.school },
        { label: 'العنوان', value: student.address },
        { label: 'الدور', value: student.floor },
        { label: 'ولي الأمر', value: guardianLine(student) },
        { label: 'المواعيد', value: appointmentsText(student.day, student.time, student.day2, student.time2, student.perWeek) },
    ];

    return `<button type="button" class="sa-back" data-act="back-students">‹ رجوع للطلبة</button>
  ${groupBox(student.name, facts([
        { label: 'سعر الحصة', value: money(student.price) },
        { label: 'حصص مسجلة', value: sessionsWord(sessionCount) },
        { label: 'إجمالي', value: money(total) },
        { label: 'دفع', value: money(paid) },
        { label: 'مستحق عليه', value: money(due) },
        ...(cancelledCount ? [{ label: 'حصص ملغاة', value: sessionsWord(cancelledCount) }] : []),
    ]) + (payEvery ? facts([
        { label: 'بيحاسب كل', value: sessionsWord(payEvery) },
        { label: 'مستني دفعة', value: unpaidSessions ? sessionsWord(unpaidSessions) : 'مفيش' },
        { label: 'فاضل على الدفعة', value: untilPayment > 0 ? sessionsWord(untilPayment) : 'وقت الحساب' },
    ]) : '') + (nextRequirement ? `<div class="sa-callout"><b>المطلوب في الحصة الجاية</b>${esc(nextRequirement.next)}</div>` : ''))}
  ${info.some((item) => item.value) ? groupBox('بياناته', facts(info)) : ''}
  ${groupBox('رسالة لولي الأمر', (lastMemorize || lastHomework || lastExam ? facts([
        { label: 'آخر حفظ', value: scoreLabel(lastMemorize && lastMemorize.memorize) },
        { label: 'آخر واجب', value: scoreLabel(lastHomework && lastHomework.homework) },
        ...(lastExam ? [{ label: 'آخر امتحان', value: `${lastExam.exam}/${lastExam.examTotal || 10}` }] : []),
    ]) : '') + (student.guardianPhone
        ? guardianPanel(student, covered)
        : '<p class="sa-hint">ضيف رقم ولي الأمر من «تعديل بياناته» عشان تقدر تبعتله رسالة جاهزة.</p>'))}
  ${groupBox('إدارة الطالب', `<div class="sa-actions">
      <button class="sa-btn" data-act="open-log" data-id="${student.id}">سجّل حصة</button>
      <button class="sa-btn is-secondary" data-act="toggle-edit-student" data-id="${student.id}">${ui.editStudent ? 'اقفل التعديل' : 'تعديل بياناته'}</button>
      ${ui.deleteStudent
            ? `<button class="sa-btn is-secondary" data-act="delete-student" data-id="${student.id}">متأكد؟ امسح الطالب وحصصه</button>
               <button class="sa-btn is-ghost" data-act="cancel-delete-student">إلغاء</button>`
            : `<button class="sa-btn is-ghost" data-act="ask-delete-student" data-id="${student.id}">حذف الطالب</button>`}
    </div>
    ${ui.editStudent ? editStudentForm(student) : ''}`)}
  ${groupBox('حصصه', mine.length
        ? `<div class="sa-list">${mine.map((session) => sessionCard(session, true)).join('')}</div>`
        : '<p class="sa-empty">مفيش حصص مسجلة للطالب ده لسه.</p>')}`;
}

function scheduleTab() {
    if (!db.students.length) return groupBox('الجدول', '<p class="sa-empty">لسه مفيش طلبة، فالجدول فاضي.</p>');
    const slots = [];
    db.students.forEach((student) => {
        if (student.day !== '') slots.push({ key: `${student.id}-1`, day: Number(student.day), time: student.time, student });
        if (student.perWeek === 2 && student.day2 !== '') slots.push({ key: `${student.id}-2`, day: Number(student.day2), time: student.time2, student });
    });
    const blocks = WEEK.map((day) => {
        const list = slots.filter((slot) => slot.day === day).sort((a, b) => ((a.time || '') < (b.time || '') ? -1 : 1));
        if (!list.length) return '';
        return `<div class="sa-day">
      <div class="sa-day-head"><span>${AR_DAYS[day]}</span></div>
      ${rowsList(list.map((slot) => ({
            name: slot.student.name,
            detail: [slot.time ? fmtTime(slot.time) : 'من غير وقت', typeLabel(slot.student.type)].join(' · '),
            value: slot.student.grade || '',
        })))}
    </div>`;
    }).join('');
    const unscheduled = db.students.filter((student) => student.day === '');
    return groupBox('الجدول', `${blocks || '<p class="sa-empty">مفيش مواعيد متسجلة. افتح الطالب من تاب الطلبة وحدّد اليوم والساعة.</p>'}
    ${unscheduled.length ? `<p class="sa-caption">من غير ميعاد: ${esc(unscheduled.map((student) => student.name).join('، '))}</p>` : ''}`);
}

function todayTab() {
    const sessions = activeSessions();
    const all = db.sessions;
    const today = todayISO();
    const weekStart = weekStartISO();
    const month = today.slice(0, 7);
    const todaySessions = sessions.filter((session) => session.date === today);
    const weekSessions = sessions.filter((session) => session.date >= weekStart && session.date <= today);
    const monthSessions = sessions.filter((session) => session.date.startsWith(month));
    const collected = todaySessions.filter((session) => session.paid).reduce((total, session) => total + amountOf(session), 0);
    const cancelledToday = all.filter((session) => session.cancelled && session.date === today);
    const cancelledWeek = all.filter((session) => session.cancelled && session.date >= weekStart && session.date <= today);
    const cancelledMonth = all.filter((session) => session.cancelled && session.date.startsWith(month));
    const weekRows = perStudent(weekSessions, db.students);
    const monthRows = perStudent(monthSessions, db.students);

    return groupBox('الإجمالي اليومي', `${attendancePanel()}
    ${facts([
        { label: 'إجمالي النهاردة', value: money(sumOf(todaySessions)) },
        { label: 'إجمالي الأسبوع', value: money(sumOf(weekSessions)) },
        { label: 'إجمالي الشهر', value: money(sumOf(monthSessions)) },
    ])}
    ${facts([
        { label: 'حصص النهاردة', value: sessionsWord(countOf(todaySessions)) },
        { label: 'حصص الأسبوع', value: sessionsWord(countOf(weekSessions)) },
        { label: 'حصص الشهر', value: sessionsWord(countOf(monthSessions)) },
    ])}
    <p class="sa-caption">محصل النهاردة: ${money(collected)}</p>
    <p class="sa-caption">اتلغت: النهاردة ${cancelledToday.length ? sessionsWord(cancelledToday.length) : 'ولا حصة'} · الأسبوع ${cancelledWeek.length ? sessionsWord(cancelledWeek.length) : 'ولا حصة'} · الشهر ${cancelledMonth.length ? sessionsWord(cancelledMonth.length) : 'ولا حصة'}</p>
    ${db.students.length ? `<div class="sa-actions"><button class="sa-btn" data-act="open-log" data-id="">سجّل حصة</button></div>` : ''}
    ${todaySessions.length
        ? `<div class="sa-list">${todaySessions.map((session) => sessionCard(session, true)).join('')}</div>`
        : '<p class="sa-empty">مفيش حصص مسجلة النهاردة.</p>'}
    ${cancelledToday.length ? `<div class="sa-day">
      <div class="sa-day-head"><span>حصص اتلغت النهاردة · ${esc(sessionsWord(cancelledToday.length))}</span></div>
      ${rowsList(cancelledToday.map((session) => ({ name: studentName(db.students, session.studentId), detail: 'ملغاة', value: relDate(session.date) })))}
    </div>` : ''}
    <div class="sa-day">
      <div class="sa-day-head"><span>الأسبوع ده · ${weekRows.length ? money(sumOf(weekSessions)) : 'مفيش حصص'}</span></div>
      ${weekRows.length ? rowsList(weekRows.map((row) => ({ name: row.name, value: money(row.amount) }))) : '<p class="sa-empty">مفيش حصص متسجلة الأسبوع ده.</p>'}
    </div>
    <div class="sa-day">
      <div class="sa-day-head"><span>الشهر ده · ${monthRows.length ? money(sumOf(monthSessions)) : 'مفيش حصص'}</span></div>
      ${monthRows.length ? rowsList(monthRows.map((row) => ({ name: row.name, value: money(row.amount) }))) : '<p class="sa-empty">مفيش حصص متسجلة الشهر ده.</p>'}
    </div>`);
}

function weekTab() {
    const sessions = activeSessions();
    const today = todayISO();
    const weekStart = weekStartISO();
    const weekSessions = sessions.filter((session) => session.date >= weekStart && session.date <= today);
    const count = countOf(weekSessions);
    const income = sumOf(weekSessions);
    const collected = weekSessions.filter((session) => session.paid).reduce((total, session) => total + amountOf(session), 0);
    const cancelled = db.sessions.filter((session) => session.cancelled && session.date >= weekStart && session.date <= today);
    const days = Array.from(new Set(weekSessions.map((session) => session.date)))
        .sort((a, b) => (a < b ? 1 : -1))
        .map((date) => {
            const list = weekSessions.filter((session) => session.date === date);
            return { date, count: countOf(list), income: sumOf(list) };
        });

    return groupBox('الإجمالي الأسبوعي', `${facts([
        { label: 'دخل الأسبوع', value: money(income) },
        { label: 'حصص الأسبوع', value: sessionsWord(count) },
        { label: 'محصل من الأسبوع', value: money(collected) },
        { label: 'حصص اتلغت', value: cancelled.length ? sessionsWord(cancelled.length) : 'ولا حصة' },
    ])}
    <p class="sa-caption">الدخل بالجنيه = عدد الحصص × سعر الحصة، سواء اتدفعت ولا لسه.</p>
    ${days.length
        ? rowsList(days.map((day) => ({ name: relDate(day.date), detail: sessionsWord(day.count), value: money(day.income) })))
        : '<p class="sa-empty">مفيش حصص مسجلة الأسبوع ده.</p>'}`);
}

function monthTab() {
    const sessions = activeSessions();
    const today = todayISO();
    const month = today.slice(0, 7);
    const monthSessions = sessions.filter((session) => session.date.startsWith(month));
    const count = countOf(monthSessions);
    const income = sumOf(monthSessions);
    const collected = monthSessions.filter((session) => session.paid).reduce((total, session) => total + amountOf(session), 0);
    const due = sessions.filter((session) => !session.paid).reduce((total, session) => total + amountOf(session), 0);
    const days = Array.from(new Set(monthSessions.map((session) => session.date)))
        .sort((a, b) => (a < b ? 1 : -1))
        .map((date) => {
            const list = monthSessions.filter((session) => session.date === date);
            return { date, count: countOf(list), income: sumOf(list) };
        });

    return groupBox('الإجمالي الشهري', `${facts([
        { label: 'دخل الشهر', value: money(income) },
        { label: 'حصص الشهر', value: sessionsWord(count) },
        { label: 'محصل من الشهر', value: money(collected) },
        { label: 'مستحق ليك كله', value: money(due) },
    ])}
    <p class="sa-caption">الدخل = عدد الحصص × سعر الحصة، سواء اتدفعت ولا لسه.</p>
    ${days.length
        ? rowsList(days.map((day) => ({ name: relDate(day.date), detail: sessionsWord(day.count), value: money(day.income) })))
        : '<p class="sa-empty">مفيش حصص مسجلة في الشهر ده.</p>'}`);
}

function backupSection() {
    return groupBox('النسخة الاحتياطية', `<p class="sa-hint">بياناتك محفوظة على الموبايل ده. نزّل نسخة احتياطية كل فترة، ولو غيّرت الموبايل أو مسحت بيانات المتصفح ترجّعها من الملف.</p>
    <div class="sa-actions">
      <button class="sa-btn is-secondary" data-act="export">نزّل نسخة احتياطية</button>
      <button class="sa-btn is-ghost" data-act="import-open">رجّع من ملف</button>
    </div>
    ${ui.backupOpen ? `<div class="sa-control">
      <label class="sa-label" for="import-file">اختار ملف النسخة الاحتياطية (JSON)</label>
      <input class="sa-field" id="import-file" type="file" accept="application/json,.json">
      <p class="sa-hint">الاسترجاع بيضيف الطلبة والحصص اللي في الملف، وبيحدّث اللي نفس الـ id.</p>
      <div class="sa-actions"><button class="sa-btn is-ghost is-compact" data-act="import-close">إغلاق</button></div>
    </div>` : ''}
    <div class="sa-control">
      <label class="sa-label" for="import-code">استيراد بكود</label>
      <textarea class="sa-field" id="import-code" rows="4" placeholder="الصق الكود هنا">${esc(ui.codeDraft || '')}</textarea>
      <div class="sa-actions">
        <button class="sa-btn is-secondary" data-act="paste-code">لصق</button>
        <button class="sa-btn is-teal" data-act="import-code">استيراد</button>
      </div>
      <p class="sa-hint">الكود طويل وبيمتلى لوحده. الصقه كله وبعدين دوس استيراد.</p>
    </div>
    ${ui.note ? `<p class="sa-ok">${esc(ui.note)}</p>` : ''}`);
}

/* ------------------------------------------------------------------ */
/* Render                                                              */
/* ------------------------------------------------------------------ */

function addStudentBlock() {
    return groupBox('إضافة طالب', `<div class="sa-actions">
      <button class="sa-btn ${ui.addOpen ? 'is-ghost' : 'is-secondary'} is-compact" data-act="toggle-add">${ui.addOpen ? 'طيّ الخانة' : 'افتح إضافة طالب'}</button>
    </div>
    ${ui.note ? `<p class="sa-ok">${esc(ui.note)}</p>` : ''}
    ${ui.addOpen ? addStudentForm() : ''}`);
}

function body() {
    const parts = [];
    if (ui.logOpen) parts.push(`<div id="log-anchor">${groupBox('سجّل حصة', sessionForm())}</div>`);

    const sessions = activeSessions();
    const today = todayISO();
    const month = today.slice(0, 7);
    const todayIncome = sumOf(sessions.filter((session) => session.date === today));
    const monthIncome = sumOf(sessions.filter((session) => session.date.startsWith(month)));
    const weekIncome = sumOf(sessions.filter((session) => session.date >= weekStartISO() && session.date <= today));
    const slotCount = db.students.reduce((total, student) => total + (student.day !== '' ? 1 : 0) + (student.perWeek === 2 && student.day2 !== '' ? 1 : 0), 0);
    const tabs = [
        { id: 'students', label: 'الطلبة', value: db.students.length ? `${db.students.length} طالب` : 'مفيش طلبة' },
        { id: 'schedule', label: 'الجدول', value: slotCount ? `${slotCount} ميعاد` : 'من غير مواعيد' },
        { id: 'today', label: 'الإجمالي اليومي', value: money(todayIncome) },
        { id: 'week', label: 'الإجمالي الأسبوعي', value: money(weekIncome) },
        { id: 'month', label: 'الإجمالي الشهري', value: money(monthIncome) },
    ];

    parts.push(installBanner());
    parts.push(`<div class="sa-tabs" role="tablist" aria-label="أقسام الدفتر">
      ${tabs.map((tab) => `<button type="button" role="tab" class="sa-tab${ui.tab === tab.id ? ' is-on' : ''}" aria-selected="${ui.tab === tab.id}" data-act="tab" data-id="${tab.id}">
        <span class="sa-tab-label">${esc(tab.label)}</span>
        <span class="sa-tab-value">${esc(tab.value)}</span>
      </button>`).join('')}
    </div>`);

    if (ui.tab === 'students') parts.push(addStudentBlock() + studentsTab());
    if (ui.tab === 'schedule') parts.push(scheduleTab());
    if (ui.tab === 'today') parts.push(todayTab());
    if (ui.tab === 'week') parts.push(weekTab());
    if (ui.tab === 'month') parts.push(monthTab());
    parts.push(backupSection());
    return parts.join('');
}

function render() {
    const focus = document.activeElement;
    const focusId = focus && focus.id ? focus.id : null;
    const caret = focus && typeof focus.selectionStart === 'number' ? focus.selectionStart : null;
    app.innerHTML = `${header()}${body()}<p class="sa-closing">الحصص والمدفوعات بتتحفظ على الموبايل ده، وبتفضل معاك على طول. اعمل نسخة احتياطية من تحت لو غيّرت الموبايل.</p>`;
    wire();
    if (focusId) {
        const next = document.getElementById(focusId);
        if (next) {
            next.focus();
            if (caret != null && typeof next.setSelectionRange === 'function') {
                try { next.setSelectionRange(caret, caret); } catch (error) { /* not a text field */ }
            }
        }
    }
}

function wire() {
    const sheet = document.getElementById('eval-sheet');
    if (sheet) {
        const session = db.sessions.find((entry) => entry.id === ui.evalSession);
        const student = session ? findStudent(session.studentId) : null;
        const box = document.getElementById('eval-msg');
        const link = document.getElementById('eval-wa');
        const sync = () => {
            if (!session || !student || !box || !link) return;
            if (ui.evalDraft == null) box.value = guardianText(student, Object.assign({}, session, ui.eval || {}));
            link.setAttribute('href', waHref(student.guardianPhone, box.value));
        };
        sheet.querySelectorAll('[data-eval]').forEach((input) => {
            input.addEventListener('input', () => {
                if (!ui.eval) return;
                ui.eval[input.dataset.eval] = input.value;
                ui.evalDraft = null;
                ui.evalNote = '';
                sync();
            });
        });
        if (box) {
            box.addEventListener('input', () => {
                ui.evalDraft = box.value;
                sync();
            });
            sync();
        }
    }
    const msg = document.getElementById('msg-text');
    const wa = document.getElementById('msg-wa');
    if (msg && wa) {
        const student = findStudent(ui.msgStudent);
        if (student) {
            const sync = () => { wa.setAttribute('href', waHref(student.guardianPhone, msg.value)); };
            msg.addEventListener('input', sync);
            sync();
        }
    }
    const file = document.getElementById('import-file');
    if (file) file.addEventListener('change', handleImportFile);
}

/* ------------------------------------------------------------------ */
/* Draft collection                                                    */
/* ------------------------------------------------------------------ */

function collectDraft() {
    document.querySelectorAll('[data-field]').forEach((input) => {
        if (input.type === 'hidden') return;
        if (input.tagName === 'SELECT') { ui.draft[input.dataset.field] = input.value; return; }
        ui.draft[input.dataset.field] = input.value;
    });
    document.querySelectorAll('input[type="hidden"][data-field]').forEach((input) => {
        if (input.value !== '') ui.draft[input.dataset.field] = input.value;
    });
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

async function persist() {
    await saveData();
}

function note(text) {
    ui.note = text;
    ui.error = '';
    render();
}

function markAttendance(studentId, cancel) {
    const today = todayISO();
    const back = new Date();
    back.setDate(back.getDate() - 1);
    const date = ui.when === 'yesterday' ? isoOf(back) : today;
    const dow = parseISO(date).getDay();
    const student = findStudent(studentId);
    if (!student) return;
    const existing = db.sessions.find((session) => session.studentId === studentId && session.date === date);
    if (existing) {
        if (existing.cancelled === cancel) {
            ui.note = cancel ? `حصة ${student.name} ملغاة خلاص.` : `حصة ${student.name} متأكدة خلاص.`;
            render();
            return;
        }
        existing.cancelled = cancel;
        persist();
        ui.note = cancel ? `اتلغت حصة ${student.name}.` : `اتأكدت حصة ${student.name}.`;
        render();
        return;
    }
    const time = student.day !== '' && Number(student.day) === dow ? student.time : student.time2;
    db.sessions.push(normalizeSession({
        id: uid(),
        studentId,
        date,
        time: time || '',
        count: 1,
        price: student.price || 0,
        details: '',
        next: '',
        paid: false,
        cancelled: cancel,
    }));
    persist();
    ui.note = cancel ? `اتلغت حصة ${student.name}.` : `اتأكدت حصة ${student.name}.`;
    render();
}

function openEvalSheet(sessionId) {
    const session = db.sessions.find((entry) => entry.id === sessionId);
    if (!session) return;
    ui.evalSession = sessionId;
    ui.eval = {
        memorize: session.memorize || '',
        homework: session.homework || '',
        exam: Number(session.exam) || 0,
        examTotal: Number(session.examTotal) || 10,
        details: session.details || '',
        next: session.next || '',
    };
    ui.evalNote = '';
    ui.evalDraft = null;
    render();
}

function saveEvalSheet(repaint) {
    const session = db.sessions.find((entry) => entry.id === ui.evalSession);
    if (!session || !ui.eval) return;
    session.memorize = ui.eval.memorize || '';
    session.homework = ui.eval.homework || '';
    session.exam = Number(ui.eval.exam) || 0;
    session.examTotal = Number(ui.eval.examTotal) || 10;
    session.details = String(ui.eval.details || '').trim();
    session.next = String(ui.eval.next || '').trim();
    persist();
    ui.evalNote = 'اتحفظ التقييم.';
    if (repaint !== false) render();
}

async function saveNewStudent() {
    collectDraft();
    const d = ui.draft;
    const name = String(d.name || '').trim();
    const price = Number(d.price);
    if (!name) { ui.error = 'اكتب اسم الطالب'; render(); return; }
    if (!price || price <= 0) { ui.error = 'اكتب سعر الحصة بالأرقام'; render(); return; }
    if (String(d.perWeek || '1') === '2' && !d.day2) { ui.error = 'اختار اليوم التاني'; render(); return; }
    db.students.push(normalizeStudent({
        id: uid(),
        name,
        price,
        type: d.type || 'onsite',
        grade: d.grade || '',
        school: d.school || '',
        address: d.address || '',
        floor: d.floor || '',
        guardianPhone: d.guardianPhone || '',
        guardianName: d.guardianName || '',
        day: d.day || '',
        time: d.time || '',
        perWeek: d.perWeek || '1',
        day2: d.perWeek === '2' ? (d.day2 || '') : '',
        time2: d.perWeek === '2' ? (d.time2 || '') : '',
        payEvery: d.payEvery || 1,
        startDate: todayISO(),
    }));
    db.students.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    ui.draft = {};
    ui.addOpen = false;
    await persist();
    note(`الطالب ${name} اتضاف.`);
}

async function saveEditStudent(studentId) {
    collectDraft();
    const d = ui.draft;
    const student = findStudent(studentId);
    if (!student) return;
    const name = String(d.name != null ? d.name : student.name).trim();
    const price = Number(d.price != null ? d.price : student.price);
    if (!name) { ui.error = 'اكتب اسم الطالب'; render(); return; }
    if (!price || price <= 0) { ui.error = 'اكتب سعر الحصة بالأرقام'; render(); return; }
    const perWeek = String(d.perWeek || student.perWeek) === '2' ? 2 : 1;
    Object.assign(student, {
        name,
        price,
        type: d.type || student.type,
        grade: (d.grade != null ? d.grade : student.grade).trim(),
        school: (d.school != null ? d.school : student.school).trim(),
        address: (d.address != null ? d.address : student.address).trim(),
        floor: (d.floor != null ? d.floor : student.floor).trim(),
        guardianPhone: (d.guardianPhone != null ? d.guardianPhone : student.guardianPhone).trim(),
        guardianName: (d.guardianName != null ? d.guardianName : student.guardianName || '').trim(),
        day: d.day != null ? d.day : student.day,
        time: d.time != null ? d.time : student.time,
        perWeek,
        day2: perWeek === 2 ? (d.day2 != null ? d.day2 : student.day2) : '',
        time2: perWeek === 2 ? (d.time2 != null ? d.time2 : student.time2) : '',
        payEvery: Math.min(20, Math.max(1, Math.floor(Number(d.payEvery != null ? d.payEvery : student.payEvery) || 1))),
    });
    db.students.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    ui.draft = {};
    ui.editStudent = false;
    await persist();
    note('بيانات الطالب اتعدلت.');
}

async function saveNewSession() {
    collectDraft();
    const d = ui.draft;
    const studentId = d.studentId || ui.logStudent;
    const student = findStudent(studentId);
    if (!student) { ui.error = 'اختار الطالب الأول'; render(); return; }
    const price = Number(d.price);
    if (!price || price <= 0) { ui.error = 'اكتب سعر الحصة بالأرقام'; render(); return; }
    db.sessions.push(normalizeSession({
        id: uid(),
        studentId,
        date: d.date || todayISO(),
        time: d.time || '',
        count: Math.max(1, Math.floor(Number(d.count) || 1)),
        price,
        details: d.details || '',
        memorize: d.memorize || '',
        homework: d.homework || '',
        exam: Number(d.exam) || 0,
        examTotal: Number(d.examTotal) || 10,
        next: d.next || '',
        paid: d.paid === 'paid',
        cancelled: false,
    }));
    db.sessions = sortSessions(db.sessions);
    const savedName = student.name;
    ui.draft = {};
    ui.logOpen = false;
    await persist();
    note(`الحصة اتحفظت لـ${savedName}.`);
}

async function saveEvaluation(sessionId) {
    const container = document.getElementById(`edit-${sessionId}`);
    const session = db.sessions.find((entry) => entry.id === sessionId);
    if (!container || !session) return;
    const read = (field) => {
        const el = container.querySelector(`[data-field="${field}"]`);
        return el ? el.value : '';
    };
    session.details = read('details').trim();
    session.memorize = read('memorize');
    session.homework = read('homework');
    session.exam = Number(read('exam')) || 0;
    session.examTotal = Number(read('examTotal')) || 10;
    session.next = read('next').trim();
    ui.editingSession = null;
    await persist();
    note('التقييم اتحفظ.');
}

async function togglePaid(sessionId) {
    const session = db.sessions.find((entry) => entry.id === sessionId);
    if (!session) return;
    session.paid = !session.paid;
    await persist();
    render();
}

async function deleteSession(sessionId) {
    db.sessions = db.sessions.filter((entry) => entry.id !== sessionId);
    ui.deleteSession = null;
    ui.editingSession = null;
    await persist();
    note('الحصة اتمسحت.');
}

async function deleteStudent(studentId) {
    db.students = db.students.filter((entry) => entry.id !== studentId);
    db.sessions = db.sessions.filter((entry) => entry.studentId !== studentId);
    ui.deleteStudent = false;
    ui.openStudent = null;
    await persist();
    note('الطالب وحصصه اتمسحوا.');
}

async function pickContact() {
    const target = document.getElementById('f-guardianPhone') || document.getElementById('e-guardianPhone');
    const nameTarget = document.getElementById('f-guardianName') || document.getElementById('e-guardianName');
    const noteEl = document.getElementById('pick-note');
    const contacts = navigator.contacts;
    if (!contacts || typeof contacts.select !== 'function') {
        if (noteEl) noteEl.textContent = 'المتصفح ده مش بيدعم اختيار الأرقام — اكتبه بنفسك.';
        return;
    }
    try {
        const picked = await contacts.select(['name', 'tel'], { multiple: false });
        if (picked && picked.length && picked[0].tel && picked[0].tel.length && target) {
            target.value = picked[0].tel[0];
            if (nameTarget && !nameTarget.value && picked[0].name && picked[0].name.length) nameTarget.value = picked[0].name[0];
            if (noteEl) noteEl.textContent = 'الاسم والرقم اتاخدوا من الأرقام.';
        } else if (noteEl) {
            noteEl.textContent = 'مفيش رقم اتاخد — تقدر تكتبه بنفسك.';
        }
    } catch (error) {
        if (noteEl) noteEl.textContent = 'مش قادر أفتح أرقام الموبايل من هنا — اكتبه بنفسك.';
    }
}

function exportBackup() {
    const payload = {
        app: 'yasmeen-students',
        version: 1,
        exportedAt: new Date().toISOString(),
        students: db.students,
        sessions: db.sessions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `yasmeen-students-backup-${todayISO()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    ui.note = 'النسخة الاحتياطية اتنزلت.';
    render();
}

function readFileNodes(parsed) {
    const root = parsed && parsed.data ? parsed.data : parsed;
    const nodes = root && root.nodes;
    if (!nodes) return null;
    const collect = (collectionId) => {
        const collection = nodes[collectionId];
        if (!collection || !Array.isArray(collection.children)) return [];
        return collection.children.map((id) => {
            const node = nodes[id];
            return node && node.props ? { id, ...node.props } : null;
        }).filter(Boolean);
    };
    return { students: collect('students'), sessions: collect('sessions') };
}

async function handleImportFile(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        await applyIncoming(parsed, 'الملف مش فيه بيانات طلبة أو حصص.');
    } catch (error) {
        ui.error = 'مش قادر أقرا الملف ده — لازم يكون ملف JSON من النسخة الاحتياطية.';
        render();
    }
}

async function applyIncoming(parsed, emptyMessage) {
    {
        let incoming = null;
        if (Array.isArray(parsed.students)) {
            incoming = { students: parsed.students, sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [] };
        } else {
            incoming = readFileNodes(parsed);
        }
        if (!incoming || (!incoming.students.length && !incoming.sessions.length)) {
            ui.error = emptyMessage;
            render();
            return;
        }
        let added = 0;
        incoming.students.forEach((raw) => {
            const student = normalizeStudent(raw);
            const existing = db.students.find((entry) => entry.id === student.id
                || (entry.name === student.name && entry.guardianPhone === student.guardianPhone && entry.price === student.price));
            if (existing) { Object.assign(existing, { ...student, id: existing.id }); return; }
            db.students.push(student);
            added += 1;
        });
        incoming.sessions.forEach((raw) => {
            const session = normalizeSession(raw);
            if (db.sessions.some((entry) => entry.id === session.id)) return;
            db.sessions.push(session);
        });
        db.students.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
        db.sessions = sortSessions(db.sessions);
        ui.backupOpen = false;
        await persist();
        note(`تم الاسترجاع: ${added} طالب جديد و${incoming.sessions.length} حصة.`);
    }
}

/* Code backup: gzip + base64 of the same JSON the file export writes */
async function encodeBackupCode(payload) {
    const json = JSON.stringify(payload);
    const bytes = new TextEncoder().encode(json);
    const gz = new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));
    const buf = new Uint8Array(await new Response(gz).arrayBuffer());
    let bin = '';
    buf.forEach((byte) => { bin += String.fromCharCode(byte); });
    return btoa(bin);
}

async function decodeBackupCode(code) {
    const clean = String(code || '').replace(/\s+/g, '');
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
    const text = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
    return JSON.parse(text);
}

async function pasteCode() {
    const box = document.getElementById('import-code');
    try {
        const text = await navigator.clipboard.readText();
        if (!text || !text.trim()) {
            ui.error = 'الحافظة فاضية — انسخ الكود من اللينك القديم الأول.';
            render();
            return;
        }
        ui.codeDraft = text.trim();
        ui.error = '';
        if (box) box.value = ui.codeDraft;
        note('الكود اتلزق. دوس «استيراد».');
    } catch (error) {
        ui.error = 'المتصفح مش سامحلي أقرا الحافظة. الصق بإيدك: دوس مطوّل جوه الخانة واختار «لصق».';
        render();
    }
}

async function importByCode() {
    const box = document.getElementById('import-code');
    const code = (box && box.value) || ui.codeDraft || '';
    ui.codeDraft = code;
    ui.error = '';
    if (!code.trim()) {
        ui.error = 'الصق الكود الأول.';
        render();
        return;
    }
    try {
        const parsed = await decodeBackupCode(code);
        await applyIncoming(parsed, 'الكود مش فيه بيانات طلبة أو حصص.');
    } catch (error) {
        ui.error = 'الكود مش مقروء — اتأكد إنك نسخته كله من أوله لآخره.';
        render();
    }
}

/* ------------------------------------------------------------------ */
/* Events                                                              */
/* ------------------------------------------------------------------ */

document.addEventListener('click', (event) => {
    const pick = event.target.closest('[data-pick]');
    if (pick) {
        const group = pick.closest('[data-choice]');
        if (group) {
            const field = group.dataset.choice;
            const value = pick.dataset.pick;
            group.querySelectorAll('[data-pick]').forEach((button) => button.classList.toggle('is-on', button === pick));
            const hidden = group.parentElement.querySelector(`input[type="hidden"][data-field="${field}"]`);
            if (hidden) hidden.value = value;
            if (field === 'when') { ui.when = value; render(); return; }
            if (field === 'perWeek') {
                collectDraft();
                ui.draft.perWeek = value;
                render();
                return;
            }
            ui.draft[field] = value;
        }
        return;
    }

    const target = event.target.closest('[data-act]');
    if (!target) return;
    const act = target.dataset.act;
    const id = target.dataset.id || '';

    switch (act) {
        case 'tab':
            collectDraft();
            ui.tab = id;
            ui.openStudent = null;
            ui.editingSession = null;
            ui.msgStudent = null;
            render();
            break;
        case 'toggle-add':
            collectDraft();
            ui.addOpen = !ui.addOpen;
            ui.error = '';
            render();
            break;
        case 'save-student':
            saveNewStudent();
            break;
        case 'open-student':
            ui.openStudent = id;
            ui.editStudent = false;
            ui.deleteStudent = false;
            ui.draft = {};
            render();
            break;
        case 'back-students':
            ui.openStudent = null;
            ui.editStudent = false;
            ui.deleteStudent = false;
            ui.draft = {};
            render();
            break;
        case 'toggle-edit-student':
            collectDraft();
            ui.editStudent = !ui.editStudent;
            ui.draft = {};
            ui.error = '';
            render();
            break;
        case 'cancel-edit-student':
            ui.editStudent = false;
            ui.draft = {};
            ui.error = '';
            render();
            break;
        case 'save-edit-student':
            saveEditStudent(id);
            break;
        case 'ask-delete-student':
            ui.deleteStudent = true;
            render();
            break;
        case 'cancel-delete-student':
            ui.deleteStudent = false;
            render();
            break;
        case 'delete-student':
            deleteStudent(id);
            break;
        case 'open-log':
            ui.logOpen = true;
            ui.logStudent = id;
            ui.draft = { studentId: id, date: todayISO() };
            ui.error = '';
            render();
            const anchor = document.getElementById('log-anchor');
            if (anchor) anchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
            break;
        case 'close-session':
            ui.logOpen = false;
            ui.draft = {};
            ui.error = '';
            render();
            break;
        case 'save-session':
            saveNewSession();
            break;
        case 'toggle-paid':
            togglePaid(id);
            break;
        case 'toggle-eval':
            ui.editingSession = ui.editingSession === id ? null : id;
            render();
            break;
        case 'close-eval':
            ui.editingSession = null;
            render();
            break;
        case 'save-eval':
            saveEvaluation(id);
            break;
        case 'ask-delete-session':
            ui.deleteSession = id;
            render();
            break;
        case 'cancel-delete-session':
            ui.deleteSession = null;
            render();
            break;
        case 'delete-session':
            deleteSession(id);
            break;
        case 'mark':
            markAttendance(id, target.dataset.value === 'cancel');
            break;
        case 'install-app':
            if (installPrompt) {
                const prompt = installPrompt;
                installPrompt = null;
                if (prompt.prompt) prompt.prompt();
                if (prompt.userChoice && prompt.userChoice.then) {
                    prompt.userChoice.then(() => { render(); }).catch(() => { render(); });
                } else {
                    render();
                }
            }
            break;
        case 'dismiss-install':
            ui.installDismissed = true;
            render();
            break;
        case 'toggle-more':
            ui.more = !ui.more;
            render();
            break;
        case 'open-eval':
            if (ui.evalSession === id) {
                ui.evalSession = null;
                ui.eval = null;
                ui.evalNote = '';
                ui.evalDraft = null;
                render();
                break;
            }
            openEvalSheet(id);
            break;
        case 'close-eval-sheet':
            ui.evalSession = null;
            ui.eval = null;
            ui.evalNote = '';
            ui.evalDraft = null;
            render();
            break;
        case 'eval-score':
            if (ui.eval) {
                ui.eval[target.dataset.field] = target.dataset.value || '';
                ui.evalNote = '';
                ui.evalDraft = null;
                render();
            }
            break;
        case 'eval-total':
            if (ui.eval) {
                ui.eval.examTotal = Number(target.dataset.value) || 10;
                ui.evalNote = '';
                ui.evalDraft = null;
                render();
            }
            break;
        case 'save-eval-sheet':
            saveEvalSheet();
            break;
        case 'copy-eval-msg': {
            const box = document.getElementById('eval-msg');
            if (!box) break;
            const done = () => { ui.evalNote = 'الرسالة اتنسخت.'; render(); };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(box.value).then(done).catch(() => { box.select(); });
            } else {
                box.select();
            }
            saveEvalSheet(false);
            break;
        }
        case 'open-msg':
            ui.msgStudent = id;
            ui.copied = '';
            render();
            break;
        case 'close-msg':
            ui.msgStudent = null;
            ui.copied = '';
            render();
            break;
        case 'copy-msg': {
            const textarea = document.getElementById('msg-text');
            if (!textarea) break;
            const done = () => { ui.copied = 'الرسالة اتنسخت.'; render(); };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(textarea.value).then(done).catch(() => {
                    textarea.select();
                    ui.copied = '';
                    render();
                });
            } else {
                textarea.select();
                ui.copied = '';
                render();
            }
            break;
        }
        case 'pick-contact':
            pickContact();
            break;
        case 'export':
            exportBackup();
            break;
        case 'import-code':
            importByCode();
            break;
        case 'paste-code':
            pasteCode();
            break;
        case 'import-open':
            ui.backupOpen = true;
            render();
            break;
        case 'import-close':
            ui.backupOpen = false;
            render();
            break;
        default:
            break;
    }
});

document.addEventListener('input', (event) => {
    const field = event.target.dataset ? event.target.dataset.field : null;
    if (!field) return;
    if (field === 'query') {
        ui.query = event.target.value;
        render();
        return;
    }
    ui.draft[field] = event.target.value;
});

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */

window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPrompt = event;
    render();
});

window.addEventListener('appinstalled', () => {
    installPrompt = null;
    ui.installDismissed = true;
    render();
});

render();

(async function boot() {
    const stored = await loadData();
    if (stored) {
        db.students = (stored.students || []).map(normalizeStudent).sort((a, b) => a.name.localeCompare(b.name, 'ar'));
        db.sessions = sortSessions((stored.sessions || []).map(normalizeSession));
    }
    render();

    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('sw.js').catch(() => {});
        });
    }
})();

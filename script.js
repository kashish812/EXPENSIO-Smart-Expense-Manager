'use strict';

const LEGACY_KEY = 'expensio_v1';
const PREF_KEY = 'expensio_prefs_';
const SNOW_KEY = 'expensio_snow_enabled';
const THEME_KEY = 'expensio_active_theme';
const AUTO_THEME_KEY = 'expensio_auto_theme';
const API_BASE_URL = '/api';

const INC = ['Salary', 'Freelancing', 'Business', 'Gift', 'Other'];

const EXP = [
    'Food', 'Shopping', 'Travel', 'Education',
    'Bills', 'Entertainment', 'Health', 'Other'
];

const ICONS = {
    Food: 'utensils',
    Shopping: 'bag-shopping',
    Travel: 'plane',
    Education: 'graduation-cap',
    Bills: 'file-invoice',
    Entertainment: 'film',
    Health: 'heart-pulse',
    Other: 'ellipsis',
    Salary: 'briefcase',
    Freelancing: 'laptop-code',
    Business: 'store',
    Gift: 'gift'
};

const CURS = {
    INR: '₹',
    USD: '$',
    EUR: '€',
    GBP: '£'
};

const VIEWS = {
    dashboard: ['Dashboard', 'gauge-high'],
    income: ['Income', 'arrow-trend-up'],
    expense: ['Expenses', 'arrow-trend-down'],
    history: ['Transactions', 'list'],
    budget: ['Budgets', 'bullseye'],
    analytics: ['Analytics', 'chart-pie'],
    goals: ['Savings Goals', 'piggy-bank'],
    insights: ['Smart Insights', 'lightbulb'],
    themes: ['Theme Center', 'palette'],
    settings: ['Settings', 'gear']
};

const SEASONAL_THEMES = [
    { id: 'new-year', month: 'January', name: 'New Year Celebration', icon: '✨', colors: ['#f5c451', '#8a5ad6'] },
    { id: 'valentines', month: 'February', name: "Valentine's Theme", icon: '💗', colors: ['#ff719a', '#9d315e'] },
    { id: 'holi', month: 'March', name: 'Holi Festival', icon: '🎨', colors: ['#ec4899', '#38bdf8'] },
    { id: 'spring', month: 'April', name: 'Spring Bloom', icon: '🌸', colors: ['#fb9cae', '#72b879'] },
    { id: 'summer', month: 'May', name: 'Summer Vibes', icon: '☀️', colors: ['#f6a342', '#f4d35e'] },
    { id: 'monsoon', month: 'June', name: 'Monsoon Magic', icon: '🌧️', colors: ['#4f8ebc', '#6b70b5'] },
    { id: 'starry', month: 'July', name: 'Starry Night', icon: '🌙', colors: ['#273b80', '#805acb'] },
    { id: 'independence', month: 'August', name: 'Independence Day', icon: '🇮🇳', colors: ['#f39242', '#258b65'] },
    { id: 'autumn', month: 'September', name: 'Autumn Leaves', icon: '🍂', colors: ['#d77a38', '#8b493d'] },
    { id: 'festive', month: 'October', name: 'Festive Lights', icon: '🪔', colors: ['#f3a53c', '#b64073'] },
    { id: 'golden', month: 'November', name: 'Golden Elegance', icon: '✨', colors: ['#d5aa48', '#805b32'] },
    { id: 'winter', month: 'December', name: 'Winter Wonderland', icon: '❄️', colors: ['#6bb9e8', '#7c6fd1'], available: true }
];

let activeSeasonalTheme = 'winter';
let autoSeasonalTheme = false;
try {
    const savedTheme = localStorage.getItem(THEME_KEY);
    activeSeasonalTheme = SEASONAL_THEMES.some(theme => theme.id === savedTheme && theme.available)
        ? savedTheme
        : 'winter';
    autoSeasonalTheme = localStorage.getItem(AUTO_THEME_KEY) === 'true';
} catch {
    // Theme Center remains usable when browser storage is unavailable.
}

const COLORS = [
    '#8b5cf6', '#6366f1', '#22c55e', '#f59e0b',
    '#ef4444', '#06b6d4', '#ec4899', '#94a3b8'
];

const $ = s => document.querySelector(s);

let snowEnabled = false;
try {
    snowEnabled = localStorage.getItem(SNOW_KEY) === 'true';
} catch {
    // Snow remains available for preview when browser storage is unavailable.
}
let snowPreviewUntil = 0;
let snowFrame = 0;
let snowflakes = [];
let snowCanvas = null;
let snowContext = null;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function initSnow() {
    snowCanvas = $('#snow-layer');
    if (!snowCanvas) return;
    snowContext = snowCanvas.getContext('2d');
    if (!snowContext) return;
    resizeSnow();
    window.addEventListener('resize', resizeSnow, { passive: true });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            cancelAnimationFrame(snowFrame);
            snowFrame = 0;
        } else {
            startSnow();
        }
    });
    reducedMotion.addEventListener?.('change', () => {
        if (reducedMotion.matches) stopSnow();
        else startSnow();
    });
    startSnow();
}

function resizeSnow() {
    if (!snowCanvas || !snowContext) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    snowCanvas.width = Math.round(window.innerWidth * ratio);
    snowCanvas.height = Math.round(window.innerHeight * ratio);
    snowContext.setTransform(ratio, 0, 0, ratio, 0, 0);
    snowflakes = Array.from({ length: window.innerWidth < 600 ? 32 : 58 }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        radius: 1.5 + Math.random() * 2.4,
        speed: 0.35 + Math.random() * 0.75,
        drift: -0.25 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2
    }));
}

function startSnow() {
    if (snowFrame || document.hidden || reducedMotion.matches || (!snowEnabled && Date.now() >= snowPreviewUntil)) return;
    const draw = () => {
        snowFrame = 0;
        if (document.hidden || reducedMotion.matches || (!snowEnabled && Date.now() >= snowPreviewUntil)) {
            snowContext?.clearRect(0, 0, window.innerWidth, window.innerHeight);
            return;
        }
        snowContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
        snowContext.fillStyle = document.body.dataset.theme === 'light'
            ? 'rgba(75, 86, 120, 0.62)'
            : 'rgba(255, 255, 255, 0.88)';
        for (const flake of snowflakes) {
            flake.phase += 0.01;
            flake.x += flake.drift + Math.sin(flake.phase) * 0.18;
            flake.y += flake.speed;
            if (flake.y > window.innerHeight + flake.radius) {
                flake.y = -flake.radius;
                flake.x = Math.random() * window.innerWidth;
            }
            if (flake.x < -4) flake.x = window.innerWidth + 4;
            if (flake.x > window.innerWidth + 4) flake.x = -4;
            snowContext.beginPath();
            snowContext.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
            snowContext.fill();
        }
        snowFrame = requestAnimationFrame(draw);
    };
    snowFrame = requestAnimationFrame(draw);
}

function stopSnow() {
    cancelAnimationFrame(snowFrame);
    snowFrame = 0;
    snowContext?.clearRect(0, 0, window.innerWidth, window.innerHeight);
}

function updateSnow() {
    if (snowEnabled) startSnow();
    else if (Date.now() >= snowPreviewUntil) stopSnow();
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

const today = () => new Date().toLocaleDateString('en-CA');

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
}[c]));

let AUTH = { token: null, user: null };
let S = load();
let view = 'dashboard';

let F = {
    q: '',
    cat: '',
    date: '',
    sort: 'date-desc'
};

const charts = {};

function load(userId = '') {
    const data = {
        tx: [],
        budget: {
            monthly: 0,
            cats: {}
        },
        goals: [],
        cur: 'INR',
        theme: 'dark'
    };

    try {
        let stored = localStorage.getItem(LEGACY_KEY);
        if (userId) {
            stored = localStorage.getItem(PREF_KEY + userId);
            const legacyOwner = localStorage.getItem('expensio_legacy_owner');
            if (!stored && (!legacyOwner || legacyOwner === userId)) {
                stored = localStorage.getItem(LEGACY_KEY);
                if (stored) localStorage.setItem('expensio_legacy_owner', userId);
            }
        }
        Object.assign(data, JSON.parse(stored) || {});
        // Transaction records now come only from the signed-in user's API.
        data.tx = [];
        return data;
    } catch {
        return data;
    }
}

const save = () => {
    if (!AUTH.user) return;
    localStorage.setItem(PREF_KEY + AUTH.user.id, JSON.stringify({
        budget: S.budget,
        goals: S.goals,
        cur: S.cur,
        theme: S.theme
    }));
};

const transactionFromApi = t => ({
    id: t._id,
    type: t.type,
    amt: Number(t.amount),
    cat: t.category,
    date: String(t.date || today()).slice(0, 10),
    method: t.method || '',
    desc: t.note || t.title || t.category,
    title: t.title,
    person: t.person || ''
});

const transactionToApi = t => ({
    type: t.type,
    title: String(t.title || t.desc || t.cat || t.category || '').trim(),
    amount: Number(t.amt ?? t.amount),
    category: String(t.cat || t.category || '').trim(),
    person: t.person || '',
    method: t.method || '',
    date: t.date || today(),
    note: t.desc || t.note || ''
});

async function apiRequest(path, { method = 'GET', data, auth = true } = {}) {
    const headers = {};
    if (data !== undefined) headers['Content-Type'] = 'application/json';
    if (auth && AUTH.token) headers.Authorization = `Bearer ${AUTH.token}`;

    let response;
    try {
        response = await fetch(API_BASE_URL + path, {
            method,
            headers,
            body: data === undefined ? undefined : JSON.stringify(data)
        });
    } catch {
        throw new Error('Could not reach the EXPENSIO server. Check that it is running and the API URL is correct.');
    }

    let result = {};
    try {
        result = await response.json();
    } catch {
        // The API normally returns JSON; use a clear fallback for unexpected responses.
    }

    if (!response.ok) {
        if (response.status === 401 && auth && AUTH.token) {
            expireSession();
        }
        throw new Error(result.message || `Request failed (${response.status}).`);
    }

    return result;
}

async function loadTransactions() {
    const result = await apiRequest('/transactions/all');
    S.tx = result.transactions.map(transactionFromApi);
}

async function migrateLegacyTransactions() {
    if (localStorage.getItem('expensio_legacy_owner') !== AUTH.user.id) return;

    let legacy;
    try {
        legacy = JSON.parse(localStorage.getItem(LEGACY_KEY) || '{}');
    } catch {
        return;
    }

    if (!Array.isArray(legacy.tx) || !legacy.tx.length) return;

    const progressKey = `expensio_migration_${AUTH.user.id}`;
    let migrated = [];
    try {
        migrated = JSON.parse(localStorage.getItem(progressKey) || '[]');
    } catch {
        migrated = [];
    }
    const completed = new Set(migrated);

    for (let i = 0; i < legacy.tx.length; i++) {
        const transaction = legacy.tx[i];
        const oldId = String(transaction.id || i);
        if (completed.has(oldId)) continue;
        await apiRequest('/transactions/add', {
            method: 'POST',
            data: transactionToApi(transaction)
        });
        completed.add(oldId);
        localStorage.setItem(progressKey, JSON.stringify([...completed]));
    }

    delete legacy.tx;
    localStorage.setItem(LEGACY_KEY, JSON.stringify(legacy));
    localStorage.removeItem(progressKey);
    toast('Saved browser transactions were moved to your account.');
}

function setAuthTab(tab) {
    const login = tab === 'login';
    $('#login-form').hidden = !login;
    $('#register-form').hidden = login;
    document.querySelectorAll('[data-auth-tab]').forEach(button => {
        button.classList.toggle('active', button.dataset.authTab === tab);
    });
    $('#login-error').textContent = '';
    $('#register-error').textContent = '';
}

function showAuth(message = '') {
    document.body.classList.add('auth-mode');
    document.body.dataset.theme = S.theme;
    $('#auth-screen').hidden = false;
    if (message) {
        $('#login-error').textContent = message;
        $('#register-error').textContent = message;
    }
}

function showApp() {
    document.body.classList.remove('auth-mode');
    $('#auth-screen').hidden = true;
    $('#user-label').textContent = AUTH.user?.name || '';
}

function expireSession() {
    AUTH = { token: null, user: null };
    S = load();
    showAuth('Your session expired. Please sign in again.');
    toast('Your session expired. Please sign in again.', 'warn');
}

function logout() {
    AUTH = { token: null, user: null };
    S = load();
    setAuthTab('login');
    showAuth('You have been logged out.');
    toast('Logged out');
}

async function submitAuth(event, mode) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const errorElement = $(`#${mode}-error`);
    const button = formElement.querySelector('[type="submit"]');
    const originalText = button.textContent;
    button.disabled = true;
    button.textContent = mode === 'login' ? 'Signing in…' : 'Creating account…';
    errorElement.textContent = '';

    try {
        const data = Object.fromEntries(new FormData(formElement));
        const result = await apiRequest(`/auth/${mode}`, {
            method: 'POST',
            data,
            auth: false
        });

        AUTH = { token: result.token, user: result.user };
        S = load(AUTH.user.id);
        save();
        showApp();
        $('#view').innerHTML = '<div class="loading-state"><i class="fa-solid fa-spinner fa-spin"></i> Loading your transactions…</div>';

        try {
            await migrateLegacyTransactions();
        } catch (error) {
            toast('Some saved browser transactions could not be moved: ' + error.message, 'error');
        }

        try {
            await loadTransactions();
            render();
            toast(mode === 'login' ? 'Welcome back' : 'Account created');
        } catch (error) {
            if (AUTH.token) {
                $('#view').innerHTML = `<div class="glass"><p>${esc(error.message)}</p><button class="btn pri" data-act="reload">Try again</button></div>`;
            }
        }
    } catch (error) {
        errorElement.textContent = error.message;
    } finally {
        button.disabled = false;
        button.textContent = originalText;
    }
}

document.querySelectorAll('[data-auth-tab]').forEach(button => {
    button.addEventListener('click', () => setAuthTab(button.dataset.authTab));
});
$('#login-form').addEventListener('submit', event => submitAuth(event, 'login'));
$('#register-form').addEventListener('submit', event => submitAuth(event, 'register'));

const money = n => {
    return (n < 0 ? '-' : '') +
        CURS[S.cur] +
        Math.abs(n).toLocaleString(
            S.cur === 'INR' ? 'en-IN' : 'en-US',
            { maximumFractionDigits: 2 }
        );
};

const mKey = (d = new Date()) => {
    return d.getFullYear() + '-' +
        String(d.getMonth() + 1).padStart(2, '0');
};

const lastMonths = n => {
    return Array.from({ length: n }, (_, i) =>
        mKey(new Date(
            new Date().getFullYear(),
            new Date().getMonth() - (n - 1 - i),
            1
        ))
    );
};

const prevMonth = () => lastMonths(2)[0];

const sum = (type, fn = () => true) => {
    return S.tx
        .filter(t => t.type === type && fn(t))
        .reduce((a, t) => a + t.amt, 0);
};

const inMonth = m => t => t.date.slice(0, 7) === m;

const byCat = m => {
    const data = {};

    S.tx
        .filter(t =>
            t.type === 'expense' &&
            (!m || t.date.slice(0, 7) === m)
        )
        .forEach(t => {
            data[t.cat] = (data[t.cat] || 0) + t.amt;
        });

    return data;
};

const topCat = m => {
    return Object.entries(byCat(m))
        .sort((a, b) => b[1] - a[1])[0];
};

const totals = () => {
    const i = sum('income');
    const e = sum('expense');

    return {
        i,
        e,
        bal: i - e,
        sav: i - e
    };
};

function toast(msg, type = '') {
    const t = document.createElement('div');

    t.className = 'toast ' + type;
    t.textContent = msg;

    $('#toasts').appendChild(t);

    setTimeout(() => t.remove(), 3200);
}

function modal(html) {
    $('#box').innerHTML = html;
    $('#modal').classList.remove('hidden');
}

const closeModal = () => {
    $('#modal').classList.add('hidden');
};

function confirmBox(msg, fn) {
    modal(`
        <h3>Are you sure?</h3>
        <p style="margin-bottom:16px">${esc(msg)}</p>

        <div class="acts">
            <button class="btn" data-act="close">Cancel</button>
            <button class="btn bad" id="yes">Yes, continue</button>
        </div>
    `);

    $('#yes').onclick = () => {
        closeModal();
        Promise.resolve().then(fn).catch(error => toast(error.message, 'error'));
    };
}

function form(title, fields, onSave) {

    const inp = f => {
        if (f.type === 'select') {
            return `
                <select name="${f.k}">
                    ${f.opts.map(o =>
                        `<option ${o === f.val ? 'selected' : ''}>${o}</option>`
                    ).join('')}
                </select>
            `;
        }

        return `
            <input
                name="${f.k}"
                type="${f.type || 'text'}"
                value="${esc(f.val ?? '')}"
                ${f.type === 'number' ? `step="0.01" min="${f.zero ? 0 : 1}"` : ''}
            >
        `;
    };

    modal(`
        <h3>${title}</h3>

        <form id="f" novalidate>
            ${fields.map(f => `
                <label>
                    ${f.label}
                    ${inp(f)}
                </label>
            `).join('')}

            <div class="err" id="err"></div>

            <div class="acts">
                <button type="button" class="btn" data-act="close">
                    Cancel
                </button>
                <button class="btn pri">Save</button>
            </div>
        </form>
    `);

    $('#f').onsubmit = async e => {
        e.preventDefault();

        const v = Object.fromEntries(new FormData(e.target));

        for (const f of fields) {

            if (f.type === 'number') {
                v[f.k] = parseFloat(v[f.k]);

                if (isNaN(v[f.k])) {
                    return $('#err').textContent =
                        f.label + ' must be a number.';
                }

                if (!(v[f.k] > 0) && !f.zero) {
                    return $('#err').textContent =
                        f.label + ' must be greater than 0.';
                }

            } else if (
                f.req !== false &&
                !String(v[f.k]).trim()
            ) {
                return $('#err').textContent =
                    f.label + ' is required.';
            }
        }

        const submitButton = e.submitter;
        const errorElement = $('#err');
        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = 'Saving…';
        }

        try {
            await onSave(v);
            closeModal();
        } catch (error) {
            errorElement.textContent = error.message || 'Could not save. Please try again.';
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = 'Save';
            }
        }
    };
}

function txForm(type, id) {

    const old = S.tx.find(t => t.id === id);

    const cats = type === 'income' ? INC : EXP;

    const fields = [
        {
            k: 'amt',
            label: 'Amount',
            type: 'number',
            val: old?.amt
        },
        {
            k: 'cat',
            label: type === 'income' ? 'Source' : 'Category',
            type: 'select',
            opts: cats,
            val: old?.cat
        },
        {
            k: 'date',
            label: 'Date',
            type: 'date',
            val: old?.date || today()
        },
        ...(type === 'expense' ? [{
            k: 'method',
            label: 'Payment method',
            type: 'select',
            opts: ['UPI', 'Cash', 'Card', 'Net Banking'],
            val: old?.method
        }] : []),
        {
            k: 'desc',
            label: 'Description',
            val: old?.desc,
            req: false
        }
    ];

    form((old ? 'Edit ' : 'Add ') + type, fields, async v => {
        const payload = transactionToApi({ type, ...v });
        if (old) {
            await apiRequest(`/transactions/${encodeURIComponent(id)}`, {
                method: 'PUT',
                data: payload
            });
        } else {
            await apiRequest('/transactions/add', {
                method: 'POST',
                data: payload
            });
        }

        await loadTransactions();
        render();
        toast(type[0].toUpperCase() + type.slice(1) + (old ? ' updated' : ' added'));

        if (type === 'expense') budgetAlert(v.cat);
    });
}

function budgetAlert(cat) {
    const cb = S.budget.cats[cat];
    const monthly = monthlyBudgetStatus();
    if (monthly) toast(monthly.message, monthly.over ? 'error' : 'warn');

    const spent = byCat(mKey())[cat] || 0;
    if (cb) {
        const percent = spent / cb * 100;
        if (percent >= 100) toast(`${cat} budget exceeded: ${percent.toFixed(0)}% used`, 'error');
        else if (percent >= 80) toast(`${cat} budget warning: ${percent.toFixed(0)}% used`, 'warn');
    }
}

function monthlyBudgetStatus() {
    const budget = Number(S.budget.monthly);
    if (!(budget > 0)) return null;

    const spent = sum('expense', inMonth(mKey()));
    const percent = spent / budget * 100;
    if (percent < 80) return null;

    const over = percent >= 100;
    return {
        over,
        message: over
            ? `Monthly budget exceeded: ${percent.toFixed(0)}% used`
            : `Monthly budget warning: ${percent.toFixed(0)}% used`
    };
}
function txRow(t, actions = true) {

    return `
        <div class="row">

            <div class="ico ${t.type}">
                <i class="fa-solid fa-${ICONS[t.cat] || 'circle'}"></i>
            </div>

            <div class="grow">
                <b>${esc(t.desc || t.cat)}</b>
                <small>
                    ${t.cat} • ${t.date}
                    ${t.method ? ' • ' + t.method : ''}
                </small>
            </div>

            <span class="${t.type}-t">
                ${t.type === 'income' ? '+' : '-'}${money(t.amt)}
            </span>

            ${actions ? `
                <button class="icon-btn" data-act="edit" data-id="${t.id}">
                    <i class="fa-solid fa-pen"></i>
                </button>

                <button class="icon-btn" data-act="del" data-id="${t.id}">
                    <i class="fa-solid fa-trash"></i>
                </button>
            ` : ''}

        </div>
    `;
}

const empty = (icon, msg) => `
    <div class="empty">
        <i class="fa-solid fa-${icon}"></i>
        ${msg}
    </div>
`;

const card = (h, body) => `
    <div class="glass">
        <h3>${h}</h3>
        ${body}
    </div>
`;

const stat = (l, v, c = '') => `
    <div class="stat ${c}">
        <small>${l}</small>
        <b>${money(v)}</b>
    </div>
`;

const progress = (spent, lim) => {

    const p = lim ? spent / lim * 100 : 0;

    return `
        <div class="bar ${p >= 100 ? 'over' : p >= 80 ? 'warn' : ''}">
            <i style="width:${Math.min(p, 100)}%"></i>
        </div>

        <small>
            ${money(spent)} of ${money(lim)}
            • ${p.toFixed(0)}%
            • ${lim - spent >= 0
                ? money(lim - spent) + ' left'
                : money(spent - lim) + ' over'}
        </small>
    `;
};

function chart(id, type, labels, datasets, opts = {}) {

    const el = document.getElementById(id);

    if (!el) return;

    charts[id]?.destroy();

    const styles = getComputedStyle(document.body);
    const col = styles.color;

    const grid = styles.getPropertyValue('--border').trim()
        || 'rgba(150,150,200,.15)';

    charts[id] = new Chart(el, {
        type,
        data: {
            labels,
            datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    labels: {
                        color: col
                    }
                }
            },

            scales: ['doughnut', 'pie'].includes(type)
                ? {}
                : {
                    x: {
                        ticks: { color: col },
                        grid: { color: grid }
                    },
                    y: {
                        ticks: { color: col },
                        grid: { color: grid }
                    }
                },

            ...opts
        }
    });
}

const cv = id => `
    <div class="cv">
        <canvas id="${id}"></canvas>
    </div>
`;

const R = {

    dashboard() {

        const t = totals();
        const m = mKey();

        const mi = sum('income', inMonth(m));
        const me = sum('expense', inMonth(m));
        const monthlyAlert = monthlyBudgetStatus();

        return `
            ${monthlyAlert ? `
                <div class="alert ${monthlyAlert.over ? 'over' : ''}" role="status">
                    <i class="fa-solid fa-triangle-exclamation"></i>
                    ${monthlyAlert.message}
                </div>
            ` : ''}

            <div class="grid g4">
                ${stat('Total Balance', t.bal, 'bal')}
                ${stat('Total Income', t.i)}
                ${stat('Total Expenses', t.e)}
                ${stat('Savings', t.sav)}
            </div>

            <div class="grid g2">
                ${card('Income vs Expense', cv('c1'))}
                ${card('Expense categories', cv('c2'))}
            </div>

            <div class="grid g2">

                ${card(
                    'Recent transactions',
                    S.tx.length
                        ? [...S.tx]
                            .sort((a, b) => b.date.localeCompare(a.date))
                            .slice(0, 5)
                            .map(x => txRow(x, false))
                            .join('')
                        : empty('receipt', 'No transactions yet. Add income or load demo data in Settings.')
                )}

                ${card('This month', `
                    <div class="row">
                        <span class="grow">Income</span>
                        <span class="income-t">${money(mi)}</span>
                    </div>

                    <div class="row">
                        <span class="grow">Expenses</span>
                        <span class="expense-t">${money(me)}</span>
                    </div>

                    <div class="row">
                        <span class="grow">Net saved</span>
                        <b>${money(mi - me)}</b>
                    </div>

                    <div class="row">
                        <span class="grow">Budget used</span>
                        <b>${S.budget.monthly
                            ? (me / S.budget.monthly * 100).toFixed(0) + '%'
                            : 'Not set'}</b>
                    </div>
                `)}

            </div>
        `;
    },

    income: () => listView('income'),

    expense: () => listView('expense'),

    history() {

        const cats = [...new Set([...INC, ...EXP])];

        return `
            <div class="glass">

                <div class="filters">

                    <input
                        id="fq"
                        placeholder="Search transactions"
                        value="${esc(F.q)}"
                    >

                    <select id="fc">
                        <option value="">All categories</option>
                        ${cats.map(c => `
                            <option ${c === F.cat ? 'selected' : ''}>${c}</option>
                        `).join('')}
                    </select>

                    <input
                        id="fd"
                        type="date"
                        value="${F.date}"
                    >

                    <select id="fs">
                        ${[
                            ['date-desc', 'Newest'],
                            ['date-asc', 'Oldest'],
                            ['amt-desc', 'Highest amount'],
                            ['amt-asc', 'Lowest amount']
                        ].map(([v, l]) => `
                            <option value="${v}" ${v === F.sort ? 'selected' : ''}>
                                ${l}
                            </option>
                        `).join('')}
                    </select>

                </div>

                <div id="hl"></div>
            </div>
        `;
    },

    budget() {

        const m = mKey();
        const sp = byCat(m);
        const ms = sum('expense', inMonth(m));
        const mb = S.budget.monthly;
        const warns = [];
        const monthly = monthlyBudgetStatus();
        if (monthly) warns.push([monthly.over, monthly.message]);
        EXP.forEach(c => {
            const b = S.budget.cats[c];

            if (b && (sp[c] || 0) >= b * 0.8) {
                warns.push([
                    (sp[c] || 0) >= b,
                    `${c} is at ${((sp[c] || 0) / b * 100).toFixed(0)}% of its budget`
                ]);
            }
        });

        return `
            ${warns.map(([o, w]) => `
                <div class="alert ${o ? 'over' : ''}">
                    <i class="fa-solid fa-triangle-exclamation"></i>
                    ${w}
                </div>
            `).join('')}

            <div class="grid g2">

                ${card('Monthly budget', `
                    ${mb
                        ? progress(ms, mb)
                        : empty('bullseye', 'No monthly budget set.')}

                    <div class="acts">
                        <button class="btn pri" data-act="setbudget">
                            Set monthly budget
                        </button>
                    </div>
                `)}

                ${card('Category budgets',
                    EXP.map(c => {

                        const b = S.budget.cats[c];

                        return `
                            <div class="row">

                                <div class="grow">
                                    <b>${c}</b>
                                    ${b
                                        ? progress(sp[c] || 0, b)
                                        : '<small>No budget set</small>'}
                                </div>

                                <button
                                    class="icon-btn"
                                    data-act="setbudget"
                                    data-id="${c}"
                                >
                                    <i class="fa-solid fa-pen"></i>
                                </button>

                            </div>
                        `;
                    }).join('')
                )}

            </div>
        `;
    },

    analytics() {

        const tc = topCat();
        const ms = lastMonths(2);

        const a = sum('expense', inMonth(ms[0]));
        const b = sum('expense', inMonth(ms[1]));

        return `
            <div class="grid g4">

                ${card('Highest category',
                    tc
                        ? `<b>${tc[0]}</b><br><small>${money(tc[1])} this month</small>`
                        : '—'
                )}

                ${card('Monthly comparison', `
                    <small>Last month ${money(a)}</small>
                    <br>
                    <b>This month ${money(b)}</b>
                `)}

            </div>

            <div class="grid g2">
                ${card('Monthly income vs expense', cv('a1'))}
                ${card('Category share', cv('a2'))}
                ${card('Weekly spending (last 7 days)', cv('a3'))}
                ${card('Savings trend', cv('a4'))}
            </div>
        `;
    },

    goals() {

        return `
            <div class="acts" style="margin-bottom:14px">
                <button class="btn pri" data-act="addgoal">
                    <i class="fa-solid fa-plus"></i>
                    New goal
                </button>
            </div>
        ` + (
            S.goals.length
                ? `
                    <div class="grid g2">
                        ${S.goals.map(g => card(
                            esc(g.name),
                            `
                                ${progress(g.saved, g.target).replace(
                                    / • \d+% • /,
                                    ' • ' +
                                    Math.min(g.saved / g.target * 100, 100).toFixed(0) +
                                    '% • '
                                )}

                                <div class="acts">
                                    <button class="btn" data-act="fund" data-id="${g.id}">
                                        Add money
                                    </button>

                                    <button class="icon-btn" data-act="editgoal" data-id="${g.id}">
                                        <i class="fa-solid fa-pen"></i>
                                    </button>

                                    <button class="icon-btn" data-act="delgoal" data-id="${g.id}">
                                        <i class="fa-solid fa-trash"></i>
                                    </button>
                                </div>
                            `
                        )).join('')}
                    </div>
                `
                : card('Goals', empty('piggy-bank', 'No goals yet. Create one to start saving.'))
        );
    },

    insights() {

        const [pm, cm] = lastMonths(2);

        const tc = topCat(cm);
        const pe = sum('expense', inMonth(pm));
        const ce = sum('expense', inMonth(cm));

        const day = new Date().getDate();
        const sp = byCat(cm);

        const pot = (
            (sp.Shopping || 0) +
            (sp.Entertainment || 0)
        ) * 0.2;

        const I = [];

        if (!S.tx.length) {
            return card('Insights', empty('lightbulb', 'Add some transactions to see insights.'));
        }

        if (tc) {
            I.push([
                'ranking-star',
                `Your highest spending category this month is ${tc[0]} (${money(tc[1])}).`
            ]);
        }

        if (pe) {

            const d = (ce - pe) / pe * 100;

            I.push([
                d > 0 ? 'arrow-trend-up' : 'arrow-trend-down',
                `Spending is ${Math.abs(d).toFixed(1)}% ${d > 0 ? 'higher' : 'lower'} than last month.`
            ]);

        } else {
            I.push([
                'circle-info',
                'No spending last month to compare with.'
            ]);
        }

        I.push([
            'calendar-day',
            `Your daily average spending this month is ${money(ce / day)}.`
        ]);

        I.push([
            'piggy-bank',
            `Cutting 20% from Shopping and Entertainment could save ${money(pot)} a month.`
        ]);

        const mb = S.budget.monthly;

        I.push([
            'bullseye',
            mb
                ? ce >= mb
                    ? `You have exceeded your monthly budget by ${money(ce - mb)}.`
                    : `You have used ${(ce / mb * 100).toFixed(0)}% of your monthly budget.`
                : 'Set a monthly budget to get budget warnings.'
        ]);

        return `
            <div class="grid g2">
                ${I.map(([i, t]) => `
                    <div class="glass row">
                        <div class="ico income">
                            <i class="fa-solid fa-${i}"></i>
                        </div>

                        <div class="grow">${t}</div>
                    </div>
                `).join('')}
            </div>
        `;
    },

    themes() {
        const active = SEASONAL_THEMES.find(theme => theme.id === activeSeasonalTheme) || SEASONAL_THEMES[11];
        return `
            <section class="theme-center-intro glass">
                <div>
                    <span class="theme-eyebrow">YOUR YEAR, IN COLOR</span>
                    <h2>Find your season.</h2>
                    <p>Seasonal looks for your money space, made to feel right all year.</p>
                </div>
                <div class="theme-current-chip"><span>${active.icon}</span><div><small>ACTIVE THEME</small><b>${active.name}</b></div></div>
            </section>

            <section class="theme-preferences glass">
                <div class="grow">
                    <b>Automatic monthly selection</b>
                    <small>Switch themes as the seasons change. Only available themes can be applied.</small>
                </div>
                <button class="btn theme-auto-toggle" data-act="autotheme" aria-pressed="${autoSeasonalTheme}">
                    <span class="theme-toggle-dot"></span> Auto ${autoSeasonalTheme ? 'ON' : 'OFF'}
                </button>
            </section>

            <div class="theme-section-heading">
                <div><span class="theme-eyebrow">THE COLLECTION</span><h2>Choose your atmosphere</h2></div>
                <small>12 seasons · new themes arriving soon</small>
            </div>
            <div class="seasonal-theme-grid">
                ${SEASONAL_THEMES.map(theme => `
                    <article class="seasonal-theme-card ${theme.available ? 'available' : 'coming-soon'} ${theme.id === activeSeasonalTheme ? 'selected' : ''}"
                        style="--theme-a:${theme.colors[0]};--theme-b:${theme.colors[1]}"
                        ${theme.available ? '' : 'aria-disabled="true"'}>
                        <div class="theme-preview-art"><span class="theme-orb orb-one"></span><span class="theme-orb orb-two"></span><span class="theme-spark">${theme.icon}</span>
                            ${theme.id === 'winter' ? '<span class="theme-snow-mini">✦　·　✧　·　✦</span>' : ''}
                        </div>
                        <div class="theme-card-copy">
                            <span class="theme-month">${theme.month.toUpperCase()}</span>
                            <h3>${theme.name}</h3>
                            <div class="theme-card-footer">
                                ${theme.available
                                    ? `<span class="theme-status active-status"><i class="fa-solid fa-check"></i> ${theme.id === activeSeasonalTheme ? 'Active theme' : 'Available'}</span>
                                       <button class="btn theme-select-btn" data-act="selecttheme" data-id="${theme.id}" ${theme.id === activeSeasonalTheme ? 'disabled' : ''}>${theme.id === activeSeasonalTheme ? 'Selected' : 'Select theme'}</button>`
                                    : '<span class="theme-status soon-status"><i class="fa-regular fa-clock"></i> Coming Soon</span>'}
                            </div>
                        </div>
                    </article>
                `).join('')}
            </div>
        `;
    },

    settings() {

        return `
            <div class="glass">

                <div class="row">
                    <span class="grow">
                        <b>Theme</b>
                        <small>Switch dark or light mode</small>
                    </span>
                    <button class="btn" data-act="theme">Switch theme</button>
                </div>

                <div class="row effect-controls">
                    <span class="grow">
                        <b>Winter Wonderland</b>
                        <small>Subtle snowfall across the app</small>
                    </span>
                    <button class="btn" data-act="snowtoggle" aria-pressed="${snowEnabled}">
                        Effects ${snowEnabled ? 'ON' : 'OFF'}
                    </button>
                    <button class="btn" data-act="snowpreview">Preview</button>
                </div>

                <div class="row">
                    <span class="grow"><b>Currency</b></span>

                    <select id="cur" style="width:120px;margin:0">
                        ${Object.keys(CURS).map(c => `
                            <option ${c === S.cur ? 'selected' : ''}>${c}</option>
                        `).join('')}
                    </select>
                </div>

                <div class="row">
                    <span class="grow">
                        <b>Export</b>
                        <small>Download transactions as CSV</small>
                    </span>
                    <button class="btn" data-act="csv">Export CSV</button>
                </div>

                <div class="row">
                    <span class="grow">
                        <b>Backup data</b>
                        <small>Copy all data as JSON</small>
                    </span>
                    <button class="btn" data-act="backup">Backup</button>
                </div>

                <div class="row">
                    <span class="grow">
                        <b>Restore data</b>
                        <small>Paste a backup to restore it</small>
                    </span>
                    <button class="btn" data-act="restore">Restore</button>
                </div>

                <div class="row">
                    <span class="grow">
                        <b>Demo data</b>
                        <small>Adds sample transactions</small>
                    </span>
                    <button class="btn" data-act="demo">Load demo</button>
                </div>

                <div class="row">
                    <span class="grow">
                        <b>Clear all data</b>
                        <small>Cannot be undone</small>
                    </span>
                    <button class="btn bad" data-act="clear">Clear data</button>
                </div>

            </div>
        `;
    }
};

function listView(type) {

    const l = S.tx
        .filter(t => t.type === type)
        .sort((a, b) => b.date.localeCompare(a.date));

    return `
        <div class="grid g4">
            ${stat('Total ' + (type === 'income' ? 'Income' : 'Expenses'), sum(type))}
            ${stat('Balance', totals().bal)}
        </div>
    ` + card(
        type === 'income' ? 'Income entries' : 'Expense entries',
        l.length
            ? l.map(x => txRow(x)).join('')
            : empty('inbox', `No ${type} yet. Use the Add button above.`)
    );
}

function filteredTx() {

    const q = F.q.toLowerCase();

    const l = S.tx.filter(t =>
        (!q || (t.desc + t.cat).toLowerCase().includes(q)) &&
        (!F.cat || t.cat === F.cat) &&
        (!F.date || t.date === F.date)
    );

    const [k, d] = F.sort.split('-');

    return l.sort((a, b) => {

        const result = k === 'amt'
            ? a.amt - b.amt
            : a.date.localeCompare(b.date);

        return result * (d === 'asc' ? 1 : -1);
    });
}

function drawHistory() {

    const l = filteredTx();
    const el = $('#hl');

    if (el) {
        el.innerHTML = l.length
            ? l.map(x => txRow(x)).join('')
            : empty('magnifying-glass', 'No transactions match your filters.');
    }
}

function drawCharts() {

    const ms = lastMonths(6);

    const lab = ms.map(m => m.slice(2));

    const inc = ms.map(m => sum('income', inMonth(m)));
    const exp = ms.map(m => sum('expense', inMonth(m)));

    const bars = [
        {
            label: 'Income',
            data: inc,
            backgroundColor: '#22c55e',
            borderRadius: 6
        },
        {
            label: 'Expense',
            data: exp,
            backgroundColor: '#8b5cf6',
            borderRadius: 6
        }
    ];

    const c = byCat();

    const cl = Object.keys(c);

    const dn = [{
        data: Object.values(c),
        backgroundColor: COLORS,
        borderWidth: 0
    }];

    if (view === 'dashboard') {
        chart('c1', 'bar', lab, bars);
        chart('c2', 'doughnut', cl, dn);
    }

    if (view === 'analytics') {

        chart('a1', 'bar', lab, bars);
        chart('a2', 'pie', cl, dn);

        const days = Array.from({ length: 7 }, (_, i) => {

            const d = new Date();

            d.setDate(d.getDate() - 6 + i);

            return d.toLocaleDateString('en-CA');
        });

        chart(
            'a3',
            'bar',
            days.map(d => d.slice(5)),
            [{
                label: 'Spent',
                data: days.map(d =>
                    sum('expense', t => t.date === d)
                ),
                backgroundColor: '#6366f1',
                borderRadius: 6
            }]
        );

        chart(
            'a4',
            'line',
            lab,
            [{
                label: 'Savings',
                data: inc.map((v, i) => v - exp[i]),
                borderColor: '#22c55e',
                backgroundColor: 'rgba(34,197,94,.15)',
                fill: true,
                tension: 0.4
            }]
        );
    }
}

function render() {

    document.body.dataset.theme = S.theme;

    const toggle = document.getElementById('theme-toggle');

    if (toggle) {

        const light = S.theme === 'light';

        toggle.querySelector('.theme-icon').textContent =
            light ? '\u2600\ufe0f' : '\ud83c\udf19';

        toggle.querySelector('.theme-label').textContent =
            light ? 'Light Mode' : 'Dark Mode';

        toggle.setAttribute(
            'aria-label',
            'Switch to ' + (light ? 'dark' : 'light') + ' mode'
        );

        toggle.setAttribute('aria-pressed', String(light));
    }

    $('#nav').innerHTML = Object.entries(VIEWS)
        .map(([k, [l, i]]) => `
            <button
                data-act="nav"
                data-id="${k}"
                class="${k === view ? 'on' : ''}"
            >
                <i class="fa-solid fa-${i} fa-fw"></i>
                ${l}
            </button>
        `).join('');

    $('#title').textContent = VIEWS[view][0];

    Object.keys(charts).forEach(k => {
        charts[k].destroy();
        delete charts[k];
    });

    $('#view').innerHTML = R[view]();

    if (view === 'history') {
        drawHistory();
    }

    drawCharts();
}

async function demo() {
    const samples = [];
    const now = new Date();

    for (let m = 2; m >= 0; m--) {
        const d = day => new Date(
            now.getFullYear(),
            now.getMonth() - m,
            day
        ).toLocaleDateString('en-CA');

        samples.push(
            { type: 'income', cat: 'Salary', amt: 50000, date: d(1), desc: 'Monthly salary' },
            { type: 'income', cat: 'Freelancing', amt: 8000 + m * 1500, date: d(12), desc: 'Design project' }
        );

        [
            ['Food', 4200, 5],
            ['Shopping', 6500 - m * 900, 9],
            ['Travel', 2800, 14],
            ['Bills', 5200, 3],
            ['Entertainment', 1800 + m * 400, 18],
            ['Education', 3000, 7],
            ['Health', 1200, 20]
        ].forEach(([cat, amt, day]) => samples.push({
            type: 'expense', cat, amt, date: d(day), method: 'UPI', desc: cat + ' spending'
        }));
    }

    const currentSamples = samples.filter(t =>
        t.date <= today() || t.date.slice(0, 7) !== mKey()
    );
    await Promise.all(currentSamples.map(t => apiRequest('/transactions/add', {
        method: 'POST',
        data: transactionToApi(t)
    })));

    S.budget = {
        monthly: 30000,
        cats: { Food: 5000, Shopping: 5000, Entertainment: 2000 }
    };
    save();
    await loadTransactions();
    render();
    toast('Demo data saved to your account');
}

function csv() {

    if (!S.tx.length) {
        return toast('Nothing to export', 'warn');
    }

    const rows = [
        ['Type', 'Category', 'Amount', 'Date', 'Method', 'Description'],
        ...S.tx.map(t => [
            t.type,
            t.cat,
            t.amt,
            t.date,
            t.method || '',
            t.desc || ''
        ])
    ];

    const a = document.createElement('a');

    a.href = URL.createObjectURL(
        new Blob([
            rows.map(r =>
                r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')
            ).join('\n')
        ], {
            type: 'text/csv'
        })
    );

    a.download = 'expensio-transactions.csv';
    a.click();

    URL.revokeObjectURL(a.href);

    toast('CSV exported');
}

document.addEventListener('click', e => {

    const b = e.target.closest('[data-act]');

    if (!b) {
        if (e.target.id === 'modal') closeModal();
        return;
    }

    const { act, id, type } = b.dataset;

    const tx = S.tx.find(t => t.id === id);

    const A = {

        nav() {
            view = id;

            $('#sidebar').classList.remove('open');
            $('#scrim').classList.remove('open');

            render();
        },

        menu() {
            $('#sidebar').classList.toggle('open');
            $('#scrim').classList.toggle('open');
        },

        close: closeModal,

        add: () => txForm(type),

        edit: () => txForm(tx.type, id),

        del: () => confirmBox(
            'Delete this transaction?',
            async () => {
                await apiRequest(`/transactions/${encodeURIComponent(id)}`, {
                    method: 'DELETE'
                });
                await loadTransactions();
                render();
                if (tx?.type === 'expense') budgetAlert(tx.cat);
                toast('Deleted');
            }
        ),

        logout,

        reload: async () => {
            try {
                await loadTransactions();
                render();
            } catch (error) {
                toast(error.message, 'error');
            }
        },

        setbudget() {

            form(
                id ? id + ' budget' : 'Monthly budget',
                [{
                    k: 'v',
                    label: 'Amount (0 to remove)',
                    type: 'number',
                    val: id ? S.budget.cats[id] : S.budget.monthly,
                    zero: true
                }],
                v => {

                    if (id) {
                        if (v.v) {
                            S.budget.cats[id] = v.v;
                        } else {
                            delete S.budget.cats[id];
                        }
                    } else {
                        S.budget.monthly = v.v;
                    }

                    save();
                    render();

                    toast('Budget saved');
                }
            );
        },

        addgoal: () => goalForm(),

        editgoal: () => goalForm(id),

        delgoal: () => confirmBox(
            'Delete this goal?',
            () => {
                S.goals = S.goals.filter(g => g.id !== id);

                save();
                render();

                toast('Goal deleted');
            }
        ),

        fund() {

            form('Add money', [{
                k: 'v',
                label: 'Amount',
                type: 'number'
            }], v => {

                const g = S.goals.find(x => x.id === id);

                g.saved += v.v;

                save();
                render();

                toast(
                    g.saved >= g.target
                        ? 'Goal reached! 🎉'
                        : 'Money added'
                );
            });
        },

        theme() {
            S.theme = S.theme === 'dark' ? 'light' : 'dark';

            save();
            render();
        },

        snowtoggle() {
            snowEnabled = !snowEnabled;
            localStorage.setItem(SNOW_KEY, String(snowEnabled));
            snowPreviewUntil = 0;
            updateSnow();
            render();
        },

        snowpreview() {
            if (reducedMotion.matches) {
                toast('Snow preview is disabled by your reduced-motion setting.', 'warn');
                return;
            }
            snowPreviewUntil = Date.now() + 10000;
            startSnow();
            toast(snowEnabled ? 'Snowfall is already ON.' : 'Snow preview for 10 seconds');
        },

        autotheme() {
            autoSeasonalTheme = !autoSeasonalTheme;
            if (autoSeasonalTheme) activeSeasonalTheme = 'winter';
            localStorage.setItem(AUTO_THEME_KEY, String(autoSeasonalTheme));
            localStorage.setItem(THEME_KEY, activeSeasonalTheme);
            render();
        },

        selecttheme() {
            const selected = SEASONAL_THEMES.find(theme => theme.id === id && theme.available);
            if (!selected) return;
            activeSeasonalTheme = selected.id;
            localStorage.setItem(THEME_KEY, activeSeasonalTheme);
            render();
            toast(`${selected.name} selected`);
        },

        backup() {
            navigator.clipboard.writeText(JSON.stringify(S))
                .then(
                    () => toast('Backup copied to clipboard'),
                    () => toast('Copy failed', 'error')
                );
        },

        restore() {

            form('Restore data', [{
                k: 'j',
                label: 'Paste backup JSON'
            }], v => {

                try {

                    const d = JSON.parse(v.j);

                    if (!Array.isArray(d.tx)) throw 0;

                    confirmBox(
                        'Replace current data with this backup?',
                        async () => {
                            const previous = [...S.tx];
                            const imported = d.tx.map(transactionToApi);

                            await Promise.all(imported.map(data => apiRequest('/transactions/add', {
                                method: 'POST',
                                data
                            })));
                            await Promise.all(previous.map(transaction => apiRequest(
                                `/transactions/${encodeURIComponent(transaction.id)}`,
                                { method: 'DELETE' }
                            )));

                            S = Object.assign(load(AUTH.user.id), d);
                            S.tx = [];
                            await loadTransactions();
                            save();
                            render();
                            toast('Data restored to your account');
                        }
                    );

                } catch {
                    toast('Invalid backup data', 'error');
                }
            });
        },

        csv,
        demo,

        clear: () => confirmBox(
            'This permanently deletes all transactions, budgets and goals.',
            async () => {
                await Promise.all(S.tx.map(transaction => apiRequest(
                    `/transactions/${encodeURIComponent(transaction.id)}`,
                    { method: 'DELETE' }
                )));

                S = Object.assign(S, {
                    tx: [],
                    goals: [],
                    budget: {
                        monthly: 0,
                        cats: {}
                    }
                });

                save();
                render();

                toast('All data cleared');
            }
        )
    };

    Promise.resolve().then(() => A[act]?.()).catch(error => {
        toast(error.message || 'Something went wrong. Please try again.', 'error');
    });
});

function goalForm(id) {

    const g = S.goals.find(x => x.id === id);

    form(
        g ? 'Edit goal' : 'New goal',
        [
            {
                k: 'name',
                label: 'Goal name',
                val: g?.name
            },
            {
                k: 'target',
                label: 'Target amount',
                type: 'number',
                val: g?.target
            }
        ],
        v => {

            if (g) {
                g.name = v.name;
                g.target = v.target;
            } else {
                S.goals.push({
                    id: uid(),
                    name: v.name,
                    target: v.target,
                    saved: 0
                });
            }

            save();
            render();

            toast('Goal saved');
        }
    );
}

document.addEventListener('input', e => {

    if (e.target.id === 'fq') {
        F.q = e.target.value;
    } else if (e.target.id === 'fd') {
        F.date = e.target.value;
    } else {
        return;
    }

    drawHistory();
});

document.addEventListener('change', e => {

    if (e.target.id === 'fc') {
        F.cat = e.target.value;
    } else if (e.target.id === 'fs') {
        F.sort = e.target.value;
    } else if (e.target.id === 'cur') {

        S.cur = e.target.value;

        save();
        return render();

    } else {
        return;
    }

    drawHistory();
});

document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        closeModal();
    }
});

initSnow();
setAuthTab('login');
showAuth();

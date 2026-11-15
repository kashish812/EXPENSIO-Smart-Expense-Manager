'use strict';

const KEY = 'expensio_v1';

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
    settings: ['Settings', 'gear']
};

const COLORS = [
    '#8b5cf6', '#6366f1', '#22c55e', '#f59e0b',
    '#ef4444', '#06b6d4', '#ec4899', '#94a3b8'
];

const $ = s => document.querySelector(s);

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

const today = () => new Date().toLocaleDateString('en-CA');

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
}[c]));

let S = load();
let view = 'dashboard';

let F = {
    q: '',
    cat: '',
    date: '',
    sort: 'date-desc'
};

const charts = {};

function load() {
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
        return Object.assign(
            data,
            JSON.parse(localStorage.getItem(KEY)) || {}
        );
    } catch {
        return data;
    }
}

const save = () => localStorage.setItem(KEY, JSON.stringify(S));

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
        fn();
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
                ${f.type === 'number' ? 'step="0.01" min="0"' : ''}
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

    $('#f').onsubmit = e => {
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

        closeModal();
        onSave(v);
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

    form((old ? 'Edit ' : 'Add ') + type, fields, v => {

        if (old) {
            Object.assign(old, v);
        } else {
            S.tx.push({
                id: uid(),
                type,
                ...v
            });
        }

        save();
        render();

        toast(
            type[0].toUpperCase() +
            type.slice(1) +
            (old ? ' updated' : ' added')
        );

        if (type === 'expense') {
            budgetAlert(v.cat);
        }
    });
}

function budgetAlert(cat) {

    const m = mKey();
    const mb = S.budget.monthly;
    const cb = S.budget.cats[cat];

    const check = (label, spent, limit) => {

        if (!limit) return;

        const p = spent / limit * 100;

        if (p >= 100) {
            toast(`${label} budget exceeded (${p.toFixed(0)}%)`, 'error');
        } else if (p >= 80) {
            toast(`${label} budget at ${p.toFixed(0)}%`, 'warn');
        }
    };

    check('Monthly', sum('expense', inMonth(m)), mb);
    check(cat, byCat(m)[cat] || 0, cb);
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

        return `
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

        if (mb && ms >= mb * 0.8) {
            warns.push([
                ms >= mb,
                `Monthly spending is at ${(ms / mb * 100).toFixed(0)}% of budget`
            ]);
        }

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

function demo() {

    const r = n => Math.round(n);
    const now = new Date();

    for (let m = 2; m >= 0; m--) {

        const d = i => new Date(
            now.getFullYear(),
            now.getMonth() - m,
            i
        ).toLocaleDateString('en-CA');

        S.tx.push(
            {
                id: uid(),
                type: 'income',
                cat: 'Salary',
                amt: 50000,
                date: d(1),
                desc: 'Monthly salary'
            },
            {
                id: uid(),
                type: 'income',
                cat: 'Freelancing',
                amt: 8000 + m * 1500,
                date: d(12),
                desc: 'Design project'
            }
        );

        [
            ['Food', 4200, 5],
            ['Shopping', 6500 - m * 900, 9],
            ['Travel', 2800, 14],
            ['Bills', 5200, 3],
            ['Entertainment', 1800 + m * 400, 18],
            ['Education', 3000, 7],
            ['Health', 1200, 20]
        ].forEach(([cat, amt, day]) => {

            S.tx.push({
                id: uid(),
                type: 'expense',
                cat,
                amt: r(amt),
                date: d(day),
                method: 'UPI',
                desc: cat + ' spending'
            });
        });
    }

    S.tx = S.tx.filter(t =>
        t.date <= today() || t.date.slice(0, 7) !== mKey()
    );

    S.budget = {
        monthly: 30000,
        cats: {
            Food: 5000,
            Shopping: 5000,
            Entertainment: 2000
        }
    };

    save();
    render();

    toast('Demo data loaded');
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
            () => {
                S.tx = S.tx.filter(t => t.id !== id);

                save();
                render();

                toast('Deleted');
            }
        ),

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
                        () => {

                            S = Object.assign(load(), d);

                            save();
                            render();

                            toast('Data restored');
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
            () => {

                S = Object.assign(load(), {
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

    A[act]?.();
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

render();
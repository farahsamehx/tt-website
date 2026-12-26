{
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// ---------- Mission, vision and ambition ----------
const stops = [
  'Independent freight procurement: we compare shipping lines and air or land carriers, then book the right one for the cargo and dates.',
  'Operational excellence: one accountable team coordinates loading, customs, trucking and every other provider, with constant follow-up.',
  'Financial governance: we break down each shipment’s costs in detail, ensuring absolute financial transparency.',
  'Digital visibility: dashboards on volumes, financials and trends give you full visibility and transparency.'
];
function say(name) {
  $$('[data-say]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.say === name)));
  $$('[data-text]').forEach((d) => { d.hidden = d.dataset.text !== name; });
}
function stop(i) {
  $$('[data-stop]').forEach((b) => b.classList.toggle('on', Number(b.dataset.stop) === i));
  const [name, text] = stops[i].split(': ');
  $('#stoptext').innerHTML = '<b>' + name + ':</b> ' + text;
}
$$('[data-say]').forEach((b) => b.addEventListener('click', () => say(b.dataset.say)));
$$('[data-stop]').forEach((b) => b.addEventListener('click', () => { say('mission'); stop(Number(b.dataset.stop)); }));
stop(0);

// ---------- Services ----------
const parts = $$('.part');
const isOn = (p) => p.getAttribute('aria-pressed') === 'true';
const join = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0]);
function showParts() {
  parts.forEach((p) => { $('.who', p).textContent = isOn(p) ? 'TT handles it' : 'You keep it'; });
  const on = parts.filter(isOn).map((p) => p.dataset.name);
  const all = on.length === parts.length;
  $('#summary').textContent = all ? 'The whole process. One team, from booking to final destination.'
    : on.length ? 'TT handles ' + join(on) + '. You keep the rest.' : 'Choose at least one service for TT to handle.';
  $('#picked').textContent = all ? 'The whole process.' : on.length ? join(on).replace(/^./, (c) => c.toUpperCase()) + '.' : 'None yet.';
  $('#quotepick').hidden = !on.length;
}
parts.forEach((p) => p.addEventListener('click', () => { p.setAttribute('aria-pressed', String(!isOn(p))); showParts(); }));
$('#all').addEventListener('click', () => { parts.forEach((p) => p.setAttribute('aria-pressed', 'true')); showParts(); });
showParts();

// ---------- How a shipment runs ----------
const steps = [
  ['Cargo, route and deadline agreed', 'Required documents listed'],
  ['Shipping lines and carriers compared', 'Space and rate confirmed'],
  ['Loading coordinated', 'Cargo and documents checked'],
  ['Customs documents and duties', 'Inspections and cargo release'],
  ['Trucking arranged', 'Follow-up until the cargo arrives'],
  ['Costs broken down in detail', 'Your dashboard updated']
];
const stepButtons = $$('.steps button');
let at = 0;
function step(i) {
  at = i;
  stepButtons.forEach((b, j) => { b.className = j === i ? 'on' : j < i ? 'done' : ''; b.setAttribute('aria-pressed', String(j === i)); });
  $('#step').innerHTML = '<h3>' + (i + 1) + '. ' + stepButtons[i].textContent + '</h3><ul>' + steps[i].map((t) => '<li>' + t + '</li>').join('') + '</ul>';
  $('#prev').disabled = i === 0;
  $('#next').textContent = i === 5 ? 'Start again' : 'Next step';
}
stepButtons.forEach((b, i) => b.addEventListener('click', () => step(i)));
$('#prev').addEventListener('click', () => step(at - 1));
$('#next').addEventListener('click', () => step((at + 1) % 6));
step(0);

// ---------- Dashboard ----------
const NAVY = '#0D1A5C', BLUE = '#1F3FD6', LIGHT = '#8FA4FF';
const col = { month: 0, place: 1, cat: 2, port: 3, line: 4, type: 5 };   // position of each filter in a data row
const view = { dir: 'Export', page: 'Volumes', cost: 'Cost per ton', comp: null, trend: 'Containers', open: null, more: false, f: {} };
const pages = { Volumes: 'Volume overview', Costs: 'Cost summary', Trends: 'Trends', Shipments: 'Shipments' };
const num = (n) => Math.round(n).toLocaleString('en-US');
const money = (n) => (n >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? '$' + Math.round(n / 1e3) + 'K' : '$' + num(n));
const data = () => TT_DATA[view.dir];
const names = (k) => (k === 'month' ? TT_MONTHS : k === 'type' ? TT_TYPES : data()[k]);
const local = () => (view.dir === 'Export' ? 'FOB' : 'Local charges');
const label = (k) => ({ month: 'Month', place: view.dir === 'Export' ? 'Destination' : 'Origin', cat: 'Category', port: view.dir === 'Export' ? 'Port of loading' : 'Port of arrival', line: 'Shipping line', type: 'Container type' }[k]);
const icon = (n) => '<svg class="ic" aria-hidden="true"><use href="#i-' + n + '"/></svg>';

// Rows that match every filter. A chart skips its own filter, so its other bars stay visible.
const rows = (skip) => data().rows.filter((r) => Object.entries(view.f).every(([k, v]) => k === skip || r[col[k]] === v));
const sum = (rs, i) => rs.reduce((a, r) => a + r[i], 0);
const CONT = 6, TONS = 7, FOB = 8, FRT = 9;
const split = [['Trucking', 0.45], ['Customs clearance', 0.25], ['Port handling', 0.18], ['Documents', 0.12]];
const group = (k, fn) => { const by = names(k).map(() => []); rows(k).forEach((r) => by[r[col[k]]].push(r)); return by.map(fn); };

const state = (k, i) => (view.f[k] === undefined ? '' : view.f[k] === i ? 'sel' : 'dim');
const attrs = (k, i, tip) => 'type="button" data-f="' + k + '" data-v="' + i + '" class="' + state(k, i) + '" aria-pressed="' + (view.f[k] === i) + '" data-tip="' + tip + '\n' + (view.f[k] === i ? 'Click to remove this filter' : 'Click to filter') + '"';
const legend = (s) => '<div class="leg">' + s.map(([n, c]) => '<span><em style="background:' + c + '"></em>' + n + '</span>').join('') + '</div>';

function hbars(k, vals, unit, fmt = num) {
  const max = Math.max(...vals, 1), tot = vals.reduce((a, b) => a + b, 0) || 1;
  return '<div class="hb">' + names(k).map((n, i) => '<button ' + attrs(k, i, n + ': ' + fmt(vals[i]) + ' ' + unit + ', ' + Math.round(vals[i] / tot * 100) + '% of total') + '><span>' + n + '</span><span class="t"><u data-w="' + k + i + '" style="width:' + vals[i] / max * 100 + '%"></u></span><b>' + fmt(vals[i]) + '</b></button>').join('') + '</div>';
}
function vbars(k, vals, unit, fmt = num) {
  if (innerWidth <= 560) return hbars(k, vals, unit, fmt);   // easier to read and tap on a phone
  const max = Math.max(...vals, 1), tot = vals.reduce((a, b) => a + b, 0) || 1;
  return '<div class="vb">' + names(k).map((n, i) => '<button ' + attrs(k, i, n + ': ' + fmt(vals[i]) + ' ' + unit + ', ' + Math.round(vals[i] / tot * 100) + '% of total') + '><b>' + fmt(vals[i]) + '</b><u data-h="' + k + i + '" style="height:' + vals[i] / max * 180 + 'px"></u><span>' + n + '</span></button>').join('') + '</div>';
}
function mapCard() {
  const v = group('place', (r) => sum(r, CONT)), max = Math.max(...v, 1), pl = data().place;
  const shapes = TT_MAP.shapes.map(([n, d]) => {
    const i = pl.indexOf(n);
    if (i < 0 || !v[i]) return '<path d="' + d + '" fill="#CDD3E4"/>';
    const c = v[i] > max * 0.5 ? NAVY : v[i] > max * 0.27 ? BLUE : LIGHT, st = state('place', i);
    return '<path class="c" role="button" tabindex="0" aria-label="' + n + ', ' + v[i] + ' containers" aria-pressed="' + (st === 'sel') + '" data-f="place" data-v="' + i + '" data-tip="' + n + ': ' + num(v[i]) + ' containers\n' + (st === 'sel' ? 'Click to remove this filter' : 'Click to filter') + '" d="' + d + '" fill="' + c + '"' + (st === 'dim' ? ' opacity=".25"' : '') + '/>';
  }).join('');
  const r = view.dir === 'Export' ? 6 : 8;
  return '<div class="card"><h4>' + (view.dir === 'Export' ? 'Export destinations' : 'Import origins') + '</h4><div class="map"><svg viewBox="' + TT_MAP.view[view.dir] + '" role="group" aria-label="Map">' + shapes + '<circle cx="' + TT_MAP.egypt[0] + '" cy="' + TT_MAP.egypt[1] + '" r="' + r + '" fill="#fff" stroke="#14182E" stroke-width="' + r / 2 + '"/></svg>' +
    legend([['Most containers', NAVY], ['Medium', BLUE], ['Fewest containers', LIGHT]]).replace('</div>', '<span><em style="border:3px solid #14182E;border-radius:50%"></em>Egypt</span></div>') + '</div></div>';
}
function lineChart(series, fmt) {   // months across, one line per series
  const w = Math.max(280, ($('#page').clientWidth || 900) - 38), h = 260, top = 26, base = h - 30, step = w / 12;
  const max = Math.max(...series.flatMap((s) => s.v), 1) * 1.04;
  const x = (i) => step * (i + 0.5), y = (v) => base - v / max * (base - top);
  const wide = w > 700;
  let o = '<svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" height="' + h + '" role="group" aria-label="Chart by month"><line x1="0" x2="' + w + '" y1="' + base + '" y2="' + base + '" stroke="#7D87B5"/>';
  series.forEach((s) => {
    const pts = s.v.map((v, i) => [i, v]).filter((p) => p[1] > 0);
    o += '<polyline fill="none" stroke="' + s.c + '" stroke-width="2.5" stroke-linejoin="round" points="' + pts.map((p) => x(p[0]) + ',' + y(p[1])).join(' ') + '"/>';
    const peak = pts.reduce((a, p) => (p[1] > a[1] ? p : a), [0, 0])[0];
    pts.forEach(([i, v]) => {
      o += '<circle cx="' + x(i) + '" cy="' + y(v) + '" r="' + (view.f.month === i ? 7 : 5) + '" fill="' + s.c + '" stroke="#fff" stroke-width="2"/>';
      if (wide || (view.f.month === undefined ? i === peak : view.f.month === i)) o += '<text x="' + x(i) + '" y="' + (y(v) - 11) + '" text-anchor="middle">' + fmt(v) + '</text>';
    });
  });
  TT_MONTHS.forEach((m, i) => {
    o += '<text x="' + x(i) + '" y="' + (h - 8) + '" text-anchor="middle"' + (view.f.month === i ? ' font-weight="700"' : '') + '>' + (step < 32 ? m[0] : m) + '</text>';
    o += '<rect class="hit ' + (view.f.month === i ? 'sel' : '') + '" role="button" tabindex="0" aria-label="' + m + '" aria-pressed="' + (view.f.month === i) + '" data-f="month" data-v="' + i + '" data-tip="' + m + '\n' + series.map((s) => s.n + ': ' + (s.v[i] ? fmt(s.v[i]) : 'none')).join('\n') + '" x="' + step * i + '" y="0" width="' + step + '" height="' + h + '" rx="6"/>';
  });
  return o + '</svg>';
}
const dol = (v) => '$' + num(v);
const ratio = (i, by, k = 1) => (r) => (r.length ? sum(r, i) * k / sum(r, by) : 0);

const draw = {
  Volumes() {
    return '<div class="cards"><div class="card"><h4>Tons by category</h4>' + vbars('cat', group('cat', (r) => sum(r, TONS)), 'tons') + '</div><div class="card"><h4>Containers by ' + label('port').toLowerCase() + '</h4>' + hbars('port', group('port', (r) => sum(r, CONT)), 'containers') + '</div>' + mapCard() + '<div class="card"><h4>Containers by shipping line</h4>' + hbars('line', group('line', (r) => sum(r, CONT)), 'containers') + '</div></div>';
  },
  Costs() {
    const L = local(), T = view.cost;
    const tabs = ['Local per container', 'Local breakdown', 'Freight per container', 'Cost per ton'];
    let s, extra = '';
    if (T === 'Cost per ton') s = [{ n: L, c: NAVY, f: ratio(FOB, TONS) }, { n: 'Freight', c: BLUE, f: ratio(FRT, TONS) }];
    else if (T === 'Freight per container') s = [{ n: 'Freight', c: BLUE, f: ratio(FRT, CONT) }];
    else if (T === 'Local per container') s = [{ n: L, c: NAVY, f: ratio(FOB, CONT) }];
    else {
      const part = split.find((p) => p[0] === view.comp), tot = sum(rows(), FOB);
      s = [{ n: part ? part[0] : 'All ' + (L === 'FOB' ? 'FOB charges' : 'local charges'), c: part ? BLUE : NAVY, f: ratio(FOB, CONT, part ? part[1] : 1) }];
      extra = '<div class="card full"><h4>Where the ' + (L === 'FOB' ? 'FOB cost' : 'local cost') + ' goes</h4><div class="hb" style="--lab:140px">' + split.map(([n, p]) => '<button type="button" data-comp="' + n + '" aria-pressed="' + (view.comp === n) + '" class="' + (!view.comp ? '' : view.comp === n ? 'sel' : 'dim') + '" data-tip="' + n + ': ' + money(tot * p) + ', ' + Math.round(p * 100) + '%\nClick to follow it by month"><span>' + n + '</span><span class="t"><u data-w="' + n + '" style="width:' + p / 0.45 * 100 + '%"></u></span><b>' + money(tot * p) + '</b></button>').join('') + '</div></div>';
    }
    const unit = T === 'Cost per ton' ? 'per ton' : 'per container', what = T === 'Cost per ton' ? 'Cost' : s[0].n;
    const line = s.map((q) => ({ n: q.n, c: q.c, v: group('month', q.f) }));
    if (s.length > 1) line.push({ n: 'Total', c: LIGHT, v: line[0].v.map((v, i) => v + line[1].v[i]) });
    const by = s.map((q) => group('place', q.f)), tot = names('place').map((_, i) => by.reduce((a, b) => a + b[i], 0)), max = Math.max(...tot, 1);
    const order = tot.map((v, i) => i).filter((i) => tot[i]).sort((a, b) => tot[b] - tot[a]);
    return '<div class="tabs" role="group" aria-label="Cost views">' + tabs.map((t) => '<button type="button" data-cost="' + t + '" aria-pressed="' + (t === T) + '">' + t.replace('Local', L === 'FOB' ? 'FOB' : 'Local cost') + '</button>').join('') + '</div><div class="cards">' + extra +
      '<div class="card full"><div class="chead"><h4>' + what + ' ' + unit + ' by month</h4>' + (line.length > 1 ? legend(line.map((q) => [q.n, q.c])) : '') + '</div>' + lineChart(line, dol) + '</div>' +
      '<div class="card full"><div class="chead"><h4>' + what + ' ' + unit + ' by ' + label('place').toLowerCase() + '</h4>' + (s.length > 1 ? legend(s.map((q) => [q.n, q.c])) : '') + '</div><div class="hb" style="--lab:160px">' + order.map((i) => '<button ' + attrs('place', i, names('place')[i] + '\n' + s.map((q, j) => q.n + ': ' + dol(by[j][i])).join('\n')) + '><span>' + names('place')[i] + '</span><span class="t">' + s.map((q, j) => '<u data-k data-w="p' + j + i + '" style="width:' + by[j][i] / max * 100 + '%;background:' + q.c + '"></u>').join('') + '</span><b>' + dol(tot[i]) + '</b></button>').join('') + '</div></div></div>';
  },
  Trends() {
    const m = { Containers: [(r) => sum(r, CONT), num, 'containers'], 'Net tons': [(r) => sum(r, TONS), num, 'tons'], 'Total spend': [(r) => sum(r, FOB) + sum(r, FRT), money, ''], Shipments: [(r) => r.length, num, 'shipments'] };
    const [fn, fmt, unit] = m[view.trend], v = group('month', fn), cost = group('month', (r) => (r.length ? (sum(r, FOB) + sum(r, FRT)) / sum(r, TONS) : 0)), pl = group('place', fn);
    const top = (a) => a.indexOf(Math.max(...a)), low = cost.indexOf(Math.min(...cost.filter(Boolean)));
    const fact = (k, i, t, d) => '<button type="button" data-f="' + k + '" data-v="' + i + '" data-tip="Click to filter"><span>' + t + '</span><b>' + names(k)[i] + '</b><span>' + d + '</span></button>';
    return '<div class="tabs" role="group" aria-label="Measure">' + Object.keys(m).map((t) => '<button type="button" data-trend="' + t + '" aria-pressed="' + (t === view.trend) + '">' + t + '</button>').join('') + '</div>' +
      '<div class="facts">' + fact('month', top(v), 'Busiest month', fmt(v[top(v)]) + ' ' + unit) + fact('place', top(pl), 'Top ' + label('place').toLowerCase(), fmt(pl[top(pl)]) + ' ' + unit) + fact('month', low, 'Lowest cost per ton', dol(cost[low]) + ' per ton') + '</div>' +
      '<div class="cards"><div class="card full"><h4>' + view.trend + ' by month</h4>' + vbars('month', v, unit, view.trend === 'Total spend' ? (n) => '$' + Math.round(n / 1e3) + 'K' : fmt) + '</div><div class="card full"><h4>Total cost per ton by month</h4>' + lineChart([{ n: 'Total cost per ton', c: BLUE, v: cost }], dol) + '</div></div>';
  },
  Shipments() {
    const all = data().rows, list = rows().map((r) => [r, r[FOB] + r[FRT]]).sort((a, b) => b[1] - a[1]), shown = list.slice(0, view.more ? 30 : 10);
    return '<div class="cards"><div class="card full"><h4>Open a shipment to see every cost</h4><table><thead><tr><th>Shipment</th><th>' + label('place') + '</th><th class="hide">Month</th><th class="hide">Shipping line</th><th class="n hide">Containers</th><th class="n">Total cost</th></tr></thead><tbody>' + shown.map(([r, t]) => {
      const id = all.indexOf(r), open = view.open === id, ref = (view.dir === 'Export' ? 'EX-' : 'IM-') + String(id + 1).padStart(3, '0');
      const costs = [['Freight', r[FRT]], ...split.map(([n, p]) => [n, r[FOB] * p])];
      return '<tr class="' + (open ? 'open' : '') + '"><td><button type="button" data-open="' + id + '" aria-expanded="' + open + '">' + ref + '</button></td><td>' + names('place')[r[1]] + '</td><td class="hide">' + TT_MONTHS[r[0]] + '</td><td class="hide">' + names('line')[r[4]] + '</td><td class="n hide">' + r[CONT] + '</td><td class="n">' + dol(t) + '</td></tr>' +
        (open ? '<tr class="det"><td colspan="6"><div class="hb">' + costs.map(([n, v]) => '<div><span>' + n + '</span><span class="t"><u style="width:' + v / r[FRT] * 100 + '%"></u></span><b class="n">' + dol(v) + '</b></div>').join('') + '</div><p style="margin-top:10px">' + r[CONT] + (r[CONT] === 1 ? ' container' : ' containers') + ' (' + TT_TYPES[r[5]] + '), ' + num(r[TONS]) + ' tons of ' + names('cat')[r[2]].toLowerCase() + ' with ' + names('line')[r[4]] + ' ' + (view.dir === 'Export' ? 'from ' : 'into ') + names('port')[r[3]] + '</p></td></tr>' : '');
    }).join('') + '</tbody></table>' + (list.length > 10 ? '<button type="button" class="more" data-more>' + (view.more ? 'Show fewer' : 'Show more') + '</button> ' : '') + '<p style="margin-top:12px">Showing ' + shown.length + ' of ' + num(list.length) + ' shipments, highest cost first</p></div></div>';
  }
};

function kpis(rs) {
  const c = sum(rs, CONT), t = sum(rs, TONS), b = sum(rs, FOB), f = sum(rs, FRT);
  const places = new Set(rs.map((r) => r[1])).size;
  const k = view.page === 'Costs' ? [['dollar', view.dir === 'Export' ? 'Total FOB' : 'Local charges', money(b)], ['ship', 'Total freight', money(f)], ['box', 'Containers', num(c)], ['coins', view.dir === 'Export' ? 'FOB / container' : 'Local / container', dol(b / c)], ['coins', 'Freight / container', dol(f / c)]]
    : [['truck', 'Shipments', num(rs.length)], ['box', 'Containers', num(c)], ['pin', view.dir === 'Export' ? 'Destinations' : 'Origins', places], ['tons', 'Net tons', num(t)], ['dollar', 'Shipping cost', money(b + f)]];
  $('#kpis').innerHTML = k.map(([i, n, v]) => '<div><span>' + icon(i) + n + '</span><b>' + v + '</b></div>').join('');
}

function render() {
  const act = document.activeElement, focus = act && act.closest('.dash') && ['f', 'comp', 'cost', 'trend', 'open', 'page'].filter((k) => act.dataset[k] !== undefined).map((k) => '[data-' + k + '="' + act.dataset[k] + '"]' + (k === 'f' ? '[data-v="' + act.dataset.v + '"]' : '')).join('');
  const old = {}; $$('#page u').forEach((u) => { old[u.dataset.w || u.dataset.h] = [u.style.width, u.style.height]; });
  $('#pages').innerHTML = Object.keys(pages).map((p) => '<button type="button" data-page="' + p + '" aria-pressed="' + (p === view.page) + '">' + p + '</button>').join('');
  $('#selects').innerHTML = '<label>Direction<select data-s="dir"><option>Export</option><option' + (view.dir === 'Import' ? ' selected' : '') + '>Import</option></select></label>' +
    ['month', 'place', 'cat', 'type', 'port', 'line'].map((k) => '<label>' + label(k) + '<select data-s="' + k + '"><option value="">All</option>' + names(k).map((n, i) => '<option value="' + i + '"' + (view.f[k] === i ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>').join('');
  $('#ptitle').textContent = pages[view.page];
  const f = Object.entries(view.f);
  $('#chips').innerHTML = '<span>' + view.dir + ', 2026' + (f.length ? '' : '. Nothing filtered yet.') + '</span>' + f.map(([k, v]) => '<button type="button" data-f="' + k + '" data-v="' + v + '" aria-label="Remove filter ' + names(k)[v] + '">' + names(k)[v] + ' ×</button>').join('') + (f.length ? '<button type="button" class="clear" data-clear>Clear all</button>' : '');
  const rs = rows();
  $('.board').classList.toggle('imp', view.dir === 'Import');
  $('#kpis').hidden = !rs.length;
  if (rs.length) { kpis(rs); $('#page').innerHTML = draw[view.page](); }
  else $('#page').innerHTML = '<div class="none">No example shipments match these filters.<br><button type="button" class="more" data-clear>Clear all filters</button></div>';
  // slide the bars from their old size to the new one
  const us = $$('#page u').filter((u) => old[u.dataset.w || u.dataset.h]);
  const now = us.map((u) => [u.style.width, u.style.height]);
  us.forEach((u) => { [u.style.width, u.style.height] = old[u.dataset.w || u.dataset.h]; });
  void $('#page').offsetWidth;
  us.forEach((u, i) => { [u.style.width, u.style.height] = now[i]; });
  if (focus) { const el = $('#page ' + focus) || $('.dash ' + focus); if (el) el.focus({ preventScroll: true }); }
  tip.hidden = true;
}
function filter(k, v) {
  if (view.f[k] === v) delete view.f[k]; else view.f[k] = v;
  view.open = null;
}
const dash = $('.dash'), tip = $('#tip');
function press(e) {
  const b = e.target.closest('[data-f],[data-page],[data-cost],[data-comp],[data-trend],[data-open],[data-more],[data-clear]');
  if (!b) return;
  const d = b.dataset;
  if (d.f) filter(d.f, Number(d.v));
  else if (d.page) view.page = d.page;
  else if (d.cost) view.cost = d.cost;
  else if (d.comp) view.comp = view.comp === d.comp ? null : d.comp;
  else if (d.trend) view.trend = d.trend;
  else if (d.open) view.open = view.open === Number(d.open) ? null : Number(d.open);
  else if (d.more !== undefined) view.more = !view.more;
  else { view.f = {}; view.open = null; }
  render();
}
dash.addEventListener('click', press);
dash.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('svg [data-f]')) { e.preventDefault(); press(e); } });
dash.addEventListener('change', (e) => {
  const k = e.target.dataset.s;
  if (!k) return;
  if (k === 'dir') { view.dir = e.target.value; view.f = {}; }
  else if (e.target.value === '') delete view.f[k];
  else view.f[k] = Number(e.target.value);
  view.open = null;
  render();
  $('[data-s="' + k + '"]').focus({ preventScroll: true });
});
dash.addEventListener('pointermove', (e) => {
  const b = e.pointerType === 'mouse' && e.target.closest('[data-tip]');
  tip.hidden = !b;
  if (!b) return;
  tip.textContent = b.dataset.tip;
  tip.style.transform = 'translate(' + Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 10) + 'px,' + Math.min(e.clientY + 16, innerHeight - tip.offsetHeight - 10) + 'px)';
});
dash.addEventListener('pointerleave', () => { tip.hidden = true; });
$('#filters').open = innerWidth > 1100;
render();
let width = innerWidth;
addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; render(); } });

// ---------- Quote form: not connected to an inbox yet ----------
$('#quote').addEventListener('submit', (e) => { e.preventDefault(); $('#sent').textContent = 'This is a draft site, so nothing was sent.'; });
}

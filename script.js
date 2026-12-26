// Services: switch each stage on or off
const parts = [...document.querySelectorAll('.part')];
const names = ['freight booking', 'loading', 'export and import', 'customs clearance', 'delivery'];
function showParts() {
  const on = names.filter((n, i) => parts[i].getAttribute('aria-pressed') === 'true');
  parts.forEach((p) => { p.querySelector('.who').textContent = p.getAttribute('aria-pressed') === 'true' ? 'TT handles it' : 'You keep it'; });
  const list = on.length > 1 ? on.slice(0, -1).join(', ') + ' and ' + on[on.length - 1] : on[0];
  document.getElementById('summary').textContent = on.length === names.length
    ? 'One team runs your shipment from booking to final destination.'
    : on.length ? 'TT handles ' + list + '. You keep the rest.' : 'Switch on at least one stage for TT to handle.';
}
parts.forEach((p) => p.addEventListener('click', () => { p.setAttribute('aria-pressed', String(p.getAttribute('aria-pressed') !== 'true')); showParts(); }));
document.getElementById('all').addEventListener('click', () => { parts.forEach((p) => p.setAttribute('aria-pressed', 'true')); showParts(); });

// Dashboards: switch between volumes, financials and trends (example data)
const tabs = [...document.querySelectorAll('.tab')];
tabs.forEach((t) => t.addEventListener('click', () => {
  tabs.forEach((x) => x.setAttribute('aria-pressed', String(x === t)));
  document.querySelectorAll('.panel').forEach((p) => { p.hidden = p.dataset.panel !== t.textContent.trim(); });
}));

// Quote form: not connected to an inbox yet
document.getElementById('quote').addEventListener('submit', (e) => {
  e.preventDefault();
  document.getElementById('sent').textContent = 'This is a draft site, so nothing was sent.';
});

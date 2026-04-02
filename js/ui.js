// ─── UI Helpers ────────────────────────────────────────────────────────────

let chartData = [];

function setMetric(id, value, type = 'neutral') {
  const el = $(id);
  el.textContent = value;
  el.className = 'mc-val' + (type !== 'neutral' ? ' ' + type : '');
}

function setPill(text, cls = '') {
  const p = $('status-pill');
  p.textContent = text;
  p.className = 'status-pill' + (cls ? ' ' + cls : '');
}

function logEvent(time, msg, variant = '') {
  const box = $('log-box');
  const ph  = box.querySelector('.log-placeholder');
  if (ph) ph.remove();

  const entry = document.createElement('div');
  entry.className = 'log-entry';

  const t   = document.createElement('span');
  t.className = 'log-t';
  t.textContent = `[t=${String(Math.floor(time)).padStart(3, '0')}]`;

  const m   = document.createElement('span');
  m.className = 'log-msg' + (variant ? ' ' + variant : '');
  m.innerHTML = msg;

  entry.appendChild(t);
  entry.appendChild(m);
  box.insertBefore(entry, box.firstChild);
}

function renderQueue(queue, time) {
  const qv = $('queue-vis');
  qv.innerHTML = '';
  if (queue.length === 0) {
    qv.innerHTML = '<span class="empty-msg">No customers waiting</span>';
    return;
  }
  queue.forEach(c => {
    const p = document.createElement('div');
    p.className = 'person person-wait';
    p.innerHTML = '&#128101;';
    p.title = `Customer #${c.id} — waiting ${fmt(time - c.arrivalTime)} min`;
    qv.appendChild(p);
  });
}

function renderServers(servers) {
  const sv = $('server-vis');
  sv.innerHTML = '';
  servers.forEach((c, i) => {
    const box = document.createElement('div');
    box.className = 'server-box' + (c ? ' busy' : '');

    const dot = document.createElement('div');
    dot.className = 'server-dot ' + (c ? 's-busy' : 's-free');

    const lbl = document.createElement('span');
    lbl.textContent = c ? `Server ${i + 1} — serving #${c.id}` : `Server ${i + 1} — free`;

    box.appendChild(dot);
    box.appendChild(lbl);
    sv.appendChild(box);
  });
}

function renderChart() {
  const wrap = $('chart-bars');
  wrap.innerHTML = '';
  if (chartData.length === 0) return;

  const maxQ = Math.max(...chartData.map(d => d.q), 1);
  const MAX_H = 88;

  chartData.forEach(d => {
    const bar = document.createElement('div');
    bar.className = 'cbar ' + (d.peak ? 'peak' : 'normal');
    bar.style.height = Math.max(2, Math.round((d.q / maxQ) * MAX_H)) + 'px';
    bar.title = `t=${Math.round(d.t)} min: ${d.q} in queue`;
    wrap.appendChild(bar);
  });
}

function resetUI() {
  ['m-wait', 'm-served', 'm-turned', 'm-util'].forEach(id => setMetric(id, '—'));
  $('queue-vis').innerHTML = '<span class="empty-msg">No customers yet — hit Run to start</span>';
  $('server-vis').innerHTML = '';
  $('chart-bars').innerHTML = '';
  $('log-box').innerHTML = '<div class="log-placeholder">Events will appear here during simulation...</div>';
  $('live-time').textContent = 't = 0 min';
  chartData = [];
  $('total-arrivals').textContent = 'Arrivals: 0';
  setPill('Ready');
}

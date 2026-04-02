// ─── Slider bindings ───────────────────────────────────────────────────────

const SLIDERS = [
  ['sl-servers',  'out-servers',  v => v],
  ['sl-arrival',  'out-arrival',  v => v],
  ['sl-service',  'out-service',  v => v],
  ['sl-capacity', 'out-capacity', v => v],
  ['sl-time',     'out-time',     v => v],
  ['sl-peak',     'out-peak',     v => v + 'x'],
];

SLIDERS.forEach(([slId, outId, fmt]) => {
  const sl = $(slId), out = $(outId);
  sl.addEventListener('input', () => { out.textContent = fmt(sl.value); });
});

// ─── Simulation state ──────────────────────────────────────────────────────

let simTimer  = null;
let isRunning = false;

// ─── Playback ──────────────────────────────────────────────────────────────

function playback(events, chartSnaps, stats, speed) {
  let idx       = 0;
  let chartIdx  = 0;
  let simQ      = [];
  let simSrv    = Array(parseInt($('sl-servers').value)).fill(null);
  let simServed = 0;
  let simTurned = 0;

  function step() {
    if (idx >= events.length) {
      // done
      renderFinalStats(stats);
      setPill('Done', 'done');
      $('btn-run').disabled = false;
      isRunning = false;
      return;
    }

    const ev = events[idx++];

    // sync chart data up to ev.t
    while (chartIdx < chartSnaps.length && chartSnaps[chartIdx].t <= ev.t) {
      chartData.push(chartSnaps[chartIdx++]);
    }

    $('live-time').textContent = `t = ${Math.floor(ev.t)} min`;

    // process event
    if (ev.type === 'serve') {
      simSrv[ev.server] = ev.cid;
      logEvent(ev.t, `Customer #${ev.cid} → Server ${ev.server + 1} (no wait)${ev.peak ? ' <span class="log-peak">peak</span>' : ''}`);

    } else if (ev.type === 'queue') {
      simQ.push(ev.cid);
      logEvent(ev.t, `Customer #${ev.cid} joins queue — ${ev.qlen} waiting${ev.peak ? ' <span class="log-peak">peak</span>' : ''}`);

    } else if (ev.type === 'done') {
      simSrv[ev.server] = null;
      simServed++;
      const ratingClass = ev.wait < parseInt($('sl-service').value) ? 'log-ok' : 'log-warn';
      logEvent(ev.t, `<span class="${ratingClass}">✓</span> Customer #${ev.cid} served — waited ${fmt(ev.wait)} min`);
      $('m-served').textContent = simServed;

    } else if (ev.type === 'turn') {
      simTurned++;
      logEvent(ev.t, `<span class="log-warn">✕</span> Customer #${ev.cid} turned away — queue full${ev.peak ? ' <span class="log-peak">peak</span>' : ''}`);
      $('m-turned').textContent = simTurned;
      const mt = $('m-turned');
      mt.className = 'mc-val ' + (simTurned === 0 ? '' : simTurned < 5 ? 'warn' : 'bad');

    } else if (ev.type === 'dequeue') {
      simQ = simQ.filter(id => id !== ev.cid);
      simSrv[ev.server] = ev.cid;
      logEvent(ev.t, `Customer #${ev.cid} moved from queue → Server ${ev.server + 1} (waited ${fmt(ev.wait)} min)`);
    }

    renderQueue(simQ.map(id => ({ id, arrivalTime: ev.t })), ev.t);
    renderServers(simSrv.map(id => (id !== null ? { id } : null)));
    renderChart();

    simTimer = setTimeout(step, speed);
  }

  step();
}

function renderFinalStats(stats) {
  const { avgWait, served, turnedAway, util, serviceTime, customerCount } = stats;

  setMetric('m-wait',   fmt(avgWait), avgWait < serviceTime ? 'good' : avgWait < serviceTime * 2 ? 'warn' : 'bad');
  setMetric('m-served', served);
  setMetric('m-turned', turnedAway, turnedAway === 0 ? 'good' : turnedAway < 5 ? 'warn' : 'bad');
  setMetric('m-util',   util + '%', util < 70 ? 'good' : util < 90 ? 'warn' : 'bad');

  $('total-arrivals').textContent = `Arrivals: ${customerCount}`;

}

// ─── Run ───────────────────────────────────────────────────────────────────

function runSimulation() {
  if (isRunning) return;
  isRunning = true;
  $('btn-run').disabled = true;
  resetUI();
  setPill('Running...', 'running');

  const params = {
    numServers:  parseInt($('sl-servers').value),
    baseArrival: parseFloat($('sl-arrival').value),
    serviceTime: parseInt($('sl-service').value),
    maxQueue:    parseInt($('sl-capacity').value),
    simDuration: parseInt($('sl-time').value),
    peakBoost:   parseFloat($('sl-peak').value),
  };

  const speed = parseInt($('sel-speed').value);

  logEvent(0, `Simulation started — ${params.numServers} server(s), ${params.baseArrival} arrivals/min, ${params.serviceTime} min avg service`);

  const { events, chartSnaps, stats, finalState } = buildEvents(params);

if (speed === 10) {
  // instant mode: skip playback, show final state
  chartData = chartSnaps;
  renderChart();
  renderFinalStats(stats);
  $('live-time').textContent = `t = ${params.simDuration} min`;
  renderQueue(finalState.queue, params.simDuration);
  renderServers(finalState.servers);
  logEvent(params.simDuration,
    `Simulation complete — ${stats.served} served, ${stats.turnedAway} turned away, avg wait ${fmt(stats.avgWait)} min`
  );
  setPill('Done', 'done');
  $('btn-run').disabled = false;
  isRunning = false;
  return;
}



  playback(events, chartSnaps, stats, speed);
}

// ─── Buttons ───────────────────────────────────────────────────────────────

$('btn-run').addEventListener('click', runSimulation);

$('btn-reset').addEventListener('click', () => {
  if (simTimer) { clearTimeout(simTimer); simTimer = null; }
  isRunning = false;
  $('btn-run').disabled = false;
  resetUI();
  renderServers(Array(parseInt($('sl-servers').value)).fill(null));
});

$('btn-clear-log').addEventListener('click', () => {
  $('log-box').innerHTML = '<div class="log-placeholder">Log cleared.</div>';
});

// ─── Init ──────────────────────────────────────────────────────────────────

resetUI();
renderServers(Array(parseInt($('sl-servers').value)).fill(null));

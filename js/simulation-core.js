// ─── Build all simulation events upfront (DES) ─────────────────────────────

function buildEvents(params) {
  const { numServers, baseArrival, serviceTime, maxQueue, simDuration, peakBoost } = params;
  const STEP        = 0.5;
  const PEAK_START  = simDuration * 0.30;
  const PEAK_END    = simDuration * 0.65;
  const isPeak      = t => t >= PEAK_START && t <= PEAK_END;

  let t              = 0;
  let localQueue     = [];        // { id, arrivalTime }
  let localServers   = Array(numServers).fill(null);  // { id, arrivalTime, waitTime, doneTime }
  let nextArrivalAt  = expRandom(baseArrival);
  let customerCount  = 0;
  let totalWait      = 0;
  let served         = 0;
  let turnedAway     = 0;
  let busyTime       = Array(numServers).fill(0);
  let chartSnaps     = [];
  let prevSnapT      = -999;
  let events         = [];        // events to replay in the UI

  // helper: push an event
  const ev = (type, data) => events.push({ t, type, ...data });

  while (t < simDuration) {
    const arrivalRate = isPeak(t) ? baseArrival * peakBoost : baseArrival;

    // --- tick servers: check for completions ---
    for (let s = 0; s < numServers; s++) {
      if (localServers[s] !== null) {
        busyTime[s] += STEP;
        if (t >= localServers[s].doneTime) {
          const c = localServers[s];
          totalWait += c.waitTime;
          served++;
          localServers[s] = null;
          ev('done', { server: s, cid: c.id, wait: c.waitTime });
        }
      }
    }

    // --- arrival ---
    if (t >= nextArrivalAt) {
      customerCount++;
      const cid         = customerCount;
      const freeServer  = localServers.findIndex(s => s === null);

      if (freeServer >= 0) {
        // go straight to a server
        const dur = serviceTime * (0.6 + Math.random() * 0.8);
        localServers[freeServer] = { id: cid, arrivalTime: t, waitTime: 0, doneTime: t + dur };
        ev('serve', { server: freeServer, cid, peak: isPeak(t) });
      } else if (localQueue.length < maxQueue) {
        // join the queue
        localQueue.push({ id: cid, arrivalTime: t });
        ev('queue', { cid, qlen: localQueue.length, peak: isPeak(t) });
      } else {
        // turned away — queue full
        turnedAway++;
        ev('turn', { cid, peak: isPeak(t) });
      }
      nextArrivalAt = t + expRandom(arrivalRate);
    }

    // --- dequeue: free server picks next in line ---
    for (let s = 0; s < numServers; s++) {
      if (localServers[s] === null && localQueue.length > 0) {
        const c    = localQueue.shift();
        c.waitTime = t - c.arrivalTime;
        const dur  = serviceTime * (0.6 + Math.random() * 0.8);
        localServers[s] = { ...c, doneTime: t + dur };
        ev('dequeue', { server: s, cid: c.id, wait: c.waitTime });
      }
    }

    // --- chart snapshot ---
    if (t - prevSnapT >= simDuration / 60) {
      chartSnaps.push({ t, q: localQueue.length, peak: isPeak(t) });
      prevSnapT = t;
    }

    t += STEP;
  }

  // final stats
  const avgWait = served > 0 ? totalWait / served : 0;
  const util    = Math.round(busyTime.reduce((a, b) => a + b, 0) / (numServers * simDuration) * 100);

return {
  events,
  chartSnaps,
  stats: { avgWait, served, turnedAway, util, serviceTime, customerCount },
  finalState: {
    queue: [...localQueue],
    servers: [...localServers]
  }
};
}

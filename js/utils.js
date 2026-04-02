// ─── Utility ───────────────────────────────────────────────────────────────

const $ = id => document.getElementById(id);

/** Exponential random variable: inter-arrival / service times */
function expRandom(rate) {
  return -Math.log(1 - Math.random()) / rate;
}

function fmt(n, dec = 1) {
  return Number(n).toFixed(dec);
}

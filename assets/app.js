// app.js — Interactive calculators, charts, simulation, and XLSX import

// Utils
const $ = (sel) => document.querySelector(sel);
const fmt = (n, digits = 2) =>
  typeof n === 'number' && isFinite(n) ? n.toLocaleString(undefined, { maximumFractionDigits: digits }) : '';

function toNumber(v) {
  const n = Number(String(v).replace(/[,\s]/g, ''));
  return isNaN(n) ? 0 : n;
}

function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }

function normKey(s) {
  return String(s || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9%]+/g, ' ')
    .replace(/\s+/g, ' ');
}

// Charts
let summaryChart, equityChart, rDistChart;

function initSummaryChart() {
  const ctx = document.getElementById('summaryChart');
  if (!ctx) return;
  summaryChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Risk Mgmt', 'Position Sizing', 'Expectancy'],
      datasets: [{
        data: [34, 33, 33],
        backgroundColor: ['#6ee7f0', '#9b8cff', '#5ac7ff'],
        borderWidth: 0,
      }]
    },
    options: {
      plugins: {
        legend: { labels: { color: '#a9afc6' } },
        tooltip: { callbacks: { label: (c) => `${c.label}: ${c.formattedValue}%` } }
      }
    }
  });
}

function initEquityChart() {
  equityChart = new Chart(document.getElementById('equityChart'), {
    type: 'line',
    data: {
      labels: [],
      datasets: [
        { label: '1% Risk', data: [], borderColor: '#6ee7f0', backgroundColor: 'rgba(110,231,240,.15)', tension: .25, fill: true },
        { label: '5% Risk', data: [], borderColor: '#9b8cff', backgroundColor: 'rgba(155,140,255,.15)', tension: .25, fill: true },
      ]
    },
    options: {
      scales: {
        x: { ticks: { color: '#a9afc6' }, grid: { color: 'rgba(38,48,94,.4)' } },
        y: { ticks: { color: '#a9afc6' }, grid: { color: 'rgba(38,48,94,.3)' } },
      },
      plugins: { legend: { labels: { color: '#a9afc6' } } }
    }
  });
}

function initRDistChart() {
  rDistChart = new Chart(document.getElementById('rDistChart'), {
    type: 'bar',
    data: { labels: [], datasets: [{ label: 'R Distribution', data: [], backgroundColor: '#5ac7ff' }] },
    options: {
      scales: {
        x: { ticks: { color: '#a9afc6' }, grid: { display: false } },
        y: { ticks: { color: '#a9afc6' }, grid: { color: 'rgba(38,48,94,.3)' } },
      },
      plugins: { legend: { labels: { color: '#a9afc6' } } }
    }
  });
}

// Calculators
function setupPositionSizing() {
  const btn = $('#ps_calc');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const equity = toNumber($('#ps_equity').value);
    const riskPct = toNumber($('#ps_risk_pct').value) / 100;
    const entry = toNumber($('#ps_entry').value);
    const stop = toNumber($('#ps_stop').value);

    const riskAmount = equity * riskPct;
    const tradeRiskPerUnit = Math.max(entry - stop, 0);
    const size = tradeRiskPerUnit > 0 ? Math.floor(riskAmount / tradeRiskPerUnit) : 0;
    const rIfTarget2R = tradeRiskPerUnit > 0 ? 2 : 0;

    $('#ps_result').innerHTML = `
      <div><strong>Risk Amount:</strong> ₹${fmt(riskAmount)}</div>
      <div><strong>Trade Risk/Unit:</strong> ₹${fmt(tradeRiskPerUnit)}</div>
      <div><strong>Position Size:</strong> ${fmt(size, 0)} shares</div>
    `;
  });
}

function setupExpectancy() {
  const btn = $('#ex_calc');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const winPct = toNumber($('#ex_win').value) / 100;
    const avgWin = toNumber($('#ex_avg_win').value);
    const lossPct = toNumber($('#ex_loss').value) / 100;
    const avgLoss = toNumber($('#ex_avg_loss').value);

    const expectancy = winPct * avgWin - lossPct * avgLoss;
    $('#ex_result').innerHTML = `<div><strong>Expectancy per Trade:</strong> ₹${fmt(expectancy)}</div>`;
  });
}

function setupRMultiple() {
  const btn = $('#r_calc');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const risk = toNumber($('#r_risk').value);
    const pl = toNumber($('#r_pl').value);
    const r = risk > 0 ? pl / risk : 0;
    const color = r >= 0 ? '#22c55e' : '#ef4444';
    $('#r_result').innerHTML = `<div><strong>R Multiple:</strong> <span style="color:${color}">${fmt(r)}</span> R</div>`;
  });
}

// Simulation
function runSimulation({ trades = 50, riskPct = 1, winPct = 40, avgWinR = 2, avgLossR = 1 }) {
  // Risk as fraction
  const rFrac = clamp(riskPct / 100, 0.0001, 0.2);
  const pWin = clamp(winPct / 100, 0, 1);

  let eq = 100; // start equity index
  const eqSeries = [eq];
  const rList = [];
  for (let i = 0; i < trades; i++) {
    const win = Math.random() < pWin;
    const r = win ? avgWinR : -avgLossR;
    rList.push(r);
    // Equity update with compounding on risk fraction of equity
    eq = eq * (1 + r * rFrac);
    eqSeries.push(eq);
  }
  return { eqSeries, rList };
}

function setupSimulation() {
  const btn = $('#sim_run');
  if (!btn) return;
  const labels = (n) => Array.from({ length: n + 1 }, (_, i) => i);

  btn.addEventListener('click', () => {
    const trades = Math.max(1, Math.floor(toNumber($('#sim_trades').value)));
    const winPct = toNumber($('#sim_win_pct').value);
    const avgWinR = toNumber($('#sim_avg_win_r').value);
    const avgLossR = toNumber($('#sim_avg_loss_r').value);

    const sim1 = runSimulation({ trades, riskPct: 1, winPct, avgWinR, avgLossR });
    const sim5 = runSimulation({ trades, riskPct: 5, winPct, avgWinR, avgLossR });

    // Equity chart
    equityChart.data.labels = labels(trades);
    equityChart.data.datasets[0].data = sim1.eqSeries;
    equityChart.data.datasets[1].data = sim5.eqSeries;
    equityChart.update();

    // R distribution chart (from 1% sim by default)
    const bins = binR(sim1.rList);
    rDistChart.data.labels = bins.labels;
    rDistChart.data.datasets[0].data = bins.counts;
    rDistChart.update();
  });
}

function binR(rList) {
  // Bin from -5R to +5R in 0.5 steps
  const step = 0.5;
  const minR = -5, maxR = 5;
  const bins = [];
  for (let x = minR; x < maxR; x += step) bins.push({ start: x, end: x + step, count: 0 });
  rList.forEach(r => {
    const idx = Math.floor((r - minR) / step);
    if (idx >= 0 && idx < bins.length) bins[idx].count++;
  });
  return {
    labels: bins.map(b => `${b.start.toFixed(1)} to ${(b.end).toFixed(1)} R`),
    counts: bins.map(b => b.count)
  };
}

// XLSX Import (SheetJS)
function setupXlsxImport() {
  const input = $('#xlsxInput');
  if (!input) return;
  input.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = await file.arrayBuffer();
      const wb = XLSX.read(data, { type: 'array' });
      const sheetName = wb.SheetNames[0];
      const ws = wb.Sheets[sheetName];
      const json = XLSX.utils.sheet_to_json(ws, { raw: true, defval: '' });

      // Attempt to map known keys
      const mapped = inferDataFromSheet(json);
      applyInferredToUI(mapped);

      // Build R distribution if columns include P/L and Risk
      if (mapped.rList && mapped.rList.length) {
        const bins = binR(mapped.rList);
        rDistChart.data.labels = bins.labels;
        rDistChart.data.datasets[0].data = bins.counts;
        rDistChart.update();
      }

      // Update hero summary chart to reflect presence of data
      if (summaryChart) {
        summaryChart.data.datasets[0].data = [33, 34, 33];
        summaryChart.update();
      }

    } catch (err) {
      console.error('XLSX parse error', err);
      alert('Could not parse the Excel file. Please ensure it is a valid .xlsx with headers.');
    }
  });
}

function inferDataFromSheet(rows) {
  if (!rows || !rows.length) return {};
  // Normalize header keys for first row to detect typical inputs
  const normRows = rows.map(r => {
    const o = {}; Object.keys(r).forEach(k => { o[normKey(k)] = r[k]; }); return o;
  });

  // Heuristics across all rows for best guess
  let equity, riskPct, entry, stop, winPct, avgWin, lossPct, avgLoss;
  let rList = [];

  normRows.forEach(r => {
    // Equity
    equity = equity ?? r['account equity'] ?? r['equity'] ?? r['capital'] ?? null;
    // Risk percent
    riskPct = riskPct ?? (r['risk % per trade'] ?? r['risk percent'] ?? r['risk %'] ?? r['risk'] ?? null);
    // Entry/Stop
    entry = entry ?? (r['entry price'] ?? r['entry'] ?? null);
    stop = stop ?? (r['stop loss'] ?? r['stop'] ?? null);
    // Expectancy fields
    winPct = winPct ?? (r['win%'] ?? r['win %'] ?? r['win rate %'] ?? r['win rate'] ?? null);
    avgWin = avgWin ?? (r['avg win (₹)'] ?? r['avg win'] ?? r['average win'] ?? null);
    lossPct = lossPct ?? (r['loss%'] ?? r['loss %'] ?? r['loss rate %'] ?? r['loss rate'] ?? null);
    avgLoss = avgLoss ?? (r['avg loss (₹)'] ?? r['avg loss'] ?? r['average loss'] ?? null);

    // R or P/L per trade
    const riskAmt = r['risk per trade (₹)'] ?? r['risk per trade'] ?? r['risk amount'] ?? r['risk (₹)'] ?? null;
    const pl = r['p/l (₹)'] ?? r['p/l'] ?? r['profit/loss'] ?? r['profit'] ?? r['loss'] ?? null;
    if (riskAmt != null && pl != null && toNumber(riskAmt) > 0) {
      rList.push(toNumber(pl) / toNumber(riskAmt));
    }
    const rVal = r['r'] ?? r['r-multiple'] ?? r['r multiple'] ?? null;
    if (rVal != null) rList.push(toNumber(rVal));
  });

  return {
    equity: toNumber(equity),
    riskPct: toNumber(riskPct),
    entry: toNumber(entry),
    stop: toNumber(stop),
    winPct: toNumber(winPct),
    avgWin: toNumber(avgWin),
    lossPct: toNumber(lossPct),
    avgLoss: toNumber(avgLoss),
    rList,
  };
}

function applyInferredToUI(d) {
  if (!d) return;
  if (d.equity) $('#ps_equity').value = d.equity;
  if (d.riskPct) $('#ps_risk_pct').value = d.riskPct;
  if (d.entry) $('#ps_entry').value = d.entry;
  if (d.stop) $('#ps_stop').value = d.stop;

  if (d.winPct) $('#ex_win').value = d.winPct;
  if (d.avgWin) $('#ex_avg_win').value = d.avgWin;
  if (d.lossPct) $('#ex_loss').value = d.lossPct;
  if (d.avgLoss) $('#ex_avg_loss').value = d.avgLoss;
}

// Init
window.addEventListener('DOMContentLoaded', () => {
  initSummaryChart();
  initEquityChart();
  initRDistChart();

  setupPositionSizing();
  setupExpectancy();
  setupRMultiple();
  setupSimulation();
  setupXlsxImport();
});

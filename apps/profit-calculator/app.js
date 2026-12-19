import { initAccessibleValidation } from '../../shared/form-validation.js';

const form = document.getElementById('tradeForm');
const entryInput = document.getElementById('entryPrice');
const exitInput = document.getElementById('exitPrice');
const capitalInput = document.getElementById('capital');
const leverageInput = document.getElementById('leverage');
const stopLossInput = document.getElementById('stopLoss');
const feePctInput = document.getElementById('feePct');
const presetChips = [...document.querySelectorAll('.preset-chip')];

const sampleBtn = document.getElementById('sampleBtn');
const emptySampleBtn = document.getElementById('emptySampleBtn');
const copySummaryBtn = document.getElementById('copySummaryBtn');
const resetBtn = document.getElementById('resetBtn');
const saveStatusText = document.getElementById('saveStatusText');
const ladderLegend = document.getElementById('ladderLegend');
let lastResult = null;

const STORAGE_KEY = 'tools_profit_calc_v1';

function saveInputs() {
  try {
    const payload = {
      side: form.elements.side.value,
      entryPrice: entryInput.value,
      exitPrice: exitInput.value,
      capital: capitalInput.value,
      leverage: leverageInput.value,
      stopLoss: stopLossInput.value,
      feePct: feePctInput.value,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    if (saveStatusText) saveStatusText.textContent = 'Saved on this device';
  } catch {
    if (saveStatusText) saveStatusText.textContent = 'Not saved';
  }
}

function loadSavedInputs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved.side === 'long' || saved.side === 'short') form.elements.side.value = saved.side;
    if (typeof saved.entryPrice === 'string') entryInput.value = saved.entryPrice;
    if (typeof saved.exitPrice === 'string') exitInput.value = saved.exitPrice;
    if (typeof saved.capital === 'string') capitalInput.value = saved.capital;
    if (typeof saved.leverage === 'string' && saved.leverage !== '') leverageInput.value = saved.leverage;
    if (typeof saved.stopLoss === 'string') stopLossInput.value = saved.stopLoss;
    if (typeof saved.feePct === 'string' && saved.feePct !== '') feePctInput.value = saved.feePct;
  } catch {
    // Ignore storage errors
  }
}

const outputEmpty = document.getElementById('outputEmpty');
const outputBody = document.getElementById('outputBody');
const heroResult = document.getElementById('heroResult');
const directionPill = document.getElementById('directionPill');
const roiBadge = document.getElementById('roiBadge');
const netPnlValue = document.getElementById('netPnlValue');
const finalEquityLine = document.getElementById('finalEquityLine');

const priceMovePct = document.getElementById('priceMovePct');
const ladderSpan = document.getElementById('ladderSpan');
const pinStop = document.getElementById('pinStop');
const pinEntry = document.getElementById('pinEntry');
const pinExit = document.getElementById('pinExit');
const warningBanner = document.getElementById('warningBanner');

const positionSizeVal = document.getElementById('positionSizeVal');
const unitsVal = document.getElementById('unitsVal');
const unlevPnlVal = document.getElementById('unlevPnlVal');
const unlevRoiVal = document.getElementById('unlevRoiVal');
const feesVal = document.getElementById('feesVal');
const breakevenVal = document.getElementById('breakevenVal');
const rrVal = document.getElementById('rrVal');
const liqVal = document.getElementById('liqVal');

/**
 * Pure calculation engine for long/short leveraged trade P&L, fees, breakeven, R:R, and liquidation.
 */
export function computeTrade({ side, entryPrice, exitPrice, capital, leverage, feePct = 0, stopLoss = null }) {
  const positionSize = capital * leverage;
  const units = positionSize / entryPrice;
  const unleveragedUnits = capital / entryPrice;

  const priceDiff = side === 'long' ? exitPrice - entryPrice : entryPrice - exitPrice;
  const priceMovePercent = ((exitPrice - entryPrice) / entryPrice) * 100;

  const grossLeveraged = units * priceDiff;
  const grossUnleveraged = unleveragedUnits * priceDiff;

  const feeRate = feePct / 100;
  const totalFees = (positionSize + units * exitPrice) * feeRate;
  const unleveragedFees = (capital + unleveragedUnits * exitPrice) * feeRate;

  const netLeveraged = grossLeveraged - totalFees;
  const netUnleveraged = grossUnleveraged - unleveragedFees;

  const roiLeveraged = (netLeveraged / capital) * 100;
  const roiUnleveraged = (netUnleveraged / capital) * 100;
  const finalEquity = capital + netLeveraged;

  const breakeven =
    side === 'long'
      ? (entryPrice * (1 + feeRate)) / (1 - feeRate)
      : (entryPrice * (1 - feeRate)) / (1 + feeRate);

  const liquidationPrice =
    leverage > 1
      ? side === 'long'
        ? Math.max(0, entryPrice * (1 - 1 / leverage))
        : entryPrice * (1 + 1 / leverage)
      : null;

  let stopWarning = null;
  let riskAmount = null;
  let rrRatio = null;

  if (stopLoss !== null && !Number.isNaN(stopLoss)) {
    const validDirection = side === 'long' ? stopLoss < entryPrice : stopLoss > entryPrice;
    if (!validDirection) {
      stopWarning =
        side === 'long'
          ? 'Stop-loss for a Long trade should be below the entry price.'
          : 'Stop-loss for a Short trade should be above the entry price.';
    } else {
      const stopFees = (positionSize + units * stopLoss) * feeRate;
      riskAmount = units * Math.abs(entryPrice - stopLoss) + stopFees;
      rrRatio = riskAmount > 0 ? netLeveraged / riskAmount : null;
    }
  }

  return {
    side,
    entryPrice,
    exitPrice,
    capital,
    leverage,
    positionSize,
    units,
    priceMovePercent,
    totalFees,
    netLeveraged,
    netUnleveraged,
    roiLeveraged,
    roiUnleveraged,
    finalEquity,
    breakeven,
    liquidationPrice,
    stopLoss,
    stopWarning,
    riskAmount,
    rrRatio,
  };
}

function fmtMoney(n, signed = false) {
  const abs = Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (n < 0) return `-$${abs}`;
  if (signed && n > 0) return `+$${abs}`;
  return `$${abs}`;
}

function fmtPrice(n) {
  if (n >= 1000) return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (n >= 1) return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 6 })}`;
}

function fmtUnits(n) {
  if (n >= 100) return n.toLocaleString('en-US', { maximumFractionDigits: 2 });
  if (n >= 1) return n.toLocaleString('en-US', { maximumFractionDigits: 4 });
  return n.toLocaleString('en-US', { maximumFractionDigits: 6 });
}

function fmtPct(n, signed = true) {
  const prefix = signed && n > 0 ? '+' : '';
  return `${prefix}${n.toFixed(2)}%`;
}

function updatePresetHighlight() {
  const current = parseFloat(leverageInput.value);
  presetChips.forEach((chip) => {
    chip.setAttribute('aria-pressed', String(parseFloat(chip.dataset.leverage) === current));
  });
}

function updatePriceLadder(result) {
  const points = [result.entryPrice, result.exitPrice];
  const hasValidStop = result.stopLoss !== null && !result.stopWarning;
  if (hasValidStop) points.push(result.stopLoss);

  const min = Math.min(...points);
  const max = Math.max(...points);
  const spread = max - min;
  const pad = spread > 0 ? spread * 0.12 : Math.max(result.entryPrice * 0.05, 1);
  const low = Math.max(0, min - pad);
  const high = max + pad;
  const range = high - low || 1;

  const toPct = (val) => `${Math.min(96, Math.max(4, ((val - low) / range) * 100))}%`;

  const entryPct = ((result.entryPrice - low) / range) * 100;
  const exitPct = ((result.exitPrice - low) / range) * 100;

  ladderSpan.style.left = `${Math.min(entryPct, exitPct)}%`;
  ladderSpan.style.width = `${Math.max(1.5, Math.abs(exitPct - entryPct))}%`;
  ladderSpan.classList.toggle('is-profit', result.netLeveraged > 0);
  ladderSpan.classList.toggle('is-loss', result.netLeveraged < 0);

  pinEntry.style.left = toPct(result.entryPrice);
  pinExit.style.left = toPct(result.exitPrice);

  if (hasValidStop) {
    pinStop.hidden = false;
    pinStop.style.left = toPct(result.stopLoss);
  } else {
    pinStop.hidden = true;
  }

  priceMovePct.textContent = `Price move: ${fmtPct(result.priceMovePercent)}`;

  if (ladderLegend) {
    const items = [];
    if (hasValidStop) items.push(`SL: ${fmtPrice(result.stopLoss)}`);
    items.push(`Entry: ${fmtPrice(result.entryPrice)}`);
    items.push(`Exit: ${fmtPrice(result.exitPrice)}`);
    ladderLegend.textContent = items.join('  ·  ');
  }
}

function readAndRender(persist = true) {
  updatePresetHighlight();
  if (persist) saveInputs();

  const side = form.elements.side.value;
  const entryPrice = parseFloat(entryInput.value);
  const exitPrice = parseFloat(exitInput.value);
  const capital = parseFloat(capitalInput.value);
  const leverage = parseFloat(leverageInput.value);
  const feePct = feePctInput.value.trim() === '' ? 0 : parseFloat(feePctInput.value);
  const stopLoss = stopLossInput.value.trim() === '' ? null : parseFloat(stopLossInput.value);

  const valid =
    entryPrice > 0 &&
    exitPrice >= 0 &&
    capital > 0 &&
    leverage >= 1 &&
    leverage <= 200 &&
    feePct >= 0 &&
    feePct <= 10 &&
    (stopLoss === null || stopLoss >= 0);

  if (!valid) {
    outputEmpty.hidden = false;
    outputBody.hidden = true;
    return;
  }

  const res = computeTrade({ side, entryPrice, exitPrice, capital, leverage, feePct, stopLoss });
  lastResult = res;

  outputEmpty.hidden = true;
  outputBody.hidden = false;

  heroResult.classList.toggle('is-profit', res.netLeveraged > 0);
  heroResult.classList.toggle('is-loss', res.netLeveraged < 0);

  directionPill.textContent = `${side.toUpperCase()} · ${leverage}×`;
  roiBadge.textContent = fmtPct(res.roiLeveraged);
  netPnlValue.textContent = fmtMoney(res.netLeveraged, true);
  finalEquityLine.textContent = `Ending equity: ${fmtMoney(res.finalEquity)}`;

  positionSizeVal.textContent = fmtMoney(res.positionSize);
  unitsVal.textContent = fmtUnits(res.units);
  unlevPnlVal.textContent = fmtMoney(res.netUnleveraged, true);
  unlevRoiVal.textContent = fmtPct(res.roiUnleveraged);
  feesVal.textContent = fmtMoney(res.totalFees);
  breakevenVal.textContent = fmtPrice(res.breakeven);
  liqVal.textContent = res.liquidationPrice !== null ? fmtPrice(res.liquidationPrice) : 'None (1× spot)';

  if (res.rrRatio !== null) {
    rrVal.textContent = res.rrRatio > 0 ? `1 : ${res.rrRatio.toFixed(2)}` : `${res.rrRatio.toFixed(2)}R (loss)`;
  } else {
    rrVal.textContent = 'Add stop-loss';
  }

  const warnings = [];
  if (res.stopWarning) warnings.push(res.stopWarning);
  if (res.finalEquity <= 0) {
    warnings.push('Loss exceeds initial capital — position would be liquidated before reaching this exit price.');
  }
  if (warnings.length) {
    warningBanner.hidden = false;
    warningBanner.textContent = warnings.join(' ');
  } else {
    warningBanner.hidden = true;
    warningBanner.textContent = '';
  }

  updatePriceLadder(res);
}

presetChips.forEach((chip) => {
  chip.addEventListener('click', () => {
    leverageInput.value = chip.dataset.leverage;
    readAndRender();
  });
});

function loadSampleTrade() {
  form.elements.side.value = 'long';
  entryInput.value = '64000';
  exitInput.value = '68500';
  capitalInput.value = '1000';
  leverageInput.value = '5';
  stopLossInput.value = '62500';
  feePctInput.value = '0.1';
  readAndRender();
}

sampleBtn.addEventListener('click', loadSampleTrade);
if (emptySampleBtn) emptySampleBtn.addEventListener('click', loadSampleTrade);

if (copySummaryBtn) {
  copySummaryBtn.addEventListener('click', async () => {
    if (!lastResult) return;
    const r = lastResult;
    const lines = [
      `${r.side.toUpperCase()} ${r.leverage}x | Entry ${fmtPrice(r.entryPrice)} -> Exit ${fmtPrice(r.exitPrice)}`,
      `Net P&L: ${fmtMoney(r.netLeveraged, true)} (${fmtPct(r.roiLeveraged)}) | Ending equity: ${fmtMoney(r.finalEquity)}`,
      `Position: ${fmtMoney(r.positionSize)} (${fmtUnits(r.units)} units) | Fees: ${fmtMoney(r.totalFees)} | Breakeven: ${fmtPrice(r.breakeven)}`,
    ];
    if (r.rrRatio !== null) lines.push(`Risk / Reward: 1 : ${r.rrRatio.toFixed(2)}`);
    if (r.liquidationPrice !== null) lines.push(`Est. liquidation: ${fmtPrice(r.liquidationPrice)}`);
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      copySummaryBtn.textContent = 'Copied';
      setTimeout(() => { copySummaryBtn.textContent = 'Copy summary'; }, 1800);
    } catch {
      copySummaryBtn.textContent = 'Copy failed';
      setTimeout(() => { copySummaryBtn.textContent = 'Copy summary'; }, 1800);
    }
  });
}

resetBtn.addEventListener('click', () => {
  form.reset();
  leverageInput.value = '1';
  feePctInput.value = '0';
  lastResult = null;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  readAndRender(false);
});

form.addEventListener('input', () => readAndRender(true));
form.addEventListener('change', () => readAndRender(true));
form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!form.reportValidity()) return;
  readAndRender(true);
});

initAccessibleValidation(form);
loadSavedInputs();
readAndRender(false);

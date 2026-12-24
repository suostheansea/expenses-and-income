export const DEFAULT_APP_YEAR = 2027;
export const DEFAULT_APP_MONTH = '2027-01';

export function toUSD(amount, currency, exchangeRate) {
  const num = Number(amount) || 0;
  const rate = Number(exchangeRate) || 4000;
  return currency === 'KHR' ? num / rate : num;
}

export function fromUSD(usdAmount, targetCurrency, exchangeRate) {
  const num = Number(usdAmount) || 0;
  const rate = Number(exchangeRate) || 4000;
  return targetCurrency === 'KHR' ? num * rate : num;
}

export function convertAmount(amount, fromCurrency, toCurrency, exchangeRate) {
  if (fromCurrency === toCurrency) return Number(amount) || 0;
  const usd = toUSD(amount, fromCurrency, exchangeRate);
  return fromUSD(usd, toCurrency, exchangeRate);
}

export function formatMoney(amount, currency, { showSign = false } = {}) {
  const num = Number(amount) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : showSign && num > 0 ? '+' : '';

  if (currency === 'KHR') {
    const rounded = Math.round(abs);
    return `${sign}${rounded.toLocaleString('en-US')} ៛`;
  }

  return `${sign}$${abs.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatCompactMoney(amount, currency) {
  const num = Number(amount) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';

  if (currency === 'KHR') {
    if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M ៛`;
    if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)}k ៛`;
    return `${sign}${Math.round(abs)} ៛`;
  }

  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}k`;
  return `${sign}$${Math.round(abs)}`;
}

export function getCurrentMonthKey() {
  const now = new Date();
  if (now.getFullYear() < DEFAULT_APP_YEAR) {
    return DEFAULT_APP_MONTH;
  }
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function shiftMonthKey(monthKey, delta) {
  const [year, month] = monthKey.split('-').map(Number);
  const d = new Date(year, month - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey, t) {
  if (monthKey === 'ALL') return t.actions.allTime;
  const [year, month] = monthKey.split('-').map(Number);
  return `${t.months[month - 1]} ${year}`;
}

export function getDefaultDateForMonth(monthKey) {
  const now = new Date();
  if (monthKey && monthKey !== 'ALL' && /^\d{4}-\d{2}$/.test(monthKey)) {
    const [y, m] = monthKey.split('-').map(Number);
    if (now.getFullYear() === y && now.getMonth() + 1 === m) {
      return `${y}-${String(m).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    }
    return `${monthKey}-01`;
  }
  if (now.getFullYear() < DEFAULT_APP_YEAR) {
    return `${DEFAULT_APP_MONTH}-01`;
  }
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function formatDateDisplay(dateStr, lang, t) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) return dateStr;

  const monthName = t.monthsShort[month - 1];
  return lang === 'km' ? `${day} ${monthName} ${year}` : `${monthName} ${day}, ${year}`;
}

export function getTodayISO() {
  return getDefaultDateForMonth(getCurrentMonthKey());
}

/**
 * Computes exact running remaining balance after each transaction in chronological order.
 * Returns array annotated with balanceAfterUsd, balanceAfterMain, balanceAfterSub.
 */
export function computeRunningBalances(
  transactions,
  exchangeRate,
  displayCurrency,
  { descending = false } = {}
) {
  const secondaryCurrency = displayCurrency === 'USD' ? 'KHR' : 'USD';
  const sortedAsc = [...transactions].sort((a, b) => {
    const dateCmp = (a.date || '').localeCompare(b.date || '');
    if (dateCmp !== 0) return dateCmp;
    const createdCmp = (a.createdAt || 0) - (b.createdAt || 0);
    if (createdCmp !== 0) return createdCmp;
    return (a.id || '').localeCompare(b.id || '');
  });

  let runningUsd = 0;
  const annotated = sortedAsc.map((tx, idx) => {
    const usd = toUSD(tx.amount, tx.currency, exchangeRate);
    runningUsd += tx.type === 'income' ? usd : -usd;
    return {
      ...tx,
      stepNumber: idx + 1,
      usdAmount: usd,
      balanceAfterUsd: runningUsd,
      balanceAfterMain: fromUSD(runningUsd, displayCurrency, exchangeRate),
      balanceAfterSub: fromUSD(runningUsd, secondaryCurrency, exchangeRate),
    };
  });

  return descending ? annotated.reverse() : annotated;
}


import { DEFAULT_CATEGORIES } from '../data/categories';
import { toUSD } from './currency';

// Fresh v2 storage key for 2027 clean start (no pre-loaded sample data)
const STORAGE_KEY = 'luyknhom_finance_2027_v2';

export const DEFAULT_SETTINGS = {
  lang: 'km',
  displayCurrency: 'USD',
  exchangeRate: 4000,
  theme: 'light',
};

export function createEmptyState() {
  return {
    transactions: [],
    budgets: [],
    categories: DEFAULT_CATEGORIES,
    settings: DEFAULT_SETTINGS,
  };
}

export function loadAppState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createEmptyState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }

    const parsed = JSON.parse(raw);
    return {
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      budgets: Array.isArray(parsed.budgets) ? parsed.budgets : [],
      categories:
        Array.isArray(parsed.categories) && parsed.categories.length > 0
          ? parsed.categories
          : DEFAULT_CATEGORIES,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
      },
    };
  } catch {
    return createEmptyState();
  }
}

export function saveAppState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Failed to save to localStorage:', err);
  }
}

export function exportTransactionsToCSV(transactions, categories, exchangeRate, lang) {
  const catMap = Object.fromEntries(categories.map((c) => [c.id, c]));
  const headers = [
    'Date',
    'Type',
    'Title',
    'Category',
    'Amount',
    'Currency',
    'USD Equivalent',
    'Payment Method',
    'Note',
  ];

  const escapeCsv = (val) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((tx) => {
      const cat = catMap[tx.categoryId];
      const catName = cat ? (lang === 'km' ? cat.nameKm : cat.nameEn) : tx.categoryId;
      const usdEq = toUSD(tx.amount, tx.currency, exchangeRate).toFixed(2);
      return [
        tx.date,
        tx.type,
        tx.title || catName,
        catName,
        tx.amount,
        tx.currency,
        usdEq,
        tx.paymentMethod || 'cash',
        tx.note || '',
      ]
        .map(escapeCsv)
        .join(',');
    });

  // Add UTF-8 BOM so Khmer script opens cleanly in Microsoft Excel
  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
  triggerDownload(
    csvContent,
    `expenses-and-income-2027-${new Date().toISOString().slice(0, 10)}.csv`,
    'text/csv;charset=utf-8;'
  );
}

export function exportBackupJSON(state) {
  const payload = {
    version: 2,
    year: 2027,
    exportedAt: new Date().toISOString(),
    ...state,
  };
  triggerDownload(
    JSON.stringify(payload, null, 2),
    `expenses-and-income-2027-backup-${new Date().toISOString().slice(0, 10)}.json`,
    'application/json'
  );
}

function triggerDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

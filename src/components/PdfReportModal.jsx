import React, { useMemo } from 'react';
import { X, Printer, FileDown, ArrowLeft } from 'lucide-react';
import {
  toUSD,
  fromUSD,
  formatMoney,
  formatMonthLabel,
  formatDateDisplay,
  computeRunningBalances,
} from '../utils/currency';

export function PdfReportModal({
  isOpen,
  monthKey,
  transactions,
  categories,
  settings,
  t,
  onClose,
}) {
  const { displayCurrency, exchangeRate, lang } = settings;
  const secondaryCurrency = displayCurrency === 'USD' ? 'KHR' : 'USD';

  const catMap = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.id, c])),
    [categories]
  );

  const monthTxs = useMemo(() => {
    if (!monthKey || monthKey === 'ALL') return transactions;
    return transactions.filter((tx) => tx.date?.startsWith(monthKey));
  }, [transactions, monthKey]);

  const ledger = useMemo(
    () => computeRunningBalances(monthTxs, exchangeRate, displayCurrency, { descending: false }),
    [monthTxs, exchangeRate, displayCurrency]
  );

  const { totals, incomeCats, expenseCats } = useMemo(() => {
    let incUsd = 0;
    let expUsd = 0;
    const catSumsUsd = {};
    const catCounts = {};

    for (const tx of monthTxs) {
      const usd = toUSD(tx.amount, tx.currency, exchangeRate);
      catSumsUsd[tx.categoryId] = (catSumsUsd[tx.categoryId] || 0) + usd;
      catCounts[tx.categoryId] = (catCounts[tx.categoryId] || 0) + 1;
      if (tx.type === 'income') incUsd += usd;
      else expUsd += usd;
    }

    const netUsd = incUsd - expUsd;

    const buildCatRows = (type, totalTypeUsd) =>
      categories
        .filter((c) => c.type === type && (catCounts[c.id] || 0) > 0)
        .map((c) => {
          const usd = catSumsUsd[c.id] || 0;
          return {
            id: c.id,
            name: lang === 'km' ? c.nameKm : c.nameEn,
            count: catCounts[c.id] || 0,
            main: fromUSD(usd, displayCurrency, exchangeRate),
            sub: fromUSD(usd, secondaryCurrency, exchangeRate),
            pct: totalTypeUsd > 0 ? Math.round((usd / totalTypeUsd) * 100) : 0,
          };
        })
        .sort((a, b) => b.main - a.main);

    return {
      totals: {
        incomeMain: fromUSD(incUsd, displayCurrency, exchangeRate),
        incomeSub: fromUSD(incUsd, secondaryCurrency, exchangeRate),
        expenseMain: fromUSD(expUsd, displayCurrency, exchangeRate),
        expenseSub: fromUSD(expUsd, secondaryCurrency, exchangeRate),
        remainingMain: fromUSD(netUsd, displayCurrency, exchangeRate),
        remainingSub: fromUSD(netUsd, secondaryCurrency, exchangeRate),
      },
      incomeCats: buildCatRows('income', incUsd),
      expenseCats: buildCatRows('expense', expUsd),
    };
  }, [monthTxs, categories, exchangeRate, displayCurrency, secondaryCurrency, lang]);

  if (!isOpen) return null;

  const periodLabel = formatMonthLabel(monthKey || 'ALL', t);
  const generatedDate = new Date().toLocaleDateString(lang === 'km' ? 'km-KH' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const handlePrintPdf = () => {
    const prevTitle = document.title;
    document.title = `${t.appName} - ${periodLabel}`;
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 300);
  };

  return (
    <div className="modal-backdrop pdf-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="pdf-modal-shell" onClick={(e) => e.stopPropagation()}>
        {/* Top Action Bar (hidden during print) */}
        <div className="pdf-toolbar no-print">
          <div className="pdf-toolbar-left">
            <FileDown size={20} className="accent-icon" />
            <div>
              <strong>
                {t.pdf.modalTitle} — {periodLabel}
              </strong>
              <p className="pdf-hint-text">{t.pdf.hint}</p>
            </div>
          </div>

          <div className="pdf-toolbar-actions">
            <button type="button" className="btn-secondary sm" onClick={onClose}>
              <ArrowLeft size={15} />
              <span>{t.actions.back}</span>
            </button>
            <button type="button" className="btn-primary" onClick={handlePrintPdf}>
              <Printer size={16} />
              <span>{t.pdf.saveAsPdf}</span>
            </button>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Printable A4 Sheet */}
        <div className="pdf-scroll-area">
          <div className="pdf-sheet" id="printable-pdf-sheet">
            <div className="pdf-sheet-header">
              <div>
                <div className="pdf-brand-pill">{t.appName}</div>
                <h1>{t.pdf.reportTitle}</h1>
                <div className="pdf-meta-row">
                  <span>
                    {t.pdf.periodLabel}: <strong>{periodLabel}</strong>
                  </span>
                  <span>•</span>
                  <span className="tabular">
                    {t.pdf.rateLabel}: 1 USD = {exchangeRate.toLocaleString()} ៛
                  </span>
                </div>
              </div>
              <div className="pdf-date-box">
                <div className="pdf-date-label">{t.pdf.generatedOn}</div>
                <strong>{generatedDate}</strong>
              </div>
            </div>

            {/* 3 Summary Boxes */}
            <div className="pdf-section-title">{t.pdf.summarySection}</div>
            <div className="pdf-kpi-grid">
              <div className="pdf-kpi-box income">
                <div className="pdf-kpi-label">{t.kpi.totalIncome}</div>
                <div className="pdf-kpi-val tabular">
                  +{formatMoney(totals.incomeMain, displayCurrency)}
                </div>
                <div className="pdf-kpi-sub tabular">
                  ≈ {formatMoney(totals.incomeSub, secondaryCurrency)}
                </div>
              </div>

              <div className="pdf-kpi-box expense">
                <div className="pdf-kpi-label">{t.kpi.totalExpense}</div>
                <div className="pdf-kpi-val tabular">
                  -{formatMoney(totals.expenseMain, displayCurrency)}
                </div>
                <div className="pdf-kpi-sub tabular">
                  ≈ {formatMoney(totals.expenseSub, secondaryCurrency)}
                </div>
              </div>

              <div className="pdf-kpi-box remaining">
                <div className="pdf-kpi-label">{t.kpi.netBalance}</div>
                <div
                  className={`pdf-kpi-val tabular ${
                    totals.remainingMain < 0 ? 'negative' : ''
                  }`}
                >
                  {formatMoney(totals.remainingMain, displayCurrency)}
                </div>
                <div className="pdf-kpi-sub tabular">
                  ≈ {formatMoney(totals.remainingSub, secondaryCurrency)}
                </div>
              </div>
            </div>

            {/* Separated Category Summary */}
            {(incomeCats.length > 0 || expenseCats.length > 0) && (
              <>
                <div className="pdf-section-title">{t.pdf.categorySection}</div>
                <div className="pdf-cat-split">
                  <div className="pdf-cat-box">
                    <div className="pdf-cat-box-head income">{t.modal.income}</div>
                    {incomeCats.length === 0 ? (
                      <div className="pdf-empty-sm">—</div>
                    ) : (
                      <table className="pdf-mini-table">
                        <tbody>
                          {incomeCats.map((c) => (
                            <tr key={c.id}>
                              <td>{c.name}</td>
                              <td className="num tabular">{c.pct}%</td>
                              <td className="num tabular income-text">
                                <strong>{formatMoney(c.main, displayCurrency)}</strong>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>

                  <div className="pdf-cat-box">
                    <div className="pdf-cat-box-head expense">{t.modal.expense}</div>
                    {expenseCats.length === 0 ? (
                      <div className="pdf-empty-sm">—</div>
                    ) : (
                      <table className="pdf-mini-table">
                        <tbody>
                          {expenseCats.map((c) => (
                            <tr key={c.id}>
                              <td>{c.name}</td>
                              <td className="num tabular">{c.pct}%</td>
                              <td className="num tabular expense-text">
                                <strong>{formatMoney(c.main, displayCurrency)}</strong>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* Detailed Cashbook Ledger with Remaining Balance */}
            <div className="pdf-section-title">{t.pdf.ledgerSection}</div>
            {ledger.length === 0 ? (
              <div className="pdf-empty-ledger">{t.pdf.noRecords}</div>
            ) : (
              <table className="pdf-ledger-table">
                <thead>
                  <tr>
                    <th style={{ width: '42px' }}>{t.monthly.colNo}</th>
                    <th style={{ width: '112px' }}>{t.monthly.colDate}</th>
                    <th>{t.monthly.colTitle}</th>
                    <th>{t.monthly.colCategory}</th>
                    <th className="num">{t.monthly.colIncome}</th>
                    <th className="num">{t.monthly.colExpense}</th>
                    <th className="num">{t.monthly.colRemaining}</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.map((tx) => {
                    const cat = catMap[tx.categoryId];
                    const catName = cat
                      ? lang === 'km'
                        ? cat.nameKm
                        : cat.nameEn
                      : tx.categoryId;
                    return (
                      <tr key={tx.id}>
                        <td className="tabular">{tx.stepNumber}</td>
                        <td className="tabular">{formatDateDisplay(tx.date, lang, t)}</td>
                        <td>
                          <div className="pdf-tx-title">{tx.title || catName}</div>
                          {tx.note && <div className="pdf-tx-note">{tx.note}</div>}
                        </td>
                        <td>{catName}</td>
                        <td className="num tabular income-text">
                          {tx.type === 'income' ? `+${formatMoney(tx.amount, tx.currency)}` : '—'}
                        </td>
                        <td className="num tabular expense-text">
                          {tx.type === 'expense' ? `-${formatMoney(tx.amount, tx.currency)}` : '—'}
                        </td>
                        <td
                          className={`num tabular pdf-balance-cell ${
                            tx.balanceAfterMain < 0 ? 'expense-text' : ''
                          }`}
                        >
                          <strong>{formatMoney(tx.balanceAfterMain, displayCurrency)}</strong>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

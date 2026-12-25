import React, { useState, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CalendarRange,
  BarChart3,
  Flame,
  Plus,
  ArrowRight,
  ArrowLeft,
  TrendingDown,
  TrendingUp,
  FileDown,
} from 'lucide-react';
import { CategoryIcon } from './CategoryIcon';
import { CashbookTable } from './CashbookTable';
import {
  DEFAULT_APP_YEAR,
  toUSD,
  fromUSD,
  formatMoney,
  computeRunningBalances,
} from '../utils/currency';

export function MonthlySummaryView({
  allTransactions,
  categories,
  settings,
  t,
  onBack,
  onJumpToMonth,
  onOpenAdd,
  onEditTx,
  onDeleteTx,
  onOpenPdf,
}) {
  const { displayCurrency, exchangeRate, lang } = settings;
  const secondaryCurrency = displayCurrency === 'USD' ? 'KHR' : 'USD';

  const [selectedYear, setSelectedYear] = useState(DEFAULT_APP_YEAR);
  const [activeMode, setActiveMode] = useState('expense'); // 'expense' | 'income'
  const [selectedMonthIdx, setSelectedMonthIdx] = useState(0); // 0 = Jan 2027

  const catMap = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.id, c])),
    [categories]
  );

  const modeCategories = useMemo(
    () => categories.filter((c) => c.type === activeMode),
    [categories, activeMode]
  );

  // Build clean 12-month data for selectedYear (tracks BOTH income & expense + remaining per month!)
  const monthlyData = useMemo(() => {
    const months = Array.from({ length: 12 }, (_, idx) => {
      const mNum = idx + 1;
      const key = `${selectedYear}-${String(mNum).padStart(2, '0')}`;
      return {
        key,
        monthIndex: idx,
        label: t.months[idx],
        incomeUsd: 0,
        expenseUsd: 0,
        totalUsd: 0,
        count: 0,
        txs: [],
        catTotalsUsd: {},
        catCounts: {},
      };
    });

    for (const tx of allTransactions) {
      if (!tx.date || !tx.date.startsWith(`${selectedYear}-`)) continue;
      const mIdx = Number(tx.date.slice(5, 7)) - 1;
      if (mIdx < 0 || mIdx > 11) continue;
      const usd = toUSD(tx.amount, tx.currency, exchangeRate);
      months[mIdx].txs.push(tx);
      if (tx.type === 'income') months[mIdx].incomeUsd += usd;
      else months[mIdx].expenseUsd += usd;

      if (tx.type === activeMode) {
        months[mIdx].totalUsd += usd;
        months[mIdx].count += 1;
        months[mIdx].catTotalsUsd[tx.categoryId] =
          (months[mIdx].catTotalsUsd[tx.categoryId] || 0) + usd;
        months[mIdx].catCounts[tx.categoryId] =
          (months[mIdx].catCounts[tx.categoryId] || 0) + 1;
      }
    }

    return months.map((m) => {
      const totalMain = fromUSD(m.totalUsd, displayCurrency, exchangeRate);
      const totalSub = fromUSD(m.totalUsd, secondaryCurrency, exchangeRate);
      const remainingMain = fromUSD(m.incomeUsd - m.expenseUsd, displayCurrency, exchangeRate);
      const incomeMain = fromUSD(m.incomeUsd, displayCurrency, exchangeRate);
      const expenseMain = fromUSD(m.expenseUsd, displayCurrency, exchangeRate);

      const categoryCards = modeCategories
        .map((cat) => {
          const usd = m.catTotalsUsd[cat.id] || 0;
          return {
            ...cat,
            name: lang === 'km' ? cat.nameKm : cat.nameEn,
            count: m.catCounts[cat.id] || 0,
            amountMain: fromUSD(usd, displayCurrency, exchangeRate),
            amountSub: fromUSD(usd, secondaryCurrency, exchangeRate),
            percent: m.totalUsd > 0 ? Math.round((usd / m.totalUsd) * 100) : 0,
          };
        })
        .sort((a, b) => b.amountMain - a.amountMain);

      return {
        ...m,
        totalMain,
        totalSub,
        incomeMain,
        expenseMain,
        remainingMain,
        categoryCards,
      };
    });
  }, [
    allTransactions,
    selectedYear,
    activeMode,
    displayCurrency,
    secondaryCurrency,
    exchangeRate,
    modeCategories,
    lang,
    t,
  ]);

  const summary = useMemo(() => {
    const activeMonths = monthlyData.filter((m) => m.totalUsd > 0);
    const yearlyUsd = activeMonths.reduce((s, m) => s + m.totalUsd, 0);
    const avgUsd = activeMonths.length > 0 ? yearlyUsd / activeMonths.length : 0;

    let highest = null;
    for (const m of activeMonths) {
      if (!highest || m.totalUsd > highest.totalUsd) highest = m;
    }

    return {
      activeCount: activeMonths.length,
      yearlyMain: fromUSD(yearlyUsd, displayCurrency, exchangeRate),
      yearlySub: fromUSD(yearlyUsd, secondaryCurrency, exchangeRate),
      avgMain: fromUSD(avgUsd, displayCurrency, exchangeRate),
      avgSub: fromUSD(avgUsd, secondaryCurrency, exchangeRate),
      highest,
    };
  }, [monthlyData, displayCurrency, secondaryCurrency, exchangeRate]);

  const selectedMonth = monthlyData[selectedMonthIdx] || monthlyData[0];
  const isExpense = activeMode === 'expense';

  const selectedMonthCashbook = useMemo(
    () =>
      computeRunningBalances(selectedMonth.txs, exchangeRate, displayCurrency, {
        descending: false,
      }),
    [selectedMonth.txs, exchangeRate, displayCurrency]
  );

  const handleDeleteRow = (tx) => {
    if (window.confirm(t.transactions.deleteConfirm)) {
      onDeleteTx(tx.id);
    }
  };

  return (
    <div className="view-stack">
      {/* Header + Year Switcher */}
      <div className="section-banner">
        <div className="section-banner-with-back">
          <button type="button" className="btn-back" onClick={onBack}>
            <ArrowLeft size={16} />
            <span>{t.actions.back}</span>
          </button>
          <div>
            <h2>
              {isExpense ? t.monthly.expenseTab : t.monthly.incomeTab} ({selectedYear})
            </h2>
            <p className="muted-text">{t.monthly.selectMonthHint}</p>
          </div>
        </div>

        <div className="year-switcher">
          <button
            type="button"
            className="icon-btn subtle"
            onClick={() => setSelectedYear((y) => y - 1)}
            aria-label="Previous year"
          >
            <ChevronLeft size={18} />
          </button>
          <span className="year-label tabular">{selectedYear}</span>
          <button
            type="button"
            className="icon-btn subtle"
            onClick={() => setSelectedYear((y) => y + 1)}
            aria-label="Next year"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* Strict Separation Tabs: Monthly Expenses vs Monthly Income */}
      <div className="mode-tabs-bar">
        <button
          type="button"
          className={`mode-tab-btn expense ${isExpense ? 'active' : ''}`}
          onClick={() => setActiveMode('expense')}
        >
          <TrendingDown size={18} />
          <span>{t.monthly.expenseTab}</span>
        </button>
        <button
          type="button"
          className={`mode-tab-btn income ${!isExpense ? 'active' : ''}`}
          onClick={() => setActiveMode('income')}
        >
          <TrendingUp size={18} />
          <span>{t.monthly.incomeTab}</span>
        </button>
      </div>

      {/* Clean 3-Card Yearly Strip */}
      <section className="kpi-grid">
        <div className={`kpi-card ${isExpense ? 'monthly-hero-card' : 'monthly-income-card'}`}>
          <div className="kpi-top">
            <span className="kpi-label">
              {isExpense ? t.monthly.yearlyExpense : t.monthly.yearlyIncome} {selectedYear}
            </span>
            <span className={`kpi-icon-badge ${isExpense ? 'expense' : 'income'}`}>
              <CalendarRange size={18} />
            </span>
          </div>
          <div className={`kpi-value tabular ${isExpense ? 'expense-text' : 'income-text'}`}>
            {formatMoney(summary.yearlyMain, displayCurrency)}
          </div>
          <div className="kpi-sub-row">
            <span className="kpi-sub-currency tabular">
              ≈ {formatMoney(summary.yearlySub, secondaryCurrency)}
            </span>
            <span className="kpi-count tabular">
              {summary.activeCount} {t.monthly.monthsWithSpending}
            </span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">{t.monthly.avgMonthly}</span>
            <span className="kpi-icon-badge balance">
              <BarChart3 size={18} />
            </span>
          </div>
          <div className="kpi-value tabular">
            {formatMoney(summary.avgMain, displayCurrency)}
          </div>
          <div className="kpi-sub-row">
            <span className="kpi-sub-currency tabular">
              ≈ {formatMoney(summary.avgSub, secondaryCurrency)}
            </span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">
              {isExpense ? t.monthly.highestMonth : t.monthly.highestIncomeMonth}
            </span>
            <span className="kpi-icon-badge warning">
              <Flame size={18} />
            </span>
          </div>
          <div className="kpi-value tabular">
            {summary.highest
              ? formatMoney(summary.highest.totalMain, displayCurrency)
              : formatMoney(0, displayCurrency)}
          </div>
          <div className="kpi-sub-row">
            <span className="kpi-sub-currency">
              {summary.highest ? `${summary.highest.label} ${selectedYear}` : '—'}
            </span>
          </div>
        </div>
      </section>

      {/* Clean 12-Month Grid (Jan - Dec) — Each Month Separated with PDF button */}
      <section className="card">
        <div className="card-header">
          <h3>
            {isExpense ? t.monthly.expenseTab : t.monthly.incomeTab} — {selectedYear}
          </h3>
        </div>

        <div className="months-12-grid">
          {monthlyData.map((m) => {
            const isSelected = m.monthIndex === selectedMonthIdx;
            return (
              <div
                key={m.key}
                className={`month-tile ${isSelected ? `selected ${activeMode}` : ''} ${
                  m.txs.length > 0 ? 'has-data' : ''
                }`}
                onClick={() => setSelectedMonthIdx(m.monthIndex)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setSelectedMonthIdx(m.monthIndex);
                }}
              >
                <div className="month-tile-header-row">
                  <div className="month-tile-top">
                    <span className="month-tile-num tabular">
                      {String(m.monthIndex + 1).padStart(2, '0')}
                    </span>
                    <span className="month-tile-name">{m.label}</span>
                  </div>
                  <button
                    type="button"
                    className="month-pdf-icon-btn"
                    title={`${t.actions.exportPdf} — ${m.label} ${selectedYear}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenPdf(m.key);
                    }}
                  >
                    <FileDown size={14} /> PDF
                  </button>
                </div>

                <div
                  className={`month-tile-amount tabular ${
                    m.totalMain > 0
                      ? isExpense
                        ? 'expense-text'
                        : 'income-text'
                      : 'zero-val'
                  }`}
                >
                  {formatMoney(m.totalMain, displayCurrency)}
                </div>

                <div className="month-tile-remaining tabular">
                  {t.kpi.remainingAfter}:{' '}
                  <strong className={m.remainingMain < 0 ? 'expense-text' : ''}>
                    {formatMoney(m.remainingMain, displayCurrency)}
                  </strong>
                </div>

                <div className="month-tile-footer tabular">
                  <span>≈ {formatMoney(m.totalSub, secondaryCurrency)}</span>
                  <span>
                    {m.count} {t.transactions.itemsUnit}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Selected Month: Running Balance Cashbook + Edit / Delete + PDF */}
      <section className="card">
        <div className="card-header monthly-list-header">
          <div>
            <h3>
              {t.monthly.cashbookTitle} — {selectedMonth.label} {selectedYear}
            </h3>
            <p className="card-subtitle tabular">
              {t.kpi.totalIncome}:{' '}
              <strong className="income-text">
                {formatMoney(selectedMonth.incomeMain, displayCurrency)}
              </strong>{' '}
              − {t.kpi.totalExpense}:{' '}
              <strong className="expense-text">
                {formatMoney(selectedMonth.expenseMain, displayCurrency)}
              </strong>{' '}
              = {t.kpi.netBalance}:{' '}
              <strong className={selectedMonth.remainingMain < 0 ? 'expense-text' : 'income-text'}>
                {formatMoney(selectedMonth.remainingMain, displayCurrency)}
              </strong>
            </p>
          </div>

          <div className="header-btn-group">
            <button
              type="button"
              className="btn-pdf"
              onClick={() => onOpenPdf(selectedMonth.key)}
            >
              <FileDown size={15} /> {t.actions.exportPdf}
            </button>
            <button
              type="button"
              className="btn-income-sm"
              onClick={() => onOpenAdd({ type: 'income', date: `${selectedMonth.key}-01` })}
            >
              <Plus size={14} /> {t.modal.income}
            </button>
            <button
              type="button"
              className="btn-expense-sm"
              onClick={() => onOpenAdd({ type: 'expense', date: `${selectedMonth.key}-01` })}
            >
              <Plus size={14} /> {t.modal.expense}
            </button>
          </div>
        </div>

        {selectedMonthCashbook.length === 0 ? (
          <div className="cashbook-empty-box">
            <p>{t.monthly.cashbookEmpty}</p>
          </div>
        ) : (
          <CashbookTable
            rows={selectedMonthCashbook}
            catMap={catMap}
            settings={settings}
            t={t}
            onEditTx={onEditTx}
            onDeleteTx={onDeleteTx}
          />
        )}
      </section>

      {/* Selected Month: Clean Category-by-Category Breakdown */}
      <section className="card">
        <div className="card-header monthly-list-header">
          <div>
            <h3>
              {t.monthly.selectedMonthDetail} {selectedMonth.label} {selectedYear}
            </h3>
          </div>

          <button
            type="button"
            className="btn-secondary sm"
            onClick={() => onJumpToMonth(selectedMonth.key, activeMode)}
          >
            {t.monthly.viewTransactions} <ArrowRight size={14} />
          </button>
        </div>

        <div className="month-cat-grid">
          {selectedMonth.categoryCards.map((cat) => (
            <div key={cat.id} className={`month-cat-item ${cat.count > 0 ? 'has-data' : ''}`}>
              <div className="month-cat-top">
                <div className="tx-left">
                  <span
                    className="cat-dot-icon"
                    style={{
                      backgroundColor: `${cat.color}1F`,
                      color: cat.color,
                    }}
                  >
                    <CategoryIcon name={cat.icon} size={15} />
                  </span>
                  <div>
                    <div className="month-cat-name">{cat.name}</div>
                    <div className="month-cat-count tabular">
                      {cat.count > 0
                        ? `${cat.count} ${t.transactions.itemsUnit}`
                        : t.transactions.noItemsInCat}
                    </div>
                  </div>
                </div>

                <div className="month-cat-right">
                  <div className="month-cat-amounts tabular">
                    <strong
                      className={
                        cat.amountMain > 0
                          ? isExpense
                            ? 'expense-text'
                            : 'income-text'
                          : 'zero-val'
                      }
                    >
                      {formatMoney(cat.amountMain, displayCurrency)}
                    </strong>
                    {cat.percent > 0 && <span className="breakdown-pct">{cat.percent}%</span>}
                  </div>
                  <button
                    type="button"
                    className={`quick-cat-add-btn sm ${activeMode}`}
                    onClick={() =>
                      onOpenAdd({
                        type: activeMode,
                        categoryId: cat.id,
                        date: `${selectedMonth.key}-01`,
                      })
                    }
                    title={`${t.actions.add}: ${cat.name}`}
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>

              <div className="month-cat-bar-track">
                <div
                  className="month-cat-bar-fill"
                  style={{
                    width: `${cat.percent}%`,
                    backgroundColor: cat.color,
                  }}
                />
              </div>

              <div className="month-cat-sub tabular">
                ≈ {formatMoney(cat.amountSub, secondaryCurrency)}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

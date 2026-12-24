import React, { useMemo } from 'react';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Plus,
  ArrowRight,
  PiggyBank,
  FileDown,
} from 'lucide-react';
import { CategoryIcon } from './CategoryIcon';
import { CashbookTable } from './CashbookTable';
import {
  toUSD,
  fromUSD,
  formatMoney,
  formatMonthLabel,
  computeRunningBalances,
} from '../utils/currency';

export function DashboardView({
  periodTransactions,
  selectedMonth,
  categories,
  settings,
  t,
  onNavigate,
  onOpenAdd,
  onEditTx,
  onDeleteTx,
  onInspectCategory,
  onOpenPdf,
}) {
  const { displayCurrency, exchangeRate, lang } = settings;
  const secondaryCurrency = displayCurrency === 'USD' ? 'KHR' : 'USD';

  const catMap = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.id, c])),
    [categories]
  );

  // Running balance cashbook (chronological so $200 -> -$10 = $190 reads naturally top to bottom)
  const cashbookRows = useMemo(
    () =>
      computeRunningBalances(periodTransactions, exchangeRate, displayCurrency, {
        descending: false,
      }),
    [periodTransactions, exchangeRate, displayCurrency]
  );

  // Totals & per-category separation
  const { stats, incomeCategoryRows, expenseCategoryRows } = useMemo(() => {
    let incomeUsd = 0;
    let expenseUsd = 0;
    let incomeCount = 0;
    let expenseCount = 0;
    const catTotalsUsd = {};
    const catCounts = {};

    for (const tx of periodTransactions) {
      const usd = toUSD(tx.amount, tx.currency, exchangeRate);
      catTotalsUsd[tx.categoryId] = (catTotalsUsd[tx.categoryId] || 0) + usd;
      catCounts[tx.categoryId] = (catCounts[tx.categoryId] || 0) + 1;

      if (tx.type === 'income') {
        incomeUsd += usd;
        incomeCount++;
      } else {
        expenseUsd += usd;
        expenseCount++;
      }
    }

    const netUsd = incomeUsd - expenseUsd;
    const savingsRate = incomeUsd > 0 ? Math.round((netUsd / incomeUsd) * 100) : 0;

    const buildRows = (type, totalUsd) =>
      categories
        .filter((c) => c.type === type)
        .map((c) => {
          const usd = catTotalsUsd[c.id] || 0;
          return {
            ...c,
            name: lang === 'km' ? c.nameKm : c.nameEn,
            count: catCounts[c.id] || 0,
            amountMain: fromUSD(usd, displayCurrency, exchangeRate),
            amountSub: fromUSD(usd, secondaryCurrency, exchangeRate),
            percent: totalUsd > 0 ? Math.round((usd / totalUsd) * 100) : 0,
          };
        })
        .sort((a, b) => b.amountMain - a.amountMain);

    return {
      stats: {
        incomeMain: fromUSD(incomeUsd, displayCurrency, exchangeRate),
        incomeSub: fromUSD(incomeUsd, secondaryCurrency, exchangeRate),
        expenseMain: fromUSD(expenseUsd, displayCurrency, exchangeRate),
        expenseSub: fromUSD(expenseUsd, secondaryCurrency, exchangeRate),
        netMain: fromUSD(netUsd, displayCurrency, exchangeRate),
        netSub: fromUSD(netUsd, secondaryCurrency, exchangeRate),
        savingsRate,
        incomeCount,
        expenseCount,
      },
      incomeCategoryRows: buildRows('income', incomeUsd),
      expenseCategoryRows: buildRows('expense', expenseUsd),
    };
  }, [periodTransactions, categories, displayCurrency, secondaryCurrency, exchangeRate, lang]);

  const handleDeleteRow = (tx) => {
    if (window.confirm(t.transactions.deleteConfirm)) {
      onDeleteTx(tx.id);
    }
  };

  return (
    <div className="view-stack">
      {/* Clean 3 KPI Cards */}
      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">{t.kpi.totalIncome}</span>
            <span className="kpi-icon-badge income">
              <TrendingUp size={19} />
            </span>
          </div>
          <div className="kpi-value income-text tabular">
            {formatMoney(stats.incomeMain, displayCurrency, { showSign: true })}
          </div>
          <div className="kpi-sub-row">
            <span className="kpi-sub-currency tabular">
              ≈ {formatMoney(stats.incomeSub, secondaryCurrency)}
            </span>
            <span className="kpi-count tabular">
              {stats.incomeCount} {t.kpi.transactionsCount}
            </span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">{t.kpi.totalExpense}</span>
            <span className="kpi-icon-badge expense">
              <TrendingDown size={19} />
            </span>
          </div>
          <div className="kpi-value expense-text tabular">
            {stats.expenseMain > 0 ? '-' : ''}
            {formatMoney(stats.expenseMain, displayCurrency)}
          </div>
          <div className="kpi-sub-row">
            <span className="kpi-sub-currency tabular">
              ≈ {formatMoney(stats.expenseSub, secondaryCurrency)}
            </span>
            <button
              type="button"
              className="kpi-inline-link"
              onClick={() => onNavigate('monthly')}
            >
              {t.monthly.openMonthlyReport} <ArrowRight size={13} />
            </button>
          </div>
        </div>

        <div className="kpi-card balance-card">
          <div className="kpi-top">
            <span className="kpi-label">{t.kpi.netBalance}</span>
            <span className="kpi-icon-badge balance">
              <Wallet size={19} />
            </span>
          </div>
          <div className={`kpi-value tabular ${stats.netMain < 0 ? 'negative' : ''}`}>
            {formatMoney(stats.netMain, displayCurrency)}
          </div>
          <div className="kpi-sub-row">
            <span className="kpi-sub-currency tabular">
              ≈ {formatMoney(stats.netSub, secondaryCurrency)}
            </span>
            <span className={`kpi-pill ${stats.netMain >= 0 ? 'positive' : 'negative'}`}>
              <PiggyBank size={13} />
              {stats.savingsRate}% {t.kpi.savingsRate}
            </span>
          </div>
        </div>
      </section>

      {/* Running Balance Cashbook Table for the Selected Month */}
      <section className="card cashbook-card">
        <div className="card-header monthly-list-header">
          <div>
            <h3>
              {t.monthly.cashbookTitle} — {formatMonthLabel(selectedMonth, t)}
            </h3>
            <p className="card-subtitle tabular">
              {t.kpi.totalIncome}:{' '}
              <strong className="income-text">
                {formatMoney(stats.incomeMain, displayCurrency)}
              </strong>{' '}
              − {t.kpi.totalExpense}:{' '}
              <strong className="expense-text">
                {formatMoney(stats.expenseMain, displayCurrency)}
              </strong>{' '}
              = {t.kpi.netBalance}:{' '}
              <strong className={stats.netMain < 0 ? 'expense-text' : 'income-text'}>
                {formatMoney(stats.netMain, displayCurrency)}
              </strong>
            </p>
          </div>

          <div className="header-btn-group">
            <button
              type="button"
              className="btn-pdf"
              onClick={() => onOpenPdf(selectedMonth)}
            >
              <FileDown size={15} /> {t.actions.exportPdf}
            </button>
          </div>
        </div>

        {cashbookRows.length === 0 ? (
          <div className="cashbook-empty-box">
            <p>{t.monthly.cashbookEmpty}</p>
            <div className="empty-action-pair">
              <button
                type="button"
                className="btn-income-sm"
                onClick={() => onOpenAdd({ type: 'income' })}
              >
                <Plus size={15} /> {t.actions.addIncome}
              </button>
              <button
                type="button"
                className="btn-expense-sm"
                onClick={() => onOpenAdd({ type: 'expense' })}
              >
                <Plus size={15} /> {t.actions.addExpense}
              </button>
            </div>
          </div>
        ) : (
          <CashbookTable
            rows={cashbookRows}
            catMap={catMap}
            settings={settings}
            t={t}
            onEditTx={onEditTx}
            onDeleteTx={onDeleteTx}
          />
        )}
      </section>

      {/* Strictly Separated Two-Column Panels: Income Categories vs Expense Categories */}
      <section className="split-category-grid">
        {/* INCOME SECTION */}
        <div className="card separated-panel income-panel">
          <div className="separated-panel-header">
            <div>
              <span className="section-tag income">{t.modal.income}</span>
              <h3>{t.transactions.incomeByCategory}</h3>
            </div>
            <button
              type="button"
              className="btn-income-sm"
              onClick={() => onOpenAdd({ type: 'income' })}
            >
              <Plus size={15} /> {t.actions.addIncome}
            </button>
          </div>

          <div className="cat-row-list">
            {incomeCategoryRows.map((cat) => (
              <div
                key={cat.id}
                className={`cat-summary-row ${cat.count > 0 ? 'has-data' : ''}`}
              >
                <button
                  type="button"
                  className="cat-summary-main"
                  onClick={() => onInspectCategory('income', cat.id)}
                >
                  <div
                    className="tx-icon sm"
                    style={{ backgroundColor: `${cat.color}18`, color: cat.color }}
                  >
                    <CategoryIcon name={cat.icon} size={17} />
                  </div>
                  <div className="cat-summary-info">
                    <div className="cat-summary-name">{cat.name}</div>
                    <div className="cat-summary-bar-wrap">
                      <div className="cat-mini-track">
                        <div
                          className="cat-mini-fill"
                          style={{ width: `${cat.percent}%`, backgroundColor: cat.color }}
                        />
                      </div>
                      <span className="cat-summary-count tabular">
                        {cat.count > 0
                          ? `${cat.count} ${t.transactions.itemsUnit}`
                          : t.transactions.noItemsInCat}
                      </span>
                    </div>
                  </div>
                  <div className="cat-summary-values tabular">
                    <strong className={cat.amountMain > 0 ? 'income-text' : 'zero-val'}>
                      {formatMoney(cat.amountMain, displayCurrency)}
                    </strong>
                    <span className="cat-summary-sub">
                      ≈ {formatMoney(cat.amountSub, secondaryCurrency)}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  className="quick-cat-add-btn income"
                  onClick={() => onOpenAdd({ type: 'income', categoryId: cat.id })}
                  title={`${t.actions.addIncome}: ${cat.name}`}
                >
                  <Plus size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* EXPENSE SECTION */}
        <div className="card separated-panel expense-panel">
          <div className="separated-panel-header">
            <div>
              <span className="section-tag expense">{t.modal.expense}</span>
              <h3>{t.transactions.expenseByCategory}</h3>
            </div>
            <button
              type="button"
              className="btn-expense-sm"
              onClick={() => onOpenAdd({ type: 'expense' })}
            >
              <Plus size={15} /> {t.actions.addExpense}
            </button>
          </div>

          <div className="cat-row-list">
            {expenseCategoryRows.map((cat) => (
              <div
                key={cat.id}
                className={`cat-summary-row ${cat.count > 0 ? 'has-data' : ''}`}
              >
                <button
                  type="button"
                  className="cat-summary-main"
                  onClick={() => onInspectCategory('expense', cat.id)}
                >
                  <div
                    className="tx-icon sm"
                    style={{ backgroundColor: `${cat.color}18`, color: cat.color }}
                  >
                    <CategoryIcon name={cat.icon} size={17} />
                  </div>
                  <div className="cat-summary-info">
                    <div className="cat-summary-name">{cat.name}</div>
                    <div className="cat-summary-bar-wrap">
                      <div className="cat-mini-track">
                        <div
                          className="cat-mini-fill"
                          style={{ width: `${cat.percent}%`, backgroundColor: cat.color }}
                        />
                      </div>
                      <span className="cat-summary-count tabular">
                        {cat.count > 0
                          ? `${cat.count} ${t.transactions.itemsUnit}`
                          : t.transactions.noItemsInCat}
                      </span>
                    </div>
                  </div>
                  <div className="cat-summary-values tabular">
                    <strong className={cat.amountMain > 0 ? 'expense-text' : 'zero-val'}>
                      {formatMoney(cat.amountMain, displayCurrency)}
                    </strong>
                    <span className="cat-summary-sub">
                      ≈ {formatMoney(cat.amountSub, secondaryCurrency)}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  className="quick-cat-add-btn expense"
                  onClick={() => onOpenAdd({ type: 'expense', categoryId: cat.id })}
                  title={`${t.actions.addExpense}: ${cat.name}`}
                >
                  <Plus size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

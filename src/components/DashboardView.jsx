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
  onOpenPdf,
}) {
  const { displayCurrency, exchangeRate } = settings;
  const secondaryCurrency = displayCurrency === 'USD' ? 'KHR' : 'USD';

  const catMap = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.id, c])),
    [categories]
  );

  const cashbookRows = useMemo(
    () =>
      computeRunningBalances(periodTransactions, exchangeRate, displayCurrency, {
        descending: false,
      }),
    [periodTransactions, exchangeRate, displayCurrency]
  );

  const stats = useMemo(() => {
    let incomeUsd = 0;
    let expenseUsd = 0;
    let incomeCount = 0;
    let expenseCount = 0;

    for (const tx of periodTransactions) {
      const usd = toUSD(tx.amount, tx.currency, exchangeRate);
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

    return {
      incomeMain: fromUSD(incomeUsd, displayCurrency, exchangeRate),
      incomeSub: fromUSD(incomeUsd, secondaryCurrency, exchangeRate),
      expenseMain: fromUSD(expenseUsd, displayCurrency, exchangeRate),
      expenseSub: fromUSD(expenseUsd, secondaryCurrency, exchangeRate),
      netMain: fromUSD(netUsd, displayCurrency, exchangeRate),
      netSub: fromUSD(netUsd, secondaryCurrency, exchangeRate),
      savingsRate,
      incomeCount,
      expenseCount,
    };
  }, [periodTransactions, displayCurrency, secondaryCurrency, exchangeRate]);

  return (
    <div className="view-stack">
      {/* Clean 3 KPI Cards — Click Income or Expense card to jump directly into its Tab! */}
      <section className="kpi-grid">
        <div className="kpi-card clickable-kpi" onClick={() => onNavigate('income')}>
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
            <span className="kpi-inline-link income">
              {t.nav.income} ({stats.incomeCount}) <ArrowRight size={13} />
            </span>
          </div>
        </div>

        <div className="kpi-card clickable-kpi" onClick={() => onNavigate('expenses')}>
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
            <span className="kpi-inline-link">
              {t.nav.expenses} ({stats.expenseCount}) <ArrowRight size={13} />
            </span>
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

      {/* Focused Cashbook & Running Balance Ledger */}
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
    </div>
  );
}

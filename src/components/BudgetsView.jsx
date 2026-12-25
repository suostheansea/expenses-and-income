import React, { useState, useMemo } from 'react';
import { Plus, Trash2, AlertTriangle, CheckCircle2, ShieldAlert, ArrowLeft } from 'lucide-react';
import { CategoryIcon } from './CategoryIcon';
import { toUSD, fromUSD, formatMoney } from '../utils/currency';

export function BudgetsView({
  budgets,
  periodTransactions,
  categories,
  settings,
  t,
  onBack,
  onSaveBudget,
  onDeleteBudget,
}) {
  const { displayCurrency, exchangeRate, lang } = settings;
  const [showForm, setShowForm] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [limit, setLimit] = useState('');
  const [currency, setCurrency] = useState(displayCurrency);

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'expense'),
    [categories]
  );

  const catMap = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.id, c])),
    [categories]
  );

  const availableCategories = useMemo(() => {
    const used = new Set(budgets.map((b) => b.categoryId));
    return expenseCategories.filter((c) => !used.has(c.id));
  }, [expenseCategories, budgets]);

  // Compute spent per category (in USD) for selected period
  const spentByCategoryUsd = useMemo(() => {
    const map = {};
    for (const tx of periodTransactions) {
      if (tx.type !== 'expense') continue;
      map[tx.categoryId] =
        (map[tx.categoryId] || 0) + toUSD(tx.amount, tx.currency, exchangeRate);
    }
    return map;
  }, [periodTransactions, exchangeRate]);

  const budgetCards = useMemo(() => {
    return budgets.map((b) => {
      const cat = catMap[b.categoryId] || {
        nameKm: 'ផ្សេងៗ',
        nameEn: 'Other',
        icon: 'Tag',
        color: '#64748B',
      };
      const limitUsd = toUSD(b.limit, b.currency, exchangeRate);
      const spentUsd = spentByCategoryUsd[b.categoryId] || 0;
      const spentInBudgetCurr = fromUSD(spentUsd, b.currency, exchangeRate);
      const percent = limitUsd > 0 ? Math.round((spentUsd / limitUsd) * 100) : 0;
      const remainingInBudgetCurr = b.limit - spentInBudgetCurr;
      const status = percent > 100 ? 'over' : percent >= 80 ? 'warning' : 'ok';

      return {
        ...b,
        cat,
        limitUsd,
        spentUsd,
        spentInBudgetCurr,
        remainingInBudgetCurr,
        percent,
        status,
      };
    });
  }, [budgets, catMap, spentByCategoryUsd, exchangeRate]);

  const totals = useMemo(() => {
    const totalLimitUsd = budgetCards.reduce((s, b) => s + b.limitUsd, 0);
    const totalSpentUsd = budgetCards.reduce((s, b) => s + b.spentUsd, 0);
    const overallPct = totalLimitUsd > 0 ? Math.round((totalSpentUsd / totalLimitUsd) * 100) : 0;
    return {
      limitMain: fromUSD(totalLimitUsd, displayCurrency, exchangeRate),
      spentMain: fromUSD(totalSpentUsd, displayCurrency, exchangeRate),
      remainingMain: fromUSD(totalLimitUsd - totalSpentUsd, displayCurrency, exchangeRate),
      overallPct,
    };
  }, [budgetCards, displayCurrency, exchangeRate]);

  const handleOpenAdd = () => {
    if (availableCategories.length > 0) {
      setCategoryId(availableCategories[0].id);
    }
    setLimit('');
    setCurrency(displayCurrency);
    setShowForm(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const numericLimit = parseFloat(limit);
    if (!categoryId || !numericLimit || numericLimit <= 0) return;
    onSaveBudget({
      id: `b-${Date.now()}`,
      categoryId,
      limit: numericLimit,
      currency,
    });
    setShowForm(false);
    setLimit('');
  };

  return (
    <div className="view-stack">
      <div className="section-banner">
        <div className="section-banner-with-back">
          <button type="button" className="btn-back" onClick={onBack}>
            <ArrowLeft size={16} />
            <span>{t.actions.back}</span>
          </button>
          <div>
            <h2>{t.budgets.title}</h2>
            <p className="muted-text">{t.budgets.subtitle}</p>
          </div>
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={handleOpenAdd}
          disabled={availableCategories.length === 0}
        >
          <Plus size={16} /> {t.budgets.addBudget}
        </button>
      </div>

      {/* Add Budget inline form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="card budget-form-card">
          <div className="budget-form-grid">
            <div className="form-group">
              <label>{t.budgets.selectCategory}</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="text-input"
              >
                {availableCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {lang === 'km' ? c.nameKm : c.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>{t.budgets.monthlyLimit}</label>
              <input
                type="number"
                min="1"
                step={currency === 'USD' ? '1' : '1000'}
                value={limit}
                onChange={(e) => setLimit(e.target.value)}
                placeholder={currency === 'USD' ? '200' : '400000'}
                className="text-input tabular"
                required
              />
            </div>

            <div className="form-group">
              <label>{t.modal.currency}</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="text-input"
              >
                <option value="USD">USD ($)</option>
                <option value="KHR">KHR (៛)</option>
              </select>
            </div>

            <div className="budget-form-actions">
              <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>
                {t.actions.cancel}
              </button>
              <button type="submit" className="btn-primary">
                {t.actions.save}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Overall Summary */}
      {budgetCards.length > 0 && (
        <div className="card budget-summary-card">
          <div className="budget-summary-stats">
            <div>
              <span className="kpi-label">{t.budgets.totalBudgeted}</span>
              <div className="summary-stat-val tabular">
                {formatMoney(totals.limitMain, displayCurrency)}
              </div>
            </div>
            <div>
              <span className="kpi-label">{t.budgets.totalSpent}</span>
              <div className="summary-stat-val expense-text tabular">
                {formatMoney(totals.spentMain, displayCurrency)}
              </div>
            </div>
            <div>
              <span className="kpi-label">
                {totals.remainingMain >= 0 ? t.budgets.remaining : t.budgets.overBy}
              </span>
              <div
                className={`summary-stat-val tabular ${
                  totals.remainingMain >= 0 ? 'income-text' : 'expense-text'
                }`}
              >
                {formatMoney(Math.abs(totals.remainingMain), displayCurrency)}
              </div>
            </div>
          </div>

          <div className="progress-track lg">
            <div
              className={`progress-fill ${
                totals.overallPct > 100 ? 'over' : totals.overallPct >= 80 ? 'warning' : 'ok'
              }`}
              style={{ width: `${Math.min(100, totals.overallPct)}%` }}
            />
          </div>
        </div>
      )}

      {/* Budget Cards */}
      {budgetCards.length === 0 ? (
        <div className="card empty-state-box">
          <h3>{t.budgets.noBudgets}</h3>
          <p>{t.budgets.noBudgetsSub}</p>
          <button type="button" className="btn-primary" onClick={handleOpenAdd}>
            <Plus size={16} /> {t.budgets.addBudget}
          </button>
        </div>
      ) : (
        <div className="budget-cards-grid">
          {budgetCards.map((b) => (
            <div key={b.id} className="card budget-item-card">
              <div className="budget-item-top">
                <div className="tx-left">
                  <div
                    className="tx-icon"
                    style={{ backgroundColor: `${b.cat.color}18`, color: b.cat.color }}
                  >
                    <CategoryIcon name={b.cat.icon} size={18} />
                  </div>
                  <div>
                    <div className="tx-title">
                      {lang === 'km' ? b.cat.nameKm : b.cat.nameEn}
                    </div>
                    <span className={`budget-status-badge ${b.status}`}>
                      {b.status === 'ok' && <CheckCircle2 size={12} />}
                      {b.status === 'warning' && <AlertTriangle size={12} />}
                      {b.status === 'over' && <ShieldAlert size={12} />}
                      {b.status === 'ok'
                        ? t.budgets.onTrack
                        : b.status === 'warning'
                        ? t.budgets.nearLimit
                        : t.budgets.overBudget}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  className="icon-btn subtle danger"
                  onClick={() => onDeleteBudget(b.id)}
                  title={t.actions.delete}
                >
                  <Trash2 size={15} />
                </button>
              </div>

              <div className="budget-amounts tabular">
                <strong>{formatMoney(b.spentInBudgetCurr, b.currency)}</strong>
                <span className="muted-text">
                  {' '}
                  {t.budgets.spentOf} {formatMoney(b.limit, b.currency)}
                </span>
              </div>

              <div className="progress-track">
                <div
                  className={`progress-fill ${b.status}`}
                  style={{ width: `${Math.min(100, b.percent)}%` }}
                />
              </div>

              <div className="budget-item-footer tabular">
                <span className="muted-text">{b.percent}%</span>
                <span className={b.remainingInBudgetCurr >= 0 ? 'income-text' : 'expense-text'}>
                  {b.remainingInBudgetCurr >= 0 ? t.budgets.remaining : t.budgets.overBy}:{' '}
                  {formatMoney(Math.abs(b.remainingInBudgetCurr), b.currency)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

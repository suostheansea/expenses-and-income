import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  ChevronDown,
  ChevronUp,
  Pencil,
  Trash2,
  ArrowLeft,
  TrendingDown,
  TrendingUp,
  PieChart,
  FileDown,
} from 'lucide-react';
import { CategoryIcon } from './CategoryIcon';
import {
  toUSD,
  fromUSD,
  formatMoney,
  formatMonthLabel,
  formatDateDisplay,
} from '../utils/currency';

export function CategoryTypeView({
  mode, // 'expense' | 'income'
  periodTransactions,
  selectedMonth,
  categories,
  settings,
  t,
  onBack,
  onOpenAdd,
  onEditTx,
  onDeleteTx,
  onOpenBudgets,
  onOpenPdf,
}) {
  const isExpense = mode === 'expense';
  const { displayCurrency, exchangeRate, lang } = settings;
  const secondaryCurrency = displayCurrency === 'USD' ? 'KHR' : 'USD';

  const [search, setSearch] = useState('');
  const [expandedCatId, setExpandedCatId] = useState(null);

  const modeCategories = useMemo(
    () => categories.filter((c) => c.type === mode),
    [categories, mode]
  );

  const modeTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return periodTransactions
      .filter((tx) => {
        if (tx.type !== mode) return false;
        if (!q) return true;
        const cat = modeCategories.find((c) => c.id === tx.categoryId);
        const hay = [tx.title, tx.note, cat?.nameKm, cat?.nameEn, tx.paymentMethod]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0));
  }, [periodTransactions, mode, search, modeCategories]);

  const { totalMain, totalSub, totalCount, categoryGroups } = useMemo(() => {
    let grandUsd = 0;
    const byCat = {};

    for (const tx of modeTransactions) {
      const usd = toUSD(tx.amount, tx.currency, exchangeRate);
      grandUsd += usd;
      if (!byCat[tx.categoryId]) {
        byCat[tx.categoryId] = { usd: 0, items: [] };
      }
      byCat[tx.categoryId].usd += usd;
      byCat[tx.categoryId].items.push(tx);
    }

    const q = search.trim().toLowerCase();
    const groups = modeCategories
      .map((cat) => {
        const entry = byCat[cat.id] || { usd: 0, items: [] };
        const name = lang === 'km' ? cat.nameKm : cat.nameEn;
        return {
          ...cat,
          name,
          items: entry.items,
          count: entry.items.length,
          amountMain: fromUSD(entry.usd, displayCurrency, exchangeRate),
          amountSub: fromUSD(entry.usd, secondaryCurrency, exchangeRate),
          percent: grandUsd > 0 ? Math.round((entry.usd / grandUsd) * 100) : 0,
        };
      })
      .filter((g) => {
        if (!q) return true;
        return g.count > 0 || g.name.toLowerCase().includes(q);
      })
      .sort((a, b) => b.amountMain - a.amountMain);

    return {
      totalMain: fromUSD(grandUsd, displayCurrency, exchangeRate),
      totalSub: fromUSD(grandUsd, secondaryCurrency, exchangeRate),
      totalCount: modeTransactions.length,
      categoryGroups: groups,
    };
  }, [
    modeTransactions,
    modeCategories,
    exchangeRate,
    displayCurrency,
    secondaryCurrency,
    lang,
    search,
  ]);

  const handleDelete = (tx) => {
    if (window.confirm(t.transactions.deleteConfirm)) {
      onDeleteTx(tx.id);
    }
  };

  return (
    <div className="view-stack">
      {/* Top Back Bar + Title */}
      <div className="subpage-back-bar space-between">
        <div className="subpage-back-bar">
          <button type="button" className="btn-back" onClick={onBack}>
            <ArrowLeft size={16} />
            <span>{t.actions.back}</span>
          </button>
          <h2 className="subpage-title">
            {isExpense ? t.nav.expenses : t.nav.income} — {formatMonthLabel(selectedMonth, t)}
          </h2>
        </div>

        <div className="header-btn-group">
          {isExpense && onOpenBudgets && (
            <button type="button" className="btn-secondary sm" onClick={onOpenBudgets}>
              <PieChart size={15} />
              <span>{t.nav.budgets}</span>
            </button>
          )}
          <button
            type="button"
            className="btn-pdf sm"
            onClick={() => onOpenPdf(selectedMonth)}
          >
            <FileDown size={15} />
            <span>PDF</span>
          </button>
        </div>
      </div>

      {/* Dedicated Hero Summary Card */}
      <section className={`card type-hero-card ${mode}`}>
        <div className="type-hero-left">
          <div className="type-hero-label-row">
            <span className={`kpi-icon-badge ${mode}`}>
              {isExpense ? <TrendingDown size={19} /> : <TrendingUp size={19} />}
            </span>
            <div>
              <div className="kpi-label">
                {isExpense ? t.kpi.totalExpense : t.kpi.totalIncome} (
                {formatMonthLabel(selectedMonth, t)})
              </div>
              <div className={`type-hero-val tabular ${isExpense ? 'expense-text' : 'income-text'}`}>
                {totalMain > 0 ? (isExpense ? '-' : '+') : ''}
                {formatMoney(totalMain, displayCurrency)}
              </div>
              <div className="type-hero-sub tabular">
                <span>≈ {formatMoney(totalSub, secondaryCurrency)}</span>
                <span>•</span>
                <span>
                  {totalCount} {t.kpi.transactionsCount}
                </span>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          className={isExpense ? 'btn-expense-sm lg' : 'btn-income-sm lg'}
          onClick={() => onOpenAdd({ type: mode })}
        >
          <Plus size={17} />
          <span>{isExpense ? t.actions.addExpense : t.actions.addIncome}</span>
        </button>
      </section>

      {/* Search bar */}
      <div className="search-box">
        <Search size={17} className="search-icon" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t.transactions.searchPlaceholder}
        />
      </div>

      {/* Separated Category Cards — Click to Expand Items, or Click + to Add */}
      <section className="cat-tab-grid">
        {categoryGroups.map((cat) => {
          const isOpen = expandedCatId === cat.id;
          return (
            <div
              key={cat.id}
              className={`card cat-accordion-card ${cat.count > 0 ? 'has-data' : ''} ${
                isOpen ? 'expanded' : ''
              }`}
            >
              <div className="cat-accordion-header">
                <button
                  type="button"
                  className="cat-accordion-trigger"
                  onClick={() => setExpandedCatId(isOpen ? null : cat.id)}
                >
                  <div
                    className="tx-icon sm"
                    style={{ backgroundColor: `${cat.color}1C`, color: cat.color }}
                  >
                    <CategoryIcon name={cat.icon} size={18} />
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
                          ? `${cat.count} ${t.transactions.itemsUnit}${
                              cat.percent > 0 ? ` · ${cat.percent}%` : ''
                            }`
                          : t.transactions.noItemsInCat}
                      </span>
                    </div>
                  </div>

                  <div className="cat-summary-values tabular">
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
                    <span className="cat-summary-sub">
                      ≈ {formatMoney(cat.amountSub, secondaryCurrency)}
                    </span>
                  </div>

                  <span className="expand-chevron">
                    {isOpen ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                  </span>
                </button>

                <button
                  type="button"
                  className={`quick-cat-add-btn ${mode}`}
                  onClick={() => onOpenAdd({ type: mode, categoryId: cat.id })}
                  title={`${isExpense ? t.actions.addExpense : t.actions.addIncome}: ${cat.name}`}
                >
                  <Plus size={16} />
                </button>
              </div>

              {isOpen && (
                <div className="cat-accordion-body">
                  {cat.items.length === 0 ? (
                    <div className="cat-empty-inline">
                      <span>{t.transactions.noItemsInCat}</span>
                      <button
                        type="button"
                        className={isExpense ? 'btn-expense-sm' : 'btn-income-sm'}
                        onClick={() => onOpenAdd({ type: mode, categoryId: cat.id })}
                      >
                        <Plus size={14} /> {t.actions.add}
                      </button>
                    </div>
                  ) : (
                    <div className="tx-list">
                      {cat.items.map((tx) => {
                        const converted =
                          tx.currency !== displayCurrency
                            ? fromUSD(
                                toUSD(tx.amount, tx.currency, exchangeRate),
                                displayCurrency,
                                exchangeRate
                              )
                            : null;
                        return (
                          <div key={tx.id} className="tx-row">
                            <div className="tx-info">
                              <div className="tx-title">{tx.title || cat.name}</div>
                              <div className="tx-meta">
                                <span>{formatDateDisplay(tx.date, lang, t)}</span>
                                <span>•</span>
                                <span className="payment-tag">
                                  {t.paymentMethods[tx.paymentMethod] || tx.paymentMethod}
                                </span>
                                {tx.note && (
                                  <>
                                    <span>•</span>
                                    <span className="tx-note-snippet">{tx.note}</span>
                                  </>
                                )}
                              </div>
                            </div>

                            <div className="tx-right-with-actions">
                              <div className="tx-right tabular">
                                <div className={`tx-amount ${tx.type}`}>
                                  {tx.type === 'income' ? '+' : '-'}
                                  {formatMoney(tx.amount, tx.currency)}
                                </div>
                                {converted !== null && (
                                  <div className="tx-converted">
                                    ≈ {formatMoney(converted, displayCurrency)}
                                  </div>
                                )}
                              </div>

                              <div className="tx-row-actions">
                                <button
                                  type="button"
                                  className="icon-btn subtle"
                                  onClick={() => onEditTx(tx)}
                                  title={t.actions.edit}
                                >
                                  <Pencil size={15} />
                                </button>
                                <button
                                  type="button"
                                  className="icon-btn subtle danger"
                                  onClick={() => handleDelete(tx)}
                                  title={t.actions.delete}
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}

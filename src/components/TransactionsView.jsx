import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Pencil,
  Trash2,
  Plus,
  Layers,
  Calendar,
  TrendingDown,
  TrendingUp,
  ArrowLeft,
} from 'lucide-react';
import { CategoryIcon } from './CategoryIcon';
import {
  toUSD,
  fromUSD,
  formatMoney,
  formatDateDisplay,
} from '../utils/currency';

export function TransactionsView({
  periodTransactions,
  categories,
  settings,
  t,
  initialFilter,
  onBack,
  onEditTx,
  onDeleteTx,
  onOpenAdd,
}) {
  const { displayCurrency, exchangeRate, lang } = settings;
  const secondaryCurrency = displayCurrency === 'USD' ? 'KHR' : 'USD';

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState(initialFilter?.type || 'expense');
  const [categoryFilter, setCategoryFilter] = useState(initialFilter?.categoryId || 'all');
  const [currencyFilter, setCurrencyFilter] = useState('all');
  const [groupMode, setGroupMode] = useState('category'); // 'category' | 'date'

  useEffect(() => {
    if (initialFilter?.type) setTypeFilter(initialFilter.type);
    if (initialFilter?.categoryId) setCategoryFilter(initialFilter.categoryId);
  }, [initialFilter]);

  const catMap = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.id, c])),
    [categories]
  );

  const visibleCategories = useMemo(
    () =>
      typeFilter === 'all'
        ? categories
        : categories.filter((c) => c.type === typeFilter),
    [categories, typeFilter]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return periodTransactions
      .filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (categoryFilter !== 'all' && tx.categoryId !== categoryFilter) return false;
        if (currencyFilter !== 'all' && tx.currency !== currencyFilter) return false;
        if (q) {
          const cat = catMap[tx.categoryId];
          const hay = [tx.title, tx.note, cat?.nameKm, cat?.nameEn, tx.paymentMethod]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  }, [periodTransactions, search, typeFilter, categoryFilter, currencyFilter, catMap]);

  // Group separated by Category
  const groupedByCategory = useMemo(() => {
    const map = new Map();
    for (const tx of filtered) {
      if (!map.has(tx.categoryId)) map.set(tx.categoryId, []);
      map.get(tx.categoryId).push(tx);
    }

    return Array.from(map.entries())
      .map(([catId, items]) => {
        const cat = catMap[catId] || {
          id: catId,
          type: items[0]?.type || 'expense',
          nameKm: 'ផ្សេងៗ',
          nameEn: 'Other',
          color: '#64748B',
          icon: 'Tag',
        };
        const totalUsd = items.reduce(
          (sum, tx) => sum + toUSD(tx.amount, tx.currency, exchangeRate),
          0
        );
        return {
          cat,
          items,
          totalMain: fromUSD(totalUsd, displayCurrency, exchangeRate),
          totalSub: fromUSD(totalUsd, secondaryCurrency, exchangeRate),
        };
      })
      .sort((a, b) => b.totalMain - a.totalMain);
  }, [filtered, catMap, displayCurrency, secondaryCurrency, exchangeRate]);

  // Group by Date (optional view)
  const groupedByDate = useMemo(() => {
    const map = new Map();
    for (const tx of filtered) {
      if (!map.has(tx.date)) map.set(tx.date, []);
      map.get(tx.date).push(tx);
    }
    return Array.from(map.entries()).map(([date, items]) => {
      const netUsd = items.reduce((sum, tx) => {
        const usd = toUSD(tx.amount, tx.currency, exchangeRate);
        return sum + (tx.type === 'income' ? usd : -usd);
      }, 0);
      return {
        date,
        items,
        netMain: fromUSD(netUsd, displayCurrency, exchangeRate),
      };
    });
  }, [filtered, displayCurrency, exchangeRate]);

  const handleDelete = (tx) => {
    if (window.confirm(t.transactions.deleteConfirm)) {
      onDeleteTx(tx.id);
    }
  };

  const renderTxRow = (tx) => {
    const cat = catMap[tx.categoryId] || {
      nameKm: 'ផ្សេងៗ',
      nameEn: 'Other',
      color: '#64748B',
      icon: 'Tag',
    };
    const converted =
      tx.currency !== displayCurrency
        ? fromUSD(toUSD(tx.amount, tx.currency, exchangeRate), displayCurrency, exchangeRate)
        : null;

    return (
      <div key={tx.id} className="tx-row">
        <div className="tx-left">
          <div
            className="tx-icon"
            style={{ backgroundColor: `${cat.color}18`, color: cat.color }}
          >
            <CategoryIcon name={cat.icon} size={18} />
          </div>
          <div className="tx-info">
            <div className="tx-title">
              {tx.title || (lang === 'km' ? cat.nameKm : cat.nameEn)}
            </div>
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
        </div>

        <div className="tx-right-with-actions">
          <div className="tx-right tabular">
            <div className={`tx-amount ${tx.type}`}>
              {tx.type === 'income' ? '+' : '-'}
              {formatMoney(tx.amount, tx.currency)}
            </div>
            {converted !== null && (
              <div className="tx-converted">≈ {formatMoney(converted, displayCurrency)}</div>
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
  };

  return (
    <div className="view-stack">
      <div className="subpage-back-bar">
        <button type="button" className="btn-back" onClick={onBack}>
          <ArrowLeft size={16} />
          <span>{t.actions.back}</span>
        </button>
        <h2 className="subpage-title">{t.transactions.title}</h2>
      </div>

      {/* Top Separated Type Switcher */}
      <div className="mode-tabs-bar three-col">
        <button
          type="button"
          className={`mode-tab-btn expense ${typeFilter === 'expense' ? 'active' : ''}`}
          onClick={() => {
            setTypeFilter('expense');
            setCategoryFilter('all');
          }}
        >
          <TrendingDown size={17} />
          <span>{t.transactions.expenseOnly}</span>
        </button>
        <button
          type="button"
          className={`mode-tab-btn income ${typeFilter === 'income' ? 'active' : ''}`}
          onClick={() => {
            setTypeFilter('income');
            setCategoryFilter('all');
          }}
        >
          <TrendingUp size={17} />
          <span>{t.transactions.incomeOnly}</span>
        </button>
        <button
          type="button"
          className={`mode-tab-btn neutral ${typeFilter === 'all' ? 'active' : ''}`}
          onClick={() => {
            setTypeFilter('all');
            setCategoryFilter('all');
          }}
        >
          <Layers size={17} />
          <span>{t.transactions.allTypes}</span>
        </button>
      </div>

      {/* Filters + Group Mode Bar */}
      <div className="card filters-card">
        <div className="filters-top">
          <div className="search-box">
            <Search size={17} className="search-icon" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.transactions.searchPlaceholder}
            />
          </div>

          <div className="toggle-pair">
            <button
              type="button"
              className={`toggle-chip ${groupMode === 'category' ? 'active' : ''}`}
              onClick={() => setGroupMode('category')}
            >
              <Layers size={14} /> {t.transactions.groupByCategory}
            </button>
            <button
              type="button"
              className={`toggle-chip ${groupMode === 'date' ? 'active' : ''}`}
              onClick={() => setGroupMode('date')}
            >
              <Calendar size={14} /> {t.transactions.groupByDate}
            </button>
          </div>
        </div>

        <div className="filters-bottom">
          <div className="select-filter-group">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="compact-select"
            >
              <option value="all">{t.transactions.allCategories}</option>
              {visibleCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {lang === 'km' ? cat.nameKm : cat.nameEn}
                </option>
              ))}
            </select>

            <select
              value={currencyFilter}
              onChange={(e) => setCurrencyFilter(e.target.value)}
              className="compact-select"
            >
              <option value="all">{t.transactions.allCurrencies}</option>
              <option value="USD">USD ($)</option>
              <option value="KHR">KHR (៛)</option>
            </select>
          </div>

          <span className="result-count tabular">
            {filtered.length} {t.transactions.countLabel}
          </span>
        </div>
      </div>

      {/* Empty state or Grouped Lists */}
      {filtered.length === 0 ? (
        <div className="card empty-state-box">
          <h3>{t.transactions.emptyTitle}</h3>
          <p>{t.transactions.emptySubtitle}</p>
          <div className="empty-action-pair">
            <button
              type="button"
              className="btn-income-sm lg"
              onClick={() => onOpenAdd({ type: 'income' })}
            >
              <Plus size={16} /> {t.actions.addIncome}
            </button>
            <button
              type="button"
              className="btn-expense-sm lg"
              onClick={() => onOpenAdd({ type: 'expense' })}
            >
              <Plus size={16} /> {t.actions.addExpense}
            </button>
          </div>
        </div>
      ) : groupMode === 'category' ? (
        <div className="tx-groups-stack">
          {groupedByCategory.map(({ cat, items, totalMain, totalSub }) => (
            <div key={cat.id} className="card tx-category-card">
              <div className="tx-category-header">
                <div className="tx-left">
                  <div
                    className="tx-icon sm"
                    style={{ backgroundColor: `${cat.color}1F`, color: cat.color }}
                  >
                    <CategoryIcon name={cat.icon} size={18} />
                  </div>
                  <div>
                    <div className="tx-category-title">
                      {lang === 'km' ? cat.nameKm : cat.nameEn}
                    </div>
                    <div className="tx-category-sub tabular">
                      {items.length} {t.transactions.countLabel}
                    </div>
                  </div>
                </div>

                <div className="tx-category-right">
                  <div className="tabular" style={{ textAlign: 'right' }}>
                    <div
                      className={`tx-category-total ${
                        cat.type === 'income' ? 'income-text' : 'expense-text'
                      }`}
                    >
                      {cat.type === 'income' ? '+' : '-'}
                      {formatMoney(totalMain, displayCurrency)}
                    </div>
                    <div className="tx-converted">
                      ≈ {formatMoney(totalSub, secondaryCurrency)}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`quick-cat-add-btn ${cat.type}`}
                    onClick={() => onOpenAdd({ type: cat.type, categoryId: cat.id })}
                    title={t.actions.add}
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>

              <div className="tx-list">{items.map(renderTxRow)}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="tx-groups-stack">
          {groupedByDate.map((group) => (
            <div key={group.date} className="card tx-date-group">
              <div className="tx-date-header">
                <span className="tx-date-label">{formatDateDisplay(group.date, lang, t)}</span>
                <span
                  className={`tx-date-net tabular ${
                    group.netMain >= 0 ? 'income-text' : 'expense-text'
                  }`}
                >
                  {formatMoney(group.netMain, displayCurrency, { showSign: true })}
                </span>
              </div>
              <div className="tx-list">{group.items.map(renderTxRow)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

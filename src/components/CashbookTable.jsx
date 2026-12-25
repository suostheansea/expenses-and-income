import React from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { CategoryIcon } from './CategoryIcon';
import { formatMoney, formatDateDisplay } from '../utils/currency';

export function CashbookTable({
  rows,
  catMap,
  settings,
  t,
  onEditTx,
  onDeleteTx,
}) {
  const { displayCurrency, lang } = settings;
  const secondaryCurrency = displayCurrency === 'USD' ? 'KHR' : 'USD';

  const handleDelete = (tx) => {
    if (window.confirm(t.transactions.deleteConfirm)) {
      onDeleteTx(tx.id);
    }
  };

  return (
    <>
      {/* Desktop / Tablet Clean Table */}
      <div className="cashbook-table-wrap desktop-only-table">
        <table className="cashbook-table">
          <thead>
            <tr>
              <th style={{ width: '44px' }}>{t.monthly.colNo}</th>
              <th style={{ width: '112px' }}>{t.monthly.colDate}</th>
              <th>{t.monthly.colTitle}</th>
              <th>{t.monthly.colCategory}</th>
              <th className="num">{t.monthly.colIncome}</th>
              <th className="num">{t.monthly.colExpense}</th>
              <th className="num">{t.monthly.colRemaining}</th>
              <th className="num" style={{ width: '84px' }}>
                {t.monthly.colActions}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((tx) => {
              const cat = catMap[tx.categoryId] || {
                nameKm: 'ផ្សេងៗ',
                nameEn: 'Other',
                color: '#64748B',
                icon: 'Tag',
              };
              return (
                <tr key={tx.id}>
                  <td className="tabular muted-cell">{tx.stepNumber}</td>
                  <td className="tabular">{formatDateDisplay(tx.date, lang, t)}</td>
                  <td>
                    <div className="cb-title">
                      {tx.title || (lang === 'km' ? cat.nameKm : cat.nameEn)}
                    </div>
                    {tx.note && <div className="cb-note">{tx.note}</div>}
                  </td>
                  <td>
                    <span
                      className="cb-cat-pill"
                      style={{ backgroundColor: `${cat.color}18`, color: cat.color }}
                    >
                      <CategoryIcon name={cat.icon} size={13} />
                      <span>{lang === 'km' ? cat.nameKm : cat.nameEn}</span>
                    </span>
                  </td>
                  <td className="num tabular income-text">
                    {tx.type === 'income' ? (
                      <strong>+{formatMoney(tx.amount, tx.currency)}</strong>
                    ) : (
                      <span className="muted-cell">—</span>
                    )}
                  </td>
                  <td className="num tabular expense-text">
                    {tx.type === 'expense' ? (
                      <strong>-{formatMoney(tx.amount, tx.currency)}</strong>
                    ) : (
                      <span className="muted-cell">—</span>
                    )}
                  </td>
                  <td className="num tabular">
                    <div
                      className={`cb-remaining-val ${
                        tx.balanceAfterMain < 0 ? 'expense-text' : ''
                      }`}
                    >
                      {formatMoney(tx.balanceAfterMain, displayCurrency)}
                    </div>
                    <div className="cb-remaining-sub">
                      ≈ {formatMoney(tx.balanceAfterSub, secondaryCurrency)}
                    </div>
                  </td>
                  <td className="num">
                    <div className="cb-actions">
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
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Touch-Friendly Card Stack */}
      <div className="mobile-cashbook-list">
        {rows.map((tx) => {
          const cat = catMap[tx.categoryId] || {
            nameKm: 'ផ្សេងៗ',
            nameEn: 'Other',
            color: '#64748B',
            icon: 'Tag',
          };
          return (
            <div key={tx.id} className={`mobile-cb-card ${tx.type}`}>
              <div className="mobile-cb-top">
                <div className="mobile-cb-meta">
                  <span className="mobile-cb-num tabular">#{tx.stepNumber}</span>
                  <span className="tabular">{formatDateDisplay(tx.date, lang, t)}</span>
                  <span
                    className="cb-cat-pill"
                    style={{ backgroundColor: `${cat.color}18`, color: cat.color }}
                  >
                    <CategoryIcon name={cat.icon} size={12} />
                    <span>{lang === 'km' ? cat.nameKm : cat.nameEn}</span>
                  </span>
                </div>

                <div className="cb-actions">
                  <button
                    type="button"
                    className="icon-btn subtle"
                    onClick={() => onEditTx(tx)}
                    aria-label={t.actions.edit}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn subtle danger"
                    onClick={() => handleDelete(tx)}
                    aria-label={t.actions.delete}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <div className="mobile-cb-title">
                {tx.title || (lang === 'km' ? cat.nameKm : cat.nameEn)}
              </div>
              {tx.note && <div className="cb-note">{tx.note}</div>}

              <div className="mobile-cb-bottom tabular">
                <div className={`mobile-cb-amount ${tx.type}`}>
                  {tx.type === 'income' ? '+' : '-'}
                  {formatMoney(tx.amount, tx.currency)}
                </div>
                <div className="mobile-cb-remaining">
                  <span>{t.kpi.remainingAfter}:</span>
                  <strong className={tx.balanceAfterMain < 0 ? 'expense-text' : ''}>
                    {formatMoney(tx.balanceAfterMain, displayCurrency)}
                  </strong>
                  <small>≈ {formatMoney(tx.balanceAfterSub, secondaryCurrency)}</small>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

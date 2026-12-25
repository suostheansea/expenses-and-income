import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  CreditCard,
  FileText,
  Trash2,
  ArrowRight,
  Wallet,
} from 'lucide-react';
import { CategoryIcon } from './CategoryIcon';
import {
  convertAmount,
  toUSD,
  fromUSD,
  formatMoney,
  getTodayISO,
} from '../utils/currency';

const QUICK_PRESETS = {
  USD: [5, 10, 25, 50, 100, 200],
  KHR: [4000, 10000, 20000, 50000, 100000],
};

export function TransactionModal({
  isOpen,
  onClose,
  onSave,
  onDelete,
  editingTx,
  preset,
  currentBalanceUsd = 0,
  categories,
  settings,
  t,
}) {
  const [type, setType] = useState('expense');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState(settings.displayCurrency || 'USD');
  const [categoryId, setCategoryId] = useState('');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [paymentMethod, setPaymentMethod] = useState('aba');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingTx) {
      setType(editingTx.type);
      setAmount(String(editingTx.amount));
      setCurrency(editingTx.currency);
      setCategoryId(editingTx.categoryId);
      setTitle(editingTx.title);
      setDate(editingTx.date);
      setPaymentMethod(editingTx.paymentMethod || 'cash');
      setNote(editingTx.note || '');
    } else {
      const nextType = preset?.type || 'expense';
      setType(nextType);
      setAmount('');
      setCurrency(settings.displayCurrency || 'USD');
      const fallbackCat = categories.find((c) => c.type === nextType);
      setCategoryId(preset?.categoryId || (fallbackCat ? fallbackCat.id : ''));
      setTitle('');
      setDate(preset?.date || getTodayISO());
      setPaymentMethod('aba');
      setNote('');
    }
  }, [isOpen, editingTx, preset, categories, settings.displayCurrency]);

  useEffect(() => {
    if (!filteredCategories.some((c) => c.id === categoryId) && filteredCategories.length > 0) {
      setCategoryId(filteredCategories[0].id);
    }
  }, [filteredCategories, categoryId]);

  // Lock background page completely still while the modal is open (iOS & Android safe)
  useEffect(() => {
    if (!isOpen) return;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const html = document.documentElement;
    const body = document.body;

    html.classList.add('modal-scroll-lock');
    body.classList.add('modal-scroll-lock');
    body.style.top = `-${scrollY}px`;

    return () => {
      html.classList.remove('modal-scroll-lock');
      body.classList.remove('modal-scroll-lock');
      body.style.top = '';
      window.scrollTo(0, scrollY);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const { displayCurrency, exchangeRate } = settings;
  const secondaryCurrency = displayCurrency === 'USD' ? 'KHR' : 'USD';
  const numericAmount = parseFloat(amount) || 0;
  const otherCurrency = currency === 'USD' ? 'KHR' : 'USD';
  const equivalentAmount = convertAmount(numericAmount, currency, otherCurrency, exchangeRate);

  // Live remaining balance calculation (handles both new and editing!)
  const baseBalanceUsd = editingTx
    ? currentBalanceUsd -
      (editingTx.type === 'income' ? 1 : -1) *
        toUSD(editingTx.amount, editingTx.currency, exchangeRate)
    : currentBalanceUsd;

  const enteredUsd = toUSD(numericAmount, currency, exchangeRate);
  const projectedBalanceUsd = baseBalanceUsd + (type === 'income' ? enteredUsd : -enteredUsd);
  const baseBalanceMain = fromUSD(baseBalanceUsd, displayCurrency, exchangeRate);
  const projectedBalanceMain = fromUSD(projectedBalanceUsd, displayCurrency, exchangeRate);
  const projectedBalanceSub = fromUSD(projectedBalanceUsd, secondaryCurrency, exchangeRate);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!numericAmount || numericAmount <= 0) {
      setError(t.modal.validationAmount);
      return;
    }

    onSave({
      id: editingTx ? editingTx.id : `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: editingTx?.createdAt || Date.now(),
      type,
      amount: numericAmount,
      currency,
      categoryId,
      title: title.trim(),
      date: date || getTodayISO(),
      paymentMethod,
      note: note.trim(),
    });
    onClose();
  };

  const handleDeleteClick = () => {
    if (!editingTx || !onDelete) return;
    if (window.confirm(t.transactions.deleteConfirm)) {
      onDelete(editingTx.id);
      onClose();
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{editingTx ? t.modal.editTitle : t.modal.newTitle}</h2>
          <button type="button" className="btn-exit-pill" onClick={onClose} aria-label="Close">
            <X size={16} />
            <span>{t.actions.close}</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          {/* Type Switcher */}
          <div className="segmented-control">
            <button
              type="button"
              className={`seg-btn ${type === 'expense' ? 'active expense' : ''}`}
              onClick={() => setType('expense')}
            >
              <ArrowUpRight size={17} />
              <span>{t.modal.expense}</span>
            </button>
            <button
              type="button"
              className={`seg-btn ${type === 'income' ? 'active income' : ''}`}
              onClick={() => setType('income')}
            >
              <ArrowDownLeft size={17} />
              <span>{t.modal.income}</span>
            </button>
          </div>

          {/* Amount + Currency */}
          <div className="form-group">
            <label>{t.modal.amount}</label>
            <div className="amount-input-row">
              <div className="amount-input-wrap">
                <span className="currency-prefix">{currency === 'USD' ? '$' : '៛'}</span>
                <input
                  type="number"
                  inputMode="decimal"
                  step={currency === 'USD' ? '0.01' : '100'}
                  min="0"
                  placeholder={currency === 'USD' ? '0.00' : '0'}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="amount-input tabular"
                />
              </div>
              <div className="currency-toggle-group">
                <button
                  type="button"
                  className={`curr-pill ${currency === 'USD' ? 'active' : ''}`}
                  onClick={() => setCurrency('USD')}
                >
                  USD ($)
                </button>
                <button
                  type="button"
                  className={`curr-pill ${currency === 'KHR' ? 'active' : ''}`}
                  onClick={() => setCurrency('KHR')}
                >
                  KHR (៛)
                </button>
              </div>
            </div>

            <div className="quick-presets">
              {QUICK_PRESETS[currency].map((val) => (
                <button
                  key={val}
                  type="button"
                  className="preset-chip tabular"
                  onClick={() => setAmount(String(val))}
                >
                  {currency === 'USD' ? `$${val}` : `${val.toLocaleString()} ៛`}
                </button>
              ))}
            </div>

            {numericAmount > 0 && (
              <div className="equivalent-hint tabular">
                {t.modal.equivalent}: <strong>{formatMoney(equivalentAmount, otherCurrency)}</strong>
              </div>
            )}

            {/* Live Remaining Balance Preview Box */}
            <div
              className={`balance-preview-box ${
                projectedBalanceMain < 0 ? 'negative' : type === 'income' ? 'income' : 'neutral'
              }`}
            >
              <div className="balance-preview-row tabular">
                <span className="balance-preview-label">
                  <Wallet size={14} /> {t.kpi.currentBalance}:
                </span>
                <span>{formatMoney(baseBalanceMain, displayCurrency)}</span>
                <ArrowRight size={14} className="muted-icon" />
                <span className="balance-preview-label">{t.kpi.afterThisTx}:</span>
                <strong
                  className={
                    projectedBalanceMain < 0
                      ? 'expense-text'
                      : projectedBalanceMain > 0
                      ? 'income-text'
                      : ''
                  }
                >
                  {formatMoney(projectedBalanceMain, displayCurrency)}
                </strong>
              </div>
              <div className="balance-preview-sub tabular">
                ≈ {formatMoney(projectedBalanceSub, secondaryCurrency)}
              </div>
            </div>
          </div>

          {/* Title & Note (both optional, compact row) */}
          <div className="form-row-2">
            <div className="form-group">
              <label>{t.modal.titleLabel}</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t.modal.titlePlaceholder}
                className="text-input"
              />
            </div>

            <div className="form-group">
              <label>
                <FileText size={14} /> {t.modal.note}
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t.modal.notePlaceholder}
                className="text-input"
              />
            </div>
          </div>

          {/* Category Grid */}
          <div className="form-group">
            <label>{t.modal.category}</label>
            <div className="category-picker-grid">
              {filteredCategories.map((cat) => {
                const selected = cat.id === categoryId;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    className={`category-option ${selected ? 'selected' : ''}`}
                    style={
                      selected
                        ? { borderColor: cat.color, backgroundColor: `${cat.color}16` }
                        : undefined
                    }
                    onClick={() => setCategoryId(cat.id)}
                  >
                    <span
                      className="cat-dot-icon"
                      style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
                    >
                      <CategoryIcon name={cat.icon} size={15} />
                    </span>
                    <span className="cat-option-label">
                      {settings.lang === 'km' ? cat.nameKm : cat.nameEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date & Payment Method */}
          <div className="form-row-2">
            <div className="form-group">
              <label>
                <Calendar size={14} /> {t.modal.date}
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="text-input tabular"
              />
            </div>

            <div className="form-group">
              <label>
                <CreditCard size={14} /> {t.modal.paymentMethod}
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="text-input"
              >
                <option value="aba">{t.paymentMethods.aba}</option>
                <option value="cash">{t.paymentMethods.cash}</option>
                <option value="wing">{t.paymentMethods.wing}</option>
                <option value="card">{t.paymentMethods.card}</option>
              </select>
            </div>
          </div>

          {error && <div className="form-error">{error}</div>}

          <div className="modal-footer-split">
            <div>
              {editingTx && onDelete && (
                <button
                  type="button"
                  className="btn-danger"
                  onClick={handleDeleteClick}
                >
                  <Trash2 size={15} /> {t.actions.delete}
                </button>
              )}
            </div>
            <div className="modal-footer-right">
              <button type="button" className="btn-secondary" onClick={onClose}>
                {t.actions.cancel}
              </button>
              <button
                type="submit"
                className={`btn-primary ${type === 'income' ? 'income-btn' : 'expense-btn'}`}
              >
                {t.actions.save}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

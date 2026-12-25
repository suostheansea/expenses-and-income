import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpen,
  TrendingDown,
  TrendingUp,
  CalendarRange,
  PieChart,
  Settings,
  Plus,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  FileDown,
  Smartphone,
  WifiOff,
  CheckCircle2,
  X,
} from 'lucide-react';
import { translations } from './data/i18n';
import { DEFAULT_CATEGORIES } from './data/categories';
import {
  DEFAULT_APP_YEAR,
  getCurrentMonthKey,
  getDefaultDateForMonth,
  toUSD,
} from './utils/currency';
import {
  loadAppState,
  saveAppState,
  exportTransactionsToCSV,
  exportBackupJSON,
} from './utils/storage';
import { DashboardView } from './components/DashboardView';
import { CategoryTypeView } from './components/CategoryTypeView';
import { MonthlySummaryView } from './components/MonthlySummaryView';
import { BudgetsView } from './components/BudgetsView';
import { SettingsView } from './components/SettingsView';
import { TransactionModal } from './components/TransactionModal';
import { PdfReportModal } from './components/PdfReportModal';

export default function App() {
  const [state, setState] = useState(() => loadAppState());
  const [activeTab, setActiveTab] = useState('dashboard');
  const [tabHistory, setTabHistory] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState(() => getCurrentMonthKey());
  const [stripYear, setStripYear] = useState(DEFAULT_APP_YEAR);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [modalPreset, setModalPreset] = useState(null);
  const [pdfMonthKey, setPdfMonthKey] = useState(null);
  const [toast, setToast] = useState('');
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(
    () =>
      window.matchMedia?.('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
  );
  const [isOffline, setIsOffline] = useState(() => !navigator.onLine);
  const [offlineReady, setOfflineReady] = useState(() => Boolean(window.__PWA_OFFLINE_READY__));
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  const { transactions, budgets, categories, settings } = state;
  const t = translations[settings.lang] || translations.km;

  // Persist to LocalStorage whenever state changes
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Apply theme attribute to document root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme || 'light');
    document.documentElement.lang = settings.lang === 'km' ? 'km' : 'en';
  }, [settings.theme, settings.lang]);

  // Keep stripYear synced if user jumps to a month of another year
  useEffect(() => {
    if (selectedMonth !== 'ALL' && /^\d{4}-\d{2}$/.test(selectedMonth)) {
      setStripYear(Number(selectedMonth.slice(0, 4)));
    }
  }, [selectedMonth]);

  // Listen for PWA install prompt, online/offline state, and offline-ready cache event
  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const onAppInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
      setShowInstallGuide(false);
    };
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    const onOfflineReady = () => setOfflineReady(true);

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('pwa-offline-ready', onOfflineReady);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('pwa-offline-ready', onOfflineReady);
    };
  }, []);

  const handleInstallClick = async () => {
    if (installPrompt) {
      installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        setIsInstalled(true);
        setInstallPrompt(null);
      }
      return;
    }
    setShowInstallGuide(true);
  };

  // Show temporary toast message
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 2800);
  };

  // Transactions filtered by selected month (or ALL)
  const periodTransactions = useMemo(() => {
    if (selectedMonth === 'ALL') return transactions;
    return transactions.filter((tx) => tx.date?.startsWith(selectedMonth));
  }, [transactions, selectedMonth]);

  // Compute current remaining balance in USD for the target month (used in modal live preview)
  const getMonthBalanceUsd = (targetDate) => {
    const mKey = targetDate ? targetDate.slice(0, 7) : selectedMonth;
    const txs =
      mKey === 'ALL'
        ? transactions
        : transactions.filter((tx) => tx.date?.startsWith(mKey));
    return txs.reduce((sum, tx) => {
      const usd = toUSD(tx.amount, tx.currency, settings.exchangeRate);
      return sum + (tx.type === 'income' ? usd : -usd);
    }, 0);
  };

  const modalBaseBalanceUsd = useMemo(() => {
    const refDate = editingTx?.date || modalPreset?.date || getDefaultDateForMonth(selectedMonth);
    return getMonthBalanceUsd(refDate);
  }, [editingTx, modalPreset, selectedMonth, transactions, settings.exchangeRate]);

  // Track which months in stripYear have transactions (for subtle dot indicator)
  const monthsWithData = useMemo(() => {
    const set = new Set();
    for (const tx of transactions) {
      if (tx.date?.startsWith(`${stripYear}-`)) {
        set.add(tx.date.slice(0, 7));
      }
    }
    return set;
  }, [transactions, stripYear]);

  const handleOpenAdd = (preset = {}) => {
    setEditingTx(null);
    setModalPreset({
      type: preset.type || 'expense',
      categoryId: preset.categoryId || '',
      date: preset.date || getDefaultDateForMonth(selectedMonth),
    });
    setIsModalOpen(true);
  };

  const handleEditTx = (tx) => {
    setEditingTx(tx);
    setModalPreset(null);
    setIsModalOpen(true);
  };

  const handleSaveTx = (tx) => {
    setState((prev) => {
      const exists = prev.transactions.some((item) => item.id === tx.id);
      return {
        ...prev,
        transactions: exists
          ? prev.transactions.map((item) => (item.id === tx.id ? tx : item))
          : [tx, ...prev.transactions],
      };
    });
    showToast(editingTx ? t.toasts.updated : t.toasts.added);
  };

  const handleDeleteTx = (id) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((tx) => tx.id !== id),
    }));
    showToast(t.toasts.deleted);
  };

  const handleSaveBudget = (budget) => {
    setState((prev) => ({
      ...prev,
      budgets: [...prev.budgets.filter((b) => b.categoryId !== budget.categoryId), budget],
    }));
    showToast(t.toasts.budgetSaved);
  };

  const handleDeleteBudget = (id) => {
    setState((prev) => ({
      ...prev,
      budgets: prev.budgets.filter((b) => b.id !== id),
    }));
    showToast(t.toasts.budgetDeleted);
  };

  const handleUpdateSettings = (patch) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const handleAddCategory = (cat) => {
    setState((prev) => ({
      ...prev,
      categories: [...prev.categories, cat],
    }));
    showToast(t.toasts.categoryAdded);
  };

  const handleDeleteCategory = (id) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== id),
    }));
  };

  const handleExportCsv = () => {
    exportTransactionsToCSV(transactions, categories, settings.exchangeRate, settings.lang);
    showToast(t.toasts.exportedCsv);
  };

  const handleExportJson = () => {
    exportBackupJSON(state);
    showToast(t.toasts.exportedJson);
  };

  const handleImportJson = (rawText) => {
    try {
      const parsed = JSON.parse(rawText);
      if (!Array.isArray(parsed.transactions)) throw new Error('Invalid');
      setState((prev) => ({
        transactions: parsed.transactions,
        budgets: Array.isArray(parsed.budgets) ? parsed.budgets : [],
        categories:
          Array.isArray(parsed.categories) && parsed.categories.length > 0
            ? parsed.categories
            : DEFAULT_CATEGORIES,
        settings: { ...prev.settings, ...(parsed.settings || {}) },
      }));
      showToast(t.toasts.importedJson);
    } catch {
      showToast(t.toasts.importError);
    }
  };

  const handleClearAll = () => {
    setState((prev) => ({
      ...prev,
      transactions: [],
      budgets: [],
    }));
    showToast(t.toasts.cleared);
  };

  const desktopNavItems = [
    { id: 'dashboard', label: t.nav.dashboard, icon: BookOpen, tone: 'accent' },
    { id: 'expenses', label: t.nav.expenses, icon: TrendingDown, tone: 'expense' },
    { id: 'income', label: t.nav.income, icon: TrendingUp, tone: 'income' },
    { id: 'monthly', label: t.nav.monthly, icon: CalendarRange, tone: 'accent' },
    { id: 'budgets', label: t.nav.budgets, icon: PieChart, tone: 'accent' },
    { id: 'settings', label: t.nav.settings, icon: Settings, tone: 'accent' },
  ];

  const mobileNavItems = [
    { id: 'dashboard', label: t.nav.dashboard, icon: BookOpen, tone: 'accent' },
    { id: 'expenses', label: t.nav.expenses, icon: TrendingDown, tone: 'expense' },
    { id: 'income', label: t.nav.income, icon: TrendingUp, tone: 'income' },
    { id: 'monthly', label: t.nav.monthly, icon: CalendarRange, tone: 'accent' },
    { id: 'settings', label: t.nav.settings, icon: Settings, tone: 'accent' },
  ];

  const navigateTo = (nextTab) => {
    if (nextTab === activeTab) return;
    setTabHistory((prev) => [...prev.slice(-10), activeTab]);
    setActiveTab(nextTab);
  };

  const handleGoBack = () => {
    setTabHistory((prev) => {
      if (prev.length === 0) {
        setActiveTab('dashboard');
        return prev;
      }
      const previous = prev[prev.length - 1];
      setActiveTab(previous);
      return prev.slice(0, -1);
    });
  };

  const handleJumpToMonth = (monthKey, type = 'expense') => {
    setSelectedMonth(monthKey);
    navigateTo(type === 'income' ? 'income' : 'expenses');
  };

  const showMonthStrip = activeTab !== 'settings' && activeTab !== 'monthly';

  return (
    <div className="app-shell">
      {/* Desktop Sidebar */}
      <aside className="sidebar no-print">
        <div className="brand">
          <div className="brand-logo brand-monogram" aria-label="E.I Logo">
            E.I
          </div>
          <div>
            <div className="brand-name">{t.appName}</div>
            <div className="brand-tagline">{t.appTagline}</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {desktopNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${item.tone} ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => navigateTo(item.id)}
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          {!isInstalled && (
            <button
              type="button"
              className="btn-install-app full-width"
              onClick={handleInstallClick}
            >
              <Smartphone size={15} />
              <span>{t.pwa.installApp}</span>
            </button>
          )}
          <div className="rate-badge tabular">
            <span>1 USD = {settings.exchangeRate.toLocaleString()} ៛</span>
          </div>
          <div className="sidebar-quick-actions">
            <button
              type="button"
              className="btn-income-sm full-width"
              onClick={() => handleOpenAdd({ type: 'income' })}
            >
              <Plus size={16} />
              <span>{t.actions.addIncome}</span>
            </button>
            <button
              type="button"
              className="btn-expense-sm full-width"
              onClick={() => handleOpenAdd({ type: 'expense' })}
            >
              <Plus size={16} />
              <span>{t.actions.addExpense}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="main-area no-print">
        <header className="topbar">
          <div className="topbar-left">
            <div className="mobile-brand">
              <span className="brand-logo sm brand-monogram" aria-label="E.I Logo">
                E.I
              </span>
              <strong>{t.appName}</strong>
            </div>

            {showMonthStrip && (
              <div className="year-mini-switcher">
                <button
                  type="button"
                  className="icon-btn subtle sm"
                  onClick={() => {
                    const nextY = stripYear - 1;
                    setStripYear(nextY);
                    if (selectedMonth !== 'ALL') {
                      setSelectedMonth(`${nextY}-${selectedMonth.slice(5, 7)}`);
                    }
                  }}
                  aria-label="Previous year"
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="year-mini-label tabular">{stripYear}</span>
                <button
                  type="button"
                  className="icon-btn subtle sm"
                  onClick={() => {
                    const nextY = stripYear + 1;
                    setStripYear(nextY);
                    if (selectedMonth !== 'ALL') {
                      setSelectedMonth(`${nextY}-${selectedMonth.slice(5, 7)}`);
                    }
                  }}
                  aria-label="Next year"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>

          <div className="topbar-right">
            {isOffline && (
              <span className="offline-pill" title={t.pwa.offlineMode}>
                <WifiOff size={14} />
                <span className="hide-xs">Offline</span>
              </span>
            )}

            {!isInstalled && (
              <button
                type="button"
                className="btn-install-app sm mobile-only-install"
                onClick={handleInstallClick}
                title={t.pwa.installApp}
              >
                <Smartphone size={15} />
                <span className="hide-xs">{t.pwa.installApp}</span>
              </button>
            )}

            {activeTab !== 'settings' && (
              <button
                type="button"
                className="btn-pdf sm"
                onClick={() => setPdfMonthKey(selectedMonth)}
                title={t.actions.exportPdf}
              >
                <FileDown size={15} />
                <span className="hide-xs">{t.actions.exportPdf}</span>
              </button>
            )}

            {/* Quick Currency Toggle */}
            <button
              type="button"
              className="topbar-chip tabular"
              onClick={() =>
                handleUpdateSettings({
                  displayCurrency: settings.displayCurrency === 'USD' ? 'KHR' : 'USD',
                })
              }
              title={t.settings.displayCurrency}
            >
              {settings.displayCurrency === 'USD' ? '$ USD' : '៛ KHR'}
            </button>

            {/* Quick Language Toggle */}
            <button
              type="button"
              className="topbar-chip"
              onClick={() =>
                handleUpdateSettings({
                  lang: settings.lang === 'km' ? 'en' : 'km',
                })
              }
              title={t.settings.language}
            >
              {settings.lang === 'km' ? 'ខ្មែរ' : 'EN'}
            </button>

            {/* Theme Toggle */}
            <button
              type="button"
              className="icon-btn subtle"
              onClick={() =>
                handleUpdateSettings({
                  theme: settings.theme === 'dark' ? 'light' : 'dark',
                })
              }
              aria-label="Toggle theme"
            >
              {settings.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <button
              type="button"
              className="btn-income-sm"
              onClick={() => handleOpenAdd({ type: 'income' })}
            >
              <Plus size={15} />
              <span className="hide-xs">{t.modal.income}</span>
            </button>

            <button
              type="button"
              className="btn-expense-sm"
              onClick={() => handleOpenAdd({ type: 'expense' })}
            >
              <Plus size={15} />
              <span className="hide-xs">{t.modal.expense}</span>
            </button>
          </div>
        </header>

        {/* Separated Month-by-Month Strip: ខែមករា | ខែកុម្ភៈ | ... | ខែធ្នូ */}
        {showMonthStrip && (
          <div className="month-tabs-strip">
            <div className="month-tabs-inner">
              {t.months.map((mName, idx) => {
                const key = `${stripYear}-${String(idx + 1).padStart(2, '0')}`;
                const active = selectedMonth === key;
                const hasData = monthsWithData.has(key);
                return (
                  <button
                    key={key}
                    type="button"
                    className={`month-strip-pill ${active ? 'active' : ''} ${
                      hasData ? 'has-data' : ''
                    }`}
                    onClick={() => setSelectedMonth(key)}
                  >
                    <span>{settings.lang === 'km' ? `ខែ${mName}` : mName}</span>
                    {hasData && <i className="month-data-dot" />}
                  </button>
                );
              })}

              <button
                type="button"
                className={`month-strip-pill all-pill ${selectedMonth === 'ALL' ? 'active' : ''}`}
                onClick={() => setSelectedMonth('ALL')}
              >
                {t.actions.allTime}
              </button>
            </div>
          </div>
        )}

        <main className="page-content">
          {activeTab === 'dashboard' && (
            <DashboardView
              periodTransactions={periodTransactions}
              selectedMonth={selectedMonth}
              categories={categories}
              settings={settings}
              t={t}
              onNavigate={navigateTo}
              onOpenAdd={handleOpenAdd}
              onEditTx={handleEditTx}
              onDeleteTx={handleDeleteTx}
              onOpenPdf={setPdfMonthKey}
            />
          )}

          {activeTab === 'expenses' && (
            <CategoryTypeView
              mode="expense"
              periodTransactions={periodTransactions}
              selectedMonth={selectedMonth}
              categories={categories}
              settings={settings}
              t={t}
              onBack={handleGoBack}
              onOpenAdd={handleOpenAdd}
              onEditTx={handleEditTx}
              onDeleteTx={handleDeleteTx}
              onOpenBudgets={() => navigateTo('budgets')}
              onOpenPdf={setPdfMonthKey}
            />
          )}

          {activeTab === 'income' && (
            <CategoryTypeView
              mode="income"
              periodTransactions={periodTransactions}
              selectedMonth={selectedMonth}
              categories={categories}
              settings={settings}
              t={t}
              onBack={handleGoBack}
              onOpenAdd={handleOpenAdd}
              onEditTx={handleEditTx}
              onDeleteTx={handleDeleteTx}
              onOpenPdf={setPdfMonthKey}
            />
          )}

          {activeTab === 'monthly' && (
            <MonthlySummaryView
              allTransactions={transactions}
              categories={categories}
              settings={settings}
              t={t}
              onBack={handleGoBack}
              onJumpToMonth={handleJumpToMonth}
              onOpenAdd={handleOpenAdd}
              onEditTx={handleEditTx}
              onDeleteTx={handleDeleteTx}
              onOpenPdf={setPdfMonthKey}
            />
          )}

          {activeTab === 'budgets' && (
            <BudgetsView
              budgets={budgets}
              periodTransactions={periodTransactions}
              categories={categories}
              settings={settings}
              t={t}
              onBack={handleGoBack}
              onSaveBudget={handleSaveBudget}
              onDeleteBudget={handleDeleteBudget}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              categories={categories}
              t={t}
              onBack={handleGoBack}
              isInstalled={isInstalled}
              offlineReady={offlineReady}
              onInstallClick={handleInstallClick}
              onUpdateSettings={handleUpdateSettings}
              onAddCategory={handleAddCategory}
              onDeleteCategory={handleDeleteCategory}
              onExportCsv={handleExportCsv}
              onExportJson={handleExportJson}
              onImportJson={handleImportJson}
              onClearAll={handleClearAll}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav no-print">
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-nav-item ${item.tone} ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => navigateTo(item.id)}
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Add / Edit Transaction Modal */}
      <TransactionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveTx}
        onDelete={handleDeleteTx}
        editingTx={editingTx}
        preset={modalPreset}
        currentBalanceUsd={modalBaseBalanceUsd}
        categories={categories}
        settings={settings}
        t={t}
      />

      {/* Monthly PDF Report Preview & Print Modal */}
      <PdfReportModal
        isOpen={Boolean(pdfMonthKey)}
        monthKey={pdfMonthKey}
        transactions={transactions}
        categories={categories}
        settings={settings}
        t={t}
        onClose={() => setPdfMonthKey(null)}
      />

      {/* Install App Guide Modal (for iPhone Safari / browsers without native prompt) */}
      {showInstallGuide && (
        <div
          className="modal-backdrop no-print"
          onClick={() => setShowInstallGuide(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-card install-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="tx-left">
                <span className="brand-logo sm brand-monogram">E.I</span>
                <h2>{t.pwa.modalTitle}</h2>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowInstallGuide(false)}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <p className="muted-text" style={{ marginTop: 0 }}>
                {t.pwa.modalDesc}
              </p>

              <div className="install-step-box">
                <strong>{t.pwa.iphoneTitle}</strong>
                <p>{t.pwa.iphoneStep}</p>
              </div>

              <div className="install-step-box">
                <strong>{t.pwa.androidTitle}</strong>
                <p>{t.pwa.androidStep}</p>
              </div>

              <div className="offline-info-banner">
                <CheckCircle2 size={17} />
                <span>{t.pwa.offlineNote}</span>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowInstallGuide(false)}
                >
                  {t.actions.close}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {toast && <div className="toast-banner no-print">{toast}</div>}
    </div>
  );
}

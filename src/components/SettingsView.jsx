import React, { useState, useRef } from 'react';
import {
  Globe,
  Coins,
  Sun,
  Moon,
  Download,
  Upload,
  FileSpreadsheet,
  Database,
  Trash2,
  Plus,
  RefreshCw,
  Smartphone,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';
import { AVAILABLE_COLORS, AVAILABLE_ICONS } from '../data/categories';
import { CategoryIcon } from './CategoryIcon';

export function SettingsView({
  settings,
  categories,
  t,
  onBack,
  isInstalled,
  offlineReady,
  onInstallClick,
  onUpdateSettings,
  onAddCategory,
  onDeleteCategory,
  onExportCsv,
  onExportJson,
  onImportJson,
  onClearAll,
}) {
  const [rateInput, setRateInput] = useState(String(settings.exchangeRate || 4000));
  const [catNameKm, setCatNameKm] = useState('');
  const [catNameEn, setCatNameEn] = useState('');
  const [catType, setCatType] = useState('expense');
  const [catIcon, setCatIcon] = useState('Tag');
  const [catColor, setCatColor] = useState('#6366F1');
  const fileInputRef = useRef(null);

  const customCategories = categories.filter((c) => !c.isDefault);

  const handleRateBlur = () => {
    const val = parseFloat(rateInput);
    if (val && val >= 100) {
      onUpdateSettings({ exchangeRate: Math.round(val) });
    } else {
      setRateInput(String(settings.exchangeRate));
    }
  };

  const handleCreateCategory = (e) => {
    e.preventDefault();
    const km = catNameKm.trim() || catNameEn.trim();
    const en = catNameEn.trim() || catNameKm.trim();
    if (!km) return;

    onAddCategory({
      id: `cat-${Date.now()}`,
      type: catType,
      nameKm: km,
      nameEn: en,
      icon: catIcon,
      color: catColor,
      isDefault: false,
    });
    setCatNameKm('');
    setCatNameEn('');
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      onImportJson(ev.target?.result);
    };
    reader.readAsText(file);
    e.target.value = '';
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
            <h2>{t.settings.title}</h2>
            <p className="muted-text">{t.settings.subtitle}</p>
          </div>
        </div>
      </div>

      {/* Mobile Install & Offline Status Card */}
      <section className="card pwa-status-card">
        <div className="pwa-status-left">
          <div className="brand-logo brand-monogram">E.I</div>
          <div>
            <strong>{t.pwa.modalTitle}</strong>
            <p className="muted-text" style={{ marginTop: 2 }}>
              {t.pwa.offlineNote}
            </p>
            <div className="pwa-badges-row">
              <span className="pwa-ready-badge">
                <CheckCircle2 size={14} /> {t.pwa.offlineReady}
              </span>
              {isInstalled && (
                <span className="pwa-ready-badge">
                  <Smartphone size={14} /> {t.pwa.installedBadge}
                </span>
              )}
            </div>
          </div>
        </div>

        {!isInstalled && (
          <button type="button" className="btn-primary" onClick={onInstallClick}>
            <Smartphone size={16} /> {t.pwa.installApp}
          </button>
        )}
      </section>

      {/* General Preferences */}
      <section className="card settings-section">
        <h3>{t.settings.preferences}</h3>

        <div className="settings-list">
          <div className="setting-row">
            <div className="setting-info">
              <div className="setting-title">
                <Globe size={17} /> {t.settings.language}
              </div>
            </div>
            <div className="toggle-pair">
              <button
                type="button"
                className={`toggle-chip ${settings.lang === 'km' ? 'active' : ''}`}
                onClick={() => onUpdateSettings({ lang: 'km' })}
              >
                ខ្មែរ (KH)
              </button>
              <button
                type="button"
                className={`toggle-chip ${settings.lang === 'en' ? 'active' : ''}`}
                onClick={() => onUpdateSettings({ lang: 'en' })}
              >
                English (EN)
              </button>
            </div>
          </div>

          <div className="setting-row">
            <div className="setting-info">
              <div className="setting-title">
                <Coins size={17} /> {t.settings.displayCurrency}
              </div>
            </div>
            <div className="toggle-pair">
              <button
                type="button"
                className={`toggle-chip ${settings.displayCurrency === 'USD' ? 'active' : ''}`}
                onClick={() => onUpdateSettings({ displayCurrency: 'USD' })}
              >
                USD ($)
              </button>
              <button
                type="button"
                className={`toggle-chip ${settings.displayCurrency === 'KHR' ? 'active' : ''}`}
                onClick={() => onUpdateSettings({ displayCurrency: 'KHR' })}
              >
                KHR (៛)
              </button>
            </div>
          </div>

          <div className="setting-row">
            <div className="setting-info">
              <div className="setting-title">
                <RefreshCw size={17} /> {t.settings.exchangeRate}
              </div>
              <p className="setting-hint">{t.settings.exchangeRateHint}</p>
            </div>
            <div className="rate-input-box">
              <span className="rate-prefix">1 USD =</span>
              <input
                type="number"
                min="100"
                step="50"
                value={rateInput}
                onChange={(e) => setRateInput(e.target.value)}
                onBlur={handleRateBlur}
                className="text-input rate-input tabular"
              />
              <span className="rate-suffix">៛</span>
            </div>
          </div>

          <div className="setting-row">
            <div className="setting-info">
              <div className="setting-title">
                {settings.theme === 'dark' ? <Moon size={17} /> : <Sun size={17} />}{' '}
                {t.settings.theme}
              </div>
            </div>
            <div className="toggle-pair">
              <button
                type="button"
                className={`toggle-chip ${settings.theme === 'light' ? 'active' : ''}`}
                onClick={() => onUpdateSettings({ theme: 'light' })}
              >
                <Sun size={14} /> {t.settings.lightMode}
              </button>
              <button
                type="button"
                className={`toggle-chip ${settings.theme === 'dark' ? 'active' : ''}`}
                onClick={() => onUpdateSettings({ theme: 'dark' })}
              >
                <Moon size={14} /> {t.settings.darkMode}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Custom Categories */}
      <section className="card settings-section">
        <h3>{t.settings.customCategories}</h3>

        <form onSubmit={handleCreateCategory} className="custom-cat-form">
          <div className="form-row-3">
            <div className="form-group">
              <label>{t.settings.categoryNameKm}</label>
              <input
                type="text"
                value={catNameKm}
                onChange={(e) => setCatNameKm(e.target.value)}
                placeholder="ឧ. សត្វចិញ្ចឹម"
                className="text-input"
              />
            </div>
            <div className="form-group">
              <label>{t.settings.categoryNameEn}</label>
              <input
                type="text"
                value={catNameEn}
                onChange={(e) => setCatNameEn(e.target.value)}
                placeholder="e.g. Pets"
                className="text-input"
              />
            </div>
            <div className="form-group">
              <label>{t.settings.categoryType}</label>
              <select
                value={catType}
                onChange={(e) => setCatType(e.target.value)}
                className="text-input"
              >
                <option value="expense">{t.modal.expense}</option>
                <option value="income">{t.modal.income}</option>
              </select>
            </div>
          </div>

          <div className="picker-row">
            <div className="form-group">
              <label>{t.settings.categoryColor}</label>
              <div className="swatch-row">
                {AVAILABLE_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`color-swatch ${catColor === c ? 'active' : ''}`}
                    style={{ backgroundColor: c }}
                    onClick={() => setCatColor(c)}
                    aria-label={c}
                  />
                ))}
              </div>
            </div>

            <div className="form-group">
              <label>{t.settings.categoryIcon}</label>
              <div className="icon-swatch-row">
                {AVAILABLE_ICONS.slice(0, 12).map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    className={`icon-swatch ${catIcon === ic ? 'active' : ''}`}
                    style={catIcon === ic ? { color: catColor, borderColor: catColor } : undefined}
                    onClick={() => setCatIcon(ic)}
                  >
                    <CategoryIcon name={ic} size={15} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <button type="submit" className="btn-primary">
              <Plus size={15} /> {t.settings.addCategory}
            </button>
          </div>
        </form>

        {customCategories.length > 0 && (
          <div className="custom-cat-chips">
            {customCategories.map((c) => (
              <div key={c.id} className="custom-cat-chip">
                <span
                  className="cat-dot-icon"
                  style={{ backgroundColor: `${c.color}20`, color: c.color }}
                >
                  <CategoryIcon name={c.icon} size={14} />
                </span>
                <span>
                  {c.nameKm} / {c.nameEn}
                </span>
                <button
                  type="button"
                  className="chip-remove"
                  onClick={() => onDeleteCategory(c.id)}
                  aria-label="Remove"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Data & Backup */}
      <section className="card settings-section">
        <h3>
          <Database size={18} /> {t.settings.dataManagement}
        </h3>
        <p className="muted-text">{t.settings.dataNote}</p>

        <div className="data-actions-grid">
          <button type="button" className="btn-secondary action-tile" onClick={onExportCsv}>
            <FileSpreadsheet size={18} />
            <span>{t.actions.exportCsv}</span>
          </button>

          <button type="button" className="btn-secondary action-tile" onClick={onExportJson}>
            <Download size={18} />
            <span>{t.actions.exportJson}</span>
          </button>

          <button
            type="button"
            className="btn-secondary action-tile"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={18} />
            <span>{t.actions.importJson}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />

          <button
            type="button"
            className="btn-danger action-tile"
            onClick={() => {
              if (window.confirm(t.settings.clearConfirm)) onClearAll();
            }}
          >
            <Trash2 size={18} />
            <span>{t.actions.clearAll}</span>
          </button>
        </div>
      </section>
    </div>
  );
}

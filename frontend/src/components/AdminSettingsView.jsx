import React, { useEffect, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  Check,
  Monitor,
  Moon,
  Plus,
  RotateCcw,
  Save,
  Sun,
  Trash2
} from 'lucide-react';
import { PRIORITIES } from '../data/initialData';
import AlertConfirmDialog from './AlertConfirmDialog';

const ACCENT_PRESETS = [
  { name: 'Indigo', hex: '#3730a3' },
  { name: 'Sapphire', hex: '#1d4ed8' },
  { name: 'Teal', hex: '#0f766e' },
  { name: 'Emerald', hex: '#047857' },
  { name: 'Amber', hex: '#b45309' },
  { name: 'Slate', hex: '#0f172a' }
];

export default function AdminSettingsView({
  settings,
  onSaveSettings,
  onResetSettings
}) {
  const [form, setForm] = useState(settings);
  const [newDept, setNewDept] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const addDepartment = () => {
    const clean = newDept.trim();
    if (!clean) return;
    if (form.departments.some((d) => d.toLowerCase() === clean.toLowerCase())) {
      setFeedback({ type: 'error', text: 'Department already exists in the list.' });
      return;
    }
    updateField('departments', [...form.departments, clean]);
    setNewDept('');
    setFeedback(null);
  };

  const removeDepartment = (dept) => {
    if (form.departments.length <= 1) {
      setFeedback({ type: 'error', text: 'At least one active department is required.' });
      return;
    }
    updateField(
      'departments',
      form.departments.filter((d) => d !== dept)
    );
  };

  const addCategory = () => {
    const clean = newCategory.trim();
    if (!clean) return;
    if (form.categories.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      setFeedback({ type: 'error', text: 'Facility category already exists.' });
      return;
    }
    updateField('categories', [...form.categories, clean]);
    setNewCategory('');
    setFeedback(null);
  };

  const removeCategory = (cat) => {
    if (form.categories.length <= 1) {
      setFeedback({ type: 'error', text: 'At least one facility category is required.' });
      return;
    }
    updateField(
      'categories',
      form.categories.filter((c) => c !== cat)
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      await onSaveSettings(form);
      setFeedback({ type: 'success', text: 'Project and UI settings saved and applied.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Unable to save settings.' });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmReset = async () => {
    setSaving(true);
    try {
      await onResetSettings();
      setConfirmReset(false);
      setFeedback({ type: 'success', text: 'Project and UI settings restored to defaults.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Unable to reset settings.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 1080 }}>
      {/* Top Action Strip */}
      <div
        className="card"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 14
        }}
      >
        <div>
          <h2 style={{ margin: '0 0 4px', fontSize: 19, fontWeight: 800, color: 'var(--ink)' }}>
            Project &amp; UI Configuration
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>
            Customize branding, live interface appearance, registration policy, departments, and facility categories.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            className="btn secondary"
            onClick={() => setConfirmReset(true)}
            disabled={saving}
          >
            <RotateCcw size={14} aria-hidden="true" />
            Reset Defaults
          </button>
          <button type="submit" className="btn" disabled={saving}>
            <Save size={14} aria-hidden="true" />
            {saving ? 'Applying...' : 'Save & Apply Settings'}
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          style={{
            padding: '11px 16px',
            borderRadius: 'var(--radius-lg)',
            fontSize: 13,
            fontWeight: 600,
            background: feedback.type === 'error' ? 'rgba(220, 38, 38, 0.1)' : 'rgba(21, 128, 61, 0.1)',
            border: `1px solid ${feedback.type === 'error' ? 'rgba(220, 38, 38, 0.25)' : 'rgba(21, 128, 61, 0.25)'}`,
            color: feedback.type === 'error' ? 'var(--danger)' : 'var(--success)'
          }}
        >
          {feedback.text}
        </div>
      )}

      {/* 1. UI Appearance & Theme Controls */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <Monitor size={17} style={{ color: 'var(--primary)' }} aria-hidden="true" />
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>UI Appearance &amp; Layout</h3>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 18 }}>
          {/* Theme Mode */}
          <div>
            <span className="form-label">Color Theme</span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[
                { id: 'light', label: 'Light Mode', Icon: Sun },
                { id: 'dark', label: 'Dark Mode', Icon: Moon }
              ].map((m) => {
                const IconComp = m.Icon;
                const active = form.themeMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateField('themeMode', m.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 7,
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-md)',
                      border: `1.5px solid ${active ? 'var(--primary)' : 'var(--input-border)'}`,
                      background: active ? 'var(--primary-soft)' : 'var(--surface)',
                      color: active ? 'var(--primary)' : 'var(--ink)',
                      fontWeight: 700,
                      fontSize: 12.5
                    }}
                  >
                    <IconComp size={14} aria-hidden="true" />
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Layout Density */}
          <div>
            <span className="form-label">Table &amp; Card Density</span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[
                { id: 'comfortable', label: 'Comfortable' },
                { id: 'compact', label: 'Compact' }
              ].map((d) => {
                const active = form.density === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateField('density', d.id)}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-md)',
                      border: `1.5px solid ${active ? 'var(--primary)' : 'var(--input-border)'}`,
                      background: active ? 'var(--primary-soft)' : 'var(--surface)',
                      color: active ? 'var(--primary)' : 'var(--ink)',
                      fontWeight: 700,
                      fontSize: 12.5
                    }}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Corner Radius */}
          <div>
            <span className="form-label">Corner Geometry</span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
              {[
                { id: 'sharp', label: 'Crisp' },
                { id: 'rounded', label: 'Standard' },
                { id: 'soft', label: 'Soft' }
              ].map((r) => {
                const active = form.surfaceRadius === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateField('surfaceRadius', r.id)}
                    style={{
                      padding: '10px 8px',
                      borderRadius: 'var(--radius-md)',
                      border: `1.5px solid ${active ? 'var(--primary)' : 'var(--input-border)'}`,
                      background: active ? 'var(--primary-soft)' : 'var(--surface)',
                      color: active ? 'var(--primary)' : 'var(--ink)',
                      fontWeight: 700,
                      fontSize: 12
                    }}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Accent Swatches */}
        <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--line)' }}>
          <span className="form-label">Primary Accent Color</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {ACCENT_PRESETS.map((preset) => {
              const active = form.accentColor.toLowerCase() === preset.hex.toLowerCase();
              return (
                <button
                  key={preset.hex}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateField('accentColor', preset.hex)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '7px 12px',
                    borderRadius: 'var(--radius-md)',
                    border: `1.5px solid ${active ? preset.hex : 'var(--input-border)'}`,
                    background: 'var(--surface)',
                    color: 'var(--ink)',
                    fontSize: 12,
                    fontWeight: 700
                  }}
                >
                  <span
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: 4,
                      background: preset.hex,
                      display: 'grid',
                      placeItems: 'center',
                      color: '#ffffff'
                    }}
                  >
                    {active && <Check size={10} aria-hidden="true" />}
                  </span>
                  {preset.name}
                </button>
              );
            })}
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 700, color: 'var(--muted)' }}>
              Custom Hex
              <input
                type="color"
                aria-label="Custom accent color"
                value={form.accentColor}
                onChange={(e) => updateField('accentColor', e.target.value)}
                style={{ width: 32, height: 28, border: 'none', background: 'transparent', cursor: 'pointer' }}
              />
            </label>
          </div>
        </div>
      </div>

      {/* 2. Institutional Branding & Workflow Policies */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 18 }}>
        <div className="card">
          <h3 style={{ margin: '0 0 14px', fontSize: 15, fontWeight: 800 }}>Branding &amp; Reference Format</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label htmlFor="set-portal-name" className="form-label">Portal Name</label>
              <input
                id="set-portal-name"
                type="text"
                className="input"
                value={form.portalName}
                onChange={(e) => updateField('portalName', e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="set-inst-name" className="form-label">Institution Name</label>
              <input
                id="set-inst-name"
                type="text"
                className="input"
                value={form.institutionName}
                onChange={(e) => updateField('institutionName', e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="set-tagline" className="form-label">Campus Tagline</label>
              <input
                id="set-tagline"
                type="text"
                className="input"
                value={form.campusTagline}
                onChange={(e) => updateField('campusTagline', e.target.value)}
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label htmlFor="set-ref-prefix" className="form-label">Reference Prefix</label>
                <input
                  id="set-ref-prefix"
                  type="text"
                  className="input mono"
                  value={form.referencePrefix}
                  onChange={(e) => updateField('referencePrefix', e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="set-acad-year" className="form-label">Academic Year</label>
                <input
                  id="set-acad-year"
                  type="text"
                  className="input mono"
                  value={form.academicYear}
                  onChange={(e) => updateField('academicYear', e.target.value)}
                />
              </div>
            </div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>
              Preview Reference Number:{' '}
              <span className="mono" style={{ fontWeight: 700, color: 'var(--ink)' }}>
                {form.referencePrefix || 'Atria'}/CSE/{form.academicYear || '2026-27'}/101
              </span>
            </div>
          </div>
        </div>

        <div className="card">
          <h3 style={{ margin: '0 0 14px', fontSize: 15, fontWeight: 800 }}>Access &amp; Workflow Rules</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <label
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                padding: '12px 14px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--line)',
                background: 'var(--surface-subtle)',
                cursor: 'pointer'
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--ink)' }}>
                  Allow Staff Self-Registration
                </div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                  When disabled, only Administrators can provision new accounts.
                </div>
              </div>
              <input
                type="checkbox"
                checked={form.allowStaffRegistration}
                onChange={(e) => updateField('allowStaffRegistration', e.target.checked)}
                style={{ width: 18, height: 18 }}
              />
            </label>

            <div>
              <label htmlFor="set-def-priority" className="form-label">Default Requisition Priority</label>
              <select
                id="set-def-priority"
                className="input"
                value={form.defaultPriority}
                onChange={(e) => updateField('defaultPriority', e.target.value)}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Departments & Categories Lists */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 18 }}>
        <div className="card">
          <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 800 }}>
            Institutional Departments ({form.departments.length})
          </h3>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <input
              type="text"
              className="input"
              aria-label="New department name"
              value={newDept}
              onChange={(e) => setNewDept(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addDepartment();
                }
              }}
            />
            <button type="button" className="btn small" onClick={addDepartment}>
              <Plus size={14} aria-hidden="true" />
              Add
            </button>
          </div>
          <div style={{ maxHeight: 240, overflowY: 'auto', border: '1px solid var(--line)', borderRadius: 'var(--radius-md)' }}>
            {form.departments.map((dept) => (
              <div
                key={dept}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 12px',
                  borderBottom: '1px solid var(--line)',
                  fontSize: 12.5
                }}
              >
                <span style={{ fontWeight: 600 }}>{dept}</span>
                <button
                  type="button"
                  onClick={() => removeDepartment(dept)}
                  aria-label={`Remove department ${dept}`}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--danger)',
                    padding: 4
                  }}
                >
                  <Trash2 size={13} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 800 }}>
            Facility Categories ({form.categories.length})
          </h3>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <input
              type="text"
              className="input"
              aria-label="New facility category"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCategory();
                }
              }}
            />
            <button type="button" className="btn small" onClick={addCategory}>
              <Plus size={14} aria-hidden="true" />
              Add
            </button>
          </div>
          <div style={{ maxHeight: 240, overflowY: 'auto', border: '1px solid var(--line)', borderRadius: 'var(--radius-md)' }}>
            {form.categories.map((cat) => (
              <div
                key={cat}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 12px',
                  borderBottom: '1px solid var(--line)',
                  fontSize: 12.5
                }}
              >
                <span style={{ fontWeight: 600 }}>{cat}</span>
                <button
                  type="button"
                  onClick={() => removeCategory(cat)}
                  aria-label={`Remove category ${cat}`}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--danger)',
                    padding: 4
                  }}
                >
                  <Trash2 size={13} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {confirmReset && (
          <AlertConfirmDialog
            title="Restore Default Settings?"
            message="This resets portal branding, UI theme preferences, workflow defaults, and institutional lists back to factory defaults."
            confirmLabel="Restore Defaults"
            busy={saving}
            onConfirm={handleConfirmReset}
            onCancel={() => !saving && setConfirmReset(false)}
          />
        )}
      </AnimatePresence>
    </form>
  );
}

import React from 'react';
import { AlertTriangle } from 'lucide-react';
import ModalShell from './ModalShell';

export default function AlertConfirmDialog({
  title,
  message,
  confirmLabel = 'Confirm Delete',
  busy = false,
  onConfirm,
  onCancel
}) {
  return (
    <ModalShell onClose={onCancel} labelledBy="alert-dialog-title" maxWidth={440} role="alertdialog">
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, marginBottom: 18 }}>
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            background: 'rgba(220, 38, 38, 0.1)',
            color: '#dc2626',
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0
          }}
        >
          <AlertTriangle size={20} aria-hidden="true" />
        </div>
        <div>
          <h3 id="alert-dialog-title" style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 800, color: 'var(--ink)' }}>
            {title}
          </h3>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)', lineHeight: 1.5 }}>
            {message}
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        <button type="button" className="btn secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="button" className="btn danger" onClick={onConfirm} disabled={busy}>
          {busy ? 'Processing...' : confirmLabel}
        </button>
      </div>
    </ModalShell>
  );
}

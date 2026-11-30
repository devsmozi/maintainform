import React from 'react';
import { Printer, X } from 'lucide-react';
import ModalShell from './ModalShell';
import AtriaFormSlip from './AtriaFormSlip';

export default function PrintSlipModal({ ticket, onClose }) {
  if (!ticket) return null;

  return (
    <ModalShell onClose={onClose} labelledBy="print-slip-title" maxWidth={860}>
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 12 }}>
        <div>
          <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--primary)' }}>
            OFFICIAL REQUISITION RECORD
          </span>
          <h3 id="print-slip-title" style={{ margin: '2px 0 0', fontSize: 18, fontWeight: 800 }}>
            Requisition Slip (<span className="mono">{ticket.id}</span>)
          </h3>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn small" onClick={() => window.print()}>
            <Printer size={14} aria-hidden="true" />
            Print Slip
          </button>
          <button type="button" className="btn small secondary" onClick={onClose} aria-label="Close Print Preview">
            <X size={14} aria-hidden="true" />
            Close
          </button>
        </div>
      </div>

      <AtriaFormSlip data={ticket} />
    </ModalShell>
  );
}

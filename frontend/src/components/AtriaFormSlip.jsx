import React, { useState } from 'react';

export default function AtriaFormSlip({ data, settings }) {
  const [logoError, setLogoError] = useState(false);

  if (!data) return null;

  const totalRows = Math.max(6, data.items?.length || 0);
  const rows = Array.from({ length: totalRows }, (_, i) => data.items?.[i] || null);
  const institutionTitle = (settings?.institutionName || 'Atria Institute of Technology').toUpperCase();

  const verRating = data.verificationAction?.rating || '';
  const hasAccounts = Boolean(data.accountsAction?.verified);
  const disb = data.disbursementAction || null;

  return (
    <div
      className="atria-slip-sheet"
      style={{
        background: '#ffffff',
        border: '1.5px solid #1e293b',
        padding: '22px 24px',
        fontFamily: 'Georgia, "Times New Roman", serif',
        color: '#0f172a',
        borderRadius: 4
      }}
    >
      {/* Institutional Letterhead */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '84px 1fr 84px',
          alignItems: 'center',
          borderBottom: '2px solid #0f172a',
          paddingBottom: 10,
          marginBottom: 10,
          gap: 10
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          {!logoError ? (
            <img
              src="/assets/aistudio/Atria_Logo_200_cwpE67n_f945ca79.png"
              alt="Atria Institute of Technology ESTD. 2000"
              referrerPolicy="no-referrer"
              onError={() => setLogoError(true)}
              style={{
                width: 66,
                height: 66,
                objectFit: 'contain'
              }}
            />
          ) : (
            <svg width="56" height="44" viewBox="0 0 64 48" fill="none" aria-hidden="true">
              <path d="M8 38L20 12L32 30L44 12L56 38H8Z" stroke="#1e293b" strokeWidth="2.4" fill="#f1f5f9" />
              <path d="M22 38L32 22L42 38" stroke="#1e293b" strokeWidth="2" />
              <circle cx="32" cy="10" r="3" fill="#1e293b" />
            </svg>
          )}
        </div>

        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: 0.4 }}>
            {institutionTitle}
          </div>
          <div style={{ fontSize: 11, marginTop: 2 }}>
            Anandanagar, Hebbal, Bengaluru – 560 024
          </div>
          <div style={{ fontSize: 10.5 }}>
            Approved by AICTE, Affiliated to VTU, Belagavi
          </div>
          <div style={{ fontSize: 10.5, fontWeight: 700 }}>
            Accredited by NAAC A++ &amp; NBA
          </div>
        </div>

        <div />
      </div>

      {/* Ref and Date */}
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 10 }}>
        <div>
          <strong>Ref:</strong> <span className="mono">{data.refNo || 'Atria/2026-27/____'}</span>
        </div>
        <div>
          <strong>Date:</strong> <span className="tabular-nums">{data.date}</span>
        </div>
      </div>

      {/* Addressee */}
      <div style={{ fontSize: 12, marginBottom: 8, lineHeight: 1.45 }}>
        <div>To,</div>
        <div>The Principal,</div>
      </div>

      {/* Subject */}
      <div style={{ fontSize: 12.5, fontWeight: 700, textAlign: 'center', margin: '8px 0 10px' }}>
        Sub: Request for repair/maintenance/service/replace of utility/routine facility items
      </div>

      {/* Department */}
      <div style={{ fontSize: 12, marginBottom: 8 }}>
        <strong>Department/Section:</strong> {data.department}
      </div>

      {/* Salutation sentence */}
      <div style={{ fontSize: 11.5, marginBottom: 10, lineHeight: 1.45 }}>
        With reference to the subject line request your kind approval for repair/maintenance/service/replace of
        utility/routine facility items tabulated below.
      </div>

      {/* 6-row Tabulated Items */}
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5, marginBottom: 4 }}>
        <thead>
          <tr style={{ background: '#f8fafc' }}>
            <th style={{ border: '1px solid #334155', padding: '5px 6px', width: 32 }}>SN</th>
            <th style={{ border: '1px solid #334155', padding: '5px 6px', textAlign: 'left' }}>Particulars</th>
            <th style={{ border: '1px solid #334155', padding: '5px 6px', textAlign: 'left' }}>Nature of the Issue</th>
            <th style={{ border: '1px solid #334155', padding: '5px 6px', textAlign: 'left' }}>Location</th>
            <th style={{ border: '1px solid #334155', padding: '5px 6px', width: 58 }}>Qty</th>
            <th style={{ border: '1px solid #334155', padding: '5px 6px', textAlign: 'left' }}>Remarks</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((item, idx) => (
            <tr key={idx}>
              <td style={{ border: '1px solid #334155', padding: '5px 6px', textAlign: 'center', fontWeight: 700 }} className="tabular-nums">
                {idx + 1}
              </td>
              <td style={{ border: '1px solid #334155', padding: '5px 6px', height: 24 }}>
                {item?.particulars || ''}
              </td>
              <td style={{ border: '1px solid #334155', padding: '5px 6px' }}>
                {item?.issue || ''}
              </td>
              <td style={{ border: '1px solid #334155', padding: '5px 6px' }}>
                {item?.location || ''}
              </td>
              <td style={{ border: '1px solid #334155', padding: '5px 6px', textAlign: 'center' }} className="tabular-nums">
                {item?.qty || ''}
              </td>
              <td style={{ border: '1px solid #334155', padding: '5px 6px' }}>
                {item?.remarks || ''}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ fontSize: 10, fontStyle: 'italic', marginBottom: 8 }}>
        Note: Separate sheet may be added
      </div>

      {/* Ticket raised by */}
      <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 3 }}>Ticket raised by</div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, marginBottom: 8 }}>
        <tbody>
          <tr>
            <td style={{ border: '1px solid #334155', padding: '4px 8px', width: '28%' }}>
              <div style={{ color: '#475569', fontSize: 10 }}>Name</div>
              <div style={{ minHeight: 16, fontWeight: 700 }}>{data.requesterName || ''}</div>
            </td>
            <td style={{ border: '1px solid #334155', padding: '4px 8px', width: '24%' }}>
              <div style={{ color: '#475569', fontSize: 10 }}>Date and Time</div>
              <div style={{ minHeight: 16 }} className="tabular-nums">
                {data.raisedAt || data.timeline?.[0]?.at || data.date}
              </div>
            </td>
            <td style={{ border: '1px solid #334155', padding: '4px 8px', width: '24%' }}>
              <div style={{ color: '#475569', fontSize: 10 }}>Signature / ID</div>
              <div style={{ minHeight: 16, fontStyle: 'italic' }}>
                {data.requesterSignature || data.requesterId || ''}
              </div>
            </td>
            <td style={{ border: '1px solid #334155', padding: '4px 8px', width: '24%' }}>
              <div style={{ color: '#475569', fontSize: 10 }}>Mobile No</div>
              <div style={{ minHeight: 16 }} className="tabular-nums">{data.requesterMobile || ''}</div>
            </td>
          </tr>
        </tbody>
      </table>

      {/* HoD/Section Head */}
      <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 3 }}>HoD/Section Head</div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, marginBottom: 8 }}>
        <tbody>
          <tr>
            <td style={{ border: '1px solid #334155', padding: '4px 8px', width: '24%' }}>
              <div style={{ color: '#475569', fontSize: 10 }}>Signature</div>
              <div style={{ minHeight: 16, fontWeight: 700 }}>{data.hodAction?.hodName || ''}</div>
            </td>
            <td style={{ border: '1px solid #334155', padding: '4px 8px', width: '44%' }}>
              <div style={{ color: '#475569', fontSize: 10 }}>Remarks</div>
              <div style={{ minHeight: 16 }}>{data.hodAction?.remarks || ''}</div>
            </td>
            <td style={{ border: '1px solid #334155', padding: '4px 8px', width: '32%' }}>
              <div style={{ color: '#475569', fontSize: 10 }}>Requirement</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
                {['Normal', 'Priority', 'Urgency'].map((lvl) => {
                  const selected = data.priority === lvl;
                  return (
                    <span
                      key={lvl}
                      style={{
                        fontWeight: selected ? 800 : 400,
                        textDecoration: selected ? 'underline' : 'none',
                        padding: selected ? '0 4px' : 0,
                        border: selected ? '1px solid #0f172a' : 'none',
                        borderRadius: 3
                      }}
                    >
                      {lvl}
                    </span>
                  );
                })}
              </div>
            </td>
          </tr>
        </tbody>
      </table>

      {/* Principal Remark */}
      <div style={{ border: '1px solid #334155', padding: '6px 8px', fontSize: 11, marginBottom: 8 }}>
        <strong>Principal Remark: </strong>
        <span>{data.principalAction?.remarks || ''}</span>
      </div>

      {/* Issue attended by (4 columns matching physical slip) */}
      <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 3 }}>Issue attended by</div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, marginBottom: 8 }}>
        <tbody>
          <tr>
            <td style={{ border: '1px solid #334155', padding: '4px 8px', width: '25%' }}>
              <div style={{ color: '#475569', fontSize: 10 }}>Name</div>
              <div style={{ minHeight: 16 }}>{data.facilityAction?.assignedTechnician || ''}</div>
            </td>
            <td style={{ border: '1px solid #334155', padding: '4px 8px', width: '24%' }}>
              <div style={{ color: '#475569', fontSize: 10 }}>Date and Time</div>
              <div style={{ minHeight: 16 }} className="tabular-nums">{data.facilityAction?.startedAt || ''}</div>
            </td>
            <td style={{ border: '1px solid #334155', padding: '4px 8px', width: '22%' }}>
              <div style={{ color: '#475569', fontSize: 10 }}>Approximate Cost</div>
              <div style={{ minHeight: 16 }} className="tabular-nums">
                {data.facilityAction?.approximateCost ? `Rs. ${data.facilityAction.approximateCost}` : ''}
              </div>
            </td>
            <td style={{ border: '1px solid #334155', padding: '4px 8px', width: '29%' }}>
              <div style={{ color: '#475569', fontSize: 10 }}>Remarks</div>
              <div style={{ minHeight: 16 }}>{data.facilityAction?.status || ''}</div>
            </td>
          </tr>
        </tbody>
      </table>

      {/* Issue Solved by (4 columns matching physical slip) */}
      <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 3 }}>
        Issue Solved by <span style={{ fontWeight: 400, fontStyle: 'italic' }}>(Logbook has to be maintained)</span>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, marginBottom: 8 }}>
        <tbody>
          <tr>
            <td style={{ border: '1px solid #334155', padding: '4px 8px', width: '24%' }}>
              <div style={{ color: '#475569', fontSize: 10 }}>Name</div>
              <div style={{ minHeight: 16 }}>
                {data.status === 'Resolved' ? data.facilityAction?.assignedTechnician || 'Facility Crew' : ''}
              </div>
            </td>
            <td style={{ border: '1px solid #334155', padding: '4px 8px', width: '22%' }}>
              <div style={{ color: '#475569', fontSize: 10 }}>Date and Time</div>
              <div style={{ minHeight: 16 }} className="tabular-nums">{data.facilityAction?.resolvedAt || ''}</div>
            </td>
            <td style={{ border: '1px solid #334155', padding: '4px 8px', width: '27%' }}>
              <div style={{ color: '#475569', fontSize: 10 }}>Cash Receipt/ Voucher No. &amp; Date</div>
              <div style={{ minHeight: 16 }} className="tabular-nums">
                {[data.facilityAction?.voucherNo, data.facilityAction?.voucherDate].filter(Boolean).join(' · ')}
              </div>
            </td>
            <td style={{ border: '1px solid #334155', padding: '4px 8px', width: '27%' }}>
              <div style={{ color: '#475569', fontSize: 10 }}>Remarks</div>
              <div style={{ minHeight: 16 }}>{data.facilityAction?.resolutionNotes || ''}</div>
            </td>
          </tr>
        </tbody>
      </table>

      {/* Verified by */}
      <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 3 }}>Verified by</div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, marginBottom: 10 }}>
        <tbody>
          <tr>
            <td style={{ border: '1px solid #334155', padding: '4px 8px', width: '25%' }}>
              <div style={{ color: '#475569', fontSize: 10 }}>Ticket raiser Name</div>
              <div style={{ minHeight: 16, fontWeight: verRating ? 700 : 400 }}>
                {data.verificationAction?.verifiedBy || (data.status === 'Resolved' ? data.requesterName : '')}
              </div>
            </td>
            <td style={{ border: '1px solid #334155', padding: '4px 8px', width: '22%' }}>
              <div style={{ color: '#475569', fontSize: 10 }}>Date and Time</div>
              <div style={{ minHeight: 16 }} className="tabular-nums">
                {data.verificationAction?.verifiedAt || data.facilityAction?.resolvedAt || ''}
              </div>
            </td>
            <td style={{ border: '1px solid #334155', padding: '4px 8px', width: '28%' }}>
              <div style={{ color: '#475569', fontSize: 10 }}>Remarks</div>
              <div style={{ fontSize: 10.5 }}>
                <span
                  style={{
                    fontWeight: verRating === 'Satisfactory' ? 800 : 400,
                    textDecoration: verRating === 'Satisfactory' ? 'underline' : 'none'
                  }}
                >
                  Satisfactory
                </span>
                {' / '}
                <span
                  style={{
                    fontWeight: verRating === 'Not Satisfactory' ? 800 : 400,
                    textDecoration: verRating === 'Not Satisfactory' ? 'underline' : 'none'
                  }}
                >
                  Not Satisfactory
                </span>
                {data.verificationAction?.remarks &&
                  data.verificationAction.remarks !== verRating && (
                    <div style={{ fontSize: 10, marginTop: 2 }}>{data.verificationAction.remarks}</div>
                  )}
              </div>
            </td>
            <td style={{ border: '1px solid #334155', padding: '4px 8px', width: '25%' }}>
              <div style={{ color: '#475569', fontSize: 10 }}>Sign. of the Facility Supervisor</div>
              <div style={{ minHeight: 16, fontStyle: 'italic' }}>
                {data.facilityAction?.supervisorSignedBy || ''}
              </div>
            </td>
          </tr>
        </tbody>
      </table>

      {/* Bill Verified by Account Section + Principal Approval Disbursed details */}
      <div style={{ fontSize: 11, marginBottom: 10 }}>
        Bill verified by Account Section (Signature with date):{' '}
        <span style={{ fontWeight: 700, borderBottom: '1px solid #334155', padding: '0 8px' }}>
          {hasAccounts ? `${data.accountsAction.verifiedBy} (${data.accountsAction.verifiedAt})` : '____________________________'}
        </span>
      </div>

      <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 4 }}>Principal Approval</div>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, fontSize: 11 }}>
        <div>
          Disbursed details: Amount{' '}
          <span style={{ fontWeight: 700, borderBottom: '1px solid #334155', padding: '0 6px' }} className="tabular-nums">
            {disb?.amount ? `Rs. ${disb.amount}` : '_________'}
          </span>
          {' ; Cash/Cheque No. & date: '}
          <span style={{ fontWeight: 700, borderBottom: '1px solid #334155', padding: '0 6px' }} className="tabular-nums">
            {disb?.chequeOrCashNo ? `${disb.chequeOrCashNo}${disb.date ? ` (${disb.date})` : ''}` : '__________________'}
          </span>
        </div>
        <div>
          Sign. of the recipient:{' '}
          <span style={{ fontWeight: 700, borderBottom: '1px solid #334155', padding: '0 6px' }}>
            {disb?.recipientSign || '_________________'}
          </span>
        </div>
      </div>
    </div>
  );
}

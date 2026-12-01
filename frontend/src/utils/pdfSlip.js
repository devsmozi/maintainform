import { jsPDF } from 'jspdf';

/**
 * Generates and downloads an exact A4 official Atria Requisition Form PDF
 * directly via jsPDF vector primitives (works cleanly inside sandboxed iframes).
 */
export function downloadRequisitionPdf(data, settings) {
  if (!data) return false;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = 210;
  const margin = 12;
  const contentWidth = pageWidth - margin * 2; // 186mm
  let y = 12;

  const ensureSpace = (neededMm) => {
    if (y + neededMm > 283) {
      doc.addPage();
      y = 14;
    }
  };

  // Outer sheet border frame
  doc.setDrawColor(30, 41, 59);
  doc.setLineWidth(0.4);

  // Header Logo Emblem (vector triangle motif matching AtriaFormSlip)
  doc.setFillColor(241, 245, 249);
  doc.triangle(margin + 4, y + 12, margin + 9, y + 3, margin + 14, y + 12, 'FD');
  doc.triangle(margin + 10, y + 12, margin + 15, y + 3, margin + 20, y + 12, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(15, 23, 42);
  doc.text('ATRIA', margin + 12, y + 16, { align: 'center' });

  // Institutional Letterhead
  const institutionTitle = (settings?.institutionName || 'Atria Institute of Technology').toUpperCase();
  doc.setFont('times', 'bold');
  doc.setFontSize(14.5);
  doc.text(institutionTitle, pageWidth / 2, y + 5, { align: 'center' });

  doc.setFont('times', 'normal');
  doc.setFontSize(9.5);
  doc.text('Anandanagar, Bengaluru - 560 024', pageWidth / 2, y + 9.5, { align: 'center' });
  doc.text('Approved by AICTE, Affiliated to VTU, Belagavi', pageWidth / 2, y + 13.5, { align: 'center' });
  doc.setFont('times', 'bold');
  doc.text('Accredited by NAAC A++ & NBA', pageWidth / 2, y + 17.5, { align: 'center' });

  y += 20;
  doc.setLineWidth(0.6);
  doc.line(margin, y, margin + contentWidth, y);
  doc.setLineWidth(0.3);

  // Ref & Date
  y += 6;
  doc.setFont('times', 'bold');
  doc.setFontSize(10);
  doc.text('Ref:', margin, y);
  doc.setFont('courier', 'normal');
  doc.text(String(data.refNo || 'Atria/2026-27/____'), margin + 9, y);

  doc.setFont('times', 'bold');
  const dateLabel = 'Date: ';
  const dateVal = String(data.date || '');
  doc.text(`${dateLabel}${dateVal}`, margin + contentWidth, y, { align: 'right' });

  // Addressee
  y += 6;
  doc.setFont('times', 'normal');
  doc.text('To,', margin, y);
  y += 4.5;
  doc.text('The Principal,', margin, y);

  // Subject
  y += 6;
  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.text(
    'Sub: Request for repair/maintenance/service/replace of utility/routine facility items',
    pageWidth / 2,
    y,
    { align: 'center' }
  );

  // Department
  y += 6;
  doc.setFontSize(10);
  doc.setFont('times', 'bold');
  doc.text('Department/Section:', margin, y);
  doc.setFont('times', 'normal');
  doc.text(String(data.department || ''), margin + 35, y);

  // Salutation
  y += 5.5;
  const introLines = doc.splitTextToSize(
    'With reference to the subject line request your kind approval for repair/maintenance/service/replace of utility/routine facility items tabulated below.',
    contentWidth
  );
  doc.text(introLines, margin, y);
  y += introLines.length * 4.3 + 2;

  // Items Table
  const colWidths = [10, 48, 52, 32, 14, 30]; // Total = 186mm
  const headers = ['SN', 'Particulars', 'Nature of the Issue', 'Location', 'Qty', 'Remarks'];

  const drawRow = (cells, isHeader = false, minHeight = 7) => {
    doc.setFont('times', isHeader ? 'bold' : 'normal');
    doc.setFontSize(9);

    const wrapped = cells.map((text, idx) =>
      doc.splitTextToSize(String(text || ''), colWidths[idx] - 3)
    );
    const maxLines = Math.max(1, ...wrapped.map((w) => w.length));
    const rowHeight = Math.max(minHeight, maxLines * 4 + 2.5);

    ensureSpace(rowHeight);

    let x = margin;
    for (let i = 0; i < cells.length; i += 1) {
      if (isHeader) {
        doc.setFillColor(248, 250, 252);
        doc.rect(x, y, colWidths[i], rowHeight, 'FD');
      } else {
        doc.rect(x, y, colWidths[i], rowHeight);
      }

      const alignCenter = i === 0 || i === 4 || isHeader;
      const textX = alignCenter ? x + colWidths[i] / 2 : x + 1.5;
      doc.text(wrapped[i], textX, y + 4.2, {
        align: alignCenter && (i === 0 || i === 4) ? 'center' : 'left'
      });
      x += colWidths[i];
    }
    y += rowHeight;
  };

  drawRow(headers, true, 7.5);
  const totalRows = Math.max(6, data.items?.length || 0);
  for (let i = 0; i < totalRows; i += 1) {
    const item = data.items?.[i];
    drawRow([
      String(i + 1),
      item?.particulars || '',
      item?.issue || '',
      item?.location || '',
      item?.qty || '',
      item?.remarks || ''
    ]);
  }

  y += 4;
  doc.setFont('times', 'italic');
  doc.setFontSize(8.5);
  doc.text('Note: Separate sheet may be added', margin, y);
  y += 5;

  const drawBoxRow = (sectionTitle, columns) => {
    ensureSpace(22);
    if (sectionTitle) {
      doc.setFont('times', 'bold');
      doc.setFontSize(9.5);
      doc.text(sectionTitle, margin, y);
      y += 2;
    }

    const boxHeight = Math.max(
      12,
      ...columns.map((c) => {
        const lines = doc.splitTextToSize(String(c.value || ''), c.width - 3);
        return lines.length * 4 + 7;
      })
    );

    let x = margin;
    columns.forEach((col) => {
      doc.rect(x, y, col.width, boxHeight);
      doc.setFont('times', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      doc.text(col.label, x + 2, y + 3.8);

      doc.setTextColor(15, 23, 42);
      doc.setFont('times', col.bold ? 'bold' : 'normal');
      doc.setFontSize(9);
      const valLines = doc.splitTextToSize(String(col.value || ''), col.width - 3);
      doc.text(valLines, x + 2, y + 8);
      x += col.width;
    });
    y += boxHeight + 4;
  };

  // Ticket raised by
  drawBoxRow('Ticket raised by', [
    { label: 'Name', value: data.requesterName || '', width: 52, bold: true },
    { label: 'Date and Time', value: data.raisedAt || data.timeline?.[0]?.at || data.date || '', width: 46 },
    { label: 'Signature / ID', value: data.requesterSignature || data.requesterId || '', width: 44 },
    { label: 'Mobile No', value: data.requesterMobile || '', width: 44 }
  ]);

  // HoD / Section Head
  drawBoxRow('HoD/Section Head', [
    { label: 'Signature', value: data.hodAction?.hodName || '', width: 46, bold: true },
    { label: 'Remarks', value: data.hodAction?.remarks || '', width: 82 },
    {
      label: 'Requirement',
      value: ['Normal', 'Priority', 'Urgency']
        .map((lvl) => (data.priority === lvl ? `[${lvl}]` : lvl))
        .join('  '),
      width: 58,
      bold: true
    }
  ]);

  // Principal Remark
  ensureSpace(14);
  const prnText = `Principal Remark: ${data.principalAction?.remarks || ''}`;
  const prnLines = doc.splitTextToSize(prnText, contentWidth - 4);
  const prnHeight = Math.max(9, prnLines.length * 4 + 4);
  doc.rect(margin, y, contentWidth, prnHeight);
  doc.setFont('times', 'bold');
  doc.setFontSize(9.5);
  doc.text('Principal Remark:', margin + 2, y + 5.5);
  doc.setFont('times', 'normal');
  const remOnly = doc.splitTextToSize(String(data.principalAction?.remarks || ''), contentWidth - 36);
  doc.text(remOnly, margin + 33, y + 5.5);
  y += prnHeight + 4;

  // Issue attended by
  drawBoxRow('Issue attended by', [
    { label: 'Name', value: data.facilityAction?.assignedTechnician || '', width: 52 },
    { label: 'Date and Time', value: data.facilityAction?.startedAt || '', width: 48 },
    { label: 'Remarks', value: data.facilityAction?.status || '', width: 86 }
  ]);

  // Issue Solved by
  drawBoxRow('Issue Solved by (Logbook has to be maintained)', [
    {
      label: 'Name',
      value: data.status === 'Resolved' ? data.facilityAction?.assignedTechnician || 'Facility Crew' : '',
      width: 52
    },
    { label: 'Date and Time', value: data.facilityAction?.resolvedAt || '', width: 48 },
    { label: 'Remarks', value: data.facilityAction?.resolutionNotes || '', width: 86 }
  ]);

  // Verified by
  drawBoxRow('Verified by', [
    { label: 'Ticket raiser Name', value: data.status === 'Resolved' ? data.requesterName : '', width: 46 },
    { label: 'Date and Time', value: data.facilityAction?.resolvedAt || '', width: 42 },
    { label: 'Remarks', value: 'Satisfactory / Not Satisfactory', width: 52 },
    { label: 'Sign. of the Facility Supervisor', value: '', width: 46 }
  ]);

  const fileName = `${String(data.id || data.refNo || 'Atria-Requisition').replace(/[^A-Za-z0-9_-]/g, '_')}.pdf`;
  doc.save(fileName);
  return true;
}

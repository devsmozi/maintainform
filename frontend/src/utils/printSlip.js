/**
 * Prints an already-rendered AtriaFormSlip DOM node cleanly using an isolated
 * same-origin hidden iframe (never uses window.open), with window.print() fallback.
 */
export function printSlipElement(element, docTitle = 'Atria Requisition Form') {
  if (!element) {
    window.print();
    return;
  }

  const markup = element.outerHTML;
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';

  document.body.appendChild(iframe);

  const cleanup = () => {
    setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 600);
  };

  try {
    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc || !iframe.contentWindow) {
      cleanup();
      window.print();
      return;
    }

    const safeTitle = String(docTitle).replace(/[<>&"']/g, '');

    doc.open();
    doc.write(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${safeTitle}</title>
    <style>
      @page {
        size: A4 portrait;
        margin: 10mm;
      }
      * {
        box-sizing: border-box;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      html, body {
        margin: 0;
        padding: 0;
        background: #ffffff;
        color: #0f172a;
        font-family: Georgia, "Times New Roman", serif;
      }
      .mono {
        font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
      }
      .tabular-nums {
        font-variant-numeric: tabular-nums;
      }
      .atria-slip-sheet {
        width: 100% !important;
        max-width: 100% !important;
        margin: 0 !important;
        border: 1.5px solid #1e293b !important;
        box-shadow: none !important;
        border-radius: 0 !important;
        background: #ffffff !important;
        color: #0f172a !important;
      }
    </style>
  </head>
  <body>
    ${markup}
  </body>
</html>`);
    doc.close();

    const trigger = () => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.onafterprint = cleanup;
        iframe.contentWindow.print();
      } catch {
        cleanup();
        window.print();
      }
      setTimeout(cleanup, 4000);
    };

    if (doc.readyState === 'complete') {
      setTimeout(trigger, 60);
    } else {
      iframe.onload = () => setTimeout(trigger, 60);
    }
  } catch {
    cleanup();
    window.print();
  }
}

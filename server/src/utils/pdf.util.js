const PDFDocument = require('pdfkit');

/**
 * Generate a PDF report buffer for services, payments, or feedback.
 * @param {string} type - 'services' | 'payments' | 'feedback'
 * @param {Array} data - Report data array
 * @param {Object} filters - { startDate, endDate }
 * @returns {Promise<Buffer>}
 */
const generatePDFReport = (type, data, filters = {}) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      // ── Header ──
      doc
        .fontSize(22)
        .fillColor('#0ea5e9')
        .text('AquaCare', { align: 'center' })
        .moveDown(0.3);

      doc
        .fontSize(14)
        .fillColor('#334155')
        .text(`${type.charAt(0).toUpperCase() + type.slice(1)} Report`, { align: 'center' })
        .moveDown(0.3);

      // Date range
      const dateRange = [];
      if (filters.startDate) dateRange.push(`From: ${new Date(filters.startDate).toLocaleDateString()}`);
      if (filters.endDate) dateRange.push(`To: ${new Date(filters.endDate).toLocaleDateString()}`);
      if (dateRange.length) {
        doc.fontSize(10).fillColor('#64748b').text(dateRange.join('  |  '), { align: 'center' });
      }
      doc.fontSize(10).fillColor('#94a3b8').text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
      doc.moveDown(1);

      // ── Divider ──
      doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke('#e2e8f0');
      doc.moveDown(0.5);

      // ── Summary ──
      doc.fontSize(12).fillColor('#0f172a').text(`Total Records: ${data.length}`, { align: 'left' });
      doc.moveDown(0.5);

      // ── Table Content ──
      switch (type) {
        case 'services':
          _renderServicesTable(doc, data);
          break;
        case 'payments':
          _renderPaymentsTable(doc, data);
          break;
        case 'feedback':
          _renderFeedbackTable(doc, data);
          break;
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

function _renderServicesTable(doc, data) {
  const headers = ['#', 'Client', 'Employee', 'Status', 'Scheduled', 'Cost'];
  const colWidths = [30, 120, 100, 80, 90, 75];
  _drawTableHeader(doc, headers, colWidths);

  data.forEach((item, i) => {
    if (doc.y > 720) {
      doc.addPage();
      _drawTableHeader(doc, headers, colWidths);
    }
    const row = [
      String(i + 1),
      item.client?.name || 'N/A',
      item.employee?.name || 'Unassigned',
      item.status || 'N/A',
      item.scheduledDate ? new Date(item.scheduledDate).toLocaleDateString() : 'N/A',
      `₹${(item.totalCost || 0).toLocaleString()}`,
    ];
    _drawTableRow(doc, row, colWidths, i % 2 === 0);
  });
}

function _renderPaymentsTable(doc, data) {
  const headers = ['#', 'Client', 'Employee', 'Total', 'Collected', 'Status'];
  const colWidths = [30, 120, 100, 75, 85, 85];
  _drawTableHeader(doc, headers, colWidths);

  let totalAmount = 0;
  let totalCollected = 0;

  data.forEach((item, i) => {
    if (doc.y > 720) {
      doc.addPage();
      _drawTableHeader(doc, headers, colWidths);
    }
    totalAmount += item.totalCost || 0;
    totalCollected += item.paymentCollected || 0;

    const row = [
      String(i + 1),
      item.client?.name || 'N/A',
      item.employee?.name || 'N/A',
      `₹${(item.totalCost || 0).toLocaleString()}`,
      `₹${(item.paymentCollected || 0).toLocaleString()}`,
      item.paymentStatus || 'N/A',
    ];
    _drawTableRow(doc, row, colWidths, i % 2 === 0);
  });

  // Summary footer
  doc.moveDown(1);
  doc.fontSize(11).fillColor('#0f172a');
  doc.text(`Total Amount: ₹${totalAmount.toLocaleString()}`, { continued: true });
  doc.text(`    |    Total Collected: ₹${totalCollected.toLocaleString()}`);
}

function _renderFeedbackTable(doc, data) {
  const headers = ['#', 'Client', 'Employee', 'Rating', 'Comment', 'Date'];
  const colWidths = [30, 100, 100, 55, 130, 80];
  _drawTableHeader(doc, headers, colWidths);

  data.forEach((item, i) => {
    if (doc.y > 720) {
      doc.addPage();
      _drawTableHeader(doc, headers, colWidths);
    }
    const row = [
      String(i + 1),
      item.client?.name || 'N/A',
      item.service?.employee?.name || 'N/A',
      `${'★'.repeat(item.rating)}${'☆'.repeat(5 - item.rating)}`,
      (item.comment || 'No comment').substring(0, 30),
      item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'N/A',
    ];
    _drawTableRow(doc, row, colWidths, i % 2 === 0);
  });
}

function _drawTableHeader(doc, headers, colWidths) {
  const startX = 50;
  let x = startX;
  const y = doc.y;

  // Header background
  doc.rect(startX, y, colWidths.reduce((a, b) => a + b, 0), 20).fill('#0ea5e9');

  doc.fontSize(9).fillColor('#ffffff');
  headers.forEach((header, i) => {
    doc.text(header, x + 4, y + 5, { width: colWidths[i] - 8, align: 'left' });
    x += colWidths[i];
  });

  doc.y = y + 22;
}

function _drawTableRow(doc, cells, colWidths, isEven) {
  const startX = 50;
  let x = startX;
  const y = doc.y;

  if (isEven) {
    doc.rect(startX, y, colWidths.reduce((a, b) => a + b, 0), 18).fill('#f8fafc');
  }

  doc.fontSize(8).fillColor('#334155');
  cells.forEach((cell, i) => {
    doc.text(cell, x + 4, y + 4, { width: colWidths[i] - 8, align: 'left' });
    x += colWidths[i];
  });

  doc.y = y + 20;
}

module.exports = { generatePDFReport };

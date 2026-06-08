const ExcelJS = require('exceljs');

/**
 * Generate an Excel report buffer for services, payments, or feedback.
 * @param {string} type - 'services' | 'payments' | 'feedback'
 * @param {Array} data - Report data array
 * @param {Object} filters - { startDate, endDate }
 * @returns {Promise<Buffer>}
 */
const generateExcelReport = async (type, data, filters = {}) => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'AquaCare';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(
    `${type.charAt(0).toUpperCase() + type.slice(1)} Report`
  );

  // ── Header styling ──
  const headerFill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0EA5E9' },
  };
  const headerFont = {
    bold: true,
    color: { argb: 'FFFFFFFF' },
    size: 11,
  };
  const headerAlignment = { horizontal: 'center', vertical: 'middle' };

  switch (type) {
    case 'services':
      _buildServicesSheet(sheet, data, headerFill, headerFont, headerAlignment);
      break;
    case 'payments':
      _buildPaymentsSheet(sheet, data, headerFill, headerFont, headerAlignment);
      break;
    case 'feedback':
      _buildFeedbackSheet(sheet, data, headerFill, headerFont, headerAlignment);
      break;
  }

  // Auto-fit columns
  sheet.columns.forEach((column) => {
    let maxLength = column.header ? column.header.length : 10;
    column.eachCell({ includeEmpty: false }, (cell) => {
      const cellLength = cell.value ? cell.value.toString().length : 0;
      if (cellLength > maxLength) maxLength = cellLength;
    });
    column.width = Math.min(maxLength + 4, 40);
  });

  // Add filter row info
  const dateRange = [];
  if (filters.startDate) dateRange.push(`From: ${new Date(filters.startDate).toLocaleDateString()}`);
  if (filters.endDate) dateRange.push(`To: ${new Date(filters.endDate).toLocaleDateString()}`);

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
};

function _buildServicesSheet(sheet, data, fill, font, alignment) {
  sheet.columns = [
    { header: '#', key: 'num' },
    { header: 'Client', key: 'client' },
    { header: 'Email', key: 'email' },
    { header: 'Employee', key: 'employee' },
    { header: 'Status', key: 'status' },
    { header: 'Scheduled Date', key: 'scheduledDate' },
    { header: 'Completed Date', key: 'completedDate' },
    { header: 'Issue', key: 'issue' },
    { header: 'Work Done', key: 'workDone' },
    { header: 'Total Cost', key: 'totalCost' },
    { header: 'Payment Status', key: 'paymentStatus' },
  ];

  // Style header row
  const headerRow = sheet.getRow(1);
  headerRow.eachCell((cell) => {
    cell.fill = fill;
    cell.font = font;
    cell.alignment = alignment;
  });
  headerRow.height = 25;

  data.forEach((item, i) => {
    sheet.addRow({
      num: i + 1,
      client: item.client?.name || 'N/A',
      email: item.client?.email || 'N/A',
      employee: item.employee?.name || 'Unassigned',
      status: item.status || 'N/A',
      scheduledDate: item.scheduledDate ? new Date(item.scheduledDate).toLocaleDateString() : 'N/A',
      completedDate: item.completedDate ? new Date(item.completedDate).toLocaleDateString() : 'N/A',
      issue: item.issueDescription || 'N/A',
      workDone: item.workDone || 'N/A',
      totalCost: item.totalCost || 0,
      paymentStatus: item.paymentStatus || 'N/A',
    });
  });

  // Alternate row colors
  _applyAlternateRowColors(sheet);
}

function _buildPaymentsSheet(sheet, data, fill, font, alignment) {
  sheet.columns = [
    { header: '#', key: 'num' },
    { header: 'Client', key: 'client' },
    { header: 'Employee', key: 'employee' },
    { header: 'Total Cost', key: 'totalCost' },
    { header: 'Collected', key: 'collected' },
    { header: 'Payment Status', key: 'paymentStatus' },
    { header: 'Completed Date', key: 'completedDate' },
  ];

  const headerRow = sheet.getRow(1);
  headerRow.eachCell((cell) => {
    cell.fill = fill;
    cell.font = font;
    cell.alignment = alignment;
  });
  headerRow.height = 25;

  let totalAmount = 0;
  let totalCollected = 0;

  data.forEach((item, i) => {
    totalAmount += item.totalCost || 0;
    totalCollected += item.paymentCollected || 0;

    sheet.addRow({
      num: i + 1,
      client: item.client?.name || 'N/A',
      employee: item.employee?.name || 'N/A',
      totalCost: item.totalCost || 0,
      collected: item.paymentCollected || 0,
      paymentStatus: item.paymentStatus || 'N/A',
      completedDate: item.completedDate ? new Date(item.completedDate).toLocaleDateString() : 'N/A',
    });
  });

  // Summary row
  const summaryRow = sheet.addRow({
    num: '',
    client: 'TOTAL',
    employee: '',
    totalCost: totalAmount,
    collected: totalCollected,
    paymentStatus: '',
    completedDate: '',
  });
  summaryRow.font = { bold: true, size: 11 };
  summaryRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFE2E8F0' },
  };

  _applyAlternateRowColors(sheet);
}

function _buildFeedbackSheet(sheet, data, fill, font, alignment) {
  sheet.columns = [
    { header: '#', key: 'num' },
    { header: 'Client', key: 'client' },
    { header: 'Employee', key: 'employee' },
    { header: 'Rating', key: 'rating' },
    { header: 'Comment', key: 'comment' },
    { header: 'Date', key: 'date' },
  ];

  const headerRow = sheet.getRow(1);
  headerRow.eachCell((cell) => {
    cell.fill = fill;
    cell.font = font;
    cell.alignment = alignment;
  });
  headerRow.height = 25;

  data.forEach((item, i) => {
    sheet.addRow({
      num: i + 1,
      client: item.client?.name || 'N/A',
      employee: item.service?.employee?.name || 'N/A',
      rating: item.rating,
      comment: item.comment || 'No comment',
      date: item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'N/A',
    });
  });

  _applyAlternateRowColors(sheet);
}

function _applyAlternateRowColors(sheet) {
  const rowCount = sheet.rowCount;
  for (let i = 2; i <= rowCount; i++) {
    if (i % 2 === 0) {
      sheet.getRow(i).eachCell((cell) => {
        if (!cell.fill || cell.fill.fgColor?.argb !== 'FFE2E8F0') {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFF8FAFC' },
          };
        }
      });
    }
  }
}

module.exports = { generateExcelReport };

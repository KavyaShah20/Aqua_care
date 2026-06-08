import { useState } from 'react';
import { FileDown, FileSpreadsheet, Loader2 } from 'lucide-react';
import { downloadReport, fetchReport } from '../../services/adminService';
import DataTable from '../../components/ui/DataTable';
import StatusBadge from '../../components/ui/StatusBadge';

const Reports = () => {
  const [reportType, setReportType] = useState('services');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [previewData, setPreviewData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const handlePreview = async () => {
    setIsLoading(true);
    try {
      const { data } = await fetchReport(reportType, { startDate, endDate, format: 'json' });
      setPreviewData(data.data.report || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = async (format) => {
    setIsDownloading(true);
    try {
      const response = await downloadReport(reportType, { startDate, endDate, format });
      const blob = new Blob([response.data]);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `aquacare-${reportType}-report.${format === 'pdf' ? 'pdf' : 'xlsx'}`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
    } finally {
      setIsDownloading(false);
    }
  };

  const reportTypes = [
    { value: 'services', label: 'Services Report', description: 'All service records with client, employee, and status details' },
    { value: 'payments', label: 'Payments Report', description: 'Payment collections, amounts, and payment status' },
    { value: 'feedback', label: 'Feedback Report', description: 'Client ratings and comments for completed services' },
  ];

  // Column definitions per report type
  const getColumns = () => {
    switch (reportType) {
      case 'services':
        return [
          { key: 'client', label: 'Client', render: (val) => val?.name || 'N/A' },
          { key: 'employee', label: 'Employee', render: (val) => val?.name || 'Unassigned' },
          { key: 'status', label: 'Status', render: (val) => <StatusBadge status={val} size="xs" /> },
          { key: 'scheduledDate', label: 'Scheduled', render: (val) => val ? new Date(val).toLocaleDateString() : '—' },
          { key: 'totalCost', label: 'Cost', render: (val) => `₹${(val || 0).toLocaleString()}` },
          { key: 'paymentStatus', label: 'Payment', render: (val) => val ? <StatusBadge status={val} size="xs" /> : '—' },
        ];
      case 'payments':
        return [
          { key: 'client', label: 'Client', render: (val) => val?.name || 'N/A' },
          { key: 'employee', label: 'Employee', render: (val) => val?.name || 'N/A' },
          { key: 'totalCost', label: 'Total Cost', render: (val) => `₹${(val || 0).toLocaleString()}` },
          { key: 'paymentCollected', label: 'Collected', render: (val) => `₹${(val || 0).toLocaleString()}` },
          { key: 'paymentStatus', label: 'Status', render: (val) => <StatusBadge status={val} size="xs" /> },
          { key: 'completedDate', label: 'Completed', render: (val) => val ? new Date(val).toLocaleDateString() : '—' },
        ];
      case 'feedback':
        return [
          { key: 'client', label: 'Client', render: (val) => val?.name || 'N/A' },
          { key: 'service', label: 'Employee', render: (val) => val?.employee?.name || 'N/A' },
          { key: 'rating', label: 'Rating', render: (val) => `${'★'.repeat(val)}${'☆'.repeat(5 - val)}` },
          { key: 'comment', label: 'Comment', render: (val) => <span className="max-w-[200px] truncate block">{val || 'No comment'}</span> },
          { key: 'createdAt', label: 'Date', render: (val) => val ? new Date(val).toLocaleDateString() : '—' },
        ];
      default:
        return [];
    }
  };

  return (
    <div className="space-y-6" id="reports-page">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">Reports</h2>
        <p className="text-sm text-slate-500 mt-1">Generate and download business reports</p>
      </div>

      {/* Report Type Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {reportTypes.map((rt) => (
          <button
            key={rt.value}
            onClick={() => { setReportType(rt.value); setPreviewData([]); }}
            className={`p-4 rounded-xl border-2 text-left transition-all ${
              reportType === rt.value
                ? 'border-sky-500 bg-sky-50'
                : 'border-slate-100 bg-white hover:border-slate-200'
            }`}
          >
            <p className={`font-semibold text-sm ${
              reportType === rt.value ? 'text-sky-700' : 'text-slate-700'
            }`}>
              {rt.label}
            </p>
            <p className="text-xs text-slate-400 mt-1">{rt.description}</p>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-100 p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-700 mb-4">Filters</h3>
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="input-field text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="input-field text-sm"
            />
          </div>
          <button
            onClick={handlePreview}
            disabled={isLoading}
            className="flex items-center gap-2 px-5 py-2.5 bg-sky-500 text-white rounded-xl text-sm font-medium hover:bg-sky-600 transition-colors disabled:opacity-50"
          >
            {isLoading ? <Loader2 size={16} className="animate-spin" /> : null}
            Preview Report
          </button>
        </div>
      </div>

      {/* Preview Table */}
      {previewData.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Showing <span className="font-medium text-slate-700">{previewData.length}</span> records
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleDownload('pdf')}
                disabled={isDownloading}
                className="flex items-center gap-1.5 px-4 py-2 bg-rose-50 text-rose-600 rounded-xl text-sm font-medium hover:bg-rose-100 transition-colors disabled:opacity-50"
              >
                <FileDown size={16} />
                Download PDF
              </button>
              <button
                onClick={() => handleDownload('excel')}
                disabled={isDownloading}
                className="flex items-center gap-1.5 px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-sm font-medium hover:bg-emerald-100 transition-colors disabled:opacity-50"
              >
                <FileSpreadsheet size={16} />
                Download Excel
              </button>
            </div>
          </div>

          <DataTable columns={getColumns()} data={previewData} />
        </div>
      )}
    </div>
  );
};

export default Reports;

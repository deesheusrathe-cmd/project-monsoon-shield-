import { useEffect, useState } from 'react';
import {
  AlertCircle,
  BrainCircuit,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Lock,
  LogOut,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { AdminBriefResult, CitizenReport, ReportStatus } from '../types';
import { RiskIndicator } from './RiskIndicator';

interface AdminViewProps {
  reports: CitizenReport[];
  onReportUpdated: (updated: CitizenReport) => void;
}

export function AdminView({ reports, onReportUpdated }: AdminViewProps) {
  const [authStatusLoading, setAuthStatusLoading] = useState(true);
  const [configured, setConfigured] = useState(false);
  const [usingEnvPasscode, setUsingEnvPasscode] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [statusFilter, setStatusFilter] = useState<'All' | ReportStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [briefLoading, setBriefLoading] = useState(false);
  const [brief, setBrief] = useState<AdminBriefResult | null>(null);

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await fetch('/api/admin/status', {
          headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : {},
        });
        const data = await res.json();
        setConfigured(Boolean(data.configured));
        setUsingEnvPasscode(Boolean(data.usingEnvPasscode));
      } catch {
        // Ignore
      } finally {
        setAuthStatusLoading(false);
      }
    };
    checkStatus();
  }, [adminToken]);

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthSubmitting(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to set initial passcode.');
      }
      setAdminToken(data.token);
      setConfigured(true);
      setPasscodeInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Setup failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthSubmitting(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Invalid passcode.');
      }
      setAdminToken(data.token);
      setPasscodeInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    if (adminToken) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    setAdminToken(null);
    setBrief(null);
  };

  const handleUpdateStatus = async (report: CitizenReport, nextStatus: ReportStatus) => {
    if (!adminToken) return;
    setUpdatingId(report.id);
    setActionError(null);
    try {
      const note = notesDraft[report.id] ?? report.adminNote ?? '';
      const res = await fetch(`/api/reports/${report.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status: nextStatus, adminNote: note }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          setAdminToken(null);
        }
        throw new Error(data.error || 'Failed to update report.');
      }
      onReportUpdated(data.report);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleGenerateBrief = async () => {
    if (!adminToken) return;
    setBriefLoading(true);
    setActionError(null);
    try {
      const res = await fetch('/api/ai/admin-brief', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate triage brief.');
      }
      setBrief(data.brief);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Triage summary failed.');
    } finally {
      setBriefLoading(false);
    }
  };

  if (authStatusLoading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
        Checking admin session status...
      </div>
    );
  }

  if (!adminToken) {
    return (
      <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2 text-xs font-semibold text-sky-700">
          <Lock className="w-4 h-4" aria-hidden="true" />
          <span>Municipal Control Room Verification</span>
        </div>

        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {configured ? 'Admin Sign-In' : 'Set Initial Admin Passcode'}
          </h1>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            {configured
              ? usingEnvPasscode
                ? 'Enter the configured server ADMIN_PASSCODE to verify citizen flood reports.'
                : 'Enter the admin passcode you claimed for this workspace to review citizen reports.'
              : 'No admin passcode is set yet. Create an initial passcode (minimum 4 characters) to protect the citizen report verification queue.'}
          </p>
        </div>

        {authError && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2 text-xs text-red-900">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{authError}</span>
          </div>
        )}

        <form onSubmit={configured ? handleLogin : handleBootstrap} className="space-y-4">
          <div>
            <label
              htmlFor="admin-passcode"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              {configured ? 'Admin Passcode' : 'Create Admin Passcode'}
            </label>
            <input
              id="admin-passcode"
              type="password"
              required
              minLength={4}
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              placeholder="Enter passcode (min 4 chars)"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <button
            type="submit"
            disabled={authSubmitting}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {authSubmitting
              ? 'Verifying...'
              : configured
              ? 'Sign In to Admin Queue'
              : 'Set Passcode & Open Admin Queue'}
          </button>
        </form>
      </div>
    );
  }

  const pendingCount = reports.filter((r) => r.status === 'Pending').length;
  const verifiedCount = reports.filter((r) => r.status === 'Verified').length;
  const resolvedCount = reports.filter((r) => r.status === 'Resolved').length;

  const filteredReports = reports.filter((r) => {
    const matchesStatus = statusFilter === 'All' || r.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      r.locality.toLowerCase().includes(q) ||
      r.landmark.toLowerCase().includes(q) ||
      r.aiAssessment.issueType.toLowerCase().includes(q) ||
      r.description.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 text-xs text-teal-700 font-semibold mb-1">
              <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Municipal Admin Verification Console</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900">
              Citizen Flood &amp; Drainage Report Queue
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleGenerateBrief}
              disabled={briefLoading}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {briefLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>Summarizing Queue...</span>
                </>
              ) : (
                <>
                  <BrainCircuit className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>AI Triage Brief</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Lock Console</span>
            </button>
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
            <div className="text-xs text-slate-500">Total Reports</div>
            <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">
              {reports.length}
            </div>
          </div>
          <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-4">
            <div className="text-xs text-amber-800">Pending Review</div>
            <div className="text-2xl font-bold font-mono text-amber-900 tabular-nums mt-1">
              {pendingCount}
            </div>
          </div>
          <div className="bg-sky-50/70 border border-sky-200 rounded-lg p-4">
            <div className="text-xs text-sky-800">Verified on Map</div>
            <div className="text-2xl font-bold font-mono text-sky-900 tabular-nums mt-1">
              {verifiedCount}
            </div>
          </div>
          <div className="bg-teal-50/70 border border-teal-200 rounded-lg p-4">
            <div className="text-xs text-teal-800">Resolved</div>
            <div className="text-2xl font-bold font-mono text-teal-900 tabular-nums mt-1">
              {resolvedCount}
            </div>
          </div>
        </div>

        {actionError && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3.5 flex items-start gap-2 text-xs text-red-900">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{actionError}</span>
          </div>
        )}

        {brief && (
          <div className="bg-sky-50 border border-sky-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-sky-950">
              <BrainCircuit className="w-4 h-4 text-sky-700" aria-hidden="true" />
              <span>AI Control Room Triage Summary</span>
            </div>
            <p className="text-sm text-sky-950 leading-relaxed">{brief.overallSituation}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-sky-900">
              <div>
                <div className="font-bold mb-1">Priority Wards</div>
                <ul className="list-disc pl-4 space-y-1">
                  {brief.priorityWards.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="font-bold mb-1">Dispatch Recommendations</div>
                <ul className="list-disc pl-4 space-y-1">
                  {brief.dispatchRecommendations.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Filter & Search Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            {(['All', 'Pending', 'Verified', 'Resolved', 'Rejected'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ward, landmark, issue..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>

        {/* Reports List */}
        {filteredReports.length === 0 ? (
          <div className="border border-dashed border-slate-300 rounded-xl p-8 text-center text-sm text-slate-500">
            No citizen reports match this filter.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredReports.map((report) => (
              <article
                key={report.id}
                className="border border-slate-200 rounded-xl p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
              >
                <div className="lg:col-span-3">
                  <img
                    src={report.photoDataUrl}
                    alt={`Citizen submission at ${report.locality}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-44 object-cover rounded-lg border border-slate-200 bg-slate-100"
                  />
                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-mono">{report.id}</span>
                    <span>
                      {report.isSampleDemo ? 'Sample Demo' : 'Citizen Submission'}
                    </span>
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-slate-900">{report.status}</span>
                    <span aria-hidden="true">·</span>
                    <RiskIndicator level={report.aiAssessment.severity} suffix="Severity" />
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-500">
                      {new Date(report.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      {report.locality} — {report.aiAssessment.issueType}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {report.landmark} · Reported by {report.reporterName}
                    </p>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed">
                    <strong>Citizen Note:</strong> {report.description}
                  </p>

                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-700 space-y-1">
                    <div>
                      <strong>AI Assessment ({report.aiAssessment.estimatedDepth}):</strong>{' '}
                      {report.aiAssessment.aiSummary}
                    </div>
                    <div className="text-teal-800">
                      <strong>Suggested Action:</strong> {report.aiAssessment.recommendedAction}
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-4 space-y-3 bg-slate-50 border border-slate-200 rounded-lg p-4">
                  <div>
                    <label
                      htmlFor={`note-${report.id}`}
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Admin / Control Room Note
                    </label>
                    <textarea
                      id={`note-${report.id}`}
                      rows={2}
                      value={notesDraft[report.id] ?? report.adminNote ?? ''}
                      onChange={(e) =>
                        setNotesDraft((prev) => ({ ...prev, [report.id]: e.target.value }))
                      }
                      placeholder="Add dispatch or verification note..."
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={updatingId === report.id}
                      onClick={() => handleUpdateStatus(report, 'Verified')}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-50 rounded-md cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Verify</span>
                    </button>
                    <button
                      type="button"
                      disabled={updatingId === report.id}
                      onClick={() => handleUpdateStatus(report, 'Resolved')}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-50 rounded-md cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Resolve</span>
                    </button>
                    <button
                      type="button"
                      disabled={updatingId === report.id}
                      onClick={() => handleUpdateStatus(report, 'Rejected')}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-xs font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 disabled:opacity-50 rounded-md cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Reject</span>
                    </button>
                    <button
                      type="button"
                      disabled={updatingId === report.id}
                      onClick={() => handleUpdateStatus(report, 'Pending')}
                      className="py-2 px-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-50 rounded-md cursor-pointer"
                    >
                      Mark Pending
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

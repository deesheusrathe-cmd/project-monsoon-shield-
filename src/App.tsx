import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AdminView } from './components/AdminView';
import { DashboardView } from './components/DashboardView';
import { EmergencyView } from './components/EmergencyView';
import { FloodPredictionView } from './components/FloodPredictionView';
import { JabalpurMap } from './components/JabalpurMap';
import { ReportPhotoView } from './components/ReportPhotoView';
import { INITIAL_SAMPLE_REPORTS } from './data/jabalpurData';
import type { ActiveTab, CitizenReport, SafeFacility } from './types';

const NAV_LINKS: { id: ActiveTab; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'map', label: 'Map & Hotspots' },
  { id: 'predict', label: 'Flood AI' },
  { id: 'emergency', label: 'Emergency Help' },
  { id: 'admin', label: 'Admin' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [reports, setReports] = useState<CitizenReport[]>(INITIAL_SAMPLE_REPORTS);
  const [predictZone, setPredictZone] = useState<string | null>(null);
  const [focusedMapCoords, setFocusedMapCoords] = useState<{
    lat: number;
    lng: number;
    label: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const loadReports = async () => {
      try {
        const res = await fetch('/api/reports');
        if (!res.ok) return;
        const data = await res.json();
        if (active && Array.isArray(data.reports)) {
          setReports(data.reports);
        }
      } catch {
        // Keep initial sample demonstration reports if network unavailable
      }
    };
    loadReports();
    return () => {
      active = false;
    };
  }, []);

  const navigate = (tab: ActiveTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSimulateZone = (zoneName: string) => {
    setPredictZone(zoneName);
    navigate('predict');
  };

  const handleLocateFacility = (facility: SafeFacility) => {
    setFocusedMapCoords({ lat: facility.lat, lng: facility.lng, label: facility.name });
    navigate('map');
  };

  const handleReportCreated = (report: CitizenReport) => {
    setReports((prev) => [report, ...prev]);
  };

  const handleReportUpdated = (updated: CitizenReport) => {
    setReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="text-lg font-extrabold tracking-tight text-slate-900 hover:text-sky-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Project Monsoon Shield
          </button>

          {/* Zone 2: 5 Single-line Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            {NAV_LINKS.map((link) => {
              const isActive = activeTab === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => navigate(link.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-teal-600 text-slate-900 font-semibold'
                      : 'border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('report')}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Report Flood
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2.5 text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1"
          >
            {NAV_LINKS.map((link) => {
              const isActive = activeTab === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => navigate(link.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-sky-50 text-sky-900 font-semibold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'dashboard' && (
          <DashboardView
            reports={reports}
            onNavigate={navigate}
            onSimulateZone={handleSimulateZone}
          />
        )}

        {activeTab === 'map' && (
          <JabalpurMap
            reports={reports}
            focusedCoords={focusedMapCoords}
            onSimulateFloodZone={handleSimulateZone}
            onGoToReport={() => navigate('report')}
          />
        )}

        {activeTab === 'predict' && <FloodPredictionView initialZone={predictZone} />}

        {activeTab === 'report' && (
          <ReportPhotoView onReportCreated={handleReportCreated} onNavigate={navigate} />
        )}

        {activeTab === 'emergency' && (
          <EmergencyView onLocateFacility={handleLocateFacility} />
        )}

        {activeTab === 'admin' && (
          <AdminView reports={reports} onReportUpdated={handleReportUpdated} />
        )}
      </main>

      {/* Clean Civic Footer */}
      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            <strong className="text-slate-800">Project Monsoon Shield</strong> · Jabalpur, Madhya Pradesh
            <span className="mx-2" aria-hidden="true">·</span>
            <span>Sample meteorological data shown for demonstration</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => navigate('emergency')}
              className="hover:text-slate-900 underline underline-offset-2 cursor-pointer"
            >
              Emergency Helplines (1077 / 112)
            </button>
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="hover:text-slate-900 underline underline-offset-2 cursor-pointer"
            >
              Admin Verification
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

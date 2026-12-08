import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckSquare,
  Info,
  MapPin,
  PhoneCall,
  ShieldAlert,
} from 'lucide-react';
import {
  SAFE_FACILITIES,
  SAMPLE_WARNING_ALERTS,
  WATERLOGGING_HOTSPOTS,
} from '../data/jabalpurData';
import type { ActiveTab, CitizenReport, RiskLevel } from '../types';
import { RainfallCharts } from './RainfallCharts';
import { RiskIndicator } from './RiskIndicator';

interface DashboardViewProps {
  reports: CitizenReport[];
  onNavigate: (tab: ActiveTab) => void;
  onSimulateZone: (zoneName: string) => void;
}

export function DashboardView({
  reports,
  onNavigate,
  onSimulateZone,
}: DashboardViewProps) {
  const [alertFilter, setAlertFilter] = useState<'All' | RiskLevel>('All');
  const [expandedAlertId, setExpandedAlertId] = useState<string>(SAMPLE_WARNING_ALERTS[0].id);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const highRiskZonesCount = WATERLOGGING_HOTSPOTS.filter((h) => h.riskLevel === 'High').length;
  const verifiedReportsCount = reports.filter((r) => r.status === 'Verified').length;
  const pendingReportsCount = reports.filter((r) => r.status === 'Pending').length;

  const filteredAlerts = SAMPLE_WARNING_ALERTS.filter(
    (a) => alertFilter === 'All' || a.riskLevel === alertFilter
  );

  return (
    <div className="space-y-8">
      {/* Explicit Sample Data Notice */}
      <div className="bg-sky-50 border border-sky-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-sky-950">
        <div className="flex items-start sm:items-center gap-2.5">
          <Info className="w-4 h-4 text-sky-700 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
          <span>
            <strong>Demonstration Notice:</strong> Rainfall metrics, flood hotspots, and warning advisories on this dashboard use clearly labeled <strong>sample data</strong> for Jabalpur — not live IMD weather telemetry. AI predictions, photo hazard vision, citizen reporting, and admin verification are live.
          </span>
        </div>
      </div>

      {/* 2-Column Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-teal-700">Jabalpur, Madhya Pradesh</span>
              <span aria-hidden="true">·</span>
              <span>Narmada Basin &amp; Urban Drainage Safety</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]">
              Monsoon preparedness and flood safety for every Jabalpur ward.
            </h1>

            <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
              Explore known waterlogging zones from Madan Mahal to Damoh Naka, simulate rainfall flood risks with AI, upload flooded road or clogged drain photos for verification, and reach verified district emergency helplines fast.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('map')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MapPin className="w-4 h-4" aria-hidden="true" />
              <span>Open Waterlogging Map</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('predict')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Run AI Flood Prediction</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('report')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Camera className="w-4 h-4 text-slate-500" aria-hidden="true" />
              <span>Upload Flood Photo</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative rounded-xl overflow-hidden border border-slate-200 min-h-[260px] bg-gradient-to-br from-sky-900 via-teal-900 to-slate-900">
          {!heroImgFailed && (
            <img
              src="/src/assets/images/hero_jabalpur_monsoon_1796712917485.jpg"
              alt="Monsoon rain over an urban riverside promenade and storm drainage channel"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full lg:h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/35 to-transparent flex flex-col justify-end p-6 text-white">
            <div className="text-xs text-teal-200 font-medium mb-1">
              Narmada Catchment · Bargi &amp; City Nallahs
            </div>
            <div className="text-lg font-bold leading-snug">
              AI-assisted citizen reporting &amp; hazard mapping
            </div>
            <div className="text-xs text-slate-200 mt-1">
              District Flood Helpline: <span className="font-mono font-semibold text-white">1077</span> · National Emergency: <span className="font-mono font-semibold text-white">112</span>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Sample 24h Peak Rainfall
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1.5">
            88 mm
          </div>
          <div className="text-xs text-slate-600 mt-1">
            Madan Mahal · Sample Data
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Mapped High-Risk Zones
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1.5">
            {highRiskZonesCount} of {WATERLOGGING_HOTSPOTS.length}
          </div>
          <div className="text-xs text-slate-600 mt-1">
            Historical Jabalpur Hotspots
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Citizen Hazard Reports
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1.5">
            {reports.length} total
          </div>
          <div className="text-xs text-slate-600 mt-1 tabular-nums">
            {verifiedReportsCount} verified · {pendingReportsCount} pending review
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Hospitals &amp; Relief Shelters
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1.5">
            {SAFE_FACILITIES.length} listed
          </div>
          <div className="text-xs text-slate-600 mt-1">
            3 Hospitals · 3 Sample Relief Camps
          </div>
        </div>
      </section>

      {/* Feature 4: Rainfall Updates & Risk Levels */}
      <RainfallCharts />

      {/* Feature 5: Warning Alerts & Safety Tips + Quick Hotspots */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                <span>Warning Advisories &amp; Safety Tips</span>
                <span aria-hidden="true">·</span>
                <span className="text-sky-700 font-medium">Sample Scenarios</span>
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                Active Ward Warning Advisories
              </h2>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
              {(['All', 'High', 'Medium', 'Low'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setAlertFilter(lvl)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    alertFilter === lvl
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100 mt-2">
            {filteredAlerts.map((alert) => {
              const isOpen = expandedAlertId === alert.id;
              return (
                <div key={alert.id} className="py-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <RiskIndicator level={alert.riskLevel} />
                        <span aria-hidden="true">·</span>
                        <span>{alert.issuedLabel}</span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900">{alert.title}</h3>
                      <p className="text-xs text-slate-600">
                        Area: <span className="font-medium text-slate-800">{alert.zone}</span> — {alert.trigger}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedAlertId(isOpen ? '' : alert.id)}
                      className="text-xs font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap shrink-0 self-start sm:mt-1 cursor-pointer"
                    >
                      {isOpen ? 'Hide Safety Tips' : 'View Safety Tips'}
                    </button>
                  </div>

                  {isOpen && (
                    <div className="mt-3 bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
                      <div className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                        <CheckSquare className="w-3.5 h-3.5 text-teal-600" aria-hidden="true" />
                        <span>Recommended Safety Actions</span>
                      </div>
                      <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                        {alert.safetyTips.map((tip, i) => (
                          <li key={i}>{tip}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Hotspot Quick Watch + Emergency Shortcut */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <div className="text-xs text-slate-500 mb-0.5">Sample Hotspot Watchlist</div>
                <h2 className="text-lg font-bold text-slate-900">
                  Frequent Waterlogging Zones
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('map')}
                className="text-xs font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap cursor-pointer"
              >
                View Map
              </button>
            </div>

            <div className="divide-y divide-slate-100 mt-1">
              {WATERLOGGING_HOTSPOTS.slice(0, 5).map((spot) => (
                <div
                  key={spot.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {spot.name}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {spot.ward} · Peak ~{spot.historicalDepthCm} cm (sample)
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <RiskIndicator level={spot.riskLevel} suffix="" />
                    <button
                      type="button"
                      onClick={() => onSimulateZone(spot.name)}
                      className="px-2.5 py-1 text-xs font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-md transition-colors cursor-pointer"
                    >
                      Predict
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900 text-white rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-xs text-teal-300 font-medium">
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              <span>Jabalpur Emergency Quick Access</span>
            </div>
            <h3 className="text-lg font-bold">Need immediate flood or medical help?</h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <a
                href="tel:1077"
                className="bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg p-3 transition-colors"
              >
                <div className="text-xs text-slate-300">Flood Control Room</div>
                <div className="text-lg font-bold font-mono text-teal-300 mt-0.5">1077</div>
              </a>
              <a
                href="tel:112"
                className="bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg p-3 transition-colors"
              >
                <div className="text-xs text-slate-300">National Emergency</div>
                <div className="text-lg font-bold font-mono text-teal-300 mt-0.5">112</div>
              </a>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('emergency')}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-slate-900 bg-white hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
              <span>View All Helplines, Hospitals &amp; Shelters</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

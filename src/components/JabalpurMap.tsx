import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Layers, MapPin, Navigation } from 'lucide-react';
import {
  JABALPUR_CENTER,
  SAFE_FACILITIES,
  WATERLOGGING_HOTSPOTS,
} from '../data/jabalpurData';
import type { CitizenReport, RiskLevel, SafeFacility, WaterloggingHotspot } from '../types';
import { RiskIndicator } from './RiskIndicator';

interface JabalpurMapProps {
  reports: CitizenReport[];
  focusedCoords?: { lat: number; lng: number; label: string } | null;
  onSimulateFloodZone: (zoneName: string) => void;
  onGoToReport: () => void;
}

type SelectedItem =
  | { kind: 'hotspot'; data: WaterloggingHotspot }
  | { kind: 'facility'; data: SafeFacility }
  | { kind: 'report'; data: CitizenReport };

function getRiskHex(level: RiskLevel): string {
  if (level === 'High') return '#dc2626';
  if (level === 'Medium') return '#d97706';
  return '#0d9488';
}

function createPinIcon(color: string, label: string, shape: 'circle' | 'square' | 'diamond') {
  const radius = shape === 'circle' ? '9999px' : '4px';
  const rotate = shape === 'diamond' ? 'transform: rotate(45deg);' : '';
  const innerRotate = shape === 'diamond' ? 'transform: rotate(-45deg);' : '';
  return L.divIcon({
    className: 'monsoon-custom-pin',
    html: `<div style="width:26px;height:26px;background:${color};border:2.5px solid #ffffff;border-radius:${radius};box-shadow:0 2px 6px rgba(15,23,42,0.35);display:flex;align-items:center;justify-content:center;color:#ffffff;font-size:11px;font-weight:700;font-family:Plus Jakarta Sans,sans-serif;${rotate}"><span style="${innerRotate}">${label}</span></div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });
}

export function JabalpurMap({
  reports,
  focusedCoords,
  onSimulateFloodZone,
  onGoToReport,
}: JabalpurMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [showHotspots, setShowHotspots] = useState(true);
  const [showReports, setShowReports] = useState(true);
  const [showShelters, setShowShelters] = useState(true);
  const [showHospitals, setShowHospitals] = useState(true);
  const [riskFilter, setRiskFilter] = useState<'All' | RiskLevel>('All');
  const [selected, setSelected] = useState<SelectedItem>({
    kind: 'hotspot',
    data: WATERLOGGING_HOTSPOTS[0],
  });

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: JABALPUR_CENTER,
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    layerGroupRef.current = layerGroup;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Center map when parent requests focus
  useEffect(() => {
    if (!focusedCoords || !mapInstanceRef.current) return;
    mapInstanceRef.current.setView([focusedCoords.lat, focusedCoords.lng], 15, {
      animate: true,
    });
    const matchedFacility = SAFE_FACILITIES.find(
      (f) => Math.abs(f.lat - focusedCoords.lat) < 0.0005 && Math.abs(f.lng - focusedCoords.lng) < 0.0005
    );
    if (matchedFacility) {
      setSelected({ kind: 'facility', data: matchedFacility });
    }
  }, [focusedCoords]);

  // Render markers and risk circles
  useEffect(() => {
    const group = layerGroupRef.current;
    const map = mapInstanceRef.current;
    if (!group || !map) return;

    group.clearLayers();

    if (showHotspots) {
      const filteredHotspots = WATERLOGGING_HOTSPOTS.filter(
        (h) => riskFilter === 'All' || h.riskLevel === riskFilter
      );
      for (const spot of filteredHotspots) {
        const color = getRiskHex(spot.riskLevel);
        const circle = L.circle([spot.lat, spot.lng], {
          color,
          fillColor: color,
          fillOpacity: spot.riskLevel === 'High' ? 0.22 : 0.14,
          weight: 1.5,
          radius: spot.riskLevel === 'High' ? 520 : spot.riskLevel === 'Medium' ? 380 : 280,
        });
        circle.on('click', () => {
          setSelected({ kind: 'hotspot', data: spot });
          map.panTo([spot.lat, spot.lng]);
        });
        circle.addTo(group);

        const marker = L.marker([spot.lat, spot.lng], {
          icon: createPinIcon(color, spot.riskLevel[0], 'circle'),
        });
        marker.bindTooltip(`${spot.name} (${spot.riskLevel} Risk · Sample)`, {
          direction: 'top',
        });
        marker.on('click', () => {
          setSelected({ kind: 'hotspot', data: spot });
          map.panTo([spot.lat, spot.lng]);
        });
        marker.addTo(group);
      }
    }

    if (showReports) {
      const visibleReports = reports.filter(
        (r) =>
          r.status !== 'Rejected' &&
          (riskFilter === 'All' || r.aiAssessment.severity === riskFilter)
      );
      for (const rep of visibleReports) {
        const marker = L.marker([rep.lat, rep.lng], {
          icon: createPinIcon('#0284c7', 'R', 'diamond'),
        });
        marker.bindTooltip(`${rep.locality}: ${rep.aiAssessment.issueType} (${rep.status})`, {
          direction: 'top',
        });
        marker.on('click', () => {
          setSelected({ kind: 'report', data: rep });
          map.panTo([rep.lat, rep.lng]);
        });
        marker.addTo(group);
      }
    }

    if (showShelters || showHospitals) {
      for (const fac of SAFE_FACILITIES) {
        if (fac.type === 'Shelter' && !showShelters) continue;
        if (fac.type === 'Hospital' && !showHospitals) continue;
        const isHosp = fac.type === 'Hospital';
        const marker = L.marker([fac.lat, fac.lng], {
          icon: createPinIcon(isHosp ? '#0f172a' : '#0f766e', isHosp ? '+' : 'S', 'square'),
        });
        marker.bindTooltip(`${fac.name} (${fac.type})`, { direction: 'top' });
        marker.on('click', () => {
          setSelected({ kind: 'facility', data: fac });
          map.panTo([fac.lat, fac.lng]);
        });
        marker.addTo(group);
      }
    }
  }, [showHotspots, showReports, showShelters, showHospitals, riskFilter, reports]);

  const resetCenter = () => {
    mapInstanceRef.current?.setView(JABALPUR_CENTER, 12, { animate: true });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <MapPin className="w-3.5 h-3.5 text-teal-600" aria-hidden="true" />
              <span>Jabalpur, Madhya Pradesh (23.18° N, 79.95° E)</span>
              <span aria-hidden="true">·</span>
              <span className="text-sky-700 font-medium">Sample Hotspots + Citizen Reports</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900">
              Jabalpur Waterlogging & Safe Shelter Map
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={resetCenter}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Center Jabalpur</span>
            </button>
            <button
              type="button"
              onClick={onGoToReport}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Pin New Flood Photo</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Map Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 mr-1">
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Layers:</span>
            </span>
            <button
              type="button"
              onClick={() => setShowHotspots((v) => !v)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                showHotspots
                  ? 'bg-sky-50 border-sky-300 text-sky-900'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              Waterlogging Zones (8)
            </button>
            <button
              type="button"
              onClick={() => setShowReports((v) => !v)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                showReports
                  ? 'bg-sky-50 border-sky-300 text-sky-900'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              Citizen Reports ({reports.filter((r) => r.status !== 'Rejected').length})
            </button>
            <button
              type="button"
              onClick={() => setShowShelters((v) => !v)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                showShelters
                  ? 'bg-teal-50 border-teal-300 text-teal-900'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              Safe Shelters (3)
            </button>
            <button
              type="button"
              onClick={() => setShowHospitals((v) => !v)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                showHospitals
                  ? 'bg-slate-100 border-slate-400 text-slate-900'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              Hospitals (3)
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            {(['All', 'High', 'Medium', 'Low'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setRiskFilter(lvl)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  riskFilter === lvl
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        {/* Map + Selected Detail Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
          <div className="lg:col-span-8">
            <div
              ref={mapContainerRef}
              className="w-full h-[440px] lg:h-[520px] rounded-xl border border-slate-200 overflow-hidden bg-slate-100"
            />
            <div className="mt-2.5 flex flex-wrap items-center gap-5 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-red-600 inline-block" />
                High Risk Zone
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" />
                Medium Risk Zone
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-teal-600 inline-block" />
                Low Risk Zone
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rotate-45 bg-sky-600 inline-block" />
                Citizen Report (R)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-teal-700 inline-block" />
                Shelter (S)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-slate-900 inline-block" />
                Hospital (+)
              </span>
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col gap-4">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex-1">
              {selected.kind === 'hotspot' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-500">
                      {selected.data.ward} · Sample Hotspot
                    </span>
                    <RiskIndicator level={selected.data.riskLevel} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{selected.data.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{selected.data.landmarkNote}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 py-3 border-y border-slate-200">
                    <div>
                      <div className="text-xs text-slate-500">Historical Peak Depth</div>
                      <div className="text-xl font-bold font-mono text-slate-900 tabular-nums">
                        {selected.data.historicalDepthCm} cm
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Sample 24h Rain</div>
                      <div className="text-xl font-bold font-mono text-slate-900 tabular-nums">
                        {selected.data.sampleRainfall24hMm} mm
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 text-sm text-slate-700">
                    <div>
                      <span className="text-xs font-semibold text-slate-500 block">
                        Drainage Condition
                      </span>
                      <p className="text-xs leading-relaxed mt-0.5">{selected.data.drainageStatus}</p>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-slate-500 block">
                        Commuter & Safety Advisory
                      </span>
                      <p className="text-xs leading-relaxed mt-0.5">{selected.data.advisory}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSimulateFloodZone(selected.data.name)}
                    className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors cursor-pointer"
                  >
                    Run AI Flood Prediction for This Zone
                  </button>
                </div>
              )}

              {selected.kind === 'facility' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-teal-700">{selected.data.type}</span>
                    <span className="text-slate-500">{selected.data.area}</span>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{selected.data.name}</h3>
                    <p className="text-xs text-slate-600 mt-1">{selected.data.capacityNote}</p>
                  </div>
                  <div className="py-3 border-y border-slate-200 space-y-2 text-xs text-slate-700">
                    <div>
                      <span className="font-semibold text-slate-500 block">Available Services</span>
                      <p className="mt-0.5">{selected.data.services}</p>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-500 block">Contact Desk</span>
                      <p className="font-mono font-semibold text-slate-900 mt-0.5">
                        {selected.data.phone}
                      </p>
                    </div>
                  </div>
                  <a
                    href={`tel:${selected.data.phone}`}
                    className="block w-full text-center py-2.5 px-4 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors"
                  >
                    Call {selected.data.phone}
                  </a>
                </div>
              )}

              {selected.kind === 'report' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-sky-700">
                      Citizen Report · {selected.data.status}
                    </span>
                    <RiskIndicator level={selected.data.aiAssessment.severity} suffix="Severity" />
                  </div>
                  <img
                    src={selected.data.photoDataUrl}
                    alt={`Flood report at ${selected.data.locality}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-36 object-cover rounded-lg border border-slate-200"
                  />
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {selected.data.locality} — {selected.data.aiAssessment.issueType}
                    </h3>
                    <p className="text-xs text-slate-500">{selected.data.landmark}</p>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {selected.data.aiAssessment.aiSummary}
                  </p>
                  <div className="text-[11px] text-slate-500">
                    Estimated depth: <span className="font-semibold text-slate-800">{selected.data.aiAssessment.estimatedDepth}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Zone List */}
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-semibold text-slate-700 mb-2.5">
                Quick Jump: Jabalpur Hotspots (Sample)
              </div>
              <div className="space-y-1 max-h-44 overflow-y-auto pr-1">
                {WATERLOGGING_HOTSPOTS.map((spot) => (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => {
                      setSelected({ kind: 'hotspot', data: spot });
                      mapInstanceRef.current?.setView([spot.lat, spot.lng], 14, { animate: true });
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-left text-xs transition-colors cursor-pointer ${
                      selected.kind === 'hotspot' && selected.data.id === spot.id
                        ? 'bg-sky-50 text-sky-900 font-semibold'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span className="truncate">{spot.name}</span>
                    <RiskIndicator level={spot.riskLevel} suffix="" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

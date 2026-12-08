import { useState } from 'react';
import { CloudRain, Info } from 'lucide-react';
import { SAMPLE_7DAY_RAINFALL, SAMPLE_WARD_RAINFALL } from '../data/jabalpurData';
import type { RiskLevel } from '../types';
import { RiskIndicator } from './RiskIndicator';

function barFillClass(level: RiskLevel, selected: boolean): string {
  if (level === 'High') {
    return selected ? 'fill-red-600' : 'fill-red-500/85 hover:fill-red-600';
  }
  if (level === 'Medium') {
    return selected ? 'fill-amber-500' : 'fill-amber-400/90 hover:fill-amber-500';
  }
  return selected ? 'fill-teal-600' : 'fill-teal-500/85 hover:fill-teal-600';
}

export function RainfallCharts() {
  const [chartMode, setChartMode] = useState<'weekly' | 'wards'>('weekly');
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(3);
  const [selectedWardIdx, setSelectedWardIdx] = useState<number>(0);

  const selectedDay = SAMPLE_7DAY_RAINFALL[selectedDayIdx];
  const selectedWard = SAMPLE_WARD_RAINFALL[selectedWardIdx];

  const maxRainfall = 100;

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <CloudRain className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
            <span>Rainfall Updates & Risk Thresholds</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-sky-700">Sample Demonstration Data</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            Jabalpur Monsoon Rainfall & Ward Risk Levels
          </h2>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setChartMode('weekly')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              chartMode === 'weekly'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            7-Day Sample Trend
          </button>
          <button
            type="button"
            onClick={() => setChartMode('wards')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              chartMode === 'wards'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Ward Breakdown
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5 items-start">
        <div className="lg:col-span-8">
          {chartMode === 'weekly' ? (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3 text-xs text-slate-500">
                <span>Click any bar to inspect daily sample accumulation (mm) and intensity</span>
                <div className="flex items-center gap-4 tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-teal-500 inline-block" />
                    Low (&lt;35 mm)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-amber-400 inline-block" />
                    Medium (35–65 mm)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-red-500 inline-block" />
                    High (&gt;65 mm)
                  </span>
                </div>
              </div>

              <div className="w-full overflow-x-auto">
                <svg
                  viewBox="0 0 640 240"
                  className="w-full min-w-[460px] h-60 select-none"
                  role="img"
                  aria-label="Sample 7-day Jabalpur rainfall chart"
                >
                  {[0, 25, 50, 75, 100].map((tick) => {
                    const y = 195 - (tick / maxRainfall) * 165;
                    return (
                      <g key={tick}>
                        <line
                          x1={46}
                          y1={y}
                          x2={620}
                          y2={y}
                          stroke={tick === 65 ? '#fca5a5' : '#e2e8f0'}
                          strokeDasharray={tick === 0 ? undefined : '4 4'}
                          strokeWidth={1}
                        />
                        <text
                          x={38}
                          y={y + 4}
                          textAnchor="end"
                          className="fill-slate-400 text-[11px] font-mono tabular-nums"
                        >
                          {tick}
                        </text>
                      </g>
                    );
                  })}

                  {/* High risk threshold line at 65mm */}
                  <line
                    x1={46}
                    y1={195 - (65 / maxRainfall) * 165}
                    x2={620}
                    y2={195 - (65 / maxRainfall) * 165}
                    stroke="#ef4444"
                    strokeDasharray="6 3"
                    strokeWidth={1}
                    opacity={0.5}
                  />
                  <text
                    x={618}
                    y={195 - (65 / maxRainfall) * 165 - 5}
                    textAnchor="end"
                    className="fill-red-600 text-[10px] font-medium"
                  >
                    High Risk Threshold (65 mm)
                  </text>

                  {SAMPLE_7DAY_RAINFALL.map((item, idx) => {
                    const slotW = (620 - 60) / SAMPLE_7DAY_RAINFALL.length;
                    const barW = 44;
                    const x = 60 + idx * slotW + (slotW - barW) / 2;
                    const barH = Math.max(8, (item.rainfallMm / maxRainfall) * 165);
                    const y = 195 - barH;
                    const isSelected = idx === selectedDayIdx;

                    return (
                      <g
                        key={item.day}
                        onClick={() => setSelectedDayIdx(idx)}
                        className="cursor-pointer"
                      >
                        <rect
                          x={x}
                          y={y}
                          width={barW}
                          height={barH}
                          rx={6}
                          className={`transition-colors duration-150 ${barFillClass(
                            item.riskLevel,
                            isSelected
                          )}`}
                        />
                        {isSelected && (
                          <rect
                            x={x - 3}
                            y={y - 3}
                            width={barW + 6}
                            height={barH + 6}
                            rx={8}
                            fill="none"
                            stroke="#0f172a"
                            strokeWidth={1.5}
                          />
                        )}
                        <text
                          x={x + barW / 2}
                          y={y - 8}
                          textAnchor="middle"
                          className="fill-slate-700 text-[11px] font-mono font-semibold tabular-nums"
                        >
                          {item.rainfallMm}mm
                        </text>
                        <text
                          x={x + barW / 2}
                          y={216}
                          textAnchor="middle"
                          className={`text-[12px] font-medium ${
                            isSelected ? 'fill-slate-900 font-bold' : 'fill-slate-500'
                          }`}
                        >
                          {item.day}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {SAMPLE_WARD_RAINFALL.map((ward, idx) => {
                const isSelected = idx === selectedWardIdx;
                const barColor =
                  ward.riskLevel === 'High'
                    ? 'bg-red-500'
                    : ward.riskLevel === 'Medium'
                    ? 'bg-amber-400'
                    : 'bg-teal-500';
                return (
                  <button
                    key={ward.ward}
                    type="button"
                    onClick={() => setSelectedWardIdx(idx)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-sky-500 bg-sky-50/60'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-sm font-semibold text-slate-900 truncate">
                          {ward.areaName}
                        </span>
                        <span className="text-xs text-slate-500 whitespace-nowrap">
                          {ward.ward}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs font-mono font-semibold text-slate-700 tabular-nums">
                          {ward.rainfall24hMm} mm
                        </span>
                        <RiskIndicator level={ward.riskLevel} suffix="" />
                      </div>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-sm overflow-hidden">
                      <div
                        className={`h-full ${barColor}`}
                        style={{ width: `${Math.min(100, ward.rainfall24hMm)}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected inspection summary */}
        <div className="lg:col-span-4 bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
          {chartMode === 'weekly' ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500">
                  {selectedDay.dateLabel} · {selectedDay.day}
                </span>
                <RiskIndicator level={selectedDay.riskLevel} />
              </div>
              <div>
                <div className="text-3xl font-bold font-mono text-slate-900 tabular-nums">
                  {selectedDay.rainfallMm} mm
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  Peak intensity: <span className="font-mono font-semibold">{selectedDay.peakIntensityMmHr} mm/hr</span> · Focus: {selectedDay.zone}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500">{selectedWard.ward}</span>
                <RiskIndicator level={selectedWard.riskLevel} />
              </div>
              <div>
                <div className="text-lg font-bold text-slate-900">{selectedWard.areaName}</div>
                <div className="mt-2 grid grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                  <div>
                    <div className="text-xs text-slate-500">24h Sample Rain</div>
                    <div className="text-lg font-bold font-mono text-slate-900 tabular-nums">
                      {selectedWard.rainfall24hMm} mm
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Drain Load</div>
                    <div className="text-lg font-bold font-mono text-slate-900 tabular-nums">
                      {selectedWard.drainCapacityPct}%
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="pt-3 border-t border-slate-200 text-xs text-slate-600 space-y-1.5">
            <div className="font-semibold text-slate-800">Risk Classification Guide</div>
            <p>
              <strong className="text-emerald-700">Low (&lt;35 mm):</strong> Normal drainage flow; routine caution.
            </p>
            <p>
              <strong className="text-amber-700">Medium (35–65 mm):</strong> Slow traffic in low corridors; curb pooling.
            </p>
            <p>
              <strong className="text-red-700">High (&gt;65 mm):</strong> Underpass &amp; riverbank waterlogging hazard.
            </p>
          </div>

          <div className="flex items-start gap-2 pt-2 text-[11px] text-slate-500">
            <Info className="w-3.5 h-3.5 text-sky-600 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              All rainfall figures shown above are clearly labeled sample demonstration scenarios, not live weather telemetry.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

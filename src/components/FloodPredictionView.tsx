import { useEffect, useState } from 'react';
import {
  AlertCircle,
  BrainCircuit,
  CheckCircle2,
  Droplets,
  Gauge,
  Loader2,
  ShieldAlert,
  Waves,
} from 'lucide-react';
import {
  FLOOD_PREDICTION_PRESETS,
  WATERLOGGING_HOTSPOTS,
} from '../data/jabalpurData';
import type { FloodPredictionInput, FloodPredictionResult } from '../types';
import { RiskIndicator } from './RiskIndicator';

interface FloodPredictionViewProps {
  initialZone?: string | null;
}

export function FloodPredictionView({ initialZone }: FloodPredictionViewProps) {
  const [input, setInput] = useState<FloodPredictionInput>(FLOOD_PREDICTION_PRESETS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FloodPredictionResult | null>(null);

  useEffect(() => {
    if (initialZone) {
      setInput((prev) => ({
        ...prev,
        zoneName: initialZone,
        scenarioLabel: `Custom Zone Analysis · ${initialZone}`,
      }));
    }
  }, [initialZone]);

  const handleRunPrediction = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/predict-flood', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate flood prediction.');
      }
      setResult(data.prediction);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI prediction service.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <BrainCircuit className="w-3.5 h-3.5 text-sky-700" aria-hidden="true" />
              <span>AI Flood &amp; Waterlogging Risk Analyzer</span>
              <span aria-hidden="true">·</span>
              <span className="text-sky-700 font-medium">Simulation on Sample or Custom Inputs</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900">
              Jabalpur AI Flood Prediction Simulator
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {FLOOD_PREDICTION_PRESETS.map((preset, idx) => (
              <button
                key={preset.scenarioLabel}
                type="button"
                onClick={() => {
                  setInput(preset);
                  setResult(null);
                  setError(null);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                  input.scenarioLabel === preset.scenarioLabel
                    ? 'bg-sky-50 border-sky-300 text-sky-900'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Sample Preset {idx + 1}: {preset.zoneName.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6 items-start">
          {/* Input Parameters Form */}
          <div className="lg:col-span-5 space-y-5 bg-slate-50 border border-slate-200 rounded-xl p-5">
            <div>
              <label
                htmlFor="zone-select"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Target Jabalpur Zone / Ward
              </label>
              <select
                id="zone-select"
                value={input.zoneName}
                onChange={(e) =>
                  setInput((p) => ({
                    ...p,
                    zoneName: e.target.value,
                    scenarioLabel: `Custom Parameters · ${e.target.value}`,
                  }))
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {WATERLOGGING_HOTSPOTS.map((spot) => (
                  <option key={spot.id} value={spot.name}>
                    {spot.name} ({spot.ward})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="rain-24h" className="font-semibold text-slate-700">
                  24-Hour Rainfall Accumulation
                </label>
                <span className="font-mono font-bold text-sky-800 tabular-nums">
                  {input.rainfall24hMm} mm
                </span>
              </div>
              <input
                id="rain-24h"
                type="range"
                min={5}
                max={200}
                value={input.rainfall24hMm}
                onChange={(e) =>
                  setInput((p) => ({ ...p, rainfall24hMm: Number(e.target.value) }))
                }
                className="w-full accent-sky-700 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="intensity-hr" className="font-semibold text-slate-700">
                  Peak 3-Hour Intensity
                </label>
                <span className="font-mono font-bold text-sky-800 tabular-nums">
                  {input.intensityMmHr} mm/hr
                </span>
              </div>
              <input
                id="intensity-hr"
                type="range"
                min={5}
                max={100}
                value={input.intensityMmHr}
                onChange={(e) =>
                  setInput((p) => ({ ...p, intensityMmHr: Number(e.target.value) }))
                }
                className="w-full accent-sky-700 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="bargi-outflow" className="font-semibold text-slate-700">
                  Bargi Dam Spillway Outflow (Sample)
                </label>
                <span className="font-mono font-bold text-teal-800 tabular-nums">
                  {input.bargiOutflowCusecs.toLocaleString()} cusecs
                </span>
              </div>
              <input
                id="bargi-outflow"
                type="range"
                min={5000}
                max={140000}
                step={2000}
                value={input.bargiOutflowCusecs}
                onChange={(e) =>
                  setInput((p) => ({ ...p, bargiOutflowCusecs: Number(e.target.value) }))
                }
                className="w-full accent-teal-600 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="drain-congestion" className="font-semibold text-slate-700">
                  Storm Drain Congestion Estimate
                </label>
                <span className="font-mono font-bold text-slate-800 tabular-nums">
                  {input.drainageCongestionPct}%
                </span>
              </div>
              <input
                id="drain-congestion"
                type="range"
                min={10}
                max={100}
                value={input.drainageCongestionPct}
                onChange={(e) =>
                  setInput((p) => ({ ...p, drainageCongestionPct: Number(e.target.value) }))
                }
                className="w-full accent-sky-700 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="narmada-gauge" className="font-semibold text-slate-700">
                  Narmada Level at Gwarighat (Sample)
                </label>
                <span className="font-mono font-bold text-slate-800 tabular-nums">
                  {input.narmadaLevelM.toFixed(1)} m
                </span>
              </div>
              <input
                id="narmada-gauge"
                type="range"
                min={368}
                max={382}
                step={0.2}
                value={input.narmadaLevelM}
                onChange={(e) =>
                  setInput((p) => ({ ...p, narmadaLevelM: Number(e.target.value) }))
                }
                className="w-full accent-teal-600 cursor-pointer"
              />
            </div>

            <button
              type="button"
              onClick={handleRunPrediction}
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Analyzing Jabalpur Scenario...</span>
                </>
              ) : (
                <>
                  <BrainCircuit className="w-4 h-4" aria-hidden="true" />
                  <span>Analyze Flood Risk with AI</span>
                </>
              )}
            </button>
          </div>

          {/* AI Output Panel */}
          <div className="lg:col-span-7">
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-5 flex items-start gap-3 text-sm text-red-900">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-semibold">AI Prediction Request Failed</div>
                  <p className="text-xs text-red-800 mt-1">{error}</p>
                </div>
              </div>
            )}

            {!loading && !error && !result && (
              <div className="border border-dashed border-slate-300 rounded-xl p-8 text-center space-y-3 bg-slate-50/50">
                <Droplets className="w-10 h-10 text-sky-600 mx-auto" aria-hidden="true" />
                <h2 className="text-lg font-bold text-slate-900">
                  Ready to analyze Jabalpur monsoon parameters
                </h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Select a Jabalpur zone and adjust the sample rainfall, drainage congestion, and Bargi Dam outflow sliders, then run the AI model to estimate flood risk and safety measures.
                </p>
              </div>
            )}

            {loading && (
              <div className="border border-slate-200 rounded-xl p-6 space-y-4 animate-pulse">
                <div className="h-6 bg-slate-200 rounded w-1/3" />
                <div className="grid grid-cols-3 gap-4">
                  <div className="h-20 bg-slate-100 rounded-lg" />
                  <div className="h-20 bg-slate-100 rounded-lg" />
                  <div className="h-20 bg-slate-100 rounded-lg" />
                </div>
                <div className="h-24 bg-slate-100 rounded-lg" />
              </div>
            )}

            {!loading && result && (
              <div className="border border-slate-200 rounded-xl p-6 space-y-5 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <div className="text-xs text-slate-500">
                      AI Simulation Estimate · {input.zoneName}
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 mt-0.5">
                      Flood Risk Assessment
                    </h2>
                  </div>
                  <RiskIndicator level={result.riskLevel} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Gauge className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                      <span>Flood Probability</span>
                    </div>
                    <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">
                      {result.floodProbabilityPct}%
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Waves className="w-3.5 h-3.5 text-teal-600" aria-hidden="true" />
                      <span>Est. Road Water Depth</span>
                    </div>
                    <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">
                      {result.estimatedWaterDepthCm} cm
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <ShieldAlert className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                      <span>Input Rainfall</span>
                    </div>
                    <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">
                      {input.rainfall24hMm} mm
                    </div>
                  </div>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{result.summary}</p>

                <div className="space-y-4 pt-2 border-t border-slate-100">
                  <div>
                    <h3 className="text-xs font-bold text-slate-700 mb-1.5">
                      Drainage &amp; Runoff Analysis
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {result.drainageAnalysis}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <h3 className="text-xs font-bold text-slate-700 mb-2">
                        Vulnerable Local Spots
                      </h3>
                      <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                        {result.vulnerableSpots.map((spot, i) => (
                          <li key={i}>{spot}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h3 className="text-xs font-bold text-slate-700 mb-2">
                        Recommended Citizen Safety Tips
                      </h3>
                      <ul className="space-y-1.5 text-xs text-slate-700">
                        {result.safetyTips.map((tip, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <CheckCircle2
                              className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="bg-sky-50 border border-sky-200 rounded-lg p-4">
                    <h3 className="text-xs font-bold text-sky-950 mb-1.5">
                      Suggested Municipal / Control Room Actions
                    </h3>
                    <ul className="space-y-1 text-xs text-sky-900 list-disc pl-4">
                      {result.municipalActions.map((act, i) => (
                        <li key={i}>{act}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

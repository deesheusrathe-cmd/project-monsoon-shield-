import { useState } from 'react';
import {
  AlertCircle,
  BrainCircuit,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Home,
  Loader2,
  MapPin,
  PhoneCall,
} from 'lucide-react';
import {
  EMERGENCY_CONTACTS,
  SAFE_FACILITIES,
  WATERLOGGING_HOTSPOTS,
} from '../data/jabalpurData';
import type { RiskLevel, SafeFacility, SafetyPlanResult } from '../types';

interface EmergencyViewProps {
  onLocateFacility: (facility: SafeFacility) => void;
}

const SITUATION_PROFILES = [
  'Commuting on Two-Wheeler',
  'Ground-Floor Home Near Nallah',
  'Senior Citizens or Medical Needs',
  'Power Outage During Heavy Storm',
];

export function EmergencyView({ onLocateFacility }: EmergencyViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [facilityFilter, setFacilityFilter] = useState<'All' | 'Hospital' | 'Shelter'>('All');

  // AI Safety Plan state
  const [profile, setProfile] = useState(SITUATION_PROFILES[0]);
  const [wardName, setWardName] = useState(WATERLOGGING_HOTSPOTS[0].name);
  const [riskLevel, setRiskLevel] = useState<RiskLevel>('High');
  const [planLoading, setPlanLoading] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [plan, setPlan] = useState<SafetyPlanResult | null>(null);

  const handleCopy = async (id: string, num: string) => {
    try {
      await navigator.clipboard.writeText(num);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard blocked in restricted iframe fallback
    }
  };

  const handleGeneratePlan = async () => {
    setPlanLoading(true);
    setPlanError(null);
    try {
      const res = await fetch('/api/ai/safety-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile, wardName, riskLevel }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate safety plan.');
      }
      setPlan(data.plan);
    } catch (err) {
      setPlanError(err instanceof Error ? err.message : 'Unable to reach AI safety planner.');
    } finally {
      setPlanLoading(false);
    }
  };

  const filteredFacilities = SAFE_FACILITIES.filter(
    (f) => facilityFilter === 'All' || f.type === facilityFilter
  );

  return (
    <div className="space-y-8">
      {/* Verified Emergency Numbers */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="pb-4 border-b border-slate-100">
          <div className="text-xs text-teal-700 font-semibold mb-1">
            Verified Jabalpur &amp; Madhya Pradesh Emergency Helplines
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            Emergency Contacts, Hospitals &amp; Safe Shelters
          </h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-5">
          {EMERGENCY_CONTACTS.map((contact) => (
            <div
              key={contact.id}
              className="border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 bg-slate-50/60"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span>{contact.category}</span>
                  <span>{contact.availability}</span>
                </div>
                <h2 className="text-base font-bold text-slate-900 mt-1">{contact.name}</h2>
                <div className="text-2xl font-extrabold font-mono text-sky-800 tabular-nums mt-2">
                  {contact.number}
                </div>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">{contact.notes}</p>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <a
                  href={`tel:${contact.number}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors"
                >
                  <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Call</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy(contact.id, contact.number)}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  {copiedId === contact.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Nearby Hospitals & Safe Shelters */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="text-xs text-slate-500 mb-0.5">
              Verified Hospitals &amp; Sample Relief Camps
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              Nearby Hospitals &amp; Safe Relief Shelters
            </h2>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            {(['All', 'Hospital', 'Shelter'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setFacilityFilter(type)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  facilityFilter === type
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {type === 'All' ? 'All Facilities' : `${type}s`}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-5">
          {filteredFacilities.map((fac) => (
            <div
              key={fac.id}
              className="border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      fac.type === 'Hospital' ? 'text-sky-700' : 'text-teal-700'
                    }`}
                  >
                    {fac.type === 'Hospital' ? (
                      <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Home className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{fac.type}</span>
                  </span>
                  <span className="text-slate-500">{fac.area}</span>
                </div>
                <h3 className="text-base font-bold text-slate-900">{fac.name}</h3>
                <div className="text-xs font-medium text-slate-700">{fac.capacityNote}</div>
                <p className="text-xs text-slate-600 leading-relaxed">{fac.services}</p>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onLocateFacility(fac)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Show on Map</span>
                </button>
                <a
                  href={`tel:${fac.phone}`}
                  className="py-2 px-3 text-xs font-mono font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  {fac.phone}
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* AI Monsoon Preparedness Planner */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2 text-xs text-sky-700 font-semibold mb-1">
            <BrainCircuit className="w-3.5 h-3.5" aria-hidden="true" />
            <span>AI Personalized Preparedness Assistant</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            Generate a Ward-Specific Monsoon Safety Plan
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5 items-start">
          <div className="lg:col-span-5 space-y-4 bg-slate-50 border border-slate-200 rounded-xl p-5">
            <div>
              <label
                htmlFor="safety-situation"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Your Situation
              </label>
              <select
                id="safety-situation"
                value={profile}
                onChange={(e) => setProfile(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900"
              >
                {SITUATION_PROFILES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="safety-ward"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Jabalpur Locality
              </label>
              <select
                id="safety-ward"
                value={wardName}
                onChange={(e) => setWardName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900"
              >
                {WATERLOGGING_HOTSPOTS.map((h) => (
                  <option key={h.id} value={h.name}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                Current Advisory Level
              </span>
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                {(['Low', 'Medium', 'High'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setRiskLevel(lvl)}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      riskLevel === lvl
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleGeneratePlan}
              disabled={planLoading}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {planLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Building Safety Plan...</span>
                </>
              ) : (
                <>
                  <BrainCircuit className="w-4 h-4" aria-hidden="true" />
                  <span>Generate AI Safety Checklist</span>
                </>
              )}
            </button>
          </div>

          <div className="lg:col-span-7">
            {planError && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-2.5 text-xs text-red-900">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{planError}</span>
              </div>
            )}

            {!planLoading && !planError && !plan && (
              <div className="border border-dashed border-slate-300 rounded-xl p-8 text-center text-sm text-slate-600 bg-slate-50/40">
                Choose your Jabalpur locality and situation to generate a tailored monsoon safety and emergency go-bag checklist with AI.
              </div>
            )}

            {!planLoading && plan && (
              <div className="border border-slate-200 rounded-xl p-6 space-y-4">
                <h3 className="text-lg font-bold text-slate-900">{plan.title}</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <div className="text-xs font-bold text-slate-700 mb-2">Immediate Actions</div>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {plan.immediateSteps.map((s, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-700 mb-2">
                      Waterproof Emergency Kit
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                      {plan.emergencyKit.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 text-xs text-amber-950">
                  <strong>When to Move / Evacuate:</strong> {plan.evacuationTrigger}
                </div>
                <p className="text-xs text-slate-600">{plan.localNote}</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

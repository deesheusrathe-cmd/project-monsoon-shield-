import { useRef, useState } from 'react';
import {
  AlertCircle,
  BrainCircuit,
  Camera,
  CheckCircle2,
  Loader2,
  MapPin,
  Send,
  UploadCloud,
} from 'lucide-react';
import { WATERLOGGING_HOTSPOTS } from '../data/jabalpurData';
import type { ActiveTab, CitizenReport, PhotoAnalysisResult } from '../types';
import { RiskIndicator } from './RiskIndicator';

interface ReportPhotoViewProps {
  onReportCreated: (report: CitizenReport) => void;
  onNavigate: (tab: ActiveTab) => void;
}

const SAMPLE_PHOTOS = [
  {
    label: 'Sample Flooded Road',
    url: '/src/assets/images/sample_flooded_road_1796712918261.jpg',
    locality: 'Madan Mahal Underbridge',
    landmark: 'Near Madan Mahal Station Road Divider (Sample Test)',
  },
  {
    label: 'Sample Blocked Drain',
    url: '/src/assets/images/sample_blocked_drain_1796712917404.jpg',
    locality: 'Damoh Naka Junction',
    landmark: 'Roadside Storm Grate near Main Chowk (Sample Test)',
  },
];

async function imageSrcToResizedJpeg(src: string): Promise<{ dataUrl: string; base64: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const maxDim = 1024;
      let width = img.naturalWidth || img.width;
      let height = img.naturalHeight || img.height;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
      const base64 = dataUrl.split(',')[1] || '';
      resolve({ dataUrl, base64 });
    };
    img.onerror = () => reject(new Error('Unable to load selected image file.'));
    img.src = src;
  });
}

export function ReportPhotoView({ onReportCreated, onNavigate }: ReportPhotoViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [locality, setLocality] = useState<string>(WATERLOGGING_HOTSPOTS[0].name);
  const [landmark, setLandmark] = useState<string>('');
  const [reporterName, setReporterName] = useState<string>('');
  const [description, setDescription] = useState<string>('');

  const [photoDataUrl, setPhotoDataUrl] = useState<string>('');
  const [photoBase64, setPhotoBase64] = useState<string>('');

  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<PhotoAnalysisResult | null>(null);
  const [submittedReport, setSubmittedReport] = useState<CitizenReport | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setAnalysis(null);
    setSubmittedReport(null);

    if (!file.type.startsWith('image/')) {
      setError('Please select a JPEG, PNG, or WebP image file.');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    try {
      const { dataUrl, base64 } = await imageSrcToResizedJpeg(objectUrl);
      setPhotoDataUrl(dataUrl);
      setPhotoBase64(base64);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process image.');
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  };

  const handleLoadSample = async (sample: (typeof SAMPLE_PHOTOS)[number]) => {
    setError(null);
    setAnalysis(null);
    setSubmittedReport(null);
    setLocality(sample.locality);
    setLandmark(sample.landmark);
    try {
      const { dataUrl, base64 } = await imageSrcToResizedJpeg(sample.url);
      setPhotoDataUrl(dataUrl);
      setPhotoBase64(base64);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load sample image.');
    }
  };

  const handleAnalyzePhoto = async () => {
    if (!photoBase64) {
      setError('Please upload a photo or load a sample photo first.');
      return;
    }
    setAnalyzing(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/analyze-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: photoBase64,
          mimeType: 'image/jpeg',
          localityHint: locality,
          description,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'AI photo inspection failed.');
      }
      setAnalysis(data.analysis);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI photo analyzer.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoDataUrl || !analysis) {
      setError('Run AI hazard inspection on your photo before submitting for verification.');
      return;
    }
    if (!landmark.trim()) {
      setError('Please enter a nearby landmark or street name in Jabalpur.');
      return;
    }

    setSubmitting(true);
    setError(null);

    const matchedSpot = WATERLOGGING_HOTSPOTS.find((h) => h.name === locality) || WATERLOGGING_HOTSPOTS[0];
    const jitterLat = (Math.random() - 0.5) * 0.004;
    const jitterLng = (Math.random() - 0.5) * 0.004;

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locality,
          landmark: landmark.trim(),
          lat: matchedSpot.lat + jitterLat,
          lng: matchedSpot.lng + jitterLng,
          reporterName: reporterName.trim() || 'Jabalpur Citizen',
          description: description.trim(),
          photoDataUrl,
          aiAssessment: analysis,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit report.');
      }
      onReportCreated(data.report);
      setSubmittedReport(data.report);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <Camera className="w-3.5 h-3.5 text-teal-600" aria-hidden="true" />
              <span>Citizen Hazard Reporting</span>
              <span aria-hidden="true">·</span>
              <span className="text-sky-700 font-medium">AI Vision Inspection + Admin Queue</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900">
              Upload Flooded Road or Blocked Drain Photos
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {SAMPLE_PHOTOS.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => handleLoadSample(sample)}
                className="px-3 py-1.5 text-xs font-medium text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-colors cursor-pointer"
              >
                Try {sample.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6 items-start">
          {/* Left: Image Upload + AI Vision Inspection */}
          <div className="lg:col-span-6 space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />

            {!photoDataUrl ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-64 border-2 border-dashed border-slate-300 hover:border-sky-500 rounded-xl bg-slate-50 hover:bg-sky-50/40 flex flex-col items-center justify-center gap-3 p-6 transition-colors cursor-pointer"
              >
                <UploadCloud className="w-10 h-10 text-sky-600" aria-hidden="true" />
                <div className="text-center">
                  <div className="text-sm font-semibold text-slate-900">
                    Click to select a photo from your phone or computer
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    JPEG, PNG, or WebP · Automatically optimized before AI analysis
                  </div>
                </div>
              </button>
            ) : (
              <div className="space-y-3">
                <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                  <img
                    src={photoDataUrl}
                    alt="Uploaded street or drainage hazard preview"
                    className="w-full max-h-72 object-cover"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                  >
                    Change Photo
                  </button>
                  <button
                    type="button"
                    onClick={handleAnalyzePhoto}
                    disabled={analyzing}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                  >
                    {analyzing ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        <span>Inspecting Image with AI...</span>
                      </>
                    ) : (
                      <>
                        <BrainCircuit className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Analyze Photo with AI</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* AI Inspection Output */}
            {analysis && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
                  <span className="text-xs font-bold text-slate-800">
                    AI Hazard Vision Result
                  </span>
                  <RiskIndicator level={analysis.severity} suffix="Severity" />
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 block">Detected Issue</span>
                    <span className="font-semibold text-slate-900">{analysis.issueType}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Estimated Depth / Blockage</span>
                    <span className="font-semibold text-slate-900">{analysis.estimatedDepth}</span>
                  </div>
                </div>

                <div className="text-xs text-slate-700 leading-relaxed">
                  <span className="font-semibold text-slate-900 block mb-0.5">Visual Summary</span>
                  {analysis.aiSummary}
                </div>

                <div className="text-xs text-teal-900 bg-teal-50 border border-teal-200 rounded-lg p-3">
                  <span className="font-semibold block mb-0.5">Recommended Action</span>
                  {analysis.recommendedAction}
                </div>

                <div className="text-[11px] text-slate-500">{analysis.confidenceNote}</div>
              </div>
            )}
          </div>

          {/* Right: Citizen Report Metadata & Submission */}
          <form onSubmit={handleSubmitReport} className="lg:col-span-6 space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3.5 flex items-start gap-2.5 text-xs text-red-900">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {submittedReport ? (
              <div className="bg-teal-50 border border-teal-200 rounded-xl p-6 space-y-4">
                <div className="flex items-center gap-2 text-teal-800 font-bold text-base">
                  <CheckCircle2 className="w-5 h-5 text-teal-600" aria-hidden="true" />
                  <span>Report Submitted for Admin Verification</span>
                </div>
                <p className="text-xs text-teal-950 leading-relaxed">
                  Report <span className="font-mono font-bold">{submittedReport.id}</span> for{' '}
                  <strong>{submittedReport.locality}</strong> ({submittedReport.landmark}) has been queued as{' '}
                  <strong>Pending</strong>. Municipal admins can verify and publish it on the Admin page.
                </p>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate('map')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>View on Jabalpur Map</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('admin')}
                    className="px-3.5 py-2 text-xs font-semibold text-teal-900 bg-white border border-teal-300 hover:bg-teal-100 rounded-lg cursor-pointer"
                  >
                    Check in Admin Queue
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedReport(null);
                      setPhotoDataUrl('');
                      setPhotoBase64('');
                      setAnalysis(null);
                      setLandmark('');
                      setDescription('');
                    }}
                    className="px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-white rounded-lg cursor-pointer"
                  >
                    Submit Another
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
                <h2 className="text-base font-bold text-slate-900">
                  Location &amp; Verification Details
                </h2>

                <div>
                  <label
                    htmlFor="report-locality"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Jabalpur Locality / Ward
                  </label>
                  <select
                    id="report-locality"
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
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
                  <label
                    htmlFor="report-landmark"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Exact Street / Landmark *
                  </label>
                  <input
                    id="report-landmark"
                    type="text"
                    required
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="e.g., Outside Madan Mahal Railway Underpass"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="report-name"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Your Name (Optional)
                  </label>
                  <input
                    id="report-name"
                    type="text"
                    value={reporterName}
                    onChange={(e) => setReporterName(e.target.value)}
                    placeholder="e.g., Aarav Tiwari"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="report-desc"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Situation Description
                  </label>
                  <textarea
                    id="report-desc"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe water level, blocked drain grates, or traffic impact..."
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || !analysis}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Submitting Report...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" aria-hidden="true" />
                      <span>Submit Report for Admin Verification</span>
                    </>
                  )}
                </button>
                {!analysis && (
                  <p className="text-[11px] text-slate-500 text-center">
                    Step 1: Upload or load a sample photo and click &ldquo;Analyze Photo with AI&rdquo; to enable submission.
                  </p>
                )}
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}

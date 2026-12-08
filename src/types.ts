export type RiskLevel = 'Low' | 'Medium' | 'High';

export type ReportStatus = 'Pending' | 'Verified' | 'Resolved' | 'Rejected';

export type ActiveTab =
  | 'dashboard'
  | 'map'
  | 'predict'
  | 'report'
  | 'emergency'
  | 'admin';

export interface WaterloggingHotspot {
  id: string;
  name: string;
  ward: string;
  lat: number;
  lng: number;
  riskLevel: RiskLevel;
  historicalDepthCm: number;
  drainageStatus: string;
  sampleRainfall24hMm: number;
  advisory: string;
  landmarkNote: string;
}

export interface RainfallDaySample {
  day: string;
  dateLabel: string;
  rainfallMm: number;
  peakIntensityMmHr: number;
  riskLevel: RiskLevel;
  zone: string;
}

export interface WardRainfallSample {
  ward: string;
  areaName: string;
  rainfall24hMm: number;
  drainCapacityPct: number;
  riskLevel: RiskLevel;
}

export interface WarningAlert {
  id: string;
  title: string;
  zone: string;
  riskLevel: RiskLevel;
  issuedLabel: string;
  trigger: string;
  safetyTips: string[];
  isSampleDemo: boolean;
}

export interface EmergencyContact {
  id: string;
  name: string;
  number: string;
  category: 'Disaster & Flood' | 'Medical & Rescue' | 'Municipal & Police';
  availability: string;
  notes: string;
}

export interface SafeFacility {
  id: string;
  name: string;
  type: 'Hospital' | 'Shelter';
  area: string;
  lat: number;
  lng: number;
  capacityNote: string;
  services: string;
  phone: string;
}

export interface PhotoAnalysisResult {
  hazardDetected: boolean;
  issueType: string;
  severity: RiskLevel;
  estimatedDepth: string;
  aiSummary: string;
  recommendedAction: string;
  confidenceNote: string;
}

export interface CitizenReport {
  id: string;
  locality: string;
  landmark: string;
  lat: number;
  lng: number;
  reporterName: string;
  description: string;
  photoDataUrl: string;
  aiAssessment: PhotoAnalysisResult;
  status: ReportStatus;
  adminNote?: string;
  createdAt: string;
  isSampleDemo: boolean;
}

export interface FloodPredictionInput {
  zoneName: string;
  rainfall24hMm: number;
  intensityMmHr: number;
  bargiOutflowCusecs: number;
  drainageCongestionPct: number;
  narmadaLevelM: number;
  scenarioLabel: string;
}

export interface FloodPredictionResult {
  riskLevel: RiskLevel;
  floodProbabilityPct: number;
  estimatedWaterDepthCm: number;
  vulnerableSpots: string[];
  drainageAnalysis: string;
  safetyTips: string[];
  municipalActions: string[];
  summary: string;
}

export interface SafetyPlanResult {
  title: string;
  immediateSteps: string[];
  emergencyKit: string[];
  evacuationTrigger: string;
  localNote: string;
}

export interface AdminBriefResult {
  overallSituation: string;
  priorityWards: string[];
  dispatchRecommendations: string[];
}

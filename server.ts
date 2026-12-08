import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { INITIAL_SAMPLE_REPORTS } from './src/data/jabalpurData';
import type { CitizenReport, ReportStatus } from './src/types';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const REPORTS_FILE = '/tmp/monsoon_shield_reports.json';
const ADMIN_AUTH_FILE = '/tmp/monsoon_shield_admin.json';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add a valid Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function loadReports(): CitizenReport[] {
  try {
    if (fs.existsSync(REPORTS_FILE)) {
      const raw = fs.readFileSync(REPORTS_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback to initial sample data
  }
  return [...INITIAL_SAMPLE_REPORTS];
}

function saveReports(reports: CitizenReport[]): void {
  try {
    fs.writeFileSync(REPORTS_FILE, JSON.stringify(reports, null, 2), 'utf-8');
  } catch {
    // Ignore filesystem errors in read-only sandboxes; in-memory array stays intact
  }
}

let reportsStore: CitizenReport[] = loadReports();

interface StoredAdminCredential {
  salt: string;
  hash: string;
}

function loadAdminCredential(): StoredAdminCredential | null {
  try {
    if (fs.existsSync(ADMIN_AUTH_FILE)) {
      const raw = fs.readFileSync(ADMIN_AUTH_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed?.salt && parsed?.hash) {
        return parsed;
      }
    }
  } catch {
    // Ignore
  }
  return null;
}

function saveAdminCredential(cred: StoredAdminCredential): void {
  try {
    fs.writeFileSync(ADMIN_AUTH_FILE, JSON.stringify(cred), 'utf-8');
  } catch {
    // Ignore
  }
}

let claimedAdminCredential: StoredAdminCredential | null = loadAdminCredential();
const activeAdminTokens = new Set<string>();

function hashPasscode(passcode: string, salt: string): string {
  return crypto.scryptSync(passcode, salt, 64).toString('hex');
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const aBuf = Buffer.from(a);
  const bBuf = Buffer.from(b);
  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}

function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function extractBearerToken(req: express.Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  return auth.slice(7).trim();
}

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const token = extractBearerToken(req);
  if (!token || !activeAdminTokens.has(token)) {
    res.status(401).json({ error: 'Admin sign-in required.' });
    return;
  }
  next();
}

function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return 'Unexpected server error.';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Admin auth status & bootstrap
  app.get('/api/admin/status', (req, res) => {
    const envPass = getEnvAdminPasscode();
    const token = extractBearerToken(req);
    res.json({
      configured: Boolean(envPass || claimedAdminCredential),
      usingEnvPasscode: Boolean(envPass),
      authenticated: Boolean(token && activeAdminTokens.has(token)),
    });
  });

  app.post('/api/admin/bootstrap', (req, res) => {
    const envPass = getEnvAdminPasscode();
    if (envPass) {
      res.status(409).json({
        error: 'An admin passcode is already configured in environment settings.',
      });
      return;
    }
    if (claimedAdminCredential) {
      res.status(409).json({
        error: 'Admin passcode has already been claimed. Please sign in.',
      });
      return;
    }
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 4 || passcode.length > 64) {
      res.status(400).json({ error: 'Passcode must be between 4 and 64 characters.' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPasscode(passcode, salt);
    claimedAdminCredential = { salt, hash };
    saveAdminCredential(claimedAdminCredential);
    const token = crypto.randomBytes(32).toString('hex');
    activeAdminTokens.add(token);
    res.json({ token, configured: true });
  });

  app.post('/api/admin/login', (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'Please enter the admin passcode.' });
      return;
    }

    const envPass = getEnvAdminPasscode();
    let valid = false;
    if (envPass) {
      valid = timingSafeEqualStr(passcode, envPass);
    } else if (claimedAdminCredential) {
      const candidateHash = hashPasscode(passcode, claimedAdminCredential.salt);
      valid = timingSafeEqualStr(candidateHash, claimedAdminCredential.hash);
    } else {
      res.status(400).json({ error: 'Admin passcode is not set yet. Set an initial passcode first.' });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    activeAdminTokens.add(token);
    res.json({ token });
  });

  app.post('/api/admin/logout', (req, res) => {
    const token = extractBearerToken(req);
    if (token) {
      activeAdminTokens.delete(token);
    }
    res.json({ ok: true });
  });

  // Citizen Reports CRUD
  app.get('/api/reports', (_req, res) => {
    res.json({ reports: reportsStore });
  });

  app.post('/api/reports', (req, res) => {
    const body = req.body ?? {};
    const locality = typeof body.locality === 'string' ? body.locality.trim().slice(0, 120) : '';
    const landmark = typeof body.landmark === 'string' ? body.landmark.trim().slice(0, 160) : '';
    const reporterName =
      typeof body.reporterName === 'string' && body.reporterName.trim()
        ? body.reporterName.trim().slice(0, 80)
        : 'Anonymous Jabalpur Citizen';
    const description =
      typeof body.description === 'string' ? body.description.trim().slice(0, 600) : '';
    const photoDataUrl =
      typeof body.photoDataUrl === 'string' ? body.photoDataUrl.trim() : '';
    const lat = typeof body.lat === 'number' && Number.isFinite(body.lat) ? body.lat : 23.175;
    const lng = typeof body.lng === 'number' && Number.isFinite(body.lng) ? body.lng : 79.945;

    if (!locality || !landmark || !photoDataUrl) {
      res.status(400).json({ error: 'Locality, landmark, and photo are required.' });
      return;
    }

    const isAllowedPhoto =
      photoDataUrl.startsWith('data:image/') ||
      photoDataUrl.startsWith('/src/assets/images/');
    if (!isAllowedPhoto || photoDataUrl.length > 6_000_000) {
      res.status(400).json({ error: 'Invalid or oversized photo payload.' });
      return;
    }

    const aiAssessment = body.aiAssessment;
    if (!aiAssessment || typeof aiAssessment.issueType !== 'string') {
      res.status(400).json({ error: 'AI hazard analysis must be completed before submitting.' });
      return;
    }

    const newReport: CitizenReport = {
      id: `rep-${crypto.randomUUID().slice(0, 8)}`,
      locality,
      landmark,
      lat,
      lng,
      reporterName,
      description: description || 'Citizen hazard submission via Project Monsoon Shield.',
      photoDataUrl,
      aiAssessment,
      status: 'Pending',
      createdAt: new Date().toISOString(),
      isSampleDemo: false,
    };

    reportsStore = [newReport, ...reportsStore].slice(0, 100);
    saveReports(reportsStore);
    res.status(201).json({ report: newReport });
  });

  app.patch('/api/reports/:id', requireAdmin, (req, res) => {
    const { id } = req.params;
    const allowedStatuses: ReportStatus[] = ['Pending', 'Verified', 'Resolved', 'Rejected'];
    const status = req.body?.status as ReportStatus;
    const adminNote =
      typeof req.body?.adminNote === 'string' ? req.body.adminNote.trim().slice(0, 300) : undefined;

    if (!allowedStatuses.includes(status)) {
      res.status(400).json({ error: 'Invalid report status.' });
      return;
    }

    const index = reportsStore.findIndex((r) => r.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Citizen report not found.' });
      return;
    }

    const updated: CitizenReport = {
      ...reportsStore[index],
      status,
      ...(adminNote !== undefined ? { adminNote } : {}),
    };
    reportsStore[index] = updated;
    saveReports(reportsStore);
    res.json({ report: updated });
  });

  // Gemini AI: 1. Flood Risk Prediction
  app.post('/api/ai/predict-flood', async (req, res) => {
    try {
      const ai = getAiClient();
      const {
        zoneName = 'Madan Mahal Underbridge',
        rainfall24hMm = 60,
        intensityMmHr = 30,
        bargiOutflowCusecs = 35000,
        drainageCongestionPct = 65,
        narmadaLevelM = 372,
        scenarioLabel = 'Custom Parameters',
      } = req.body ?? {};

      const prompt = `Analyze this hypothetical/sample monsoon flood & waterlogging scenario for ${zoneName} in Jabalpur, Madhya Pradesh, India.
Scenario Label: ${scenarioLabel}
Input Hydrological & Weather Parameters (for demonstration/planning):
- 24-hour cumulative rainfall: ${Number(rainfall24hMm)} mm
- Peak 3-hour rainfall intensity: ${Number(intensityMmHr)} mm/hr
- Bargi Dam (Narmada) outflow: ${Number(bargiOutflowCusecs)} cusecs
- Local storm drain congestion estimate: ${Number(drainageCongestionPct)}%
- Narmada gauge at Gwarighat: ${Number(narmadaLevelM)} meters (Alert ~374m, Danger ~377m)

Evaluate urban waterlogging & riverine flood risk specifically considering Jabalpur's topography (Madan Mahal granite ridge runoff, Omti Nallah / Moti Nallah drainage, Bargi Dam downstream ghats like Gwarighat/Tilwara). Return realistic, practical civic engineering and citizen safety guidance. Always clearly frame findings as an AI model estimate on provided input parameters, not a live IMD forecast.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are a civic hydrology and disaster-preparedness analyst for Jabalpur, Madhya Pradesh. Provide clear, grounded, non-alarmist risk estimates and actionable safety tips.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              riskLevel: {
                type: Type.STRING,
                description: 'Must be exactly Low, Medium, or High',
              },
              floodProbabilityPct: {
                type: Type.INTEGER,
                description: 'Estimated likelihood 0 to 100 based on inputs',
              },
              estimatedWaterDepthCm: {
                type: Type.INTEGER,
                description: 'Estimated peak road waterlogging depth in centimeters',
              },
              vulnerableSpots: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 to 4 specific roads, culverts, or spots near this Jabalpur zone',
              },
              drainageAnalysis: {
                type: Type.STRING,
                description: '2-3 sentence technical assessment of runoff and drainage capacity',
              },
              safetyTips: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '4 concise citizen safety actions',
              },
              municipalActions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 recommended JMC/SDRF readiness actions',
              },
              summary: {
                type: Type.STRING,
                description: 'Clear 2-sentence summary noting this is an AI simulation on input parameters',
              },
            },
            required: [
              'riskLevel',
              'floodProbabilityPct',
              'estimatedWaterDepthCm',
              'vulnerableSpots',
              'drainageAnalysis',
              'safetyTips',
              'municipalActions',
              'summary',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      if (!['Low', 'Medium', 'High'].includes(parsed.riskLevel)) {
        parsed.riskLevel = 'Medium';
      }
      res.json({ prediction: parsed });
    } catch (err) {
      res.status(500).json({ error: getErrorMessage(err) });
    }
  });

  // Gemini AI: 2. Citizen Photo Hazard Vision Analysis
  app.post('/api/ai/analyze-photo', async (req, res) => {
    try {
      const ai = getAiClient();
      const { imageBase64, mimeType, localityHint = 'Jabalpur', description = '' } = req.body ?? {};

      if (typeof imageBase64 !== 'string' || !imageBase64.length) {
        res.status(400).json({ error: 'Image data is required for AI analysis.' });
        return;
      }

      const safeMime = ['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)
        ? mimeType
        : 'image/jpeg';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: safeMime,
                data: imageBase64,
              },
            },
            {
              text: `Inspect this citizen-submitted photograph from ${localityHint}, Jabalpur (Citizen note: "${String(description).slice(0, 300)}").
Identify whether there is urban flooding, road waterlogging, a blocked storm drain/nallah, fallen debris, or no visible hazard. Estimate water depth or blockage severity and give practical municipal triage advice.`,
            },
          ],
        },
        config: {
          systemInstruction:
            'You are an AI civic hazard vision inspector for Jabalpur Municipal Corporation. Be accurate and conservative: if the photo does not show flooding or drainage issues, set hazardDetected to false.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              hazardDetected: { type: Type.BOOLEAN },
              issueType: {
                type: Type.STRING,
                description:
                  'Short label such as Road Waterlogging, Blocked Storm Drain, Overflowing Nallah, Fallen Tree / Debris, or No Flood Hazard Detected',
              },
              severity: {
                type: Type.STRING,
                description: 'Must be Low, Medium, or High',
              },
              estimatedDepth: {
                type: Type.STRING,
                description: 'Estimated depth or blockage extent, e.g. 20-35 cm or Surface grate ~70% blocked',
              },
              aiSummary: {
                type: Type.STRING,
                description: '2-sentence visual observation of road, drainage, and traffic conditions in the photo',
              },
              recommendedAction: {
                type: Type.STRING,
                description: 'Immediate safety and municipal verification action',
              },
              confidenceNote: {
                type: Type.STRING,
                description: 'Brief note on visual clarity and any caveats for human admin review',
              },
            },
            required: [
              'hazardDetected',
              'issueType',
              'severity',
              'estimatedDepth',
              'aiSummary',
              'recommendedAction',
              'confidenceNote',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      if (!['Low', 'Medium', 'High'].includes(parsed.severity)) {
        parsed.severity = 'Medium';
      }
      res.json({ analysis: parsed });
    } catch (err) {
      res.status(500).json({ error: getErrorMessage(err) });
    }
  });

  // Gemini AI: 3. Personalized Emergency Safety Checklist
  app.post('/api/ai/safety-plan', async (req, res) => {
    try {
      const ai = getAiClient();
      const { profile = 'Commuting on Two-Wheeler', wardName = 'Madan Mahal', riskLevel = 'High' } =
        req.body ?? {};

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Generate a concise Jabalpur monsoon emergency safety plan for a resident in "${wardName}" under "${riskLevel}" risk, tailored to the situation: "${profile}". Mention local context like avoiding underpasses, electrical safety, and keeping 1077/112 accessible.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              immediateSteps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              emergencyKit: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              evacuationTrigger: { type: Type.STRING },
              localNote: { type: Type.STRING },
            },
            required: [
              'title',
              'immediateSteps',
              'emergencyKit',
              'evacuationTrigger',
              'localNote',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ plan: parsed });
    } catch (err) {
      res.status(500).json({ error: getErrorMessage(err) });
    }
  });

  // Gemini AI: 4. Admin Triage Summary
  app.post('/api/ai/admin-brief', requireAdmin, async (_req, res) => {
    try {
      const ai = getAiClient();
      const digest = reportsStore.slice(0, 20).map((r) => ({
        id: r.id,
        locality: r.locality,
        landmark: r.landmark,
        status: r.status,
        severity: r.aiAssessment.severity,
        issueType: r.aiAssessment.issueType,
        isSampleDemo: r.isSampleDemo,
        description: r.description,
      }));

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Summarize these citizen monsoon reports for the Jabalpur Municipal Control Room admin queue and prioritize field verification & pump/drainage dispatches:\n${JSON.stringify(digest)}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallSituation: { type: Type.STRING },
              priorityWards: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              dispatchRecommendations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['overallSituation', 'priorityWards', 'dispatchRecommendations'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ brief: parsed });
    } catch (err) {
      res.status(500).json({ error: getErrorMessage(err) });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Project Monsoon Shield server running on http://localhost:${PORT}`);
  });
}

startServer();

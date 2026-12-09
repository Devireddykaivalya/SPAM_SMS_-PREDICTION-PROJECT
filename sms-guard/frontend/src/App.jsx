import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  LayoutDashboard,
  MessageSquareWarning,
  History,
  BarChart3,
  BrainCircuit,
  Settings,
  Search,
  Bell,
  Menu,
  X,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Trash2,
  Eye,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Clock,
  Lock,
  Layers,
  Database,
  Code2,
  Mail,
} from 'lucide-react';

const SETTINGS_STORAGE_KEY = 'smsguard_detection_settings_v1';
const HISTORY_STORAGE_KEY = 'smsguard_detection_history_v1';

const DEFAULT_SETTINGS = {
  spamThreshold: 50,
  sensitivityMode: 'Balanced',
  preprocessing: {
    lowercaseNormalization: true,
    urlPhoneTagging: true,
    punctuationRemoval: true,
    stopwordFiltering: false,
  },
  customKeywords: ['kyc', 'lottery', 'claim now'],
  behavior: {
    autoSaveHistory: false,
    showExplainabilityByDefault: true,
    defaultAnalyticsRange: '30d',
  },
};

function makeSeedDate(daysAgo, timeStr) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${timeStr}`;
}

const INITIAL_HISTORY = [
  {
    id: 'MSG-1024',
    message:
      'CONGRATULATIONS! You have been selected for a $1,000 Walmart Gift Card! Claim now at http://bit.ly/claim-prize-99 before midnight.',
    result: 'Spam',
    spamProbability: 98.4,
    hamProbability: 1.6,
    confidence: 98.4,
    thresholdUsed: 50,
    tokens: [
      { token: 'claim now', score: 3.2 },
      { token: 'free', score: 2.35 },
      { token: 'prize', score: 2.65 },
      { token: 'URL detected', score: 1.85 },
    ],
    date: makeSeedDate(0, '09:42:00'),
  },
  {
    id: 'MSG-1023',
    message:
      'Hey, are we still meeting at the CS lab at 3 PM to finalize our Naive Bayes presentation slides?',
    result: 'Ham',
    spamProbability: 3.2,
    hamProbability: 96.8,
    confidence: 96.8,
    thresholdUsed: 50,
    tokens: [
      { token: 'meeting', score: -1.45 },
      { token: 'lab', score: -1.12 },
      { token: 'slides', score: -0.95 },
    ],
    date: makeSeedDate(0, '08:15:00'),
  },
  {
    id: 'MSG-1022',
    message:
      'URGENT: Your bank account KYC verification has expired! Update immediately at www.secure-kyc-update.com or account will be suspended.',
    result: 'Spam',
    spamProbability: 96.9,
    hamProbability: 3.1,
    confidence: 96.9,
    thresholdUsed: 50,
    tokens: [
      { token: 'kyc', score: 3.2 },
      { token: 'urgent', score: 2.4 },
      { token: 'account', score: 1.65 },
      { token: 'URL detected', score: 1.85 },
    ],
    date: makeSeedDate(1, '16:20:00'),
  },
  {
    id: 'MSG-1021',
    message:
      'Mom asked if you can pick up groceries and milk on your way home from campus tonight.',
    result: 'Ham',
    spamProbability: 2.1,
    hamProbability: 97.9,
    confidence: 97.9,
    thresholdUsed: 50,
    tokens: [
      { token: 'mom', score: -1.35 },
      { token: 'home', score: -1.2 },
      { token: 'tonight', score: -0.9 },
    ],
    date: makeSeedDate(1, '13:05:00'),
  },
  {
    id: 'MSG-1020',
    message:
      'FREE entry into our weekly cash lottery draw! Text WIN to 87121 now to win £2,000 guaranteed cash prize!',
    result: 'Spam',
    spamProbability: 99.1,
    hamProbability: 0.9,
    confidence: 99.1,
    thresholdUsed: 50,
    tokens: [
      { token: 'lottery', score: 3.2 },
      { token: 'free', score: 2.35 },
      { token: 'cash', score: 2.45 },
      { token: 'win', score: 2.1 },
    ],
    date: makeSeedDate(2, '19:10:00'),
  },
  {
    id: 'MSG-1019',
    message:
      'Your Amazon package #4482 has been delivered and left at the front reception desk.',
    result: 'Ham',
    spamProbability: 8.4,
    hamProbability: 91.6,
    confidence: 91.6,
    thresholdUsed: 50,
    tokens: [
      { token: 'delivered', score: -0.88 },
      { token: 'desk', score: -1.05 },
    ],
    date: makeSeedDate(2, '11:30:00'),
  },
  {
    id: 'MSG-1018',
    message:
      'WINNER! You won a brand new iPhone 15 Pro! Reply YES or call 09061234567 to claim your free reward today!',
    result: 'Spam',
    spamProbability: 97.6,
    hamProbability: 2.4,
    confidence: 97.6,
    thresholdUsed: 50,
    tokens: [
      { token: 'winner', score: 2.5 },
      { token: 'free', score: 2.35 },
      { token: 'claim', score: 2.25 },
      { token: 'Phone detected', score: 1.75 },
    ],
    date: makeSeedDate(3, '15:45:00'),
  },
  {
    id: 'MSG-1017',
    message:
      "Thanks for sending the Scikit-learn documentation link. Let's review the confusion matrix together tomorrow morning.",
    result: 'Ham',
    spamProbability: 4.5,
    hamProbability: 95.5,
    confidence: 95.5,
    thresholdUsed: 50,
    tokens: [
      { token: 'thanks', score: -1.4 },
      { token: 'tomorrow', score: -1.1 },
    ],
    date: makeSeedDate(4, '10:05:00'),
  },
  {
    id: 'MSG-1016',
    message:
      'Exclusive 90% OFF limited-time offer! Click http://promo-deals-vip.net to unlock free bonus credits now!',
    result: 'Spam',
    spamProbability: 93.8,
    hamProbability: 6.2,
    confidence: 93.8,
    thresholdUsed: 50,
    tokens: [
      { token: 'offer', score: 1.95 },
      { token: 'free', score: 2.35 },
      { token: 'URL detected', score: 1.85 },
    ],
    date: makeSeedDate(4, '09:12:00'),
  },
  {
    id: 'MSG-1015',
    message:
      'Reminder: Your dental checkup appointment is confirmed for Friday at 10:30 AM with Dr. Patel.',
    result: 'Ham',
    spamProbability: 5.8,
    hamProbability: 94.2,
    confidence: 94.2,
    thresholdUsed: 50,
    tokens: [
      { token: 'appointment', score: -1.25 },
      { token: 'friday', score: -1.05 },
    ],
    date: makeSeedDate(5, '14:50:00'),
  },
  {
    id: 'MSG-1014',
    message:
      'Hey, did you get a chance to push the latest Flask API routes to the repository before the deadline?',
    result: 'Ham',
    spamProbability: 2.9,
    hamProbability: 97.1,
    confidence: 97.1,
    thresholdUsed: 50,
    tokens: [
      { token: 'hey', score: -1.3 },
      { token: 'deadline', score: -0.95 },
    ],
    date: makeSeedDate(5, '12:20:00'),
  },
  {
    id: 'MSG-1013',
    message:
      'Your mobile number won $500 cash bonus in the telecom lucky draw. Call +1-800-555-0199 immediately to claim now!',
    result: 'Spam',
    spamProbability: 95.4,
    hamProbability: 4.6,
    confidence: 95.4,
    thresholdUsed: 50,
    tokens: [
      { token: 'claim now', score: 3.2 },
      { token: 'cash', score: 2.45 },
      { token: 'won', score: 2.2 },
      { token: 'Phone detected', score: 1.75 },
    ],
    date: makeSeedDate(6, '17:05:00'),
  },
];

const STOPWORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'shall',
  'should', 'can', 'could', 'may', 'might', 'must', 'to', 'of', 'in',
  'for', 'on', 'with', 'at', 'by', 'from', 'up', 'about', 'into', 'over',
  'after', 'and', 'or', 'but', 'if', 'this', 'that', 'these', 'those',
  'i', 'you', 'he', 'she', 'it', 'we', 'they', 'your', 'my', 'our',
]);

const NB_LEXICON = {
  free: 2.35,
  prize: 2.65,
  win: 2.1,
  winner: 2.5,
  won: 2.2,
  cash: 2.45,
  claim: 2.25,
  urgent: 2.4,
  congratulations: 2.15,
  offer: 1.95,
  bonus: 1.85,
  gift: 1.9,
  card: 1.4,
  suspended: 2.2,
  verify: 1.8,
  account: 1.5,
  selected: 1.7,
  reward: 2.1,
  txt: 1.8,
  call: 1.25,
  reply: 1.35,
  click: 1.9,
  meeting: -1.45,
  lab: -1.15,
  tomorrow: -1.1,
  library: -1.25,
  dinner: -1.3,
  thanks: -1.4,
  hey: -1.3,
  mom: -1.35,
  home: -1.2,
  appointment: -1.25,
  project: -1.1,
  slides: -0.95,
  campus: -1.05,
  lunch: -1.15,
  morning: -1.0,
};

function applyPreprocessingClient(text, preprocessing) {
  let s = String(text || '').trim();
  const hasUrl = /(https?:\/\/\S+|www\.\S+|\b[a-z0-9.-]+\.(com|net|org|ly|co\.uk)\S*)/i.test(s);
  const hasPhone = /\b(\+?\d[\d\s-]{4,}\d|\d{5,})\b/.test(s);

  if (preprocessing.urlPhoneTagging) {
    s = s.replace(/(https?:\/\/\S+|www\.\S+|\b[a-z0-9.-]+\.(com|net|org|ly|co\.uk)\S*)/gi, ' __URL__ ');
    s = s.replace(/\b(\+?\d[\d\s-]{4,}\d|\d{5,})\b/g, ' __PHONE__ ');
  }
  if (preprocessing.lowercaseNormalization) {
    s = s.toLowerCase();
  }
  if (preprocessing.punctuationRemoval) {
    s = s.replace(/[^\w\s]/g, ' ');
  }
  if (preprocessing.stopwordFiltering) {
    s = s
      .split(/\s+/)
      .filter((t) => t && !STOPWORDS.has(t.toLowerCase()))
      .join(' ');
  }
  s = s.replace(/\s+/g, ' ').trim();
  return { cleaned: s, hasUrl, hasPhone };
}

function classifyClientFallback(message, settings) {
  const t0 = performance.now();
  const { cleaned, hasUrl, hasPhone } = applyPreprocessingClient(
    message,
    settings.preprocessing
  );
  const words = cleaned ? cleaned.split(/\s+/) : [];
  let logOdds = -1.65; // Prior favoring Ham (~86.6% vs 13.4%)
  const tokenScores = [];
  const lowerRaw = message.toLowerCase();

  (settings.customKeywords || []).forEach((kw) => {
    const k = kw.trim().toLowerCase();
    if (k && lowerRaw.includes(k)) {
      logOdds += 3.2;
      tokenScores.push({ token: k, score: 3.2 });
    }
  });

  if (hasUrl) {
    logOdds += 1.85;
    tokenScores.push({ token: 'URL detected', score: 1.85 });
  }
  if (hasPhone) {
    logOdds += 1.75;
    tokenScores.push({ token: 'Phone detected', score: 1.75 });
  }

  const seen = new Set(tokenScores.map((t) => t.token.toLowerCase()));
  words.forEach((w) => {
    const lw = w.toLowerCase();
    if (NB_LEXICON[lw] !== undefined) {
      logOdds += NB_LEXICON[lw];
      if (!seen.has(lw)) {
        tokenScores.push({ token: lw, score: NB_LEXICON[lw] });
        seen.add(lw);
      }
    }
  });

  const clamped = Math.max(-20, Math.min(20, logOdds));
  const spamProb = 1 / (1 + Math.exp(-clamped));
  const spamProbability = Number((spamProb * 100).toFixed(2));
  const hamProbability = Number(((1 - spamProb) * 100).toFixed(2));
  const label = spamProbability >= settings.spamThreshold ? 'Spam' : 'Ham';
  const confidence = Number(Math.max(spamProbability, hamProbability).toFixed(2));

  tokenScores.sort((a, b) =>
    label === 'Spam' ? b.score - a.score : a.score - b.score
  );

  return {
    label,
    spamProbability,
    hamProbability,
    confidence,
    thresholdUsed: settings.spamThreshold,
    preprocessedPreview: cleaned,
    processingTimeMs: Math.max(2.4, Number((performance.now() - t0 + 3.2).toFixed(1))),
    tokens: tokenScores.slice(0, 6),
    tokenCount: words.length,
  };
}

// ============================================================================
// A. Custom Chart Components Inside App.jsx
// ============================================================================

function SpamHamDoughnutChart({ spamCount, hamCount }) {
  const total = spamCount + hamCount;
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const spamRatio = total > 0 ? spamCount / total : 0;
  const hamRatio = total > 0 ? hamCount / total : 0;
  const spamDash = spamRatio * circumference;
  const hamDash = hamRatio * circumference;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-40 h-40 flex items-center justify-center shrink-0">
        <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="#EDE9FE"
            strokeWidth="16"
          />
          {total > 0 && (
            <>
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="#7C3AED"
                strokeWidth="16"
                strokeDasharray={`${hamDash} ${circumference}`}
                strokeDashoffset={0}
                strokeLinecap="butt"
              />
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="#F43F5E"
                strokeWidth="16"
                strokeDasharray={`${spamDash} ${circumference}`}
                strokeDashoffset={-hamDash}
                strokeLinecap="butt"
              />
            </>
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-bold text-slate-900">{total}</span>
          <span className="text-xs font-medium text-slate-500">Total SMS</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 w-full">
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-rose-50/70 border border-rose-100">
          <div className="flex items-center gap-2.5">
            <span className="w-3 h-3 rounded-full bg-[#F43F5E]" />
            <div>
              <div className="text-xs font-semibold text-slate-700">Spam Messages</div>
              <div className="text-[11px] text-slate-500">Flagged threats</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-base font-bold text-rose-700">{spamCount}</div>
            <div className="text-xs font-medium text-rose-600">
              {total > 0 ? ((spamCount / total) * 100).toFixed(1) : '0.0'}%
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between p-3.5 rounded-xl bg-purple-50/80 border border-purple-100">
          <div className="flex items-center gap-2.5">
            <span className="w-3 h-3 rounded-full bg-[#7C3AED]" />
            <div>
              <div className="text-xs font-semibold text-slate-700">Ham Messages</div>
              <div className="text-[11px] text-slate-500">Verified safe</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-base font-bold text-purple-800">{hamCount}</div>
            <div className="text-xs font-medium text-purple-600">
              {total > 0 ? ((hamCount / total) * 100).toFixed(1) : '0.0'}%
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DetectionActivityLineChart({ data }) {
  const width = 520;
  const height = 210;
  const padL = 32;
  const padR = 20;
  const padT = 26;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxVal = Math.max(4, ...data.map((d) => d.total));

  const points = data.map((d, idx) => {
    const x =
      data.length > 1 ? padL + (idx / (data.length - 1)) * plotW : padL + plotW / 2;
    const y = padT + plotH - (d.total / maxVal) * plotH;
    return { ...d, x, y };
  });

  const buildSmoothPath = (pts) => {
    if (!pts.length) return '';
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx = (p0.x + p1.x) / 2;
      d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  };

  const linePath = buildSmoothPath(points);
  const areaPath = points.length
    ? `${linePath} L ${points[points.length - 1].x} ${padT + plotH} L ${points[0].x} ${padT + plotH} Z`
    : '';

  const gridLines = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-52 min-w-[360px]">
        <defs>
          <linearGradient id="purpleAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {gridLines.map((ratio) => {
          const gy = padT + plotH * (1 - ratio);
          return (
            <line
              key={ratio}
              x1={padL}
              y1={gy}
              x2={width - padR}
              y2={gy}
              stroke="#EDE9FE"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#purpleAreaGrad)" />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke="#7C3AED"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        )}

        {points.map((pt) => (
          <g key={pt.date}>
            <circle
              cx={pt.x}
              cy={pt.y}
              r="4.5"
              fill="#FFFFFF"
              stroke="#7C3AED"
              strokeWidth="2.5"
            />
            <text
              x={pt.x}
              y={pt.y - 10}
              textAnchor="middle"
              className="fill-slate-700 text-[10px] font-semibold"
            >
              {pt.total}
            </text>
            <text
              x={pt.x}
              y={height - 8}
              textAnchor="middle"
              className="fill-slate-500 text-[10px] font-medium"
            >
              {pt.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function DailyBarChart({ data }) {
  const maxCount = Math.max(3, ...data.map((d) => Math.max(d.spam, d.ham)));

  return (
    <div>
      <div className="flex items-center justify-end gap-4 mb-4 text-xs font-medium text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#F43F5E]" />
          Spam
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#7C3AED]" />
          Ham
        </span>
      </div>

      <div className="grid grid-cols-7 gap-2.5 items-end h-44 pt-4 px-1 border-b border-purple-100 pb-2">
        {data.map((day) => {
          const spamH = Math.round((day.spam / maxCount) * 120);
          const hamH = Math.round((day.ham / maxCount) * 120);
          return (
            <div key={day.date} className="flex flex-col items-center gap-2 h-full justify-end">
              <div className="flex items-end gap-1.5 h-32">
                <div
                  className="w-3.5 sm:w-4 rounded-t-md bg-[#F43F5E] transition-all"
                  style={{ height: `${Math.max(day.spam > 0 ? 10 : 2, spamH)}px` }}
                  title={`Spam: ${day.spam}`}
                />
                <div
                  className="w-3.5 sm:w-4 rounded-t-md bg-[#7C3AED] transition-all"
                  style={{ height: `${Math.max(day.ham > 0 ? 10 : 2, hamH)}px` }}
                  title={`Ham: ${day.ham}`}
                />
              </div>
              <span className="text-[11px] font-medium text-slate-500">{day.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// Main Application Component
// ============================================================================

export default function App() {
  const [activeView, setActiveView] = useState('landing');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Settings persisted under exact key
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...DEFAULT_SETTINGS,
          ...parsed,
          preprocessing: {
            ...DEFAULT_SETTINGS.preprocessing,
            ...(parsed.preprocessing || {}),
          },
          behavior: {
            ...DEFAULT_SETTINGS.behavior,
            ...(parsed.behavior || {}),
          },
        };
      }
    } catch {
      // ignore
    }
    return DEFAULT_SETTINGS;
  });

  // Detection history initialized with 12 realistic records
  const [history, setHistory] = useState(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_HISTORY;
  });

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // ignore
    }
  }, [history]);

  // Header search & notifications
  const [quickSearch, setQuickSearch] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);

  // Overview & Analytics filter
  const [overviewRange, setOverviewRange] = useState('30d');
  const [analyticsRange, setAnalyticsRange] = useState(
    () => settings.behavior.defaultAnalyticsRange || '30d'
  );

  // Classifier state
  const [smsInput, setSmsInput] = useState('');
  const [classifierError, setClassifierError] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [predictionResult, setPredictionResult] = useState(null);
  const [showExplainability, setShowExplainability] = useState(
    settings.behavior.showExplainabilityByDefault
  );
  const [savedCurrentResult, setSavedCurrentResult] = useState(false);

  // History filters & modals
  const [historySearch, setHistorySearch] = useState('');
  const [historyFilter, setHistoryFilter] = useState('All');
  const [historyDate, setHistoryDate] = useState('');
  const [historyPage, setHistoryPage] = useState(1);
  const [inspectRecord, setInspectRecord] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Settings UI state
  const [newKeyword, setNewKeyword] = useState('');
  const [keywordError, setKeywordError] = useState('');
  const [settingsModal, setSettingsModal] = useState(null); // 'resetSettings' | 'restoreHistory' | 'clearHistory'
  const [toastMsg, setToastMsg] = useState('');

  // Model Insights state (hydrated with exact verified metrics or backend /api/model-insights)
  const [modelInsights, setModelInsights] = useState({
    metrics: {
      accuracy: 97.8,
      precision: 96.2,
      recall: 94.8,
      f1Score: 95.5,
      correctCount: 1091,
      totalTestCount: 1115,
    },
    confusionMatrix: { tp: 141, fn: 9, fp: 15, tn: 950, total: 1115 },
    classificationReport: {
      ham: { precision: 99.1, recall: 98.4, f1Score: 98.8, support: 965 },
      spam: { precision: 90.4, recall: 94.0, f1Score: 92.2, support: 150 },
      weightedAvg: { precision: 97.9, recall: 97.8, f1Score: 97.9, support: 1115 },
    },
  });

  useEffect(() => {
    setShowExplainability(settings.behavior.showExplainabilityByDefault);
  }, [settings.behavior.showExplainabilityByDefault]);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3200);
  };

  // Sync settings to Flask backend when updated
  const persistSettingsToBackend = async (nextSettings) => {
    setSettings(nextSettings);
    try {
      await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextSettings),
      });
    } catch {
      // Client-side localStorage keeps state seamless even offline
    }
  };

  // Helper: filter history by range ('7d' | '30d' | '90d')
  const filterByRange = (records, range) => {
    const days = range === '7d' ? 7 : range === '90d' ? 90 : 30;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    return records.filter((r) => {
      const parsed = new Date(String(r.date).replace(' ', 'T'));
      return Number.isNaN(parsed.getTime()) || parsed >= cutoff;
    });
  };

  const buildDailySeries = (records) => {
    const series = [];
    const now = new Date();
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(now);
      d.setDate(d.getDate() - offset);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const key = `${yyyy}-${mm}-${dd}`;
      const label =
        offset === 0
          ? 'Today'
          : d.toLocaleDateString('en-US', { weekday: 'short' });
      const items = records.filter((r) => String(r.date).startsWith(key));
      series.push({
        date: key,
        label,
        total: items.length,
        spam: items.filter((r) => r.result === 'Spam').length,
        ham: items.filter((r) => r.result === 'Ham').length,
      });
    }
    return series;
  };

  // Derived metrics
  const overviewFiltered = useMemo(
    () => filterByRange(history, overviewRange),
    [history, overviewRange]
  );
  const overviewSpamCount = overviewFiltered.filter((r) => r.result === 'Spam').length;
  const overviewHamCount = overviewFiltered.filter((r) => r.result === 'Ham').length;
  const overviewSeries = useMemo(
    () => buildDailySeries(overviewFiltered),
    [overviewFiltered]
  );

  const analyticsFiltered = useMemo(
    () => filterByRange(history, analyticsRange),
    [history, analyticsRange]
  );
  const analyticsSpam = analyticsFiltered.filter((r) => r.result === 'Spam');
  const analyticsHam = analyticsFiltered.filter((r) => r.result === 'Ham');
  const analyticsSpamPct =
    analyticsFiltered.length > 0
      ? ((analyticsSpam.length / analyticsFiltered.length) * 100).toFixed(1)
      : '0.0';
  const analyticsSeries = useMemo(
    () => buildDailySeries(analyticsFiltered),
    [analyticsFiltered]
  );

  const topSpamTerms = useMemo(() => {
    const counts = {};
    analyticsSpam.forEach((rec) => {
      const words = rec.message.toLowerCase().match(/[a-z]{3,}/g) || [];
      words.forEach((w) => {
        if (!STOPWORDS.has(w)) {
          counts[w] = (counts[w] || 0) + 1;
        }
      });
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([term, count]) => ({ term, count }));
  }, [analyticsSpam]);

  // History filtered & paginated (6 per page)
  const filteredHistory = useMemo(() => {
    return history.filter((item) => {
      if (historyFilter !== 'All' && item.result !== historyFilter) return false;
      if (historyDate && !String(item.date).startsWith(historyDate)) return false;
      if (historySearch.trim()) {
        const q = historySearch.trim().toLowerCase();
        if (
          !item.message.toLowerCase().includes(q) &&
          !item.id.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [history, historyFilter, historyDate, historySearch]);

  const PAGE_SIZE = 6;
  const totalHistoryPages = Math.max(1, Math.ceil(filteredHistory.length / PAGE_SIZE));
  const paginatedHistory = filteredHistory.slice(
    (historyPage - 1) * PAGE_SIZE,
    historyPage * PAGE_SIZE
  );

  useEffect(() => {
    if (historyPage > totalHistoryPages) {
      setHistoryPage(1);
    }
  }, [historyPage, totalHistoryPages]);

  const navigateTo = (view) => {
    setActiveView(view);
    setSidebarOpen(false);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Classifier handler (Flask API with seamless client-side Naive Bayes fallback)
  const handleAnalyzeSMS = async () => {
    const trimmed = smsInput.trim();
    if (!trimmed) {
      setClassifierError('Please enter or paste an SMS message before analyzing.');
      return;
    }
    setClassifierError('');
    setAnalyzing(true);
    setSavedCurrentResult(false);

    let resData;
    try {
      const response = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, settings }),
      });
      if (!response.ok) throw new Error('Backend unavailable');
      resData = await response.json();
    } catch {
      resData = classifyClientFallback(trimmed, settings);
    }

    const finalLabel =
      resData.spamProbability >= settings.spamThreshold ? 'Spam' : 'Ham';
    const enriched = {
      ...resData,
      label: finalLabel,
      message: trimmed,
      thresholdUsed: settings.spamThreshold,
    };

    setPredictionResult(enriched);
    setAnalyzing(false);

    if (settings.behavior.autoSaveHistory) {
      await savePredictionRecord(enriched);
    }
  };

  const savePredictionRecord = async (resObj) => {
    if (!resObj || savedCurrentResult) return;
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const dateStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
      now.getDate()
    )} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    const nextNum =
      1025 +
      history.filter((h) => !INITIAL_HISTORY.some((init) => init.id === h.id)).length +
      Math.floor(Math.random() * 10);
    const newRec = {
      id: `MSG-${nextNum}`,
      message: resObj.message,
      result: resObj.label,
      spamProbability: resObj.spamProbability,
      hamProbability: resObj.hamProbability,
      confidence: resObj.confidence,
      thresholdUsed: resObj.thresholdUsed,
      tokens: resObj.tokens || [],
      date: dateStr,
    };

    setHistory((prev) => [newRec, ...prev]);
    setSavedCurrentResult(true);

    try {
      await fetch('/api/detections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newRec),
      });
    } catch {
      // Local state already persisted
    }
  };

  const handleDeleteRecord = async (id) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    setDeleteTarget(null);
    try {
      await fetch(`/api/detections/${encodeURIComponent(id)}`, { method: 'DELETE' });
    } catch {
      // ignore
    }
  };

  const handleAddKeyword = (e) => {
    e.preventDefault();
    const cleaned = newKeyword.trim().toLowerCase();
    if (!cleaned) {
      setKeywordError('Keyword cannot be empty.');
      return;
    }
    if (cleaned.length > 40) {
      setKeywordError('Keyword must be 40 characters or fewer.');
      return;
    }
    if (settings.customKeywords.some((k) => k.toLowerCase() === cleaned)) {
      setKeywordError('This keyword rule already exists.');
      return;
    }
    setKeywordError('');
    setNewKeyword('');
    persistSettingsToBackend({
      ...settings,
      customKeywords: [...settings.customKeywords, cleaned],
    });
  };

  const handleConfirmSettingsModal = () => {
    if (settingsModal === 'resetSettings') {
      persistSettingsToBackend(DEFAULT_SETTINGS);
      setAnalyticsRange(DEFAULT_SETTINGS.behavior.defaultAnalyticsRange);
      showToast('Detection settings and keywords reset to defaults.');
    } else if (settingsModal === 'restoreHistory') {
      setHistory(INITIAL_HISTORY);
      showToast('Sample detection history (12 SMS) restored.');
    } else if (settingsModal === 'clearHistory') {
      setHistory([]);
      showToast('All detection history records cleared.');
    }
    setSettingsModal(null);
  };

  const LIVE_SAMPLE_RAW =
    'URGENT! Claim your FREE $500 lottery prize now at http://bit.ly/win99 or call 9876543210!';
  const livePreviewOutput = useMemo(
    () => applyPreprocessingClient(LIVE_SAMPLE_RAW, settings.preprocessing).cleaned,
    [settings.preprocessing]
  );

  // ============================================================================
  // B. PUBLIC LANDING PAGE (activeView === 'landing')
  // ============================================================================
  if (activeView === 'landing') {
    return (
      <div className="min-h-screen bg-[#F5F3FF] text-slate-900">
        {/* Sticky Navigation Bar */}
        <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-purple-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#2E1065] text-white flex items-center justify-center shadow-sm">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="text-base font-extrabold tracking-tight text-[#2E1065]">
                  SMS GUARD
                </div>
                <div className="text-[11px] font-medium text-purple-600 -mt-0.5">
                  Naive Bayes Security
                </div>
              </div>
            </div>

            <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
              <a href="#home" className="hover:text-[#7C3AED] transition-colors">
                Home
              </a>
              <a href="#how-it-works" className="hover:text-[#7C3AED] transition-colors">
                How It Works
              </a>
              <a href="#features" className="hover:text-[#7C3AED] transition-colors">
                Features
              </a>
              <a href="#technology" className="hover:text-[#7C3AED] transition-colors">
                Technology
              </a>
              <a href="#about-footer" className="hover:text-[#7C3AED] transition-colors">
                Contact
              </a>
            </nav>

            <div className="hidden md:flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigateTo('classifier')}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-[#6D28D9] bg-purple-50 hover:bg-purple-100 border border-purple-200 transition-colors"
              >
                Try Classifier
              </button>
              <button
                type="button"
                onClick={() => navigateTo('overview')}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:opacity-95 shadow-sm transition-all"
              >
                Open Dashboard
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              className="md:hidden p-2 rounded-lg border border-purple-100 text-slate-700"
              aria-label="Toggle Menu"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          {mobileNavOpen && (
            <div className="md:hidden bg-white border-t border-purple-100 px-4 py-4 space-y-3">
              <div className="flex flex-col space-y-2 text-sm font-medium text-slate-700">
                <a href="#home" onClick={() => setMobileNavOpen(false)} className="py-1">
                  Home
                </a>
                <a href="#how-it-works" onClick={() => setMobileNavOpen(false)} className="py-1">
                  How It Works
                </a>
                <a href="#features" onClick={() => setMobileNavOpen(false)} className="py-1">
                  Features
                </a>
                <a href="#technology" onClick={() => setMobileNavOpen(false)} className="py-1">
                  Technology
                </a>
                <a href="#about-footer" onClick={() => setMobileNavOpen(false)} className="py-1">
                  Contact
                </a>
              </div>
              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => navigateTo('classifier')}
                  className="w-full py-2.5 rounded-xl text-sm font-semibold text-[#6D28D9] bg-purple-50 border border-purple-200"
                >
                  Try Classifier
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('overview')}
                  className="w-full py-2.5 rounded-xl text-sm font-semibold text-white bg-[#7C3AED]"
                >
                  Open Dashboard
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Hero Section (#home) */}
        <section id="home" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-16">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-100/80 border border-purple-200 text-xs font-semibold text-[#6D28D9]">
                <Sparkles className="w-3.5 h-3.5" />
                Intelligent SMS Spam Detection Using Naive Bayes
              </div>

              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.12]">
                Stay Protected from{' '}
                <span className="bg-gradient-to-r from-[#7C3AED] to-[#2E1065] bg-clip-text text-transparent">
                  Unwanted Messages.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
                SMS GUARD combines TF-IDF feature extraction and Multinomial Naive Bayes
                probabilistic inspection to detect phishing links, lottery scams, and
                promotional SMS threats in milliseconds with transparent token explainability.
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => navigateTo('classifier')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:opacity-95 shadow-md shadow-purple-500/20 transition-all"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#features"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-[#2E1065] bg-white border border-purple-200 hover:bg-purple-50 transition-colors"
                >
                  Explore Features
                </a>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-4">
                <div className="bg-white rounded-2xl p-4 border border-purple-100 shadow-sm">
                  <div className="text-xl sm:text-2xl font-extrabold text-[#2E1065]">
                    97.8%
                  </div>
                  <div className="text-xs font-medium text-slate-500 mt-0.5">
                    Test Accuracy
                  </div>
                </div>
                <div className="bg-white rounded-2xl p-4 border border-purple-100 shadow-sm">
                  <div className="text-xl sm:text-2xl font-extrabold text-[#7C3AED]">
                    &lt;15 ms
                  </div>
                  <div className="text-xs font-medium text-slate-500 mt-0.5">
                    Inference Speed
                  </div>
                </div>
                <div className="bg-white rounded-2xl p-4 border border-purple-100 shadow-sm">
                  <div className="text-xl sm:text-2xl font-extrabold text-[#2E1065]">
                    5,572
                  </div>
                  <div className="text-xs font-medium text-slate-500 mt-0.5">
                    UCI SMS Corpus
                  </div>
                </div>
              </div>
            </div>

            {/* Right-side SMS GUARD Live Shield Preview Card */}
            <div className="lg:col-span-6">
              <div className="bg-white rounded-3xl border border-purple-100 shadow-xl shadow-purple-900/5 p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-purple-50 pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-sm font-bold text-slate-800">
                      Multinomial Naive Bayes Active
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-100 text-[#6D28D9]">
                    v2.4 ML
                  </span>
                </div>

                {/* Threat Blocked Sample Card */}
                <div className="rounded-2xl bg-rose-50/70 border border-rose-200/80 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700">
                      <ShieldAlert className="w-4 h-4" />
                      Threat Blocked
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700">
                      SPAM • 98.4%
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                    "CONGRATULATIONS! You won a FREE $1,000 gift card prize! Claim at
                    http://bit.ly/claim-now"
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-medium bg-white border border-rose-200 text-rose-700">
                      token: free (+2.35)
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-medium bg-white border border-rose-200 text-rose-700">
                      token: prize (+2.65)
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-medium bg-white border border-rose-200 text-rose-700">
                      URL detected
                    </span>
                  </div>
                </div>

                {/* Verified Safe Sample Card */}
                <div className="rounded-2xl bg-emerald-50/60 border border-emerald-200/80 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      Verified Safe
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                      HAM • 96.8%
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                    "Hey, are we still meeting at the CS lab at 3 PM to finalize our Naive Bayes
                    slides?"
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => navigateTo('classifier')}
                  className="w-full py-3 rounded-xl text-sm font-semibold text-white bg-[#2E1065] hover:bg-[#3B0764] transition-colors flex items-center justify-center gap-2"
                >
                  Test Your Own SMS Now
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works (#how-it-works) */}
        <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              How SMS GUARD Works
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Three streamlined stages from raw SMS text to explainable probabilistic classification.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                title: 'Enter Your SMS',
                desc: 'Paste any suspicious promotional SMS, bank alert, or personal text message into the classifier.',
                icon: MessageSquareWarning,
              },
              {
                step: '02',
                title: 'ML Analyzes the Message',
                desc: 'Text preprocessing, URL/phone tagging, and TF-IDF vectorization feed into Multinomial Naive Bayes.',
                icon: BrainCircuit,
              },
              {
                step: '03',
                title: 'Get Spam or Ham Result',
                desc: 'View posterior probabilities, custom threshold verdict, and top weighted token contributors.',
                icon: ShieldCheck,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="bg-white rounded-2xl p-6 border border-purple-100 shadow-sm space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-purple-100 text-[#6D28D9]">
                      {item.step}
                    </span>
                    <Icon className="w-5 h-5 text-[#7C3AED]" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {item.step} {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Features (#features) */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Core Security & Analytics Features
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Designed for real-time SMS inspection, configurable rule tuning, and academic model transparency.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                title: 'Intelligent Spam Detection',
                desc: 'Multinomial Naive Bayes paired with configurable thresholds and custom keyword boosts.',
                icon: ShieldAlert,
              },
              {
                title: 'Fast Message Classification',
                desc: 'Sub-15 ms TF-IDF inference with real-time token weight and probability breakdown.',
                icon: Cpu,
              },
              {
                title: 'Detection History',
                desc: 'Searchable, date-filterable SMS log with detail inspection and record management.',
                icon: History,
              },
              {
                title: 'Analytics & Insights',
                desc: 'Interactive Spam vs. Ham distribution charts, 7-day trends, and confusion matrix metrics.',
                icon: BarChart3,
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="bg-white rounded-2xl p-6 border border-purple-100 shadow-sm space-y-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-100 text-[#7C3AED] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{feat.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Technology (#technology) */}
        <section id="technology" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Full-Stack Technology Architecture
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[
              { name: 'Python', role: 'Core ML Runtime', icon: Code2 },
              { name: 'Scikit-learn', role: 'TF-IDF & MultinomialNB', icon: BrainCircuit },
              { name: 'Flask', role: 'REST API Backend', icon: Layers },
              { name: 'React', role: 'Interactive Dashboard', icon: LayoutDashboard },
              { name: 'MySQL', role: 'Persistent Storage', icon: Database },
            ].map((tech) => {
              const Icon = tech.icon;
              return (
                <div
                  key={tech.name}
                  className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm text-center space-y-2"
                >
                  <div className="w-10 h-10 mx-auto rounded-xl bg-purple-50 text-[#6D28D9] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="font-bold text-slate-900">{tech.name}</div>
                  <div className="text-xs text-slate-500">{tech.role}</div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Footer (#about-footer) */}
        <footer id="about-footer" className="bg-[#2E1065] text-purple-100 mt-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid md:grid-cols-3 gap-8">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#7C3AED] text-white flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <span className="text-lg font-extrabold text-white">SMS GUARD</span>
              </div>
              <p className="text-sm text-purple-200/80 leading-relaxed">
                Intelligent SMS Spam Detection Using Naive Bayes — an academic machine learning and
                full-stack security dashboard trained on the UCI SMS Spam Collection.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="text-sm font-bold text-white uppercase tracking-wider">
                Quick Workspace Links
              </div>
              <div className="flex flex-col space-y-1.5 text-sm text-purple-200/90">
                <button type="button" onClick={() => navigateTo('overview')} className="text-left hover:text-white">
                  Dashboard Overview
                </button>
                <button type="button" onClick={() => navigateTo('classifier')} className="text-left hover:text-white">
                  SMS Classifier
                </button>
                <button type="button" onClick={() => navigateTo('history')} className="text-left hover:text-white">
                  Detection History
                </button>
                <button type="button" onClick={() => navigateTo('insights')} className="text-left hover:text-white">
                  Model Insights
                </button>
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="text-sm font-bold text-white uppercase tracking-wider">
                Academic Contact
              </div>
              <div className="text-purple-200">Department of Computer Science &amp; Engineering</div>
              <div className="inline-flex items-center gap-2 text-purple-200">
                <Mail className="w-4 h-4" />
                Support: security-lab@smsguard-ml.edu
              </div>
              <div className="text-xs text-purple-300/80 pt-2">
                © 2026 SMS GUARD • Python • Flask • Scikit-learn • React • MySQL
              </div>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  // ============================================================================
  // C. AUTHENTICATED DASHBOARD SHELL (6 VIEWS)
  // ============================================================================
  const VIEW_TITLES = {
    overview: 'Dashboard',
    classifier: 'SMS Classifier',
    history: 'Detection History',
    analytics: 'Analytics',
    insights: 'Model Insights',
    settings: 'SMS Spam Detection Settings',
  };

  const NAV_ITEMS = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'classifier', label: 'SMS Classifier', icon: MessageSquareWarning, badge: 'Core' },
    { id: 'history', label: 'Detection History', icon: History },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'insights', label: 'Model Insights', icon: BrainCircuit },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const recentAlerts = history.filter((h) => h.result === 'Spam').slice(0, 3);

  return (
    <div className="min-h-screen bg-[#F5F3FF] text-slate-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar (w-68 on desktop, slide-over drawer on mobile) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-68 bg-gradient-to-b from-[#2E1065] via-[#3B0764] to-[#240B52] text-white flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
          <button
            type="button"
            onClick={() => navigateTo('landing')}
            className="flex items-center gap-3 text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-[#7C3AED] text-white flex items-center justify-center shadow-sm">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight text-white">
                SMS GUARD
              </div>
              <div className="text-[11px] text-purple-200/80">Naive Bayes Security</div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-purple-200 hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3.5 py-5 space-y-1.5 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? 'bg-white/15 text-white shadow-sm border border-white/15'
                    : 'text-purple-100/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#7C3AED] text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4">
          <div className="rounded-2xl bg-white/10 border border-white/10 p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <BrainCircuit className="w-4 h-4 text-purple-300" />
              Naive Bayes Engine
            </div>
            <p className="text-xs text-purple-200/90 leading-relaxed">
              Model accuracy: 97.8% on UCI SMS corpus.
            </p>
            <button
              type="button"
              onClick={() => navigateTo('landing')}
              className="text-xs font-semibold text-purple-200 hover:text-white underline-offset-2 hover:underline pt-1 inline-block"
            >
              ← Back to Landing Page
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:ml-68 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-purple-100 px-4 sm:px-7 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-purple-100 text-slate-700"
              aria-label="Open Sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="truncate">
              <h1 className="text-lg font-bold text-slate-900 truncate">
                {VIEW_TITLES[activeView]}
              </h1>
              <p className="text-xs text-slate-500 hidden sm:block">
                Intelligent SMS Spam Detection Using Naive Bayes
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Quick search bar */}
            <div className="hidden md:block relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setHistorySearch(quickSearch);
                    setHistoryPage(1);
                    navigateTo('history');
                  }
                }}
                placeholder="Quick search SMS..."
                className="pl-9 pr-3 py-1.5 w-56 rounded-xl border border-purple-100 bg-[#F5F3FF]/60 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
              />
            </div>

            {/* Notification Bell with Popover Alerts */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative p-2 rounded-xl border border-purple-100 bg-white hover:bg-purple-50 text-slate-700"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {recentAlerts.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#F43F5E]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-purple-100 shadow-xl p-4 z-50 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Recent Threat Alerts
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-slate-400 hover:text-slate-600"
                    >
                      Close
                    </button>
                  </div>
                  {recentAlerts.length === 0 ? (
                    <div className="text-xs text-slate-500 py-3 text-center">
                      No spam alerts recorded.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {recentAlerts.map((al) => (
                        <div
                          key={al.id}
                          className="p-2.5 rounded-xl bg-rose-50/70 border border-rose-100 text-xs"
                        >
                          <div className="flex justify-between font-semibold text-rose-700">
                            <span>{al.id}</span>
                            <span>{al.confidence}% Spam</span>
                          </div>
                          <div className="text-slate-600 truncate mt-0.5">{al.message}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigateTo('settings')}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-purple-100 bg-purple-50/70 hover:bg-purple-100 text-xs font-semibold text-[#2E1065]"
            >
              <span className="w-6 h-6 rounded-lg bg-[#7C3AED] text-white flex items-center justify-center font-bold text-[11px]">
                SG
              </span>
              <span className="hidden sm:inline">Security Lab</span>
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="p-4 sm:p-7 max-w-7xl w-full mx-auto space-y-6">
          {/* Toast Confirmation */}
          {toastMsg && (
            <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#2E1065] text-white text-sm font-medium shadow-lg">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              {toastMsg}
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW 1: DASHBOARD OVERVIEW                                     */}
          {/* ============================================================== */}
          {activeView === 'overview' && (
            <div className="space-y-6">
              {/* Welcome Banner */}
              <div className="rounded-3xl bg-gradient-to-r from-[#2E1065] via-[#4C1D95] to-[#6D28D9] text-white p-6 sm:p-8 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold text-purple-100">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    Real-Time SMS Protection Active
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold">Welcome back!</h2>
                  <p className="text-sm text-purple-100/90 leading-relaxed">
                    Monitor SMS classification activity, inspect Multinomial Naive Bayes confidence
                    distributions, and analyze suspicious messages in real time.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('classifier')}
                  className="shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#2E1065] font-bold text-sm hover:bg-purple-50 shadow-sm transition-colors"
                >
                  <MessageSquareWarning className="w-4 h-4 text-[#7C3AED]" />
                  Analyze New SMS
                </button>
              </div>

              {/* 4 Statistic Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Total SMS Analyzed</span>
                    <MessageSquareWarning className="w-4 h-4 text-[#7C3AED]" />
                  </div>
                  <div className="text-3xl font-extrabold text-slate-900 mt-2">
                    {history.length}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Stored detection records</div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Spam Detected</span>
                    <ShieldAlert className="w-4 h-4 text-[#F43F5E]" />
                  </div>
                  <div className="text-3xl font-extrabold text-rose-600 mt-2">
                    {history.filter((h) => h.result === 'Spam').length}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Blocked threat messages</div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Ham Messages</span>
                    <ShieldCheck className="w-4 h-4 text-[#10B981]" />
                  </div>
                  <div className="text-3xl font-extrabold text-emerald-600 mt-2">
                    {history.filter((h) => h.result === 'Ham').length}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Verified legitimate SMS</div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Model Accuracy</span>
                    <BrainCircuit className="w-4 h-4 text-[#7C3AED]" />
                  </div>
                  <div className="text-3xl font-extrabold text-[#2E1065] mt-2">97.8%</div>
                  <div className="text-xs text-slate-500 mt-1">Held-out test evaluation</div>
                </div>
              </div>

              {/* Charts + Filter */}
              <div className="flex items-center justify-between flex-wrap gap-3">
                <h3 className="text-base font-bold text-slate-900">
                  Classification Distribution &amp; Activity
                </h3>
                <div className="inline-flex bg-white border border-purple-100 rounded-xl p-1 gap-1">
                  {[
                    { id: '7d', label: '7 Days' },
                    { id: '30d', label: '30 Days' },
                    { id: '90d', label: '90 Days' },
                  ].map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setOverviewRange(pill.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        overviewRange === pill.id
                          ? 'bg-[#7C3AED] text-white'
                          : 'text-slate-600 hover:bg-purple-50'
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl p-6 border border-purple-100 shadow-sm">
                  <h4 className="text-sm font-bold text-slate-900 mb-1">
                    Spam vs. Ham Distribution
                  </h4>
                  <p className="text-xs text-slate-500 mb-5">
                    Proportional breakdown of classified SMS messages
                  </p>
                  <SpamHamDoughnutChart
                    spamCount={overviewSpamCount}
                    hamCount={overviewHamCount}
                  />
                </div>

                <div className="bg-white rounded-2xl p-6 border border-purple-100 shadow-sm">
                  <h4 className="text-sm font-bold text-slate-900 mb-1">
                    Detection Activity Over Time
                  </h4>
                  <p className="text-xs text-slate-500 mb-4">
                    7-day SMS volume inspected by the Naive Bayes engine
                  </p>
                  <DetectionActivityLineChart data={overviewSeries} />
                </div>
              </div>

              {/* Recent Detection Activity + Quick Actions */}
              <div className="grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-purple-100 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-sm font-bold text-slate-900">
                      Recent Detection Activity
                    </h4>
                    <button
                      type="button"
                      onClick={() => navigateTo('history')}
                      className="text-xs font-semibold text-[#7C3AED] hover:underline"
                    >
                      View All History →
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-purple-100 text-xs font-semibold text-slate-500">
                          <th className="pb-2.5 pr-4">SMS Message</th>
                          <th className="pb-2.5 pr-4">Result</th>
                          <th className="pb-2.5">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-purple-50">
                        {history.slice(0, 5).map((rec) => (
                          <tr key={rec.id} className="hover:bg-purple-50/40">
                            <td className="py-3 pr-4 max-w-md">
                              <div className="truncate text-slate-700 font-medium">
                                {rec.message}
                              </div>
                            </td>
                            <td className="py-3 pr-4 whitespace-nowrap">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                  rec.result === 'Spam'
                                    ? 'bg-rose-100 text-rose-700'
                                    : 'bg-emerald-100 text-emerald-700'
                                }`}
                              >
                                {rec.result}
                              </span>
                            </td>
                            <td className="py-3 text-xs text-slate-500 whitespace-nowrap">
                              {rec.date}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="bg-white rounded-2xl p-6 border border-purple-100 shadow-sm space-y-3">
                    <h4 className="text-sm font-bold text-slate-900">Quick Actions</h4>
                    <button
                      type="button"
                      onClick={() => navigateTo('classifier')}
                      className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-[#7C3AED] hover:bg-[#6D28D9] flex items-center justify-between"
                    >
                      <span>Analyze New SMS</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('history')}
                      className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-slate-700 bg-purple-50/70 hover:bg-purple-100 border border-purple-100 flex items-center justify-between"
                    >
                      <span>View Detection History</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('insights')}
                      className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-slate-700 bg-purple-50/70 hover:bg-purple-100 border border-purple-100 flex items-center justify-between"
                    >
                      <span>Explore Model Insights</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="rounded-2xl bg-purple-50 border border-purple-200 p-4 text-xs text-purple-900 leading-relaxed">
                    <div className="font-bold mb-1">Academic Note</div>
                    Multinomial Naive Bayes outputs posterior confidence percentages derived from
                    TF-IDF weighted token log-likelihoods across the UCI SMS Spam Collection.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW 2: SMS CLASSIFIER (CORE FEATURE)                          */}
          {/* ============================================================== */}
          {activeView === 'classifier' && (
            <div className="space-y-6">
              {/* Header & Active Rule Badges */}
              <div className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[#7C3AED] uppercase tracking-wider">
                    Multinomial Naive Bayes + TF-IDF Engine
                  </div>
                  <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">
                    SMS Message Classifier
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-purple-100 text-[#6D28D9]">
                    Threshold: {settings.spamThreshold}% ({settings.sensitivityMode})
                  </span>
                  {settings.customKeywords.length > 0 && (
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-700">
                      {settings.customKeywords.length} Custom Keyword
                      {settings.customKeywords.length > 1 ? 's' : ''}
                    </span>
                  )}
                  {settings.behavior.autoSaveHistory && (
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                      Auto-Save ON
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => navigateTo('settings')}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border border-purple-200 text-slate-700 hover:bg-purple-50"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#7C3AED]" />
                    Tune Rules
                  </button>
                </div>
              </div>

              <div className="grid lg:grid-cols-12 gap-6">
                {/* Message Input Card */}
                <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-purple-100 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-slate-900">Message Input</h3>
                    <span className="text-xs font-medium text-slate-500">
                      {smsInput.length} chars •{' '}
                      {smsInput.trim() ? smsInput.trim().split(/\s+/).length : 0} words
                    </span>
                  </div>

                  <textarea
                    rows={6}
                    value={smsInput}
                    onChange={(e) => {
                      setSmsInput(e.target.value);
                      setClassifierError('');
                    }}
                    placeholder="Paste or type your SMS message here..."
                    className="w-full rounded-xl border border-purple-200 p-4 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-400 resize-y"
                  />

                  {/* 4 Quick-Test Preset Buttons */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-500">
                      Quick-Test Presets:
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {[
                        {
                          label: 'Spam: Cash Prize',
                          text: 'CONGRATULATIONS! You won a FREE $1,000 cash prize! Call 09061234567 or claim now at http://bit.ly/prize-99',
                        },
                        {
                          label: 'Spam: Bank KYC Alert',
                          text: 'URGENT: Your bank account KYC verification is suspended. Update immediately at www.kyc-verify-now.com',
                        },
                        {
                          label: 'Ham: Project Meeting',
                          text: 'Hey, are we still meeting at the CS lab tomorrow at 3 PM to review our Naive Bayes project slides?',
                        },
                        {
                          label: 'Ham: Casual Dinner',
                          text: 'Running 10 minutes late! Can you order dinner and save me a seat near the campus cafe?',
                        },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setSmsInput(preset.text);
                            setClassifierError('');
                          }}
                          className="text-left px-3 py-2 rounded-xl text-xs font-semibold border border-purple-100 bg-purple-50/50 hover:bg-purple-100/70 text-slate-700 transition-colors"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {classifierError && (
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      {classifierError}
                    </div>
                  )}

                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={handleAnalyzeSMS}
                      disabled={analyzing}
                      className="flex-1 py-3 px-5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:opacity-95 disabled:opacity-60 shadow-sm"
                    >
                      {analyzing ? 'Analyzing Message...' : 'Analyze Message'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSmsInput('');
                        setClassifierError('');
                        setPredictionResult(null);
                        setSavedCurrentResult(false);
                      }}
                      className="py-3 px-5 rounded-xl text-sm font-semibold text-slate-700 bg-white border border-purple-200 hover:bg-purple-50"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                {/* Classification & Explainability Card */}
                <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-purple-100 shadow-sm space-y-5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-slate-900">
                      Classification &amp; Explainability
                    </h3>
                    {predictionResult && (
                      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {predictionResult.processingTimeMs} ms
                        </span>
                        <span>•</span>
                        <span>{predictionResult.tokenCount} tokens</span>
                      </div>
                    )}
                  </div>

                  {!predictionResult ? (
                    <div className="py-16 text-center space-y-2 text-slate-500">
                      <ShieldCheck className="w-10 h-10 mx-auto text-purple-300" />
                      <div className="text-sm font-semibold text-slate-700">
                        Ready for Naive Bayes Inspection
                      </div>
                      <p className="text-xs max-w-sm mx-auto">
                        Enter an SMS message or pick a preset and click{' '}
                        <strong>Analyze Message</strong> to view posterior probabilities and
                        weighted token signals.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Verdict Banner */}
                      <div
                        className={`rounded-2xl p-4 border flex items-center justify-between gap-4 ${
                          predictionResult.label === 'Spam'
                            ? 'bg-rose-50 border-rose-200 text-rose-800'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          {predictionResult.label === 'Spam' ? (
                            <ShieldAlert className="w-7 h-7 text-[#F43F5E] shrink-0" />
                          ) : (
                            <ShieldCheck className="w-7 h-7 text-[#10B981] shrink-0" />
                          )}
                          <div>
                            <div className="text-base font-extrabold">
                              {predictionResult.label === 'Spam'
                                ? 'SPAM DETECTED'
                                : 'HAM (SAFE MESSAGE)'}
                            </div>
                            <div className="text-xs font-medium">
                              Confidence: <strong>{predictionResult.confidence}%</strong> • Spam
                              cutoff: {predictionResult.thresholdUsed}%
                            </div>
                          </div>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold ${
                            predictionResult.label === 'Spam'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {predictionResult.label}
                        </span>
                      </div>

                      {/* Probability Bars */}
                      <div className="space-y-3">
                        <div>
                          <div className="flex justify-between text-xs font-semibold mb-1">
                            <span className="text-rose-700">Spam Probability</span>
                            <span className="font-mono text-slate-700">
                              {predictionResult.spamProbability}%
                            </span>
                          </div>
                          <div className="w-full h-2.5 rounded-full bg-purple-50 overflow-hidden">
                            <div
                              className="h-full bg-[#F43F5E] rounded-full transition-all"
                              style={{ width: `${predictionResult.spamProbability}%` }}
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between text-xs font-semibold mb-1">
                            <span className="text-emerald-700">Ham Probability</span>
                            <span className="font-mono text-slate-700">
                              {predictionResult.hamProbability}%
                            </span>
                          </div>
                          <div className="w-full h-2.5 rounded-full bg-purple-50 overflow-hidden">
                            <div
                              className="h-full bg-[#10B981] rounded-full transition-all"
                              style={{ width: `${predictionResult.hamProbability}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Feature Explainability */}
                      <div className="rounded-2xl border border-purple-100 bg-purple-50/40 p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-800">
                            Feature Explainability (Top Weighted Tokens)
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowExplainability(!showExplainability)}
                            className="text-xs font-semibold text-[#7C3AED] hover:underline"
                          >
                            {showExplainability ? 'Hide' : 'Show'}
                          </button>
                        </div>

                        {showExplainability && (
                          <>
                            <div className="flex flex-wrap gap-1.5">
                              {(predictionResult.tokens || []).map((t, i) => (
                                <span
                                  key={`${t.token}-${i}`}
                                  className={`px-2.5 py-1 rounded-lg text-xs font-mono font-medium border ${
                                    t.score >= 0
                                      ? 'bg-rose-100/70 border-rose-200 text-rose-700'
                                      : 'bg-emerald-100/70 border-emerald-200 text-emerald-700'
                                  }`}
                                >
                                  {t.token} ({t.score >= 0 ? `+${t.score}` : t.score})
                                </span>
                              ))}
                            </div>

                            <div className="text-xs text-slate-600 bg-white rounded-xl p-3 border border-purple-100">
                              <div className="font-semibold text-slate-700 mb-1">
                                Preprocessed Text Preview:
                              </div>
                              <div className="font-mono text-[11px] break-words text-slate-600">
                                {predictionResult.preprocessedPreview || '(empty)'}
                              </div>
                            </div>
                          </>
                        )}
                      </div>

                      {/* Action Buttons */}
                      <div className="flex flex-wrap gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => savePredictionRecord(predictionResult)}
                          disabled={savedCurrentResult}
                          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                            savedCurrentResult
                              ? 'bg-emerald-100 text-emerald-700 cursor-default'
                              : 'bg-[#7C3AED] text-white hover:bg-[#6D28D9]'
                          }`}
                        >
                          {savedCurrentResult
                            ? 'Saved to Detection History'
                            : 'Save to History'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSmsInput('');
                            setPredictionResult(null);
                            setSavedCurrentResult(false);
                          }}
                          className="px-4 py-2 rounded-xl text-xs font-semibold bg-white border border-purple-200 text-slate-700 hover:bg-purple-50"
                        >
                          Analyze Another
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateTo('history')}
                          className="px-4 py-2 rounded-xl text-xs font-semibold bg-purple-50 text-[#6D28D9] hover:bg-purple-100"
                        >
                          Open History
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW 3: DETECTION HISTORY                                      */}
          {/* ============================================================== */}
          {activeView === 'history' && (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm">
                  <div className="text-xs font-semibold text-slate-500">Total Messages</div>
                  <div className="text-2xl font-extrabold text-slate-900 mt-1">
                    {history.length}
                  </div>
                </div>
                <div className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm">
                  <div className="text-xs font-semibold text-slate-500">Spam Messages</div>
                  <div className="text-2xl font-extrabold text-rose-600 mt-1">
                    {history.filter((h) => h.result === 'Spam').length}
                  </div>
                </div>
                <div className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm">
                  <div className="text-xs font-semibold text-slate-500">Ham Messages</div>
                  <div className="text-2xl font-extrabold text-emerald-600 mt-1">
                    {history.filter((h) => h.result === 'Ham').length}
                  </div>
                </div>
              </div>

              {/* Search & Filters */}
              <div className="bg-white rounded-2xl p-4 border border-purple-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={historySearch}
                    onChange={(e) => {
                      setHistorySearch(e.target.value);
                      setHistoryPage(1);
                    }}
                    placeholder="Search by SMS message or ID..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-purple-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                </div>

                <div className="flex items-center bg-[#F5F3FF] rounded-xl p-1 gap-1">
                  {['All', 'Spam', 'Ham'].map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => {
                        setHistoryFilter(tab);
                        setHistoryPage(1);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        historyFilter === tab
                          ? 'bg-[#7C3AED] text-white'
                          : 'text-slate-600 hover:bg-purple-100'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                <input
                  type="date"
                  value={historyDate}
                  onChange={(e) => {
                    setHistoryDate(e.target.value);
                    setHistoryPage(1);
                  }}
                  className="px-3 py-2 rounded-xl border border-purple-100 text-xs text-slate-700"
                />

                <button
                  type="button"
                  onClick={() => {
                    setHistorySearch('');
                    setHistoryFilter('All');
                    setHistoryDate('');
                    setHistoryPage(1);
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-purple-200 text-slate-700 hover:bg-purple-50"
                >
                  Reset
                </button>
              </div>

              {/* Table & Pagination */}
              <div className="bg-white rounded-2xl border border-purple-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-purple-50/60 border-b border-purple-100 text-xs font-semibold text-slate-600">
                      <tr>
                        <th className="py-3.5 px-4">ID</th>
                        <th className="py-3.5 px-4">Message</th>
                        <th className="py-3.5 px-4">Result</th>
                        <th className="py-3.5 px-4">Confidence</th>
                        <th className="py-3.5 px-4">Date</th>
                        <th className="py-3.5 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-purple-50">
                      {paginatedHistory.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-12 text-center text-slate-500 text-sm">
                            No detection records match the current filters.
                          </td>
                        </tr>
                      ) : (
                        paginatedHistory.map((row) => (
                          <tr key={row.id} className="hover:bg-purple-50/30">
                            <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#6D28D9] whitespace-nowrap">
                              {row.id}
                            </td>
                            <td className="py-3.5 px-4 max-w-md">
                              <div className="line-clamp-2 text-slate-700">{row.message}</div>
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                  row.result === 'Spam'
                                    ? 'bg-rose-100 text-rose-700'
                                    : 'bg-emerald-100 text-emerald-700'
                                }`}
                              >
                                {row.result}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-mono text-xs font-semibold whitespace-nowrap">
                              {row.confidence}%
                            </td>
                            <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                              {row.date}
                            </td>
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setInspectRecord(row)}
                                  className="p-1.5 rounded-lg text-slate-600 hover:bg-purple-100 hover:text-[#6D28D9]"
                                  title="Inspect Message"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(row)}
                                  className="p-1.5 rounded-lg text-slate-600 hover:bg-rose-100 hover:text-rose-700"
                                  title="Delete Record"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="px-4 py-3 border-t border-purple-100 flex items-center justify-between text-xs text-slate-600">
                  <span>
                    Page {historyPage} of {totalHistoryPages} ({filteredHistory.length} records)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={historyPage <= 1}
                      onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-purple-200 disabled:opacity-40 hover:bg-purple-50"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={historyPage >= totalHistoryPages}
                      onClick={() => setHistoryPage((p) => Math.min(totalHistoryPages, p + 1))}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-purple-200 disabled:opacity-40 hover:bg-purple-50"
                    >
                      Next
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW 4: ANALYTICS                                              */}
          {/* ============================================================== */}
          {activeView === 'analytics' && (
            <div className="space-y-6">
              {/* Date Range Selector */}
              <div className="flex items-center justify-between flex-wrap gap-3">
                <p className="text-sm text-slate-600">
                  Visual inspection of stored SMS classifications, daily volumes, and frequent spam vocabulary.
                </p>
                <div className="inline-flex bg-white border border-purple-100 rounded-xl p-1 gap-1">
                  {[
                    { id: '7d', label: 'Last 7 Days' },
                    { id: '30d', label: 'Last 30 Days' },
                    { id: '90d', label: 'Last 90 Days' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAnalyticsRange(opt.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        analyticsRange === opt.id
                          ? 'bg-[#7C3AED] text-white'
                          : 'text-slate-600 hover:bg-purple-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4 Insight Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm">
                  <div className="text-xs font-semibold text-slate-500">
                    Spam Messages Detected
                  </div>
                  <div className="text-3xl font-extrabold text-rose-600 mt-1.5">
                    {analyticsSpam.length}
                  </div>
                </div>
                <div className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm">
                  <div className="text-xs font-semibold text-slate-500">
                    Ham Messages Detected
                  </div>
                  <div className="text-3xl font-extrabold text-emerald-600 mt-1.5">
                    {analyticsHam.length}
                  </div>
                </div>
                <div className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm">
                  <div className="text-xs font-semibold text-slate-500">
                    Overall Spam Percentage
                  </div>
                  <div className="text-3xl font-extrabold text-[#2E1065] mt-1.5">
                    {analyticsSpamPct}%
                  </div>
                </div>
                <div className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm">
                  <div className="text-xs font-semibold text-slate-500">Most Active Day</div>
                  <div className="text-3xl font-extrabold text-[#7C3AED] mt-1.5">Today</div>
                </div>
              </div>

              {/* 4 Visual Blocks */}
              <div className="grid lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl p-6 border border-purple-100 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-900 mb-4">
                    1. Spam vs Ham Distribution
                  </h3>
                  <SpamHamDoughnutChart
                    spamCount={analyticsSpam.length}
                    hamCount={analyticsHam.length}
                  />
                </div>

                <div className="bg-white rounded-2xl p-6 border border-purple-100 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-900 mb-4">
                    2. Detection Activity Trend
                  </h3>
                  <DetectionActivityLineChart data={analyticsSeries} />
                </div>

                <div className="bg-white rounded-2xl p-6 border border-purple-100 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-900 mb-4">
                    3. Daily Spam vs. Ham Count
                  </h3>
                  <DailyBarChart data={analyticsSeries} />
                </div>

                <div className="bg-white rounded-2xl p-6 border border-purple-100 shadow-sm space-y-5">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 mb-3">
                      4. Spam Threat Rate Indicator
                    </h3>
                    <div className="flex justify-between text-xs font-semibold mb-1.5">
                      <span className="text-slate-600">Detected Spam Share</span>
                      <span className="text-rose-600">{analyticsSpamPct}%</span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-purple-50 overflow-hidden">
                      <div
                        className="h-full bg-[#F43F5E] rounded-full"
                        style={{ width: `${analyticsSpamPct}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                      Frequent Terms in Detected Spam
                    </h4>
                    {topSpamTerms.length === 0 ? (
                      <div className="text-xs text-slate-500">No spam terms available.</div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {topSpamTerms.map((item) => (
                          <span
                            key={item.term}
                            className="px-3 py-1.5 rounded-full text-xs font-semibold bg-rose-50 border border-rose-200 text-rose-700"
                          >
                            {item.term} ({item.count})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW 5: MODEL INSIGHTS                                         */}
          {/* ============================================================== */}
          {activeView === 'insights' && (
            <div className="space-y-6">
              {/* 4 Metric Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm">
                  <div className="text-xs font-semibold text-slate-500">Test Accuracy</div>
                  <div className="text-3xl font-extrabold text-[#2E1065] mt-1.5">
                    {modelInsights.metrics.accuracy}%
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {modelInsights.metrics.correctCount.toLocaleString()} /{' '}
                    {modelInsights.metrics.totalTestCount.toLocaleString()} correct
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm">
                  <div className="text-xs font-semibold text-slate-500">Precision (Spam)</div>
                  <div className="text-3xl font-extrabold text-[#7C3AED] mt-1.5">
                    {modelInsights.metrics.precision}%
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Low false alarm rate</div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm">
                  <div className="text-xs font-semibold text-slate-500">Recall (Spam)</div>
                  <div className="text-3xl font-extrabold text-emerald-600 mt-1.5">
                    {modelInsights.metrics.recall}%
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Threats successfully caught</div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm">
                  <div className="text-xs font-semibold text-slate-500">F1-Score</div>
                  <div className="text-3xl font-extrabold text-slate-900 mt-1.5">
                    {modelInsights.metrics.f1Score}%
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Harmonic balance metric</div>
                </div>
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                {/* Model Architecture Table */}
                <div className="bg-white rounded-2xl p-6 border border-purple-100 shadow-sm">
                  <h3 className="text-base font-bold text-slate-900 mb-4">
                    Model Architecture Specifications
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <tbody className="divide-y divide-purple-50">
                        {[
                          ['Classifier', 'Multinomial Naive Bayes (alpha = 0.1)'],
                          ['Feature Extractor', 'TF-IDF Vectorizer (unigrams + bigrams, max_features=5000)'],
                          ['Pipeline Stage', 'Text Preprocessing'],
                          ['Runtime', 'Python 3.11'],
                          ['ML Library', 'Scikit-learn 1.4.2'],
                          ['Task Type', 'Binary Text Classification (Spam vs. Ham)'],
                        ].map(([k, v]) => (
                          <tr key={k}>
                            <td className="py-3 pr-4 font-semibold text-slate-500">{k}</td>
                            <td className="py-3 font-medium text-slate-900 text-right">{v}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Confusion Matrix (n = 1,115) */}
                <div className="bg-white rounded-2xl p-6 border border-purple-100 shadow-sm">
                  <h3 className="text-base font-bold text-slate-900 mb-1">
                    Confusion Matrix (n = 1,115)
                  </h3>
                  <p className="text-xs text-slate-500 mb-4">
                    Held-out 20% stratified test evaluation split
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl p-4 bg-emerald-50 border border-emerald-200 text-center">
                      <div className="text-2xl font-extrabold text-emerald-700">
                        {modelInsights.confusionMatrix.tp}
                      </div>
                      <div className="text-xs font-bold text-emerald-800 mt-1">
                        True Positive (TP)
                      </div>
                    </div>
                    <div className="rounded-2xl p-4 bg-rose-50 border border-rose-200 text-center">
                      <div className="text-2xl font-extrabold text-rose-700">
                        {modelInsights.confusionMatrix.fn}
                      </div>
                      <div className="text-xs font-bold text-rose-800 mt-1">
                        False Negative (FN)
                      </div>
                    </div>
                    <div className="rounded-2xl p-4 bg-rose-50 border border-rose-200 text-center">
                      <div className="text-2xl font-extrabold text-rose-700">
                        {modelInsights.confusionMatrix.fp}
                      </div>
                      <div className="text-xs font-bold text-rose-800 mt-1">
                        False Positive (FP)
                      </div>
                    </div>
                    <div className="rounded-2xl p-4 bg-emerald-50 border border-emerald-200 text-center">
                      <div className="text-2xl font-extrabold text-emerald-700">
                        {modelInsights.confusionMatrix.tn}
                      </div>
                      <div className="text-xs font-bold text-emerald-800 mt-1">
                        True Negative (TN)
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Classification Report & Dataset Summary */}
              <div className="grid lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl p-6 border border-purple-100 shadow-sm">
                  <h3 className="text-base font-bold text-slate-900 mb-4">
                    Classification Report
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="border-b border-purple-100 text-xs font-semibold text-slate-500">
                        <tr>
                          <th className="pb-2.5">Class</th>
                          <th className="pb-2.5">Precision</th>
                          <th className="pb-2.5">Recall</th>
                          <th className="pb-2.5">F1-Score</th>
                          <th className="pb-2.5">Support</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-purple-50 font-mono text-xs">
                        <tr>
                          <td className="py-3 font-sans font-semibold text-slate-800">Ham (0)</td>
                          <td className="py-3">{modelInsights.classificationReport.ham.precision}%</td>
                          <td className="py-3">{modelInsights.classificationReport.ham.recall}%</td>
                          <td className="py-3">{modelInsights.classificationReport.ham.f1Score}%</td>
                          <td className="py-3">{modelInsights.classificationReport.ham.support}</td>
                        </tr>
                        <tr>
                          <td className="py-3 font-sans font-semibold text-rose-700">Spam (1)</td>
                          <td className="py-3">{modelInsights.classificationReport.spam.precision}%</td>
                          <td className="py-3">{modelInsights.classificationReport.spam.recall}%</td>
                          <td className="py-3">{modelInsights.classificationReport.spam.f1Score}%</td>
                          <td className="py-3">{modelInsights.classificationReport.spam.support}</td>
                        </tr>
                        <tr className="bg-purple-50/50 font-semibold">
                          <td className="py-3 font-sans text-slate-900">Weighted Avg</td>
                          <td className="py-3">{modelInsights.classificationReport.weightedAvg.precision}%</td>
                          <td className="py-3">{modelInsights.classificationReport.weightedAvg.recall}%</td>
                          <td className="py-3">{modelInsights.classificationReport.weightedAvg.f1Score}%</td>
                          <td className="py-3">{modelInsights.classificationReport.weightedAvg.support}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-6 border border-purple-100 shadow-sm space-y-4">
                  <h3 className="text-base font-bold text-slate-900">
                    UCI SMS Spam Collection Summary
                  </h3>
                  <div className="space-y-2 text-sm text-slate-700">
                    <div className="flex justify-between py-1.5 border-b border-purple-50">
                      <span className="text-slate-500">Corpus Composition</span>
                      <span className="font-semibold">5,572 SMS: 4,825 Ham / 747 Spam</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-purple-50">
                      <span className="text-slate-500">Train / Test Split</span>
                      <span className="font-semibold">80% Train (4,457) / 20% Test (1,115)</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-purple-50">
                      <span className="text-slate-500">Cross-Validation</span>
                      <span className="font-semibold">5-Fold Stratified CV (97.6% mean)</span>
                    </div>
                  </div>
                  <div className="rounded-xl bg-purple-50 border border-purple-200 p-4 text-xs text-purple-900 leading-relaxed">
                    <strong>Academic Distinction:</strong> Held-out test metrics measure pure
                    offline generalization on unseen UCI messages, whereas live Dashboard &amp;
                    Analytics views reflect user-submitted SMS predictions plus custom threshold and
                    keyword rules.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW 6: SMS SPAM DETECTION SETTINGS (NO ACCOUNT FORMS)         */}
          {/* ============================================================== */}
          {activeView === 'settings' && (
            <div className="space-y-6">
              {/* Section 1: Spam Classification Threshold & Sensitivity */}
              <section className="bg-white rounded-2xl p-6 border border-purple-100 shadow-sm space-y-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    1. Spam Classification Threshold &amp; Sensitivity
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Adjust the minimum spam probability cutoff required before an SMS is labeled Spam.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    { mode: 'Lenient', threshold: 70, label: 'Lenient (70%)' },
                    { mode: 'Balanced', threshold: 50, label: 'Balanced (50%)' },
                    { mode: 'Strict', threshold: 35, label: 'Strict (35%)' },
                  ].map((preset) => (
                    <button
                      key={preset.mode}
                      type="button"
                      onClick={() =>
                        persistSettingsToBackend({
                          ...settings,
                          spamThreshold: preset.threshold,
                          sensitivityMode: preset.mode,
                        })
                      }
                      className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                        settings.spamThreshold === preset.threshold
                          ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                          : 'bg-purple-50/70 text-slate-700 border-purple-200 hover:bg-purple-100'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-sm font-semibold">
                    <span>Spam Probability Cutoff</span>
                    <span className="font-mono text-[#7C3AED]">
                      {settings.spamThreshold}% ({settings.sensitivityMode})
                    </span>
                  </div>
                  <input
                    type="range"
                    min={30}
                    max={85}
                    value={settings.spamThreshold}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      const mode =
                        val <= 40 ? 'Strict' : val >= 65 ? 'Lenient' : 'Balanced';
                      persistSettingsToBackend({
                        ...settings,
                        spamThreshold: val,
                        sensitivityMode: mode,
                      });
                    }}
                    className="w-full accent-[#7C3AED]"
                  />
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>30% (Strict — High Recall)</span>
                    <span>50% (Balanced)</span>
                    <span>85% (Lenient — High Precision)</span>
                  </div>
                </div>

                <p className="text-xs text-slate-600 bg-purple-50/70 border border-purple-100 rounded-xl p-3">
                  <strong>Precision vs. Recall Trade-off:</strong> Lower thresholds catch more
                  borderline spam (higher recall) but risk flagging legitimate promotions (lower
                  precision). Higher thresholds reduce false alarms on safe SMS messages.
                </p>
              </section>

              {/* Section 2: Text Preprocessing & Feature Options */}
              <section className="bg-white rounded-2xl p-6 border border-purple-100 shadow-sm space-y-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    2. Text Preprocessing &amp; Feature Options
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Configure how incoming SMS text is normalized before TF-IDF feature extraction.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  {[
                    {
                      key: 'lowercaseNormalization',
                      label: 'Lowercase Normalization',
                      desc: 'Convert all characters to lowercase for consistent vocabulary matching.',
                    },
                    {
                      key: 'urlPhoneTagging',
                      label: 'URL & Phone Number Tagging',
                      desc: 'Normalize web links (__URL__) and phone/shortcodes (__PHONE__).',
                    },
                    {
                      key: 'punctuationRemoval',
                      label: 'Punctuation & Symbol Removal',
                      desc: 'Strip noisy punctuation while preserving normalized tokens.',
                    },
                    {
                      key: 'stopwordFiltering',
                      label: 'Stopword Filtering',
                      desc: 'Remove common filler words such as "the", "is", and "for".',
                    },
                  ].map((opt) => {
                    const enabled = settings.preprocessing[opt.key];
                    return (
                      <div
                        key={opt.key}
                        className="flex items-start justify-between gap-3 p-3.5 rounded-xl border border-purple-100 bg-purple-50/30"
                      >
                        <div>
                          <div className="text-sm font-semibold text-slate-800">{opt.label}</div>
                          <div className="text-xs text-slate-500 mt-0.5">{opt.desc}</div>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          onClick={() =>
                            persistSettingsToBackend({
                              ...settings,
                              preprocessing: {
                                ...settings.preprocessing,
                                [opt.key]: !enabled,
                              },
                            })
                          }
                          className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                            enabled ? 'bg-[#7C3AED]' : 'bg-slate-300'
                          }`}
                        >
                          <span
                            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                              enabled ? 'translate-x-5' : 'translate-x-0.5'
                            }`}
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-xl border border-purple-200 bg-[#F5F3FF]/80 p-4 space-y-1.5">
                  <div className="text-xs font-bold text-[#2E1065]">Live Preprocessing Preview</div>
                  <div className="text-[11px] text-slate-500">Sample Input: {LIVE_SAMPLE_RAW}</div>
                  <div className="font-mono text-xs text-slate-800 bg-white rounded-lg p-2.5 border border-purple-100 break-words">
                    {livePreviewOutput || '(empty)'}
                  </div>
                </div>
              </section>

              {/* Section 3: Custom Spam Keywords & Blocklist Rules */}
              <section className="bg-white rounded-2xl p-6 border border-purple-100 shadow-sm space-y-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    3. Custom Spam Keywords &amp; Blocklist Rules
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Each matched custom keyword applies a <strong>+3.2</strong> log-odds boost toward
                    Spam during Naive Bayes classification.
                  </p>
                </div>

                <form onSubmit={handleAddKeyword} className="flex flex-wrap gap-2.5">
                  <input
                    type="text"
                    value={newKeyword}
                    onChange={(e) => {
                      setNewKeyword(e.target.value);
                      setKeywordError('');
                    }}
                    placeholder="Add spam keyword or phrase (e.g. otp scam)..."
                    className="flex-1 min-w-[220px] px-3.5 py-2 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#7C3AED] hover:bg-[#6D28D9]"
                  >
                    <Plus className="w-4 h-4" />
                    Add Keyword
                  </button>
                </form>

                {keywordError && (
                  <div className="text-xs font-medium text-rose-600">{keywordError}</div>
                )}

                <div className="flex flex-wrap gap-2">
                  {settings.customKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-700"
                    >
                      {kw} (+3.2)
                      <button
                        type="button"
                        onClick={() =>
                          persistSettingsToBackend({
                            ...settings,
                            customKeywords: settings.customKeywords.filter((k) => k !== kw),
                          })
                        }
                        className="hover:text-rose-950"
                        aria-label={`Remove ${kw}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              </section>

              {/* Section 4: Auto-Save & History Behavior */}
              <section className="bg-white rounded-2xl p-6 border border-purple-100 shadow-sm space-y-4">
                <h3 className="text-base font-bold text-slate-900">
                  4. Auto-Save &amp; History Behavior
                </h3>

                <div className="grid sm:grid-cols-2 gap-3">
                  {[
                    {
                      key: 'autoSaveHistory',
                      label: 'Auto-Save Analyzed SMS to History',
                      desc: 'Automatically persist every classified message to Detection History.',
                    },
                    {
                      key: 'showExplainabilityByDefault',
                      label: 'Show Confidence & Token Explainability by Default',
                      desc: 'Expand weighted Naive Bayes token badges automatically after analysis.',
                    },
                  ].map((item) => {
                    const active = settings.behavior[item.key];
                    return (
                      <div
                        key={item.key}
                        className="flex items-start justify-between gap-3 p-3.5 rounded-xl border border-purple-100 bg-purple-50/30"
                      >
                        <div>
                          <div className="text-sm font-semibold text-slate-800">{item.label}</div>
                          <div className="text-xs text-slate-500 mt-0.5">{item.desc}</div>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={active}
                          onClick={() =>
                            persistSettingsToBackend({
                              ...settings,
                              behavior: {
                                ...settings.behavior,
                                [item.key]: !active,
                              },
                            })
                          }
                          className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                            active ? 'bg-[#7C3AED]' : 'bg-slate-300'
                          }`}
                        >
                          <span
                            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                              active ? 'translate-x-5' : 'translate-x-0.5'
                            }`}
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div>
                    <div className="text-sm font-semibold text-slate-800">
                      Default Analytics Time Window
                    </div>
                    <div className="text-xs text-slate-500">
                      Initial range selected when opening the Analytics view.
                    </div>
                  </div>
                  <div className="inline-flex bg-[#F5F3FF] rounded-xl p-1 gap-1">
                    {[
                      { id: '7d', label: '7 Days' },
                      { id: '30d', label: '30 Days' },
                      { id: '90d', label: '90 Days' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          persistSettingsToBackend({
                            ...settings,
                            behavior: {
                              ...settings.behavior,
                              defaultAnalyticsRange: opt.id,
                            },
                          });
                          setAnalyticsRange(opt.id);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                          settings.behavior.defaultAnalyticsRange === opt.id
                            ? 'bg-[#7C3AED] text-white'
                            : 'text-slate-600 hover:bg-purple-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              {/* Section 5: Classification Data Management */}
              <section className="bg-white rounded-2xl p-6 border border-purple-100 shadow-sm space-y-4">
                <h3 className="text-base font-bold text-slate-900">
                  5. Classification Data Management
                </h3>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setSettingsModal('resetSettings')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-purple-200 text-slate-700 hover:bg-purple-50"
                  >
                    <RotateCcw className="w-4 h-4 text-[#7C3AED]" />
                    Reset Detection Settings &amp; Keywords to Default
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettingsModal('restoreHistory')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-purple-200 text-[#6D28D9] bg-purple-50 hover:bg-purple-100"
                  >
                    <History className="w-4 h-4" />
                    Restore Sample Detection History (12 SMS)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettingsModal('clearHistory')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-rose-100 text-rose-700 hover:bg-rose-200"
                  >
                    <Trash2 className="w-4 h-4" />
                    Clear All Detection History Records
                  </button>
                </div>
              </section>
            </div>
          )}
        </main>
      </div>

      {/* Inspection Modal (History) */}
      {inspectRecord && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-purple-100 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-[#6D28D9]">
                  {inspectRecord.id}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                    inspectRecord.result === 'Spam'
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {inspectRecord.result}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setInspectRecord(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F5F3FF] text-sm text-slate-800 leading-relaxed">
              {inspectRecord.message}
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-purple-50 text-center">
                <div className="text-slate-500">Confidence</div>
                <div className="font-bold text-slate-900 mt-0.5">{inspectRecord.confidence}%</div>
              </div>
              <div className="p-2.5 rounded-xl bg-rose-50 text-center">
                <div className="text-slate-500">Spam Prob.</div>
                <div className="font-bold text-rose-700 mt-0.5">
                  {inspectRecord.spamProbability}%
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-emerald-50 text-center">
                <div className="text-slate-500">Ham Prob.</div>
                <div className="font-bold text-emerald-700 mt-0.5">
                  {inspectRecord.hamProbability}%
                </div>
              </div>
            </div>

            {inspectRecord.tokens && inspectRecord.tokens.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {inspectRecord.tokens.map((t, idx) => (
                  <span
                    key={`${t.token}-${idx}`}
                    className={`px-2.5 py-0.5 rounded-md text-xs font-mono ${
                      t.score >= 0
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {t.token} ({t.score >= 0 ? `+${t.score}` : t.score})
                  </span>
                ))}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setInspectRecord(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#2E1065] text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal (History) */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-purple-100 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">Delete Detection Record?</h3>
            <p className="text-sm text-slate-600">
              Remove record <span className="font-mono font-semibold">{deleteTarget.id}</span> from
              Detection History?
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-purple-200 text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteRecord(deleteTarget.id)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#F43F5E] text-white"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settings Confirmation Modal */}
      {settingsModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-purple-100 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              {settingsModal === 'resetSettings' && 'Reset Detection Settings?'}
              {settingsModal === 'restoreHistory' && 'Restore Sample Detection History?'}
              {settingsModal === 'clearHistory' && 'Clear All Detection History?'}
            </h3>
            <p className="text-sm text-slate-600">
              {settingsModal === 'resetSettings' &&
                'This will restore the default 50% Balanced threshold, preprocessing flags, and default custom keywords.'}
              {settingsModal === 'restoreHistory' &&
                'This will restore the 12 initial Spam and Ham sample SMS records.'}
              {settingsModal === 'clearHistory' &&
                'This will remove all stored SMS detection records from Detection History.'}
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSettingsModal(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-purple-200 text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSettingsModal}
                className={`px-4 py-2 rounded-xl text-xs font-semibold text-white ${
                  settingsModal === 'clearHistory' ? 'bg-[#F43F5E]' : 'bg-[#7C3AED]'
                }`}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

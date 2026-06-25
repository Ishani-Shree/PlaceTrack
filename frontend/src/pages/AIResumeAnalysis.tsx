import React, { useState, useCallback, useRef } from 'react';
import {
  UploadCloud, FileText, AlertTriangle, CheckCircle2, XCircle,
  ChevronRight, Lightbulb, Building2, BarChart3,
  TrendingUp, Info, Sparkles,
} from 'lucide-react';
import Card, { CardHeader, CardBody } from '../components/ui/Card';
import { useAuth } from '../context/AuthContext';

// ─── Hardcoded analysis data ─────────────────────────────────────────────────

const ATS_SCORE = 78;

const BREAKDOWN = [
  { label: 'Keyword Match',     score: 82, icon: TrendingUp  },
  { label: 'Formatting',        score: 91, icon: Info        },
  { label: 'Grammar & Clarity', score: 88, icon: FileText    },
  { label: 'Readability',       score: 74, icon: BarChart3   },
  { label: 'ATS Compatibility', score: 78, icon: CheckCircle2 },
];

const MISSING_KEYWORDS = [
  'Machine Learning', 'System Design', 'REST APIs',
  'Docker', 'Kubernetes', 'AWS', 'CI/CD', 'GraphQL',
];

const DETECTED_SKILLS = [
  'Python', 'JavaScript', 'React', 'Node.js', 'SQL',
  'Git', 'HTML/CSS', 'MongoDB', 'TypeScript',
];

const SUGGESTIONS = [
  { text: 'Add quantified achievements — replace vague claims with numbers (e.g., "Improved load time by 40%").', priority: 'high'   as const },
  { text: 'Use stronger action verbs: swap "worked on" → "engineered", "helped" → "led", "made" → "architected".', priority: 'high'   as const },
  { text: 'Add a concise 2-line professional summary tailored to your target role at the top.', priority: 'high'   as const },
  { text: 'Include your LinkedIn profile URL and GitHub handle in the contact section.', priority: 'medium' as const },
  { text: 'Consolidate your skills section — group by category (Frontend, Backend, Cloud, Tools).', priority: 'medium' as const },
  { text: 'Ensure consistent date formatting (MM/YYYY) throughout the experience section.', priority: 'low'    as const },
];

const SUMMARY = 'Your resume has a solid foundation with good formatting and grammar. The main areas for improvement are adding more industry-standard keywords related to cloud and DevOps, and quantifying your achievements with specific metrics to stand out to ATS systems.';

// ─── UI helpers ──────────────────────────────────────────────────────────────

const CircularProgress: React.FC<{ score: number }> = ({ score }) => {
  const r  = 54;
  const c  = 2 * Math.PI * r;
  const os = c - (score / 100) * c;
  const color   = score >= 70 ? '#16a34a' : score >= 50 ? '#d97706' : '#dc2626';
  const bgColor = score >= 70 ? '#dcfce7' : score >= 50 ? '#fef3c7' : '#fee2e2';
  const label   = score >= 70 ? 'Good'    : score >= 50 ? 'Needs Work' : 'Poor';
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative w-36 h-36">
        <svg viewBox="0 0 128 128" className="w-full h-full -rotate-90">
          <circle cx="64" cy="64" r={r} fill="none" stroke={bgColor} strokeWidth="12" />
          <circle cx="64" cy="64" r={r} fill="none" stroke={color} strokeWidth="12"
            strokeLinecap="round" strokeDasharray={c} strokeDashoffset={os}
            style={{ transition: 'stroke-dashoffset 1s ease-out' }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold" style={{ color }}>{score}</span>
          <span className="text-xs text-gray-400">/100</span>
        </div>
      </div>
      <span className="text-xs font-semibold px-3 py-1 rounded-full" style={{ backgroundColor: bgColor, color }}>{label}</span>
    </div>
  );
};

const ScoreBar: React.FC<{ label: string; score: number; icon: React.ElementType }> = ({ label, score, icon: Icon }) => {
  const bar  = score >= 80 ? 'bg-green-500' : score >= 60 ? 'bg-amber-400' : 'bg-red-400';
  const text = score >= 80 ? 'text-green-600': score >= 60 ? 'text-amber-600': 'text-red-600';
  return (
    <div className="flex items-center gap-3">
      <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center flex-shrink-0">
        <Icon size={15} className="text-gray-500" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between mb-1">
          <span className="text-xs font-medium text-gray-600">{label}</span>
          <span className={`text-xs font-bold ml-2 ${text}`}>{score}%</span>
        </div>
        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <div className={`h-full rounded-full ${bar} transition-all duration-700`} style={{ width: `${score}%` }} />
        </div>
      </div>
    </div>
  );
};

const Dot: React.FC<{ p: 'high'|'medium'|'low' }> = ({ p }) => (
  <span className={`inline-block w-2 h-2 rounded-full flex-shrink-0 mt-1.5 ${p==='high'?'bg-red-400':p==='medium'?'bg-amber-400':'bg-green-400'}`} />
);

// ─── Page ────────────────────────────────────────────────────────────────────

const AIResumeAnalysis: React.FC = () => {
  const { user } = useAuth();
  const resultsRef = useRef<HTMLDivElement>(null);

  const [file,      setFile]      = useState<File | null>(null);
  const [dragging,  setDragging]  = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzed,  setAnalyzed]  = useState(false);
  const [error,     setError]     = useState<string | null>(null);

  const initials = (user?.name ?? 'U').split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);

  const pickFile = (f: File | null | undefined) => {
    if (!f) return;
    setFile(f); setAnalyzed(false); setError(null);
  };

  const handleDragOver  = useCallback((e: React.DragEvent) => { e.preventDefault(); setDragging(true); }, []);
  const handleDragLeave = useCallback(() => setDragging(false), []);
  const handleDrop      = useCallback((e: React.DragEvent) => { e.preventDefault(); setDragging(false); pickFile(e.dataTransfer.files[0]); }, []);
  const handleChange    = useCallback((e: React.ChangeEvent<HTMLInputElement>) => pickFile(e.target.files?.[0]), []);

  const handleAnalyze = () => {
    if (!file) { setError('Please upload your resume first.'); return; }
    setAnalyzing(true);
    setError(null);
    setTimeout(() => {
      setAnalyzing(false);
      setAnalyzed(true);
      setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    }, 2000);
  };

  const handleReset = () => { setFile(null); setAnalyzed(false); setError(null); };

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Sparkles size={22} className="text-blue-500" />
            AI Resume Analysis
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Get instant feedback on ATS compatibility, keyword gaps, and company-specific tips.
          </p>
        </div>
        <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
          style={{ background: 'linear-gradient(135deg,#3b82f6,#0d9488)' }}>
          {initials}
        </div>
      </div>

      {/* Upload card */}
      <Card hover={false} className="bg-white rounded-2xl border border-gray-200 shadow-sm mb-6">
        <CardBody>
          {/* Drop zone */}
          <div
            onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
            onClick={() => document.getElementById('resume-input')?.click()}
            className={`border-2 border-dashed rounded-xl p-10 flex flex-col items-center justify-center text-center cursor-pointer select-none transition-all ${
              dragging ? 'border-blue-400 bg-blue-50'
              : file   ? 'border-teal-400 bg-green-50'
              :           'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
            }`}
          >
            <input id="resume-input" type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={handleChange} />
            {file ? (
              <>
                <div className="w-14 h-14 rounded-2xl bg-green-100 flex items-center justify-center mb-3">
                  <FileText size={26} className="text-green-600" />
                </div>
                <p className="text-sm font-semibold text-gray-800">{file.name}</p>
                <p className="text-xs text-gray-400 mt-1">Click to change file</p>
              </>
            ) : (
              <>
                <div className="w-14 h-14 rounded-2xl bg-blue-50 flex items-center justify-center mb-3">
                  <UploadCloud size={26} className="text-blue-500" />
                </div>
                <p className="text-sm font-semibold text-gray-700">Drag & drop your resume here</p>
                <p className="text-xs text-gray-400 mt-1">or click to browse — PDF, DOC, DOCX up to 5 MB</p>
              </>
            )}
          </div>

          {/* Error */}
          {error && (
            <div className="mt-4 flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-100 text-red-700 text-sm">
              <AlertTriangle size={15} className="flex-shrink-0" />{error}
            </div>
          )}

          {/* Analyze button */}
          <p className="mt-3 text-xs text-gray-400 text-center">Supported: PDF, DOC, DOCX · Max 5 MB</p>
          <div className="mt-4 flex flex-col items-center gap-3">
            <button
              onClick={handleAnalyze}
              disabled={analyzing || !file}
              className={`w-full max-w-sm py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all
                ${analyzing || !file
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700 text-white shadow-md hover:shadow-lg active:scale-95'
                }`}
            >
              {analyzing
                ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Analyzing…</>
                : <><TrendingUp size={16} /> Analyze Resume</>
              }
            </button>
            {analyzed && (
              <button onClick={handleReset} className="text-xs text-gray-500 hover:text-gray-700 underline">
                Clear &amp; start over
              </button>
            )}
          </div>
        </CardBody>
      </Card>

      {/* Loading */}
      {analyzing && (
        <div className="flex flex-col items-center justify-center py-16 gap-4">
          <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
          <div className="text-center">
            <p className="text-sm font-semibold text-gray-700">Running AI Analysis…</p>
            <p className="text-xs text-gray-400 mt-1">Parsing structure · scanning keywords · computing ATS score</p>
          </div>
        </div>
      )}

      {/* Results */}
      {analyzed && !analyzing && (
        <div ref={resultsRef} className="space-y-5">

          {/* Summary */}
          <div className="p-4 rounded-2xl bg-blue-50 border border-blue-100 flex items-start gap-3">
            <Info size={16} className="text-blue-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-blue-800 leading-relaxed">{SUMMARY}</p>
          </div>

          {/* Stat ribbon */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'ATS Score',        value: `${ATS_SCORE}/100`,             color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-200' },
              { label: 'Keywords Missing', value: `${MISSING_KEYWORDS.length}`,   color: 'text-red-600',   bg: 'bg-red-50',   border: 'border-red-200'   },
              { label: 'Skills Detected',  value: `${DETECTED_SKILLS.length}`,    color: 'text-blue-600',  bg: 'bg-blue-50',  border: 'border-blue-200'  },
              { label: 'Suggestions',      value: `${SUGGESTIONS.length}`,        color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200' },
            ].map(s => (
              <div key={s.label} className={`rounded-xl border p-3.5 ${s.bg} ${s.border} flex flex-col gap-1`}>
                <span className="text-xs text-gray-500 font-medium">{s.label}</span>
                <span className={`text-xl font-bold tabular-nums ${s.color}`}>{s.value}</span>
              </div>
            ))}
          </div>

          {/* ATS Score + breakdown */}
          <Card hover={false} className="bg-white rounded-2xl border border-gray-200 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-gray-900">ATS Score</h3>
                <p className="text-sm text-gray-500 mt-0.5">How well your resume passes automated screening</p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-green-100 text-green-700">Analyzed</span>
            </CardHeader>
            <CardBody>
              <div className="flex flex-col sm:flex-row items-center gap-8">
                <CircularProgress score={ATS_SCORE} />
                <div className="flex-1 w-full space-y-3">
                  {BREAKDOWN.map(item => <ScoreBar key={item.label} label={item.label} score={item.score} icon={item.icon} />)}
                </div>
              </div>
            </CardBody>
          </Card>

          {/* Suggestions */}
          <Card hover={false} className="bg-white rounded-2xl border border-gray-200 shadow-sm">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Lightbulb size={16} className="text-amber-500" />
                <h3 className="text-base font-bold text-gray-900">AI Suggestions</h3>
              </div>
              <p className="text-sm text-gray-500 mt-0.5">Prioritized improvements to strengthen your resume</p>
            </CardHeader>
            <CardBody className="space-y-3">
              {SUGGESTIONS.map((s, i) => (
                <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 hover:bg-blue-50 transition-colors">
                  <Dot p={s.priority} />
                  <p className="text-sm text-gray-700 leading-relaxed">{s.text}</p>
                </div>
              ))}
              <div className="flex items-center gap-4 pt-1">
                <span className="flex items-center gap-1.5 text-xs text-gray-400"><span className="w-2 h-2 rounded-full bg-red-400 inline-block" /> High</span>
                <span className="flex items-center gap-1.5 text-xs text-gray-400"><span className="w-2 h-2 rounded-full bg-amber-400 inline-block" /> Medium</span>
                <span className="flex items-center gap-1.5 text-xs text-gray-400"><span className="w-2 h-2 rounded-full bg-green-400 inline-block" /> Low</span>
              </div>
            </CardBody>
          </Card>

          {/* Keywords */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Card hover={false} className="bg-white rounded-2xl border border-gray-200 shadow-sm">
              <CardHeader>
                <h3 className="text-base font-bold text-gray-900">Missing Keywords</h3>
                <p className="text-sm text-gray-500 mt-0.5">Terms ATS looks for but absent from your resume</p>
              </CardHeader>
              <CardBody>
                <div className="flex flex-wrap gap-2 mb-4">
                  {MISSING_KEYWORDS.map(kw => (
                    <span key={kw} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
                      <XCircle size={11} />{kw}
                    </span>
                  ))}
                </div>
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-100 flex items-start gap-2">
                  <Info size={13} className="text-blue-500 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-blue-700 leading-relaxed">
                    Add these naturally into your experience bullets and skills section.
                  </p>
                </div>
              </CardBody>
            </Card>

            <Card hover={false} className="bg-white rounded-2xl border border-gray-200 shadow-sm">
              <CardHeader>
                <h3 className="text-base font-bold text-gray-900">Detected Skills</h3>
                <p className="text-sm text-gray-500 mt-0.5">Strong keywords already found in your resume</p>
              </CardHeader>
              <CardBody>
                <div className="flex flex-wrap gap-2">
                  {DETECTED_SKILLS.map(sk => (
                    <span key={sk} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-green-50 text-green-700 border border-green-200">
                      <CheckCircle2 size={11} />{sk}
                    </span>
                  ))}
                </div>
              </CardBody>
            </Card>
          </div>

          {/* Next steps */}
          <Card hover={false} className="bg-white rounded-2xl border border-gray-200 shadow-sm">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Building2 size={16} className="text-blue-500" />
                <h3 className="text-base font-bold text-gray-900">Recommended Next Steps</h3>
              </div>
            </CardHeader>
            <CardBody className="space-y-2">
              {[
                'Visit the Job Portal and apply to roles matching your detected skills.',
                'Use Interview Prep to practice questions for your target companies.',
                'Add the missing keywords above to your resume, then re-analyze for an improved score.',
              ].map((tip, i) => (
                <div key={i} className="flex items-start gap-2 p-3 rounded-xl bg-gray-50 hover:bg-blue-50 transition-colors">
                  <ChevronRight size={14} className="text-blue-500 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-gray-700">{tip}</p>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
};

export default AIResumeAnalysis;

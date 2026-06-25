import React, { useEffect, useState, useCallback } from 'react';
import {
  AlertTriangle,
  RefreshCw,
  FileText,
  FileSpreadsheet,
  Download,
  TrendingUp,
  Users,
  CheckCircle2,
  Percent,
  Banknote,
  Trophy,
  Briefcase,
  Building2,
  CalendarDays,
} from 'lucide-react';
import Card, { CardHeader, CardBody, CardFooter } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

// ── Palette ──────────────────────────────────────────────────────────────────
const COLORS = {
  blue:   '#2563eb',
  teal:   '#0d9488',
  amber:  '#d97706',
  green:  '#16a34a',
  rose:   '#e11d48',
  violet: '#7c3aed',
  sky:    '#0284c7',
  slate:  '#475569',
};

const PIE_COLORS = [COLORS.blue, COLORS.teal, COLORS.amber, COLORS.green, COLORS.rose];

// ── Mock / supplemental data ──────────────────────────────────────────────────
const MONTHLY_APPLICATIONS = [
  { month: 'Jan', applications: 12 },
  { month: 'Feb', applications: 18 },
  { month: 'Mar', applications: 25 },
  { month: 'Apr', applications: 30 },
  { month: 'May', applications: 22 },
  { month: 'Jun', applications: 35 },
  { month: 'Jul', applications: 45 },
  { month: 'Aug', applications: 38 },
  { month: 'Sep', applications: 50 },
  { month: 'Oct', applications: 42 },
  { month: 'Nov', applications: 48 },
  { month: 'Dec', applications: 55 },
];

const DEPT_PLACEMENT = [
  { dept: 'CSE',  rate: 85 },
  { dept: 'ECE',  rate: 72 },
  { dept: 'ME',   rate: 55 },
  { dept: 'CE',   rate: 60 },
  { dept: 'EE',   rate: 65 },
  { dept: 'IT',   rate: 78 },
];

const YEAR_COMPARISON = [
  { year: '2021', rate: 62 },
  { year: '2022', rate: 68 },
  { year: '2023', rate: 74 },
  { year: '2024', rate: 79 },
  { year: '2025', rate: 82 },
];

const MOCK_COMPANY_HIRING = [
  { company: 'TechCorp Solutions',    industry: 'IT',       count: 34, avgPkg: '8.4 LPA' },
  { company: 'Global Finance Ltd',    industry: 'Finance',  count: 22, avgPkg: '9.1 LPA' },
  { company: 'InnovateSoft',          industry: 'IT',       count: 18, avgPkg: '7.6 LPA' },
  { company: 'EcoSystems Inc',        industry: 'Core Eng', count: 14, avgPkg: '6.8 LPA' },
  { company: 'DataMinds Analytics',   industry: 'Analytics',count: 12, avgPkg: '10.2 LPA' },
  { company: 'BuildRight Infra',      industry: 'Core Eng', count: 10, avgPkg: '6.2 LPA' },
  { company: 'Nexus Consulting',      industry: 'Mgmt',     count: 9,  avgPkg: '11.5 LPA' },
  { company: 'Quantum Devices',       industry: 'ECE',      count: 8,  avgPkg: '7.9 LPA' },
];

type DateRange = 'month' | 'quarter' | 'year' | 'all';

// ── Custom tooltip ────────────────────────────────────────────────────────────
const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-lg px-4 py-3 text-sm">
      <p className="font-semibold text-gray-800 mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color }} className="tabular-nums">
          {p.name}: <span className="font-bold">{p.value}{p.unit ?? ''}</span>
        </p>
      ))}
    </div>
  );
};

// ── KPI card ─────────────────────────────────────────────────────────────────
interface KpiCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  sub?: string;
  trend?: number; // positive = up
}

const KpiCard: React.FC<KpiCardProps> = ({ label, value, icon, iconBg, iconColor, sub, trend }) => (
  <Card hover className="bg-white rounded-2xl border border-gray-200 shadow-sm">
    <CardBody className="flex items-start gap-4">
      <div className={`flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center ${iconBg} ${iconColor}`}>
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-gray-500 truncate">{label}</p>
        <p className="text-2xl font-bold text-gray-900 tabular-nums leading-tight mt-0.5">{value}</p>
        {(sub || trend !== undefined) && (
          <div className="flex items-center gap-1.5 mt-1">
            {trend !== undefined && (
              <span className={`text-xs font-semibold ${trend >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                {trend >= 0 ? '+' : ''}{trend}%
              </span>
            )}
            {sub && <span className="text-xs text-gray-400">{sub}</span>}
          </div>
        )}
      </div>
    </CardBody>
  </Card>
);

// ── Section heading ───────────────────────────────────────────────────────────
const SectionHeading: React.FC<{ children: React.ReactNode; sub?: string }> = ({ children, sub }) => (
  <div className="mb-5">
    <h2 className="text-2xl font-bold text-gray-900">{children}</h2>
    {sub && <p className="text-sm text-gray-500 mt-0.5">{sub}</p>}
  </div>
);

// ── Main component ────────────────────────────────────────────────────────────
const AnalyticsDashboard: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats]           = useState<any>(null);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState('');
  const [range, setRange]           = useState<DateRange>('year');
  const [exportModal, setExportModal] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    api.getDashboard()
      .then(setStats)
      .catch(() => setError('Failed to load analytics data. Check that the API server is running.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Loading ──────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="animate-fade-in flex flex-col items-center justify-center py-32 text-gray-400">
        <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm">Loading…</p>
      </div>
    );
  }

  // ── Error ────────────────────────────────────────────────────────────────
  if (error || !stats) {
    return (
      <div className="animate-fade-in flex flex-col items-center justify-center py-32">
        <AlertTriangle className="w-12 h-12 text-red-400 mb-4" />
        <p className="text-red-600 font-medium mb-4 text-center max-w-sm">
          {error || 'Failed to load analytics data.'}
        </p>
        <Button variant="outline" icon={<RefreshCw size={15} />} onClick={load}>
          Retry
        </Button>
      </div>
    );
  }

  // ── Derived values ───────────────────────────────────────────────────────
  const totalStudents   = stats.totalStudents  ?? 0;
  const placedStudents  = stats.placedStudents ?? 0;
  const placementRate   = stats.placementRate  ?? (totalStudents ? Math.round((placedStudents / totalStudents) * 100) : 0);
  const totalDrives     = stats.totalEvents    ?? 0;

  const pieData: { name: string; value: number }[] = (() => {
    if (stats.applicationStatusBreakdown?.length) return stats.applicationStatusBreakdown.filter((d: any) => d.value > 0);
    return [
      { name: 'Pending',   value: stats.pendingApplications ?? 2 },
      { name: 'Interview', value: Math.round((stats.totalApplications ?? 6) * 0.2) },
      { name: 'Selected',  value: placedStudents },
      { name: 'Rejected',  value: Math.round((stats.totalApplications ?? 6) * 0.15) },
    ].filter(d => d.value > 0);
  })();

  // Build company-hiring rows from real data if available
  const companyRows: typeof MOCK_COMPANY_HIRING = (() => {
    if (stats.recentApplications?.length) {
      const map: Record<string, number> = {};
      stats.recentApplications.forEach((a: any) => {
        if (a.company) map[a.company] = (map[a.company] ?? 0) + 1;
      });
      const rows = Object.entries(map)
        .sort((a, b) => b[1] - a[1])
        .map(([company, count]) => ({ company, industry: '—', count, avgPkg: '—' }));
      if (rows.length >= 3) return rows.slice(0, 8) as any;
    }
    return MOCK_COMPANY_HIRING;
  })();

  // Date-range labels
  const rangeOptions: { key: DateRange; label: string }[] = [
    { key: 'month',   label: 'This Month' },
    { key: 'quarter', label: 'This Quarter' },
    { key: 'year',    label: 'This Year' },
    { key: 'all',     label: 'All Time' },
  ];

  const handleExport = (type: string) => {
    alert(`Export feature coming soon — ${type} export will be available in the next release.`);
    setExportModal(false);
  };

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="animate-fade-in">
      {/* ── Page header ────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics &amp; Reports</h1>
          <p className="text-sm text-gray-500 mt-0.5">Enterprise placement insights — batch 2024–25</p>
        </div>

        {/* Date range toggle */}
        <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1 self-start sm:self-auto">
          {rangeOptions.map(opt => (
            <button
              key={opt.key}
              onClick={() => setRange(opt.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                range === opt.key
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── 1. KPI row ─────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
        <KpiCard
          label="Total Students"
          value={totalStudents}
          icon={<Users size={20} />}
          iconBg="bg-blue-100"
          iconColor="text-blue-600"
          sub="enrolled"
          trend={4}
        />
        <KpiCard
          label="Placed"
          value={placedStudents}
          icon={<CheckCircle2 size={20} />}
          iconBg="bg-green-100"
          iconColor="text-green-600"
          sub="students"
          trend={7}
        />
        <KpiCard
          label="Placement %"
          value={`${placementRate}%`}
          icon={<Percent size={20} />}
          iconBg="bg-teal-100"
          iconColor="text-teal-600"
          sub="of batch"
          trend={3}
        />
        <KpiCard
          label="Avg Package"
          value="8.6 LPA"
          icon={<Banknote size={20} />}
          iconBg="bg-amber-100"
          iconColor="text-amber-600"
          sub="CTC"
          trend={5}
        />
        <KpiCard
          label="Highest Package"
          value="42 LPA"
          icon={<Trophy size={20} />}
          iconBg="bg-violet-100"
          iconColor="text-violet-600"
          sub="offered"
        />
        <KpiCard
          label="Total Drives"
          value={totalDrives}
          icon={<Briefcase size={20} />}
          iconBg="bg-sky-100"
          iconColor="text-sky-600"
          sub="placement drives"
          trend={2}
        />
      </div>

      {/* ── 2. Area + Pie row ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Monthly Applications Trend */}
        <Card hover={false} className="bg-white rounded-2xl border border-gray-200 shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-gray-900">Monthly Applications Trend</h3>
                <p className="text-sm text-gray-500">Last 12 months</p>
              </div>
              <Badge variant="success">+{Math.round(((55 - 12) / 12) * 100)}% YoY</Badge>
            </div>
          </CardHeader>
          <CardBody>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={MONTHLY_APPLICATIONS} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor={COLORS.blue} stopOpacity={0.18} />
                    <stop offset="95%" stopColor={COLORS.blue} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="applications"
                  name="Applications"
                  stroke={COLORS.blue}
                  strokeWidth={2.5}
                  fill="url(#areaGrad)"
                  dot={false}
                  activeDot={{ r: 5, fill: COLORS.blue, stroke: '#fff', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        {/* Application Status Breakdown */}
        <Card hover={false} className="bg-white rounded-2xl border border-gray-200 shadow-sm">
          <CardHeader>
            <div>
              <h3 className="text-base font-semibold text-gray-900">Application Status Breakdown</h3>
              <p className="text-sm text-gray-500">Current pipeline distribution</p>
            </div>
          </CardHeader>
          <CardBody>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={95}
                    paddingAngle={3}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={{ stroke: '#cbd5e1', strokeWidth: 1 }}
                  >
                    {pieData.map((_entry, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: '#64748b' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-64 text-gray-400 text-sm">No application data yet</div>
            )}
          </CardBody>
        </Card>
      </div>

      {/* ── 3. Bar + Line row ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Department-wise Placement */}
        <Card hover={false} className="bg-white rounded-2xl border border-gray-200 shadow-sm">
          <CardHeader>
            <div>
              <h3 className="text-base font-semibold text-gray-900">Department-wise Placement Rate</h3>
              <p className="text-sm text-gray-500">% of students placed per department</p>
            </div>
          </CardHeader>
          <CardBody>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={DEPT_PLACEMENT} margin={{ top: 5, right: 10, left: -10, bottom: 0 }} barCategoryGap="35%">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="dept" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={v => `${v}%`}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="rate" name="Placement Rate" unit="%" radius={[6, 6, 0, 0]}>
                  {DEPT_PLACEMENT.map((entry, index) => (
                    <Cell
                      key={`bar-${index}`}
                      fill={entry.rate >= 75 ? COLORS.teal : entry.rate >= 65 ? COLORS.blue : COLORS.amber}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        {/* Year-wise Comparison */}
        <Card hover={false} className="bg-white rounded-2xl border border-gray-200 shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-gray-900">Year-wise Placement Trend</h3>
                <p className="text-sm text-gray-500">Placement % over consecutive batches</p>
              </div>
              <div className="flex items-center gap-1.5 text-green-600">
                <TrendingUp size={15} />
                <span className="text-xs font-semibold">Improving</span>
              </div>
            </div>
          </CardHeader>
          <CardBody>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={YEAR_COMPARISON} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="year" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis
                  domain={[50, 100]}
                  tickFormatter={v => `${v}%`}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<ChartTooltip />} />
                <Line
                  type="monotone"
                  dataKey="rate"
                  name="Placement Rate"
                  unit="%"
                  stroke={COLORS.teal}
                  strokeWidth={2.5}
                  dot={{ r: 5, fill: COLORS.teal, stroke: '#fff', strokeWidth: 2 }}
                  activeDot={{ r: 7 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>
      </div>

      {/* ── 4. Company-wise hiring table ───────────────────────────────────── */}
      <div className="mb-8">
        <SectionHeading sub="Top recruiting companies this placement season">
          Company-wise Hiring
        </SectionHeading>
        <Card hover={false} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">#</th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Company</th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Industry</th>
                  <th className="px-6 py-3.5 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Students Hired</th>
                  <th className="px-6 py-3.5 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Avg Package</th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {companyRows.map((row, i) => {
                  const totalHired = companyRows.reduce((s, r) => s + r.count, 0);
                  const pct = Math.round((row.count / totalHired) * 100);
                  return (
                    <tr key={i} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 text-sm font-medium text-gray-400 tabular-nums">{i + 1}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {/* Initials avatar */}
                          <div
                            className="w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                            style={{ background: 'linear-gradient(135deg,#3b82f6,#0d9488)' }}
                          >
                            {row.company.split(' ').slice(0, 2).map(w => w[0]).join('')}
                          </div>
                          <span className="text-sm font-semibold text-gray-900">{row.company}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant="secondary">{row.industry}</Badge>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-sm font-bold text-gray-900 tabular-nums">{row.count}</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-sm font-semibold text-teal-600 tabular-nums">{row.avgPkg}</span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden" style={{ minWidth: 60 }}>
                            <div
                              className="h-full rounded-full bg-blue-500 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-xs text-gray-400 tabular-nums w-8 text-right">{pct}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <CardFooter className="bg-gray-50 border-t border-gray-100">
            <p className="text-xs text-gray-500">
              Showing top {companyRows.length} companies &bull; Total {companyRows.reduce((s, r) => s + r.count, 0)} placements recorded
            </p>
          </CardFooter>
        </Card>
      </div>

      {/* ── 5. Export row ──────────────────────────────────────────────────── */}
      <div className="mb-8">
        <SectionHeading sub="Download placement data in your preferred format">
          Export Reports
        </SectionHeading>
        <Card hover={false} className="bg-white rounded-2xl border border-gray-200 shadow-sm">
          <CardBody>
            <div className="flex flex-wrap gap-3 items-center">
              <Button
                variant="error"
                icon={<FileText size={16} />}
                onClick={() => handleExport('PDF')}
              >
                Export PDF
              </Button>
              <Button
                variant="success"
                icon={<FileSpreadsheet size={16} />}
                onClick={() => handleExport('Excel')}
              >
                Export Excel
              </Button>
              <Button
                variant="secondary"
                icon={<Download size={16} />}
                onClick={() => handleExport('CSV')}
              >
                Export CSV
              </Button>
              <p className="text-sm text-gray-400 ml-2">
                Exports include all data for the selected date range.
              </p>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* ── Export coming-soon modal (unused but available) ────────────────── */}
      <Modal open={exportModal} onClose={() => setExportModal(false)} title="Export Coming Soon" size="sm">
        <div className="px-6 py-6">
          <p className="text-sm text-gray-600">
            Export functionality is under development and will be available in the next release.
          </p>
          <div className="mt-4 flex justify-end">
            <Button variant="primary" onClick={() => setExportModal(false)}>Got it</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AnalyticsDashboard;

import React, { useEffect, useState, useCallback } from 'react';
import {
  Users, UserCheck, UserX, TrendingUp, DollarSign, Award,
  AlertTriangle, RefreshCw, Clock, CheckCircle2, XCircle,
  Hourglass, BarChart2, Activity,
} from 'lucide-react';
import Card, { CardBody, CardHeader } from '../components/ui/Card';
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
  ResponsiveContainer,
} from 'recharts';

// ─── Palette ────────────────────────────────────────────────────────────────
const BLUE   = '#2563eb';
const TEAL   = '#0d9488';
const AMBER  = '#d97706';
const GREEN  = '#16a34a';
const INDIGO = '#4f46e5';
const ROSE   = '#e11d48';

const PIE_COLORS = [BLUE, TEAL, AMBER, GREEN, INDIGO, '#94a3b8'];

// ─── Mock / Derived data ─────────────────────────────────────────────────────
const PACKAGE_DIST = [
  { range: '0–5 LPA',  students: 38 },
  { range: '5–10 LPA', students: 112 },
  { range: '10–15 LPA',students: 84 },
  { range: '15–20 LPA',students: 47 },
  { range: '20+ LPA',  students: 19 },
];

const DEPT_DATA = [
  { dept: 'CSE',  placed: 148, total: 180 },
  { dept: 'ECE',  placed:  92, total: 120 },
  { dept: 'ME',   placed:  54, total:  90 },
  { dept: 'CE',   placed:  40, total:  75 },
  { dept: 'EE',   placed:  61, total:  88 },
  { dept: 'MBA',  placed:  47, total:  60 },
];

const COMPANY_HIRE = [
  { name: 'TCS',       value: 64 },
  { name: 'Infosys',   value: 52 },
  { name: 'Wipro',     value: 41 },
  { name: 'Cognizant', value: 38 },
  { name: 'Accenture', value: 35 },
  { name: 'Others',    value: 70 },
];

const YEAR_TREND = [
  { year: '2021', rate: 61 },
  { year: '2022', rate: 67 },
  { year: '2023', rate: 72 },
  { year: '2024', rate: 78 },
  { year: '2025', rate: 84 },
];

// ─── Helper components ───────────────────────────────────────────────────────
const InitialsAvatar: React.FC<{ name: string }> = ({ name }) => {
  const initials = name
    .split(' ')
    .map(w => w[0] ?? '')
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return (
    <div
      className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-semibold flex-shrink-0"
      style={{ background: 'linear-gradient(135deg,#3b82f6,#0d9488)' }}
    >
      {initials}
    </div>
  );
};

type StatusKey = 'accepted' | 'rejected' | 'pending' | string;
const statusMeta: Record<StatusKey, { variant: 'success' | 'error' | 'warning'; icon: React.ReactNode; label: string }> = {
  accepted: { variant: 'success', icon: <CheckCircle2 size={12} />, label: 'Placed'    },
  rejected: { variant: 'error',   icon: <XCircle      size={12} />, label: 'Rejected'  },
  pending:  { variant: 'warning', icon: <Hourglass    size={12} />, label: 'Pending'   },
};

function getStatusMeta(status: string) {
  return statusMeta[status] ?? { variant: 'primary' as const, icon: <Clock size={12} />, label: status };
}

// ─── KPI Card ────────────────────────────────────────────────────────────────
interface KpiCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  highlight?: boolean;
  highlightColor?: string;
  sub?: string;
}

const KpiCard: React.FC<KpiCardProps> = ({
  label, value, icon, iconBg, iconColor, highlight, highlightColor, sub,
}) => (
  <Card hover className="bg-white rounded-2xl border border-gray-200 shadow-sm">
    <CardBody className="flex items-start gap-4">
      <div className={`flex items-center justify-center w-12 h-12 rounded-xl ${iconBg} ${iconColor} flex-shrink-0`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-sm text-gray-500 truncate">{label}</p>
        <p
          className={`font-bold leading-tight mt-0.5 tabular-nums ${
            highlight
              ? `text-3xl ${highlightColor ?? 'text-blue-600'}`
              : 'text-2xl text-gray-900'
          }`}
        >
          {value}
        </p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </CardBody>
  </Card>
);

// ─── Custom Tooltip ───────────────────────────────────────────────────────────
const ChartTooltip: React.FC<any> = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-lg px-3 py-2 text-sm">
      {label && <p className="font-semibold text-gray-800 mb-1">{label}</p>}
      {payload.map((p: any, i: number) => (
        <div key={i} className="flex items-center gap-2 text-gray-600">
          <span className="w-2 h-2 rounded-full inline-block" style={{ background: p.color || p.fill }} />
          <span>{p.name ?? p.dataKey}:</span>
          <span className="font-semibold text-gray-900">{p.value}</span>
        </div>
      ))}
    </div>
  );
};

// ─── Main Component ──────────────────────────────────────────────────────────
const PlacementOfficerDashboard: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats]       = useState<any>(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [modalApp, setModalApp] = useState<any>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    api.getDashboard()
      .then(setStats)
      .catch(() => setError('Failed to load placement data. Ensure the PHP server is running.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Loading ──
  if (loading) {
    return (
      <div className="animate-fade-in flex flex-col items-center justify-center py-32 text-gray-400">
        <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm">Loading…</p>
      </div>
    );
  }

  // ── Error ──
  if (error || !stats) {
    return (
      <div className="animate-fade-in flex flex-col items-center justify-center py-32">
        <AlertTriangle className="w-12 h-12 text-red-500 mb-4" />
        <p className="text-red-600 font-medium mb-4 text-sm text-center max-w-xs">
          {error || 'Failed to load placement data.'}
        </p>
        <Button variant="outline" icon={<RefreshCw size={14} />} onClick={load}>Retry</Button>
      </div>
    );
  }

  // ── Derived KPIs ──
  const totalStudents   = stats.totalStudents   ?? 0;
  const placedStudents  = stats.placedStudents  ?? 0;
  const unplaced        = Math.max(0, totalStudents - placedStudents);
  const placementRate   = stats.placementRate   ?? (totalStudents ? Math.round((placedStudents / totalStudents) * 100) : 0);
  const highestPkg      = stats.highestPackage  ?? '42 LPA';
  const averagePkg      = stats.averagePackage  ?? '8.6 LPA';

  const recentApps: any[] = stats.recentApplications ?? [];

  // ── Render ──
  return (
    <div className="animate-fade-in space-y-8 pb-12">

      {/* ── Page header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Placement Statistics</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Academic year 2024–25 · Welcome back, {user?.name ?? 'Officer'}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          icon={<RefreshCw size={14} />}
          onClick={load}
        >
          Refresh
        </Button>
      </div>

      {/* ══ Section 1 — Hero KPI row ══ */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard
          label="Total Students"
          value={totalStudents}
          icon={<Users size={22} />}
          iconBg="bg-blue-50"
          iconColor="text-blue-600"
        />
        <KpiCard
          label="Placed"
          value={placedStudents}
          icon={<UserCheck size={22} />}
          iconBg="bg-green-50"
          iconColor="text-green-600"
        />
        <KpiCard
          label="Unplaced"
          value={unplaced}
          icon={<UserX size={22} />}
          iconBg="bg-rose-50"
          iconColor="text-rose-600"
        />
        <KpiCard
          label="Placement Rate"
          value={`${placementRate}%`}
          icon={<TrendingUp size={22} />}
          iconBg="bg-teal-50"
          iconColor="text-teal-600"
          highlight
          highlightColor={
            placementRate >= 75 ? 'text-green-600'
            : placementRate >= 50 ? 'text-amber-600'
            : 'text-red-600'
          }
        />
        <KpiCard
          label="Highest Package"
          value={highestPkg}
          icon={<Award size={22} />}
          iconBg="bg-amber-50"
          iconColor="text-amber-600"
          sub="CTC offered"
        />
        <KpiCard
          label="Average Package"
          value={averagePkg}
          icon={<DollarSign size={22} />}
          iconBg="bg-indigo-50"
          iconColor="text-indigo-600"
          sub="Median CTC"
        />
      </div>

      {/* ══ Section 2 — Package Distribution ══ */}
      <Card hover className="bg-white rounded-2xl border border-gray-200 shadow-sm">
        <CardHeader>
          <div className="flex items-center gap-2">
            <BarChart2 size={18} className="text-blue-600" />
            <h2 className="text-2xl font-bold text-gray-900">Package Distribution</h2>
          </div>
          <p className="text-sm text-gray-500 mt-1">Students placed across salary bands (LPA)</p>
        </CardHeader>
        <CardBody>
          <div className="overflow-x-auto">
            <div style={{ minWidth: 360 }}>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={PACKAGE_DIST} barSize={38} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                  <XAxis dataKey="range" tick={{ fontSize: 12, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f1f5f9' }} />
                  <Bar dataKey="students" name="Students" fill={BLUE} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* ══ Section 3 — Dept + Companies side-by-side ══ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Dept-wise */}
        <Card hover className="bg-white rounded-2xl border border-gray-200 shadow-sm">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Users size={18} className="text-teal-600" />
              <h2 className="text-2xl font-bold text-gray-900">Department-wise Placement</h2>
            </div>
            <p className="text-sm text-gray-500 mt-1">Placed vs Total students per department</p>
          </CardHeader>
          <CardBody>
            <div className="overflow-x-auto">
              <div style={{ minWidth: 320 }}>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart
                    layout="vertical"
                    data={DEPT_DATA}
                    barSize={10}
                    margin={{ top: 4, right: 24, left: 8, bottom: 4 }}
                  >
                    <XAxis
                      type="number"
                      tick={{ fontSize: 11, fill: '#6b7280' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      dataKey="dept"
                      type="category"
                      tick={{ fontSize: 12, fill: '#374151' }}
                      axisLine={false}
                      tickLine={false}
                      width={36}
                    />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f1f5f9' }} />
                    <Legend
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
                    />
                    <Bar dataKey="total"  name="Total"  fill="#e2e8f0" radius={[0, 4, 4, 0]} barSize={10} />
                    <Bar dataKey="placed" name="Placed" fill={TEAL}    radius={[0, 4, 4, 0]} barSize={10} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </CardBody>
        </Card>

        {/* Company-wise Pie */}
        <Card hover className="bg-white rounded-2xl border border-gray-200 shadow-sm">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Award size={18} className="text-amber-600" />
              <h2 className="text-2xl font-bold text-gray-900">Company-wise Hiring</h2>
            </div>
            <p className="text-sm text-gray-500 mt-1">Top recruiters by offers extended</p>
          </CardHeader>
          <CardBody className="flex justify-center">
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={COMPANY_HIRE}
                  cx="50%"
                  cy="45%"
                  outerRadius={95}
                  innerRadius={48}
                  dataKey="value"
                  nameKey="name"
                  paddingAngle={3}
                  label={({ name, percent }) =>
                    percent > 0.07 ? `${name} ${(percent * 100).toFixed(0)}%` : ''
                  }
                  labelLine={false}
                >
                  {COMPANY_HIRE.map((_entry, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: 12 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>
      </div>

      {/* ══ Section 4 — Year-wise Comparison ══ */}
      <Card hover className="bg-white rounded-2xl border border-gray-200 shadow-sm">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Activity size={18} className="text-indigo-600" />
            <h2 className="text-2xl font-bold text-gray-900">Year-wise Placement Trend</h2>
          </div>
          <p className="text-sm text-gray-500 mt-1">Placement percentage across academic years</p>
        </CardHeader>
        <CardBody>
          <div className="overflow-x-auto">
            <div style={{ minWidth: 360 }}>
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={YEAR_TREND} margin={{ top: 8, right: 24, left: 0, bottom: 4 }}>
                  <XAxis dataKey="year" tick={{ fontSize: 12, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 12, fill: '#6b7280' }}
                    axisLine={false}
                    tickLine={false}
                    domain={[50, 100]}
                    unit="%"
                  />
                  <Tooltip
                    content={<ChartTooltip />}
                    formatter={(v: number) => [`${v}%`, 'Placement Rate']}
                  />
                  <Legend
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{ fontSize: 12 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="rate"
                    name="Placement %"
                    stroke={INDIGO}
                    strokeWidth={2.5}
                    dot={{ r: 5, fill: INDIGO, strokeWidth: 0 }}
                    activeDot={{ r: 7, fill: INDIGO }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* ══ Section 5 — Recent Activity feed ══ */}
      <Card hover className="bg-white rounded-2xl border border-gray-200 shadow-sm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock size={18} className="text-gray-500" />
              <h2 className="text-2xl font-bold text-gray-900">Recent Activity</h2>
            </div>
            {recentApps.length > 0 && (
              <span className="text-xs text-gray-400">{recentApps.length} entries</span>
            )}
          </div>
          <p className="text-sm text-gray-500 mt-1">Latest student application updates</p>
        </CardHeader>
        <CardBody className="p-0">
          {recentApps.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-gray-400">
              <Clock size={32} className="mb-3 opacity-40" />
              <p className="text-sm">No recent applications to display</p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {recentApps.slice(0, 10).map((app: any, idx: number) => {
                const meta = getStatusMeta(app.status);
                const dateStr = app.appliedAt
                  ? new Date(app.appliedAt).toLocaleDateString('en-IN', {
                      day: 'numeric', month: 'short', year: 'numeric',
                    })
                  : app.date ?? '—';

                return (
                  <li key={app.id ?? idx}>
                    <button
                      type="button"
                      onClick={() => setModalApp(app)}
                      className="w-full flex items-center gap-4 px-6 py-4 hover:bg-gray-50 transition-colors text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >
                      {/* Timeline dot */}
                      <div className="relative flex-shrink-0 flex flex-col items-center self-stretch">
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-400 mt-1.5 z-10" />
                        {idx < recentApps.slice(0, 10).length - 1 && (
                          <span className="flex-1 w-px bg-gray-200 mt-1" />
                        )}
                      </div>

                      {/* Avatar */}
                      <InitialsAvatar name={app.studentName ?? 'Student'} />

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">
                          {app.studentName ?? 'Unknown Student'}
                        </p>
                        <p className="text-xs text-gray-500 truncate mt-0.5">
                          {app.jobRole ?? app.role ?? 'Role not specified'} · {app.company ?? '—'}
                        </p>
                      </div>

                      {/* Date */}
                      <span className="text-xs text-gray-400 flex-shrink-0 hidden sm:block">
                        {dateStr}
                      </span>

                      {/* Badge */}
                      <Badge variant={meta.variant} className="flex-shrink-0 flex items-center gap-1">
                        {meta.icon}
                        {meta.label}
                      </Badge>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </CardBody>
      </Card>

      {/* ── Application detail modal ── */}
      <Modal
        open={!!modalApp}
        onClose={() => setModalApp(null)}
        title="Application Detail"
        size="md"
      >
        {modalApp && (
          <div className="px-6 py-5 space-y-4">
            <div className="flex items-center gap-4">
              <InitialsAvatar name={modalApp.studentName ?? 'Student'} />
              <div>
                <p className="font-bold text-gray-900">{modalApp.studentName}</p>
                <p className="text-sm text-gray-500">{modalApp.email ?? 'No email on record'}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide mb-0.5">Company</p>
                <p className="font-medium text-gray-900">{modalApp.company ?? '—'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide mb-0.5">Role</p>
                <p className="font-medium text-gray-900">{modalApp.jobRole ?? modalApp.role ?? '—'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide mb-0.5">Status</p>
                <Badge variant={getStatusMeta(modalApp.status).variant}>
                  {getStatusMeta(modalApp.status).label}
                </Badge>
              </div>
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide mb-0.5">Applied On</p>
                <p className="font-medium text-gray-900">
                  {modalApp.appliedAt
                    ? new Date(modalApp.appliedAt).toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'long', year: 'numeric',
                      })
                    : modalApp.date ?? '—'}
                </p>
              </div>
            </div>
            {modalApp.notes && (
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Notes</p>
                <p className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3">{modalApp.notes}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default PlacementOfficerDashboard;

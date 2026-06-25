import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  RefreshCw,
  Search,
  Briefcase,
  Calendar,
  CheckCircle,
  Circle,
  XCircle,
  Clock,
  ChevronDown,
  ChevronUp,
  FileText,
  Inbox,
} from 'lucide-react';
import Card, { CardHeader, CardBody, CardFooter } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Application {
  id: string;
  studentId?: string;
  student_id?: string;
  companyName?: string;
  company?: string;
  eventTitle?: string;
  jobRole?: string;
  role?: string;
  appliedDate?: string;
  created_at?: string;
  status: 'pending' | 'reviewing' | 'interview' | 'accepted' | 'rejected';
  notes?: string;
}

// ---------------------------------------------------------------------------
// Timeline stage definitions
// ---------------------------------------------------------------------------

type StageState = 'completed' | 'current' | 'future' | 'rejected';

interface Stage {
  label: string;
  key: string;
}

const ALL_STAGES: Stage[] = [
  { label: 'Applied',             key: 'applied' },
  { label: 'Resume Shortlisted',  key: 'shortlisted' },
  { label: 'OA Scheduled',        key: 'oa_scheduled' },
  { label: 'OA Cleared',          key: 'oa_cleared' },
  { label: 'Interview Round 1',   key: 'interview_1' },
  { label: 'Interview Round 2',   key: 'interview_2' },
  { label: 'HR Round',            key: 'hr_round' },
  { label: 'Offer Extended',      key: 'offer' },
  { label: 'Selected',            key: 'selected' },
];

// Map app.status → how many stages are "done"
// rejected gets special treatment: stages up to rejection point then red Rejected node
const STATUS_COMPLETED_COUNT: Record<string, number> = {
  pending:   1,
  reviewing: 2,
  interview: 5, // through Interview Round 1
  accepted:  9, // all done
  rejected:  2, // resume shortlisted then rejected (conservative)
};

function getStageStates(status: Application['status']): StageState[] {
  if (status === 'rejected') {
    const doneBefore = STATUS_COMPLETED_COUNT['rejected']; // 2
    return ALL_STAGES.map((_, i) => {
      if (i < doneBefore) return 'completed';
      if (i === doneBefore) return 'rejected';
      return 'future';
    });
  }
  const done = STATUS_COMPLETED_COUNT[status] ?? 1;
  return ALL_STAGES.map((_, i) => {
    if (i < done - 1) return 'completed';
    if (i === done - 1) return 'current';
    return 'future';
  });
}

// ---------------------------------------------------------------------------
// Status badge config
// ---------------------------------------------------------------------------

const STATUS_BADGE: Record<string, { variant: 'primary' | 'secondary' | 'accent' | 'success' | 'warning' | 'error'; label: string }> = {
  pending:   { variant: 'primary',  label: 'Pending' },
  reviewing: { variant: 'accent',   label: 'Under Review' },
  interview: { variant: 'secondary',label: 'In Interview' },
  accepted:  { variant: 'success',  label: 'Selected' },
  rejected:  { variant: 'error',    label: 'Rejected' },
};

// ---------------------------------------------------------------------------
// Helper: get company name / role / date from varying API shapes
// ---------------------------------------------------------------------------

function getCompany(app: Application): string {
  return app.companyName || app.company || 'Unknown Company';
}
function getRole(app: Application): string {
  return app.eventTitle || app.jobRole || app.role || 'Unknown Role';
}
function getAppliedDate(app: Application): string {
  const raw = app.appliedDate || app.created_at;
  if (!raw) return '—';
  return new Date(raw).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
function getStudentId(app: Application): string {
  return app.studentId || app.student_id || '';
}

// ---------------------------------------------------------------------------
// Initials avatar
// ---------------------------------------------------------------------------

const InitialsAvatar: React.FC<{ name: string }> = ({ name }) => {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('');
  return (
    <div
      className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm flex-shrink-0"
      style={{ background: 'linear-gradient(135deg,#3b82f6,#0d9488)' }}
    >
      {initials}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Timeline node icon
// ---------------------------------------------------------------------------

const TimelineNode: React.FC<{ state: StageState; isLast: boolean }> = ({ state }) => {
  if (state === 'completed') {
    return (
      <div className="w-7 h-7 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0 z-10">
        <CheckCircle size={14} className="text-white" />
      </div>
    );
  }
  if (state === 'current') {
    return (
      <div className="relative flex-shrink-0 z-10">
        <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center animate-pulse">
          <Clock size={13} className="text-white" />
        </div>
      </div>
    );
  }
  if (state === 'rejected') {
    return (
      <div className="w-7 h-7 rounded-full bg-red-500 flex items-center justify-center flex-shrink-0 z-10">
        <XCircle size={14} className="text-white" />
      </div>
    );
  }
  // future
  return (
    <div className="w-7 h-7 rounded-full border-2 border-gray-200 bg-white flex items-center justify-center flex-shrink-0 z-10">
      <Circle size={10} className="text-gray-300" />
    </div>
  );
};

// ---------------------------------------------------------------------------
// Timeline component
// ---------------------------------------------------------------------------

const ApplicationTimeline: React.FC<{ status: Application['status'] }> = ({ status }) => {
  const states = getStageStates(status);

  const stages = status === 'rejected'
    ? [
        ...ALL_STAGES.slice(0, STATUS_COMPLETED_COUNT['rejected']),
        { label: 'Rejected', key: 'rejected_node' },
      ]
    : ALL_STAGES;

  const displayStates: StageState[] = status === 'rejected'
    ? [...states.slice(0, STATUS_COMPLETED_COUNT['rejected']), 'rejected']
    : states;

  return (
    <div className="mt-4 pl-2">
      {stages.map((stage, i) => {
        const st = displayStates[i] ?? 'future';
        const isLast = i === stages.length - 1;
        const labelColor =
          st === 'completed' ? 'text-green-700 font-medium' :
          st === 'current'   ? 'text-blue-700 font-semibold' :
          st === 'rejected'  ? 'text-red-600 font-semibold' :
          'text-gray-400';

        return (
          <div key={stage.key} className="flex items-start gap-3">
            {/* Left column: node + connector line */}
            <div className="flex flex-col items-center">
              <TimelineNode state={st} isLast={isLast} />
              {!isLast && (
                <div
                  className={`w-0.5 flex-1 min-h-[24px] mt-0.5 ${
                    st === 'completed' ? 'bg-green-300' :
                    st === 'current'   ? 'bg-gradient-to-b from-blue-400 to-gray-200' :
                    st === 'rejected'  ? 'bg-red-200' :
                    'bg-gray-200'
                  }`}
                />
              )}
            </div>
            {/* Label */}
            <p className={`text-sm leading-7 ${labelColor}`}>
              {stage.label}
              {st === 'current' && (
                <span className="ml-2 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                  Current
                </span>
              )}
            </p>
          </div>
        );
      })}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Application card
// ---------------------------------------------------------------------------

const ApplicationCard: React.FC<{ app: Application; isAdmin: boolean }> = ({ app, isAdmin }) => {
  const [expanded, setExpanded] = useState(false);
  const badgeCfg = STATUS_BADGE[app.status] || STATUS_BADGE.pending;
  const company = getCompany(app);
  const role = getRole(app);
  const date = getAppliedDate(app);

  return (
    <Card className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      <CardHeader className="px-5 py-4 border-b border-gray-100">
        <div className="flex items-start gap-3">
          <InitialsAvatar name={company} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="text-base font-bold text-gray-900 truncate">{company}</h3>
              <Badge variant={badgeCfg.variant}>{badgeCfg.label}</Badge>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="flex items-center gap-1 text-sm text-gray-500">
                <Briefcase size={13} className="text-gray-400" />
                {role}
              </span>
              <span className="flex items-center gap-1 text-sm text-gray-500">
                <Calendar size={13} className="text-gray-400" />
                {date}
              </span>
            </div>
            {isAdmin && app.studentId && (
              <p className="mt-1 text-xs text-gray-400">Student ID: {getStudentId(app)}</p>
            )}
          </div>
        </div>
      </CardHeader>

      <CardBody className="px-5 py-0">
        {/* Collapsed preview: show current stage label */}
        {!expanded && (
          <div className="py-3 flex items-center gap-2 text-sm text-gray-500">
            <span className="text-gray-400 text-xs uppercase tracking-wide font-medium">Current stage</span>
            <span className="text-gray-700 font-medium">
              {(() => {
                const states = getStageStates(app.status);
                if (app.status === 'rejected') return 'Rejected';
                const idx = states.lastIndexOf('current');
                return idx >= 0 ? ALL_STAGES[idx].label : ALL_STAGES[0].label;
              })()}
            </span>
          </div>
        )}
        {expanded && <ApplicationTimeline status={app.status} />}
        {expanded && app.notes && (
          <p className="mt-3 mb-2 text-sm text-gray-500">
            <span className="font-medium text-gray-700">Notes: </span>{app.notes}
          </p>
        )}
      </CardBody>

      <CardFooter className="px-5 py-3 bg-gray-50 border-t border-gray-100">
        <button
          onClick={() => setExpanded(v => !v)}
          className="flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-800 font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded transition-colors"
        >
          {expanded ? (
            <><ChevronUp size={15} /> Hide Timeline</>
          ) : (
            <><ChevronDown size={15} /> View Full Timeline</>
          )}
        </button>
      </CardFooter>
    </Card>
  );
};

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

const FILTER_OPTIONS = ['all', 'pending', 'reviewing', 'interview', 'accepted', 'rejected'];

const ApplicationTracker: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [detailApp, setDetailApp] = useState<Application | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    const fetcher = isAdmin
      ? api.getApplications()
      : user?.id
        ? api.getApplicationsByStudent(String(user.id))
        : Promise.resolve([]);
    fetcher
      .then(setApplications)
      .catch(() => setError('Failed to load applications. Please check your connection and try again.'))
      .finally(() => setLoading(false));
  }, [isAdmin, user?.id]);

  useEffect(() => { load(); }, [load]);

  const filtered = applications.filter(app => {
    const company = getCompany(app).toLowerCase();
    const role = getRole(app).toLowerCase();
    const term = searchTerm.toLowerCase();
    const matchSearch = !term || company.includes(term) || role.includes(term);
    const matchStatus = statusFilter === 'all' || app.status === statusFilter;
    return matchSearch && matchStatus;
  });

  // ---------------------------------------------------------------------------
  // Loading state
  // ---------------------------------------------------------------------------
  if (loading) {
    return (
      <div className="animate-fade-in flex flex-col items-center justify-center py-28 gap-3 text-gray-400">
        <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <span className="text-sm">Loading…</span>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // Error state
  // ---------------------------------------------------------------------------
  if (error) {
    return (
      <div className="animate-fade-in flex flex-col items-center justify-center py-28 gap-4">
        <AlertTriangle className="w-12 h-12 text-red-500" />
        <p className="text-red-600 font-medium text-center max-w-sm">{error}</p>
        <Button variant="outline" icon={<RefreshCw size={15} />} onClick={load}>Retry</Button>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <div className="animate-fade-in">

      {/* ---- Header ---- */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-gray-900">Application Tracker</h1>
          <span className="inline-flex items-center justify-center text-xs font-semibold bg-blue-100 text-blue-700 rounded-full px-2.5 py-0.5 min-w-[28px]">
            {applications.length}
          </span>
        </div>
        <Button variant="outline" size="sm" icon={<RefreshCw size={14} />} onClick={load}>
          Refresh
        </Button>
      </div>

      {/* ---- Search + Filter ---- */}
      <Card className="bg-white rounded-2xl border border-gray-200 shadow-sm mb-6">
        <CardBody className="px-4 py-4">
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Search */}
            <div className="flex-1 relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              <input
                type="text"
                className="input pl-9 w-full"
                placeholder="Search by company or role…"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
            {/* Status filters */}
            <div className="flex flex-wrap gap-1.5">
              {FILTER_OPTIONS.map(s => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`text-xs font-medium px-3 py-1.5 rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                    statusFilter === s
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {s === 'all' ? 'All' : STATUS_BADGE[s]?.label ?? s}
                </button>
              ))}
            </div>
          </div>
        </CardBody>
      </Card>

      {/* ---- Results count ---- */}
      {!loading && (
        <p className="text-sm text-gray-500 mb-4">
          Showing <span className="font-semibold text-gray-700">{filtered.length}</span> of{' '}
          <span className="font-semibold text-gray-700">{applications.length}</span> applications
        </p>
      )}

      {/* ---- Application Cards ---- */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
          <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center">
            <Inbox size={28} className="text-gray-400" />
          </div>
          <div>
            <p className="text-lg font-semibold text-gray-700">No applications yet</p>
            <p className="text-sm text-gray-500 mt-1">
              {searchTerm || statusFilter !== 'all'
                ? 'Try adjusting your search or filter.'
                : "You haven't applied to any jobs. Head over to the Job Portal to get started."}
            </p>
          </div>
          {!searchTerm && statusFilter === 'all' && (
            <Link to="/events">
              <Button variant="primary" icon={<FileText size={15} />}>
                Browse Job Portal
              </Button>
            </Link>
          )}
          {(searchTerm || statusFilter !== 'all') && (
            <Button
              variant="outline"
              onClick={() => { setSearchTerm(''); setStatusFilter('all'); }}
            >
              Clear Filters
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filtered.map(app => (
            <ApplicationCard
              key={app.id}
              app={app}
              isAdmin={isAdmin}
            />
          ))}
        </div>
      )}

      {/* ---- Detail Modal (admin: full application detail) ---- */}
      <Modal
        open={!!detailApp}
        onClose={() => setDetailApp(null)}
        title="Application Detail"
        size="md"
      >
        {detailApp && (
          <div className="px-6 py-5 space-y-4">
            <div className="flex items-center gap-3">
              <InitialsAvatar name={getCompany(detailApp)} />
              <div>
                <p className="font-bold text-gray-900">{getCompany(detailApp)}</p>
                <p className="text-sm text-gray-500">{getRole(detailApp)}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-gray-400 text-xs uppercase tracking-wide font-medium mb-0.5">Status</p>
                <Badge variant={STATUS_BADGE[detailApp.status]?.variant ?? 'primary'}>
                  {STATUS_BADGE[detailApp.status]?.label ?? detailApp.status}
                </Badge>
              </div>
              <div>
                <p className="text-gray-400 text-xs uppercase tracking-wide font-medium mb-0.5">Applied</p>
                <p className="text-gray-700 font-medium">{getAppliedDate(detailApp)}</p>
              </div>
              {isAdmin && (
                <div className="col-span-2">
                  <p className="text-gray-400 text-xs uppercase tracking-wide font-medium mb-0.5">Student ID</p>
                  <p className="text-gray-700 font-medium font-mono text-xs">{getStudentId(detailApp)}</p>
                </div>
              )}
              {detailApp.notes && (
                <div className="col-span-2">
                  <p className="text-gray-400 text-xs uppercase tracking-wide font-medium mb-0.5">Notes</p>
                  <p className="text-gray-700">{detailApp.notes}</p>
                </div>
              )}
            </div>
            <div>
              <p className="text-gray-400 text-xs uppercase tracking-wide font-medium mb-1">Timeline</p>
              <ApplicationTimeline status={detailApp.status} />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ApplicationTracker;

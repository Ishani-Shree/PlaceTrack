import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  CalendarClock,
  BadgeCheck,
  AlertTriangle,
  RefreshCw,
  Briefcase,
  PlusCircle,
  CalendarPlus,
  Send,
  BarChart3,
  Eye,
  Pencil,
  XCircle,
  FileText,
  ChevronRight,
} from 'lucide-react';
import Card, { CardHeader, CardBody, CardFooter } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

// ─── helpers ────────────────────────────────────────────────────────────────

const STATUS_BADGE: Record<string, 'primary' | 'warning' | 'accent' | 'success' | 'error'> = {
  pending: 'primary',
  reviewing: 'warning',
  interview: 'accent',
  accepted: 'success',
  selected: 'success',
  rejected: 'error',
  offered: 'success',
  closed: 'error',
  open: 'success',
  active: 'success',
  draft: 'warning',
};

function getInitials(name: string): string {
  if (!name) return '??';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatDate(dateStr: string | undefined): string {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

function capitalize(s: string): string {
  if (!s) return '';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// ─── Initials avatar ────────────────────────────────────────────────────────

const InitialsAvatar: React.FC<{ name: string }> = ({ name }) => (
  <div
    className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0 select-none"
    style={{ background: 'linear-gradient(135deg,#3b82f6,#0d9488)' }}
    aria-label={`Avatar for ${name}`}
  >
    {getInitials(name)}
  </div>
);

// ─── Stat card ───────────────────────────────────────────────────────────────

interface StatCardProps {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  delay?: string;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, icon, iconBg, iconColor, delay }) => (
  <Card className="animate-slide-up" style={delay ? { animationDelay: delay } : undefined}>
    <CardBody className="flex items-center gap-4">
      <div className={`flex items-center justify-center w-12 h-12 rounded-full ${iconBg} ${iconColor} flex-shrink-0`}>
        {icon}
      </div>
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-2xl font-bold text-gray-900 font-variant-numeric tabular-nums">{value}</p>
      </div>
    </CardBody>
  </Card>
);

// ─── Funnel bar ──────────────────────────────────────────────────────────────

interface FunnelStageProps {
  label: string;
  count: number;
  max: number;
  color: string;
  bg: string;
}

const FunnelBar: React.FC<FunnelStageProps> = ({ label, count, max, color, bg }) => {
  const pct = max > 0 ? Math.max(4, Math.round((count / max) * 100)) : 4;
  return (
    <div className="flex items-center gap-3 group">
      <span className="text-xs text-gray-500 w-24 text-right flex-shrink-0">{label}</span>
      <div className="flex-1 h-7 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${bg} flex items-center px-3 transition-all duration-500`}
          style={{ width: `${pct}%` }}
          title={`${count} candidates`}
        >
          {pct > 12 && (
            <span className={`text-xs font-semibold ${color}`}>{count}</span>
          )}
        </div>
      </div>
      {pct <= 12 && (
        <span className={`text-xs font-semibold ${color} w-6`}>{count}</span>
      )}
    </div>
  );
};

// ─── Quick action card ───────────────────────────────────────────────────────

interface QuickActionProps {
  label: string;
  description: string;
  icon: React.ReactNode;
  gradient: string;
  onClick?: () => void;
  to?: string;
}

const QuickAction: React.FC<QuickActionProps> = ({ label, description, icon, gradient, onClick, to }) => {
  const inner = (
    <div
      className="rounded-2xl p-5 cursor-pointer group transition-transform hover:-translate-y-0.5 hover:shadow-md"
      style={{ background: gradient }}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onClick?.()}
      aria-label={label}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-white">
          {icon}
        </div>
        <ChevronRight size={16} className="text-white/60 group-hover:text-white transition-colors" />
      </div>
      <p className="text-sm font-semibold text-white">{label}</p>
      <p className="text-xs text-white/70 mt-0.5">{description}</p>
    </div>
  );

  if (to) return <Link to={to}>{inner}</Link>;
  return inner;
};

// ─── Main component ──────────────────────────────────────────────────────────

const RecruiterDashboard: React.FC = () => {
  const { user } = useAuth();

  const [applications, setApplications] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal states
  const [interviewModalOpen, setInterviewModalOpen] = useState(false);
  const [offerModalOpen, setOfferModalOpen] = useState(false);
  const [analyticsModalOpen, setAnalyticsModalOpen] = useState(false);
  const [resumeModalOpen, setResumeModalOpen] = useState(false);
  const [resumeApplicant, setResumeApplicant] = useState<any>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    Promise.all([api.getApplications(), api.getEvents()])
      .then(([apps, evts]) => {
        setApplications(apps);
        setJobs(evts);
      })
      .catch(() => setError('Failed to load dashboard data. Please check server connection.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── computed stats ──
  const totalApplicants = applications.length;
  const shortlisted = applications.filter(
    (a) => ['reviewing', 'shortlisted', 'interview'].includes(a.status)
  ).length;
  const interviewScheduled = applications.filter((a) => a.status === 'interview').length;
  const offersExtended = applications.filter(
    (a) => ['accepted', 'selected', 'offered'].includes(a.status)
  ).length;

  // ── funnel counts ──
  const funnelApplied = totalApplicants;
  const funnelScreened = applications.filter(
    (a) => !['pending'].includes(a.status)
  ).length;
  const funnelInterview = interviewScheduled;
  const funnelOffer = offersExtended;
  const funnelJoined = applications.filter((a) => a.status === 'selected').length;
  const funnelMax = Math.max(funnelApplied, 1);

  // ── recent applicants (latest 5) ──
  const recentApplicants = [...applications]
    .sort((a, b) => {
      const da = a.appliedDate ? new Date(a.appliedDate).getTime() : 0;
      const db = b.appliedDate ? new Date(b.appliedDate).getTime() : 0;
      return db - da;
    })
    .slice(0, 5);

  // ─── loading state ──────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="animate-fade-in flex flex-col items-center justify-center py-28 text-gray-400">
        <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm text-gray-500">Loading…</p>
      </div>
    );
  }

  // ─── error state ────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="animate-fade-in flex flex-col items-center justify-center py-28">
        <AlertTriangle className="w-12 h-12 text-red-400 mb-4" />
        <p className="text-red-600 font-medium mb-5 text-center max-w-md">{error}</p>
        <Button variant="outline" icon={<RefreshCw size={15} />} onClick={load}>
          Retry
        </Button>
      </div>
    );
  }

  // ─── main render ────────────────────────────────────────────────────────
  return (
    <div className="animate-fade-in space-y-8">

      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Recruiter Dashboard
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Welcome back{user?.name ? `, ${user.name.split(' ')[0]}` : ''}. Here's your hiring snapshot.
          </p>
        </div>
        <Link to="/events">
          <Button variant="primary" icon={<PlusCircle size={16} />}>
            Post New Job
          </Button>
        </Link>
      </div>

      {/* ── Section 1: Stats row ─────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          label="Total Applicants"
          value={totalApplicants}
          icon={<Users size={22} />}
          iconBg="bg-blue-100"
          iconColor="text-blue-600"
          delay="0.05s"
        />
        <StatCard
          label="Shortlisted"
          value={shortlisted}
          icon={<UserCheck size={22} />}
          iconBg="bg-teal-100"
          iconColor="text-teal-600"
          delay="0.1s"
        />
        <StatCard
          label="Interview Scheduled"
          value={interviewScheduled}
          icon={<CalendarClock size={22} />}
          iconBg="bg-amber-100"
          iconColor="text-amber-600"
          delay="0.15s"
        />
        <StatCard
          label="Offers Extended"
          value={offersExtended}
          icon={<BadgeCheck size={22} />}
          iconBg="bg-green-100"
          iconColor="text-green-600"
          delay="0.2s"
        />
      </div>

      {/* ── Section 2: Job Postings table ───────────────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-gray-900">My Job Postings</h2>
          <Link to="/events">
            <Button variant="outline" size="sm" icon={<PlusCircle size={14} />}>
              Post New Job
            </Button>
          </Link>
        </div>

        <Card hover={false}>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {['Job Role', 'Status', 'Applicants', 'Deadline', 'Actions'].map((h) => (
                    <th
                      key={h}
                      className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {jobs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-sm text-gray-400">
                      No job postings yet.{' '}
                      <Link to="/events" className="text-blue-600 hover:underline font-medium">
                        Create one
                      </Link>
                    </td>
                  </tr>
                )}
                {jobs.map((job) => {
                  const jobApplicants = applications.filter(
                    (a) => String(a.eventId) === String(job.id)
                  ).length;
                  const jobStatus = job.status || (job.deadline && new Date(job.deadline) < new Date() ? 'closed' : 'open');
                  return (
                    <tr key={job.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
                            <Briefcase size={14} />
                          </div>
                          <span className="text-sm font-medium text-gray-900">
                            {job.title || job.name || 'Untitled Role'}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <Badge variant={STATUS_BADGE[jobStatus] ?? 'primary'}>
                          {capitalize(jobStatus)}
                        </Badge>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="text-sm font-semibold text-gray-900 tabular-nums">
                          {jobApplicants}
                        </span>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(job.deadline || job.date)}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Link to={`/events/${job.id}`}>
                            <Button variant="outline" size="sm" icon={<Eye size={13} />}>
                              View
                            </Button>
                          </Link>
                          <Link to={`/events/${job.id}`}>
                            <Button variant="secondary" size="sm" icon={<Pencil size={13} />}>
                              Edit
                            </Button>
                          </Link>
                          <Button
                            variant="error"
                            size="sm"
                            icon={<XCircle size={13} />}
                            disabled={jobStatus === 'closed'}
                            onClick={() => {/* close job placeholder */}}
                          >
                            Close
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* ── Section 3 + 4: Applicants & Quick Actions ────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Recent Applicants */}
        <div className="lg:col-span-2">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Recent Applicants</h2>
          <Card hover={false}>
            <CardBody className="p-0">
              {recentApplicants.length === 0 ? (
                <div className="px-6 py-10 text-center text-sm text-gray-400">
                  No applicants yet.
                </div>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {recentApplicants.map((app) => (
                    <li key={app.id} className="flex items-center justify-between gap-3 px-5 py-4 hover:bg-gray-50 transition-colors">
                      <div className="flex items-center gap-3 min-w-0">
                        <InitialsAvatar name={app.studentName || 'Unknown'} />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-gray-900 truncate">
                            {app.studentName || 'Unknown Student'}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {app.eventTitle || app.jobRole || 'Role not specified'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0">
                        <span className="text-xs text-gray-400 hidden sm:block">
                          {formatDate(app.appliedDate)}
                        </span>
                        <Badge variant={STATUS_BADGE[app.status] ?? 'primary'}>
                          {capitalize(app.status || 'pending')}
                        </Badge>
                        <Button
                          variant="outline"
                          size="sm"
                          icon={<FileText size={13} />}
                          onClick={() => {
                            setResumeApplicant(app);
                            setResumeModalOpen(true);
                          }}
                        >
                          Resume
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
            {recentApplicants.length > 0 && (
              <CardFooter className="flex justify-end">
                <Link to="/applications">
                  <Button variant="outline" size="sm" icon={<ChevronRight size={14} />} iconPosition="right">
                    View All Applicants
                  </Button>
                </Link>
              </CardFooter>
            )}
          </Card>
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-3">
            <QuickAction
              label="Post New Job"
              description="Create a new job listing"
              icon={<PlusCircle size={18} />}
              gradient="linear-gradient(135deg,#2563eb,#1d4ed8)"
              to="/events"
            />
            <QuickAction
              label="Schedule Interview"
              description="Set up interview slots"
              icon={<CalendarPlus size={18} />}
              gradient="linear-gradient(135deg,#0d9488,#0f766e)"
              onClick={() => setInterviewModalOpen(true)}
            />
            <QuickAction
              label="Send Offer Letter"
              description="Dispatch offer to candidate"
              icon={<Send size={18} />}
              gradient="linear-gradient(135deg,#d97706,#b45309)"
              onClick={() => setOfferModalOpen(true)}
            />
            <QuickAction
              label="View Analytics"
              description="Placement metrics & trends"
              icon={<BarChart3 size={18} />}
              gradient="linear-gradient(135deg,#7c3aed,#6d28d9)"
              onClick={() => setAnalyticsModalOpen(true)}
            />
          </div>
        </div>
      </div>

      {/* ── Section 5: Hiring Funnel ─────────────────────────────────────── */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Hiring Funnel</h2>
        <Card hover={false}>
          <CardBody className="space-y-3">
            <FunnelBar label="Applied" count={funnelApplied} max={funnelMax} color="text-blue-700" bg="bg-blue-200" />
            <FunnelBar label="Screened" count={funnelScreened} max={funnelMax} color="text-teal-700" bg="bg-teal-200" />
            <FunnelBar label="Interview" count={funnelInterview} max={funnelMax} color="text-amber-700" bg="bg-amber-200" />
            <FunnelBar label="Offer" count={funnelOffer} max={funnelMax} color="text-green-700" bg="bg-green-200" />
            <FunnelBar label="Joined" count={funnelJoined} max={funnelMax} color="text-purple-700" bg="bg-purple-200" />
          </CardBody>
          <CardFooter>
            <p className="text-xs text-gray-400">
              Funnel based on live application statuses. Screened = any status beyond "pending".
            </p>
          </CardFooter>
        </Card>
      </div>

      {/* ── Modals ──────────────────────────────────────────────────────── */}

      {/* Resume modal */}
      <Modal
        open={resumeModalOpen}
        onClose={() => { setResumeModalOpen(false); setResumeApplicant(null); }}
        title={`Resume — ${resumeApplicant?.studentName || 'Applicant'}`}
        size="md"
      >
        <div className="px-6 py-6 space-y-4">
          {resumeApplicant && (
            <>
              <div className="flex items-center gap-4">
                <InitialsAvatar name={resumeApplicant.studentName || 'Unknown'} />
                <div>
                  <p className="font-semibold text-gray-900">{resumeApplicant.studentName}</p>
                  <p className="text-sm text-gray-500">
                    {resumeApplicant.eventTitle || resumeApplicant.jobRole || 'Applied role'}
                  </p>
                </div>
              </div>
              <div className="rounded-xl bg-gray-50 border border-gray-200 p-5 text-sm text-gray-500 text-center">
                <FileText size={32} className="mx-auto mb-2 text-gray-300" />
                <p>Resume document is not yet stored in the system.</p>
                <p className="mt-1 text-xs">This is a placeholder — integrate document storage to display PDF resumes here.</p>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => { setResumeModalOpen(false); setResumeApplicant(null); }}>
                  Close
                </Button>
                <Link to={`/applications`}>
                  <Button variant="primary">View Full Application</Button>
                </Link>
              </div>
            </>
          )}
        </div>
      </Modal>

      {/* Schedule Interview modal */}
      <Modal open={interviewModalOpen} onClose={() => setInterviewModalOpen(false)} title="Schedule Interview" size="md">
        <div className="px-6 py-6 space-y-4">
          <p className="text-sm text-gray-500">
            Interview scheduling is a placeholder. Connect this to your calendar integration to send invites to shortlisted candidates.
          </p>
          <div className="rounded-xl bg-teal-50 border border-teal-100 p-4 text-sm text-teal-700">
            <CalendarPlus size={18} className="mb-2" />
            You have <strong>{interviewScheduled}</strong> interview{interviewScheduled !== 1 ? 's' : ''} already scheduled.
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setInterviewModalOpen(false)}>Close</Button>
            <Link to="/applications">
              <Button variant="secondary">Go to Applications</Button>
            </Link>
          </div>
        </div>
      </Modal>

      {/* Send Offer modal */}
      <Modal open={offerModalOpen} onClose={() => setOfferModalOpen(false)} title="Send Offer Letter" size="md">
        <div className="px-6 py-6 space-y-4">
          <p className="text-sm text-gray-500">
            Offer letter dispatch is a placeholder. Integrate with your document management system to generate and send offer PDFs.
          </p>
          <div className="rounded-xl bg-amber-50 border border-amber-100 p-4 text-sm text-amber-700">
            <BadgeCheck size={18} className="mb-2" />
            <strong>{offersExtended}</strong> offer{offersExtended !== 1 ? 's' : ''} have been extended so far this cycle.
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOfferModalOpen(false)}>Close</Button>
            <Link to="/applications">
              <Button variant="accent">View Accepted Candidates</Button>
            </Link>
          </div>
        </div>
      </Modal>

      {/* Analytics modal */}
      <Modal open={analyticsModalOpen} onClose={() => setAnalyticsModalOpen(false)} title="View Analytics" size="lg">
        <div className="px-6 py-6 space-y-5">
          <p className="text-sm text-gray-500">
            Advanced analytics are a placeholder. Below is a quick summary computed from live data.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Conversion Rate', value: totalApplicants > 0 ? `${Math.round((offersExtended / totalApplicants) * 100)}%` : '—' },
              { label: 'Interview Rate', value: totalApplicants > 0 ? `${Math.round((interviewScheduled / totalApplicants) * 100)}%` : '—' },
              { label: 'Open Roles', value: jobs.filter((j) => (j.status || 'open') === 'open').length },
              { label: 'Avg. per Role', value: jobs.length > 0 ? (totalApplicants / jobs.length).toFixed(1) : '—' },
            ].map((m) => (
              <div key={m.label} className="rounded-xl bg-gray-50 border border-gray-200 p-4 text-center">
                <p className="text-xl font-bold text-gray-900 tabular-nums">{m.value}</p>
                <p className="text-xs text-gray-500 mt-1">{m.label}</p>
              </div>
            ))}
          </div>
          <div className="flex justify-end pt-2">
            <Button variant="outline" onClick={() => setAnalyticsModalOpen(false)}>Close</Button>
          </div>
        </div>
      </Modal>

    </div>
  );
};

export default RecruiterDashboard;

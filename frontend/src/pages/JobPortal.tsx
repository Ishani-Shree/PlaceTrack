import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  AlertTriangle,
  RefreshCw,
  MapPin,
  Clock,
  Briefcase,
  ArrowUpDown,
  CheckCircle2,
  ChevronRight,
  SlidersHorizontal,
  X,
  IndianRupee,
  Calendar,
  Inbox,
  Send,
} from 'lucide-react';
import Card, { CardBody, CardFooter } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

// ─── Types ────────────────────────────────────────────────────────────────────
interface JobRole {
  salaryMin?: number;
  salaryMax?: number;
  jobType?: string;
}

interface Event {
  id: string;
  title: string;
  companyName?: string;
  companyId?: string;
  location?: string;
  date?: string;
  registrationDeadline?: string;
  status?: string;
  description?: string;
  jobRoles?: JobRole[];
}

interface Filters {
  packageMin: number;
  packageMax: number;
  jobTypes: string[];
  status: string;
  location: string;
}

type SortKey = 'package_desc' | 'deadline_asc' | 'date_desc';

// ─── Constants ────────────────────────────────────────────────────────────────
const JOB_TYPES = ['Full-time', 'Part-time', 'Internship', 'Contract'];
const JOB_TYPE_MAP: Record<string, string> = {
  'Full-time': 'full-time',
  'Part-time': 'part-time',
  'Internship': 'internship',
  'Contract': 'contract',
};

const STATUS_OPTIONS = ['upcoming', 'ongoing'];

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'package_desc', label: 'Package: High to Low' },
  { value: 'deadline_asc', label: 'Deadline: Soonest First' },
  { value: 'date_desc', label: 'Date: Newest First' },
];

const STATUS_VARIANT: Record<string, 'primary' | 'success' | 'secondary' | 'error'> = {
  upcoming: 'primary',
  ongoing: 'success',
  completed: 'secondary',
  cancelled: 'error',
};

const DEFAULT_FILTERS: Filters = {
  packageMin: 0,
  packageMax: 50,
  jobTypes: [],
  status: 'all',
  location: '',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getInitials(name: string): string {
  return name
    .split(' ')
    .map(w => w[0] ?? '')
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function getDaysLeft(deadline?: string): number | null {
  if (!deadline) return null;
  const diff = new Date(deadline).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function getLPA(value?: number): number {
  if (!value) return 0;
  // Values stored as actual rupees (e.g. 400000) or already in LPA (e.g. 12)
  return value > 1000 ? Math.round((value / 100000) * 10) / 10 : value;
}

function formatLPA(min?: number, max?: number): string {
  const lo = getLPA(min);
  const hi = getLPA(max);
  if (!lo && !hi) return 'Not disclosed';
  if (!hi || lo === hi) return `₹${lo} LPA`;
  return `₹${lo}–${hi} LPA`;
}

function jobTypeLabel(type?: string): string {
  if (!type) return 'Full-time';
  return type.charAt(0).toUpperCase() + type.slice(1).replace('-', ' ');
}

function jobTypeBadgeVariant(type?: string): 'primary' | 'secondary' | 'accent' | 'success' {
  const map: Record<string, 'primary' | 'secondary' | 'accent' | 'success'> = {
    'full-time': 'primary',
    'part-time': 'secondary',
    'internship': 'accent',
    'contract': 'success',
  };
  return map[type ?? ''] ?? 'primary';
}

// ─── Subcomponents ────────────────────────────────────────────────────────────

interface DeadlineChipProps {
  deadline?: string;
}
const DeadlineChip: React.FC<DeadlineChipProps> = ({ deadline }) => {
  const days = getDaysLeft(deadline);
  if (days === null) return null;

  if (days < 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-400">
        <Clock size={11} /> Closed
      </span>
    );
  }
  const urgent = days < 3;
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${
        urgent
          ? 'bg-red-50 text-red-600'
          : 'bg-amber-50 text-amber-700'
      }`}
    >
      <Clock size={11} />
      {days === 0 ? 'Due today' : `${days}d left`}
    </span>
  );
};

interface CompanyAvatarProps {
  name?: string;
  size?: 'sm' | 'md';
}
const CompanyAvatar: React.FC<CompanyAvatarProps> = ({ name = '?', size = 'md' }) => {
  const dim = size === 'sm' ? 'w-8 h-8 text-xs' : 'w-10 h-10 text-sm';
  return (
    <div
      className={`${dim} rounded-full flex items-center justify-center font-bold text-white flex-shrink-0`}
      style={{ background: 'linear-gradient(135deg,#3b82f6,#0d9488)' }}
    >
      {getInitials(name)}
    </div>
  );
};

// ─── Filter Sidebar ───────────────────────────────────────────────────────────
interface FilterPanelProps {
  filters: Filters;
  onChange: (f: Filters) => void;
  onReset: () => void;
  activeCount: number;
}

const FilterPanel: React.FC<FilterPanelProps> = ({ filters, onChange, onReset, activeCount }) => {
  const set = <K extends keyof Filters>(key: K, val: Filters[K]) =>
    onChange({ ...filters, [key]: val });

  const toggleType = (label: string) => {
    const raw = JOB_TYPE_MAP[label];
    const next = filters.jobTypes.includes(raw)
      ? filters.jobTypes.filter(t => t !== raw)
      : [...filters.jobTypes, raw];
    set('jobTypes', next);
  };

  return (
    <aside className="w-full lg:w-64 flex-shrink-0">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <span className="text-sm font-semibold text-gray-800 flex items-center gap-2">
            <SlidersHorizontal size={15} className="text-blue-600" />
            Filters
            {activeCount > 0 && (
              <span className="bg-blue-600 text-white text-xs font-bold rounded-full px-1.5 py-0.5 leading-none">
                {activeCount}
              </span>
            )}
          </span>
          {activeCount > 0 && (
            <button
              onClick={onReset}
              className="text-xs text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1"
            >
              <X size={12} /> Reset
            </button>
          )}
        </div>

        <div className="p-5 space-y-6">
          {/* Package range */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
              Package (LPA)
            </p>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <IndianRupee size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="number"
                    min={0}
                    max={filters.packageMax}
                    value={filters.packageMin}
                    onChange={e => set('packageMin', Math.min(Number(e.target.value), filters.packageMax))}
                    className="w-full pl-6 pr-2 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                    placeholder="Min"
                  />
                </div>
                <span className="text-gray-400 text-xs">–</span>
                <div className="relative flex-1">
                  <IndianRupee size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="number"
                    min={filters.packageMin}
                    max={50}
                    value={filters.packageMax}
                    onChange={e => set('packageMax', Math.max(Number(e.target.value), filters.packageMin))}
                    className="w-full pl-6 pr-2 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                    placeholder="Max"
                  />
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={50}
                step={1}
                value={filters.packageMax}
                onChange={e => set('packageMax', Math.max(Number(e.target.value), filters.packageMin))}
                className="w-full accent-blue-600 cursor-pointer"
              />
              <div className="flex justify-between text-xs text-gray-400">
                <span>₹0 LPA</span>
                <span>₹50 LPA</span>
              </div>
            </div>
          </div>

          {/* Job type */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
              Job Type
            </p>
            <div className="space-y-2">
              {JOB_TYPES.map(label => {
                const raw = JOB_TYPE_MAP[label];
                const checked = filters.jobTypes.includes(raw);
                return (
                  <label key={label} className="flex items-center gap-2.5 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleType(label)}
                      className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                    />
                    <span className={`text-sm ${checked ? 'text-blue-700 font-medium' : 'text-gray-600 group-hover:text-gray-800'}`}>
                      {label}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Status */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
              Status
            </p>
            <div className="space-y-2">
              {['all', ...STATUS_OPTIONS].map(s => (
                <label key={s} className="flex items-center gap-2.5 cursor-pointer group">
                  <input
                    type="radio"
                    name="status-filter"
                    checked={filters.status === s}
                    onChange={() => set('status', s)}
                    className="w-4 h-4 accent-blue-600 cursor-pointer"
                  />
                  <span className={`text-sm capitalize ${filters.status === s ? 'text-blue-700 font-medium' : 'text-gray-600 group-hover:text-gray-800'}`}>
                    {s === 'all' ? 'All Statuses' : s.charAt(0).toUpperCase() + s.slice(1)}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Location */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
              Location
            </p>
            <div className="relative">
              <MapPin size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={filters.location}
                onChange={e => set('location', e.target.value)}
                placeholder="e.g. Mumbai, Remote"
                className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
              {filters.location && (
                <button
                  onClick={() => set('location', '')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};

// ─── Job Card ─────────────────────────────────────────────────────────────────
interface JobCardProps {
  event: Event;
  isStudent: boolean;
  applied: boolean;
  applying: boolean;
  onApply: (event: Event) => void;
}

const JobCard: React.FC<JobCardProps> = ({ event, isStudent, applied, applying, onApply }) => {
  const role = event.jobRoles?.[0];
  const salaryLabel = formatLPA(role?.salaryMin, role?.salaryMax);
  const typeLabel = jobTypeLabel(role?.jobType);
  const typeVariant = jobTypeBadgeVariant(role?.jobType);
  const statusKey = event.status ?? 'upcoming';
  const statusVariant = STATUS_VARIANT[statusKey] ?? 'primary';
  const statusLabel = statusKey.charAt(0).toUpperCase() + statusKey.slice(1);

  return (
    <Card className="bg-white rounded-2xl border border-gray-200 shadow-sm flex flex-col h-full transition-shadow hover:shadow-md">
      <CardBody className="flex-1 flex flex-col gap-3">
        {/* Header row */}
        <div className="flex items-start gap-3">
          <CompanyAvatar name={event.companyName ?? event.title} />
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-semibold text-gray-900 leading-snug line-clamp-2">
              {event.title}
            </h3>
            {event.companyName && (
              <p className="text-sm text-gray-500 mt-0.5 truncate">{event.companyName}</p>
            )}
          </div>
        </div>

        {/* Badges row */}
        <div className="flex flex-wrap gap-1.5">
          <Badge variant={statusVariant}>{statusLabel}</Badge>
          <Badge variant={typeVariant}>{typeLabel}</Badge>
        </div>

        {/* Meta details */}
        <div className="space-y-1.5">
          {/* Package */}
          <div className="flex items-center gap-2 text-sm">
            <IndianRupee size={13} className="text-green-600 flex-shrink-0" />
            <span className="font-semibold text-green-700">{salaryLabel}</span>
          </div>

          {/* Location */}
          {event.location && (
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <MapPin size={13} className="flex-shrink-0 text-gray-400" />
              <span className="truncate">{event.location}</span>
            </div>
          )}

          {/* Event date */}
          {event.date && (
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Calendar size={13} className="flex-shrink-0 text-gray-400" />
              <span>
                {new Date(event.date).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
            </div>
          )}
        </div>

        {/* Deadline */}
        {event.registrationDeadline && (
          <div className="flex items-center gap-2">
            <DeadlineChip deadline={event.registrationDeadline} />
            <span className="text-xs text-gray-400">
              Deadline:{' '}
              {new Date(event.registrationDeadline).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
              })}
            </span>
          </div>
        )}
      </CardBody>

      <CardFooter className="flex items-center gap-2 bg-gray-50 rounded-b-2xl">
        <Link to={`/events/${event.id}`} className="flex-1">
          <Button
            variant="outline"
            size="sm"
            fullWidth
            icon={<ChevronRight size={14} />}
            iconPosition="right"
          >
            View Details
          </Button>
        </Link>

        {isStudent && (
          applied ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-1.5 flex-shrink-0">
              <CheckCircle2 size={13} /> Applied
            </span>
          ) : (
            <Button
              variant="primary"
              size="sm"
              isLoading={applying}
              icon={<Send size={13} />}
              onClick={() => onApply(event)}
              className="flex-shrink-0"
            >
              Apply
            </Button>
          )
        )}
      </CardFooter>
    </Card>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────
const JobPortal: React.FC = () => {
  const { user } = useAuth();
  const isStudent = user?.role === 'student';

  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<Filters>({ ...DEFAULT_FILTERS });
  const [sortKey, setSortKey] = useState<SortKey>('deadline_asc');
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [confirmEvent, setConfirmEvent] = useState<Event | null>(null);
  const [applyError, setApplyError] = useState('');
  const [applySuccess, setApplySuccess] = useState(false);
  const [showFiltersModal, setShowFiltersModal] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    Promise.all([
      api.getEvents(),
      isStudent && user ? api.getApplicationsByStudent(user.id) : Promise.resolve([]),
    ])
      .then(([evts, apps]) => {
        setEvents(evts as Event[]);
        const ids = new Set((apps as any[]).map((a: any) => String(a.eventId ?? a.event_id)));
        setAppliedIds(ids);
      })
      .catch(() => setError('Failed to load jobs. Please check the server connection.'))
      .finally(() => setLoading(false));
  }, [isStudent, user]);

  useEffect(() => {
    load();
  }, [load]);

  // Count active filters
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.packageMin !== DEFAULT_FILTERS.packageMin) count++;
    if (filters.packageMax !== DEFAULT_FILTERS.packageMax) count++;
    if (filters.jobTypes.length > 0) count++;
    if (filters.status !== 'all') count++;
    if (filters.location.trim()) count++;
    return count;
  }, [filters]);

  // Filter + sort
  const displayedEvents = useMemo(() => {
    let list = events.filter(ev => {
      // Search
      const q = searchTerm.toLowerCase();
      if (q) {
        const haystack = [ev.title, ev.companyName, ev.location, ev.description]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      // Status — only show upcoming/ongoing by default for student portal
      const evStatus = ev.status ?? 'upcoming';
      if (isStudent && evStatus !== 'upcoming' && evStatus !== 'ongoing') {
        if (filters.status === 'all') return false;
      }
      if (filters.status !== 'all' && evStatus !== filters.status) return false;

      // Location
      if (filters.location.trim()) {
        const loc = (ev.location ?? '').toLowerCase();
        if (!loc.includes(filters.location.toLowerCase())) return false;
      }

      // Job type
      if (filters.jobTypes.length > 0) {
        const type = ev.jobRoles?.[0]?.jobType ?? 'full-time';
        if (!filters.jobTypes.includes(type)) return false;
      }

      // Package
      const minLPA = getLPA(ev.jobRoles?.[0]?.salaryMin);
      const maxLPA = getLPA(ev.jobRoles?.[0]?.salaryMax);
      if (maxLPA > 0 && maxLPA < filters.packageMin) return false;
      if (minLPA > 0 && minLPA > filters.packageMax) return false;

      return true;
    });

    // Sort
    list = [...list].sort((a, b) => {
      if (sortKey === 'package_desc') {
        const aMax = getLPA(a.jobRoles?.[0]?.salaryMax);
        const bMax = getLPA(b.jobRoles?.[0]?.salaryMax);
        return bMax - aMax;
      }
      if (sortKey === 'deadline_asc') {
        const aD = a.registrationDeadline ? new Date(a.registrationDeadline).getTime() : Infinity;
        const bD = b.registrationDeadline ? new Date(b.registrationDeadline).getTime() : Infinity;
        return aD - bD;
      }
      // date_desc
      const aD = a.date ? new Date(a.date).getTime() : 0;
      const bD = b.date ? new Date(b.date).getTime() : 0;
      return bD - aD;
    });

    return list;
  }, [events, searchTerm, filters, sortKey, isStudent]);

  const activeJobCount = useMemo(
    () => events.filter(e => e.status === 'upcoming' || e.status === 'ongoing').length,
    [events]
  );

  // Apply handler
  const handleApplyClick = (event: Event) => {
    setConfirmEvent(event);
    setApplyError('');
    setApplySuccess(false);
  };

  const handleConfirmApply = async () => {
    if (!confirmEvent || !user) return;
    setApplyingId(confirmEvent.id);
    setApplyError('');
    try {
      await api.createApplication({
        student_id: user.id,
        eventId: confirmEvent.id,
      });
      setAppliedIds(prev => new Set(prev).add(confirmEvent.id));
      setApplySuccess(true);
    } catch (err: any) {
      setApplyError(err.message ?? 'Failed to submit application. Please try again.');
    } finally {
      setApplyingId(null);
    }
  };

  const closeConfirmModal = () => {
    setConfirmEvent(null);
    setApplyError('');
    setApplySuccess(false);
  };

  const resetFilters = () => setFilters({ ...DEFAULT_FILTERS });

  // ── Render ──
  return (
    <div className="animate-fade-in">
      {/* ── Page Header ── */}
      <div className="mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Briefcase className="text-blue-600" size={24} />
              Job Portal
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              {loading ? 'Loading...' : `${activeJobCount} active opportunit${activeJobCount !== 1 ? 'ies' : 'y'} available`}
            </p>
          </div>

          {/* Search + Sort */}
          <div className="flex flex-col sm:flex-row gap-2 md:w-auto w-full">
            <div className="relative flex-1 sm:w-72">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Search jobs, companies…"
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="relative">
              <ArrowUpDown size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              <select
                value={sortKey}
                onChange={e => setSortKey(e.target.value as SortKey)}
                className="pl-8 pr-3 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white appearance-none cursor-pointer"
              >
                {SORT_OPTIONS.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            {/* Mobile filter toggle */}
            <Button
              variant="outline"
              size="md"
              icon={<SlidersHorizontal size={14} />}
              onClick={() => setShowFiltersModal(true)}
              className="lg:hidden flex-shrink-0"
            >
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </Button>
          </div>
        </div>
      </div>

      {/* ── Body: Sidebar + Grid ── */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Desktop sidebar */}
        <div className="hidden lg:block">
          <FilterPanel
            filters={filters}
            onChange={setFilters}
            onReset={resetFilters}
            activeCount={activeFilterCount}
          />
        </div>

        {/* Main content */}
        <div className="flex-1 min-w-0">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-24 gap-3 text-gray-400">
              <div className="w-9 h-9 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm">Loading…</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-24 gap-3">
              <AlertTriangle className="text-red-400" size={36} />
              <p className="text-red-600 font-medium text-sm">{error}</p>
              <Button variant="outline" icon={<RefreshCw size={14} />} onClick={load}>
                Retry
              </Button>
            </div>
          ) : displayedEvents.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 gap-3 text-center">
              <Inbox className="text-gray-300" size={48} />
              <h3 className="text-sm font-semibold text-gray-700">No jobs found</h3>
              <p className="text-sm text-gray-400 max-w-xs">
                Try adjusting your search or filters to find matching opportunities.
              </p>
              {activeFilterCount > 0 && (
                <Button variant="outline" size="sm" icon={<X size={13} />} onClick={resetFilters}>
                  Clear filters
                </Button>
              )}
            </div>
          ) : (
            <>
              <p className="text-xs text-gray-400 mb-4">
                Showing {displayedEvents.length} result{displayedEvents.length !== 1 ? 's' : ''}
                {activeFilterCount > 0 || searchTerm ? ' (filtered)' : ''}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-5">
                {displayedEvents.map(event => (
                  <JobCard
                    key={event.id}
                    event={event}
                    isStudent={isStudent}
                    applied={appliedIds.has(event.id)}
                    applying={applyingId === event.id}
                    onApply={handleApplyClick}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── Mobile Filters Modal ── */}
      <Modal
        open={showFiltersModal}
        onClose={() => setShowFiltersModal(false)}
        title="Filter Jobs"
        size="md"
      >
        <div className="p-4">
          <FilterPanel
            filters={filters}
            onChange={f => { setFilters(f); }}
            onReset={resetFilters}
            activeCount={activeFilterCount}
          />
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowFiltersModal(false)}>Close</Button>
            <Button variant="primary" onClick={() => setShowFiltersModal(false)}>
              Apply ({displayedEvents.length} result{displayedEvents.length !== 1 ? 's' : ''})
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── Apply Confirmation Modal ── */}
      <Modal
        open={!!confirmEvent}
        onClose={closeConfirmModal}
        title={applySuccess ? 'Application Submitted' : 'Confirm Application'}
        size="sm"
      >
        <div className="p-6">
          {applySuccess ? (
            <div className="flex flex-col items-center gap-4 text-center py-4">
              <div className="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle2 className="text-green-600" size={28} />
              </div>
              <div>
                <p className="font-semibold text-gray-900 text-base">You're in!</p>
                <p className="text-sm text-gray-500 mt-1">
                  Your application for{' '}
                  <span className="font-medium text-gray-700">{confirmEvent?.title}</span>{' '}
                  has been submitted successfully.
                </p>
              </div>
              <Button variant="primary" fullWidth onClick={closeConfirmModal}>Done</Button>
            </div>
          ) : (
            <>
              {/* Company summary */}
              <div className="flex items-center gap-3 mb-5">
                <CompanyAvatar name={confirmEvent?.companyName ?? confirmEvent?.title} />
                <div>
                  <p className="font-semibold text-gray-900 text-sm">{confirmEvent?.title}</p>
                  {confirmEvent?.companyName && (
                    <p className="text-xs text-gray-500">{confirmEvent.companyName}</p>
                  )}
                </div>
              </div>

              <div className="space-y-2 mb-5 bg-gray-50 rounded-xl p-4">
                {confirmEvent?.location && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <MapPin size={13} className="text-gray-400" />
                    {confirmEvent.location}
                  </div>
                )}
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <IndianRupee size={13} className="text-gray-400" />
                  {formatLPA(confirmEvent?.jobRoles?.[0]?.salaryMin, confirmEvent?.jobRoles?.[0]?.salaryMax)}
                </div>
                {confirmEvent?.registrationDeadline && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Clock size={13} className="text-gray-400" />
                    Deadline:{' '}
                    {new Date(confirmEvent.registrationDeadline).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </div>
                )}
              </div>

              <p className="text-sm text-gray-600 mb-5">
                You are about to submit your application for this position. This action cannot be undone.
              </p>

              {applyError && (
                <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-4">
                  <AlertTriangle size={14} className="mt-0.5 flex-shrink-0" />
                  <span>{applyError}</span>
                </div>
              )}

              <div className="flex gap-3">
                <Button variant="outline" fullWidth onClick={closeConfirmModal}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  fullWidth
                  isLoading={applyingId === confirmEvent?.id}
                  icon={<Send size={14} />}
                  onClick={handleConfirmApply}
                >
                  Submit Application
                </Button>
              </div>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
};

export default JobPortal;

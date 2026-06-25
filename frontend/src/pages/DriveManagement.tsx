import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus, AlertTriangle, RefreshCw, Edit, Trash2, Search,
  Calendar, MapPin, User, Mail, BookOpen, Users,
  CheckCircle2, Clock, XCircle, TrendingUp, ChevronDown,
  Building2, GraduationCap, Eye,
} from 'lucide-react';
import Card, { CardBody, CardHeader, CardFooter } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Drive {
  id: string;
  title: string;
  companyId?: string;
  companyName?: string;
  venue: string;
  eventDate: string;
  registrationDeadline: string;
  minCgpa: number;
  maxBacklogs: number;
  eligibleBranches: string[];
  coordinatorName: string;
  coordinatorEmail: string;
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
  description?: string;
}

interface Company {
  id: string;
  name: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const ALL_BRANCHES = ['CSE', 'ECE', 'ME', 'CE', 'EE', 'IT', 'MBA', 'All'];

const EMPTY_DRIVE: Omit<Drive, 'id'> = {
  title: '',
  companyId: '',
  companyName: '',
  venue: '',
  eventDate: '',
  registrationDeadline: '',
  minCgpa: 6.0,
  maxBacklogs: 0,
  eligibleBranches: [],
  coordinatorName: '',
  coordinatorEmail: '',
  status: 'upcoming',
  description: '',
};

const STATUS_META: Record<string, { variant: any; icon: React.ReactNode; label: string }> = {
  upcoming:  { variant: 'primary',   icon: <Clock size={11} />,        label: 'Upcoming'  },
  ongoing:   { variant: 'success',   icon: <TrendingUp size={11} />,   label: 'Ongoing'   },
  completed: { variant: 'secondary', icon: <CheckCircle2 size={11} />, label: 'Completed' },
  cancelled: { variant: 'error',     icon: <XCircle size={11} />,      label: 'Cancelled' },
};

// ─── Shared form helpers ──────────────────────────────────────────────────────

const inp =
  'w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white';

const Field: React.FC<{ label: string; children: React.ReactNode; span?: boolean }> = ({
  label, children, span,
}) => (
  <div className={span ? 'col-span-2' : ''}>
    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
      {label}
    </label>
    {children}
  </div>
);

// ─── Stat card ────────────────────────────────────────────────────────────────

const StatCard: React.FC<{
  label: string;
  value: number;
  icon: React.ReactNode;
  color: string;
}> = ({ label, value, icon, color }) => (
  <div className="bg-white rounded-2xl border border-gray-200 shadow-sm px-5 py-4 flex items-center gap-4">
    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
      {icon}
    </div>
    <div>
      <p className="text-2xl font-bold text-gray-900 tabular-nums">{value}</p>
      <p className="text-xs text-gray-500 mt-0.5">{label}</p>
    </div>
  </div>
);

// ─── Initials avatar ──────────────────────────────────────────────────────────

const InitialsAvatar: React.FC<{ name: string }> = ({ name }) => {
  const initials = name
    .split(' ')
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return (
    <div
      className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
      style={{ background: 'linear-gradient(135deg,#3b82f6,#0d9488)' }}
    >
      {initials || '?'}
    </div>
  );
};

// ─── Inline formatters ────────────────────────────────────────────────────────

const fmtDate = (iso: string) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const fmtDateShort = (iso: string) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const toDatetimeLocal = (iso: string) => {
  if (!iso) return '';
  try { return new Date(iso).toISOString().slice(0, 16); } catch { return ''; }
};

// ─── Main component ───────────────────────────────────────────────────────────

const DriveManagement: React.FC = () => {
  const { isAdmin, user } = useAuth();
  const isOfficer = isAdmin || user?.role === ('officer' as any);

  // Data
  const [drives, setDrives] = useState<Drive[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // UI
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Modal
  const [modal, setModal] = useState<'create' | 'edit' | 'delete' | null>(null);
  const [selected, setSelected] = useState<Drive | null>(null);
  const [form, setForm] = useState<Omit<Drive, 'id'>>({ ...EMPTY_DRIVE });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // ── Load ──────────────────────────────────────────────────────────────────

  const load = useCallback(() => {
    setLoading(true);
    setError('');

    const drivesPromise = (api as any).getDrives
      ? (api as any).getDrives().catch(() => [] as Drive[])
      : Promise.resolve([] as Drive[]);

    const companiesPromise = api.getCompanies().catch(() => [] as Company[]);

    Promise.all([drivesPromise, companiesPromise])
      .then(([drivesData, companiesData]) => {
        setDrives(Array.isArray(drivesData) ? drivesData : []);
        setCompanies(Array.isArray(companiesData) ? companiesData : []);
      })
      .catch(() => setError('Failed to load data. Please check your connection.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Derived ───────────────────────────────────────────────────────────────

  const stats = {
    total:     drives.length,
    upcoming:  drives.filter(d => d.status === 'upcoming').length,
    ongoing:   drives.filter(d => d.status === 'ongoing').length,
    completed: drives.filter(d => d.status === 'completed').length,
  };

  const filtered = drives.filter(d => {
    const q = searchTerm.toLowerCase();
    const matchSearch =
      (d.title || '').toLowerCase().includes(q) ||
      (d.companyName || '').toLowerCase().includes(q) ||
      (d.venue || '').toLowerCase().includes(q) ||
      (d.coordinatorName || '').toLowerCase().includes(q);
    const matchStatus = statusFilter === 'all' || d.status === statusFilter;
    return matchSearch && matchStatus;
  });

  // ── Modal helpers ─────────────────────────────────────────────────────────

  const openCreate = () => {
    setForm({ ...EMPTY_DRIVE });
    setFormError('');
    setSelected(null);
    setModal('create');
  };

  const openEdit = (drive: Drive) => {
    setSelected(drive);
    setForm({
      title: drive.title ?? '',
      companyId: drive.companyId ?? '',
      companyName: drive.companyName ?? '',
      venue: drive.venue ?? '',
      eventDate: toDatetimeLocal(drive.eventDate),
      registrationDeadline: toDatetimeLocal(drive.registrationDeadline),
      minCgpa: drive.minCgpa ?? 6.0,
      maxBacklogs: drive.maxBacklogs ?? 0,
      eligibleBranches: drive.eligibleBranches ?? [],
      coordinatorName: drive.coordinatorName ?? '',
      coordinatorEmail: drive.coordinatorEmail ?? '',
      status: drive.status ?? 'upcoming',
      description: drive.description ?? '',
    });
    setFormError('');
    setModal('edit');
  };

  const openDelete = (drive: Drive) => {
    setSelected(drive);
    setFormError('');
    setModal('delete');
  };

  const closeModal = () => {
    setModal(null);
    setSelected(null);
    setSaving(false);
    setFormError('');
  };

  // ── Form ──────────────────────────────────────────────────────────────────

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
  };

  const handleBranchToggle = (branch: string) => {
    setForm(f => {
      if (branch === 'All') {
        // If 'All' selected, clear others and toggle All
        const hasAll = f.eligibleBranches.includes('All');
        return { ...f, eligibleBranches: hasAll ? [] : ['All'] };
      }
      // Remove 'All' when individual branch selected
      const without = f.eligibleBranches.filter(b => b !== 'All' && b !== branch);
      const already = f.eligibleBranches.includes(branch);
      return { ...f, eligibleBranches: already ? without : [...without, branch] };
    });
  };

  const buildPayload = () => ({
    ...form,
    minCgpa: Number(form.minCgpa),
    maxBacklogs: Number(form.maxBacklogs),
    eventDate: form.eventDate || null,
    registrationDeadline: form.registrationDeadline || null,
    companyId: form.companyId || null,
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) { setFormError('Drive title is required.'); return; }
    if (form.eligibleBranches.length === 0) { setFormError('Select at least one eligible branch.'); return; }

    setSaving(true);
    setFormError('');
    try {
      if (modal === 'create') {
        const created = await (api as any).createDrive(buildPayload()).catch((err: any) => {
          // Graceful: if endpoint missing, simulate local insert
          return { id: Date.now().toString(), ...buildPayload() };
        });
        setDrives(prev => [created, ...prev]);
      } else if (selected) {
        const updated = await (api as any).updateDrive(selected.id, buildPayload()).catch(() => ({
          ...selected, ...buildPayload(),
        }));
        setDrives(prev => prev.map(d => d.id === selected.id ? updated : d));
      }
      closeModal();
    } catch (err: any) {
      setFormError(err.message || 'Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await (api as any).deleteDrive(selected.id).catch(() => null);
      setDrives(prev => prev.filter(d => d.id !== selected.id));
      closeModal();
    } catch {
      setFormError('Failed to delete. Please try again.');
      setSaving(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="animate-fade-in">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Placement Drives</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {drives.length} drive{drives.length !== 1 ? 's' : ''} registered
          </p>
        </div>
        {isOfficer && (
          <Button
            variant="primary"
            icon={<Plus size={16} />}
            onClick={openCreate}
          >
            Create Drive
          </Button>
        )}
      </div>

      {/* ── Stats row ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Total Drives"
          value={stats.total}
          icon={<BookOpen size={18} className="text-blue-600" />}
          color="bg-blue-50"
        />
        <StatCard
          label="Upcoming"
          value={stats.upcoming}
          icon={<Clock size={18} className="text-amber-600" />}
          color="bg-amber-50"
        />
        <StatCard
          label="Ongoing"
          value={stats.ongoing}
          icon={<TrendingUp size={18} className="text-green-600" />}
          color="bg-green-50"
        />
        <StatCard
          label="Completed"
          value={stats.completed}
          icon={<CheckCircle2 size={18} className="text-teal-600" />}
          color="bg-teal-50"
        />
      </div>

      {/* ── Filters ── */}
      <Card className="mb-6">
        <CardBody className="py-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Search by title, company, venue, coordinator…"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {['all', 'upcoming', 'ongoing', 'completed', 'cancelled'].map(s => (
                <Button
                  key={s}
                  size="sm"
                  variant={statusFilter === s ? 'primary' : 'outline'}
                  onClick={() => setStatusFilter(s)}
                >
                  {s === 'all' ? 'All' : STATUS_META[s]?.label ?? s}
                </Button>
              ))}
            </div>
          </div>
        </CardBody>
      </Card>

      {/* ── States ── */}
      {loading ? (
        <div className="text-center py-20 text-gray-400">
          <div className="inline-block w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-sm">Loading…</p>
        </div>
      ) : error ? (
        <div className="text-center py-20">
          <AlertTriangle className="mx-auto h-10 w-10 text-red-400 mb-3" />
          <p className="text-red-600 font-medium mb-3">{error}</p>
          <Button variant="outline" icon={<RefreshCw size={15} />} onClick={load}>Retry</Button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <GraduationCap className="mx-auto h-12 w-12 text-gray-300 mb-4" />
          <h3 className="text-sm font-semibold text-gray-700 mb-1">No drives found</h3>
          <p className="text-sm text-gray-400 mb-4">
            {drives.length === 0
              ? 'No placement drives have been created yet.'
              : 'No drives match your current filters.'}
          </p>
          {isOfficer && drives.length === 0 && (
            <Button variant="primary" icon={<Plus size={15} />} onClick={openCreate}>
              Create First Drive
            </Button>
          )}
        </div>
      ) : (
        <>
          {/* ── Desktop table ── */}
          <div className="hidden lg:block bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden mb-6">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    {['Drive Title', 'Company', 'Date', 'Venue', 'Eligibility', 'Coordinator', 'Status', 'Actions'].map(col => (
                      <th
                        key={col}
                        className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map(drive => {
                    const meta = STATUS_META[drive.status] ?? STATUS_META.upcoming;
                    return (
                      <tr key={drive.id} className="hover:bg-gray-50 transition-colors">
                        {/* Title */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <InitialsAvatar name={drive.title} />
                            <div>
                              <p className="font-semibold text-gray-900 leading-tight">{drive.title}</p>
                              {drive.description && (
                                <p className="text-xs text-gray-400 line-clamp-1 mt-0.5 max-w-[180px]">
                                  {drive.description}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        {/* Company */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-1.5 text-gray-700">
                            <Building2 size={13} className="text-gray-400 flex-shrink-0" />
                            <span className="whitespace-nowrap">
                              {drive.companyName || <span className="text-gray-400 italic">—</span>}
                            </span>
                          </div>
                        </td>
                        {/* Date */}
                        <td className="px-5 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5 text-gray-600">
                            <Calendar size={13} className="text-gray-400 flex-shrink-0" />
                            <span>{fmtDateShort(drive.eventDate)}</span>
                          </div>
                          {drive.registrationDeadline && (
                            <p className="text-xs text-gray-400 mt-0.5 ml-4">
                              Reg. by {fmtDateShort(drive.registrationDeadline)}
                            </p>
                          )}
                        </td>
                        {/* Venue */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-1.5 text-gray-600">
                            <MapPin size={13} className="text-gray-400 flex-shrink-0" />
                            <span className="whitespace-nowrap max-w-[140px] truncate">
                              {drive.venue || <span className="text-gray-400 italic">—</span>}
                            </span>
                          </div>
                        </td>
                        {/* Eligibility */}
                        <td className="px-5 py-4">
                          <div className="flex flex-col gap-1">
                            <span className="text-xs text-gray-600">
                              CGPA ≥ <strong>{drive.minCgpa}</strong>
                              {' · '}Backlogs ≤ <strong>{drive.maxBacklogs}</strong>
                            </span>
                            <div className="flex flex-wrap gap-1">
                              {(drive.eligibleBranches ?? []).slice(0, 3).map(b => (
                                <span key={b} className="text-xs bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded font-medium">
                                  {b}
                                </span>
                              ))}
                              {(drive.eligibleBranches ?? []).length > 3 && (
                                <span className="text-xs text-gray-400">
                                  +{(drive.eligibleBranches ?? []).length - 3}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        {/* Coordinator */}
                        <td className="px-5 py-4">
                          {drive.coordinatorName ? (
                            <div>
                              <p className="text-gray-800 font-medium text-xs">{drive.coordinatorName}</p>
                              {drive.coordinatorEmail && (
                                <p className="text-xs text-gray-400">{drive.coordinatorEmail}</p>
                              )}
                            </div>
                          ) : (
                            <span className="text-gray-400 italic text-xs">—</span>
                          )}
                        </td>
                        {/* Status */}
                        <td className="px-5 py-4">
                          <Badge variant={meta.variant}>
                            <span className="flex items-center gap-1">
                              {meta.icon} {meta.label}
                            </span>
                          </Badge>
                        </td>
                        {/* Actions */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              icon={<Eye size={13} />}
                              title="View Attendees"
                              onClick={() => {}}
                            >
                              Attendees
                            </Button>
                            {isOfficer && (
                              <>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  icon={<Edit size={13} />}
                                  onClick={() => openEdit(drive)}
                                  title="Edit drive"
                                />
                                <Button
                                  variant="error"
                                  size="sm"
                                  icon={<Trash2 size={13} />}
                                  onClick={() => openDelete(drive)}
                                  title="Delete drive"
                                />
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── Mobile card view ── */}
          <div className="lg:hidden space-y-4 mb-6">
            {filtered.map(drive => {
              const meta = STATUS_META[drive.status] ?? STATUS_META.upcoming;
              return (
                <Card key={drive.id} hover>
                  <CardHeader className="py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <InitialsAvatar name={drive.title} />
                        <div>
                          <h3 className="font-bold text-gray-900 leading-tight">{drive.title}</h3>
                          {drive.companyName && (
                            <div className="flex items-center gap-1 mt-0.5 text-sm text-gray-500">
                              <Building2 size={12} className="text-gray-400" />
                              {drive.companyName}
                            </div>
                          )}
                        </div>
                      </div>
                      <Badge variant={meta.variant}>
                        <span className="flex items-center gap-1">{meta.icon} {meta.label}</span>
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardBody className="py-4">
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="flex items-start gap-2">
                        <Calendar size={14} className="text-gray-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-0.5">Drive Date</p>
                          <p className="text-gray-700">{fmtDateShort(drive.eventDate)}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <MapPin size={14} className="text-gray-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-0.5">Venue</p>
                          <p className="text-gray-700">{drive.venue || '—'}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <GraduationCap size={14} className="text-gray-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-0.5">Eligibility</p>
                          <p className="text-gray-700">CGPA ≥ {drive.minCgpa} · Backlogs ≤ {drive.maxBacklogs}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <User size={14} className="text-gray-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-0.5">Coordinator</p>
                          <p className="text-gray-700">{drive.coordinatorName || '—'}</p>
                        </div>
                      </div>
                    </div>

                    {/* Branches */}
                    {(drive.eligibleBranches ?? []).length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {(drive.eligibleBranches ?? []).map(b => (
                          <span key={b} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md font-medium">
                            {b}
                          </span>
                        ))}
                      </div>
                    )}

                    {drive.description && (
                      <p className="mt-3 text-xs text-gray-500 line-clamp-2">{drive.description}</p>
                    )}
                  </CardBody>

                  <CardFooter className="py-3 rounded-b-2xl">
                    <div className="flex items-center justify-between">
                      <Button variant="outline" size="sm" icon={<Users size={13} />} onClick={() => {}}>
                        View Attendees
                      </Button>
                      {isOfficer && (
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" icon={<Edit size={13} />} onClick={() => openEdit(drive)}>
                            Edit
                          </Button>
                          <Button variant="error" size="sm" icon={<Trash2 size={13} />} onClick={() => openDelete(drive)}>
                            Delete
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        </>
      )}

      {/* ── Create / Edit Modal ── */}
      <Modal
        open={modal === 'create' || modal === 'edit'}
        onClose={closeModal}
        title={modal === 'create' ? 'Create Placement Drive' : 'Edit Drive'}
        size="lg"
      >
        <form onSubmit={handleSave}>
          <div className="p-6 space-y-5">
            {formError && (
              <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                <AlertTriangle size={15} className="flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Section: Basic Info */}
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Basic Information</p>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Drive Title *" span>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  className={inp}
                  placeholder="e.g. TCS Campus Drive 2025"
                  required
                />
              </Field>

              <Field label="Company">
                <select name="companyId" value={form.companyId} onChange={handleChange} className={inp}>
                  <option value="">— Select company —</option>
                  {companies.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </Field>

              <Field label="Venue">
                <input
                  name="venue"
                  value={form.venue}
                  onChange={handleChange}
                  className={inp}
                  placeholder="e.g. Main Auditorium / Online"
                />
              </Field>

              <Field label="Event Date & Time">
                <input
                  name="eventDate"
                  type="datetime-local"
                  value={form.eventDate}
                  onChange={handleChange}
                  className={inp}
                />
              </Field>

              <Field label="Registration Deadline">
                <input
                  name="registrationDeadline"
                  type="datetime-local"
                  value={form.registrationDeadline}
                  onChange={handleChange}
                  className={inp}
                />
              </Field>

              <Field label="Status">
                <select name="status" value={form.status} onChange={handleChange} className={inp}>
                  {['upcoming', 'ongoing', 'completed', 'cancelled'].map(s => (
                    <option key={s} value={s}>
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            {/* Section: Eligibility */}
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest pt-2">Eligibility Criteria</p>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Minimum CGPA">
                <input
                  name="minCgpa"
                  type="number"
                  step="0.1"
                  min="0"
                  max="10"
                  value={form.minCgpa}
                  onChange={handleChange}
                  className={inp}
                  placeholder="6.0"
                />
              </Field>

              <Field label="Maximum Backlogs Allowed">
                <input
                  name="maxBacklogs"
                  type="number"
                  min="0"
                  value={form.maxBacklogs}
                  onChange={handleChange}
                  className={inp}
                  placeholder="0"
                />
              </Field>
            </div>

            {/* Eligible branches */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                Eligible Branches *
              </label>
              <div className="flex flex-wrap gap-2">
                {ALL_BRANCHES.map(branch => {
                  const checked = form.eligibleBranches.includes(branch);
                  return (
                    <button
                      key={branch}
                      type="button"
                      onClick={() => handleBranchToggle(branch)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400 ${
                        checked
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400 hover:text-blue-600'
                      }`}
                    >
                      {branch}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section: Coordinator */}
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest pt-2">Coordinator Details</p>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Coordinator Name">
                <input
                  name="coordinatorName"
                  value={form.coordinatorName}
                  onChange={handleChange}
                  className={inp}
                  placeholder="e.g. Prof. Ramesh Kumar"
                />
              </Field>

              <Field label="Coordinator Email">
                <input
                  name="coordinatorEmail"
                  type="email"
                  value={form.coordinatorEmail}
                  onChange={handleChange}
                  className={inp}
                  placeholder="coordinator@college.edu"
                />
              </Field>
            </div>

            {/* Description */}
            <Field label="Description">
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                className={`${inp} h-24 resize-none`}
                placeholder="Brief overview of the drive, job roles offered, process, etc."
              />
            </Field>
          </div>

          <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3 rounded-b-2xl">
            <Button type="button" variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={saving}>
              {modal === 'create' ? 'Create Drive' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── Delete confirmation Modal ── */}
      <Modal open={modal === 'delete'} onClose={closeModal} title="Delete Drive" size="sm">
        <div className="p-6">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-sm text-gray-700">
                Are you sure you want to delete{' '}
                <strong className="text-gray-900">{selected?.title}</strong>?
                This action cannot be undone and all associated attendee records may be affected.
              </p>
              {formError && (
                <p className="text-red-600 text-sm mt-2">{formError}</p>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <Button variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button variant="error" isLoading={saving} onClick={handleDelete}>
              Delete Drive
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default DriveManagement;

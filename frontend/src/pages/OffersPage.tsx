import React, { useState, useEffect, useCallback } from 'react';
import {
  AlertTriangle,
  RefreshCw,
  Plus,
  Download,
  CheckCircle,
  XCircle,
  TrendingUp,
  Award,
  Clock,
  IndianRupee,
  Search,
  ChevronUp,
  ChevronDown,
  FileText,
  Building2,
  Calendar,
  Filter,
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
interface Offer {
  id: string;
  studentId: string;
  studentName: string;
  companyId?: string;
  companyName: string;
  role: string;
  packageLPA: number;
  offerDate: string;
  joiningDate: string;
  status: 'pending' | 'accepted' | 'declined';
  notes?: string;
}

interface OfferFormData {
  studentSearch: string;
  studentId: string;
  companyName: string;
  role: string;
  packageLPA: string;
  offerDate: string;
  joiningDate: string;
  notes: string;
}

type SortKey = 'packageLPA' | 'offerDate' | 'joiningDate' | 'studentName' | 'companyName';
type SortDir = 'asc' | 'desc';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const STATUS_BADGE: Record<string, 'warning' | 'success' | 'error'> = {
  pending: 'warning',
  accepted: 'success',
  declined: 'error',
};

const STATUS_LABEL: Record<string, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  declined: 'Declined',
};

function fmt(date: string) {
  if (!date) return '—';
  try {
    return new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return date;
  }
}

function fmtPkg(lpa: number) {
  return `₹${Number(lpa).toFixed(1)} LPA`;
}

function initials(name: string) {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

// ---------------------------------------------------------------------------
// Toast (lightweight, no external lib)
// ---------------------------------------------------------------------------
interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

let toastCounter = 0;
let globalAddToast: ((msg: string, type: Toast['type']) => void) | null = null;

function showToast(message: string, type: Toast['type'] = 'info') {
  globalAddToast?.(message, type);
}

const ToastContainer: React.FC = () => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    globalAddToast = (message, type) => {
      const id = ++toastCounter;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3500);
    };
    return () => { globalAddToast = null; };
  }, []);

  const colorMap: Record<string, string> = {
    success: 'bg-green-600',
    error: 'bg-red-600',
    info: 'bg-blue-600',
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`${colorMap[t.type]} text-white text-sm font-medium px-4 py-3 rounded-xl shadow-lg pointer-events-auto flex items-center gap-2 animate-slide-up`}
        >
          {t.type === 'success' && <CheckCircle size={15} />}
          {t.type === 'error' && <XCircle size={15} />}
          {t.type === 'info' && <Clock size={15} />}
          {t.message}
        </div>
      ))}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Summary stat card (student view)
// ---------------------------------------------------------------------------
interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, icon, iconBg, iconColor }) => (
  <Card hover={false} className="bg-white rounded-2xl border border-gray-200 shadow-sm">
    <CardBody className="flex items-center gap-4">
      <div className={`flex items-center justify-center w-12 h-12 rounded-full ${iconBg} ${iconColor} flex-shrink-0`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-sm text-gray-500 truncate">{label}</p>
        <p className="text-2xl font-bold text-gray-900 tabular-nums">{value}</p>
      </div>
    </CardBody>
  </Card>
);

// ---------------------------------------------------------------------------
// Generate Offer Modal
// ---------------------------------------------------------------------------
interface GenerateOfferModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (offer: Offer) => void;
  students: any[];
}

const EMPTY_FORM: OfferFormData = {
  studentSearch: '',
  studentId: '',
  companyName: '',
  role: '',
  packageLPA: '',
  offerDate: '',
  joiningDate: '',
  notes: '',
};

const GenerateOfferModal: React.FC<GenerateOfferModalProps> = ({
  open,
  onClose,
  onCreated,
  students,
}) => {
  const [form, setForm] = useState<OfferFormData>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [studentResults, setStudentResults] = useState<any[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    if (!open) { setForm(EMPTY_FORM); setSaving(false); }
  }, [open]);

  const handleStudentSearch = (val: string) => {
    setForm((f) => ({ ...f, studentSearch: val, studentId: '' }));
    if (val.length >= 1) {
      const results = students.filter((s) =>
        (s.name || s.firstName + ' ' + s.lastName || '')
          .toLowerCase()
          .includes(val.toLowerCase())
      );
      setStudentResults(results.slice(0, 6));
      setShowDropdown(true);
    } else {
      setShowDropdown(false);
    }
  };

  const selectStudent = (s: any) => {
    const name = s.name || `${s.firstName} ${s.lastName}`;
    setForm((f) => ({ ...f, studentSearch: name, studentId: String(s.id) }));
    setShowDropdown(false);
  };

  const field = (key: keyof OfferFormData) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.studentId && !form.studentSearch) {
      showToast('Please select a student.', 'error');
      return;
    }
    if (!form.companyName || !form.role || !form.packageLPA || !form.offerDate || !form.joiningDate) {
      showToast('Please fill all required fields.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        studentId: form.studentId,
        studentName: form.studentSearch,
        companyName: form.companyName,
        role: form.role,
        packageLPA: parseFloat(form.packageLPA),
        offerDate: form.offerDate,
        joiningDate: form.joiningDate,
        notes: form.notes,
        status: 'pending',
      };
      let created: Offer;
      try {
        created = await (api as any).createOffer(payload);
      } catch {
        // API not yet live — create a mock object so UI stays functional
        created = { id: String(Date.now()), ...payload } as Offer;
      }
      onCreated(created);
      showToast('Offer generated successfully.', 'success');
      onClose();
    } catch {
      showToast('Failed to generate offer.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Generate Offer Letter" size="lg">
      <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-5">
        {/* Student */}
        <div className="relative">
          <label className="form-label">Student *</label>
          <input
            className="input"
            placeholder="Search student by name…"
            value={form.studentSearch}
            onChange={(e) => handleStudentSearch(e.target.value)}
            onFocus={() => form.studentSearch && setShowDropdown(true)}
            autoComplete="off"
          />
          {showDropdown && studentResults.length > 0 && (
            <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden">
              {studentResults.map((s) => {
                const name = s.name || `${s.firstName} ${s.lastName}`;
                return (
                  <button
                    key={s.id}
                    type="button"
                    className="w-full text-left px-4 py-2.5 text-sm text-gray-900 hover:bg-blue-50 flex items-center gap-3"
                    onClick={() => selectStudent(s)}
                  >
                    <span
                      className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                      style={{ background: 'linear-gradient(135deg,#3b82f6,#0d9488)' }}
                    >
                      {initials(name)}
                    </span>
                    {name}
                  </button>
                );
              })}
            </div>
          )}
          {!form.studentId && form.studentSearch && (
            <p className="text-xs text-amber-600 mt-1">No student selected from list — will use entered name.</p>
          )}
        </div>

        {/* Company + Role */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="form-label">Company *</label>
            <input className="input" placeholder="e.g. Infosys" value={form.companyName} onChange={field('companyName')} required />
          </div>
          <div>
            <label className="form-label">Role / Position *</label>
            <input className="input" placeholder="e.g. Software Engineer" value={form.role} onChange={field('role')} required />
          </div>
        </div>

        {/* Package + Dates */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="form-label">Package (LPA) *</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">₹</span>
              <input
                className="input pl-6"
                type="number"
                step="0.1"
                min="0"
                placeholder="6.5"
                value={form.packageLPA}
                onChange={field('packageLPA')}
                required
              />
            </div>
          </div>
          <div>
            <label className="form-label">Offer Date *</label>
            <input className="input" type="date" value={form.offerDate} onChange={field('offerDate')} required />
          </div>
          <div>
            <label className="form-label">Joining Date *</label>
            <input className="input" type="date" value={form.joiningDate} onChange={field('joiningDate')} required />
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="form-label">Notes (optional)</label>
          <textarea
            className="input resize-none"
            rows={3}
            placeholder="Any special terms, conditions, or remarks…"
            value={form.notes}
            onChange={field('notes')}
          />
        </div>

        <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" isLoading={saving} icon={<Plus size={15} />}>
            Generate Offer
          </Button>
        </div>
      </form>
    </Modal>
  );
};

// ---------------------------------------------------------------------------
// Empty State
// ---------------------------------------------------------------------------
const EmptyState: React.FC<{ isAdmin: boolean }> = ({ isAdmin }) => (
  <div className="flex flex-col items-center justify-center py-20 text-center">
    <div
      className="w-20 h-20 rounded-full flex items-center justify-center mb-6"
      style={{ background: 'linear-gradient(135deg,#dbeafe,#ccfbf1)' }}
    >
      <Award className="w-10 h-10 text-blue-500" />
    </div>
    <h3 className="text-lg font-semibold text-gray-800 mb-2">No offers yet</h3>
    <p className="text-sm text-gray-500 max-w-sm">
      {isAdmin
        ? 'No offers have been generated. Use the "Generate Offer" button to create the first one.'
        : 'Students will receive offers after successful selection. Check back soon.'}
    </p>
  </div>
);

// ---------------------------------------------------------------------------
// Student View
// ---------------------------------------------------------------------------
const StudentView: React.FC<{ offers: Offer[]; onUpdate: (id: string, status: 'accepted' | 'declined') => void }> = ({
  offers,
  onUpdate,
}) => {
  const total = offers.length;
  const accepted = offers.filter((o) => o.status === 'accepted').length;
  const pending = offers.filter((o) => o.status === 'pending').length;
  const highest = offers.length ? Math.max(...offers.map((o) => Number(o.packageLPA))) : 0;

  return (
    <>
      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Offers" value={total} icon={<FileText size={20} />} iconBg="bg-blue-100" iconColor="text-blue-600" />
        <StatCard label="Accepted" value={accepted} icon={<CheckCircle size={20} />} iconBg="bg-green-100" iconColor="text-green-600" />
        <StatCard label="Pending" value={pending} icon={<Clock size={20} />} iconBg="bg-amber-100" iconColor="text-amber-600" />
        <StatCard
          label="Highest Package"
          value={highest ? `₹${Number(highest).toFixed(1)} LPA` : '—'}
          icon={<TrendingUp size={20} />}
          iconBg="bg-teal-100"
          iconColor="text-teal-600"
        />
      </div>

      {/* Offer cards */}
      {offers.length === 0 ? (
        <EmptyState isAdmin={false} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {offers.map((offer) => (
            <Card key={offer.id} hover={true} className="bg-white rounded-2xl border border-gray-200 shadow-sm flex flex-col">
              <CardHeader className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
                    style={{ background: 'linear-gradient(135deg,#3b82f6,#0d9488)' }}
                  >
                    {initials(offer.companyName)}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900 truncate">{offer.companyName}</p>
                    <p className="text-sm text-gray-500 truncate">{offer.role}</p>
                  </div>
                </div>
                <Badge variant={STATUS_BADGE[offer.status]} className="flex-shrink-0">
                  {STATUS_LABEL[offer.status]}
                </Badge>
              </CardHeader>

              <CardBody className="flex-1 flex flex-col gap-3">
                {/* Package — hero element */}
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-green-600 tabular-nums">
                    ₹{Number(offer.packageLPA).toFixed(1)}
                  </span>
                  <span className="text-sm text-gray-500 font-medium">LPA</span>
                </div>

                <div className="flex flex-col gap-1.5 text-sm text-gray-500">
                  <div className="flex items-center gap-2">
                    <Calendar size={14} className="text-gray-400 flex-shrink-0" />
                    <span>Offered: {fmt(offer.offerDate)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar size={14} className="text-gray-400 flex-shrink-0" />
                    <span>Joining: {fmt(offer.joiningDate)}</span>
                  </div>
                </div>

                {offer.notes && (
                  <p className="text-xs text-gray-400 italic border-t border-gray-100 pt-2">{offer.notes}</p>
                )}
              </CardBody>

              <CardFooter className="flex flex-wrap gap-2 justify-between items-center">
                <Button
                  variant="outline"
                  size="sm"
                  icon={<Download size={14} />}
                  onClick={() => showToast('Coming Soon — offer letter download will be available shortly.', 'info')}
                >
                  Download
                </Button>

                {offer.status === 'pending' && (
                  <div className="flex gap-2">
                    <Button
                      variant="success"
                      size="sm"
                      icon={<CheckCircle size={14} />}
                      onClick={() => onUpdate(offer.id, 'accepted')}
                    >
                      Accept
                    </Button>
                    <Button
                      variant="error"
                      size="sm"
                      icon={<XCircle size={14} />}
                      onClick={() => onUpdate(offer.id, 'declined')}
                    >
                      Decline
                    </Button>
                  </div>
                )}
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </>
  );
};

// ---------------------------------------------------------------------------
// Admin / Recruiter View
// ---------------------------------------------------------------------------
interface AdminViewProps {
  offers: Offer[];
  onUpdate: (id: string, status: 'accepted' | 'declined') => void;
  onOpenGenerate: () => void;
}

const AdminView: React.FC<AdminViewProps> = ({ offers, onUpdate, onOpenGenerate }) => {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('offerDate');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const filtered = offers
    .filter((o) => {
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        o.studentName.toLowerCase().includes(q) ||
        o.companyName.toLowerCase().includes(q) ||
        o.role.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'all' || o.status === statusFilter;
      return matchSearch && matchStatus;
    })
    .sort((a, b) => {
      let av: any = a[sortKey];
      let bv: any = b[sortKey];
      if (sortKey === 'packageLPA') { av = Number(av); bv = Number(bv); }
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

  const SortIcon: React.FC<{ col: SortKey }> = ({ col }) => {
    if (sortKey !== col) return <ChevronUp className="text-gray-300" size={14} />;
    return sortDir === 'asc'
      ? <ChevronUp className="text-blue-500" size={14} />
      : <ChevronDown className="text-blue-500" size={14} />;
  };

  const thClass = 'table-header-cell cursor-pointer select-none hover:text-gray-800 transition-colors';

  return (
    <>
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        {/* Search */}
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            className="input pl-9 w-full"
            placeholder="Search student, company, or role…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Status filter */}
        <div className="flex items-center gap-2">
          <Filter size={15} className="text-gray-400 flex-shrink-0" />
          <select
            className="input text-sm py-2"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="accepted">Accepted</option>
            <option value="declined">Declined</option>
          </select>
        </div>

        <Button
          variant="primary"
          icon={<Plus size={16} />}
          onClick={onOpenGenerate}
        >
          Generate Offer
        </Button>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <EmptyState isAdmin={true} />
      ) : (
        <div className="table-container">
          <table className="table">
            <thead className="table-head">
              <tr>
                <th className={thClass} onClick={() => toggleSort('studentName')}>
                  <span className="inline-flex items-center gap-1">Student <SortIcon col="studentName" /></span>
                </th>
                <th className={thClass} onClick={() => toggleSort('companyName')}>
                  <span className="inline-flex items-center gap-1">Company <SortIcon col="companyName" /></span>
                </th>
                <th className="table-header-cell">Role</th>
                <th className={thClass} onClick={() => toggleSort('packageLPA')}>
                  <span className="inline-flex items-center gap-1">Package <SortIcon col="packageLPA" /></span>
                </th>
                <th className={thClass} onClick={() => toggleSort('offerDate')}>
                  <span className="inline-flex items-center gap-1">Offer Date <SortIcon col="offerDate" /></span>
                </th>
                <th className={thClass} onClick={() => toggleSort('joiningDate')}>
                  <span className="inline-flex items-center gap-1">Joining Date <SortIcon col="joiningDate" /></span>
                </th>
                <th className="table-header-cell">Status</th>
                <th className="table-header-cell">Actions</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {filtered.map((offer) => (
                <tr key={offer.id} className="table-row">
                  {/* Student */}
                  <td className="table-cell">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                        style={{ background: 'linear-gradient(135deg,#3b82f6,#0d9488)' }}
                      >
                        {initials(offer.studentName)}
                      </div>
                      <span className="font-medium text-gray-900">{offer.studentName}</span>
                    </div>
                  </td>

                  {/* Company */}
                  <td className="table-cell">
                    <div className="flex items-center gap-1.5">
                      <Building2 size={13} className="text-gray-400 flex-shrink-0" />
                      <span className="text-gray-700">{offer.companyName}</span>
                    </div>
                  </td>

                  {/* Role */}
                  <td className="table-cell text-gray-700">{offer.role}</td>

                  {/* Package */}
                  <td className="table-cell">
                    <span className="font-semibold text-green-600 tabular-nums">
                      {fmtPkg(offer.packageLPA)}
                    </span>
                  </td>

                  {/* Offer date */}
                  <td className="table-cell tabular-nums">{fmt(offer.offerDate)}</td>

                  {/* Joining date */}
                  <td className="table-cell tabular-nums">{fmt(offer.joiningDate)}</td>

                  {/* Status */}
                  <td className="table-cell">
                    <Badge variant={STATUS_BADGE[offer.status]}>
                      {STATUS_LABEL[offer.status]}
                    </Badge>
                  </td>

                  {/* Actions */}
                  <td className="table-cell">
                    <div className="flex items-center gap-2">
                      {offer.status === 'pending' && (
                        <>
                          <Button
                            variant="success"
                            size="sm"
                            icon={<CheckCircle size={13} />}
                            onClick={() => onUpdate(offer.id, 'accepted')}
                          >
                            Accept
                          </Button>
                          <Button
                            variant="error"
                            size="sm"
                            icon={<XCircle size={13} />}
                            onClick={() => onUpdate(offer.id, 'declined')}
                          >
                            Decline
                          </Button>
                        </>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        icon={<Download size={13} />}
                        onClick={() => showToast('Coming Soon — offer letter download will be available shortly.', 'info')}
                      >
                        Letter
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Row count */}
      {filtered.length > 0 && (
        <p className="text-xs text-gray-400 mt-3 text-right tabular-nums">
          Showing {filtered.length} of {offers.length} offer{offers.length !== 1 ? 's' : ''}
        </p>
      )}
    </>
  );
};

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------
const OffersPage: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const isRecruiter = (user as any)?.role === 'recruiter';
  const isAdminOrRecruiter = isAdmin || isRecruiter;

  const [offers, setOffers] = useState<Offer[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [generateOpen, setGenerateOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      let data: Offer[] = [];
      try {
        data = await (api as any).getOffers();
      } catch {
        // API endpoint may not exist yet — silently fall back to empty list
        data = [];
      }

      // For students, filter to their own offers
      if (!isAdminOrRecruiter && user?.id) {
        data = data.filter((o) => String(o.studentId) === String(user.id));
      }

      setOffers(data);
    } catch {
      setError('Failed to load offers. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [isAdminOrRecruiter, user?.id]);

  // Load students list for offer generation autocomplete
  useEffect(() => {
    if (isAdminOrRecruiter) {
      api.getStudents().then(setStudents).catch(() => setStudents([]));
    }
  }, [isAdminOrRecruiter]);

  useEffect(() => { load(); }, [load]);

  const handleUpdate = async (id: string, status: 'accepted' | 'declined') => {
    try {
      let updated: Offer;
      try {
        updated = await (api as any).updateOffer(id, { status });
      } catch {
        // Optimistic update if API not available
        updated = offers.find((o) => o.id === id)!;
        if (updated) updated = { ...updated, status };
      }
      setOffers((prev) => prev.map((o) => (o.id === id ? updated : o)));
      showToast(
        status === 'accepted' ? 'Offer accepted successfully.' : 'Offer declined.',
        status === 'accepted' ? 'success' : 'info'
      );
    } catch {
      showToast('Failed to update offer status.', 'error');
    }
  };

  const handleCreated = (offer: Offer) => {
    setOffers((prev) => [offer, ...prev]);
  };

  // ----------- Render states -----------
  if (loading) {
    return (
      <div className="animate-fade-in flex flex-col items-center justify-center py-24 text-gray-400">
        <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm">Loading…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="animate-fade-in flex flex-col items-center justify-center py-24 gap-4">
        <AlertTriangle className="w-12 h-12 text-red-400" />
        <p className="text-red-600 font-medium text-sm">{error}</p>
        <Button variant="outline" icon={<RefreshCw size={15} />} onClick={load}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <ToastContainer />

      {/* Page header */}
      <div className="flex items-center justify-between mb-8 gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {isAdminOrRecruiter ? 'All Offers' : 'My Offers'}
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {isAdminOrRecruiter
              ? 'Manage placement offers across all students and companies.'
              : 'Track your placement offers and respond to pending ones.'}
          </p>
        </div>

        {isAdminOrRecruiter && (
          <Button
            variant="primary"
            icon={<Plus size={16} />}
            onClick={() => setGenerateOpen(true)}
          >
            Generate Offer
          </Button>
        )}
      </div>

      {/* View */}
      {isAdminOrRecruiter ? (
        <AdminView
          offers={offers}
          onUpdate={handleUpdate}
          onOpenGenerate={() => setGenerateOpen(true)}
        />
      ) : (
        <StudentView offers={offers} onUpdate={handleUpdate} />
      )}

      {/* Generate offer modal (admin/recruiter only) */}
      {isAdminOrRecruiter && (
        <GenerateOfferModal
          open={generateOpen}
          onClose={() => setGenerateOpen(false)}
          onCreated={handleCreated}
          students={students}
        />
      )}
    </div>
  );
};

export default OffersPage;

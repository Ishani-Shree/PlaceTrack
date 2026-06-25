import React, { useState, useEffect } from 'react';
import {
  Search, Plus, Pin, AlertTriangle, RefreshCw,
  Edit, Trash, Bell, ChevronDown, ChevronUp, X,
} from 'lucide-react';
import Card, { CardBody } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

// ─── Types ────────────────────────────────────────────────────────────────────

type Category = 'company' | 'general' | 'holiday' | 'interview';

interface Notice {
  id: number;
  title: string;
  body: string;
  category: Category;
  isPinned: boolean;
  createdAt: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const MOCK_NOTICES: Notice[] = [
  {
    id: 1,
    title: 'Campus Drive — Google',
    body: 'Google will conduct campus placements on July 15th. Eligible: CGPA 8.0+, CS/ECE branches. Registration closes July 10th.',
    category: 'company',
    isPinned: true,
    createdAt: '2026-06-20',
  },
  {
    id: 2,
    title: 'Holiday Notice — Eid',
    body: 'College will remain closed on July 7th for Eid celebrations.',
    category: 'holiday',
    isPinned: false,
    createdAt: '2026-06-18',
  },
  {
    id: 3,
    title: 'Pre-Placement Talk — Microsoft',
    body: 'Microsoft will conduct a pre-placement talk on July 5th at 2 PM in Seminar Hall.',
    category: 'company',
    isPinned: true,
    createdAt: '2026-06-17',
  },
  {
    id: 4,
    title: 'Resume Submission Deadline',
    body: 'All students must submit updated resumes by June 30th. Upload via profile page.',
    category: 'general',
    isPinned: false,
    createdAt: '2026-06-15',
  },
  {
    id: 5,
    title: 'Mock Aptitude Test',
    body: 'A mock aptitude test will be conducted on July 3rd. Practice on LeetCode and IndiaBix.',
    category: 'general',
    isPinned: false,
    createdAt: '2026-06-12',
  },
];

const EMPTY_FORM = { title: '', body: '', category: 'general' as Category, isPinned: false };

const CATEGORIES: { value: Category | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'company', label: 'Company' },
  { value: 'general', label: 'General' },
  { value: 'holiday', label: 'Holiday' },
  { value: 'interview', label: 'Interview' },
];

// Left border color per category
const CATEGORY_BORDER: Record<Category, string> = {
  company: 'border-l-blue-500',
  general: 'border-l-gray-400',
  holiday: 'border-l-amber-500',
  interview: 'border-l-green-500',
};

// Badge variant per category
const CATEGORY_BADGE: Record<Category, 'primary' | 'secondary' | 'accent' | 'success'> = {
  company: 'primary',
  general: 'secondary',
  holiday: 'accent',
  interview: 'success',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const inp =
  'w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent';

const field = (label: string, node: React.ReactNode) => (
  <div>
    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
      {label}
    </label>
    {node}
  </div>
);

function formatDate(iso: string) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ─── Notice Card ─────────────────────────────────────────────────────────────

const NoticeCard: React.FC<{
  notice: Notice;
  isAdmin: boolean;
  onEdit: (n: Notice) => void;
  onDelete: (n: Notice) => void;
}> = ({ notice, isAdmin, onEdit, onDelete }) => {
  const [expanded, setExpanded] = useState(false);
  const isLong = notice.body.length > 160;

  return (
    <div
      className={`bg-white rounded-2xl border border-gray-200 border-l-4 ${
        CATEGORY_BORDER[notice.category]
      } shadow-sm hover:shadow-md transition-shadow`}
    >
      <div className="p-5">
        {/* Header row */}
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex items-start gap-2 min-w-0">
            {notice.isPinned && (
              <Pin size={14} className="text-amber-500 flex-shrink-0 mt-0.5 rotate-45" />
            )}
            <h3 className="text-base font-semibold text-gray-900 leading-snug">{notice.title}</h3>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <Badge variant={CATEGORY_BADGE[notice.category]}>
              {notice.category.charAt(0).toUpperCase() + notice.category.slice(1)}
            </Badge>
            {isAdmin && (
              <>
                <button
                  onClick={() => onEdit(notice)}
                  className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                  aria-label="Edit notice"
                >
                  <Edit size={14} />
                </button>
                <button
                  onClick={() => onDelete(notice)}
                  className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                  aria-label="Delete notice"
                >
                  <Trash size={14} />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Body */}
        <p
          className={`text-sm text-gray-600 leading-relaxed ${
            !expanded && isLong ? 'line-clamp-3' : ''
          }`}
        >
          {notice.body}
        </p>

        {/* Expand/collapse + date */}
        <div className="flex items-center justify-between mt-3">
          <span className="text-xs text-gray-400">{formatDate(notice.createdAt)}</span>
          {isLong && (
            <button
              onClick={() => setExpanded(e => !e)}
              className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium transition-colors"
            >
              {expanded ? (
                <>Show less <ChevronUp size={13} /></>
              ) : (
                <>Read more <ChevronDown size={13} /></>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────

const NoticeBoardPage: React.FC = () => {
  const { isAdmin, user } = useAuth();

  const [notices, setNotices] = useState<Notice[]>(MOCK_NOTICES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<Category | 'all'>('all');

  const [modal, setModal] = useState<'create' | 'edit' | 'delete' | null>(null);
  const [selected, setSelected] = useState<Notice | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // ── Load ───────────────────────────────────────────────────────────────────

  const load = () => {
    setLoading(true);
    setError('');
    (api as any).getNotices?.()
      .then((data: Notice[]) => setNotices(data))
      .catch(() => {
        // API not ready — keep mock data
        setNotices(MOCK_NOTICES);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    // Attempt API; fall back to mock if endpoint doesn't exist
    const timer = setTimeout(() => {
      if (typeof (api as any).getNotices === 'function') {
        load();
      } else {
        setLoading(false);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // ── Filtering ──────────────────────────────────────────────────────────────

  const filtered = notices
    .filter(n => {
      const q = search.toLowerCase();
      const matchSearch = n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q);
      const matchCategory = categoryFilter === 'all' || n.category === categoryFilter;
      return matchSearch && matchCategory;
    })
    .sort((a, b) => {
      // Pinned first, then by date descending
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const pinnedCount = filtered.filter(n => n.isPinned).length;

  // ── Modal helpers ──────────────────────────────────────────────────────────

  const openCreate = () => {
    setForm({ ...EMPTY_FORM });
    setFormError('');
    setModal('create');
  };

  const openEdit = (n: Notice) => {
    setSelected(n);
    setForm({ title: n.title, body: n.body, category: n.category, isPinned: n.isPinned });
    setFormError('');
    setModal('edit');
  };

  const openDelete = (n: Notice) => {
    setSelected(n);
    setModal('delete');
  };

  const closeModal = () => {
    setModal(null);
    setSelected(null);
    setSaving(false);
    setFormError('');
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setForm(f => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  };

  // ── Save ───────────────────────────────────────────────────────────────────

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) { setFormError('Title is required.'); return; }
    if (!form.body.trim()) { setFormError('Notice body is required.'); return; }
    setSaving(true);
    setFormError('');

    const payload = { ...form };

    try {
      if (modal === 'create') {
        let created: Notice;
        try {
          created = await (api as any).createNotice(payload);
        } catch {
          // Optimistic mock creation
          created = {
            id: Date.now(),
            ...payload,
            createdAt: new Date().toISOString().slice(0, 10),
          };
        }
        setNotices(prev => [created, ...prev]);
      } else if (modal === 'edit' && selected) {
        let updated: Notice;
        try {
          updated = await (api as any).updateNotice(selected.id, payload);
        } catch {
          updated = { ...selected, ...payload };
        }
        setNotices(prev => prev.map(n => n.id === selected.id ? updated : n));
      }
      closeModal();
    } catch (err: any) {
      setFormError(err.message || 'Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // ── Delete ─────────────────────────────────────────────────────────────────

  const handleDelete = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      try {
        await (api as any).deleteNotice(selected.id);
      } catch {
        // Optimistic removal even if API fails
      }
      setNotices(prev => prev.filter(n => n.id !== selected.id));
      closeModal();
    } finally {
      setSaving(false);
    }
  };

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="animate-fade-in">
      {/* Page header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notice Board</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {notices.length} notice{notices.length !== 1 ? 's' : ''} total
            {pinnedCount > 0 && ` · ${pinnedCount} pinned`}
          </p>
        </div>
        {isAdmin && (
          <Button
            variant="primary"
            icon={<Plus size={16} />}
            onClick={openCreate}
          >
            Post Notice
          </Button>
        )}
      </div>

      {/* Search + filter bar */}
      <Card className="mb-6">
        <CardBody>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                className="input pl-10"
                placeholder="Search notices…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map(cat => (
                <Button
                  key={cat.value}
                  size="sm"
                  variant={categoryFilter === cat.value ? 'primary' : 'outline'}
                  onClick={() => setCategoryFilter(cat.value)}
                >
                  {cat.label}
                </Button>
              ))}
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Content states */}
      {loading ? (
        <div className="text-center py-20 text-gray-400">
          <div className="inline-block w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-sm">Loading…</p>
        </div>
      ) : error ? (
        <div className="text-center py-20">
          <AlertTriangle className="mx-auto h-10 w-10 text-red-400 mb-3" />
          <p className="text-red-600 font-medium mb-3">{error}</p>
          <Button variant="outline" icon={<RefreshCw size={15} />} onClick={load}>
            Retry
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <Bell className="mx-auto h-12 w-12 text-gray-300 mb-3" />
          <h3 className="text-sm font-medium text-gray-700">No notices found</h3>
          <p className="mt-1 text-sm text-gray-400">
            {search || categoryFilter !== 'all'
              ? 'Try adjusting your search or category filter.'
              : 'No notices have been posted yet.'}
          </p>
          {isAdmin && !search && categoryFilter === 'all' && (
            <Button
              variant="primary"
              icon={<Plus size={15} />}
              onClick={openCreate}
              className="mt-4"
            >
              Post First Notice
            </Button>
          )}
        </div>
      ) : (
        <>
          {/* Pinned section */}
          {filtered.some(n => n.isPinned) && (
            <div className="mb-6">
              <h2 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                <Pin size={12} className="rotate-45 text-amber-500" />
                Pinned
              </h2>
              <div className="space-y-3">
                {filtered
                  .filter(n => n.isPinned)
                  .map(n => (
                    <NoticeCard
                      key={n.id}
                      notice={n}
                      isAdmin={isAdmin}
                      onEdit={openEdit}
                      onDelete={openDelete}
                    />
                  ))}
              </div>
            </div>
          )}

          {/* Unpinned section */}
          {filtered.some(n => !n.isPinned) && (
            <div>
              {filtered.some(n => n.isPinned) && (
                <h2 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                  <Bell size={12} />
                  Recent
                </h2>
              )}
              <div className="space-y-3">
                {filtered
                  .filter(n => !n.isPinned)
                  .map(n => (
                    <NoticeCard
                      key={n.id}
                      notice={n}
                      isAdmin={isAdmin}
                      onEdit={openEdit}
                      onDelete={openDelete}
                    />
                  ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modal === 'create' || modal === 'edit'}
        onClose={closeModal}
        title={modal === 'create' ? 'Post New Notice' : 'Edit Notice'}
        size="md"
      >
        <form onSubmit={handleSave}>
          <div className="p-6 space-y-4">
            {formError && (
              <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                <AlertTriangle size={15} />
                {formError}
              </div>
            )}

            {field(
              'Title *',
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                className={inp}
                placeholder="e.g. Campus Drive — Infosys"
                required
              />
            )}

            {field(
              'Category',
              <select name="category" value={form.category} onChange={handleChange} className={inp}>
                <option value="company">Company</option>
                <option value="general">General</option>
                <option value="holiday">Holiday</option>
                <option value="interview">Interview</option>
              </select>
            )}

            {field(
              'Body *',
              <textarea
                name="body"
                value={form.body}
                onChange={handleChange}
                className={`${inp} h-28 resize-none`}
                placeholder="Notice details…"
                required
              />
            )}

            <label className="flex items-center gap-3 cursor-pointer select-none">
              <div className="relative">
                <input
                  type="checkbox"
                  name="isPinned"
                  checked={form.isPinned}
                  onChange={handleChange}
                  className="sr-only"
                />
                <div
                  className={`w-10 h-5 rounded-full transition-colors ${
                    form.isPinned ? 'bg-amber-500' : 'bg-gray-300'
                  }`}
                />
                <div
                  className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                    form.isPinned ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </div>
              <span className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
                <Pin size={13} className="rotate-45 text-amber-500" />
                Pin to top
              </span>
            </label>
          </div>

          <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3 rounded-b-2xl">
            <Button type="button" variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={saving}>
              {modal === 'create' ? 'Post Notice' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Modal */}
      <Modal open={modal === 'delete'} onClose={closeModal} title="Delete Notice" size="sm">
        <div className="p-6">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-sm text-gray-700">
                Are you sure you want to delete{' '}
                <strong>&ldquo;{selected?.title}&rdquo;</strong>? This cannot be undone.
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <Button variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button variant="error" isLoading={saving} onClick={handleDelete}>
              Delete Notice
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default NoticeBoardPage;

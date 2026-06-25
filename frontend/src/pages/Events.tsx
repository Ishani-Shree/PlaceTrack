import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Search, Plus, Calendar, Clock, Building2,
  CalendarClock, AlertTriangle, RefreshCw, Edit, Trash, ChevronRight
} from 'lucide-react';
import Card, { CardBody } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const EMPTY_EVENT = {
  title: '', companyId: '', description: '', location: '',
  date: '', registrationDeadline: '', status: 'upcoming',
  salaryMin: '', salaryMax: '', jobType: 'full-time',
};

const inp = "w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent";
const field = (label: string, children: React.ReactNode) => (
  <div>
    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">{label}</label>
    {children}
  </div>
);

const STATUS_VARIANT: Record<string, any> = {
  upcoming: 'primary', ongoing: 'success', completed: 'secondary', cancelled: 'error',
};

const Events: React.FC = () => {
  const { isAdmin } = useAuth();
  const [events, setEvents] = useState<any[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [modal, setModal] = useState<'add' | 'edit' | 'delete' | null>(null);
  const [selected, setSelected] = useState<any>(null);
  const [form, setForm] = useState<any>({ ...EMPTY_EVENT });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const load = () => {
    setLoading(true); setError('');
    Promise.all([api.getEvents(), api.getCompanies()])
      .then(([evts, comps]) => { setEvents(evts); setCompanies(comps); })
      .catch(() => setError('Failed to load events. Is the PHP server running?'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const filtered = events.filter(e => {
    const q = searchTerm.toLowerCase();
    const matchesSearch = (e.title || '').toLowerCase().includes(q) ||
      (e.location || '').toLowerCase().includes(q) ||
      (e.companyName || '').toLowerCase().includes(q) ||
      (e.description || '').toLowerCase().includes(q);
    const matchesFilter = statusFilter === 'all' || e.status === statusFilter;
    return matchesSearch && matchesFilter;
  });

  const grouped = filtered.reduce<Record<string, any[]>>((acc, event) => {
    const d = event.date ? new Date(event.date) : null;
    const key = d && !isNaN(d.getTime())
      ? `${d.toLocaleString('default', { month: 'long' })} ${d.getFullYear()}`
      : 'Unscheduled';
    if (!acc[key]) acc[key] = [];
    acc[key].push(event);
    return acc;
  }, {});

  const openAdd = () => { setForm({ ...EMPTY_EVENT }); setFormError(''); setModal('add'); };
  const openEdit = (e: any) => {
    setSelected(e);
    const toDate = (v: string | null) => v ? new Date(v).toISOString().slice(0, 16) : '';
    setForm({
      title: e.title ?? '', companyId: e.companyId ?? '', description: e.description ?? '',
      location: e.location ?? '', date: toDate(e.date), registrationDeadline: toDate(e.registrationDeadline),
      status: e.status ?? 'upcoming',
      salaryMin: e.jobRoles?.[0]?.salaryMin ?? '',
      salaryMax: e.jobRoles?.[0]?.salaryMax ?? '',
      jobType: e.jobRoles?.[0]?.jobType ?? 'full-time',
    });
    setFormError(''); setModal('edit');
  };
  const openDelete = (e: any) => { setSelected(e); setModal('delete'); };
  const closeModal = () => { setModal(null); setSelected(null); setSaving(false); setFormError(''); };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f: any) => ({ ...f, [e.target.name]: e.target.value }));

  const buildPayload = () => ({
    title: form.title, companyId: form.companyId || null,
    description: form.description, location: form.location,
    date: form.date || null, registrationDeadline: form.registrationDeadline || null,
    status: form.status,
    jobRoles: [{ salaryMin: Number(form.salaryMin) || 0, salaryMax: Number(form.salaryMax) || 0, jobType: form.jobType }],
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) { setFormError('Event title is required.'); return; }
    setSaving(true); setFormError('');
    try {
      if (modal === 'add') {
        const created = await api.createEvent(buildPayload());
        setEvents(prev => [created, ...prev]);
      } else {
        const updated = await api.updateEvent(selected.id, buildPayload());
        setEvents(prev => prev.map(ev => ev.id === selected.id ? updated : ev));
      }
      closeModal();
    } catch (err: any) {
      setFormError(err.message || 'Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await api.deleteEvent(selected.id);
      setEvents(prev => prev.filter(ev => ev.id !== selected.id));
      closeModal();
    } catch {
      setFormError('Failed to delete. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const FormFields = (
    <form onSubmit={handleSave}>
      <div className="p-6 space-y-4">
        {formError && (
          <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
            <AlertTriangle size={15} /> {formError}
          </div>
        )}
        <div className="grid grid-cols-2 gap-4">
          {field('Event / Job Title *', <input name="title" value={form.title} onChange={handleChange} className={inp} placeholder="Campus Drive – Software Engineer" required />)}
          {field('Company', (
            <select name="companyId" value={form.companyId} onChange={handleChange} className={inp}>
              <option value="">— Select company —</option>
              {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          ))}
          {field('Event Date & Time', <input name="date" type="datetime-local" value={form.date} onChange={handleChange} className={inp} />)}
          {field('Registration Deadline', <input name="registrationDeadline" type="datetime-local" value={form.registrationDeadline} onChange={handleChange} className={inp} />)}
          {field('Location', <input name="location" value={form.location} onChange={handleChange} className={inp} placeholder="Hybrid / On-campus" />)}
          {field('Status', (
            <select name="status" value={form.status} onChange={handleChange} className={inp}>
              {['upcoming', 'ongoing', 'completed', 'cancelled'].map(s => (
                <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
              ))}
            </select>
          ))}
          {field('Salary Min (₹)', <input name="salaryMin" type="number" value={form.salaryMin} onChange={handleChange} className={inp} placeholder="400000" />)}
          {field('Salary Max (₹)', <input name="salaryMax" type="number" value={form.salaryMax} onChange={handleChange} className={inp} placeholder="800000" />)}
          {field('Job Type', (
            <select name="jobType" value={form.jobType} onChange={handleChange} className={inp}>
              {['full-time', 'part-time', 'internship', 'contract'].map(t => (
                <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
              ))}
            </select>
          ))}
        </div>
        {field('Description', <textarea name="description" value={form.description} onChange={handleChange}
          className={`${inp} h-20 resize-none`} placeholder="Brief overview of the event and requirements…" />)}
      </div>
      <div className="px-6 py-4 bg-gray-50 border-t flex justify-end gap-3 rounded-b-2xl">
        <Button type="button" variant="outline" onClick={closeModal}>Cancel</Button>
        <Button type="submit" variant="primary" isLoading={saving}>
          {modal === 'add' ? 'Create Event' : 'Save Changes'}
        </Button>
      </div>
    </form>
  );

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Placement Events</h1>
          <p className="text-sm text-gray-500 mt-0.5">{events.length} event{events.length !== 1 ? 's' : ''} total</p>
        </div>
        {isAdmin && (
          <Button variant="primary" icon={<Plus size={16} />} className="mt-4 md:mt-0" onClick={openAdd}>
            Create Event
          </Button>
        )}
      </div>

      <Card className="mb-6">
        <CardBody>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input type="text" className="input pl-10" placeholder="Search events…"
                value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
            </div>
            <div className="flex flex-wrap gap-2">
              {['all', 'upcoming', 'ongoing', 'completed', 'cancelled'].map(s => (
                <Button key={s} variant={statusFilter === s ? 'primary' : 'outline'} onClick={() => setStatusFilter(s)}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </Button>
              ))}
            </div>
          </div>
        </CardBody>
      </Card>

      {loading ? (
        <div className="text-center py-16 text-gray-400">
          <div className="inline-block w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-3" />
          <p>Loading events…</p>
        </div>
      ) : error ? (
        <div className="text-center py-16">
          <AlertTriangle className="mx-auto h-10 w-10 text-red-400 mb-3" />
          <p className="text-red-600 font-medium mb-3">{error}</p>
          <Button variant="outline" icon={<RefreshCw size={15} />} onClick={load}>Retry</Button>
        </div>
      ) : Object.keys(grouped).length === 0 ? (
        <div className="text-center py-16">
          <CalendarClock className="mx-auto h-12 w-12 text-gray-300 mb-3" />
          <h3 className="text-sm font-medium text-gray-700">No events found</h3>
          <p className="mt-1 text-sm text-gray-400">No placement events match your search criteria.</p>
          {isAdmin && (
            <Button variant="primary" icon={<Plus size={15} />} onClick={openAdd} className="mt-4">Create First Event</Button>
          )}
        </div>
      ) : (
        Object.entries(grouped).map(([monthYear, monthEvents]) => (
          <div key={monthYear} className="mb-8">
            <h2 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-4 flex items-center gap-2">
              <Calendar size={14} /> {monthYear}
            </h2>
            <div className="space-y-3">
              {monthEvents.map(event => {
                const eventDate = event.date ? new Date(event.date) : null;
                return (
                  <div key={event.id} className="bg-white rounded-xl border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all">
                    <div className="p-5 flex items-start gap-4">
                      <div className="flex-shrink-0 h-11 w-11 bg-blue-50 rounded-xl flex items-center justify-center">
                        <Calendar className="h-5 w-5 text-blue-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="text-base font-semibold text-gray-900">{event.title}</h3>
                            {event.companyName && (
                              <div className="flex items-center gap-1.5 mt-0.5 text-sm text-gray-500">
                                <Building2 size={13} className="text-gray-400" />
                                <span>{event.companyName}</span>
                              </div>
                            )}
                          </div>
                          <Badge variant={STATUS_VARIANT[event.status] || 'primary'}>
                            {(event.status || 'upcoming').charAt(0).toUpperCase() + (event.status || 'upcoming').slice(1)}
                          </Badge>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-4">
                          {eventDate && !isNaN(eventDate.getTime()) && (
                            <span className="flex items-center gap-1.5 text-xs text-gray-400">
                              <Clock size={12} />
                              {eventDate.toLocaleDateString()} at {eventDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          )}
                          {event.location && (
                            <span className="text-xs text-gray-400">{event.location}</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Link to={`/events/${event.id}`}>
                          <Button variant="outline" size="sm" icon={<ChevronRight size={13} />}>Details</Button>
                        </Link>
                        {isAdmin && (
                          <>
                            <Button variant="outline" size="sm" icon={<Edit size={13} />} onClick={() => openEdit(event)} />
                            <Button variant="error" size="sm" icon={<Trash size={13} />} onClick={() => openDelete(event)} />
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}

      <Modal open={modal === 'add' || modal === 'edit'} onClose={closeModal}
        title={modal === 'add' ? 'Create Placement Event' : 'Edit Event'} size="lg">
        {FormFields}
      </Modal>

      <Modal open={modal === 'delete'} onClose={closeModal} title="Delete Event" size="sm">
        <div className="p-6">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-sm text-gray-700">
                Are you sure you want to delete <strong>{selected?.title}</strong>? All applications for this event will also be deleted.
              </p>
              {formError && <p className="text-red-600 text-sm mt-2">{formError}</p>}
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <Button variant="outline" onClick={closeModal}>Cancel</Button>
            <Button variant="error" isLoading={saving} onClick={handleDelete}>Delete Event</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Events;

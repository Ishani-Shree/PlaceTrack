import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Eye, Edit, Trash, AlertTriangle, RefreshCw, Globe, MapPin } from 'lucide-react';
import Card, { CardBody } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const EMPTY_COMPANY = {
  name: '', industry: 'Technology', location: '', website: '',
  description: '', status: 'active',
  contactPerson: { name: '', email: '', phone: '', position: '' },
};

const inp = "w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent";
const field = (label: string, children: React.ReactNode) => (
  <div>
    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">{label}</label>
    {children}
  </div>
);

const Companies: React.FC = () => {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const [modal, setModal] = useState<'add' | 'edit' | 'delete' | null>(null);
  const [selected, setSelected] = useState<any>(null);
  const [form, setForm] = useState<any>({ ...EMPTY_COMPANY });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const load = () => {
    setLoading(true); setError('');
    api.getCompanies()
      .then(setCompanies)
      .catch(() => setError('Failed to load companies. Is the PHP server running?'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const filtered = companies.filter(c => {
    const q = searchTerm.toLowerCase();
    const matchesSearch = c.name.toLowerCase().includes(q) ||
      (c.industry || '').toLowerCase().includes(q) ||
      (c.location || '').toLowerCase().includes(q);
    const matchesFilter = activeFilter === 'all' ||
      (activeFilter === 'active' && c.status === 'active') ||
      (activeFilter === 'inactive' && c.status !== 'active');
    return matchesSearch && matchesFilter;
  });

  const openAdd = () => { setForm({ ...EMPTY_COMPANY, contactPerson: { name: '', email: '', phone: '', position: '' } }); setFormError(''); setModal('add'); };
  const openEdit = (c: any) => {
    setSelected(c);
    setForm({
      name: c.name, industry: c.industry ?? 'Technology', location: c.location ?? '',
      website: c.website ?? '', description: c.description ?? '', status: c.status ?? 'active',
      contactPerson: { name: c.contactPerson?.name ?? '', email: c.contactPerson?.email ?? '',
        phone: c.contactPerson?.phone ?? '', position: c.contactPerson?.position ?? '' },
    });
    setFormError(''); setModal('edit');
  };
  const openDelete = (c: any) => { setSelected(c); setModal('delete'); };
  const closeModal = () => { setModal(null); setSelected(null); setSaving(false); setFormError(''); };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    if (name.startsWith('cp_')) {
      setForm((f: any) => ({ ...f, contactPerson: { ...f.contactPerson, [name.slice(3)]: value } }));
    } else {
      setForm((f: any) => ({ ...f, [name]: value }));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { setFormError('Company name is required.'); return; }
    setSaving(true); setFormError('');
    try {
      if (modal === 'add') {
        const created = await api.createCompany(form);
        setCompanies(prev => [created, ...prev]);
      } else {
        const updated = await api.updateCompany(selected.id, form);
        setCompanies(prev => prev.map(c => c.id === selected.id ? updated : c));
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
      await api.deleteCompany(selected.id);
      setCompanies(prev => prev.filter(c => c.id !== selected.id));
      closeModal();
    } catch {
      setFormError('Failed to delete. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const FormFields = (
    <form id="company-form" onSubmit={handleSave}>
      <div className="p-6 space-y-5">
        {formError && (
          <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
            <AlertTriangle size={15} /> {formError}
          </div>
        )}
        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Company Info</p>
        <div className="grid grid-cols-2 gap-4">
          {field('Company Name *', <input name="name" value={form.name} onChange={handleChange} className={inp} placeholder="Acme Corp" required />)}
          {field('Industry', (
            <select name="industry" value={form.industry} onChange={handleChange} className={inp}>
              {['Technology', 'Finance', 'Healthcare', 'Education', 'Manufacturing', 'Retail', 'Consulting', 'Other'].map(i => (
                <option key={i}>{i}</option>
              ))}
            </select>
          ))}
          {field('Location', <input name="location" value={form.location} onChange={handleChange} className={inp} placeholder="Bangalore, India" />)}
          {field('Website', <input name="website" value={form.website} onChange={handleChange} className={inp} placeholder="https://company.com" />)}
          {field('Status', (
            <select name="status" value={form.status} onChange={handleChange} className={inp}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          ))}
        </div>
        {field('Description', <textarea name="description" value={form.description} onChange={handleChange}
          className={`${inp} h-20 resize-none`} placeholder="Brief company overview…" />)}

        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest pt-2">Contact Person</p>
        <div className="grid grid-cols-2 gap-4">
          {field('Name', <input name="cp_name" value={form.contactPerson.name} onChange={handleChange} className={inp} placeholder="HR Manager Name" />)}
          {field('Position', <input name="cp_position" value={form.contactPerson.position} onChange={handleChange} className={inp} placeholder="HR Manager" />)}
          {field('Email', <input name="cp_email" type="email" value={form.contactPerson.email} onChange={handleChange} className={inp} placeholder="hr@company.com" />)}
          {field('Phone', <input name="cp_phone" value={form.contactPerson.phone} onChange={handleChange} className={inp} placeholder="+91 9876543210" />)}
        </div>
      </div>
      <div className="px-6 py-4 bg-gray-50 border-t flex justify-end gap-3 rounded-b-2xl">
        <Button type="button" variant="outline" onClick={closeModal}>Cancel</Button>
        <Button type="submit" variant="primary" isLoading={saving}>
          {modal === 'add' ? 'Add Company' : 'Save Changes'}
        </Button>
      </div>
    </form>
  );

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Partner Companies</h1>
          <p className="text-sm text-gray-500 mt-0.5">{companies.length} registered partner{companies.length !== 1 ? 's' : ''}</p>
        </div>
        {isAdmin && (
          <Button variant="primary" icon={<Plus size={16} />} className="mt-4 md:mt-0" onClick={openAdd}>
            Add Company
          </Button>
        )}
      </div>

      <Card className="mb-6">
        <CardBody>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input type="text" className="input pl-10" placeholder="Search by name, industry, location…"
                value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
            </div>
            <div className="flex gap-2">
              {(['all', 'active', 'inactive'] as const).map(f => (
                <Button key={f} variant={activeFilter === f ? 'primary' : 'outline'} onClick={() => setActiveFilter(f)}>
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </Button>
              ))}
            </div>
          </div>
        </CardBody>
      </Card>

      {loading ? (
        <div className="text-center py-16 text-gray-400">
          <div className="inline-block w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-3" />
          <p>Loading companies…</p>
        </div>
      ) : error ? (
        <div className="text-center py-16">
          <AlertTriangle className="mx-auto h-10 w-10 text-red-400 mb-3" />
          <p className="text-red-600 font-medium mb-3">{error}</p>
          <Button variant="outline" icon={<RefreshCw size={15} />} onClick={load}>Retry</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map(company => (
            <Card key={company.id} hover className="flex flex-col h-full">
              <div className="p-6 flex-grow cursor-pointer" onClick={() => navigate(`/companies/${company.id}`)}>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="h-11 w-11 flex-shrink-0 rounded-xl flex items-center justify-center text-lg font-bold text-white"
                      style={{ background: 'linear-gradient(135deg,#1d4ed8,#0d9488)' }}>
                      {company.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-gray-900 leading-tight">{company.name}</h3>
                      <p className="text-xs text-gray-500">{company.industry}</p>
                    </div>
                  </div>
                  <Badge variant={company.status === 'active' ? 'success' : 'error'} size="sm">
                    {company.status === 'active' ? 'Active' : 'Inactive'}
                  </Badge>
                </div>

                {company.description && (
                  <p className="text-sm text-gray-600 line-clamp-2 mb-4">{company.description}</p>
                )}

                <div className="space-y-1.5">
                  {company.location && (
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <MapPin size={12} className="text-gray-400" />
                      <span>{company.location}</span>
                    </div>
                  )}
                  {company.website && (
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <Globe size={12} className="text-gray-400" />
                      <span className="truncate">{company.website.replace(/^https?:\/\//, '')}</span>
                    </div>
                  )}
                  {company.contactPerson?.name && (
                    <p className="text-xs text-gray-400 pt-1">Contact: {company.contactPerson.name} ({company.contactPerson.position})</p>
                  )}
                </div>
              </div>

              <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-between items-center rounded-b-2xl">
                <Button variant="outline" size="sm" icon={<Eye size={14} />} onClick={() => navigate(`/companies/${company.id}`)}>View</Button>
                {isAdmin && (
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" icon={<Edit size={14} />} onClick={() => openEdit(company)}>Edit</Button>
                    <Button variant="error" size="sm" icon={<Trash size={14} />} onClick={() => openDelete(company)}>Delete</Button>
                  </div>
                )}
              </div>
            </Card>
          ))}
          {filtered.length === 0 && (
            <div className="col-span-full text-center py-16 text-gray-400">
              <p>No companies found matching your filters.</p>
            </div>
          )}
        </div>
      )}

      <Modal open={modal === 'add' || modal === 'edit'} onClose={closeModal}
        title={modal === 'add' ? 'Add New Company' : 'Edit Company'} size="lg">
        {FormFields}
      </Modal>

      <Modal open={modal === 'delete'} onClose={closeModal} title="Delete Company" size="sm">
        <div className="p-6">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-sm text-gray-700">
                Are you sure you want to delete <strong>{selected?.name}</strong>? All associated events and applications may be affected.
              </p>
              {formError && <p className="text-red-600 text-sm mt-2">{formError}</p>}
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <Button variant="outline" onClick={closeModal}>Cancel</Button>
            <Button variant="error" isLoading={saving} onClick={handleDelete}>Delete Company</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Companies;

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Eye, Edit, Trash, AlertTriangle, RefreshCw } from 'lucide-react';
import Card, { CardBody } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const EMPTY = {
  name: '', email: '', phone: '', degree: '', major: '',
  graduationYear: new Date().getFullYear() + 1, gpa: '', skills: '', status: 'active',
};

const field = (label: string, children: React.ReactNode) => (
  <div>
    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">{label}</label>
    {children}
  </div>
);

const inp = "w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent";

const Students: React.FC = () => {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'inactive'>('all');

  // Modal state
  const [modal, setModal] = useState<'add' | 'edit' | 'delete' | null>(null);
  const [selected, setSelected] = useState<any>(null);
  const [form, setForm] = useState({ ...EMPTY });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const load = () => {
    setLoading(true); setError('');
    api.getStudents()
      .then(setStudents)
      .catch(() => setError('Failed to load students. Is the PHP server running?'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const filtered = students.filter(s => {
    const q = searchTerm.toLowerCase();
    const matchesSearch = s.name.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      (s.major || '').toLowerCase().includes(q);
    const matchesFilter = activeFilter === 'all' ||
      (activeFilter === 'active' && s.status === 'active') ||
      (activeFilter === 'inactive' && s.status !== 'active');
    return matchesSearch && matchesFilter;
  });

  const openAdd = () => { setForm({ ...EMPTY }); setFormError(''); setModal('add'); };
  const openEdit = (s: any) => {
    setSelected(s);
    setForm({ name: s.name, email: s.email, phone: s.phone ?? '', degree: s.degree ?? '',
      major: s.major ?? '', graduationYear: s.graduationYear ?? new Date().getFullYear() + 1,
      gpa: s.gpa ?? '', skills: (s.skills ?? []).join(', '), status: s.status ?? 'active' });
    setFormError(''); setModal('edit');
  };
  const openDelete = (s: any) => { setSelected(s); setModal('delete'); };
  const closeModal = () => { setModal(null); setSelected(null); setSaving(false); setFormError(''); };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) { setFormError('Name and email are required.'); return; }
    setSaving(true); setFormError('');
    try {
      if (modal === 'add') {
        const created = await api.createStudent(form);
        setStudents(prev => [created, ...prev]);
      } else {
        const updated = await api.updateStudent(selected.id, form);
        setStudents(prev => prev.map(s => s.id === selected.id ? updated : s));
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
      await api.deleteStudent(selected.id);
      setStudents(prev => prev.filter(s => s.id !== selected.id));
      closeModal();
    } catch {
      setFormError('Failed to delete. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const FormFields = (
    <form id="student-form" onSubmit={handleSave}>
      <div className="p-6 space-y-4">
        {formError && (
          <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
            <AlertTriangle size={15} /> {formError}
          </div>
        )}
        <div className="grid grid-cols-2 gap-4">
          {field('Full Name', <input name="name" value={form.name} onChange={handleChange} className={inp} placeholder="Ravi Kumar" required />)}
          {field('Email', <input name="email" type="email" value={form.email} onChange={handleChange} className={inp} placeholder="ravi@example.com" required />)}
          {field('Phone', <input name="phone" value={form.phone} onChange={handleChange} className={inp} placeholder="+91 9876543210" />)}
          {field('Degree', <input name="degree" value={form.degree} onChange={handleChange} className={inp} placeholder="B.Tech" />)}
          {field('Major / Branch', <input name="major" value={form.major} onChange={handleChange} className={inp} placeholder="Computer Science" />)}
          {field('Graduation Year', <input name="graduationYear" type="number" value={form.graduationYear} onChange={handleChange} className={inp} min={2020} max={2035} />)}
          {field('GPA / CGPA', <input name="gpa" type="number" value={form.gpa} onChange={handleChange} className={inp} min="0" max="10" step="0.01" placeholder="8.5" />)}
          {field('Status', (
            <select name="status" value={form.status} onChange={handleChange} className={inp}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="placed">Placed</option>
            </select>
          ))}
        </div>
        {field('Skills (comma separated)', <input name="skills" value={form.skills} onChange={handleChange} className={inp} placeholder="React, Python, SQL, Machine Learning" />)}
      </div>
      <div className="px-6 py-4 bg-gray-50 border-t flex justify-end gap-3 rounded-b-2xl">
        <Button type="button" variant="outline" onClick={closeModal}>Cancel</Button>
        <Button type="submit" variant="primary" isLoading={saving}>
          {modal === 'add' ? 'Add Student' : 'Save Changes'}
        </Button>
      </div>
    </form>
  );

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Students</h1>
          <p className="text-sm text-gray-500 mt-0.5">{students.length} registered student{students.length !== 1 ? 's' : ''}</p>
        </div>
        {isAdmin && (
          <Button variant="primary" icon={<Plus size={16} />} className="mt-4 md:mt-0" onClick={openAdd}>
            Add Student
          </Button>
        )}
      </div>

      <Card className="mb-6">
        <CardBody>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input type="text" className="input pl-10" placeholder="Search by name, email, major…"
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
          <p>Loading students…</p>
        </div>
      ) : error ? (
        <div className="text-center py-16">
          <AlertTriangle className="mx-auto h-10 w-10 text-red-400 mb-3" />
          <p className="text-red-600 font-medium mb-3">{error}</p>
          <Button variant="outline" icon={<RefreshCw size={15} />} onClick={load}>Retry</Button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-100">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Student</th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Degree & Major</th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">GPA</th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Skills</th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(student => (
                  <tr key={student.id} className="hover:bg-blue-50 transition-colors cursor-pointer" onClick={() => navigate(`/students/${student.id}`)}>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0"
                          style={{ background: 'linear-gradient(135deg,#3b82f6,#0d9488)' }}>
                          {student.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-gray-900">{student.name}</div>
                          <div className="text-xs text-gray-500">{student.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">{student.degree}</div>
                      <div className="text-xs text-gray-500">{student.major}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">{Number(student.gpa).toFixed(2)}</div>
                      <div className="text-xs text-gray-500">Class of {student.graduationYear}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        {(student.skills || []).slice(0, 3).map((skill: string, i: number) => (
                          <Badge key={i} variant="primary" size="sm">{skill}</Badge>
                        ))}
                        {(student.skills || []).length > 3 && (
                          <Badge variant="secondary" size="sm">+{student.skills.length - 3}</Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={student.status === 'active' ? 'success' : student.status === 'placed' ? 'primary' : 'error'} size="sm">
                        {(student.status || 'active').charAt(0).toUpperCase() + (student.status || 'active').slice(1)}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" icon={<Eye size={14} />} onClick={() => navigate(`/students/${student.id}`)}>View</Button>
                        {isAdmin && (
                          <>
                            <Button variant="outline" size="sm" icon={<Edit size={14} />} onClick={() => openEdit(student)}>Edit</Button>
                            <Button variant="error" size="sm" icon={<Trash size={14} />} onClick={() => openDelete(student)}>Delete</Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="text-center py-16 text-gray-400">
                <p>No students found matching your filters.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal open={modal === 'add' || modal === 'edit'} onClose={closeModal}
        title={modal === 'add' ? 'Add New Student' : 'Edit Student'} size="lg">
        {FormFields}
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal open={modal === 'delete'} onClose={closeModal} title="Delete Student" size="sm">
        <div className="p-6">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-sm text-gray-700">
                Are you sure you want to delete <strong>{selected?.name}</strong>? This action cannot be undone.
              </p>
              {formError && <p className="text-red-600 text-sm mt-2">{formError}</p>}
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <Button variant="outline" onClick={closeModal}>Cancel</Button>
            <Button variant="error" isLoading={saving} onClick={handleDelete}>Delete Student</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Students;

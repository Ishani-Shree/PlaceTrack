import React, { useState, useEffect, useCallback } from 'react';
import {
  User, Mail, Phone, GraduationCap, Award, Calendar, Save, X,
  Edit3, CheckCircle, AlertTriangle, Github, Linkedin, Code2,
  ExternalLink, Plus, Trash2, BookOpen, Briefcase, Settings,
  LayoutGrid, FolderGit2, Layers, RefreshCw, Key, Bell, Lock,
  Hash, Link2, ChevronRight, Star
} from 'lucide-react';
import Card, { CardHeader, CardBody, CardFooter } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Skill {
  name: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
}

interface Certification {
  id: string;
  name: string;
  issuer: string;
  date: string;
  credentialUrl: string;
}

interface Project {
  id: string;
  title: string;
  description: string;
  techStack: string[];
  githubUrl: string;
  liveUrl: string;
}

interface FormData {
  // Overview
  name: string;
  email: string;
  phone: string;
  bio: string;
  // Academic
  degree: string;
  major: string;
  branch: string;
  registrationNo: string;
  graduationYear: number | string;
  gpa: number | string;
  backlogs: number | string;
  tenthPercent: number | string;
  twelfthPercent: number | string;
  preferredRoles: string;
  // Portfolio
  githubUrl: string;
  linkedinUrl: string;
  leetcodeUrl: string;
  codeforcesUrl: string;
  // Skills & Certs
  skills: Skill[];
  certifications: Certification[];
  // Projects
  projects: Project[];
  // Settings
  notifNewJobs: boolean;
  notifApplicationUpdate: boolean;
  notifEvents: boolean;
  privacyVisible: boolean;
  privacyResume: boolean;
}

type Tab = 'overview' | 'academic' | 'portfolio' | 'skills' | 'projects' | 'settings';

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'overview',  label: 'Overview',   icon: <LayoutGrid size={15} /> },
  { id: 'academic',  label: 'Academic',   icon: <GraduationCap size={15} /> },
  { id: 'portfolio', label: 'Portfolio',  icon: <Link2 size={15} /> },
  { id: 'skills',    label: 'Skills',     icon: <Layers size={15} /> },
  { id: 'projects',  label: 'Projects',   icon: <FolderGit2 size={15} /> },
  { id: 'settings',  label: 'Settings',   icon: <Settings size={15} /> },
];

const PROFICIENCY_VARIANTS: Record<Skill['level'], 'success' | 'warning' | 'primary'> = {
  Beginner:     'warning',
  Intermediate: 'primary',
  Advanced:     'success',
};

function uid(): string {
  return Math.random().toString(36).slice(2, 9);
}

function getInitials(name: string): string {
  return name.split(' ').map(n => n[0] ?? '').join('').toUpperCase().slice(0, 2);
}

// ─── Sub-components ───────────────────────────────────────────────────────────

const FieldLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
    {children}
  </label>
);

const ReadonlyValue: React.FC<{ value?: string | number; placeholder?: string }> = ({ value, placeholder = '—' }) => (
  <p className="text-sm text-gray-800 font-medium min-h-[2rem] flex items-center">
    {value !== undefined && value !== '' ? String(value) : <span className="text-gray-400 font-normal">{placeholder}</span>}
  </p>
);

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  icon?: React.ReactNode;
}
const Input: React.FC<InputProps> = ({ icon, className = '', ...props }) => (
  <div className="relative">
    {icon && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">{icon}</span>}
    <input
      className={`w-full ${icon ? 'pl-9' : 'pl-3.5'} pr-3.5 py-2.5 rounded-lg border border-gray-300 text-sm bg-white
        focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition ${className}`}
      {...props}
    />
  </div>
);

const Textarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = ({ className = '', ...props }) => (
  <textarea
    className={`w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm bg-white
      focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition resize-none ${className}`}
    {...props}
  />
);

const StatTile: React.FC<{ label: string; value: string | number; sub?: string; accent?: string }> = ({
  label, value, sub, accent = 'text-blue-600',
}) => (
  <div className="bg-gray-50 rounded-xl px-4 py-4 border border-gray-100">
    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">{label}</p>
    <p className={`text-2xl font-bold tabular-nums ${accent}`}>{value}</p>
    {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
  </div>
);

const SectionHeading: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h2 className="text-2xl font-bold text-gray-900 mb-0">{children}</h2>
);

// ─── Main Component ───────────────────────────────────────────────────────────

const Profile: React.FC = () => {
  const { user } = useAuth();
  const [studentData, setStudentData] = useState<any>(null);
  const [applications, setApplications] = useState<any[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState<string | null>(null);
  const [saved, setSaved]   = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [formData, setFormData] = useState<FormData>({
    name: '', email: '', phone: '', bio: '',
    degree: '', major: '', branch: '', registrationNo: '',
    graduationYear: '', gpa: '', backlogs: 0,
    tenthPercent: '', twelfthPercent: '', preferredRoles: '',
    githubUrl: '', linkedinUrl: '', leetcodeUrl: '', codeforcesUrl: '',
    skills: [], certifications: [], projects: [],
    notifNewJobs: true, notifApplicationUpdate: true, notifEvents: false,
    privacyVisible: true, privacyResume: false,
  });

  // Add-skill state
  const [newSkillName, setNewSkillName]   = useState('');
  const [newSkillLevel, setNewSkillLevel] = useState<Skill['level']>('Intermediate');

  // Add-cert state
  const [newCert, setNewCert] = useState<Omit<Certification, 'id'>>({
    name: '', issuer: '', date: '', credentialUrl: '',
  });
  const [showCertForm, setShowCertForm] = useState(false);

  // Project modal state
  const [projectModal, setProjectModal] = useState<{ open: boolean; mode: 'add' | 'edit'; data: Project }>({
    open: false,
    mode: 'add',
    data: { id: '', title: '', description: '', techStack: [], githubUrl: '', liveUrl: '' },
  });
  const [projectTechInput, setProjectTechInput] = useState('');

  // Settings change-password state
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });

  const buildFormFromData = useCallback((data: any): FormData => ({
    name:           data.name           ?? user?.name ?? '',
    email:          data.email          ?? user?.email ?? '',
    phone:          data.phone          ?? '',
    bio:            data.bio            ?? '',
    degree:         data.degree         ?? '',
    major:          data.major          ?? '',
    branch:         data.branch         ?? data.major ?? '',
    registrationNo: data.registrationNo ?? '',
    graduationYear: data.graduationYear ?? '',
    gpa:            data.gpa            ?? '',
    backlogs:       data.backlogs       ?? 0,
    tenthPercent:   data.tenthPercent   ?? '',
    twelfthPercent: data.twelfthPercent ?? '',
    preferredRoles: Array.isArray(data.preferredRoles)
      ? data.preferredRoles.join(', ')
      : (data.preferredRoles ?? ''),
    githubUrl:      data.githubUrl      ?? '',
    linkedinUrl:    data.linkedinUrl    ?? '',
    leetcodeUrl:    data.leetcodeUrl    ?? '',
    codeforcesUrl:  data.codeforcesUrl  ?? '',
    skills: Array.isArray(data.skills)
      ? (typeof data.skills[0] === 'string'
          ? data.skills.map((s: string) => ({ name: s, level: 'Intermediate' as Skill['level'] }))
          : data.skills)
      : [],
    certifications: Array.isArray(data.certifications) ? data.certifications : [],
    projects:       Array.isArray(data.projects)       ? data.projects : [],
    notifNewJobs:           data.notifNewJobs           ?? true,
    notifApplicationUpdate: data.notifApplicationUpdate ?? true,
    notifEvents:            data.notifEvents            ?? false,
    privacyVisible:         data.privacyVisible         ?? true,
    privacyResume:          data.privacyResume          ?? false,
  }), [user]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (user?.role === 'student') {
        const [data, apps] = await Promise.all([
          api.getStudent(user.id),
          api.getApplicationsByStudent(user.id).catch(() => []),
        ]);
        setStudentData(data);
        setApplications(apps);
        setFormData(buildFormFromData(data));
      } else {
        setFormData(f => ({ ...f, name: user?.name ?? '', email: user?.email ?? '' }));
      }
    } catch (e: any) {
      setError(e.message ?? 'Failed to load profile');
      if (user) setFormData(buildFormFromData({ name: user.name, email: user.email }));
    } finally {
      setLoading(false);
    }
  }, [user, buildFormFromData]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleChange = <K extends keyof FormData>(key: K, value: FormData[K]) => {
    setFormData(f => ({ ...f, [key]: value }));
  };

  const handleSave = async () => {
    if (!user || !studentData) { setIsEditing(false); return; }
    setSaving(true);
    try {
      const payload = {
        ...formData,
        preferredRoles: formData.preferredRoles.split(',').map(s => s.trim()).filter(Boolean),
        skills: formData.skills.map(s => s.name),
      };
      const updated = await api.updateStudent(studentData.id, payload);
      setStudentData(updated);
      // Gracefully attempt extended profile endpoint
      try {
        await (api as any).updateStudentExtendedProfile?.(studentData.id, formData);
      } catch { /* silently ignore if endpoint doesn't exist */ }
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
      setIsEditing(false);
    } catch (e: any) {
      setError(e.message ?? 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const cancelEdit = () => {
    if (studentData) setFormData(buildFormFromData(studentData));
    setIsEditing(false);
    setError(null);
  };

  // Skills
  const addSkill = () => {
    const trimmed = newSkillName.trim();
    if (!trimmed) return;
    if (formData.skills.some(s => s.name.toLowerCase() === trimmed.toLowerCase())) return;
    handleChange('skills', [...formData.skills, { name: trimmed, level: newSkillLevel }]);
    setNewSkillName('');
  };

  const removeSkill = (idx: number) => {
    handleChange('skills', formData.skills.filter((_, i) => i !== idx));
  };

  // Certifications
  const addCert = () => {
    if (!newCert.name.trim()) return;
    handleChange('certifications', [...formData.certifications, { ...newCert, id: uid() }]);
    setNewCert({ name: '', issuer: '', date: '', credentialUrl: '' });
    setShowCertForm(false);
  };
  const removeCert = (id: string) => {
    handleChange('certifications', formData.certifications.filter(c => c.id !== id));
  };

  // Projects
  const openAddProject = () => {
    setProjectTechInput('');
    setProjectModal({ open: true, mode: 'add', data: { id: '', title: '', description: '', techStack: [], githubUrl: '', liveUrl: '' } });
  };
  const openEditProject = (p: Project) => {
    setProjectTechInput(p.techStack.join(', '));
    setProjectModal({ open: true, mode: 'edit', data: { ...p } });
  };
  const saveProject = () => {
    const p = { ...projectModal.data, techStack: projectTechInput.split(',').map(s => s.trim()).filter(Boolean) };
    if (projectModal.mode === 'add') {
      p.id = uid();
      handleChange('projects', [...formData.projects, p]);
    } else {
      handleChange('projects', formData.projects.map(x => x.id === p.id ? p : x));
    }
    setProjectModal(m => ({ ...m, open: false }));
  };
  const deleteProject = (id: string) => {
    handleChange('projects', formData.projects.filter(p => p.id !== id));
  };

  // ─── Render guards ──────────────────────────────────────────────────────────

  if (loading) return (
    <div className="animate-fade-in flex flex-col items-center justify-center min-h-64 gap-3">
      <div className="w-9 h-9 rounded-full border-4 border-blue-600 border-t-transparent animate-spin" />
      <p className="text-sm text-gray-500">Loading…</p>
    </div>
  );

  if (!user) return null;

  const initials = getInitials(user.name);
  const gpaNum = parseFloat(String(studentData?.gpa ?? formData.gpa));

  // ─── Tab panels ─────────────────────────────────────────────────────────────

  const tabOverview = (
    <div className="space-y-6">
      {/* Identity hero */}
      <Card hover={false}>
        <CardBody>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div
              className="w-20 h-20 rounded-2xl flex items-center justify-center text-2xl font-bold text-white flex-shrink-0"
              style={{ background: 'linear-gradient(135deg,#3b82f6,#0d9488)' }}
            >
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              {isEditing ? (
                <Input
                  value={formData.name}
                  onChange={e => handleChange('name', e.target.value)}
                  className="text-lg font-bold mb-2"
                  placeholder="Full name"
                />
              ) : (
                <h1 className="text-2xl font-bold text-gray-900 truncate">{formData.name || user.name}</h1>
              )}
              <div className="flex flex-wrap gap-2 mt-2">
                <Badge variant={user.role === 'admin' ? 'primary' : 'secondary'}>
                  {user.role === 'admin' ? 'Administrator' : 'Student'}
                </Badge>
                {studentData && (
                  <Badge variant={studentData.status === 'active' ? 'success' : 'error'}>
                    {studentData.status === 'active' ? 'Active' : 'Inactive'}
                  </Badge>
                )}
                {formData.degree && <Badge variant="accent">{formData.degree}</Badge>}
              </div>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Quick stats */}
      {user.role === 'student' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatTile
            label="CGPA"
            value={!isNaN(gpaNum) ? gpaNum.toFixed(2) : '—'}
            sub="out of 10"
            accent="text-blue-600"
          />
          <StatTile
            label="Backlogs"
            value={formData.backlogs ?? 0}
            sub="active backlogs"
            accent={Number(formData.backlogs) > 0 ? 'text-red-600' : 'text-green-600'}
          />
          <StatTile
            label="Grad Year"
            value={formData.graduationYear || '—'}
            sub="expected"
            accent="text-teal-600"
          />
          <StatTile
            label="Applications"
            value={applications.length}
            sub="submitted"
            accent="text-amber-600"
          />
        </div>
      )}

      {/* Bio */}
      <Card hover={false}>
        <CardHeader>
          <SectionHeading>About</SectionHeading>
          <p className="text-sm text-gray-500 mt-0.5">A short introduction about yourself</p>
        </CardHeader>
        <CardBody>
          {isEditing ? (
            <Textarea
              rows={4}
              value={formData.bio}
              onChange={e => handleChange('bio', e.target.value)}
              placeholder="Write a short bio — your goals, interests, and what makes you stand out…"
            />
          ) : (
            <p className="text-sm text-gray-700 leading-relaxed">
              {formData.bio || <span className="text-gray-400 italic">No bio added yet.</span>}
            </p>
          )}
        </CardBody>
      </Card>

      {/* Contact */}
      <Card hover={false}>
        <CardHeader>
          <SectionHeading>Contact</SectionHeading>
        </CardHeader>
        <CardBody>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <FieldLabel>Email Address</FieldLabel>
              {isEditing ? (
                <Input
                  type="email"
                  icon={<Mail size={15} />}
                  value={formData.email}
                  onChange={e => handleChange('email', e.target.value)}
                  placeholder="you@example.com"
                />
              ) : (
                <div className="flex items-center gap-2 text-sm text-gray-800">
                  <Mail size={14} className="text-gray-400 flex-shrink-0" />
                  <ReadonlyValue value={formData.email} placeholder="Not set" />
                </div>
              )}
            </div>
            <div>
              <FieldLabel>Phone Number</FieldLabel>
              {isEditing ? (
                <Input
                  type="tel"
                  icon={<Phone size={15} />}
                  value={formData.phone}
                  onChange={e => handleChange('phone', e.target.value)}
                  placeholder="+91 9876543210"
                />
              ) : (
                <div className="flex items-center gap-2 text-sm text-gray-800">
                  <Phone size={14} className="text-gray-400 flex-shrink-0" />
                  <ReadonlyValue value={formData.phone} placeholder="Not set" />
                </div>
              )}
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );

  const tabAcademic = (
    <div className="space-y-6">
      <Card hover={false}>
        <CardHeader>
          <SectionHeading>Academic Details</SectionHeading>
          <p className="text-sm text-gray-500 mt-0.5">Degree, institution, and scores</p>
        </CardHeader>
        <CardBody>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Degree */}
            <div>
              <FieldLabel>Degree</FieldLabel>
              {isEditing ? (
                <Input value={formData.degree} onChange={e => handleChange('degree', e.target.value)} placeholder="B.Tech" />
              ) : <ReadonlyValue value={formData.degree} />}
            </div>

            {/* Major */}
            <div>
              <FieldLabel>Major</FieldLabel>
              {isEditing ? (
                <Input value={formData.major} onChange={e => handleChange('major', e.target.value)} placeholder="Computer Science" />
              ) : <ReadonlyValue value={formData.major} />}
            </div>

            {/* Branch */}
            <div>
              <FieldLabel>Branch / Specialisation</FieldLabel>
              {isEditing ? (
                <Input value={formData.branch} onChange={e => handleChange('branch', e.target.value)} placeholder="Artificial Intelligence" />
              ) : <ReadonlyValue value={formData.branch} />}
            </div>

            {/* Registration No */}
            <div>
              <FieldLabel>Registration No.</FieldLabel>
              {isEditing ? (
                <Input
                  icon={<Hash size={14} />}
                  value={formData.registrationNo}
                  onChange={e => handleChange('registrationNo', e.target.value)}
                  placeholder="e.g. 20CS001"
                />
              ) : (
                <div className="flex items-center gap-2">
                  <Hash size={13} className="text-gray-400" />
                  <ReadonlyValue value={formData.registrationNo} />
                </div>
              )}
            </div>

            {/* Graduation Year */}
            <div>
              <FieldLabel>Year of Graduation</FieldLabel>
              {isEditing ? (
                <Input
                  type="number"
                  icon={<Calendar size={14} />}
                  value={String(formData.graduationYear)}
                  onChange={e => handleChange('graduationYear', e.target.value)}
                  min={2020} max={2035}
                  placeholder="2025"
                />
              ) : (
                <div className="flex items-center gap-2">
                  <Calendar size={13} className="text-gray-400" />
                  <ReadonlyValue value={formData.graduationYear} />
                </div>
              )}
            </div>

            {/* Active backlogs */}
            <div>
              <FieldLabel>Active Backlogs</FieldLabel>
              {isEditing ? (
                <Input
                  type="number"
                  value={String(formData.backlogs)}
                  onChange={e => handleChange('backlogs', e.target.value)}
                  min={0} max={20}
                  placeholder="0"
                />
              ) : <ReadonlyValue value={formData.backlogs} />}
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Scores */}
      <Card hover={false}>
        <CardHeader>
          <h3 className="text-lg font-semibold text-gray-900">Scores</h3>
        </CardHeader>
        <CardBody>
          {/* CGPA large display */}
          <div className="flex items-end gap-2 mb-6">
            <span
              className="text-5xl font-bold tabular-nums"
              style={{ color: '#3b82f6' }}
            >
              {!isNaN(gpaNum) ? gpaNum.toFixed(2) : '—'}
            </span>
            <span className="text-gray-400 text-sm mb-1.5">/ 10 CGPA</span>
            {isEditing && (
              <div className="ml-4">
                <Input
                  type="number"
                  value={String(formData.gpa)}
                  onChange={e => handleChange('gpa', e.target.value)}
                  min={0} max={10} step={0.01}
                  placeholder="8.50"
                  className="w-28"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <FieldLabel>10th Percentage</FieldLabel>
              {isEditing ? (
                <Input
                  type="number"
                  value={String(formData.tenthPercent)}
                  onChange={e => handleChange('tenthPercent', e.target.value)}
                  min={0} max={100} step={0.01}
                  placeholder="e.g. 89.40"
                />
              ) : (
                <ReadonlyValue value={formData.tenthPercent ? `${formData.tenthPercent}%` : ''} />
              )}
            </div>
            <div>
              <FieldLabel>12th Percentage</FieldLabel>
              {isEditing ? (
                <Input
                  type="number"
                  value={String(formData.twelfthPercent)}
                  onChange={e => handleChange('twelfthPercent', e.target.value)}
                  min={0} max={100} step={0.01}
                  placeholder="e.g. 82.60"
                />
              ) : (
                <ReadonlyValue value={formData.twelfthPercent ? `${formData.twelfthPercent}%` : ''} />
              )}
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Preferred Roles */}
      <Card hover={false}>
        <CardHeader>
          <h3 className="text-lg font-semibold text-gray-900">Preferred Roles</h3>
          <p className="text-sm text-gray-500 mt-0.5">Roles you are targeting (comma separated)</p>
        </CardHeader>
        <CardBody>
          {isEditing ? (
            <Input
              value={formData.preferredRoles}
              onChange={e => handleChange('preferredRoles', e.target.value)}
              placeholder="Frontend Developer, Data Analyst, Product Manager…"
            />
          ) : (
            <div className="flex flex-wrap gap-2">
              {formData.preferredRoles
                ? formData.preferredRoles.split(',').map(r => r.trim()).filter(Boolean).map((r, i) => (
                    <Badge key={i} variant="accent">{r}</Badge>
                  ))
                : <span className="text-sm text-gray-400">No preferred roles set.</span>
              }
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );

  const SocialRow: React.FC<{
    icon: React.ReactNode;
    label: string;
    fieldKey: keyof FormData;
    placeholder: string;
  }> = ({ icon, label, fieldKey, placeholder }) => {
    const val = String(formData[fieldKey] ?? '');
    return (
      <div className="flex items-center gap-4 py-3 border-b border-gray-100 last:border-0">
        <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-gray-500 flex-shrink-0">
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-0.5">{label}</p>
          {isEditing ? (
            <Input
              value={val}
              onChange={e => handleChange(fieldKey, e.target.value as FormData[typeof fieldKey])}
              placeholder={placeholder}
            />
          ) : val ? (
            <a
              href={val.startsWith('http') ? val : `https://${val}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800 font-medium truncate"
            >
              {val}
              <ExternalLink size={12} className="flex-shrink-0" />
            </a>
          ) : (
            <span className="text-sm text-gray-400">Not set</span>
          )}
        </div>
      </div>
    );
  };

  const tabPortfolio = (
    <div className="space-y-6">
      <Card hover={false}>
        <CardHeader>
          <SectionHeading>Social & Portfolio Links</SectionHeading>
          <p className="text-sm text-gray-500 mt-0.5">Your presence across platforms</p>
        </CardHeader>
        <CardBody className="!py-0">
          <SocialRow icon={<Github size={16} />}  label="GitHub"      fieldKey="githubUrl"     placeholder="github.com/yourusername" />
          <SocialRow icon={<Linkedin size={16} />} label="LinkedIn"   fieldKey="linkedinUrl"   placeholder="linkedin.com/in/yourprofile" />
          <SocialRow icon={<Code2 size={16} />}    label="LeetCode"   fieldKey="leetcodeUrl"   placeholder="leetcode.com/u/yourusername" />
          <SocialRow icon={<BookOpen size={16} />} label="Codeforces" fieldKey="codeforcesUrl" placeholder="codeforces.com/profile/yourhandle" />
        </CardBody>
      </Card>
    </div>
  );

  const tabSkills = (
    <div className="space-y-6">
      {/* Skills */}
      <Card hover={false}>
        <CardHeader>
          <SectionHeading>Skills</SectionHeading>
          <p className="text-sm text-gray-500 mt-0.5">Technical and professional skills</p>
        </CardHeader>
        <CardBody>
          {/* Skill tags */}
          <div className="flex flex-wrap gap-2 mb-4">
            {formData.skills.length === 0 && (
              <span className="text-sm text-gray-400">No skills added yet.</span>
            )}
            {formData.skills.map((skill, idx) => (
              <div key={idx} className="flex items-center gap-1.5 bg-gray-50 border border-gray-200 rounded-full pl-3 pr-2 py-1">
                <span className="text-sm font-medium text-gray-800">{skill.name}</span>
                <Badge variant={PROFICIENCY_VARIANTS[skill.level]} size="sm">{skill.level}</Badge>
                {isEditing && (
                  <button
                    onClick={() => removeSkill(idx)}
                    className="ml-1 text-gray-400 hover:text-red-500 transition-colors"
                    aria-label={`Remove ${skill.name}`}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Add skill */}
          {isEditing && (
            <div className="flex gap-2 mt-3 flex-wrap sm:flex-nowrap">
              <Input
                value={newSkillName}
                onChange={e => setNewSkillName(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); } }}
                placeholder="Skill name (e.g. React)"
                className="flex-1"
              />
              <select
                value={newSkillLevel}
                onChange={e => setNewSkillLevel(e.target.value as Skill['level'])}
                className="px-3 py-2.5 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
              <Button variant="secondary" icon={<Plus size={14} />} onClick={addSkill}>Add</Button>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Certifications */}
      <Card hover={false}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <SectionHeading>Certifications</SectionHeading>
              <p className="text-sm text-gray-500 mt-0.5">Credentials and course completions</p>
            </div>
            {isEditing && (
              <Button variant="outline" size="sm" icon={<Plus size={13} />} onClick={() => setShowCertForm(true)}>
                Add
              </Button>
            )}
          </div>
        </CardHeader>
        <CardBody>
          {formData.certifications.length === 0 && !showCertForm && (
            <p className="text-sm text-gray-400">No certifications added yet.</p>
          )}
          <div className="space-y-3">
            {formData.certifications.map(cert => (
              <div key={cert.id} className="flex items-start justify-between gap-3 bg-gray-50 rounded-xl p-4 border border-gray-100">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900">{cert.name}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{cert.issuer} {cert.date && `· ${cert.date}`}</p>
                  {cert.credentialUrl && (
                    <a
                      href={cert.credentialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-600 hover:underline flex items-center gap-1 mt-1"
                    >
                      View Credential <ExternalLink size={10} />
                    </a>
                  )}
                </div>
                {isEditing && (
                  <button
                    onClick={() => removeCert(cert.id)}
                    className="text-gray-400 hover:text-red-500 transition-colors flex-shrink-0"
                    aria-label="Remove certification"
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Add cert inline form */}
          {isEditing && showCertForm && (
            <div className="mt-4 border border-blue-100 rounded-xl p-4 bg-blue-50 space-y-3">
              <p className="text-sm font-semibold text-gray-700">New Certification</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <FieldLabel>Name</FieldLabel>
                  <Input value={newCert.name} onChange={e => setNewCert(c => ({ ...c, name: e.target.value }))} placeholder="AWS Cloud Practitioner" />
                </div>
                <div>
                  <FieldLabel>Issuer</FieldLabel>
                  <Input value={newCert.issuer} onChange={e => setNewCert(c => ({ ...c, issuer: e.target.value }))} placeholder="Amazon" />
                </div>
                <div>
                  <FieldLabel>Date</FieldLabel>
                  <Input type="date" value={newCert.date} onChange={e => setNewCert(c => ({ ...c, date: e.target.value }))} />
                </div>
                <div>
                  <FieldLabel>Credential URL</FieldLabel>
                  <Input value={newCert.credentialUrl} onChange={e => setNewCert(c => ({ ...c, credentialUrl: e.target.value }))} placeholder="https://…" />
                </div>
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" size="sm" onClick={() => setShowCertForm(false)}>Cancel</Button>
                <Button variant="primary" size="sm" icon={<Plus size={13} />} onClick={addCert}>Add Certification</Button>
              </div>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );

  const tabProjects = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <SectionHeading>Projects</SectionHeading>
          <p className="text-sm text-gray-500 mt-1">Showcase your work and side projects</p>
        </div>
        {isEditing && (
          <Button variant="primary" icon={<Plus size={14} />} onClick={openAddProject}>Add Project</Button>
        )}
      </div>

      {formData.projects.length === 0 && (
        <Card hover={false}>
          <CardBody>
            <div className="text-center py-8">
              <FolderGit2 size={36} className="text-gray-300 mx-auto mb-3" />
              <p className="text-sm text-gray-500">No projects added yet.</p>
              {isEditing && (
                <Button variant="outline" size="sm" className="mt-3" onClick={openAddProject}>Add your first project</Button>
              )}
            </div>
          </CardBody>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {formData.projects.map(proj => (
          <Card key={proj.id} hover={false}>
            <CardBody>
              <div className="flex items-start justify-between gap-2 mb-2">
                <h3 className="text-base font-semibold text-gray-900 leading-snug">{proj.title}</h3>
                {isEditing && (
                  <div className="flex gap-1 flex-shrink-0">
                    <button
                      onClick={() => openEditProject(proj)}
                      className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      aria-label="Edit project"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      onClick={() => deleteProject(proj.id)}
                      className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      aria-label="Delete project"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
              <p className="text-sm text-gray-600 leading-relaxed mb-3">{proj.description}</p>
              {proj.techStack.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {proj.techStack.map((t, i) => (
                    <span key={i} className="text-xs font-medium bg-gray-100 text-gray-700 rounded-md px-2 py-0.5">{t}</span>
                  ))}
                </div>
              )}
              <div className="flex gap-3 mt-auto">
                {proj.githubUrl && (
                  <a
                    href={proj.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-xs text-gray-600 hover:text-blue-600 font-medium transition-colors"
                  >
                    <Github size={13} /> GitHub
                  </a>
                )}
                {proj.liveUrl && (
                  <a
                    href={proj.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-xs text-gray-600 hover:text-teal-600 font-medium transition-colors"
                  >
                    <ExternalLink size={13} /> Live Demo
                  </a>
                )}
              </div>
            </CardBody>
          </Card>
        ))}
      </div>

      {/* Add/Edit Project Modal */}
      <Modal
        open={projectModal.open}
        onClose={() => setProjectModal(m => ({ ...m, open: false }))}
        title={projectModal.mode === 'add' ? 'Add Project' : 'Edit Project'}
        size="md"
      >
        <div className="p-6 space-y-4">
          <div>
            <FieldLabel>Title</FieldLabel>
            <Input
              value={projectModal.data.title}
              onChange={e => setProjectModal(m => ({ ...m, data: { ...m.data, title: e.target.value } }))}
              placeholder="My Awesome Project"
            />
          </div>
          <div>
            <FieldLabel>Description</FieldLabel>
            <Textarea
              rows={3}
              value={projectModal.data.description}
              onChange={e => setProjectModal(m => ({ ...m, data: { ...m.data, description: e.target.value } }))}
              placeholder="Brief description of what the project does…"
            />
          </div>
          <div>
            <FieldLabel>Tech Stack (comma separated)</FieldLabel>
            <Input
              value={projectTechInput}
              onChange={e => setProjectTechInput(e.target.value)}
              placeholder="React, Node.js, PostgreSQL"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel>GitHub URL</FieldLabel>
              <Input
                icon={<Github size={14} />}
                value={projectModal.data.githubUrl}
                onChange={e => setProjectModal(m => ({ ...m, data: { ...m.data, githubUrl: e.target.value } }))}
                placeholder="github.com/…"
              />
            </div>
            <div>
              <FieldLabel>Live Demo URL</FieldLabel>
              <Input
                icon={<ExternalLink size={14} />}
                value={projectModal.data.liveUrl}
                onChange={e => setProjectModal(m => ({ ...m, data: { ...m.data, liveUrl: e.target.value } }))}
                placeholder="https://myapp.vercel.app"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setProjectModal(m => ({ ...m, open: false }))}>Cancel</Button>
            <Button variant="primary" icon={<Save size={14} />} onClick={saveProject}>
              {projectModal.mode === 'add' ? 'Add Project' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );

  const CheckRow: React.FC<{ label: string; sub?: string; checked: boolean; onChange: (v: boolean) => void }> = ({
    label, sub, checked, onChange,
  }) => (
    <label className="flex items-start gap-3 cursor-pointer py-3 border-b border-gray-100 last:border-0">
      <div className="relative flex-shrink-0 mt-0.5">
        <input
          type="checkbox"
          checked={checked}
          onChange={e => onChange(e.target.checked)}
          className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
        />
      </div>
      <div>
        <p className="text-sm font-medium text-gray-800">{label}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </label>
  );

  const tabSettings = (
    <div className="space-y-6">
      {/* Change Password */}
      <Card hover={false}>
        <CardHeader>
          <SectionHeading>Security</SectionHeading>
          <p className="text-sm text-gray-500 mt-0.5">Update your account password</p>
        </CardHeader>
        <CardBody>
          <div className="max-w-sm space-y-4">
            <div>
              <FieldLabel>Current Password</FieldLabel>
              <Input
                type="password"
                icon={<Key size={14} />}
                value={pwForm.current}
                onChange={e => setPwForm(p => ({ ...p, current: e.target.value }))}
                placeholder="Enter current password"
              />
            </div>
            <div>
              <FieldLabel>New Password</FieldLabel>
              <Input
                type="password"
                icon={<Key size={14} />}
                value={pwForm.next}
                onChange={e => setPwForm(p => ({ ...p, next: e.target.value }))}
                placeholder="At least 8 characters"
              />
            </div>
            <div>
              <FieldLabel>Confirm New Password</FieldLabel>
              <Input
                type="password"
                icon={<Key size={14} />}
                value={pwForm.confirm}
                onChange={e => setPwForm(p => ({ ...p, confirm: e.target.value }))}
                placeholder="Re-enter new password"
              />
            </div>
            {pwForm.next && pwForm.confirm && pwForm.next !== pwForm.confirm && (
              <p className="text-xs text-red-600 flex items-center gap-1">
                <AlertTriangle size={12} /> Passwords do not match
              </p>
            )}
            <Button variant="primary" size="sm" icon={<Key size={13} />}
              disabled={!pwForm.current || !pwForm.next || pwForm.next !== pwForm.confirm}>
              Update Password
            </Button>
          </div>
        </CardBody>
      </Card>

      {/* Notifications */}
      <Card hover={false}>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Bell size={16} className="text-gray-500" />
            <SectionHeading>Notifications</SectionHeading>
          </div>
          <p className="text-sm text-gray-500 mt-0.5">Choose what you want to be notified about</p>
        </CardHeader>
        <CardBody className="!py-0">
          <CheckRow
            label="New job postings"
            sub="Get notified when new placement drives are announced"
            checked={formData.notifNewJobs}
            onChange={v => handleChange('notifNewJobs', v)}
          />
          <CheckRow
            label="Application status updates"
            sub="Receive updates when your application status changes"
            checked={formData.notifApplicationUpdate}
            onChange={v => handleChange('notifApplicationUpdate', v)}
          />
          <CheckRow
            label="Placement events &amp; workshops"
            sub="Reminders for upcoming career events"
            checked={formData.notifEvents}
            onChange={v => handleChange('notifEvents', v)}
          />
        </CardBody>
      </Card>

      {/* Privacy */}
      <Card hover={false}>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Lock size={16} className="text-gray-500" />
            <SectionHeading>Privacy</SectionHeading>
          </div>
          <p className="text-sm text-gray-500 mt-0.5">Control who can see your information</p>
        </CardHeader>
        <CardBody className="!py-0">
          <CheckRow
            label="Make profile visible to partner companies"
            sub="Companies can discover your profile during hiring"
            checked={formData.privacyVisible}
            onChange={v => handleChange('privacyVisible', v)}
          />
          <CheckRow
            label="Share resume with recruiters automatically"
            sub="Recruiters will receive your resume when they shortlist you"
            checked={formData.privacyResume}
            onChange={v => handleChange('privacyResume', v)}
          />
        </CardBody>
      </Card>
    </div>
  );

  const PANEL: Record<Tab, React.ReactNode> = {
    overview:  tabOverview,
    academic:  tabAcademic,
    portfolio: tabPortfolio,
    skills:    tabSkills,
    projects:  tabProjects,
    settings:  tabSettings,
  };

  // ─── Layout ─────────────────────────────────────────────────────────────────

  return (
    <div className="animate-fade-in">
      {/* Top bar */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
          <p className="text-sm text-gray-500 mt-0.5">Manage your information, portfolio, and preferences</p>
        </div>
        <div className="flex items-center gap-2">
          {isEditing ? (
            <>
              <Button variant="outline" size="sm" icon={<X size={14} />} onClick={cancelEdit}>Discard</Button>
              <Button variant="primary" size="sm" icon={<Save size={14} />} isLoading={saving} onClick={handleSave}>
                Save Changes
              </Button>
            </>
          ) : (
            <Button variant="primary" size="sm" icon={<Edit3 size={14} />} onClick={() => setIsEditing(true)}>
              Edit Profile
            </Button>
          )}
        </div>
      </div>

      {/* Success toast */}
      {saved && (
        <div className="mb-4 flex items-center gap-2 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl text-sm">
          <CheckCircle size={15} /> Profile updated successfully.
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div className="mb-4 flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
          <AlertTriangle size={15} className="flex-shrink-0" />
          <span className="flex-1">{error}</span>
          <Button variant="error" size="sm" icon={<RefreshCw size={13} />} onClick={loadData}>Retry</Button>
        </div>
      )}

      {/* Main layout: sidebar identity + content */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Identity sidebar */}
        <div className="w-full lg:w-56 flex-shrink-0 space-y-4">
          {/* Avatar card */}
          <Card hover={false}>
            <CardBody className="!p-4">
              <div className="flex flex-col items-center text-center">
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-bold text-white mb-3"
                  style={{ background: 'linear-gradient(135deg,#3b82f6,#0d9488)' }}
                >
                  {initials}
                </div>
                <p className="font-bold text-gray-900 text-sm leading-snug">{user.name}</p>
                <p className="text-xs text-gray-500 mt-0.5 truncate w-full">{user.email}</p>
                <div className="flex flex-wrap justify-center gap-1.5 mt-2">
                  <Badge variant={user.role === 'admin' ? 'primary' : 'secondary'} size="sm">
                    {user.role === 'admin' ? 'Admin' : 'Student'}
                  </Badge>
                  {studentData && (
                    <Badge variant={studentData.status === 'active' ? 'success' : 'error'} size="sm">
                      {studentData.status ?? 'active'}
                    </Badge>
                  )}
                </div>
              </div>
            </CardBody>
          </Card>

          {/* Tab nav */}
          <nav className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            {TABS.map((tab, idx) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors
                  ${idx < TABS.length - 1 ? 'border-b border-gray-100' : ''}
                  ${activeTab === tab.id
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
              >
                <span className={activeTab === tab.id ? 'text-blue-600' : 'text-gray-400'}>
                  {tab.icon}
                </span>
                {tab.label}
                {activeTab === tab.id && (
                  <ChevronRight size={13} className="ml-auto text-blue-400" />
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab content */}
        <div className="flex-1 min-w-0">
          {PANEL[activeTab]}
        </div>
      </div>
    </div>
  );
};

export default Profile;

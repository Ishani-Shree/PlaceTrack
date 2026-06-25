import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, Building2, Calendar,
  ClipboardList, LogOut, Menu, X, GraduationCap,
  ChevronRight, Briefcase, CheckCircle, Sparkles,
  BookOpen, Award, User, Bell, BarChart2, Plus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface NavItem {
  name: string;
  href: string;
  icon: React.FC<{ size?: number; className?: string }>;
  end?: boolean;
}

const studentNav: NavItem[] = [
  { name: 'Dashboard',       href: '/',               icon: LayoutDashboard, end: true },
  { name: 'Job Portal',      href: '/job-portal',     icon: Briefcase },
  { name: 'My Applications', href: '/my-applications', icon: ClipboardList },
  { name: 'Eligibility Check', href: '/eligibility',  icon: CheckCircle },
  { name: 'AI Resume',       href: '/ai-resume',      icon: Sparkles },
  { name: 'Interview Prep',  href: '/interview-prep', icon: BookOpen },
  { name: 'My Offers',       href: '/offers',         icon: Award },
  { name: 'Profile',         href: '/profile',        icon: User },
];

const adminNav: NavItem[] = [
  { name: 'Dashboard',     href: '/',            icon: LayoutDashboard, end: true },
  { name: 'Students',      href: '/students',    icon: Users },
  { name: 'Companies',     href: '/companies',   icon: Building2 },
  { name: 'Drives & Events', href: '/drives',   icon: Calendar },
  { name: 'Applications',  href: '/applications', icon: ClipboardList },
  { name: 'Offers',        href: '/offers',      icon: Award },
  { name: 'Notice Board',  href: '/notices',     icon: Bell },
  { name: 'Analytics',     href: '/analytics',   icon: BarChart2 },
  { name: 'Profile',       href: '/profile',     icon: User },
];

const placementOfficerNav: NavItem[] = [
  { name: 'Statistics',    href: '/officer-dashboard', icon: LayoutDashboard },
  { name: 'Students',      href: '/students',          icon: Users },
  { name: 'Companies',     href: '/companies',         icon: Building2 },
  { name: 'Drives',        href: '/drives',            icon: Calendar },
  { name: 'Applications',  href: '/applications',      icon: ClipboardList },
  { name: 'Notice Board',  href: '/notices',           icon: Bell },
  { name: 'Analytics',     href: '/analytics',         icon: BarChart2 },
  { name: 'Profile',       href: '/profile',           icon: User },
];

const recruiterNav: NavItem[] = [
  { name: 'Dashboard',  href: '/recruiter',    icon: LayoutDashboard },
  { name: 'Post Jobs',  href: '/events',       icon: Plus },
  { name: 'Applicants', href: '/applications', icon: Users },
  { name: 'Offers',     href: '/offers',       icon: Award },
  { name: 'Profile',    href: '/profile',      icon: User },
];

function getNav(role?: string): NavItem[] {
  switch (role) {
    case 'admin':              return adminNav;
    case 'placement_officer':  return placementOfficerNav;
    case 'recruiter':          return recruiterNav;
    default:                   return studentNav;
  }
}

const MainLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === 'admin';
  const isRecruiter = user?.role === 'recruiter';
  const isPlacementOfficer = user?.role === 'placement_officer';

  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const nav = getNav(user?.role);

  const initials = (user?.name ?? 'U')
    .split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);

  const Sidebar: React.FC<{ mobile?: boolean }> = ({ mobile }) => (
    <div
      className={`flex flex-col h-full ${mobile ? '' : ''}`}
      style={{ background: 'linear-gradient(180deg, #0f172a 0%, #1e3a5f 60%, #0f4c75 100%)' }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-white/10">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: 'linear-gradient(135deg,#3b82f6,#0d9488)' }}
        >
          <GraduationCap className="w-5 h-5 text-white" />
        </div>
        <div>
          <p className="text-white font-bold text-sm leading-none">PlaceTrack</p>
          <p className="text-blue-300 text-xs mt-0.5">Management System</p>
        </div>
        {mobile && (
          <button onClick={() => setOpen(false)} className="ml-auto text-white/60 hover:text-white">
            <X size={20} />
          </button>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        <p className="px-3 text-[10px] font-semibold uppercase tracking-widest text-blue-300/60 mb-2">
          Navigation
        </p>
        {nav.map(({ name, href, icon: Icon, end }) => (
          <NavLink key={name} to={href} end={end} onClick={() => setOpen(false)}>
            {({ isActive }) => (
              <div
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-white/15 text-white'
                    : 'text-blue-100/70 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                <Icon size={18} className={`flex-shrink-0 ${isActive ? 'text-blue-300' : 'text-blue-300/60'}`} />
                <span className="flex-1">{name}</span>
                {isActive && <ChevronRight size={14} className="text-blue-300/60" />}
              </div>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User card */}
      <div className="p-3 border-t border-white/10">
        <div className="flex items-center gap-3 px-3 py-3 rounded-xl bg-white/5">
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
            style={{ background: 'linear-gradient(135deg,#3b82f6,#0d9488)' }}
          >
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-sm font-medium truncate">{user?.name}</p>
            <p className="text-blue-300/70 text-xs capitalize">{user?.role}</p>
          </div>
          <button
            onClick={logout}
            title="Sign out"
            className="text-blue-300/60 hover:text-white transition-colors flex-shrink-0"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex md:flex-shrink-0 w-60">
        <div className="w-full">
          <Sidebar />
        </div>
      </aside>

      {/* Mobile overlay */}
      {open && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="relative w-64 flex-shrink-0">
            <Sidebar mobile />
          </div>
        </div>
      )}

      {/* Main area */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="flex-shrink-0 h-14 bg-white border-b border-gray-200 flex items-center px-4 gap-3 z-10">
          <button onClick={() => setOpen(true)} className="md:hidden text-gray-500 hover:text-gray-700">
            <Menu size={22} />
          </button>

          <div className="flex-1" />

          {/* Right: profile button */}
          <button
            onClick={() => navigate('/profile')}
            className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors group"
          >
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold text-white flex-shrink-0"
              style={{ background: 'linear-gradient(135deg,#3b82f6,#0d9488)' }}
            >
              {initials}
            </div>
            <span className="text-sm font-medium text-gray-700 hidden sm:block">{user?.name}</span>
            <span className="text-xs text-gray-400 capitalize hidden sm:block">({user?.role})</span>
          </button>

          <div className="w-px h-6 bg-gray-200 mx-1" />

          <button
            onClick={logout}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <LogOut size={15} />
            <span className="hidden sm:block">Sign out</span>
          </button>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default MainLayout;

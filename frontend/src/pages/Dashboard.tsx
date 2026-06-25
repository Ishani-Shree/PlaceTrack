import React, { useEffect, useState, useCallback } from 'react';
import {
  Users, Building2, Calendar, CheckCircle, AlertTriangle, RefreshCw
} from 'lucide-react';
import Card, { CardBody, CardHeader } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { api } from '../services/api';
import {
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';

const COLORS = ['#2563eb', '#0d9488', '#d97706', '#22c55e', '#f97316', '#ef4444'];

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setLoading(true); setError('');
    api.getDashboard()
      .then(setStats)
      .catch(() => setError('Failed to load dashboard data. Is the PHP server running?'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-24 text-gray-400">
      <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
      <p>Loading dashboard…</p>
    </div>
  );

  if (error || !stats) return (
    <div className="flex flex-col items-center justify-center py-24">
      <AlertTriangle className="w-12 h-12 text-red-400 mb-4" />
      <p className="text-red-600 font-medium mb-4">{error || 'Failed to load dashboard data.'}</p>
      <Button variant="outline" icon={<RefreshCw size={15} />} onClick={load}>Retry</Button>
    </div>
  );

  const pieData = [
    { name: 'Pending', value: stats.pendingApplications },
    { name: 'Placed', value: stats.placedStudents },
    { name: 'Total', value: Math.max(0, stats.totalApplications - stats.pendingApplications - stats.placedStudents) },
  ].filter(d => d.value > 0);

  return (
    <div className="animate-fade-in">
      <h1 className="text-2xl font-semibold text-gray-900 mb-6">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card className="animate-slide-up" style={{ animationDelay: '0.1s' }}>
          <CardBody className="flex items-center">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary-100 text-primary-600 mr-4">
              <Users size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Active Students</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.totalStudents}</p>
            </div>
          </CardBody>
        </Card>

        <Card className="animate-slide-up" style={{ animationDelay: '0.2s' }}>
          <CardBody className="flex items-center">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-secondary-100 text-secondary-600 mr-4">
              <Building2 size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Partner Companies</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.totalCompanies}</p>
            </div>
          </CardBody>
        </Card>

        <Card className="animate-slide-up" style={{ animationDelay: '0.3s' }}>
          <CardBody className="flex items-center">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-accent-100 text-accent-600 mr-4">
              <Calendar size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Upcoming Events</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.totalEvents}</p>
            </div>
          </CardBody>
        </Card>

        <Card className="animate-slide-up" style={{ animationDelay: '0.4s' }}>
          <CardBody className="flex items-center">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-success-100 text-success-600 mr-4">
              <CheckCircle size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Placed Students</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.placedStudents}</p>
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <Card className="animate-slide-up" style={{ animationDelay: '0.5s' }}>
          <CardHeader>
            <h2 className="text-lg font-medium text-gray-900">Application Status Breakdown</h2>
          </CardHeader>
          <CardBody>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" labelLine={false} outerRadius={80} fill="#8884d8" dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {pieData.map((_entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-72 text-gray-400">No application data yet</div>
            )}
          </CardBody>
        </Card>

        <Card className="animate-slide-up" style={{ animationDelay: '0.6s' }}>
          <CardHeader>
            <h2 className="text-lg font-medium text-gray-900">Summary</h2>
          </CardHeader>
          <CardBody>
            <div className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-gray-600">Total Applications</span>
                <span className="font-semibold">{stats.totalApplications}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-gray-600">Pending Review</span>
                <span className="font-semibold text-yellow-600">{stats.pendingApplications}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-gray-600">Placement Rate</span>
                <span className="font-semibold text-green-600">{stats.placementRate}%</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-gray-600">Total Events</span>
                <span className="font-semibold">{stats.totalEvents}</span>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>

      <Card className="animate-slide-up" style={{ animationDelay: '0.7s' }}>
        <CardHeader>
          <h2 className="text-lg font-medium text-gray-900">Recent Applications</h2>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Job Role</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Company</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {(stats.recentApplications || []).map((app: any) => (
                <tr key={app.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{app.studentName}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{app.jobRole}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{app.company}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      app.status === 'accepted' ? 'bg-green-100 text-green-800' :
                      app.status === 'rejected' ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {app.status}
                    </span>
                  </td>
                </tr>
              ))}
              {(!stats.recentApplications || stats.recentApplications.length === 0) && (
                <tr><td colSpan={4} className="px-6 py-8 text-center text-gray-400">No applications yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default Dashboard;

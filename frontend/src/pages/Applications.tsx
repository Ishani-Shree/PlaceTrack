import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Eye, CheckCircle, XCircle, Calendar, Building2 } from 'lucide-react';
import Card, { CardBody } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const STATUS_BADGE: Record<string, any> = {
  pending:   'primary',
  reviewing: 'warning',
  interview: 'accent',
  accepted:  'success',
  selected:  'success',
  rejected:  'error',
};

const Applications: React.FC = () => {
  const { isAdmin, user } = useAuth();
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    const fetch = isAdmin
      ? api.getApplications()
      : api.getApplicationsByStudent(user?.id ?? '');

    fetch
      .then(setApplications)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [isAdmin, user?.id]);

  const filtered = applications.filter(a => {
    const matchesSearch =
      (a.eventTitle || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (a.studentName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (a.companyName || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const updateStatus = async (id: string, status: string) => {
    const updated = await api.updateApplication(id, { status });
    setApplications(prev => prev.map(a => a.id === id ? updated : a));
  };

  return (
    <div className="animate-fade-in">
      <h1 className="text-2xl font-semibold text-gray-900 mb-6">Applications</h1>

      <Card className="mb-8">
        <CardBody>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                className="input pl-10"
                placeholder="Search applications..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {['all', 'pending', 'reviewing', 'interview', 'accepted', 'rejected'].map(s => (
                <Button
                  key={s}
                  variant={statusFilter === s ? 'primary' : 'outline'}
                  onClick={() => setStatusFilter(s)}
                >
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </Button>
              ))}
            </div>
          </div>
        </CardBody>
      </Card>

      {loading ? (
        <div className="text-center py-10 text-gray-500">Loading applications...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((app) => (
            <Card key={app.id} hover={true} className="flex flex-col h-full">
              <div className="p-6 flex-grow">
                <div className="flex justify-between">
                  <Badge variant={STATUS_BADGE[app.status] || 'primary'}>
                    {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                  </Badge>
                  <div className="text-sm text-gray-500">ID: {String(app.id).substring(0, 8)}</div>
                </div>

                <div className="mt-4">
                  <h3 className="text-lg font-medium text-gray-900">{app.eventTitle || 'Unknown Role'}</h3>
                  {app.companyName && (
                    <div className="mt-1 flex items-center text-sm text-gray-500">
                      <Building2 className="flex-shrink-0 mr-1.5 h-4 w-4 text-gray-400" />
                      <span>{app.companyName}</span>
                    </div>
                  )}
                  {app.appliedDate && (
                    <div className="mt-1 flex items-center text-sm text-gray-500">
                      <Calendar className="flex-shrink-0 mr-1.5 h-4 w-4 text-gray-400" />
                      <span>Applied: {new Date(app.appliedDate).toLocaleDateString()}</span>
                    </div>
                  )}
                </div>

                {isAdmin && app.studentName && (
                  <div className="mt-4 flex items-center">
                    <div className="flex-shrink-0 h-8 w-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-semibold text-sm">
                      {app.studentName.charAt(0).toUpperCase()}
                    </div>
                    <div className="ml-2">
                      <p className="text-sm font-medium text-gray-900">{app.studentName}</p>
                    </div>
                  </div>
                )}

                {app.notes && (
                  <div className="mt-2 text-sm text-gray-500">
                    <span className="font-medium">Notes:</span> {app.notes}
                  </div>
                )}
              </div>

              <div className="p-4 bg-gray-50 border-t border-gray-100">
                <div className="flex justify-between items-center">
                  <Link to={`/events/${app.eventId}`}>
                    <Button variant="outline" size="sm" icon={<Eye size={16} />}>View Event</Button>
                  </Link>
                  {isAdmin && (
                    <div className="flex space-x-2">
                      <Button
                        variant="success"
                        size="sm"
                        icon={<CheckCircle size={16} />}
                        disabled={app.status === 'accepted'}
                        onClick={() => updateStatus(app.id, 'accepted')}
                      >
                        Accept
                      </Button>
                      <Button
                        variant="error"
                        size="sm"
                        icon={<XCircle size={16} />}
                        disabled={app.status === 'rejected'}
                        onClick={() => updateStatus(app.id, 'rejected')}
                      >
                        Reject
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          ))}

          {filtered.length === 0 && (
            <div className="col-span-full text-center py-10">
              <p className="text-gray-500">No applications found matching your filters.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Applications;

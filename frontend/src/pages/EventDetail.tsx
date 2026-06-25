import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Edit, Calendar, Building2, MapPin, Clock, CheckCircle, Briefcase as BriefcaseBusiness } from 'lucide-react';
import Card, { CardHeader, CardBody, CardFooter } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const EventDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { isAdmin, user } = useAuth();
  const [event, setEvent] = useState<any>(null);
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRole, setSelectedRole] = useState<any>(null);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      api.getEvent(id),
      api.getApplications(),
    ])
      .then(([e, apps]) => {
        setEvent(e);
        setApplications(apps.filter((a: any) => a.eventId === id));
        if (e?.jobRoles?.length > 0) setSelectedRole(e.jobRoles[0]);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="text-center py-10 text-gray-500">Loading...</div>;

  if (!event) {
    return (
      <div className="text-center py-10">
        <h2 className="text-2xl font-semibold text-gray-900">Event not found</h2>
        <Link to="/events" className="mt-4 inline-block">
          <Button variant="primary" icon={<ArrowLeft size={16} />}>Back to Events</Button>
        </Link>
      </div>
    );
  }

  const eventDate = event.date ? new Date(event.date) : null;
  const deadlineDate = event.registrationDeadline ? new Date(event.registrationDeadline) : null;
  const isDeadlinePassed = deadlineDate ? deadlineDate < new Date() : false;
  const isEventPassed = eventDate ? eventDate < new Date() : false;
  const hasApplied = user?.role === 'student' && applications.some(a => a.studentId === user.id);

  const statusVariant: Record<string, any> = {
    upcoming: 'primary', ongoing: 'success', completed: 'secondary', cancelled: 'error'
  };

  const appCounts = {
    pending:   applications.filter(a => a.status === 'pending').length,
    reviewing: applications.filter(a => a.status === 'reviewing').length,
    interview: applications.filter(a => a.status === 'interview').length,
    accepted:  applications.filter(a => a.status === 'accepted').length,
    rejected:  applications.filter(a => a.status === 'rejected').length,
  };

  const handleApply = async () => {
    if (!user || applying) return;
    setApplying(true);
    try {
      const newApp = await api.createApplication({ studentId: user.id, eventId: id, status: 'pending' });
      setApplications(prev => [...prev, newApp]);
    } catch (e) {
      console.error(e);
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <Link to="/events" className="mr-4">
            <Button variant="outline" size="sm" icon={<ArrowLeft size={16} />}>Back</Button>
          </Link>
          <h1 className="text-2xl font-semibold text-gray-900">Event Details</h1>
        </div>
        {isAdmin && (
          <Button variant="primary" icon={<Edit size={16} />}>Edit Event</Button>
        )}
      </div>

      <Card className="mb-6">
        <div className="p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between">
            <div className="flex items-center">
              <div className="flex-shrink-0 h-16 w-16 bg-primary-100 rounded-lg flex items-center justify-center">
                <Calendar className="h-8 w-8 text-primary-600" />
              </div>
              <div className="ml-4">
                <div className="flex items-center">
                  <h2 className="text-2xl font-bold text-gray-900">{event.title}</h2>
                  <Badge className="ml-4" variant={statusVariant[event.status] || 'primary'}>
                    {(event.status || 'upcoming').charAt(0).toUpperCase() + (event.status || 'upcoming').slice(1)}
                  </Badge>
                </div>
                {event.companyName && (
                  <div className="mt-1 flex items-center">
                    <Building2 className="flex-shrink-0 mr-1.5 h-4 w-4 text-gray-400" />
                    {event.companyId ? (
                      <Link to={`/companies/${event.companyId}`} className="text-sm text-primary-600 hover:text-primary-800">
                        {event.companyName}
                      </Link>
                    ) : (
                      <span className="text-sm text-gray-500">{event.companyName}</span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {!isAdmin && user?.role === 'student' && (
              <div className="mt-6 md:mt-0">
                <Button
                  variant={hasApplied ? 'secondary' : 'primary'}
                  icon={hasApplied ? <CheckCircle size={16} /> : undefined}
                  disabled={hasApplied || isEventPassed || isDeadlinePassed || applying}
                  onClick={handleApply}
                >
                  {applying ? 'Applying...' : hasApplied ? 'Applied' : 'Apply Now'}
                </Button>
                {isDeadlinePassed && !hasApplied && (
                  <p className="text-xs text-error-600 mt-1">Application deadline has passed</p>
                )}
              </div>
            )}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="mb-6">
            <CardHeader>
              <h3 className="text-lg font-medium text-gray-900">Event Information</h3>
            </CardHeader>
            <CardBody>
              <p className="text-gray-600 mb-6">{event.description || 'No description provided.'}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="text-sm font-medium text-gray-500 mb-2">Event Details</h4>
                  <div className="space-y-3">
                    {eventDate && !isNaN(eventDate.getTime()) && (
                      <>
                        <div className="flex items-center">
                          <Calendar className="h-5 w-5 text-gray-400 mr-2" />
                          <span className="text-sm text-gray-900">{eventDate.toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center">
                          <Clock className="h-5 w-5 text-gray-400 mr-2" />
                          <span className="text-sm text-gray-900">
                            {eventDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </>
                    )}
                    {event.location && (
                      <div className="flex items-center">
                        <MapPin className="h-5 w-5 text-gray-400 mr-2" />
                        <span className="text-sm text-gray-900">{event.location}</span>
                      </div>
                    )}
                  </div>
                </div>
                {deadlineDate && !isNaN(deadlineDate.getTime()) && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-500 mb-2">Registration</h4>
                    <div className="flex items-center">
                      <Clock className="h-5 w-5 text-gray-400 mr-2" />
                      <span className="text-sm text-gray-900">Deadline: {deadlineDate.toLocaleDateString()}</span>
                    </div>
                  </div>
                )}
              </div>
            </CardBody>
            {deadlineDate && !isNaN(deadlineDate.getTime()) && (
              <CardFooter>
                <div className="flex items-center text-gray-500">
                  <Clock className="h-4 w-4 mr-1" />
                  <span className="text-sm">Registration deadline: {deadlineDate.toLocaleDateString()}</span>
                </div>
              </CardFooter>
            )}
          </Card>

          {(event.jobRoles || []).length > 0 && (
            <Card>
              <CardHeader>
                <h3 className="text-lg font-medium text-gray-900">Available Positions</h3>
              </CardHeader>
              <CardBody>
                <div className="space-y-6">
                  <div className="flex flex-wrap gap-2">
                    {event.jobRoles.map((role: any) => (
                      <Button
                        key={role.id}
                        variant={selectedRole?.id === role.id ? 'primary' : 'outline'}
                        size="sm"
                        onClick={() => setSelectedRole(role)}
                      >
                        {role.title}
                      </Button>
                    ))}
                  </div>

                  {selectedRole && (
                    <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                      <h4 className="text-lg font-medium text-gray-900 mb-2">{selectedRole.title}</h4>
                      <p className="text-gray-600 mb-4">{selectedRole.description}</p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {(selectedRole.requirements || []).length > 0 && (
                          <div>
                            <h5 className="text-sm font-medium text-gray-500 mb-2">Requirements</h5>
                            <ul className="list-disc list-inside space-y-1">
                              {selectedRole.requirements.map((req: string, i: number) => (
                                <li key={i} className="text-sm text-gray-600">{req}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        <div>
                          <h5 className="text-sm font-medium text-gray-500 mb-2">Details</h5>
                          <div className="space-y-2">
                            {selectedRole.jobType && (
                              <div className="flex items-center">
                                <BriefcaseBusiness className="h-4 w-4 text-gray-400 mr-2" />
                                <span className="text-sm text-gray-600">
                                  {selectedRole.jobType.charAt(0).toUpperCase() + selectedRole.jobType.slice(1)}
                                </span>
                              </div>
                            )}
                            {(selectedRole.salaryMin > 0 || selectedRole.salaryMax > 0) && (
                              <div className="flex items-center">
                                <span className="text-sm text-gray-600">
                                  <span className="font-medium">Salary:</span>{' '}
                                  {selectedRole.salaryMin.toLocaleString()} – {selectedRole.salaryMax.toLocaleString()}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </CardBody>
            </Card>
          )}
        </div>

        <div className="lg:col-span-1">
          <Card className="mb-6">
            <CardHeader>
              <h3 className="text-lg font-medium text-gray-900">Application Stats</h3>
            </CardHeader>
            <CardBody>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">Total Applications</span>
                  <span className="text-lg font-semibold text-gray-900">{applications.length}</span>
                </div>
                <div className="h-px bg-gray-200"></div>
                <div className="space-y-2">
                  {[
                    { label: 'Pending', count: appCounts.pending, color: 'bg-blue-500' },
                    { label: 'Reviewing', count: appCounts.reviewing, color: 'bg-yellow-500' },
                    { label: 'Interview', count: appCounts.interview, color: 'bg-purple-500' },
                    { label: 'Accepted', count: appCounts.accepted, color: 'bg-green-500' },
                    { label: 'Rejected', count: appCounts.rejected, color: 'bg-red-500' },
                  ].map(({ label, count, color }) => (
                    <div key={label} className="flex justify-between items-center">
                      <div className="flex items-center">
                        <div className={`w-3 h-3 rounded-full ${color} mr-2`}></div>
                        <span className="text-sm text-gray-600">{label}</span>
                      </div>
                      <span className="text-sm font-medium text-gray-900">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardBody>
          </Card>

          {isAdmin && applications.length > 0 && (
            <Card>
              <CardHeader>
                <h3 className="text-lg font-medium text-gray-900">Recent Applications</h3>
              </CardHeader>
              <div className="divide-y divide-gray-200">
                {applications.slice(0, 5).map((app) => (
                  <div key={app.id} className="p-4 hover:bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="h-8 w-8 rounded-full bg-primary-100 flex-shrink-0 flex items-center justify-center text-primary-700 font-semibold text-sm">
                          {(app.studentName || '?').charAt(0).toUpperCase()}
                        </div>
                        <div className="ml-3">
                          <p className="text-sm font-medium text-gray-900">{app.studentName || 'Unknown'}</p>
                        </div>
                      </div>
                      <Badge
                        variant={
                          app.status === 'pending' ? 'primary' :
                          app.status === 'reviewing' ? 'warning' :
                          app.status === 'interview' ? 'accent' :
                          app.status === 'accepted' ? 'success' : 'error'
                        }
                        size="sm"
                      >
                        {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
              {applications.length > 5 && (
                <CardFooter>
                  <Button variant="outline" size="sm" fullWidth>
                    View All {applications.length} Applications
                  </Button>
                </CardFooter>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default EventDetail;

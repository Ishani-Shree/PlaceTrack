import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Edit, Globe, MapPin, Phone, Mail,
  User, Building2, Calendar, Eye
} from 'lucide-react';
import Card, { CardHeader, CardBody } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const CompanyDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const [company, setCompany] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    Promise.allSettled([
      api.getCompany(id),
      api.getEvents(),
    ]).then(([cResult, eventsResult]) => {
      if (cResult.status === 'fulfilled') setCompany(cResult.value);
      else console.error('Company fetch failed:', cResult.reason);
      if (eventsResult.status === 'fulfilled')
        setEvents((eventsResult.value as any[]).filter((e: any) => e.companyId === id));
    }).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="text-center py-10 text-gray-500">Loading...</div>;

  if (!company) {
    return (
      <div className="text-center py-10">
        <h2 className="text-2xl font-semibold text-gray-900">Company not found</h2>
        <Button variant="primary" icon={<ArrowLeft size={16} />} className="mt-4" onClick={() => navigate('/companies')}>Back to Companies</Button>
      </div>
    );
  }

  const statusVariant: Record<string, any> = {
    upcoming: 'primary', ongoing: 'success', completed: 'secondary', cancelled: 'error'
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <Button variant="outline" size="sm" icon={<ArrowLeft size={16} />} onClick={() => navigate('/companies')}>Back</Button>
          <h1 className="text-2xl font-semibold text-gray-900">Company Profile</h1>
        </div>
        {isAdmin && (
          <Button variant="primary" icon={<Edit size={16} />}>Edit Company</Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <Card>
            <div className="text-center p-6 border-b border-gray-200">
              <div className="h-24 w-24 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                <Building2 className="h-12 w-12 text-gray-400" />
              </div>
              <h2 className="text-xl font-semibold text-gray-900">{company.name}</h2>
              <p className="text-sm text-gray-500 mt-1">{company.industry}</p>
              <div className="mt-2">
                <Badge variant={company.status === 'active' ? 'success' : 'error'}>
                  {company.status === 'active' ? 'Active' : 'Inactive'}
                </Badge>
              </div>
            </div>
            <div className="p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Company Information</h3>
              <div className="space-y-3">
                {company.website && (
                  <div className="flex items-center">
                    <Globe className="h-5 w-5 text-gray-400 mr-2" />
                    <a href={company.website} target="_blank" rel="noopener noreferrer"
                      className="text-sm text-primary-600 hover:text-primary-800">
                      {company.website}
                    </a>
                  </div>
                )}
                {company.location && (
                  <div className="flex items-center">
                    <MapPin className="h-5 w-5 text-gray-400 mr-2" />
                    <span className="text-sm text-gray-600">{company.location}</span>
                  </div>
                )}
              </div>

              {company.contactPerson?.name && (
                <>
                  <h3 className="text-lg font-medium text-gray-900 mt-6 mb-4">Contact Person</h3>
                  <div className="space-y-3">
                    <div className="flex items-center">
                      <User className="h-5 w-5 text-gray-400 mr-2" />
                      <span className="text-sm text-gray-600">{company.contactPerson.name}</span>
                    </div>
                    {company.contactPerson.email && (
                      <div className="flex items-center">
                        <Mail className="h-5 w-5 text-gray-400 mr-2" />
                        <a href={`mailto:${company.contactPerson.email}`}
                          className="text-sm text-primary-600 hover:text-primary-800">
                          {company.contactPerson.email}
                        </a>
                      </div>
                    )}
                    {company.contactPerson.phone && (
                      <div className="flex items-center">
                        <Phone className="h-5 w-5 text-gray-400 mr-2" />
                        <span className="text-sm text-gray-600">{company.contactPerson.phone}</span>
                      </div>
                    )}
                    {company.contactPerson.position && (
                      <div className="flex items-center">
                        <Building2 className="h-5 w-5 text-gray-400 mr-2" />
                        <span className="text-sm text-gray-600">{company.contactPerson.position}</span>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <h3 className="text-lg font-medium text-gray-900">About</h3>
            </CardHeader>
            <CardBody>
              <p className="text-gray-600">{company.description || 'No description available.'}</p>
            </CardBody>
          </Card>

          <Card className="mt-6">
            <CardHeader className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900">Placement Events</h3>
              <Badge>{events.length} Total</Badge>
            </CardHeader>
            {events.length === 0 ? (
              <CardBody>
                <p className="text-gray-500">No events found for this company.</p>
              </CardBody>
            ) : (
              <div className="divide-y divide-gray-200">
                {events.map((event) => (
                  <div key={event.id} className="p-6 hover:bg-gray-50">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 bg-primary-100 rounded-full flex items-center justify-center">
                          <Calendar className="h-5 w-5 text-primary-600" />
                        </div>
                        <div className="ml-4">
                          <h4 className="text-lg font-medium text-gray-900">{event.title}</h4>
                          <p className="text-sm text-gray-500">
                            {event.date ? new Date(event.date).toLocaleDateString() : 'TBD'}
                            {event.location ? ` — ${event.location}` : ''}
                          </p>
                        </div>
                      </div>
                      <Badge variant={statusVariant[event.status] || 'primary'}>
                        {(event.status || 'upcoming').charAt(0).toUpperCase() + (event.status || 'upcoming').slice(1)}
                      </Badge>
                    </div>

                    {event.description && (
                      <div className="mt-4">
                        <p className="text-sm text-gray-600 line-clamp-2">{event.description}</p>
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap gap-2">
                      {(event.jobRoles || []).map((role: any) => (
                        <Badge key={role.id} variant="accent">{role.title}</Badge>
                      ))}
                    </div>

                    <div className="mt-4 flex justify-end">
                      <Button variant="outline" size="sm" icon={<Eye size={16} />} onClick={() => navigate(`/events/${event.id}`)}>View Details</Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};

export default CompanyDetail;

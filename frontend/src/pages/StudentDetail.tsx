import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Edit, Mail, Phone, GraduationCap,
  Award, CalendarClock, FileText, Building2
} from 'lucide-react';
import Card, { CardHeader, CardBody } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const StudentDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { isAdmin, user } = useAuth();
  const navigate = useNavigate();
  const [student, setStudent] = useState<any>(null);
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    Promise.allSettled([
      api.getStudent(id),
      api.getApplicationsByStudent(id),
    ]).then(([sResult, appsResult]) => {
      if (sResult.status === 'fulfilled') setStudent(sResult.value);
      else console.error('Student fetch failed:', sResult.reason);
      if (appsResult.status === 'fulfilled') setApplications(appsResult.value);
    }).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="text-center py-10 text-gray-500">Loading...</div>;

  if (!student) {
    return (
      <div className="text-center py-10">
        <h2 className="text-2xl font-semibold text-gray-900">Student not found</h2>
        <Button variant="primary" icon={<ArrowLeft size={16} />} className="mt-4" onClick={() => navigate('/students')}>Back to Students</Button>
      </div>
    );
  }

  const isOwnProfile = user?.id === student.id;
  const canEdit = isAdmin || isOwnProfile;

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <Button variant="outline" size="sm" icon={<ArrowLeft size={16} />} onClick={() => navigate('/students')}>Back</Button>
          <h1 className="text-2xl font-semibold text-gray-900">Student Profile</h1>
        </div>
        {canEdit && (
          <Button variant="primary" icon={<Edit size={16} />}>Edit Profile</Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <Card>
            <div className="text-center p-6 border-b border-gray-200">
              <div className="h-32 w-32 rounded-full mx-auto mb-4 bg-primary-100 flex items-center justify-center text-primary-700 text-4xl font-bold">
                {student.name.charAt(0).toUpperCase()}
              </div>
              <h2 className="text-xl font-semibold text-gray-900">{student.name}</h2>
              <p className="text-sm text-gray-500 mt-1">{student.degree} in {student.major}</p>
              <div className="mt-2">
                <Badge variant={student.status === 'active' ? 'success' : 'error'}>
                  {student.status === 'active' ? 'Active' : 'Inactive'}
                </Badge>
              </div>
            </div>
            <div className="p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Contact Information</h3>
              <div className="space-y-3">
                <div className="flex items-center">
                  <Mail className="h-5 w-5 text-gray-400 mr-2" />
                  <span className="text-sm text-gray-600">{student.email}</span>
                </div>
                <div className="flex items-center">
                  <Phone className="h-5 w-5 text-gray-400 mr-2" />
                  <span className="text-sm text-gray-600">{student.phone || '—'}</span>
                </div>
              </div>

              <h3 className="text-lg font-medium text-gray-900 mt-6 mb-4">Academic Information</h3>
              <div className="space-y-3">
                <div className="flex items-center">
                  <GraduationCap className="h-5 w-5 text-gray-400 mr-2" />
                  <span className="text-sm text-gray-600">{student.degree}</span>
                </div>
                <div className="flex items-center">
                  <Award className="h-5 w-5 text-gray-400 mr-2" />
                  <span className="text-sm text-gray-600">Major: {student.major}</span>
                </div>
                <div className="flex items-center">
                  <CalendarClock className="h-5 w-5 text-gray-400 mr-2" />
                  <span className="text-sm text-gray-600">Graduation Year: {student.graduationYear}</span>
                </div>
                <div className="flex items-center">
                  <Award className="h-5 w-5 text-gray-400 mr-2" />
                  <span className="text-sm text-gray-600">GPA: {Number(student.gpa).toFixed(2)}</span>
                </div>
              </div>

              {student.resumeUrl && (
                <div className="mt-6">
                  <a
                    href={student.resumeUrl}
                    className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                  >
                    <FileText className="h-5 w-5 mr-2" />
                    View Resume
                  </a>
                </div>
              )}
            </div>
          </Card>

          <Card className="mt-6">
            <CardHeader>
              <h3 className="text-lg font-medium text-gray-900">Skills</h3>
            </CardHeader>
            <CardBody>
              <div className="flex flex-wrap gap-2">
                {(student.skills || []).map((skill: string, i: number) => (
                  <Badge key={i} variant="secondary">{skill}</Badge>
                ))}
                {(student.skills || []).length === 0 && (
                  <p className="text-sm text-gray-500">No skills listed.</p>
                )}
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900">Applications</h3>
              <Badge>{applications.length} Total</Badge>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Event / Company</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date Applied</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {applications.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-6 py-10 text-center text-gray-500">No applications found.</td>
                    </tr>
                  ) : applications.map((app) => (
                    <tr key={app.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center rounded-full bg-gray-100">
                            <Building2 className="h-6 w-6 text-gray-500" />
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">{app.eventTitle || 'Unknown Event'}</div>
                            <div className="text-xs text-gray-500">{app.companyName || ''}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {app.appliedDate ? new Date(app.appliedDate).toLocaleDateString() : '—'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          app.status === 'accepted' ? 'bg-green-100 text-green-800' :
                          app.status === 'rejected' ? 'bg-red-100 text-red-800' :
                          app.status === 'interview' ? 'bg-purple-100 text-purple-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default StudentDetail;

import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import StudentDetail from './pages/StudentDetail';
import Companies from './pages/Companies';
import CompanyDetail from './pages/CompanyDetail';
import Events from './pages/Events';
import EventDetail from './pages/EventDetail';
import Applications from './pages/Applications';
import Profile from './pages/Profile';
import EligibilityChecker from './pages/EligibilityChecker';
import NotFound from './pages/NotFound';
import MainLayout from './layouts/MainLayout';
import JobPortal from './pages/JobPortal';
import ApplicationTracker from './pages/ApplicationTracker';
import AIResumeAnalysis from './pages/AIResumeAnalysis';
import InterviewPrep from './pages/InterviewPrep';
import RecruiterDashboard from './pages/RecruiterDashboard';
import PlacementOfficerDashboard from './pages/PlacementOfficerDashboard';
import DriveManagement from './pages/DriveManagement';
import NoticeBoardPage from './pages/NoticeBoardPage';
import AnalyticsDashboard from './pages/AnalyticsDashboard';
import OffersPage from './pages/OffersPage';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route path="/" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
            <Route index element={<Dashboard />} />
            <Route path="students" element={<Students />} />
            <Route path="students/:id" element={<StudentDetail />} />
            <Route path="companies" element={<Companies />} />
            <Route path="companies/:id" element={<CompanyDetail />} />
            <Route path="events" element={<Events />} />
            <Route path="events/:id" element={<EventDetail />} />
            <Route path="applications" element={<Applications />} />
            <Route path="profile" element={<Profile />} />
            <Route path="eligibility" element={<EligibilityChecker />} />
            <Route path="job-portal" element={<JobPortal />} />
            <Route path="my-applications" element={<ApplicationTracker />} />
            <Route path="ai-resume" element={<AIResumeAnalysis />} />
            <Route path="interview-prep" element={<InterviewPrep />} />
            <Route path="recruiter" element={<RecruiterDashboard />} />
            <Route path="officer-dashboard" element={<PlacementOfficerDashboard />} />
            <Route path="drives" element={<DriveManagement />} />
            <Route path="notices" element={<NoticeBoardPage />} />
            <Route path="analytics" element={<AnalyticsDashboard />} />
            <Route path="offers" element={<OffersPage />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;

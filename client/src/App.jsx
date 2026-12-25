import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import DashboardLayout from './components/DashboardLayout';
import ProfilePage from './components/ProfilePage';
import {
  BookmarkIcon,
  BookOpenIcon,
  ClipboardIcon,
  DashboardIcon,
  SettingsIcon,
  UserIcon,
  UsersIcon,
} from './components/Icons';

import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

import StudentDashboard from './pages/student/StudentDashboard';
import BrowseCourses from './pages/student/BrowseCourses';
import MyCourses from './pages/student/MyCourses';
import CourseViewer from './pages/student/CourseViewer';

import InstructorDashboard from './pages/instructor/InstructorDashboard';
import InstructorCourses from './pages/instructor/InstructorCourses';
import CourseManager from './pages/instructor/CourseManager';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminCourses from './pages/admin/AdminCourses';
import AdminEnrollments from './pages/admin/AdminEnrollments';
import AdminPlatform from './pages/admin/AdminPlatform';

const STUDENT_NAV = [
  { to: '/student', label: 'Dashboard', icon: <DashboardIcon size={18} />, end: true },
  { to: '/student/courses', label: 'Browse Courses', icon: <BookOpenIcon size={18} />, end: true },
  { to: '/student/my-courses', label: 'My Courses', icon: <BookmarkIcon size={18} /> },
  { to: '/student/profile', label: 'Profile', icon: <UserIcon size={18} /> },
];

const INSTRUCTOR_NAV = [
  { to: '/instructor', label: 'Dashboard', icon: <DashboardIcon size={18} />, end: true },
  { to: '/instructor/courses', label: 'My Courses', icon: <BookOpenIcon size={18} /> },
  { to: '/instructor/profile', label: 'Profile', icon: <UserIcon size={18} /> },
];

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: <DashboardIcon size={18} />, end: true },
  { to: '/admin/users', label: 'Manage Users', icon: <UsersIcon size={18} /> },
  { to: '/admin/courses', label: 'Manage Courses', icon: <BookOpenIcon size={18} /> },
  { to: '/admin/enrollments', label: 'Enrollments', icon: <ClipboardIcon size={18} /> },
  { to: '/admin/platform', label: 'Platform Info', icon: <SettingsIcon size={18} /> },
  { to: '/admin/profile', label: 'Profile', icon: <UserIcon size={18} /> },
];

function ProtectedRoute({ role }) {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role?.toLowerCase() !== role.toLowerCase()) {
    return <Navigate to={`/${user.role.toLowerCase()}`} replace />;
  }

  return <Outlet />;
}

function PublicOnlyRoute() {
  const { isAuthenticated, user } = useAuth();

  if (isAuthenticated && user?.role) {
    return <Navigate to={`/${user.role.toLowerCase()}`} replace />;
  }

  return <Outlet />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />

      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      {/* Student Routes */}
      <Route element={<ProtectedRoute role="Student" />}>
        <Route
          path="/student"
          element={<DashboardLayout roleLabel="Student" navItems={STUDENT_NAV} />}
        >
          <Route index element={<StudentDashboard />} />
          <Route path="courses" element={<BrowseCourses />} />
          <Route path="courses/:courseId" element={<CourseViewer />} />
          <Route path="my-courses" element={<MyCourses />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
      </Route>

      {/* Instructor Routes */}
      <Route element={<ProtectedRoute role="Instructor" />}>
        <Route
          path="/instructor"
          element={<DashboardLayout roleLabel="Instructor" navItems={INSTRUCTOR_NAV} />}
        >
          <Route index element={<InstructorDashboard />} />
          <Route path="courses" element={<InstructorCourses />} />
          <Route path="courses/:courseId" element={<CourseManager />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
      </Route>

      {/* Admin Routes */}
      <Route element={<ProtectedRoute role="Admin" />}>
        <Route
          path="/admin"
          element={<DashboardLayout roleLabel="Admin" navItems={ADMIN_NAV} />}
        >
          <Route index element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="courses" element={<AdminCourses />} />
          <Route path="enrollments" element={<AdminEnrollments />} />
          <Route path="platform" element={<AdminPlatform />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}

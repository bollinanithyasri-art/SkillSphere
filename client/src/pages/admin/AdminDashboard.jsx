import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest, formatDate } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import Alert from '../../components/Alert';
import { LoadingState } from '../../components/EmptyState';
import StatCard from '../../components/StatCard';
import {
  ArrowRightIcon,
  BookOpenIcon,
  ClipboardIcon,
  FileTextIcon,
  GraduationCapIcon,
  LayersIcon,
  SettingsIcon,
  ShieldIcon,
  UsersIcon,
} from '../../components/Icons';

export default function AdminDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentEnrollments, setRecentEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [dashData, enrollData] = await Promise.all([
          apiRequest('/api/admin/dashboard'),
          apiRequest('/api/admin/enrollments'),
        ]);
        if (!active) return;
        setStats(dashData?.statistics || {});
        setRecentEnrollments((enrollData?.enrollments || []).slice(0, 6));
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  const totalUsers = stats?.total_users || 0;
  const pct = (val) => (totalUsers > 0 ? Math.round(((val || 0) / totalUsers) * 100) : 0);

  return (
    <>
      <section className="welcome-banner">
        <div>
          <h1>Admin Command Center</h1>
          <p>
            Welcome, {user?.name || 'Admin'}. Monitor users, courses, enrollments,
            and platform configuration from one unified dashboard.
          </p>
        </div>
        <div className="banner-actions">
          <Link to="/admin/users" className="btn btn-white">
            Manage Users
          </Link>
          <Link to="/admin/platform" className="btn btn-white-outline">
            <SettingsIcon size={16} /> Platform Info
          </Link>
        </div>
      </section>

      {error && (
        <div style={{ marginBottom: 20 }}>
          <Alert type="error" message={error} onClose={() => setError('')} />
        </div>
      )}

      {loading ? (
        <LoadingState message="Loading platform statistics..." />
      ) : (
        <>
          <div className="stats-grid">
            <StatCard
              label="Total Users"
              value={stats?.total_users ?? 0}
              sub={`${stats?.total_students ?? 0} students • ${stats?.total_instructors ?? 0} instructors`}
              icon={<UsersIcon size={21} />}
              tone="purple"
            />
            <StatCard
              label="Total Courses"
              value={stats?.total_courses ?? 0}
              sub={`${stats?.total_lessons ?? 0} total lessons`}
              icon={<BookOpenIcon size={21} />}
              tone="navy"
            />
            <StatCard
              label="Total Enrollments"
              value={stats?.total_enrollments ?? 0}
              sub="Across all courses"
              icon={<ClipboardIcon size={21} />}
              tone="success"
            />
            <StatCard
              label="Learning Resources"
              value={stats?.total_resources ?? 0}
              sub="Uploaded study files"
              icon={<FileTextIcon size={21} />}
              tone="warning"
            />
          </div>

          <div className="split-grid" style={{ marginBottom: 24 }}>
            <div className="panel">
              <div className="panel-header">
                <h3>User Role Distribution</h3>
                <Link to="/admin/users" className="btn btn-soft btn-sm">
                  View Users <ArrowRightIcon size={14} />
                </Link>
              </div>
              <div className="bar-list">
                <div>
                  <div className="bar-row-top">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <GraduationCapIcon size={15} /> Students
                    </span>
                    <span>
                      {stats?.total_students ?? 0} ({pct(stats?.total_students)}%)
                    </span>
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill purple"
                      style={{ width: `${pct(stats?.total_students)}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="bar-row-top">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <LayersIcon size={15} /> Instructors
                    </span>
                    <span>
                      {stats?.total_instructors ?? 0} ({pct(stats?.total_instructors)}%)
                    </span>
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill info"
                      style={{ width: `${pct(stats?.total_instructors)}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="bar-row-top">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <ShieldIcon size={15} /> Administrators
                    </span>
                    <span>
                      {stats?.total_admins ?? 0} ({pct(stats?.total_admins)}%)
                    </span>
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill navy"
                      style={{ width: `${pct(stats?.total_admins)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-header">
                <h3>Content Breakdown</h3>
                <Link to="/admin/courses" className="btn btn-soft btn-sm">
                  Manage <ArrowRightIcon size={14} />
                </Link>
              </div>
              <div className="profile-details-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <div className="detail-item">
                  <span>Courses</span>
                  <strong style={{ fontSize: 22 }}>{stats?.total_courses ?? 0}</strong>
                </div>
                <div className="detail-item">
                  <span>Lessons</span>
                  <strong style={{ fontSize: 22 }}>{stats?.total_lessons ?? 0}</strong>
                </div>
                <div className="detail-item">
                  <span>Resources</span>
                  <strong style={{ fontSize: 22 }}>{stats?.total_resources ?? 0}</strong>
                </div>
                <div className="detail-item">
                  <span>Enrollments</span>
                  <strong style={{ fontSize: 22 }}>{stats?.total_enrollments ?? 0}</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <h3>Recent Enrollments</h3>
              <Link to="/admin/enrollments" className="btn btn-soft btn-sm">
                View All <ArrowRightIcon size={14} />
              </Link>
            </div>

            {recentEnrollments.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: 13.5 }}>
                No enrollments recorded yet.
              </p>
            ) : (
              <div className="table-wrap" style={{ border: 0 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Course</th>
                      <th>Category</th>
                      <th>Enrolled On</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentEnrollments.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="user-cell">
                            <div className="avatar sm">
                              {(item.student_name || 'S')[0].toUpperCase()}
                            </div>
                            <div>
                              <strong>{item.student_name}</strong>
                              <span>{item.student_email}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <strong>{item.course_title}</strong>
                        </td>
                        <td>
                          <span className="badge badge-purple">{item.course_category}</span>
                        </td>
                        <td>{formatDate(item.enrolled_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}

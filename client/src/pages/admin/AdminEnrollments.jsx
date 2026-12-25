import { useEffect, useMemo, useState } from 'react';
import { apiRequest, formatDate } from '../../api/client';
import Alert from '../../components/Alert';
import EmptyState, { LoadingState } from '../../components/EmptyState';
import { ClipboardIcon, SearchIcon } from '../../components/Icons';

export default function AdminEnrollments() {
  const [enrollments, setEnrollments] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest('/api/admin/enrollments')
      .then((data) => {
        if (active) setEnrollments(data?.enrollments || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return enrollments;
    return enrollments.filter(
      (item) =>
        item.student_name?.toLowerCase().includes(term) ||
        item.student_email?.toLowerCase().includes(term) ||
        item.course_title?.toLowerCase().includes(term) ||
        item.course_category?.toLowerCase().includes(term) ||
        item.course_instructor?.toLowerCase().includes(term)
    );
  }, [enrollments, search]);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Enrollments</h1>
          <p>Monitor all student course enrollments across the SkillSphere platform.</p>
        </div>
        <span className="badge badge-navy">{enrollments.length} Total Enrollments</span>
      </div>

      {error && (
        <div style={{ marginBottom: 16 }}>
          <Alert type="error" message={error} onClose={() => setError('')} />
        </div>
      )}

      <div className="toolbar">
        <div className="search-box">
          <SearchIcon size={17} />
          <input
            type="search"
            placeholder="Search by student, email, course, or instructor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading enrollments..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<ClipboardIcon size={26} />}
          title="No enrollments found"
          description={
            enrollments.length === 0
              ? 'No students have enrolled in any courses yet.'
              : 'No enrollment records match your search query.'
          }
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Course</th>
                <th>Category</th>
                <th>Instructor</th>
                <th>Enrolled Date</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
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
                  <td>{item.course_instructor}</td>
                  <td>{formatDate(item.enrolled_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

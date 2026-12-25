import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  apiRequest,
  downloadResourceFile,
  formatDate,
  getCourseId,
  getFileExtension,
} from '../../api/client';
import Alert from '../../components/Alert';
import ConfirmDialog from '../../components/ConfirmDialog';
import EmptyState, { LoadingState } from '../../components/EmptyState';
import Modal from '../../components/Modal';
import CourseFeedback from '../../components/CourseFeedback';
import {
  BookOpenIcon,
  DownloadIcon,
  EyeIcon,
  FileTextIcon,
  LayersIcon,
  SearchIcon,
  StarIcon,
  TrashIcon,
} from '../../components/Icons';

export default function AdminCourses() {
  const [courses, setCourses] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Inspect modal
  const [inspectCourse, setInspectCourse] = useState(null);
  const [inspectTab, setInspectTab] = useState('lessons');
  const [lessons, setLessons] = useState([]);
  const [resources, setResources] = useState([]);
  const [inspectLoading, setInspectLoading] = useState(false);

  // Delete course
  const [deletingCourse, setDeletingCourse] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCourses = useCallback(async () => {
    try {
      const data = await apiRequest('/api/admin/courses');
      setCourses(data?.courses || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest('/api/admin/courses')
      .then((data) => {
        if (active) setCourses(data?.courses || []);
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

  const categories = useMemo(() => {
    const unique = Array.from(new Set(courses.map((c) => c.category).filter(Boolean)));
    return ['All', ...unique.sort()];
  }, [courses]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return courses.filter((c) => {
      const matchesCat = category === 'All' || c.category === category;
      const matchesSearch =
        !term ||
        c.title?.toLowerCase().includes(term) ||
        c.instructor_name?.toLowerCase().includes(term) ||
        c.category?.toLowerCase().includes(term);
      return matchesCat && matchesSearch;
    });
  }, [courses, category, search]);

  async function openInspect(course) {
    setInspectCourse(course);
    setInspectTab('lessons');
    setInspectLoading(true);
    const id = getCourseId(course);
    try {
      const [lessonData, resData] = await Promise.all([
        apiRequest(`/api/lessons/course/${id}`),
        apiRequest(`/api/resources/course/${id}`),
      ]);
      setLessons(Array.isArray(lessonData) ? lessonData : []);
      setResources(resData?.resources || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setInspectLoading(false);
    }
  }

  async function handleDeleteCourse() {
    if (!deletingCourse) return;
    setDeleting(true);
    setError('');
    setMessage('');

    try {
      const id = getCourseId(deletingCourse);
      const result = await apiRequest(`/api/admin/courses/${id}`, { method: 'DELETE' });
      setMessage(result.message || 'Course deleted successfully.');
      setDeletingCourse(null);
      await loadCourses();
    } catch (err) {
      setError(err.message);
      setDeletingCourse(null);
    } finally {
      setDeleting(false);
    }
  }

  async function handleDeleteResource(res) {
    try {
      await apiRequest(`/api/resources/${res.id}`, { method: 'DELETE' });
      setResources((prev) => prev.filter((item) => item.id !== res.id));
      await loadCourses();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Manage Courses</h1>
          <p>Oversee every course on SkillSphere, inspect content, and remove outdated courses.</p>
        </div>
        <span className="badge badge-navy">{courses.length} Total Courses</span>
      </div>

      {message && (
        <div style={{ marginBottom: 16 }}>
          <Alert type="success" message={message} onClose={() => setMessage('')} />
        </div>
      )}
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
            placeholder="Search courses or instructors..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="filter-pills">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`pill-btn ${category === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading platform courses..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpenIcon size={26} />}
          title="No courses found"
          description="Try clearing your search or category filter."
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Course Title</th>
                <th>Instructor</th>
                <th>Category</th>
                <th>Duration</th>
                <th>Lessons</th>
                <th>Resources</th>
                <th>Enrollments</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((course) => {
                const id = getCourseId(course);
                return (
                  <tr key={id}>
                    <td>
                      <strong>{course.title}</strong>
                    </td>
                    <td>{course.instructor_name || course.instructor || '—'}</td>
                    <td>
                      <span className="badge badge-purple">{course.category}</span>
                    </td>
                    <td>{course.duration}</td>
                    <td>{course.lesson_count ?? 0}</td>
                    <td>{course.resource_count ?? 0}</td>
                    <td>
                      <span className="badge badge-success">{course.enrollment_count ?? 0}</span>
                    </td>
                    <td>
                      <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="btn btn-soft btn-sm icon-btn"
                          onClick={() => openInspect(course)}
                          title="Inspect course content"
                          aria-label={`Inspect ${course.title}`}
                        >
                          <EyeIcon size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm icon-btn"
                          onClick={() => setDeletingCourse(course)}
                          title="Delete course"
                          aria-label={`Delete ${course.title}`}
                        >
                          <TrashIcon size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {inspectCourse && (
        <Modal
          title={inspectCourse.title}
          wide
          onClose={() => setInspectCourse(null)}
          footer={
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setInspectCourse(null)}
            >
              Close
            </button>
          }
        >
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
            <span className="badge badge-purple">{inspectCourse.category}</span>
            <span className="badge badge-navy">
              Instructor: {inspectCourse.instructor_name || inspectCourse.instructor}
            </span>
            <span className="badge badge-info">{inspectCourse.duration}</span>
          </div>

          <div className="tabs-bar">
            <button
              type="button"
              className={`tab-btn ${inspectTab === 'lessons' ? 'active' : ''}`}
              onClick={() => setInspectTab('lessons')}
            >
              <LayersIcon size={15} /> Lessons ({lessons.length})
            </button>
            <button
              type="button"
              className={`tab-btn ${inspectTab === 'resources' ? 'active' : ''}`}
              onClick={() => setInspectTab('resources')}
            >
              <FileTextIcon size={15} /> Resources ({resources.length})
            </button>
            <button
              type="button"
              className={`tab-btn ${inspectTab === 'feedback' ? 'active' : ''}`}
              onClick={() => setInspectTab('feedback')}
            >
              <StarIcon size={15} /> Feedback
            </button>
          </div>

          {inspectTab === 'feedback' ? (
            <CourseFeedback courseId={getCourseId(inspectCourse)} canSubmit={false} />
          ) : inspectLoading ? (
            <LoadingState message="Loading course content..." />
          ) : inspectTab === 'lessons' ? (
            lessons.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No lessons added to this course yet.</p>
            ) : (
              <div className="lesson-list">
                {lessons.map((l) => (
                  <div className="lesson-item" key={l.id || l._id}>
                    <div className="lesson-main">
                      <div className="lesson-order-badge">{l.lessonOrder}</div>
                      <div className="lesson-info">
                        <h4>{l.title}</h4>
                        <p>{l.description || 'No description provided.'}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : resources.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No resources uploaded for this course yet.</p>
          ) : (
            <div className="resource-list">
              {resources.map((res) => {
                const ext = getFileExtension(res.file_name);
                return (
                  <div className="resource-item" key={res.id}>
                    <div className="resource-main">
                      <div className={`file-type-chip ${ext}`}>{ext}</div>
                      <div className="resource-meta">
                        <strong>{res.title}</strong>
                        <span>
                          {res.file_name} • {formatDate(res.uploaded_at)}
                        </span>
                      </div>
                    </div>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="btn btn-soft btn-sm icon-btn"
                        onClick={() => downloadResourceFile(res.id, res.file_name)}
                        title="Download"
                      >
                        <DownloadIcon size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm icon-btn"
                        onClick={() => handleDeleteResource(res)}
                        title="Delete resource"
                      >
                        <TrashIcon size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Modal>
      )}

      {deletingCourse && (
        <ConfirmDialog
          title="Delete Course"
          message={`Are you sure you want to permanently delete "${deletingCourse.title}" along with all its lessons, resources, enrollments, and progress?`}
          confirmLabel="Delete Course"
          loading={deleting}
          onConfirm={handleDeleteCourse}
          onCancel={() => setDeletingCourse(null)}
        />
      )}
    </>
  );
}

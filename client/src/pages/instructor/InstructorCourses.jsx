import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest, getCourseId } from '../../api/client';
import Alert from '../../components/Alert';
import ConfirmDialog from '../../components/ConfirmDialog';
import EmptyState, { LoadingState } from '../../components/EmptyState';
import Modal from '../../components/Modal';
import {
  ArrowRightIcon,
  BookOpenIcon,
  ClockIcon,
  EditIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  UserIcon,
} from '../../components/Icons';

const EMPTY_FORM = {
  title: '',
  category: '',
  duration: '',
};

const SUGGESTED_CATEGORIES = [
  'Web Development',
  'Backend Development',
  'Database',
  'Programming',
  'Data Science',
  'Cloud Computing',
  'AI & Machine Learning',
  'UI/UX Design',
];

export default function InstructorCourses() {
  const [courses, setCourses] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deletingCourse, setDeletingCourse] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCourses = useCallback(async () => {
    try {
      const data = await apiRequest('/api/instructor/courses');
      setCourses(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest('/api/instructor/courses')
      .then((data) => {
        if (active) setCourses(Array.isArray(data) ? data : []);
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
    if (!term) return courses;
    return courses.filter(
      (c) =>
        c.title?.toLowerCase().includes(term) ||
        c.category?.toLowerCase().includes(term) ||
        c.duration?.toLowerCase().includes(term)
    );
  }, [courses, search]);

  function openCreateModal() {
    setEditingCourse(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  }

  function openEditModal(course) {
    setEditingCourse(course);
    setForm({
      title: course.title || '',
      category: course.category || '',
      duration: course.duration || '',
    });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setFormError('');

    const title = form.title.trim();
    const category = form.category.trim();
    const duration = form.duration.trim();

    if (title.length < 2 || title.length > 100) {
      setFormError('Course title must be between 2 and 100 characters.');
      return;
    }
    if (!category) {
      setFormError('Please enter a course category.');
      return;
    }
    if (!duration) {
      setFormError('Please enter the course duration (e.g., 6 Weeks).');
      return;
    }

    setSaving(true);
    try {
      if (editingCourse) {
        const id = getCourseId(editingCourse);
        const result = await apiRequest(`/api/instructor/courses/${id}`, {
          method: 'PUT',
          body: JSON.stringify({ title, category, duration }),
        });
        setMessage(result.message || 'Course updated successfully!');
      } else {
        const result = await apiRequest('/api/instructor/courses', {
          method: 'POST',
          body: JSON.stringify({ title, category, duration }),
        });
        setMessage(result.message || 'Course created successfully!');
      }
      setModalOpen(false);
      await loadCourses();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deletingCourse) return;
    setDeleting(true);
    setError('');
    setMessage('');

    try {
      const id = getCourseId(deletingCourse);
      const result = await apiRequest(`/api/instructor/courses/${id}`, {
        method: 'DELETE',
      });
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

  return (
    <>
      <div className="page-header">
        <div>
          <h1>My Courses</h1>
          <p>Create, edit, and manage lessons, MCQs, study PDFs, and feedback for your own courses.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          <PlusIcon size={17} /> Create Course
        </button>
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
            placeholder="Search your courses..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <span className="badge badge-navy">{filtered.length} Courses</span>
      </div>

      {loading ? (
        <LoadingState message="Loading your courses..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpenIcon size={26} />}
          title={courses.length === 0 ? 'No courses yet' : 'No matching courses'}
          description={
            courses.length === 0
              ? 'Click "Create Course" to publish your first course on SkillSphere.'
              : 'Try a different search keyword.'
          }
          action={
            courses.length === 0 ? (
              <button type="button" className="btn btn-primary" onClick={openCreateModal}>
                <PlusIcon size={16} /> Create Course
              </button>
            ) : null
          }
        />
      ) : (
        <div className="courses-grid">
          {filtered.map((course) => {
            const id = getCourseId(course);
            return (
              <article className="course-card" key={id}>
                <div className="course-card-accent" />
                <div className="course-card-body">
                  <div className="course-card-top">
                    <span className="badge badge-purple">{course.category}</span>
                    <span className="course-meta" style={{ fontSize: 12 }}>
                      <ClockIcon size={13} /> {course.duration}
                    </span>
                  </div>

                  <h3>{course.title}</h3>
                  <div className="course-meta" style={{ marginBottom: 12 }}>
                    <UserIcon size={13} />
                    <span>Instructor: {course.instructor || 'Not assigned'}</span>
                  </div>

                  <div className="course-counts">
                    <div>
                      <strong>{course.lessonCount || 0}</strong>
                      <span>Lessons</span>
                    </div>
                    <div>
                      <strong>{course.resourceCount || 0}</strong>
                      <span>Resources</span>
                    </div>
                    <div>
                      <strong>{course.enrollmentCount || 0}</strong>
                      <span>Students</span>
                    </div>
                  </div>

                  <div className="course-card-footer">
                    <Link
                      to={`/instructor/courses/${id}`}
                      className="btn btn-primary btn-sm"
                      style={{ flex: 1 }}
                    >
                      Manage <ArrowRightIcon size={14} />
                    </Link>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm icon-btn"
                      disabled={course.isOwner === false}
                      onClick={() => openEditModal(course)}
                      title={course.isOwner === false ? 'Owned by another instructor' : 'Edit course'}
                      aria-label={`Edit ${course.title}`}
                    >
                      <EditIcon size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm icon-btn"
                      disabled={course.isOwner === false}
                      onClick={() => setDeletingCourse(course)}
                      title={course.isOwner === false ? 'Owned by another instructor' : 'Delete course'}
                      aria-label={`Delete ${course.title}`}
                    >
                      <TrashIcon size={15} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <Modal
          title={editingCourse ? 'Edit Course' : 'Create New Course'}
          onClose={() => setModalOpen(false)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setModalOpen(false)}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="submit"
                form="course-form"
                className="btn btn-primary"
                disabled={saving}
              >
                {saving
                  ? 'Saving...'
                  : editingCourse
                  ? 'Save Changes'
                  : 'Create Course'}
              </button>
            </>
          }
        >
          <form id="course-form" className="form-stack" onSubmit={handleSave}>
            <div className="field">
              <label htmlFor="course-title">Course Title</label>
              <input
                id="course-title"
                className="input"
                type="text"
                placeholder="e.g., Full Stack Web Development"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="course-category">Category</label>
                <input
                  id="course-category"
                  className="input"
                  type="text"
                  list="course-categories"
                  placeholder="e.g., Web Development"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  required
                />
                <datalist id="course-categories">
                  {SUGGESTED_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </div>

              <div className="field">
                <label htmlFor="course-duration">Duration</label>
                <input
                  id="course-duration"
                  className="input"
                  type="text"
                  placeholder="e.g., 8 Weeks"
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                  required
                />
              </div>
            </div>

            {formError && <Alert type="error" message={formError} />}
          </form>
        </Modal>
      )}

      {deletingCourse && (
        <ConfirmDialog
          title="Delete Course"
          message={`Are you sure you want to delete "${deletingCourse.title}"? This will permanently remove its lessons, resources, enrollments, and progress records.`}
          confirmLabel="Delete Course"
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => setDeletingCourse(null)}
        />
      )}
    </>
  );
}

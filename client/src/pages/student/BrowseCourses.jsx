import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest, getCourseId } from '../../api/client';
import Alert from '../../components/Alert';
import EmptyState, { LoadingState } from '../../components/EmptyState';
import {
  ArrowRightIcon,
  BookOpenIcon,
  CheckCircleIcon,
  ClockIcon,
  SearchIcon,
  UserIcon,
} from '../../components/Icons';

export default function BrowseCourses() {
  const [courses, setCourses] = useState([]);
  const [enrolledIds, setEnrolledIds] = useState(new Set());
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [enrollingId, setEnrollingId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [courseData, myCoursesData] = await Promise.all([
          apiRequest('/api/student/courses'),
          apiRequest('/api/student/my-courses'),
        ]);

        if (!active) return;
        setCourses(Array.isArray(courseData) ? courseData : []);
        const ids = new Set(
          (Array.isArray(myCoursesData) ? myCoursesData : []).map(getCourseId)
        );
        setEnrolledIds(ids);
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

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(courses.map((c) => c.category?.trim()).filter(Boolean))
    );
    return ['All', ...unique.sort()];
  }, [courses]);

  const filteredCourses = useMemo(() => {
    const term = search.trim().toLowerCase();
    return courses.filter((course) => {
      const matchesCat = category === 'All' || course.category === category;
      const matchesSearch =
        !term ||
        course.title?.toLowerCase().includes(term) ||
        course.instructor?.toLowerCase().includes(term) ||
        course.category?.toLowerCase().includes(term);
      return matchesCat && matchesSearch;
    });
  }, [courses, category, search]);

  async function handleEnroll(course) {
    const id = getCourseId(course);
    setError('');
    setMessage('');
    setEnrollingId(id);

    try {
      const result = await apiRequest(`/api/student/enroll/${id}`, {
        method: 'POST',
      });
      setEnrolledIds((prev) => new Set([...prev, id]));
      setMessage(result.message || `Enrolled in "${course.title}" successfully!`);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnrollingId('');
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Explore Courses</h1>
          <p>Browse available SkillSphere courses and enroll to start learning immediately.</p>
        </div>
        <span className="badge badge-navy">{courses.length} Courses Available</span>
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
            placeholder="Search by title, instructor, or category..."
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
        <LoadingState message="Fetching course catalog..." />
      ) : filteredCourses.length === 0 ? (
        <EmptyState
          icon={<BookOpenIcon size={26} />}
          title="No matching courses found"
          description={
            courses.length === 0
              ? 'No courses have been published yet. Please check back soon.'
              : 'Try clearing your search query or choosing a different category.'
          }
          action={
            courses.length > 0 ? (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setSearch('');
                  setCategory('All');
                }}
              >
                Reset Filters
              </button>
            ) : null
          }
        />
      ) : (
        <div className="courses-grid">
          {filteredCourses.map((course) => {
            const id = getCourseId(course);
            const isEnrolled = enrolledIds.has(id);
            const isBusy = enrollingId === id;

            return (
              <article className="course-card" key={id}>
                <div className="course-card-accent" />
                <div className="course-card-body">
                  <div className="course-card-top">
                    <div className="course-icon-box">
                      <BookOpenIcon size={20} />
                    </div>
                    <span className="badge badge-purple">{course.category || 'General'}</span>
                  </div>

                  <h3>{course.title}</h3>

                  <div className="course-meta-list">
                    <div className="course-meta">
                      <UserIcon size={14} />
                      <span>Instructor: {course.instructor || 'Not specified'}</span>
                    </div>
                    <div className="course-meta">
                      <ClockIcon size={14} />
                      <span>Duration: {course.duration || 'Self-paced'}</span>
                    </div>
                  </div>

                  <div className="course-card-footer">
                    {isEnrolled ? (
                      <>
                        <Link to={`/student/courses/${id}`} className="btn btn-success btn-block">
                          <CheckCircleIcon size={16} /> Enrolled — Open Course
                          <ArrowRightIcon size={14} />
                        </Link>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary btn-block"
                        disabled={isBusy}
                        onClick={() => handleEnroll(course)}
                      >
                        {isBusy ? 'Enrolling...' : 'Enroll Now'}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}

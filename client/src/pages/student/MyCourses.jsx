import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest, formatDate, getCourseId } from '../../api/client';
import Alert from '../../components/Alert';
import EmptyState, { LoadingState } from '../../components/EmptyState';
import ProgressBar from '../../components/ProgressBar';
import {
  ArrowRightIcon,
  BookmarkIcon,
  CalendarIcon,
  ClockIcon,
  UserIcon,
} from '../../components/Icons';

export default function MyCourses() {
  const [courses, setCourses] = useState([]);
  const [progressMap, setProgressMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const myCoursesData = await apiRequest('/api/student/my-courses');
        const list = Array.isArray(myCoursesData) ? myCoursesData : [];
        if (!active) return;
        setCourses(list);

        const entries = await Promise.all(
          list.map(async (course) => {
            const id = getCourseId(course);
            try {
              const p = await apiRequest(`/api/progress/course/${id}`);
              return [id, p];
            } catch {
              return [id, { totalLessons: 0, completedLessons: 0, progressPercentage: 0 }];
            }
          })
        );

        if (active) setProgressMap(Object.fromEntries(entries));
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

  return (
    <>
      <div className="page-header">
        <div>
          <h1>My Enrolled Courses</h1>
          <p>Open any course to view lessons, mark completion, and download learning materials.</p>
        </div>
        <Link to="/student/courses" className="btn btn-primary">
          Explore More Courses
        </Link>
      </div>

      {error && (
        <div style={{ marginBottom: 16 }}>
          <Alert type="error" message={error} onClose={() => setError('')} />
        </div>
      )}

      {loading ? (
        <LoadingState message="Loading your enrolled courses..." />
      ) : courses.length === 0 ? (
        <EmptyState
          icon={<BookmarkIcon size={26} />}
          title="You have not enrolled in any courses yet"
          description="Browse available courses to start building your learning dashboard."
          action={
            <Link to="/student/courses" className="btn btn-primary">
              Browse Courses
            </Link>
          }
        />
      ) : (
        <div className="courses-grid">
          {courses.map((course) => {
            const id = getCourseId(course);
            const prog = progressMap[id] || {
              totalLessons: 0,
              completedLessons: 0,
              progressPercentage: 0,
            };

            return (
              <article className="course-card" key={id}>
                <div className="course-card-accent" />
                <div className="course-card-body">
                  <div className="course-card-top">
                    <span className="badge badge-purple">{course.category || 'General'}</span>
                    <span
                      className={`badge ${
                        prog.progressPercentage === 100 && prog.totalLessons > 0
                          ? 'badge-success'
                          : 'badge-info'
                      }`}
                    >
                      {prog.progressPercentage === 100 && prog.totalLessons > 0
                        ? 'Completed'
                        : 'Enrolled'}
                    </span>
                  </div>

                  <h3>{course.title}</h3>

                  <div className="course-meta-list">
                    <div className="course-meta">
                      <UserIcon size={14} />
                      <span>{course.instructor || 'Instructor'}</span>
                    </div>
                    <div className="course-meta">
                      <ClockIcon size={14} />
                      <span>{course.duration || 'Self-paced'}</span>
                    </div>
                    <div className="course-meta">
                      <CalendarIcon size={14} />
                      <span>Enrolled {formatDate(course.enrolledAt)}</span>
                    </div>
                  </div>

                  <ProgressBar
                    value={prog.progressPercentage}
                    label={`${prog.completedLessons} of ${prog.totalLessons} lessons completed`}
                  />

                  <div className="course-card-footer">
                    <Link to={`/student/courses/${id}`} className="btn btn-primary btn-block">
                      Open Course <ArrowRightIcon size={15} />
                    </Link>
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

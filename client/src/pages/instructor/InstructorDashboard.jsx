import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest, getCourseId } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import Alert from '../../components/Alert';
import EmptyState, { LoadingState } from '../../components/EmptyState';
import StatCard from '../../components/StatCard';
import {
  ArrowRightIcon,
  BookOpenIcon,
  ClockIcon,
  FileTextIcon,
  LayersIcon,
  PlusIcon,
  UserIcon,
  UsersIcon,
} from '../../components/Icons';

export default function InstructorDashboard() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  const totals = courses.reduce(
    (acc, course) => {
      acc.lessons += course.lessonCount || 0;
      acc.resources += course.resourceCount || 0;
      acc.enrollments += course.enrollmentCount || 0;
      return acc;
    },
    { lessons: 0, resources: 0, enrollments: 0 }
  );

  return (
    <>
      <section className="welcome-banner">
        <div>
          <h1>Welcome back, {user?.name || 'Instructor'}!</h1>
          <p>
            Create courses, publish structured lessons, upload study resources, and monitor
            how your students are progressing.
          </p>
        </div>
        <div className="banner-actions">
          <Link to="/instructor/courses" className="btn btn-white">
            <PlusIcon size={16} /> Manage Courses
          </Link>
        </div>
      </section>

      {error && (
        <div style={{ marginBottom: 20 }}>
          <Alert type="error" message={error} onClose={() => setError('')} />
        </div>
      )}

      {loading ? (
        <LoadingState message="Loading your instructor overview..." />
      ) : (
        <>
          <div className="stats-grid">
            <StatCard
              label="My Courses"
              value={courses.length}
              sub="Assigned to your account"
              icon={<BookOpenIcon size={21} />}
              tone="purple"
            />
            <StatCard
              label="Total Lessons"
              value={totals.lessons}
              sub="Published across courses"
              icon={<LayersIcon size={21} />}
              tone="info"
            />
            <StatCard
              label="Uploaded Resources"
              value={totals.resources}
              sub="PDF, DOC & PPT files"
              icon={<FileTextIcon size={21} />}
              tone="warning"
            />
            <StatCard
              label="Course Enrollments"
              value={totals.enrollments}
              sub="Students learning"
              icon={<UsersIcon size={21} />}
              tone="success"
            />
          </div>

          <div className="section-header">
            <h2>Your Courses ({courses.length})</h2>
            <Link to="/instructor/courses" className="btn btn-soft btn-sm">
              Manage All <ArrowRightIcon size={14} />
            </Link>
          </div>

          {courses.length === 0 ? (
            <EmptyState
              icon={<BookOpenIcon size={26} />}
              title="No courses created yet"
              description="Start by creating your first course, then add lessons and upload learning materials."
              action={
                <Link to="/instructor/courses" className="btn btn-primary">
                  <PlusIcon size={16} /> Create First Course
                </Link>
              }
            />
          ) : (
            <div className="courses-grid">
              {courses.map((course) => {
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
                          className="btn btn-primary btn-block"
                        >
                          Manage Content <ArrowRightIcon size={15} />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </>
  );
}

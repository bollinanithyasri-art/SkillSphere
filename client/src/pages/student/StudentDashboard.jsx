import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest, getCourseId } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import Alert from '../../components/Alert';
import EmptyState, { LoadingState } from '../../components/EmptyState';
import ProgressBar from '../../components/ProgressBar';
import StatCard from '../../components/StatCard';
import {
  ArrowRightIcon,
  AwardIcon,
  BookmarkIcon,
  BookOpenIcon,
  CheckCircleIcon,
  ClockIcon,
  FlameIcon,
  UserIcon,
} from '../../components/Icons';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [catalogCount, setCatalogCount] = useState(0);
  const [progressMap, setProgressMap] = useState({});
  const [streak, setStreak] = useState({
    currentStreak: 0,
    longestStreak: 0,
    studiedToday: false,
    totalActiveDays: 0,
    last7Days: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [myCoursesData, allCoursesData, streakData] = await Promise.all([
          apiRequest('/api/student/my-courses'),
          apiRequest('/api/student/courses'),
          apiRequest('/api/student/streak').catch(() => null),
        ]);

        const enrolled = Array.isArray(myCoursesData) ? myCoursesData : [];
        const allCourses = Array.isArray(allCoursesData) ? allCoursesData : [];

        if (!active) return;
        setEnrolledCourses(enrolled);
        setCatalogCount(allCourses.length);
        if (streakData) setStreak(streakData);

        const progressEntries = await Promise.all(
          enrolled.map(async (course) => {
            const id = getCourseId(course);
            try {
              const p = await apiRequest(`/api/progress/course/${id}`);
              return [id, p];
            } catch {
              return [id, { totalLessons: 0, completedLessons: 0, progressPercentage: 0 }];
            }
          })
        );

        if (active) {
          setProgressMap(Object.fromEntries(progressEntries));
        }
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

  const totals = Object.values(progressMap).reduce(
    (acc, p) => {
      acc.totalLessons += p.totalLessons || 0;
      acc.completedLessons += p.completedLessons || 0;
      return acc;
    },
    { totalLessons: 0, completedLessons: 0 }
  );

  const avgProgress =
    totals.totalLessons > 0
      ? Math.round((totals.completedLessons / totals.totalLessons) * 100)
      : 0;

  return (
    <>
      <section className="welcome-banner">
        <div>
          <h1>Welcome back, {user?.name || 'Student'}!</h1>
          <p>
            Track your enrolled courses, complete lessons, and download study materials
            to keep building momentum every day.
          </p>
        </div>
        <div className="banner-actions">
          <Link to="/student/courses" className="btn btn-white">
            Browse Courses
          </Link>
          <Link to="/student/my-courses" className="btn btn-white-outline">
            My Learning
          </Link>
        </div>
      </section>

      {error && (
        <div style={{ marginBottom: 20 }}>
          <Alert type="error" message={error} onClose={() => setError('')} />
        </div>
      )}

      {loading ? (
        <LoadingState message="Loading your learning overview..." />
      ) : (
        <>
          <section className="streak-panel" aria-label="Daily learning streak">
            <div className="streak-summary">
              <div className={`streak-flame-box ${streak.studiedToday ? '' : 'idle'}`}>
                <FlameIcon size={26} />
              </div>
              <div>
                <h3>
                  {streak.currentStreak} Day{streak.currentStreak === 1 ? '' : 's'} Learning Streak
                </h3>
                <p>
                  {streak.studiedToday
                    ? "You've studied today — streak locked in! Come back tomorrow to keep it going."
                    : 'Complete a lesson or submit an MCQ quiz today to maintain your daily streak.'}
                </p>
                <div className="streak-meta-row">
                  <span>Best Streak: <strong>{streak.longestStreak} days</strong></span>
                  <span>Total Active Days: <strong>{streak.totalActiveDays}</strong></span>
                  <span className="streak-pill">
                    {streak.studiedToday ? 'Active Today' : 'Pending Today'}
                  </span>
                </div>
              </div>
            </div>

            {streak.last7Days?.length > 0 && (
              <div className="streak-days">
                {streak.last7Days.map((day) => (
                  <div
                    key={day.date}
                    className={`streak-day ${day.active ? 'active' : ''}`}
                    title={`${day.date}${day.active ? ' — Studied' : ' — No activity'}`}
                  >
                    <div className="streak-dot">
                      <FlameIcon size={12} />
                    </div>
                    <span>{day.label}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="stats-grid">
            <StatCard
              label="Enrolled Courses"
              value={enrolledCourses.length}
              sub={`${catalogCount} total available`}
              icon={<BookmarkIcon size={21} />}
              tone="purple"
            />
            <StatCard
              label="Lessons Completed"
              value={totals.completedLessons}
              sub={`of ${totals.totalLessons} total lessons`}
              icon={<CheckCircleIcon size={21} />}
              tone="success"
            />
            <StatCard
              label="Overall Progress"
              value={`${avgProgress}%`}
              sub="Across enrolled courses"
              icon={<AwardIcon size={21} />}
              tone="info"
            />
            <StatCard
              label="Available Courses"
              value={catalogCount}
              sub="Ready to explore"
              icon={<BookOpenIcon size={21} />}
              tone="navy"
            />
          </div>

          <div className="section-header">
            <h2>Continue Learning</h2>
            {enrolledCourses.length > 0 && (
              <Link to="/student/my-courses" className="btn btn-soft btn-sm">
                View All <ArrowRightIcon size={14} />
              </Link>
            )}
          </div>

          {enrolledCourses.length === 0 ? (
            <EmptyState
              icon={<BookOpenIcon size={26} />}
              title="No enrolled courses yet"
              description="Explore the SkillSphere catalog and enroll in your first course to unlock lessons and resources."
              action={
                <Link to="/student/courses" className="btn btn-primary">
                  Browse Courses
                </Link>
              }
            />
          ) : (
            <div className="courses-grid">
              {enrolledCourses.slice(0, 6).map((course) => {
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
                        {prog.progressPercentage === 100 && prog.totalLessons > 0 && (
                          <span className="badge badge-success">Completed</span>
                        )}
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
                      </div>
                      <ProgressBar
                        value={prog.progressPercentage}
                        label={`${prog.completedLessons}/${prog.totalLessons} lessons`}
                      />
                      <div className="course-card-footer">
                        <Link to={`/student/courses/${id}`} className="btn btn-primary btn-block">
                          {prog.progressPercentage > 0 ? 'Continue Learning' : 'Start Learning'}
                          <ArrowRightIcon size={15} />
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

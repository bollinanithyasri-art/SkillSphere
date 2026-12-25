import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  apiRequest,
  downloadResourceFile,
  formatDate,
  getFileExtension,
} from '../../api/client';
import Alert from '../../components/Alert';
import EmptyState, { LoadingState } from '../../components/EmptyState';
import ProgressBar from '../../components/ProgressBar';
import RichContent from '../../components/RichContent';
import CourseFeedback from '../../components/CourseFeedback';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BookOpenIcon,
  CheckCircleIcon,
  ClipboardIcon,
  ClockIcon,
  DownloadIcon,
  FileTextIcon,
  FlameIcon,
  StarIcon,
  UserIcon,
} from '../../components/Icons';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export default function CourseViewer() {
  const { courseId } = useParams();

  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [progress, setProgress] = useState({
    totalLessons: 0,
    completedLessons: 0,
    progressPercentage: 0,
    lessons: [],
  });
  const [resources, setResources] = useState([]);
  const [activeTab, setActiveTab] = useState('lessons');
  const [selectedLessonId, setSelectedLessonId] = useState('');
  const [lessonPaneTab, setLessonPaneTab] = useState('reading');

  // Quiz state per lesson
  const [answers, setAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  const [loading, setLoading] = useState(true);
  const [streak, setStreak] = useState(null);
  const [busyLessonId, setBusyLessonId] = useState('');
  const [downloadingId, setDownloadingId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest(`/api/courses/${courseId}`),
      apiRequest(`/api/lessons/course/${courseId}`),
      apiRequest(`/api/progress/course/${courseId}`),
      apiRequest(`/api/resources/course/${courseId}`),
      apiRequest('/api/student/streak').catch(() => null),
    ])
      .then(([courseData, lessonsData, progressData, resourcesData, streakData]) => {
        if (!active) return;
        const list = Array.isArray(lessonsData) ? lessonsData : [];
        setCourse(courseData);
        setLessons(list);
        setProgress(progressData);
        setResources(resourcesData?.resources || []);
        if (streakData) setStreak(streakData);
        if (list.length > 0) {
          setSelectedLessonId(String(list[0].id || list[0]._id));
        }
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
  }, [courseId]);

  const completedIds = new Set(
    (progress.lessons || []).filter((l) => l.completed).map((l) => String(l.id))
  );

  const activeLessonIndex = lessons.findIndex(
    (l) => String(l.id || l._id) === String(selectedLessonId)
  );
  const activeLesson = activeLessonIndex >= 0 ? lessons[activeLessonIndex] : null;
  const activeLessonId = activeLesson ? String(activeLesson.id || activeLesson._id) : '';
  const activeQuiz = Array.isArray(activeLesson?.quiz) ? activeLesson.quiz : [];

  function openLesson(lesson, tab = 'reading') {
    const id = String(lesson.id || lesson._id);
    setSelectedLessonId(id);
    setLessonPaneTab(tab);
    setActiveTab('lessons');
    setAnswers({});
    setQuizResult(null);
    setMessage('');
  }

  async function handleCompleteLesson(lesson) {
    const id = String(lesson.id || lesson._id);
    setBusyLessonId(id);
    setError('');
    setMessage('');

    try {
      const result = await apiRequest(`/api/progress/complete/${id}`, {
        method: 'POST',
      });
      if (result.streak) setStreak(result.streak);
      const streakNote = result.streak
        ? ` Daily streak: ${result.streak.currentStreak} day${result.streak.currentStreak === 1 ? '' : 's'}!`
        : '';
      setMessage((result.message || `"${lesson.title}" marked as completed!`) + streakNote);
      const updatedProgress = await apiRequest(`/api/progress/course/${courseId}`);
      setProgress(updatedProgress);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyLessonId('');
    }
  }

  async function handleSubmitQuiz() {
    if (!activeLesson || activeQuiz.length === 0) return;
    setError('');

    const unanswered = activeQuiz.findIndex((_, idx) => answers[idx] === undefined);
    if (unanswered !== -1) {
      setError(`Please select an answer for Question ${unanswered + 1} before submitting.`);
      return;
    }

    setSubmittingQuiz(true);
    try {
      const payload = activeQuiz.map((_, idx) => answers[idx]);
      const result = await apiRequest(`/api/lessons/${activeLessonId}/quiz/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers: payload }),
      });
      setQuizResult(result);
      if (result.streak) {
        setStreak(result.streak);
        setMessage(
          `Quiz submitted! Daily streak maintained: ${result.streak.currentStreak} day${result.streak.currentStreak === 1 ? '' : 's'}.`
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmittingQuiz(false);
    }
  }

  function handleRetryQuiz() {
    setAnswers({});
    setQuizResult(null);
    setError('');
  }

  async function handleDownload(resource) {
    setDownloadingId(resource.id);
    setError('');
    try {
      await downloadResourceFile(resource.id, resource.file_name);
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloadingId('');
    }
  }

  if (loading) return <LoadingState message="Loading course lessons and resources..." />;

  return (
    <>
      <Link to="/student/my-courses" className="back-link">
        <ArrowLeftIcon size={16} /> Back to My Courses
      </Link>

      {error && (
        <div style={{ marginBottom: 16 }}>
          <Alert type="error" message={error} onClose={() => setError('')} />
        </div>
      )}
      {message && (
        <div style={{ marginBottom: 16 }}>
          <Alert type="success" message={message} onClose={() => setMessage('')} />
        </div>
      )}

      {course ? (
        <>
          <section className="welcome-banner">
            <div style={{ width: '100%' }}>
              <span
                className="badge"
                style={{
                  background: 'rgba(255,255,255,0.16)',
                  color: '#fff',
                  marginBottom: 12,
                }}
              >
                {course.category || 'General'}
              </span>
              <h1>{course.title}</h1>
              <div
                style={{
                  display: 'flex',
                  gap: 20,
                  flexWrap: 'wrap',
                  marginTop: 10,
                  color: '#e5e0ff',
                  fontSize: 13.5,
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <UserIcon size={15} /> {course.instructor || 'Instructor'}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <ClockIcon size={15} /> {course.duration || 'Self-paced'}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <BookOpenIcon size={15} /> {progress.totalLessons} Lessons
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <FileTextIcon size={15} /> {resources.length} Resources
                </span>
                {streak && (
                  <span className="streak-pill">
                    <FlameIcon size={14} /> {streak.currentStreak} Day Streak
                  </span>
                )}
              </div>
            </div>
          </section>

          <div className="panel" style={{ marginBottom: 24 }}>
            <div className="panel-header" style={{ marginBottom: 4 }}>
              <h3>Your Course Progress</h3>
              <span
                className={`badge ${
                  progress.progressPercentage === 100 && progress.totalLessons > 0
                    ? 'badge-success'
                    : 'badge-purple'
                }`}
              >
                {progress.completedLessons} / {progress.totalLessons} Completed
              </span>
            </div>
            <ProgressBar
              value={progress.progressPercentage}
              label={
                progress.totalLessons === 0
                  ? 'No lessons added yet'
                  : progress.progressPercentage === 100
                  ? 'Course completed — great job!'
                  : 'Read lessons, practice MCQs, and mark topics complete'
              }
              large
            />
          </div>

          <div className="tabs-bar" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'lessons'}
              className={`tab-btn ${activeTab === 'lessons' ? 'active' : ''}`}
              onClick={() => setActiveTab('lessons')}
            >
              <BookOpenIcon size={16} /> Lessons & Practice ({lessons.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'resources'}
              className={`tab-btn ${activeTab === 'resources' ? 'active' : ''}`}
              onClick={() => setActiveTab('resources')}
            >
              <FileTextIcon size={16} /> Downloadable Files ({resources.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'feedback'}
              className={`tab-btn ${activeTab === 'feedback' ? 'active' : ''}`}
              onClick={() => setActiveTab('feedback')}
            >
              <StarIcon size={16} /> Feedback & Reviews
            </button>
          </div>

          {activeTab === 'lessons' ? (
            lessons.length === 0 ? (
              <EmptyState
                icon={<BookOpenIcon size={26} />}
                title="No lessons available yet"
                description="Your instructor hasn't published lessons for this course yet. Check back soon!"
              />
            ) : (
              <div className="lesson-viewer-shell">
                {/* Left syllabus outline */}
                <aside className="lesson-outline-card">
                  <h3>Course Topics ({lessons.length})</h3>
                  <div className="lesson-outline-list">
                    {lessons.map((lesson) => {
                      const id = String(lesson.id || lesson._id);
                      const isDone = completedIds.has(id);
                      const isActive = id === activeLessonId;
                      return (
                        <button
                          key={id}
                          type="button"
                          className={`lesson-outline-btn ${isActive ? 'active' : ''} ${
                            isDone ? 'done' : ''
                          }`}
                          onClick={() => openLesson(lesson)}
                        >
                          <span className="lesson-outline-num">
                            {isDone ? <CheckCircleIcon size={14} /> : lesson.lessonOrder}
                          </span>
                          <span className="lesson-outline-title">
                            {lesson.title}
                            <span
                              style={{
                                display: 'block',
                                fontSize: 11,
                                color: 'var(--text-muted)',
                                fontWeight: 500,
                                marginTop: 2,
                              }}
                            >
                              {lesson.content ? 'Notes' : 'Overview'}
                              {Array.isArray(lesson.quiz) && lesson.quiz.length > 0
                                ? ` • ${lesson.quiz.length} MCQs`
                                : ''}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </aside>

                {/* Right lesson reader + MCQ practice */}
                {activeLesson && (
                  <section className="reader-panel">
                    <div className="reader-top">
                      <div>
                        <span className="badge badge-purple">
                          Lesson {activeLesson.lessonOrder} of {lessons.length}
                        </span>
                        <h2>{activeLesson.title}</h2>
                        {activeLesson.description && (
                          <p
                            style={{
                              color: 'var(--text-muted)',
                              fontSize: 13.5,
                              marginTop: 6,
                            }}
                          >
                            {activeLesson.description}
                          </p>
                        )}
                      </div>

                      {completedIds.has(activeLessonId) ? (
                        <span className="badge badge-success">
                          <CheckCircleIcon size={14} /> Completed
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={busyLessonId === activeLessonId}
                          onClick={() => handleCompleteLesson(activeLesson)}
                        >
                          {busyLessonId === activeLessonId ? 'Saving...' : 'Mark Complete'}
                        </button>
                      )}
                    </div>

                    <div className="tabs-bar" style={{ marginBottom: 20 }}>
                      <button
                        type="button"
                        className={`tab-btn ${lessonPaneTab === 'reading' ? 'active' : ''}`}
                        onClick={() => setLessonPaneTab('reading')}
                      >
                        <BookOpenIcon size={15} /> Reading Material
                      </button>
                      <button
                        type="button"
                        className={`tab-btn ${lessonPaneTab === 'quiz' ? 'active' : ''}`}
                        onClick={() => setLessonPaneTab('quiz')}
                      >
                        <ClipboardIcon size={15} /> MCQ Practice ({activeQuiz.length})
                      </button>
                    </div>

                    {lessonPaneTab === 'reading' ? (
                      <>
                        <RichContent content={activeLesson.content || ''} />
                        {activeQuiz.length > 0 && (
                          <div
                            style={{
                              marginTop: 22,
                              padding: '16px 18px',
                              borderRadius: 12,
                              background: 'var(--purple-50)',
                              border: '1px solid var(--purple-100)',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 12,
                              flexWrap: 'wrap',
                            }}
                          >
                            <div>
                              <strong style={{ color: 'var(--purple-700)', fontSize: 14 }}>
                                Ready to test your understanding?
                              </strong>
                              <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                                Try {activeQuiz.length} practice MCQs for this lesson with instant explanations.
                              </p>
                            </div>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => setLessonPaneTab('quiz')}
                            >
                              Start MCQ Practice <ArrowRightIcon size={14} />
                            </button>
                          </div>
                        )}
                      </>
                    ) : activeQuiz.length === 0 ? (
                      <EmptyState
                        icon={<ClipboardIcon size={24} />}
                        title="No MCQ practice questions yet"
                        description="Your instructor hasn't added practice MCQs for this lesson yet."
                      />
                    ) : (
                      <>
                        {quizResult && (
                          <div
                            className={`quiz-result-banner ${
                              quizResult.passed ? 'passed' : 'retry'
                            }`}
                          >
                            <div>
                              <strong style={{ fontSize: 16 }}>
                                {quizResult.passed ? 'Great job! Quiz Passed' : 'Keep practicing!'} —{' '}
                                {quizResult.score} / {quizResult.total} ({quizResult.percentage}%)
                              </strong>
                              <p style={{ fontSize: 13, marginTop: 3 }}>
                                Review the highlighted answers and explanations below.
                              </p>
                            </div>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={handleRetryQuiz}
                            >
                              Retry Quiz
                            </button>
                          </div>
                        )}

                        <div className="quiz-list">
                          {activeQuiz.map((q, qIdx) => {
                            const resultItem = quizResult?.results?.[qIdx];
                            return (
                              <div className="quiz-card" key={qIdx}>
                                <div className="quiz-question">
                                  Q{qIdx + 1}. {q.question}
                                </div>
                                <div className="quiz-options">
                                  {q.options.map((opt, oIdx) => {
                                    const isSelected = answers[qIdx] === oIdx;
                                    let stateClass = '';
                                    if (resultItem) {
                                      if (oIdx === resultItem.correctIndex) stateClass = 'correct';
                                      else if (isSelected && !resultItem.isCorrect)
                                        stateClass = 'incorrect';
                                    } else if (isSelected) {
                                      stateClass = 'selected';
                                    }

                                    return (
                                      <button
                                        key={oIdx}
                                        type="button"
                                        className={`quiz-option ${stateClass}`}
                                        disabled={Boolean(quizResult)}
                                        onClick={() =>
                                          setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                                        }
                                      >
                                        <span className="quiz-letter">
                                          {LETTERS[oIdx] || oIdx + 1}
                                        </span>
                                        <span>{opt}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                                {resultItem && resultItem.explanation && (
                                  <div className="quiz-explanation">
                                    <strong>Explanation:</strong> {resultItem.explanation}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {!quizResult && (
                          <div style={{ marginTop: 18, display: 'flex', justifyContent: 'flex-end' }}>
                            <button
                              type="button"
                              className="btn btn-primary"
                              disabled={submittingQuiz}
                              onClick={handleSubmitQuiz}
                            >
                              {submittingQuiz ? 'Checking Answers...' : 'Submit Answers'}
                            </button>
                          </div>
                        )}
                      </>
                    )}

                    <div className="reader-footer-nav">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={activeLessonIndex <= 0}
                        onClick={() => openLesson(lessons[activeLessonIndex - 1])}
                      >
                        <ArrowLeftIcon size={14} /> Previous Lesson
                      </button>

                      <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        disabled={activeLessonIndex >= lessons.length - 1}
                        onClick={() => openLesson(lessons[activeLessonIndex + 1])}
                      >
                        Next Lesson <ArrowRightIcon size={14} />
                      </button>
                    </div>
                  </section>
                )}
              </div>
            )
          ) : activeTab === 'feedback' ? (
            <CourseFeedback courseId={courseId} canSubmit />
          ) : resources.length === 0 ? (
            <EmptyState
              icon={<FileTextIcon size={26} />}
              title="No downloadable files yet"
              description="Instructor-uploaded PDFs, documents, and presentations for this course will appear here."
            />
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
                          {res.file_name} • Uploaded {formatDate(res.uploaded_at)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      disabled={downloadingId === res.id}
                      onClick={() => handleDownload(res)}
                    >
                      <DownloadIcon size={15} />
                      {downloadingId === res.id ? 'Downloading...' : 'Download'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <EmptyState
          icon={<BookOpenIcon size={26} />}
          title="Unable to load course"
          description="Make sure you are enrolled in this course and try again."
          action={
            <Link to="/student/courses" className="btn btn-primary">
              Browse Courses
            </Link>
          }
        />
      )}
    </>
  );
}

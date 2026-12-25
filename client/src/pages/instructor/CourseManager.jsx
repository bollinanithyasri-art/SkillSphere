import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  apiRequest,
  downloadResourceFile,
  formatDate,
  getFileExtension,
} from '../../api/client';
import Alert from '../../components/Alert';
import ConfirmDialog from '../../components/ConfirmDialog';
import EmptyState, { LoadingState } from '../../components/EmptyState';
import Modal from '../../components/Modal';
import ProgressBar from '../../components/ProgressBar';
import CourseFeedback from '../../components/CourseFeedback';
import {
  ArrowLeftIcon,
  BookOpenIcon,
  ClockIcon,
  DownloadIcon,
  EditIcon,
  FileTextIcon,
  LayersIcon,
  PlusIcon,
  StarIcon,
  TrashIcon,
  UploadIcon,
  UsersIcon,
} from '../../components/Icons';

const ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx', '.ppt', '.pptx'];
const MAX_FILE_SIZE = 10 * 1024 * 1024;

export default function CourseManager() {
  const { courseId } = useParams();
  const fileInputRef = useRef(null);

  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [resources, setResources] = useState([]);
  const [students, setStudents] = useState([]);
  const [activeTab, setActiveTab] = useState('lessons');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Lesson modal state
  const [lessonModalOpen, setLessonModalOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState(null);
  const [lessonForm, setLessonForm] = useState({
    title: '',
    description: '',
    lessonOrder: 1,
    content: '',
    quiz: [],
  });
  const [lessonError, setLessonError] = useState('');
  const [savingLesson, setSavingLesson] = useState(false);
  const [deletingLesson, setDeletingLesson] = useState(null);

  // Resource upload state
  const [resourceTitle, setResourceTitle] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [downloadingId, setDownloadingId] = useState('');
  const [deletingResource, setDeletingResource] = useState(null);

  const [confirmBusy, setConfirmBusy] = useState(false);

  const loadAll = useCallback(async () => {
    setError('');
    try {
      const [courseData, lessonsData, resourcesData, studentsData] = await Promise.all([
        apiRequest(`/api/courses/${courseId}`),
        apiRequest(`/api/lessons/course/${courseId}`),
        apiRequest(`/api/resources/course/${courseId}`),
        apiRequest(`/api/instructor/courses/${courseId}/students`),
      ]);
      setCourse(courseData);
      setLessons(Array.isArray(lessonsData) ? lessonsData : []);
      setResources(resourcesData?.resources || []);
      setStudents(studentsData?.students || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest(`/api/courses/${courseId}`),
      apiRequest(`/api/lessons/course/${courseId}`),
      apiRequest(`/api/resources/course/${courseId}`),
      apiRequest(`/api/instructor/courses/${courseId}/students`),
    ])
      .then(([courseData, lessonsData, resourcesData, studentsData]) => {
        if (!active) return;
        setCourse(courseData);
        setLessons(Array.isArray(lessonsData) ? lessonsData : []);
        setResources(resourcesData?.resources || []);
        setStudents(studentsData?.students || []);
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

  // ----- LESSONS -----
  function openAddLesson() {
    const nextOrder =
      lessons.length > 0
        ? Math.max(...lessons.map((l) => Number(l.lessonOrder) || 0)) + 1
        : 1;
    setEditingLesson(null);
    setLessonForm({ title: '', description: '', lessonOrder: nextOrder, content: '', quiz: [] });
    setLessonError('');
    setLessonModalOpen(true);
  }

  function openEditLesson(lesson) {
    setEditingLesson(lesson);
    setLessonForm({
      title: lesson.title || '',
      description: lesson.description || '',
      lessonOrder: lesson.lessonOrder || 1,
      content: lesson.content || '',
      quiz: Array.isArray(lesson.quiz)
        ? lesson.quiz.map((q) => ({
            question: q.question || '',
            options: [...(q.options || ['', '', '', ''])],
            correctIndex: Number(q.correctIndex) || 0,
            explanation: q.explanation || '',
          }))
        : [],
    });
    setLessonError('');
    setLessonModalOpen(true);
  }

  function addQuizQuestion() {
    setLessonForm((prev) => ({
      ...prev,
      quiz: [
        ...prev.quiz,
        { question: '', options: ['', '', '', ''], correctIndex: 0, explanation: '' },
      ],
    }));
  }

  function updateQuizQuestion(index, patch) {
    setLessonForm((prev) => ({
      ...prev,
      quiz: prev.quiz.map((item, idx) => (idx === index ? { ...item, ...patch } : item)),
    }));
  }

  function updateQuizOption(qIndex, oIndex, value) {
    setLessonForm((prev) => ({
      ...prev,
      quiz: prev.quiz.map((item, idx) =>
        idx === qIndex
          ? {
              ...item,
              options: item.options.map((opt, oi) => (oi === oIndex ? value : opt)),
            }
          : item
      ),
    }));
  }

  function removeQuizQuestion(index) {
    setLessonForm((prev) => ({
      ...prev,
      quiz: prev.quiz.filter((_, idx) => idx !== index),
    }));
  }

  async function handleSaveLesson(e) {
    e.preventDefault();
    setLessonError('');

    const title = lessonForm.title.trim();
    const order = Number(lessonForm.lessonOrder);

    if (!title) {
      setLessonError('Lesson title is required.');
      return;
    }
    if (!Number.isInteger(order) || order < 1) {
      setLessonError('Lesson order must be a positive whole number.');
      return;
    }

    const payload = {
      title,
      description: lessonForm.description.trim(),
      lessonOrder: order,
      content: lessonForm.content.trim(),
      quiz: lessonForm.quiz,
    };

    setSavingLesson(true);
    try {
      if (editingLesson) {
        const id = editingLesson.id || editingLesson._id;
        const result = await apiRequest(`/api/lessons/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setMessage(result.message || 'Lesson updated successfully!');
      } else {
        const result = await apiRequest(`/api/lessons/course/${courseId}`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setMessage(result.message || 'Lesson added successfully!');
      }
      setLessonModalOpen(false);
      await loadAll();
    } catch (err) {
      setLessonError(err.message);
    } finally {
      setSavingLesson(false);
    }
  }

  async function handleDeleteLesson() {
    if (!deletingLesson) return;
    setConfirmBusy(true);
    setError('');
    setMessage('');

    try {
      const id = deletingLesson.id || deletingLesson._id;
      const result = await apiRequest(`/api/lessons/${id}`, { method: 'DELETE' });
      setMessage(result.message || 'Lesson deleted successfully.');
      setDeletingLesson(null);
      await loadAll();
    } catch (err) {
      setError(err.message);
      setDeletingLesson(null);
    } finally {
      setConfirmBusy(false);
    }
  }

  // ----- RESOURCES -----
  function handleFileChange(e) {
    setUploadError('');
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setUploadError('Only PDF, DOC, DOCX, PPT, and PPTX files are allowed.');
      setSelectedFile(null);
      e.target.value = '';
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setUploadError('File size must be 10 MB or less.');
      setSelectedFile(null);
      e.target.value = '';
      return;
    }
    setSelectedFile(file);
  }

  async function handleUploadResource(e) {
    e.preventDefault();
    setUploadError('');
    setMessage('');

    const title = resourceTitle.trim();
    if (!title) {
      setUploadError('Please enter a title for the resource.');
      return;
    }
    if (!selectedFile) {
      setUploadError('Please choose a PDF, DOC, DOCX, PPT, or PPTX file.');
      return;
    }

    const formData = new FormData();
    formData.append('title', title);
    formData.append('resource', selectedFile);

    setUploading(true);
    try {
      const result = await apiRequest(`/api/resources/course/${courseId}`, {
        method: 'POST',
        body: formData,
      });
      setMessage(result.message || 'Resource uploaded successfully!');
      setResourceTitle('');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadAll();
    } catch (err) {
      setUploadError(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleDownload(res) {
    setDownloadingId(res.id);
    setError('');
    try {
      await downloadResourceFile(res.id, res.file_name);
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloadingId('');
    }
  }

  async function handleDeleteResource() {
    if (!deletingResource) return;
    setConfirmBusy(true);
    setError('');
    setMessage('');

    try {
      const result = await apiRequest(`/api/resources/${deletingResource.id}`, {
        method: 'DELETE',
      });
      setMessage(result.message || 'Resource deleted successfully.');
      setDeletingResource(null);
      await loadAll();
    } catch (err) {
      setError(err.message);
      setDeletingResource(null);
    } finally {
      setConfirmBusy(false);
    }
  }

  if (loading) return <LoadingState message="Loading course manager..." />;

  return (
    <>
      <Link to="/instructor/courses" className="back-link">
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
            <div>
              <span
                className="badge"
                style={{
                  background: 'rgba(255,255,255,0.16)',
                  color: '#fff',
                  marginBottom: 10,
                }}
              >
                {course.category}
              </span>
              <h1>{course.title}</h1>
              <div
                style={{
                  display: 'flex',
                  gap: 18,
                  flexWrap: 'wrap',
                  marginTop: 8,
                  color: '#e5e0ff',
                  fontSize: 13.5,
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <ClockIcon size={15} /> {course.duration}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <LayersIcon size={15} /> {lessons.length} Lessons
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <FileTextIcon size={15} /> {resources.length} Resources
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <UsersIcon size={15} /> {students.length} Enrolled Students
                </span>
              </div>
            </div>
            <div className="banner-actions">
              <button
                type="button"
                className="btn btn-white"
                onClick={() => {
                  setActiveTab('lessons');
                  openAddLesson();
                }}
              >
                <PlusIcon size={16} /> Add Lesson
              </button>
            </div>
          </section>

          <div className="tabs-bar" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'lessons'}
              className={`tab-btn ${activeTab === 'lessons' ? 'active' : ''}`}
              onClick={() => setActiveTab('lessons')}
            >
              <LayersIcon size={16} /> Lessons ({lessons.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'resources'}
              className={`tab-btn ${activeTab === 'resources' ? 'active' : ''}`}
              onClick={() => setActiveTab('resources')}
            >
              <FileTextIcon size={16} /> Resources ({resources.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'students'}
              className={`tab-btn ${activeTab === 'students' ? 'active' : ''}`}
              onClick={() => setActiveTab('students')}
            >
              <UsersIcon size={16} /> Enrolled Students ({students.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'feedback'}
              className={`tab-btn ${activeTab === 'feedback' ? 'active' : ''}`}
              onClick={() => setActiveTab('feedback')}
            >
              <StarIcon size={16} /> Feedback
            </button>
          </div>

          {activeTab === 'lessons' && (
            <>
              <div className="panel-header">
                <h3>Course Lessons</h3>
                <button type="button" className="btn btn-primary btn-sm" onClick={openAddLesson}>
                  <PlusIcon size={15} /> Add Lesson
                </button>
              </div>

              {lessons.length === 0 ? (
                <EmptyState
                  icon={<BookOpenIcon size={26} />}
                  title="No lessons in this course yet"
                  description="Add ordered lessons so enrolled students can learn step by step and track completion."
                  action={
                    <button type="button" className="btn btn-primary" onClick={openAddLesson}>
                      <PlusIcon size={16} /> Add First Lesson
                    </button>
                  }
                />
              ) : (
                <div className="lesson-list">
                  {lessons.map((lesson) => {
                    const id = lesson.id || lesson._id;
                    return (
                      <div className="lesson-item" key={id}>
                        <div className="lesson-main">
                          <div className="lesson-order-badge">{lesson.lessonOrder}</div>
                        <div className="lesson-info">
                          <h4>{lesson.title}</h4>
                          <p>{lesson.description || 'No description provided.'}</p>
                          <div className="lesson-meta-chips">
                            <span className={`badge ${lesson.content ? 'badge-purple' : 'badge-navy'}`}>
                              {lesson.content ? 'Reading Material Ready' : 'No Notes'}
                            </span>
                            <span className={`badge ${lesson.quiz?.length ? 'badge-info' : 'badge-navy'}`}>
                              {lesson.quiz?.length || 0} MCQs
                            </span>
                          </div>
                        </div>
                        </div>
                        <div className="lesson-actions">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm icon-btn"
                            onClick={() => openEditLesson(lesson)}
                            title="Edit lesson"
                            aria-label={`Edit ${lesson.title}`}
                          >
                            <EditIcon size={15} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm icon-btn"
                            onClick={() => setDeletingLesson(lesson)}
                            title="Delete lesson"
                            aria-label={`Delete ${lesson.title}`}
                          >
                            <TrashIcon size={15} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {activeTab === 'resources' && (
            <div className="split-grid">
              <div className="panel">
                <div className="panel-header">
                  <h3>Uploaded Resources</h3>
                  <span className="badge badge-navy">{resources.length} Files</span>
                </div>

                {resources.length === 0 ? (
                  <EmptyState
                    icon={<FileTextIcon size={26} />}
                    title="No resources uploaded"
                    description="Upload PDF notes, Word documents, or PowerPoint slides using the form."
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
                                {res.file_name} • {formatDate(res.uploaded_at)}
                              </span>
                            </div>
                          </div>

                          <div className="table-actions">
                            <button
                              type="button"
                              className="btn btn-soft btn-sm icon-btn"
                              disabled={downloadingId === res.id}
                              onClick={() => handleDownload(res)}
                              title="Download resource"
                              aria-label={`Download ${res.title}`}
                            >
                              <DownloadIcon size={15} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm icon-btn"
                              onClick={() => setDeletingResource(res)}
                              title="Delete resource"
                              aria-label={`Delete ${res.title}`}
                            >
                              <TrashIcon size={15} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="panel">
                <div className="panel-header">
                  <h3>Upload New Resource</h3>
                </div>
                <form className="form-stack" onSubmit={handleUploadResource}>
                  <div className="field">
                    <label htmlFor="resource-title">Resource Title</label>
                    <input
                      id="resource-title"
                      className="input"
                      type="text"
                      placeholder="e.g., Unit 1 Lecture Slides"
                      maxLength={150}
                      value={resourceTitle}
                      onChange={(e) => setResourceTitle(e.target.value)}
                      required
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="resource-file">Select Document</label>
                    <div className="file-drop">
                      <UploadIcon size={22} />
                      <p style={{ marginTop: 6, fontSize: 13, color: 'var(--text-secondary)' }}>
                        Allowed formats: PDF, DOC, DOCX, PPT, PPTX (max 10 MB)
                      </p>
                      <input
                        ref={fileInputRef}
                        id="resource-file"
                        type="file"
                        accept=".pdf,.doc,.docx,.ppt,.pptx"
                        onChange={handleFileChange}
                      />
                    </div>
                    {selectedFile && (
                      <span className="field-hint">
                        Selected: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                      </span>
                    )}
                  </div>

                  {uploadError && <Alert type="error" message={uploadError} />}

                  <button
                    type="submit"
                    className="btn btn-primary btn-block"
                    disabled={uploading}
                  >
                    <UploadIcon size={16} />
                    {uploading ? 'Uploading...' : 'Upload Resource'}
                  </button>
                </form>
              </div>
            </div>
          )}

          {activeTab === 'feedback' && (
            <CourseFeedback courseId={courseId} canSubmit={false} />
          )}

          {activeTab === 'students' && (
            <>
              {students.length === 0 ? (
                <EmptyState
                  icon={<UsersIcon size={26} />}
                  title="No students enrolled yet"
                  description="Once students enroll in this course, their details and progress will appear here."
                />
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Enrolled On</th>
                        <th>Lessons Completed</th>
                        <th style={{ minWidth: 180 }}>Progress</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.map((student) => (
                        <tr key={student.id}>
                          <td>
                            <div className="user-cell">
                              <div className="avatar sm">
                                {(student.name || 'S')[0].toUpperCase()}
                              </div>
                              <div>
                                <strong>{student.name}</strong>
                                <span>{student.email}</span>
                              </div>
                            </div>
                          </td>
                          <td>{formatDate(student.enrolledAt)}</td>
                          <td>
                            {student.completedLessons} / {student.totalLessons}
                          </td>
                          <td>
                            <ProgressBar
                              value={student.progressPercentage}
                              label=""
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </>
      ) : (
        <EmptyState
          icon={<BookOpenIcon size={26} />}
          title="Course not found"
          description="You may not have permission to manage this course."
          action={
            <Link to="/instructor/courses" className="btn btn-primary">
              Back to My Courses
            </Link>
          }
        />
      )}

      {lessonModalOpen && (
        <Modal
          title={editingLesson ? 'Edit Lesson, Notes & MCQs' : 'Add New Lesson'}
          wide
          onClose={() => setLessonModalOpen(false)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setLessonModalOpen(false)}
                disabled={savingLesson}
              >
                Cancel
              </button>
              <button
                type="submit"
                form="lesson-form"
                className="btn btn-primary"
                disabled={savingLesson}
              >
                {savingLesson
                  ? 'Saving...'
                  : editingLesson
                  ? 'Save Changes'
                  : 'Add Lesson'}
              </button>
            </>
          }
        >
          <form id="lesson-form" className="form-stack" onSubmit={handleSaveLesson}>
            <div className="field">
              <label htmlFor="lesson-title">Lesson Title</label>
              <input
                id="lesson-title"
                className="input"
                type="text"
                placeholder="e.g., Introduction to REST APIs"
                value={lessonForm.title}
                onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="lesson-order">Lesson Order</label>
              <input
                id="lesson-order"
                className="input"
                type="number"
                min={1}
                step={1}
                value={lessonForm.lessonOrder}
                onChange={(e) => setLessonForm({ ...lessonForm, lessonOrder: e.target.value })}
                required
              />
              <span className="field-hint">Controls the sequence shown to students.</span>
            </div>

            <div className="field">
              <label htmlFor="lesson-desc">Short Summary</label>
              <textarea
                id="lesson-desc"
                className="textarea"
                style={{ minHeight: 70 }}
                placeholder="Brief summary shown in the syllabus list..."
                value={lessonForm.description}
                onChange={(e) => setLessonForm({ ...lessonForm, description: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="lesson-content">Reading Material (Supports ## Heading, ### Subheading, - bullet, ```code```)</label>
              <textarea
                id="lesson-content"
                className="textarea"
                style={{ minHeight: 150, fontFamily: 'ui-monospace, Consolas, monospace', fontSize: 13 }}
                placeholder="## Topic Title&#10;Write clear study notes, examples, and key takeaways..."
                value={lessonForm.content}
                onChange={(e) => setLessonForm({ ...lessonForm, content: e.target.value })}
              />
            </div>

            <div className="field">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <label>MCQ Practice Questions ({lessonForm.quiz.length})</label>
                <button type="button" className="btn btn-soft btn-sm" onClick={addQuizQuestion}>
                  <PlusIcon size={14} /> Add MCQ
                </button>
              </div>

              {lessonForm.quiz.map((q, qIdx) => (
                <div className="quiz-editor-item" key={qIdx}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: 13 }}>Question {qIdx + 1}</strong>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => removeQuizQuestion(qIdx)}
                    >
                      Remove
                    </button>
                  </div>
                  <input
                    className="input"
                    type="text"
                    placeholder="Enter question..."
                    value={q.question}
                    onChange={(e) => updateQuizQuestion(qIdx, { question: e.target.value })}
                  />
                  <div className="form-grid-2">
                    {q.options.map((opt, oIdx) => (
                      <input
                        key={oIdx}
                        className="input"
                        type="text"
                        placeholder={`Option ${oIdx + 1}`}
                        value={opt}
                        onChange={(e) => updateQuizOption(qIdx, oIdx, e.target.value)}
                      />
                    ))}
                  </div>
                  <div className="form-grid-2">
                    <select
                      className="select"
                      value={q.correctIndex}
                      onChange={(e) =>
                        updateQuizQuestion(qIdx, { correctIndex: Number(e.target.value) })
                      }
                    >
                      {q.options.map((_, oIdx) => (
                        <option key={oIdx} value={oIdx}>
                          Correct Answer: Option {oIdx + 1}
                        </option>
                      ))}
                    </select>
                    <input
                      className="input"
                      type="text"
                      placeholder="Short explanation (optional)"
                      value={q.explanation}
                      onChange={(e) => updateQuizQuestion(qIdx, { explanation: e.target.value })}
                    />
                  </div>
                </div>
              ))}
            </div>

            {lessonError && <Alert type="error" message={lessonError} />}
          </form>
        </Modal>
      )}

      {deletingLesson && (
        <ConfirmDialog
          title="Delete Lesson"
          message={`Are you sure you want to delete lesson "${deletingLesson.title}"? Student completion records for this lesson will also be removed.`}
          confirmLabel="Delete Lesson"
          loading={confirmBusy}
          onConfirm={handleDeleteLesson}
          onCancel={() => setDeletingLesson(null)}
        />
      )}

      {deletingResource && (
        <ConfirmDialog
          title="Delete Resource"
          message={`Are you sure you want to permanently delete "${deletingResource.title}" (${deletingResource.file_name})?`}
          confirmLabel="Delete Resource"
          loading={confirmBusy}
          onConfirm={handleDeleteResource}
          onCancel={() => setDeletingResource(null)}
        />
      )}
    </>
  );
}

import { useEffect, useState } from 'react';
import { apiRequest, formatDate } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Alert from './Alert';
import ConfirmDialog from './ConfirmDialog';
import EmptyState, { LoadingState } from './EmptyState';
import { StarIcon, TrashIcon } from './Icons';

const RATING_LABELS = {
  1: 'Needs Improvement',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent',
};

function StarDisplay({ rating, size = 15 }) {
  return (
    <span className="star-row" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <StarIcon
          key={n}
          size={size}
          filled={n <= Math.round(rating)}
        />
      ))}
    </span>
  );
}

export default function CourseFeedback({ courseId, canSubmit = false }) {
  const { user } = useAuth();
  const [data, setData] = useState({
    averageRating: 0,
    totalReviews: 0,
    distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    myFeedback: null,
    reviews: [],
  });
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [deletingItem, setDeletingItem] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest(`/api/feedback/course/${courseId}`)
      .then((res) => {
        if (!active) return;
        setData(res);
        if (res.myFeedback) {
          setRating(res.myFeedback.rating);
          setComment(res.myFeedback.comment);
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

  async function reloadFeedback() {
    const res = await apiRequest(`/api/feedback/course/${courseId}`);
    setData(res);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');

    if (comment.trim().length < 5) {
      setError('Please write at least 5 characters in your feedback comment.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await apiRequest(`/api/feedback/course/${courseId}`, {
        method: 'POST',
        body: JSON.stringify({ rating, comment: comment.trim() }),
      });
      setMessage(result.message || 'Feedback submitted successfully!');
      await reloadFeedback();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!deletingItem) return;
    setDeleting(true);
    setError('');
    setMessage('');
    try {
      const result = await apiRequest(`/api/feedback/${deletingItem.id}`, {
        method: 'DELETE',
      });
      setMessage(result.message || 'Feedback deleted.');
      if (data.myFeedback?.id === deletingItem.id) {
        setRating(5);
        setComment('');
      }
      setDeletingItem(null);
      await reloadFeedback();
    } catch (err) {
      setError(err.message);
      setDeletingItem(null);
    } finally {
      setDeleting(false);
    }
  }

  if (loading) return <LoadingState message="Loading course feedback..." />;

  const activeStar = hoverRating || rating;

  return (
    <>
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

      <div className="feedback-grid">
        {/* Left: Summary */}
        <div className="panel">
          <h3 style={{ marginBottom: 16 }}>Course Rating</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
            <div className="rating-big">{data.totalReviews ? data.averageRating.toFixed(1) : '—'}</div>
            <div>
              <StarDisplay rating={data.averageRating} size={18} />
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
                {data.totalReviews} {data.totalReviews === 1 ? 'review' : 'reviews'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[5, 4, 3, 2, 1].map((star) => {
              const count = data.distribution?.[star] || 0;
              const pct = data.totalReviews > 0 ? Math.round((count / data.totalReviews) * 100) : 0;
              return (
                <div className="rating-dist-row" key={star}>
                  <span>{star} star</span>
                  <div className="rating-dist-track">
                    <div className="rating-dist-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <span style={{ textAlign: 'right' }}>{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Form (Student) + Reviews List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {canSubmit && (
            <div className="panel">
              <div className="panel-header" style={{ marginBottom: 12 }}>
                <h3>{data.myFeedback ? 'Update Your Feedback' : 'Share Your Feedback'}</h3>
                {data.myFeedback && <span className="badge badge-success">Submitted</span>}
              </div>

              <form className="form-stack" onSubmit={handleSubmit}>
                <div className="field">
                  <label>Your Rating</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <div className="star-picker" onMouseLeave={() => setHoverRating(0)}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          className={`star-pick-btn ${n <= activeStar ? 'active' : ''}`}
                          onMouseEnter={() => setHoverRating(n)}
                          onClick={() => setRating(n)}
                          aria-label={`Rate ${n} star${n > 1 ? 's' : ''}`}
                        >
                          <StarIcon size={26} filled={n <= activeStar} />
                        </button>
                      ))}
                    </div>
                    <span className="badge badge-warning">{RATING_LABELS[activeStar]}</span>
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="feedback-comment">Your Review</label>
                  <textarea
                    id="feedback-comment"
                    className="textarea"
                    maxLength={1000}
                    placeholder="What did you like about the lessons, notes, or MCQs? What could be improved?"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    required
                  />
                  <span className="field-hint">{comment.length}/1000 characters</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting
                      ? 'Saving...'
                      : data.myFeedback
                      ? 'Update Feedback'
                      : 'Submit Feedback'}
                  </button>
                </div>
              </form>
            </div>
          )}

          <div>
            <h3 style={{ marginBottom: 14, fontSize: 17 }}>
              Student Reviews ({data.reviews.length})
            </h3>
            {data.reviews.length === 0 ? (
              <EmptyState
                icon={<StarIcon size={24} />}
                title="No feedback yet"
                description={
                  canSubmit
                    ? 'Be the first student to rate and review this course!'
                    : 'Student ratings and comments for this course will appear here.'
                }
              />
            ) : (
              <div className="review-list">
                {data.reviews.map((rev) => {
                  const canDelete =
                    user?.role === 'Admin' || rev.studentId === String(user?.id);
                  return (
                    <article className="review-card" key={rev.id}>
                      <div className="review-card-top">
                        <div className="user-cell">
                          <div className="avatar sm">
                            {(rev.studentName || 'S')[0].toUpperCase()}
                          </div>
                          <div>
                            <strong>
                              {rev.studentName}
                              {rev.studentId === String(user?.id) && (
                                <span className="badge badge-purple" style={{ marginLeft: 8 }}>
                                  You
                                </span>
                              )}
                            </strong>
                            <span>{formatDate(rev.updatedAt || rev.createdAt)}</span>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <StarDisplay rating={rev.rating} size={15} />
                          {canDelete && (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm icon-btn"
                              onClick={() => setDeletingItem(rev)}
                              title="Delete feedback"
                              aria-label="Delete feedback"
                            >
                              <TrashIcon size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="review-comment">{rev.comment}</p>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {deletingItem && (
        <ConfirmDialog
          title="Delete Feedback"
          message="Are you sure you want to delete this course review?"
          confirmLabel="Delete"
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => setDeletingItem(null)}
        />
      )}
    </>
  );
}

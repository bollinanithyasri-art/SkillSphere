import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import {
  BookOpenIcon,
  CheckCircleIcon,
  EyeIcon,
  EyeOffIcon,
  FileTextIcon,
  GraduationCapIcon,
  ShieldIcon,
} from '../components/Icons';

const ROLES = ['Student', 'Instructor', 'Admin'];

const ROLE_DESCRIPTIONS = {
  Student: 'Enroll in courses, read notes, practice MCQs, track your daily streak, and give feedback.',
  Instructor: 'Create & manage your courses, lessons, MCQ quizzes, study PDFs, and student progress.',
  Admin: 'Manage all users, courses, enrollments, feedback moderation, and platform settings.',
};

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, authMessage, setAuthMessage, platform } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Student');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setAuthMessage('');

    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);

    try {
      const result = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: cleanEmail, password }),
      });

      const loggedInUser = result.user;
      if (!loggedInUser || !result.token) {
        throw new Error('Authentication response was incomplete.');
      }

      if (loggedInUser.role !== role) {
        throw new Error(
          `This account is registered as "${loggedInUser.role}". Please select the "${loggedInUser.role}" role tab to sign in.`
        );
      }

      login(result.token, loggedInUser);
      navigate(`/${loggedInUser.role.toLowerCase()}`, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <section className="auth-hero">
        <div className="auth-brand-row">
          <div className="brand-mark">
            <GraduationCapIcon size={24} />
          </div>
          <span className="brand-text">{platform.project || 'SkillSphere'}</span>
        </div>

        <div className="auth-hero-content">
          <div className="auth-pill">
            <ShieldIcon size={13} />
            <span>{platform.message || 'Learn, Grow and Succeed'}</span>
          </div>
          <h1>Elevate your learning journey in one modern platform.</h1>
          <p>{platform.description}</p>

          <div className="auth-features">
            <div className="auth-feature-item">
              <div className="auth-feature-icon">
                <BookOpenIcon size={18} />
              </div>
              <div>
                <strong>Structured Courses & Lessons</strong>
                <span>Explore curated modules and track completion in real time.</span>
              </div>
            </div>
            <div className="auth-feature-item">
              <div className="auth-feature-icon">
                <FileTextIcon size={18} />
              </div>
              <div>
                <strong>Protected Learning Resources</strong>
                <span>Securely upload and download PDF, DOC, and PPT materials.</span>
              </div>
            </div>
            <div className="auth-feature-item">
              <div className="auth-feature-icon">
                <CheckCircleIcon size={18} />
              </div>
              <div>
                <strong>Role-Based Workspaces</strong>
                <span>Dedicated dashboards for Students, Instructors, and Admins.</span>
              </div>
            </div>
          </div>
        </div>

        <div className="auth-hero-footer">
          <span>Support: {platform.supportEmail || 'support@skillsphere.edu'}</span>
          <span>Powered by MongoDB Atlas & Express</span>
        </div>
      </section>

      <section className="auth-form-pane">
        <div className="auth-card">
          <div className="auth-mobile-brand">
            <div className="brand-mark sm">
              <GraduationCapIcon size={20} />
            </div>
            <span className="brand-text">{platform.project || 'SkillSphere'}</span>
          </div>

          <h2>{role} Sign In</h2>
          <p className="auth-subtitle">{ROLE_DESCRIPTIONS[role]}</p>

          {platform.announcement && (
            <div style={{ marginBottom: 16 }}>
              <Alert type="info" message={platform.announcement} />
            </div>
          )}

          {authMessage && (
            <div style={{ marginBottom: 16 }}>
              <Alert type="warning" message={authMessage} onClose={() => setAuthMessage('')} />
            </div>
          )}

          <div className="role-tabs" role="tablist" aria-label="Account role">
            {ROLES.map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={role === item}
                className={`role-tab ${role === item ? 'active' : ''}`}
                onClick={() => {
                  setRole(item);
                  setError('');
                }}
              >
                {item}
              </button>
            ))}
          </div>

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="login-email">Email Address</label>
              <input
                id="login-email"
                type="email"
                className="input"
                placeholder="you@example.com"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="login-password">Password</label>
              <div className="input-icon-wrap">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="input-action-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
                </button>
              </div>
            </div>

            {error && <Alert type="error" message={error} />}

            <button
              type="submit"
              className="btn btn-primary btn-lg btn-block"
              disabled={loading}
              style={{ marginTop: 6 }}
            >
              {loading ? 'Signing in...' : `Sign in as ${role}`}
            </button>
          </form>

          <p className="auth-footer">
            {role === 'Student' ? (
              <>
                New student? <Link to="/register">Create a student account</Link>
              </>
            ) : (
              <>
                Need an {role.toLowerCase()} account? Contact your SkillSphere Administrator.
              </>
            )}
          </p>
        </div>
      </section>
    </div>
  );
}

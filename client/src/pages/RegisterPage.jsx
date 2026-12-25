import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import {
  CheckCircleIcon,
  EyeIcon,
  EyeOffIcon,
  GraduationCapIcon,
  ShieldIcon,
} from '../components/Icons';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { platform } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const registrationClosed = platform.allowStudentRegistration === false;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    const cleanName = name.trim();
    const cleanEmail = email.trim();

    if (cleanName.length < 2 || cleanName.length > 50) {
      setError('Full name must be between 2 and 50 characters.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 8 || password.length > 72) {
      setError('Password must be between 8 and 72 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      await apiRequest('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          password,
          role: 'Student',
        }),
      });

      setSuccess('Account created successfully! Redirecting you to login...');
      setTimeout(() => navigate('/login'), 1500);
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
            <span>Student Registration</span>
          </div>
          <h1>Start building job-ready skills today.</h1>
          <p>
            Join {platform.project || 'SkillSphere'} as a student to enroll in courses,
            complete structured lessons, track progress, and download study materials.
          </p>

          <div className="auth-features">
            <div className="auth-feature-item">
              <div className="auth-feature-icon">
                <CheckCircleIcon size={18} />
              </div>
              <div>
                <strong>Free Course Enrollment</strong>
                <span>Browse the full course catalog and enroll instantly.</span>
              </div>
            </div>
            <div className="auth-feature-item">
              <div className="auth-feature-icon">
                <CheckCircleIcon size={18} />
              </div>
              <div>
                <strong>Progress Tracking</strong>
                <span>Mark lessons completed and monitor your percentage.</span>
              </div>
            </div>
            <div className="auth-feature-item">
              <div className="auth-feature-icon">
                <CheckCircleIcon size={18} />
              </div>
              <div>
                <strong>Protected Study Materials</strong>
                <span>Access instructor-uploaded PDFs, docs, and slides.</span>
              </div>
            </div>
          </div>
        </div>

        <div className="auth-hero-footer">
          <span>Instructor or Admin access? Contact an administrator.</span>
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

          <h2>Create student account</h2>
          <p className="auth-subtitle">Enter your details below to get started.</p>

          {registrationClosed ? (
            <div className="form-stack">
              <Alert
                type="warning"
                message="New student registrations are currently paused by the administrator. Please check back later."
              />
              <Link to="/login" className="btn btn-primary btn-block">
                Back to Login
              </Link>
            </div>
          ) : (
            <form className="form-stack" onSubmit={handleSubmit} noValidate>
              <div className="field">
                <label htmlFor="reg-name">Full Name</label>
                <input
                  id="reg-name"
                  type="text"
                  className="input"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="reg-email">Email Address</label>
                <input
                  id="reg-email"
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
                <label htmlFor="reg-password">Password</label>
                <div className="input-icon-wrap">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    className="input"
                    placeholder="Minimum 8 characters"
                    autoComplete="new-password"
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
                <span className="field-hint">Use 8–72 characters for a strong password.</span>
              </div>

              <div className="field">
                <label htmlFor="reg-confirm">Confirm Password</label>
                <input
                  id="reg-confirm"
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>

              {error && <Alert type="error" message={error} />}
              {success && <Alert type="success" message={success} />}

              <button
                type="submit"
                className="btn btn-primary btn-lg btn-block"
                disabled={loading || Boolean(success)}
                style={{ marginTop: 6 }}
              >
                {loading ? 'Creating account...' : 'Create Student Account'}
              </button>
            </form>
          )}

          <p className="auth-footer">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </section>
    </div>
  );
}

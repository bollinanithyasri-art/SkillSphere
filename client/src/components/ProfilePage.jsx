import { useEffect, useState } from 'react';
import { apiRequest, formatDate } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Alert from './Alert';
import { LoadingState } from './EmptyState';
import { MailIcon, ShieldIcon } from './Icons';

export default function ProfilePage() {
  const { user, platform } = useAuth();
  const [profile, setProfile] = useState(user);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest('/api/profile/me')
      .then((data) => {
        if (active && data?.user) setProfile(data.user);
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

  if (loading) return <LoadingState message="Loading profile details..." />;

  const initials = (profile?.name || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <>
      <div className="page-header">
        <div>
          <h1>My Profile</h1>
          <p>Your account information retrieved securely from SkillSphere.</p>
        </div>
      </div>

      {error && <Alert type="error" message={error} className="mb-4" />}

      <div className="panel">
        <div className="profile-card">
          <div className="avatar lg">{initials || 'U'}</div>
          <div>
            <h2 style={{ fontSize: 22, marginBottom: 6 }}>{profile?.name || 'User'}</h2>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <span className="badge badge-purple">
                <ShieldIcon size={12} /> {profile?.role}
              </span>
              <span style={{ color: 'var(--text-muted)', fontSize: 13.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <MailIcon size={14} /> {profile?.email}
              </span>
            </div>
          </div>
        </div>

        <div className="profile-details-grid">
          <div className="detail-item">
            <span>Full Name</span>
            <strong>{profile?.name || '—'}</strong>
          </div>
          <div className="detail-item">
            <span>Email Address</span>
            <strong>{profile?.email || '—'}</strong>
          </div>
          <div className="detail-item">
            <span>Account Role</span>
            <strong>{profile?.role || '—'}</strong>
          </div>
          <div className="detail-item">
            <span>Member Since</span>
            <strong>{formatDate(profile?.created_at)}</strong>
          </div>
          <div className="detail-item">
            <span>Account ID</span>
            <strong style={{ fontSize: 12.5 }}>{profile?.mongo_id || profile?.id || '—'}</strong>
          </div>
          <div className="detail-item">
            <span>Platform Support</span>
            <strong>{platform.supportEmail || 'support@skillsphere.edu'}</strong>
          </div>
        </div>
      </div>
    </>
  );
}

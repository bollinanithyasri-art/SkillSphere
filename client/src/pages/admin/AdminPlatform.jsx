import { useEffect, useState } from 'react';
import { apiRequest, formatDate } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import Alert from '../../components/Alert';
import { LoadingState } from '../../components/EmptyState';
import { SettingsIcon } from '../../components/Icons';

export default function AdminPlatform() {
  const { refreshPlatform } = useAuth();
  const [form, setForm] = useState({
    projectName: 'SkillSphere',
    tagline: 'Learn, Grow and Succeed',
    description: '',
    supportEmail: '',
    announcement: '',
    allowStudentRegistration: true,
    updatedAt: null,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest('/api/admin/platform')
      .then((data) => {
        if (active && data?.platform) setForm(data.platform);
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

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!form.projectName.trim()) {
      setError('Platform name is required.');
      return;
    }

    setSaving(true);
    try {
      const result = await apiRequest('/api/admin/platform', {
        method: 'PUT',
        body: JSON.stringify({
          projectName: form.projectName.trim(),
          tagline: form.tagline.trim(),
          description: form.description.trim(),
          supportEmail: form.supportEmail.trim(),
          announcement: form.announcement.trim(),
          allowStudentRegistration: form.allowStudentRegistration,
        }),
      });
      if (result.platform) setForm(result.platform);
      setMessage(result.message || 'Platform settings updated successfully!');
      await refreshPlatform();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingState message="Loading platform settings..." />;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Platform Information</h1>
          <p>
            Configure SkillSphere branding, announcements, support email, and student registration access.
            Changes are persisted in MongoDB Atlas.
          </p>
        </div>
        {form.updatedAt && (
          <span className="badge badge-navy">Last updated {formatDate(form.updatedAt)}</span>
        )}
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

      <div className="panel" style={{ maxWidth: 780 }}>
        <div className="panel-header">
          <h3 style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <SettingsIcon size={18} /> General Settings
          </h3>
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="form-grid-2">
            <div className="field">
              <label htmlFor="pf-name">Platform Name</label>
              <input
                id="pf-name"
                className="input"
                type="text"
                value={form.projectName}
                onChange={(e) => setForm({ ...form, projectName: e.target.value })}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="pf-email">Support Email</label>
              <input
                id="pf-email"
                className="input"
                type="email"
                value={form.supportEmail}
                onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="pf-tagline">Tagline</label>
            <input
              id="pf-tagline"
              className="input"
              type="text"
              placeholder="e.g., Learn, Grow and Succeed"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            />
          </div>

          <div className="field">
            <label htmlFor="pf-desc">Platform Description</label>
            <textarea
              id="pf-desc"
              className="textarea"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="field">
            <label htmlFor="pf-announcement">Global Announcement Banner</label>
            <input
              id="pf-announcement"
              className="input"
              type="text"
              placeholder="Leave empty to hide banner across dashboards and login page"
              value={form.announcement}
              onChange={(e) => setForm({ ...form, announcement: e.target.value })}
            />
          </div>

          <div className="switch-row">
            <div>
              <strong>Allow Student Registration</strong>
              <span>When disabled, new students cannot register from the public signup page.</span>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={Boolean(form.allowStudentRegistration)}
                onChange={(e) =>
                  setForm({ ...form, allowStudentRegistration: e.target.checked })
                }
              />
              <span className="toggle-slider" />
            </label>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 6 }}>
            <button type="submit" className="btn btn-primary btn-lg" disabled={saving}>
              {saving ? 'Saving Changes...' : 'Save Platform Settings'}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}

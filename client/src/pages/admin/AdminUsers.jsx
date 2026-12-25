import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiRequest, formatDate, getUserId } from '../../api/client';
import Alert from '../../components/Alert';
import ConfirmDialog from '../../components/ConfirmDialog';
import EmptyState, { LoadingState } from '../../components/EmptyState';
import Modal from '../../components/Modal';
import {
  EditIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  UsersIcon,
} from '../../components/Icons';

const ROLE_FILTERS = ['All', 'Student', 'Instructor', 'Admin'];

function roleBadgeClass(role) {
  if (role === 'Admin') return 'badge-navy';
  if (role === 'Instructor') return 'badge-info';
  return 'badge-purple';
}

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'Instructor',
  });
  const [createError, setCreateError] = useState('');
  const [creating, setCreating] = useState(false);

  // Edit modal
  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', role: 'Student' });
  const [editError, setEditError] = useState('');
  const [saving, setSaving] = useState(false);

  // Delete confirmation
  const [deletingUser, setDeletingUser] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadUsers = useCallback(async () => {
    try {
      const data = await apiRequest('/api/admin/users');
      setUsers(data?.users || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest('/api/admin/users')
      .then((data) => {
        if (active) setUsers(data?.users || []);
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

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchesRole = roleFilter === 'All' || u.role === roleFilter;
      const matchesSearch =
        !term ||
        u.name?.toLowerCase().includes(term) ||
        u.email?.toLowerCase().includes(term) ||
        u.role?.toLowerCase().includes(term);
      return matchesRole && matchesSearch;
    });
  }, [users, roleFilter, search]);

  async function handleCreateUser(e) {
    e.preventDefault();
    setCreateError('');

    if (createForm.name.trim().length < 2) {
      setCreateError('Name must contain at least 2 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(createForm.email.trim())) {
      setCreateError('Please enter a valid email address.');
      return;
    }
    if (createForm.password.length < 8) {
      setCreateError('Password must contain at least 8 characters.');
      return;
    }

    setCreating(true);
    try {
      const result = await apiRequest('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          name: createForm.name.trim(),
          email: createForm.email.trim(),
          password: createForm.password,
          role: createForm.role,
        }),
      });
      setMessage(result.message || 'User created successfully!');
      setCreateOpen(false);
      setCreateForm({ name: '', email: '', password: '', role: 'Instructor' });
      await loadUsers();
    } catch (err) {
      setCreateError(err.message);
    } finally {
      setCreating(false);
    }
  }

  function openEdit(user) {
    setEditingUser(user);
    setEditForm({ name: user.name || '', email: user.email || '', role: user.role || 'Student' });
    setEditError('');
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    if (!editingUser) return;
    setEditError('');
    setSaving(true);

    try {
      const id = getUserId(editingUser);
      const result = await apiRequest(`/api/admin/users/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: editForm.name.trim(),
          email: editForm.email.trim(),
          role: editForm.role,
        }),
      });
      setMessage(result.message || 'User updated successfully!');
      setEditingUser(null);
      await loadUsers();
    } catch (err) {
      setEditError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deletingUser) return;
    setDeleting(true);
    setError('');
    setMessage('');

    try {
      const id = getUserId(deletingUser);
      const result = await apiRequest(`/api/admin/users/${id}`, { method: 'DELETE' });
      setMessage(result.message || 'User deleted successfully.');
      setDeletingUser(null);
      await loadUsers();
    } catch (err) {
      setError(err.message);
      setDeletingUser(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Manage Users</h1>
          <p>View, create, update roles, and manage student, instructor, and admin accounts.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setCreateError('');
            setCreateOpen(true);
          }}
        >
          <PlusIcon size={17} /> Add User
        </button>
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

      <div className="toolbar">
        <div className="search-box">
          <SearchIcon size={17} />
          <input
            type="search"
            placeholder="Search by name, email, or role..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="filter-pills">
          {ROLE_FILTERS.map((role) => {
            const count =
              role === 'All'
                ? users.length
                : users.filter((u) => u.role === role).length;
            return (
              <button
                key={role}
                type="button"
                className={`pill-btn ${roleFilter === role ? 'active' : ''}`}
                onClick={() => setRoleFilter(role)}
              >
                {role} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading users..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<UsersIcon size={26} />}
          title="No users found"
          description="Try clearing your search or selecting another role filter."
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Joined On</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => {
                const id = getUserId(u);
                return (
                  <tr key={id}>
                    <td>
                      <div className="user-cell">
                        <div className="avatar sm">{(u.name || 'U')[0].toUpperCase()}</div>
                        <div>
                          <strong>{u.name}</strong>
                          <span>{u.email}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${roleBadgeClass(u.role)}`}>{u.role}</span>
                    </td>
                    <td>{formatDate(u.created_at)}</td>
                    <td>
                      <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm icon-btn"
                          onClick={() => openEdit(u)}
                          title="Edit user"
                          aria-label={`Edit ${u.name}`}
                        >
                          <EditIcon size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm icon-btn"
                          disabled={u.role === 'Admin'}
                          onClick={() => setDeletingUser(u)}
                          title={u.role === 'Admin' ? 'Admin accounts cannot be deleted' : 'Delete user'}
                          aria-label={`Delete ${u.name}`}
                        >
                          <TrashIcon size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {createOpen && (
        <Modal
          title="Create New User"
          onClose={() => setCreateOpen(false)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setCreateOpen(false)}
                disabled={creating}
              >
                Cancel
              </button>
              <button
                type="submit"
                form="create-user-form"
                className="btn btn-primary"
                disabled={creating}
              >
                {creating ? 'Creating...' : 'Create User'}
              </button>
            </>
          }
        >
          <form id="create-user-form" className="form-stack" onSubmit={handleCreateUser}>
            <div className="field">
              <label htmlFor="cu-name">Full Name</label>
              <input
                id="cu-name"
                className="input"
                type="text"
                value={createForm.name}
                onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="cu-email">Email Address</label>
              <input
                id="cu-email"
                className="input"
                type="email"
                value={createForm.email}
                onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                required
              />
            </div>
            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="cu-password">Password</label>
                <input
                  id="cu-password"
                  className="input"
                  type="password"
                  placeholder="Min 8 characters"
                  value={createForm.password}
                  onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="cu-role">Role</label>
                <select
                  id="cu-role"
                  className="select"
                  value={createForm.role}
                  onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })}
                >
                  <option value="Student">Student</option>
                  <option value="Instructor">Instructor</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>
            </div>
            {createError && <Alert type="error" message={createError} />}
          </form>
        </Modal>
      )}

      {editingUser && (
        <Modal
          title="Edit User Account"
          onClose={() => setEditingUser(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setEditingUser(null)}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="submit"
                form="edit-user-form"
                className="btn btn-primary"
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </>
          }
        >
          <form id="edit-user-form" className="form-stack" onSubmit={handleSaveEdit}>
            <div className="field">
              <label htmlFor="eu-name">Full Name</label>
              <input
                id="eu-name"
                className="input"
                type="text"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="eu-email">Email Address</label>
              <input
                id="eu-email"
                className="input"
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="eu-role">Role</label>
              <select
                id="eu-role"
                className="select"
                value={editForm.role}
                disabled={editingUser.role === 'Admin'}
                onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
              >
                <option value="Student">Student</option>
                <option value="Instructor">Instructor</option>
                <option value="Admin">Admin</option>
              </select>
              {editingUser.role === 'Admin' && (
                <span className="field-hint">Admin role cannot be downgraded for safety.</span>
              )}
            </div>
            {editError && <Alert type="error" message={editError} />}
          </form>
        </Modal>
      )}

      {deletingUser && (
        <ConfirmDialog
          title="Delete User"
          message={`Are you sure you want to delete "${deletingUser.name}" (${deletingUser.role})? All related student enrollments and progress will be removed.`}
          confirmLabel="Delete User"
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => setDeletingUser(null)}
        />
      )}
    </>
  );
}

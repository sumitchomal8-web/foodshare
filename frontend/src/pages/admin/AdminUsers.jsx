import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import Pagination from '../../components/Pagination';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Users } from 'lucide-react';
import { Button, EmptyState, Pill, SectionHeader, Skeleton, formInputClass } from '../../components/ui';

export default function AdminUsers() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const [actionLoading, setActionLoading] = useState(null);
  const [error, setError] = useState('');

  const fetchUsers = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const params = { page: targetPage, limit: 20 };
      if (roleFilter) params.role = roleFilter;
      if (activeFilter !== '') params.is_active = activeFilter === 'true';

      const res = await api.admin.getUsers(params);
      setUsers(res.items || []);
      setTotal(res.total ?? 0);
      setLimit(res.limit ?? 20);
      if (res.page) setPage(res.page);
    } catch (err) {
      setError(err.detail || 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers(page);
  }, [roleFilter, activeFilter, page]);

  const handleToggleStatus = async (id, currentStatus) => {
    const newStatus = !currentStatus;
    const actionLabel = newStatus ? 'Activate' : 'Deactivate';
    if (!window.confirm(`${actionLabel} this user account?`)) return;

    setActionLoading(id);
    try {
      await api.admin.setUserStatus(id, newStatus);
      showToast(`User account ${newStatus ? 'activated' : 'deactivated'} successfully`, 'info');
      await fetchUsers(page);
    } catch (err) {
      showToast(err.detail || `Failed to ${actionLabel.toLowerCase()} user`, 'error');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <SectionHeader
        as="h1"
        pill="Directory"
        title="User management"
        description="Inspect platform accounts, filter by role or status, and toggle account access."
        actions={
          <div className="flex flex-wrap gap-3">
            <select
              aria-label="Filter users by role"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              className={`${formInputClass} w-auto min-w-[140px]`}
            >
              <option value="">All roles</option>
              <option value="DONOR">Donors</option>
              <option value="NGO">NGOs</option>
              <option value="ADMIN">Admins</option>
            </select>

            <select
              aria-label="Filter users by status"
              value={activeFilter}
              onChange={(e) => {
                setActiveFilter(e.target.value);
                setPage(1);
              }}
              className={`${formInputClass} w-auto min-w-[140px]`}
            >
              <option value="">All statuses</option>
              <option value="true">Active</option>
              <option value="false">Disabled</option>
            </select>
          </div>
        }
      />

      {error && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-danger/10 border border-danger/25 text-sm text-danger font-medium"
        >
          {error}
        </div>
      )}

      {loading ? (
        <Skeleton />
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No users match your filters"
          description="Try clearing the role or active-status filter."
        />
      ) : (
        <div className="bg-surface rounded-3xl border border-line overflow-x-auto">
          <table className="min-w-full divide-y divide-line text-sm">
            <thead className="sticky top-0 bg-paper text-ink-soft font-bold text-xs uppercase tracking-wider text-left">
              <tr>
                <th className="px-6 py-4">Name / Email</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-6 py-4">City / Phone</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {users.map((u) => (
                <tr key={u.id} className="even:bg-paper/45 hover:bg-mint/20 transition">
                  <td className="px-6 py-4">
                    <div className="font-bold text-ink">{u.name}</div>
                    <div className="text-xs text-ink-soft">{u.email}</div>
                  </td>
                  <td className="px-6 py-4">
                    <Pill
                      variant={
                        u.role === 'ADMIN'
                          ? 'dark'
                          : u.role === 'NGO'
                          ? 'mint'
                          : 'neutral'
                      }
                    >
                      {u.role}
                    </Pill>
                  </td>
                  <td className="px-6 py-4 text-xs text-ink-soft">
                    <div className="font-medium text-ink">{u.address?.city || 'N/A'}</div>
                    <div>{u.phone}</div>
                  </td>
                  <td className="px-6 py-4">
                    <Pill variant={u.is_active ? 'mint' : 'danger'}>
                      {u.is_active ? 'Active' : 'Disabled'}
                    </Pill>
                  </td>
                  <td className="px-6 py-4 text-right">
                    {u.id === currentUser?.id ? (
                      <Pill variant="neutral">Current admin</Pill>
                    ) : (
                      <Button
                        variant={u.is_active ? 'danger' : 'secondary'}
                        size="md"
                        onClick={() => handleToggleStatus(u.id, u.is_active)}
                        loading={actionLoading === u.id}
                      >
                        {actionLoading === u.id
                          ? 'Updating...'
                          : u.is_active
                          ? 'Deactivate'
                          : 'Activate'}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && (
        <Pagination
          page={page}
          limit={limit}
          total={total}
          onPageChange={setPage}
          disabled={loading}
        />
      )}
    </div>
  );
}

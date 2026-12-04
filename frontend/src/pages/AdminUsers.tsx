
import { useState } from 'react';
import { useAdminUsers, useSuspendUser, useUnsuspendUser } from '../hooks/useAdmin';

type AdminUser = {
  id: string;
  username: string;
  email: string;
  displayName?: string | null;
  isAdmin: boolean;
  isSuspended: boolean;
  suspendedReason?: string | null;
  createdAt: string;
  profile?: {
    avatarUrl?: string | null;
  } | null;
  _count?: {
    matchesAsUser1?: number;
    matchesAsUser2?: number;
  };
};

export default function AdminUsers() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const limit = 20;

  const { data, isLoading } = useAdminUsers({ page, limit, search, status: statusFilter });
  const suspendUser = useSuspendUser();
  const unsuspendUser = useUnsuspendUser();

  const users: AdminUser[] = data?.users || [];
  const totalPages = data?.totalPages || 1;
  const totalUsers = data?.total || 0;

  const handleSuspend = async (userId: string, isSuspended: boolean) => {
    if (isSuspended) {
      const reason = prompt('Reason for suspension (optional):');
      if (reason === null) return;
      await suspendUser.mutateAsync({ userId, reason: reason || 'Admin action' });
    } else {
      await unsuspendUser.mutateAsync(userId);
    }
  };

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString();

  const getInitials = (user: AdminUser) => {
    const name = user.displayName?.trim() || user.username;
    return name.charAt(0).toUpperCase();
  };

  if (isLoading && page === 1) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse-soft text-valentine-600 text-lg">
          Loading users...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-valentine-900 dark:text-valentine-100">
            Manage Users
          </h1>
          <p className="text-valentine-600 dark:text-valentine-400 mt-1">
            {totalUsers} total users
          </p>
        </div>

        <div className="flex gap-3">
          <input
            type="search"
            placeholder="Search username or email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="input w-64"
          />

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | 'active' | 'suspended');
              setPage(1);
            }}
            className="input w-40"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-valentine-50 dark:bg-valentine-900/50 border-b border-valentine-200 dark:border-valentine-800">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-valentine-600 dark:text-valentine-400 uppercase tracking-wider">User</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-valentine-600 dark:text-valentine-400 uppercase tracking-wider">Email</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-valentine-600 dark:text-valentine-400 uppercase tracking-wider">Role</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-valentine-600 dark:text-valentine-400 uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-valentine-600 dark:text-valentine-400 uppercase tracking-wider">Matches</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-valentine-600 dark:text-valentine-400 uppercase tracking-wider">Joined</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-valentine-600 dark:text-valentine-400 uppercase tracking-wider w-32">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-valentine-200 dark:divide-valentine-800">
              {users.map((user) => {
                const matchCount =
                  (user._count?.matchesAsUser1 || 0) +
                  (user._count?.matchesAsUser2 || 0);

                return (
                  <tr key={user.id} className="hover:bg-valentine-50 dark:hover:bg-valentine-900/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {user.profile?.avatarUrl ? (
                          <img
                            src={user.profile.avatarUrl}
                            alt={`${user.username}'s profile`}
                            className="w-10 h-10 rounded-full object-cover border border-valentine-200 dark:border-valentine-700"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-valentine-100 dark:bg-valentine-800 flex items-center justify-center text-valentine-600 dark:text-valentine-400 font-bold">
                            {getInitials(user)}
                          </div>
                        )}

                        <div>
                          <p className="font-medium text-valentine-900 dark:text-valentine-100">
                            @{user.username}
                          </p>
                          {user.displayName && (
                            <p className="text-xs text-valentine-500 dark:text-valentine-400">
                              {user.displayName}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3 text-valentine-600 dark:text-valentine-400">
                      {user.email}
                    </td>

                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        user.isAdmin
                          ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400'
                          : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-400'
                      }`}>
                        {user.isAdmin ? 'Admin' : 'User'}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        user.isSuspended
                          ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                          : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                      }`}>
                        {user.isSuspended ? 'Suspended' : 'Active'}
                      </span>

                      {user.isSuspended && user.suspendedReason && (
                        <p className="text-xs text-valentine-500 dark:text-valentine-400 mt-1">
                          {user.suspendedReason}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3 text-valentine-600 dark:text-valentine-400">
                      {matchCount}
                    </td>

                    <td className="px-4 py-3 text-valentine-600 dark:text-valentine-400">
                      {formatDate(user.createdAt)}
                    </td>

                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleSuspend(user.id, !user.isSuspended)}
                        disabled={suspendUser.isPending || unsuspendUser.isPending}
                        className={`btn btn-sm ${
                          user.isSuspended
                            ? 'btn-primary'
                            : 'btn-ghost text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20'
                        }`}
                      >
                        {suspendUser.isPending || unsuspendUser.isPending
                          ? '...'
                          : user.isSuspended
                            ? 'Unsuspend'
                            : 'Suspend'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-valentine-200 dark:border-valentine-800 flex items-center justify-between">
            <p className="text-sm text-valentine-600 dark:text-valentine-400">
              Page {page} of {totalPages}
            </p>

            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn btn-outline btn-sm"
              >
                Previous
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="btn btn-outline btn-sm"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {users.length === 0 && !isLoading && (
        <div className="card p-12 text-center">
          <svg className="w-16 h-16 mx-auto mb-4 text-valentine-300 dark:text-valentine-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          <p className="text-valentine-600 dark:text-valentine-400">
            No users found
          </p>
        </div>
      )}
    </div>
  );
}

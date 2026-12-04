import { Link } from 'react-router-dom';
import { useAdminStats, useAdminSettings, useRunMatching } from '../hooks/useAdmin';

export default function AdminDashboard() {
  const { data: stats, isLoading: statsLoading } = useAdminStats();
  const { data: settings } = useAdminSettings();
  const runMatching = useRunMatching();

  const handleRunMatching = async () => {
    if (confirm('This will run the random matching algorithm for all unmatched users. Continue?')) {
      await runMatching.mutateAsync();
    }
  };

  if (statsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse-soft text-valentine-600 text-lg">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-display font-bold text-valentine-900 dark:text-valentine-100">Admin Dashboard</h1>
        <p className="text-valentine-600 dark:text-valentine-400 mt-1">Event overview and controls</p>
      </div>

      {/* Stats Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Users"
          value={stats?.totalUsers || 0}
          Icon={UsersIcon}
          color="valentine"
        />
        <StatCard
          title="Active Matches"
          value={stats?.activeMatches || 0}
          Icon={HeartIcon}
          color="rose"
        />
       <StatCard
  title="Pending Matches"
  value={stats?.pendingMatches || 0}
  Icon={MessageIcon}
  color="amber"
/>
        <StatCard
          title="Messages (24h)"
          value={stats?.messagesLast24h || 0}
          Icon={ChatIcon}
          color="emerald"
        />
      </div>

      {/* Matching Controls */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-valentine-900 dark:text-valentine-100 mb-4 flex items-center gap-2">
          <HeartIcon className="w-5 h-5 text-valentine-600" />
          Matching Controls
        </h2>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="text-valentine-600 dark:text-valentine-400">
              Run the random matching algorithm to pair unmatched users.
              {settings?.matchingEnabled ? '' : ' Matching is currently disabled.'}
            </p>
            <p className="text-sm text-valentine-500 dark:text-valentine-400 mt-1">
              Max matches per user: {settings?.maxMatchesPerUser || 1}
            </p>
          </div>
          <button
            onClick={handleRunMatching}
            disabled={runMatching.isPending || !settings?.matchingEnabled}
            className="btn btn-primary"
          >
            {runMatching.isPending ? 'Running...' : 'Run Matching'}
          </button>
        </div>
      </div>

      {/* Quick Links */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link to="/admin/users" className="card p-6 hover:shadow-lg transition-shadow group">
          <UsersIcon className="w-10 h-10 text-valentine-600 group-hover:text-valentine-700 transition-colors" />
          <h3 className="mt-3 font-semibold text-valentine-900 dark:text-valentine-100">Manage Users</h3>
          <p className="mt-1 text-sm text-valentine-500 dark:text-valentine-400">
            View, search, suspend users
          </p>
        </Link>

        <Link to="/admin/matches" className="card p-6 hover:shadow-lg transition-shadow group">
          <HeartIcon className="w-10 h-10 text-rose-600 group-hover:text-rose-700 transition-colors" />
          <h3 className="mt-3 font-semibold text-valentine-900 dark:text-valentine-100">View Matches</h3>
          <p className="mt-1 text-sm text-valentine-500 dark:text-valentine-400">
            Monitor and end matches
          </p>
        </Link>

        <Link to="/admin/reports" className="card p-6 hover:shadow-lg transition-shadow group">
          <FlagIcon className="w-10 h-10 text-red-600 group-hover:text-red-700 transition-colors" />
          <h3 className="mt-3 font-semibold text-valentine-900 dark:text-valentine-100">Reports</h3>
          <p className="mt-1 text-sm text-valentine-500 dark:text-valentine-400">
            {stats?.pendingReports || 0} pending review
          </p>
        </Link>

        <Link to="/admin/settings" className="card p-6 hover:shadow-lg transition-shadow group">
          <CogIcon className="w-10 h-10 text-valentine-600 group-hover:text-valentine-700 transition-colors" />
          <h3 className="mt-3 font-semibold text-valentine-900 dark:text-valentine-100">Settings</h3>
          <p className="mt-1 text-sm text-valentine-500 dark:text-valentine-400">
            Event configuration
          </p>
        </Link>
      </div>
    </div>
  );
}

// Stat Card Component
function StatCard({ title, value, Icon, color }: { title: string; value: number; Icon: React.FC<{ className?: string }>; color: string }) {
  const colors = {
    valentine: 'bg-valentine-100 dark:bg-valentine-900/50 text-valentine-600 dark:text-valentine-400 border-valentine-200 dark:border-valentine-800',
    rose: 'bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800',
    amber: 'bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800',
    emerald: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800',
  };

  return (
    <div className={`card p-6 border ${colors[color as keyof typeof colors] || colors.valentine}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-valentine-600 dark:text-valentine-400">{title}</p>
          <p className="text-3xl font-bold text-valentine-900 dark:text-valentine-100 mt-1">{value}</p>
        </div>
        <Icon className="w-12 h-12 opacity-50" />
      </div>
    </div>
  );
}

// Icons
function UsersIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
    </svg>
  );
}

function HeartIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
    </svg>
  );
}

function MessageIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
    </svg>
  );
}

function ChatIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
    </svg>
  );
}

function FlagIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  );
}

function CogIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}
import { useEffect, useState } from 'react';
import { useAdminSettings, useUpdateAdminSettings } from '../hooks/useAdmin';

export default function AdminSettings() {
  const { data: settings, isLoading } = useAdminSettings();
  const updateSettings = useUpdateAdminSettings();
  const [saved, setSaved] = useState(false);

  const [formData, setFormData] = useState({
    registrationOpen: true,
    matchingEnabled: false,
    maxMatchesPerUser: 1,
    chatRequestExpiry: 24,
  });

  // Update form when settings load
  useEffect(() => {
    if (settings) {
      setFormData({
        registrationOpen: settings.registrationOpen,
        matchingEnabled: settings.matchingEnabled,
        maxMatchesPerUser: settings.maxMatchesPerUser,
        chatRequestExpiry: settings.chatRequestExpiry,
      });
    }
  }, [settings]);

  const handleChange = (field: string, value: boolean | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateSettings.mutateAsync(formData);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      console.error('Failed to update settings:', err);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse-soft text-valentine-600 text-lg">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-display font-bold text-valentine-900 dark:text-valentine-100">Event Settings</h1>
        <p className="text-valentine-600 dark:text-valentine-400 mt-1">Configure the Valentine's matching event</p>
      </div>

      {saved && (
        <div className="fixed top-4 right-4 z-50 animate-slide-in-right bg-green-600 text-white px-4 py-3 rounded-lg shadow-lg">
          Settings saved!
        </div>
      )}

      {/* Settings Form */}
      <form onSubmit={handleSubmit} className="card p-6 space-y-6">
        {/* Registration Toggle */}
        <div className="flex items-center justify-between p-4 bg-valentine-50 dark:bg-valentine-900/50 rounded-xl">
          <div>
            <h3 className="font-medium text-valentine-900 dark:text-valentine-100">Registration Open</h3>
            <p className="text-sm text-valentine-600 dark:text-valentine-400">Allow new users to register for the event</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={formData.registrationOpen}
              onChange={(e) => handleChange('registrationOpen', e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-valentine-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-valentine-300 dark:peer-focus:ring-valentine-800 rounded-full peer dark:bg-valentine-700 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-valentine-600 peer-checked:bg-valentine-600"></div>
          </label>
        </div>

        {/* Matching Toggle */}
        <div className="flex items-center justify-between p-4 bg-valentine-50 dark:bg-valentine-900/50 rounded-xl">
          <div>
            <h3 className="font-medium text-valentine-900 dark:text-valentine-100">Matching Enabled</h3>
            <p className="text-sm text-valentine-600 dark:text-valentine-400">Allow the matching algorithm to be run</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={formData.matchingEnabled}
              onChange={(e) => handleChange('matchingEnabled', e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-valentine-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-valentine-300 dark:peer-focus:ring-valentine-800 rounded-full peer dark:bg-valentine-700 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-valentine-600 peer-checked:bg-valentine-600"></div>
          </label>
        </div>

        {/* Max Matches Per User */}
        <div className="p-4 bg-valentine-50 dark:bg-valentine-900/50 rounded-xl">
          <label htmlFor="maxMatchesPerUser" className="block">
            <h3 className="font-medium text-valentine-900 dark:text-valentine-100">Max Matches Per User</h3>
            <p className="text-sm text-valentine-600 dark:text-valentine-400">How many matches each user can have (1-5)</p>
          </label>
          <input
            id="maxMatchesPerUser"
            type="number"
            min="1"
            max="5"
            value={formData.maxMatchesPerUser}
            onChange={(e) => handleChange('maxMatchesPerUser', parseInt(e.target.value) || 1)}
            className="input mt-2 w-24"
          />
        </div>

        {/* Chat Request Expiry */}
        <div className="p-4 bg-valentine-50 dark:bg-valentine-900/50 rounded-xl">
          <label htmlFor="chatRequestExpiry" className="block">
            <h3 className="font-medium text-valentine-900 dark:text-valentine-100">Chat Request Expiry (hours)</h3>
            <p className="text-sm text-valentine-600 dark:text-valentine-400">Time before a chat request expires (1-168 hours / 1 week)</p>
          </label>
          <input
            id="chatRequestExpiry"
            type="number"
            min="1"
            max="168"
            value={formData.chatRequestExpiry}
            onChange={(e) => handleChange('chatRequestExpiry', parseInt(e.target.value) || 24)}
            className="input mt-2 w-24"
          />
        </div>

        {/* Danger Zone */}
        <div className="border-t border-valentine-200 dark:border-valentine-800 pt-6">
          <h3 className="font-medium text-valentine-900 dark:text-valentine-100 mb-4 flex items-center gap-2">
            <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            Danger Zone
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
              <div>
                <h4 className="font-medium text-red-700 dark:text-red-400">Reset All Matches</h4>
                <p className="text-sm text-red-600 dark:text-red-400">Clear all existing matches. Users will need to be re-matched.</p>
              </div>
              <button
                type="button"
                className="btn btn-sm bg-red-600 hover:bg-red-700 text-white"
                onClick={() => {
                  if (confirm('This will delete ALL matches. This cannot be undone. Continue?')) {
                    alert('This would call the admin reset matching endpoint');
                  }
                }}
              >
                Reset Matches
              </button>
            </div>

            <div className="flex items-center justify-between p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
              <div>
                <h4 className="font-medium text-red-700 dark:text-red-400">Close Event</h4>
                <p className="text-sm text-red-600 dark:text-red-400">Disable registration and matching. End all active chats.</p>
              </div>
              <button
                type="button"
                className="btn btn-sm bg-red-600 hover:bg-red-700 text-white"
                onClick={() => {
                  if (confirm('This will end the event for all users. Continue?')) {
                    alert('This would call the admin close event endpoint');
                  }
                }}
              >
                Close Event
              </button>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-4 border-t border-valentine-200 dark:border-valentine-800">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={updateSettings.isPending}
          >
            {updateSettings.isPending ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
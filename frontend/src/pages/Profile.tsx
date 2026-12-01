
import { useEffect, useState } from 'react';
import { useProfile, useUpdateProfile } from '../hooks/useProfile';
import { useCurrentUser } from '../hooks/useAuth';
import { useAuthStore } from '../store/authStore';

const INTEREST_OPTIONS = [
  'Reading', 'Gaming', 'Cooking', 'Travel', 'Music', 'Movies',
  'Hiking', 'Photography', 'Art', 'Dancing', 'Sports', 'Coding',
  'Writing', 'Gardening', 'Yoga', 'Meditation', 'Board Games',
  'Puzzles', 'Coffee', 'Wine Tasting', 'Comedy', 'Theater',
  'Fashion', 'DIY Crafts', 'Astronomy', 'History', 'Science',
  'Languages', 'Volunteering', 'Pets', 'Fitness'
];

export default function Profile() {
  const { user } = useCurrentUser();
  const { user: storeUser } = useAuthStore();
  const currentUser = user || storeUser;

  const { data: profile, isLoading, isError } = useProfile();
  const updateProfile = useUpdateProfile();

  const [bio, setBio] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [saved, setSaved] = useState(false);

  // Load profile data after rendering, not during rendering.
  useEffect(() => {
    if (profile && !isEditing) {
      setBio(profile.bio || '');
      setInterests(
        Array.isArray(profile.interests) ? profile.interests : []
      );
      setAvatarUrl(profile.avatarUrl || '');
    }
  }, [profile, isEditing]);

  const toggleInterest = (interest: string) => {
    setInterests((previous) =>
      previous.includes(interest)
        ? previous.filter((item) => item !== interest)
        : [...previous, interest]
    );
  };

  const handleCancel = () => {
    setBio(profile?.bio || '');
    setInterests(
      Array.isArray(profile?.interests) ? profile.interests : []
    );
    setAvatarUrl(profile?.avatarUrl || '');
    setIsEditing(false);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    try {
      await updateProfile.mutateAsync({
        bio,
        interests,
        avatarUrl
      });

      setSaved(true);
      setIsEditing(false);

      window.setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error('Failed to update profile:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse-soft text-valentine-600 text-lg">
          Loading profile...
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="card p-6 text-center">
        <h2 className="text-lg font-semibold text-valentine-900 dark:text-valentine-100">
          Could not load your profile
        </h2>
        <p className="mt-2 text-valentine-600 dark:text-valentine-400">
          Please refresh the page and try again.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="btn btn-primary mt-4"
        >
          Refresh Page
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8">

      {/* Profile Header */}
      <div className="card p-6 text-center">
        <div className="relative inline-block mb-4">
          <div className="w-32 h-32 mx-auto rounded-full bg-valentine-100 dark:bg-valentine-800 flex items-center justify-center text-4xl font-bold text-valentine-600 dark:text-valentine-400 border-4 border-valentine-200 dark:border-valentine-700 overflow-hidden">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt="Profile avatar"
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              currentUser?.username?.charAt(0).toUpperCase() || '?'
            )}
          </div>

          {isEditing && (
            <label className="absolute bottom-0 right-0 bg-valentine-600 text-white p-2 rounded-full cursor-pointer hover:bg-valentine-700 transition-colors">
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];

                  if (file) {
                    const reader = new FileReader();

                    reader.onload = (result) => {
                      if (typeof result.target?.result === 'string') {
                        setAvatarUrl(result.target.result);
                      }
                    };

                    reader.readAsDataURL(file);
                  }
                }}
              />

              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </label>
          )}
        </div>

        <h1 className="text-2xl font-display font-bold text-valentine-900 dark:text-valentine-100">
          @{currentUser?.username}
        </h1>

        <p className="text-valentine-600 dark:text-valentine-400 mt-1">
          {currentUser?.isAdmin ? 'Administrator' : 'Participant'}
        </p>

        {saved && (
          <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full text-sm animate-slide-up">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            Profile saved!
          </div>
        )}
      </div>

      {/* Profile Form */}
      <form onSubmit={handleSubmit} className="card p-6 space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h2 className="text-lg font-semibold text-valentine-900 dark:text-valentine-100">
            About You
          </h2>

          {!isEditing ? (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="btn btn-outline btn-sm"
            >
              Edit Profile
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCancel}
                className="btn btn-ghost btn-sm"
              >
                Cancel
              </button>

              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={updateProfile.isPending}
              >
                {updateProfile.isPending ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          )}
        </div>

        {/* Bio */}
        <div>
          <label htmlFor="bio" className="label">
            Bio
          </label>

          <textarea
            id="bio"
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            className="input min-h-[120px] resize-y"
            placeholder="Tell others about yourself (anonymous)..."
            maxLength={500}
            disabled={!isEditing}
            rows={4}
          />

          <p className="mt-1 text-xs text-valentine-500 dark:text-valentine-400 text-right">
            {bio.length}/500
          </p>
        </div>

        {/* Interests */}
        <div>
          <label className="label">Interests</label>

          <div className="flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((interest) => (
              <button
                key={interest}
                type="button"
                onClick={() => toggleInterest(interest)}
                disabled={!isEditing}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                  interests.includes(interest)
                    ? 'bg-valentine-600 text-white'
                    : 'bg-valentine-100 dark:bg-valentine-800 text-valentine-700 dark:text-valentine-300 hover:bg-valentine-200 dark:hover:bg-valentine-700'
                } ${!isEditing ? 'opacity-60 cursor-not-allowed' : ''}`}
              >
                {interest}
              </button>
            ))}
          </div>

          <p className="mt-1 text-xs text-valentine-500 dark:text-valentine-400">
            {interests.length} selected
            {isEditing ? ' (click to add/remove)' : ''}
          </p>
        </div>

        {/* Avatar URL */}
        <div>
          <label htmlFor="avatarUrl" className="label">
            Avatar URL (optional)
          </label>

          <input
            id="avatarUrl"
            type="url"
            value={avatarUrl}
            onChange={(event) => setAvatarUrl(event.target.value)}
            className="input"
            placeholder="https://example.com/avatar.png"
            disabled={!isEditing}
          />

          <p className="mt-1 text-xs text-valentine-500 dark:text-valentine-400">
            Link to an avatar image. Not your real photo!
          </p>
        </div>
      </form>

      {/* Privacy Notice */}
      <div className="card p-6 bg-valentine-50 dark:bg-valentine-900/50 border-valentine-200 dark:border-valentine-800">
        <h3 className="font-semibold text-valentine-900 dark:text-valentine-100 mb-2 flex items-center gap-2">
          <svg className="w-5 h-5 text-valentine-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
          Privacy Reminder
        </h3>

        <ul className="text-sm text-valentine-600 dark:text-valentine-400 space-y-1 list-disc list-inside">
          <li>Your username, bio, interests, and avatar are visible to your match</li>
          <li>Your real name and email are <strong>never</strong> shared</li>
          <li>Identity reveal requires <strong>mutual consent</strong> from both parties</li>
          <li>You can block or report users at any time</li>
        </ul>
      </div>
    </div>
  );
}

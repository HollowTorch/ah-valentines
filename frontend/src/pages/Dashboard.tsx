
import { Link } from 'react-router-dom';
import { useCurrentUser, useMatchedUsers } from '../hooks/useAuth';
import {
  useMatches,
  useRequestChat,
  useRespondToMatch,
  useNotifications,
  useUnreadNotificationCount,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
  useRespondToChatRequest,
} from '../hooks/useMatches';
import { useChatRequests } from '../hooks/useChat';

type MatchUser = {
  id: string;
  username: string;
  profile: { avatarUrl: string | null } | null;
};

type Match = {
  id: string;
  user1Id: string;
  user2Id: string;
  user1Accepted: boolean;
  user2Accepted: boolean;
  status: string;
  user1: MatchUser;
  user2: MatchUser;
};

type ChatRequest = {
  id: string;
  fromUserId: string;
  toUserId: string;
  status: string;
  matchId: string;
  fromUser: { username: string };
  toUser: { username: string };
};

type Notification = {
  id: string;
  title: string;
  message: string;
  type: string;
  matchId: string | null;
  isRead: boolean;
  createdAt: string;
};

export default function Dashboard() {
  const { user } = useCurrentUser();
  const { isLoading: matchesLoading } = useMatchedUsers();

  const { data: matchStatus } = useMatches();
  const { data: chatRequestsData, refetch: refetchRequests } = useChatRequests();

  const requestChat = useRequestChat();
  const respondToMatch = useRespondToMatch();
  const respondToChatRequest = useRespondToChatRequest();

  const { data: notificationsData } = useNotifications();
  const { data: unreadData } = useUnreadNotificationCount();
  const markNotificationRead = useMarkNotificationRead();
  const markAllNotificationsRead = useMarkAllNotificationsRead();

  const myMatch: Match | null = matchStatus?.match ?? null;

  const notifications: Notification[] = Array.isArray(
    notificationsData?.notifications
  )
    ? notificationsData.notifications
    : [];

  const unreadCount: number = unreadData?.count ?? 0;

  const chatRequests: ChatRequest[] = Array.isArray(chatRequestsData)
    ? chatRequestsData
    : Array.isArray(chatRequestsData?.requests)
      ? chatRequestsData.requests
      : Array.isArray(chatRequestsData?.chatRequests)
        ? chatRequestsData.chatRequests
        : [];

  const sentRequests = chatRequests.filter(
    (request) => request.fromUserId === user?.id
  );

  const receivedRequests = chatRequests.filter(
    (request) =>
      request.toUserId === user?.id && request.status === 'PENDING'
  );

  const getMatchPartner = (match: Match): MatchUser => {
    return match.user1Id === user?.id ? match.user2 : match.user1;
  };

  const hasAcceptedMatch = myMatch
    ? myMatch.user1Id === user?.id
      ? myMatch.user1Accepted
      : myMatch.user2Accepted
    : false;

  const partnerAcceptedMatch = myMatch
    ? myMatch.user1Id === user?.id
      ? myMatch.user2Accepted
      : myMatch.user1Accepted
    : false;

  const handleRequestChat = async (matchId: string) => {
    try {
      await requestChat.mutateAsync(matchId);
      await refetchRequests();
    } catch (error) {
      console.error('Failed to request chat:', error);
    }
  };

  const handleMatchResponse = async (accept: boolean) => {
    if (!myMatch) return;

    try {
      await respondToMatch.mutateAsync({
        matchId: myMatch.id,
        accept,
      });
    } catch (error) {
      console.error('Failed to respond to match:', error);
    }
  };

  const handleChatRequestResponse = async (
    requestId: string,
    accept: boolean
  ) => {
    try {
      await respondToChatRequest.mutateAsync({
        requestId,
        accept,
      });
      await refetchRequests();
    } catch (error) {
      console.error('Failed to respond to chat request:', error);
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    if (notification.isRead) return;

    try {
      await markNotificationRead.mutateAsync(notification.id);
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead.mutateAsync();
    } catch (error) {
      console.error('Failed to mark notifications as read:', error);
    }
  };

  const renderAvatar = (
    profile: { avatarUrl: string | null } | null,
    username: string,
    size = 'w-20 h-20'
  ) => {
    if (profile?.avatarUrl) {
      return (
        <img
          src={profile.avatarUrl}
          alt={`${username}'s profile`}
          className={`${size} rounded-full object-cover`}
        />
      );
    }

    return (
      <div
        className={`${size} rounded-full bg-valentine-100 dark:bg-valentine-800 flex items-center justify-center text-2xl font-bold text-valentine-600 dark:text-valentine-400`}
      >
        {username.charAt(0).toUpperCase()}
      </div>
    );
  };

  if (matchesLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse-soft text-valentine-600 text-lg">
          Loading your dashboard...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="text-center">
        <h1 className="text-3xl font-display font-bold text-valentine-900 dark:text-valentine-100">
          Welcome,{' '}
          <span className="text-valentine-600 dark:text-valentine-400">
            @{user?.username}
          </span>
        </h1>

        <p className="text-valentine-600 dark:text-valentine-400 mt-2">
          {myMatch
            ? 'Check your match and respond to your requests.'
            : 'Waiting for the next matching round...'}
        </p>
      </div>

      {/* Notifications */}
      <div className="card p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="text-lg font-semibold text-valentine-900 dark:text-valentine-100 flex items-center gap-2">
            Notifications
            {unreadCount > 0 && (
              <span className="px-2 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300">
                {unreadCount} unread
              </span>
            )}
          </h2>

          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              disabled={markAllNotificationsRead.isPending}
              className="text-sm text-valentine-600 hover:text-valentine-800 dark:text-valentine-400"
            >
              {markAllNotificationsRead.isPending
                ? 'Marking...'
                : 'Mark all as read'}
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <p className="text-sm text-valentine-500 dark:text-valentine-400">
            You don't have any notifications yet.
          </p>
        ) : (
          <div className="space-y-3">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`p-4 rounded-xl border ${
                  notification.isRead
                    ? 'border-valentine-100 dark:border-valentine-800 bg-white dark:bg-valentine-950/30'
                    : 'border-valentine-300 dark:border-valentine-700 bg-valentine-50 dark:bg-valentine-900/50'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <p className="font-semibold text-valentine-900 dark:text-valentine-100">
                      {notification.title}
                    </p>
                    <p className="text-sm text-valentine-600 dark:text-valentine-400 mt-1">
                      {notification.message}
                    </p>
                    <p className="text-xs text-valentine-400 mt-2">
                      {new Date(notification.createdAt).toLocaleString()}
                    </p>
                  </div>

                  {!notification.isRead && (
                    <button
                      onClick={() => handleNotificationClick(notification)}
                      disabled={markNotificationRead.isPending}
                      className="text-xs font-medium text-valentine-600 dark:text-valentine-400 hover:underline"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Match Status */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-valentine-900 dark:text-valentine-100 mb-4">
          Your Match
        </h2>

        {myMatch ? (
          <div className="flex flex-col sm:flex-row items-center gap-6 p-4 bg-valentine-50 dark:bg-valentine-900/50 rounded-xl">
            {renderAvatar(
              getMatchPartner(myMatch).profile,
              getMatchPartner(myMatch).username
            )}

            <div className="flex-1 text-center sm:text-left">
              <h3 className="text-xl font-semibold text-valentine-900 dark:text-valentine-100">
                @{getMatchPartner(myMatch).username}
              </h3>

              {myMatch.status === 'ACTIVE' ? (
                <p className="text-green-700 dark:text-green-400 mt-1">
                  Both of you accepted. Your match is confirmed!
                </p>
              ) : myMatch.status === 'PENDING' ? (
                <p className="text-valentine-600 dark:text-valentine-400 mt-1">
                  {hasAcceptedMatch && partnerAcceptedMatch
                    ? 'Both accepted. Your match is being confirmed...'
                    : hasAcceptedMatch
                      ? `You accepted. Waiting for @${getMatchPartner(myMatch).username} to respond.`
                      : partnerAcceptedMatch
                        ? `@${getMatchPartner(myMatch).username} accepted. Your response is needed.`
                        : 'You have a new match! Review the profile and accept or decline.'}
                </p>
              ) : (
                <p className="text-valentine-600 dark:text-valentine-400 mt-1">
                  This match has ended.
                </p>
              )}

              <div className="mt-3 flex flex-wrap justify-center sm:justify-start gap-2">
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                    myMatch.status === 'ACTIVE'
                      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                      : myMatch.status === 'PENDING'
                        ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
                        : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                  }`}
                >
                  {myMatch.status}
                </span>

                {myMatch.status === 'PENDING' && (
                  <span className="text-xs text-valentine-500 dark:text-valentine-400 py-1">
                    You: {hasAcceptedMatch ? 'Accepted' : 'Not yet accepted'}
                    {' · '}
                    Partner: {partnerAcceptedMatch ? 'Accepted' : 'Not yet accepted'}
                  </span>
                )}
              </div>
            </div>

            {myMatch.status === 'PENDING' && !hasAcceptedMatch && (
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  onClick={() => handleMatchResponse(true)}
                  disabled={respondToMatch.isPending}
                  className="btn btn-primary"
                >
                  {respondToMatch.isPending ? 'Please wait...' : 'Accept Match'}
                </button>

                <button
                  onClick={() => handleMatchResponse(false)}
                  disabled={respondToMatch.isPending}
                  className="btn btn-outline"
                >
                  Decline
                </button>
              </div>
            )}

            {myMatch.status === 'ACTIVE' &&
              sentRequests.length === 0 &&
              receivedRequests.length === 0 && (
                <button
                  onClick={() => handleRequestChat(myMatch.id)}
                  disabled={requestChat.isPending}
                  className="btn btn-primary"
                >
                  {requestChat.isPending ? 'Requesting...' : 'Request Chat'}
                </button>
              )}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-valentine-100 dark:bg-valentine-800 flex items-center justify-center">
              <svg className="w-12 h-12 text-valentine-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
            </div>

            <h3 className="text-lg font-medium text-valentine-900 dark:text-valentine-100 mb-2">
              No match yet
            </h3>

            <p className="text-valentine-600 dark:text-valentine-400 mb-4">
              Admins will run the matching algorithm. Check back soon!
            </p>

            <Link to="/profile" className="btn btn-outline">
              Complete Your Profile
            </Link>
          </div>
        )}
      </div>

      {/* Sent Chat Requests */}
      {sentRequests.length > 0 && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-valentine-900 dark:text-valentine-100 mb-4">
            Sent Chat Requests
          </h2>

          <div className="space-y-3">
            {sentRequests.map((request) => (
              <div
                key={request.id}
                className="flex items-center justify-between p-4 bg-valentine-50 dark:bg-valentine-900/50 rounded-xl"
              >
                <div>
                  <p className="font-medium text-valentine-900 dark:text-valentine-100">
                    @{request.toUser.username}
                  </p>
                  <p className="text-sm text-valentine-500 dark:text-valentine-400">
                    {request.status === 'PENDING'
                      ? 'Waiting for response...'
                      : request.status === 'ACCEPTED'
                        ? 'Accepted - Start chatting!'
                        : 'Declined'}
                  </p>
                </div>

                <span className="text-xs font-medium">{request.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Received Chat Requests */}
      {receivedRequests.length > 0 && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-valentine-900 dark:text-valentine-100 mb-4">
            Incoming Chat Requests
          </h2>

          <div className="space-y-3">
            {receivedRequests.map((request) => (
              <div
                key={request.id}
                className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-valentine-50 dark:bg-valentine-900/50 rounded-xl"
              >
                <div>
                  <p className="font-medium text-valentine-900 dark:text-valentine-100">
                    @{request.fromUser.username}
                  </p>
                  <p className="text-sm text-valentine-500 dark:text-valentine-400">
                    Wants to chat with you
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleChatRequestResponse(request.id, true)}
                    disabled={respondToChatRequest.isPending}
                    className="btn btn-primary btn-sm"
                  >
                    Accept
                  </button>

                  <button
                    onClick={() => handleChatRequestResponse(request.id, false)}
                    disabled={respondToChatRequest.isPending}
                    className="btn btn-outline btn-sm"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active Conversations */}
      {sentRequests.some((request) => request.status === 'ACCEPTED') && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-valentine-900 dark:text-valentine-100 mb-4">
            Active Conversations
          </h2>

          <div className="space-y-3">
            {sentRequests
              .filter((request) => request.status === 'ACCEPTED')
              .map((request) => (
                <Link
                  key={request.id}
                  to={`/chat/${request.matchId}`}
                  className="flex items-center justify-between p-4 bg-valentine-50 dark:bg-valentine-900/50 rounded-xl hover:bg-valentine-100 dark:hover:bg-valentine-800/50 transition-colors"
                >
                  <div>
                    <p className="font-medium text-valentine-900 dark:text-valentine-100">
                      @{request.toUser.username}
                    </p>
                    <p className="text-sm text-valentine-500 dark:text-valentine-400">
                      Tap to open chat
                    </p>
                  </div>

                  <span className="text-valentine-400">Open chat →</span>
                </Link>
              ))}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-valentine-900 dark:text-valentine-100 mb-4">
          Quick Actions
        </h2>

        <div className="grid sm:grid-cols-2 gap-4">
          <Link
            to="/profile"
            className="btn btn-outline h-auto py-4 flex flex-col items-center gap-2"
          >
            <span>Edit Profile</span>
          </Link>

          <button className="btn btn-ghost h-auto py-4 flex flex-col items-center gap-2 text-valentine-600 hover:text-valentine-700">
            <span>Safety Center</span>
          </button>
        </div>
      </div>
    </div>
  );
}

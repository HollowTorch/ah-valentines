
import { Link } from 'react-router-dom';
import { useCurrentUser, useMatchedUsers } from '../hooks/useAuth';
import { useMatches, useRequestChat } from '../hooks/useMatches';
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

export default function Dashboard() {
  const { user } = useCurrentUser();
  const { isLoading: matchesLoading } = useMatchedUsers();
  const { data: matchStatus } = useMatches();
  const { data: chatRequestsData, refetch: refetchRequests } = useChatRequests();
  const requestChat = useRequestChat();

  // The backend returns { match: Match | null }, not an array.
  const myMatch: Match | null = matchStatus?.match ?? null;

  // Safely normalize the chat requests response.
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

  const handleRequestChat = async (matchId: string) => {
    try {
      await requestChat.mutateAsync(matchId);
      await refetchRequests();
    } catch (error) {
      console.error('Failed to request chat:', error);
    }
  };

  const handleAcceptRequest = async (_requestId: string) => {
    // Acceptance functionality can be connected to the backend mutation here.
    await refetchRequests();
  };

  const handleDeclineRequest = async (_requestId: string) => {
    // Decline functionality can be connected to the backend mutation here.
    await refetchRequests();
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
            ? 'You have a match!'
            : 'Waiting for the next matching round...'}
        </p>
      </div>

      {/* Match Status Card */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-valentine-900 dark:text-valentine-100 mb-4 flex items-center gap-2">
          <svg className="w-5 h-5 text-valentine-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          Your Match
        </h2>

        {myMatch ? (
          <div className="flex items-center gap-6 p-4 bg-valentine-50 dark:bg-valentine-900/50 rounded-xl">
            <div className="w-20 h-20 rounded-full bg-valentine-100 dark:bg-valentine-800 flex items-center justify-center text-3xl font-bold text-valentine-600 dark:text-valentine-400">
              {getMatchPartner(myMatch).username.charAt(0).toUpperCase()}
            </div>

            <div className="flex-1">
              <h3 className="text-xl font-semibold text-valentine-900 dark:text-valentine-100">
                @{getMatchPartner(myMatch).username}
              </h3>
              <p className="text-valentine-600 dark:text-valentine-400 mt-1">
                {myMatch.status === 'ACTIVE'
                  ? 'Match confirmed! You can now send a chat request.'
                  : 'Match pending confirmation from admin.'}
              </p>
              <div className="mt-3 flex items-center gap-2">
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                    myMatch.status === 'ACTIVE'
                      ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                      : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'
                  }`}
                >
                  {myMatch.status === 'ACTIVE' ? 'Active' : 'Pending'}
                </span>
              </div>
            </div>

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

      {/* Chat Requests - Sent */}
      {sentRequests.length > 0 && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-valentine-900 dark:text-valentine-100 mb-4 flex items-center gap-2">
            <svg className="w-5 h-5 text-valentine-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            Sent Chat Requests
          </h2>

          <div className="space-y-3">
            {sentRequests.map((request) => (
              <div key={request.id} className="flex items-center justify-between p-4 bg-valentine-50 dark:bg-valentine-900/50 rounded-xl">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-valentine-100 dark:bg-valentine-800 flex items-center justify-center text-valentine-600 dark:text-valentine-400 font-bold">
                    {request.toUser.username.charAt(0).toUpperCase()}
                  </div>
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
                </div>

                <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                  request.status === 'PENDING'
                    ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'
                    : request.status === 'ACCEPTED'
                      ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                      : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                }`}>
                  {request.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Chat Requests - Received */}
      {receivedRequests.length > 0 && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-valentine-900 dark:text-valentine-100 mb-4 flex items-center gap-2">
            <svg className="w-5 h-5 text-valentine-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            Incoming Chat Requests
          </h2>

          <div className="space-y-3">
            {receivedRequests.map((request) => (
              <div key={request.id} className="flex items-center justify-between p-4 bg-valentine-50 dark:bg-valentine-900/50 rounded-xl">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-valentine-100 dark:bg-valentine-800 flex items-center justify-center text-valentine-600 dark:text-valentine-400 font-bold">
                    {request.fromUser.username.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium text-valentine-900 dark:text-valentine-100">
                      @{request.fromUser.username}
                    </p>
                    <p className="text-sm text-valentine-500 dark:text-valentine-400">
                      Wants to chat with you
                    </p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleAcceptRequest(request.id)}
                    className="btn btn-primary btn-sm"
                  >
                    Accept
                  </button>
                  <button
                    onClick={() => handleDeclineRequest(request.id)}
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

      {/* Active Chats */}
      {sentRequests.some((request) => request.status === 'ACCEPTED') && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-valentine-900 dark:text-valentine-100 mb-4 flex items-center gap-2">
            <svg className="w-5 h-5 text-valentine-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8s-9-3.582-9-8 4.03-8 9-8 9 3.582 9 8z" />
            </svg>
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
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-valentine-100 dark:bg-valentine-800 flex items-center justify-center text-valentine-600 dark:text-valentine-400 font-bold">
                      {request.toUser.username.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-valentine-900 dark:text-valentine-100">
                        @{request.toUser.username}
                      </p>
                      <p className="text-sm text-valentine-500 dark:text-valentine-400">
                        Tap to open chat
                      </p>
                    </div>
                  </div>

                  <svg className="w-5 h-5 text-valentine-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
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
          <Link to="/profile" className="btn btn-outline h-auto py-4 flex flex-col items-center gap-2">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <span>Edit Profile</span>
          </Link>

          <button className="btn btn-ghost h-auto py-4 flex flex-col items-center gap-2 text-valentine-600 hover:text-valentine-700">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
            <span>Safety Center</span>
          </button>
        </div>
      </div>
    </div>
  );
}


import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

// Match status
export function useMatchStatus() {
  return useQuery({
    queryKey: ['matchStatus'],
    queryFn: () => api.getMatchStatus(),
    staleTime: 30 * 1000,
    refetchInterval: 30 * 1000,
  });
}

export const useMatches = useMatchStatus;

export function useMatchedUsers() {
  return useQuery({
    queryKey: ['matchedUsers'],
    queryFn: () => api.getMatchedUsers(),
    staleTime: 60 * 1000,
  });
}

export function useMatch(matchId: string) {
  return useQuery({
    queryKey: ['match', matchId],
    queryFn: () => api.getMatch(matchId),
    enabled: !!matchId,
    staleTime: 60 * 1000,
  });
}

// Request a match
export function useRequestMatch() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => api.requestMatch(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['matchStatus'] });
      queryClient.invalidateQueries({ queryKey: ['matchedUsers'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['unreadNotificationCount'] });
    },
  });
}

// Accept or decline a match request
export function useRespondToMatch() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      matchId,
      accept,
    }: {
      matchId: string;
      accept: boolean;
    }) => api.respondToMatch(matchId, accept),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['matchStatus'] });
      queryClient.invalidateQueries({ queryKey: ['matchedUsers'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['unreadNotificationCount'] });
    },
  });
}

// End a match
export function useEndMatch() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      matchId,
      reason,
    }: {
      matchId: string;
      reason?: string;
    }) => api.endMatch(matchId, reason),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['matchStatus'] });
      queryClient.invalidateQueries({ queryKey: ['matchedUsers'] });
    },
  });
}

// Notifications
export function useNotifications() {
  return useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.getNotifications(),
    staleTime: 30 * 1000,
    refetchInterval: 30 * 1000,
  });
}

export function useUnreadNotificationCount() {
  return useQuery({
    queryKey: ['unreadNotificationCount'],
    queryFn: () => api.getUnreadNotificationCount(),
    staleTime: 15 * 1000,
    refetchInterval: 30 * 1000,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (notificationId: string) =>
      api.markNotificationRead(notificationId),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['unreadNotificationCount'] });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => api.markAllNotificationsRead(),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['unreadNotificationCount'] });
    },
  });
}

// Existing chat-request workflow — kept separate from match acceptance
export function useChatRequests() {
  return useQuery({
    queryKey: ['chatRequests'],
    queryFn: () => api.getPendingRequests(),
    staleTime: 30 * 1000,
    refetchInterval: 30 * 1000,
  });
}

export function useSentChatRequests() {
  return useQuery({
    queryKey: ['sentChatRequests'],
    queryFn: () => api.getSentRequests(),
    staleTime: 60 * 1000,
  });
}

export function useSendChatRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (matchId: string) => api.sendChatRequest(matchId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chatRequests'] });
      queryClient.invalidateQueries({ queryKey: ['sentChatRequests'] });
    },
  });
}

export const useRequestChat = useSendChatRequest;

export function useRespondToChatRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      requestId,
      accept,
    }: {
      requestId: string;
      accept: boolean;
    }) => api.respondToChatRequest(requestId, accept),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chatRequests'] });
      queryClient.invalidateQueries({ queryKey: ['sentChatRequests'] });
      queryClient.invalidateQueries({ queryKey: ['matchStatus'] });
      queryClient.invalidateQueries({ queryKey: ['matchedUsers'] });
    },
  });
}

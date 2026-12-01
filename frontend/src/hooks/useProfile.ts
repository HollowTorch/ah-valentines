
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { Profile } from '../types';

export function useProfile() {
  return useQuery({
    queryKey: ['profile'],
    queryFn: async (): Promise<Profile | null> => {
      const response = await api.getProfile();
      return response.profile ?? null;
    },
    staleTime: 60 * 1000,
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Partial<Profile>) => {
      const response = await api.updateProfile(data);
      return response.profile;
    },
    onSuccess: (updatedProfile) => {
      queryClient.setQueryData(['profile'], updatedProfile);
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
    },
  });
}

export function usePublicProfile(username: string) {
  return useQuery({
    queryKey: ['publicProfile', username],
    queryFn: () => api.getPublicProfile(username),
    enabled: !!username,
    staleTime: 60 * 1000,
  });
}

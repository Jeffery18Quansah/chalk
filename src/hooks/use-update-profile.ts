import { useMutation, useQueryClient } from "@tanstack/react-query";

import { updateProfileService, type ProfileChanges } from "@/services/profile";
import { getUserIdService } from "@/services/auth";

import { profileQueryOptions } from "./use-profile";

export const useUpdateProfile = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (changes: ProfileChanges) => updateProfileService(await getUserIdService(), changes),
    onSuccess: (profile) => {
      queryClient.setQueryData(profileQueryOptions.queryKey, profile);
      // Usual and working days change the due-date choices and counts.
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
  });
};

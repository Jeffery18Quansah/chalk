import { useMutation, useQueryClient } from "@tanstack/react-query";

import { saveProfileService } from "@/services/profile";
import { ensureUserService } from "@/services/auth";
import type { SetupForm } from "@/schemas/setup";
import { findTrade } from "@/lib/trades";

import { profileQueryOptions } from "./use-profile";

/** Saves "What do you make?": creates the anonymous user if needed, then the profile. */
export const useSaveSetup = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (form: SetupForm) => {
      const trade = findTrade(form.tradeId);
      const ownerId = await ensureUserService();

      return saveProfileService({
        owner_id: ownerId,
        trade: trade.id,
        item_word: trade.itemWord,
        details_label: trade.detailsLabel,
        usual_days: form.usualDays,
        working_days: trade.workingDays,
        theme: trade.themes[0],
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Accra",
      });
    },
    onSuccess: (profile) => {
      queryClient.setQueryData(profileQueryOptions.queryKey, profile);
    },
  });
};

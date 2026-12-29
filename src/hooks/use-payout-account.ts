import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  checkPayoutAccountService,
  getPayoutAccountService,
  getPayoutBanksService,
  removePayoutAccountService,
  savePayoutAccountService,
} from "@/services/payout";

const payoutKey = ["payout-account"];

export const usePayoutAccount = () => useQuery({ queryKey: payoutKey, queryFn: getPayoutAccountService });

/** The networks and banks only matter while setting up, so they're fetched only then. */
export const usePayoutBanks = (enabled: boolean) =>
  useQuery({ queryKey: ["payout-banks"], queryFn: getPayoutBanksService, enabled, staleTime: 24 * 60 * 60 * 1000 });

export const useCheckPayoutAccount = () => useMutation({ mutationFn: checkPayoutAccountService });

export const useSavePayoutAccount = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: savePayoutAccountService,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: payoutKey }),
  });
};

export const useRemovePayoutAccount = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: removePayoutAccountService,
    onSuccess: () => queryClient.setQueryData(payoutKey, null),
  });
};

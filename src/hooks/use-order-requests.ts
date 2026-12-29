import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { acceptRequestService, declineRequestService, getOpenRequestsService } from "@/services/order-requests";

const requestsKey = ["order-requests"];

export const useOrderRequests = () =>
  useQuery({
    queryKey: requestsKey,
    queryFn: getOpenRequestsService,
    // New requests arrive while Chalk is open, so look again now and then and whenever it comes back to the front.
    refetchInterval: 60 * 1000,
    refetchOnWindowFocus: true,
  });

export const useAcceptRequest = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: acceptRequestService,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: requestsKey });
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
  });
};

export const useDeclineRequest = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: declineRequestService,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: requestsKey }),
  });
};

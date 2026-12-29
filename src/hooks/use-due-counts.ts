import { useQuery } from "@tanstack/react-query";

import { getDueCountsService } from "@/services/orders";

export const useDueCounts = (fromDate: string) =>
  useQuery({
    queryKey: ["orders", "due-counts", fromDate],
    queryFn: () => getDueCountsService(fromDate),
  });

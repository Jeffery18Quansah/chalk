import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { getOrdersService, type OrdersFilter } from "@/services/orders";

export const useOrders = (filter: OrdersFilter, search: string) =>
  useQuery({
    queryKey: ["orders", "list", filter, search],
    queryFn: () => getOrdersService(filter, search),
    // Keep showing the last results while a new search loads, instead of flashing a skeleton.
    placeholderData: keepPreviousData,
  });

import { useQuery } from "@tanstack/react-query";

import { getOpenOrdersService } from "@/services/orders";

export const useOpenOrders = () => useQuery({ queryKey: ["orders", "open"], queryFn: getOpenOrdersService });

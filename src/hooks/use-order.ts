import { useQuery } from "@tanstack/react-query";

import { getOrderService } from "@/services/orders";

export const useOrder = (id: string) => useQuery({ queryKey: ["orders", "detail", id], queryFn: () => getOrderService(id) });

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { haptic } from "@/lib/haptics";

import type { OrderModel, OrderStatus } from "@/models/order";
import { setOrderStatusService, statusChanges } from "@/services/orders";

interface SetStatusInput {
  id: string;
  status: OrderStatus;
}

/** Changes cached orders in place: lists, Today and the order page all hold OrderModels under ["orders"]. */
function applyToCache(data: unknown, id: string, changes: Partial<OrderModel>): unknown {
  if (Array.isArray(data)) return data.map((order: OrderModel) => (order.id === id ? { ...order, ...changes } : order));
  if (data && typeof data === "object" && "id" in data && data.id === id) return { ...data, ...changes };
  return data;
}

/**
 * Mark ready, delivered, cancelled or back to do. The screen changes at once and the change is
 * sent in the background; if it fails, everything goes back and a toast says so.
 */
export const useSetOrderStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: SetStatusInput) => setOrderStatusService(id, status),
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: ["orders"] });
      const snapshot = queryClient.getQueriesData({ queryKey: ["orders"] });
      queryClient.setQueriesData({ queryKey: ["orders"] }, (data: unknown) => applyToCache(data, id, statusChanges(status)));
      return { snapshot };
    },
    onError: (_error, _input, context) => {
      for (const [key, data] of context?.snapshot ?? []) queryClient.setQueryData(key, data);
      haptic("warning");
      toast.error("Couldn't save that change. Check your connection and try again.");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["orders"] }),
  });
};

const doneMessages: Record<OrderStatus, string> = {
  to_do: "Moved back to To do",
  ready: "Marked ready",
  delivered: "Marked delivered",
  cancelled: "Order cancelled",
};

/** Changes an order's status and shows a toast with Undo, which puts the old status back. */
export const useStatusWithUndo = () => {
  const setStatus = useSetOrderStatus();

  return (order: Pick<OrderModel, "id" | "status">, status: OrderStatus) => {
    const previous = order.status;
    haptic(status === "cancelled" ? "warning" : "success");
    setStatus.mutate(
      { id: order.id, status },
      {
        onSuccess: () => {
          toast.success(doneMessages[status], {
            duration: 6000,
            action: {
              label: "Undo",
              onClick: () => {
                haptic();
                setStatus.mutate({ id: order.id, status: previous });
              },
            },
          });
        },
      },
    );
  };
};

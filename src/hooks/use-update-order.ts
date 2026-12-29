import { useMutation, useQueryClient } from "@tanstack/react-query";

import { deleteOrderPhotoService, updateOrderService, uploadOrderPhotoService } from "@/services/orders";
import type { NewOrderModel, OrderModel } from "@/models/order";
import { getUserIdService } from "@/services/auth";

interface UpdateOrderInput {
  order: OrderModel;
  changes: Omit<NewOrderModel, "photo_path" | "ordered_on">;
  /** A new photo, or null to keep the current one. */
  photo: Blob | null;
}

/** Saves an edited order. A new photo replaces the old one, which is removed once the save works. */
export const useUpdateOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ order, changes, photo }: UpdateOrderInput) => {
      const newPath = photo ? await uploadOrderPhotoService(await getUserIdService(), photo) : null;

      const saved = await updateOrderService(order.id, { ...changes, ...(newPath ? { photo_path: newPath } : {}) }).catch(
        (error: unknown) => {
          if (newPath) void deleteOrderPhotoService(newPath).catch(() => undefined);
          throw error;
        },
      );

      if (newPath && order.photo_path) void deleteOrderPhotoService(order.photo_path).catch(() => undefined);
      return saved;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["orders"] }),
  });
};

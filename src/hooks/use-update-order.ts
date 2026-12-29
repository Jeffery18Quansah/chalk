import { useMutation, useQueryClient } from "@tanstack/react-query";

import { deleteOrderPhotoService, updateOrderService, uploadOrderPhotoService } from "@/services/orders";
import type { NewOrderModel, OrderModel } from "@/models/order";
import { getUserIdService } from "@/services/auth";

interface UpdateOrderInput {
  order: OrderModel;
  changes: Omit<NewOrderModel, "photo_paths" | "ordered_on">;
  /** The photos to keep, in order: a string is a photo already saved (its path), a Blob is a new one to upload. */
  photos: (string | Blob)[];
}

/**
 * Saves an edited order. New photos are uploaded first; photos that were removed are deleted
 * only once the save works, so a failed save never loses a photo.
 */
export const useUpdateOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ order, changes, photos }: UpdateOrderInput) => {
      const ownerId = await getUserIdService();
      const paths = await Promise.all(photos.map((photo) => (typeof photo === "string" ? photo : uploadOrderPhotoService(ownerId, photo))));
      const uploaded = paths.filter((path) => !order.photo_paths.includes(path));

      const saved = await updateOrderService(order.id, { ...changes, photo_paths: paths }).catch((error: unknown) => {
        for (const path of uploaded) void deleteOrderPhotoService(path).catch(() => undefined);
        throw error;
      });

      const removed = order.photo_paths.filter((path) => !paths.includes(path));
      for (const path of removed) void deleteOrderPhotoService(path).catch(() => undefined);
      return saved;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["orders"] }),
  });
};

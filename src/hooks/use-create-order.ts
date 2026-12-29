import { useMutation, useQueryClient } from "@tanstack/react-query";

import { createOrderService, deleteOrderPhotoService, uploadOrderPhotoService } from "@/services/orders";
import type { NewOrderModel } from "@/models/order";
import { getUserIdService } from "@/services/auth";

interface CreateOrderInput {
  order: Omit<NewOrderModel, "photo_paths">;
  /** Shrunk photos in the order they should appear. The first is the cover. */
  photos: Blob[];
}

/** Uploads the photos, then saves the order. If the order fails, the photos are removed again. */
export const useCreateOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ order, photos }: CreateOrderInput) => {
      const ownerId = await getUserIdService();
      const paths = await Promise.all(photos.map((photo) => uploadOrderPhotoService(ownerId, photo)));

      return createOrderService({ ...order, photo_paths: paths }).catch((error: unknown) => {
        for (const path of paths) void deleteOrderPhotoService(path).catch(() => undefined);
        throw error;
      });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["orders"] }),
  });
};

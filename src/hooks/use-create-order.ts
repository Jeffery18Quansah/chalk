import { useMutation, useQueryClient } from "@tanstack/react-query";

import { createOrderService, deleteOrderPhotoService, uploadOrderPhotoService } from "@/services/orders";
import type { NewOrderModel } from "@/models/order";
import { getUserIdService } from "@/services/auth";

interface CreateOrderInput {
  order: Omit<NewOrderModel, "photo_path">;
  photo: Blob | null;
}

/** Uploads the photo (if any), then saves the order. If the order fails, the photo is removed again. */
export const useCreateOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ order, photo }: CreateOrderInput) => {
      const photoPath = photo ? await uploadOrderPhotoService(await getUserIdService(), photo) : null;

      return createOrderService({ ...order, photo_path: photoPath }).catch((error: unknown) => {
        if (photoPath) void deleteOrderPhotoService(photoPath).catch(() => undefined);
        throw error;
      });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["orders"] }),
  });
};

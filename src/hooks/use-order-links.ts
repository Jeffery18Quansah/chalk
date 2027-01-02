import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { createOrderLinkService, deleteOrderLinkService, getOrderLinksService, updateOrderLinkService } from "@/services/order-links";
import { deleteOrderPhotoService, uploadOrderPhotoService } from "@/services/orders";
import type { OrderLinkChanges, OrderLinkModel } from "@/models/order-link";
import { getUserIdService } from "@/services/auth";

const linksKey = ["order-links"];

export const useOrderLinks = () => useQuery({ queryKey: linksKey, queryFn: getOrderLinksService });

interface SaveOrderLinkInput {
  /** The link being edited. Leave out to add a new one. */
  link?: OrderLinkModel;
  changes: Omit<OrderLinkChanges, "photo_paths">;
  /** The photos to keep, in order: a string is a photo already saved (its path), a Blob is a new one to upload. */
  photos: (string | Blob)[];
}

/**
 * Adds or edits a link. New photos are uploaded first; photos that were removed are deleted only
 * once the save works, so a failed save never loses a photo. The same way as useUpdateOrder.
 */
export const useSaveOrderLink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ link, changes, photos }: SaveOrderLinkInput) => {
      const ownerId = await getUserIdService();
      const before = link?.photo_paths ?? [];
      const paths = await Promise.all(photos.map((photo) => (typeof photo === "string" ? photo : uploadOrderPhotoService(ownerId, photo))));
      const uploaded = paths.filter((path) => !before.includes(path));

      const fields = { ...changes, photo_paths: paths };
      const saved = await (link ? updateOrderLinkService(link.id, fields) : createOrderLinkService(fields)).catch((error: unknown) => {
        for (const path of uploaded) void deleteOrderPhotoService(path).catch(() => undefined);
        throw error;
      });

      for (const path of before.filter((path) => !paths.includes(path))) void deleteOrderPhotoService(path).catch(() => undefined);
      return saved;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: linksKey }),
  });
};

export const useTurnOrderLink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ link, on }: { link: OrderLinkModel; on: boolean }) => updateOrderLinkService(link.id, { is_on: on }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: linksKey }),
  });
};

/** Deletes a link, then its photos. */
export const useDeleteOrderLink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (link: OrderLinkModel) => {
      await deleteOrderLinkService(link.id);
      for (const path of link.photo_paths) void deleteOrderPhotoService(path).catch(() => undefined);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: linksKey }),
  });
};

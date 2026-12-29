import { useQuery } from "@tanstack/react-query";

import { getPhotoUrlsService } from "@/services/orders";

/** Links for private photos. They last an hour, so they're refreshed after 50 minutes. */
export const usePhotoUrls = (paths: (string | null)[]) => {
  const wanted = [...new Set(paths.filter((path): path is string => Boolean(path)))].sort();

  return useQuery({
    queryKey: ["photo-urls", ...wanted],
    queryFn: () => getPhotoUrlsService(wanted),
    enabled: wanted.length > 0,
    staleTime: 50 * 60 * 1000,
    gcTime: 55 * 60 * 1000,
  });
};

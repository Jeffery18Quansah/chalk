import { queryOptions, useQuery } from "@tanstack/react-query";

import { getProfileService } from "@/services/profile";

/** Shared by useProfile and the route guards, so both read the same cached profile. */
export const profileQueryOptions = queryOptions({
  queryKey: ["profile"],
  queryFn: getProfileService,
});

export const useProfile = () => useQuery(profileQueryOptions);

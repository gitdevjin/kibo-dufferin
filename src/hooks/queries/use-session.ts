import { useQuery } from "@tanstack/react-query";
import { fetchMe } from "@/actions/fetch-me";
import { QUERY_KEYS } from "@/lib/const";
import type { User } from "@/types";

export function useSession() {
  return useQuery<User | null>({
    queryKey: QUERY_KEYS.user.me,
    queryFn: fetchMe,
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: true,
    retry: false,
  });
}

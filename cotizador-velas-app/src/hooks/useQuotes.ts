import { useInfiniteQuery } from "@tanstack/react-query";
import { services } from "../services/container";
export function useQuotes(filter: {
  status?: string;
  clientId?: string;
  folio?: string;
}) {
  // Empty filters share one cache entry across history and the import picker.
  const normalized = Object.fromEntries(
    Object.entries(filter).filter(([, value]) => !!value),
  );
  return useInfiniteQuery({
    queryKey: ["quotes", normalized],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      services.repos!.quotes.page(pageParam, normalized),
    getNextPageParam: (p) => p.nextCursor,
    staleTime: 300000,
  });
}

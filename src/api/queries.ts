import { QueryClient, queryOptions, useQuery } from "@tanstack/react-query";
import { api } from "./client";
import type { CatalogParams } from "./contracts";

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 300_000,
        retry: (count, error) => {
          const status = (error as { response?: { status?: number } }).response
            ?.status;
          return count < 1 && (!status || status >= 500);
        },
        retryDelay: 300,
        refetchOnWindowFocus: true,
      },
      mutations: { retry: false },
    },
  });
}
export const queryClient = createQueryClient();
export const sessionOptions = queryOptions({
  queryKey: ["session"],
  queryFn: ({ signal }) => api.session(signal),
  staleTime: 15_000,
  retry: false,
});
export const catalogOptions = (params: CatalogParams) =>
  queryOptions({
    queryKey: ["nfts", params],
    queryFn: ({ signal }) => api.nfts(params, signal),
  });
export const nftOptions = (id: string) =>
  queryOptions({
    queryKey: ["nft", id],
    queryFn: ({ signal }) => api.nft(id, signal),
  });
export function useNfts(params: CatalogParams = {}) {
  return useQuery(catalogOptions(params));
}
export function useNft(id: string) {
  return useQuery(nftOptions(id));
}

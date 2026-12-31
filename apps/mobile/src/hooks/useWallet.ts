import { useQuery } from "@tanstack/react-query";
import { walletApi } from "../services/api";

export const useWallet = (accessToken: string | null) => {
  const { data, refetch, isLoading, isError } = useQuery({
    queryKey: ["wallet", accessToken],
    queryFn: ({ signal }) => walletApi.getWallets(signal),
    enabled: !!accessToken,
    retry: false,
    staleTime: 1000 * 60 * 2,
    placeholderData: (prev) => prev,
  });

  return { data, refetch, isLoading, isError };
};

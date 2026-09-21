import { useQuery } from "@tanstack/react-query";
import { getApiUrl } from "../services/api";

const API_BASE = getApiUrl();

const fetchWallet = async (accessToken: string) => {
  const response = await fetch(`${API_BASE}/api/v1/wallets`, {
    method: "GET",
    headers: { Authorization: `Bearer ${accessToken}` },
    credentials: "include",
  });

  if (!response.ok) throw new Error("Failed to fetch wallet");

  const { data } = await response.json();
  return data;
};

export const useWallet = (accessToken: string | null) => {
  const { data, refetch } = useQuery({
    queryKey: ["wallet", accessToken],
    queryFn: () => fetchWallet(accessToken!),
    enabled: !!accessToken,
    staleTime: 1000 * 60 * 2,
    placeholderData: (prev) => prev,
  });

  return { data, refetch };
};

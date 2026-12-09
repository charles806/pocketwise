import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { transactionsApi } from "@/services/api";
import type { TransactionFilter } from "@/types";

export type { Transaction } from "@/types";

export const useTransactions = (
  filter: TransactionFilter,
  page: number,
  enabled: boolean,
) => {
  const { accessToken, user } = useAuth();
  const userId = user?.id;

  return useQuery({
    queryKey: ["transactions", userId, filter, page],
    queryFn: ({ signal }) => transactionsApi.list(page, filter, signal),
    enabled: !!accessToken && !!userId && enabled,
    placeholderData: (previous, query) =>
      query?.queryKey[1] === userId ? previous : undefined,
  });
};

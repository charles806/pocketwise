import { Redirect, useLocalSearchParams } from "expo-router";
import { EmptyState } from "@/components/ui/EmptyState";
import { transferOptions } from "@/constants/transferOptions";

export default function TransferDestination() {
  const { method } = useLocalSearchParams<{ method: string }>();
  const option = transferOptions.find((entry) => entry.method === method);
  if (!option) return <Redirect href="/wallet/transfer" />;

  return <EmptyState title={option.title} subtitle="This transfer option is not available yet." />;
}

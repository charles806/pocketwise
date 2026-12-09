import { History, House, Target } from "lucide-react-native";

export const dashboardTabs = [
  { route: "wallet", label: "Home", icon: House },
  { route: "transactions", label: "History", icon: History },
  { route: "goals", label: "Goals", icon: Target },
] as const;

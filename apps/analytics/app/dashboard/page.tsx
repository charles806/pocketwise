"use client";
import { useSearchParams } from "next/navigation";
import { SECTION_ORDER, type AnalyticsSection } from "../../types/analytics";
import DateRangePicker from "./components/DateRangePicker";
import SectionTabs from "./components/SectionTabs";
import OverviewStrip from "./components/OverviewStrip";
import UsersOnboarding from "./components/UsersOnboarding";
import TransactionsRevenue from "./components/TransactionsRevenue";
import SavingsGoals from "./components/SavingsGoals";
import Wallets from "./components/Wallets";
import WaitlistKYC from "./components/WaitlistKYC";

export default function DashboardPage() {
  const searchParams = useSearchParams();
  const currentSection = (searchParams.get("section") as AnalyticsSection) || "users-onboarding";

  return (
    <div className="space-y-6">
      {/* Header with date range picker */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight">Analytics Dashboard</h1>
          <p className="text-slate-500 text-sm mt-1">Track your key metrics and monitor growth</p>
        </div>
        <DateRangePicker />
      </div>

      {/* Overview Strip */}
      <OverviewStrip />

      {/* Section Tabs */}
      <SectionTabs />

      {/* Active Section Content */}
      <div className="space-y-6" role="tabpanel" aria-label={currentSection}>
        {SECTION_ORDER.map((section) => (
          <div key={section} hidden={section !== currentSection}>
            {section === "users-onboarding" && <UsersOnboarding />}
            {section === "transactions-revenue" && <TransactionsRevenue />}
            {section === "savings-goals" && <SavingsGoals />}
            {section === "wallets" && <Wallets />}
            {section === "waitlist-kyc" && <WaitlistKYC />}
          </div>
        ))}
      </div>
    </div>
  );
}
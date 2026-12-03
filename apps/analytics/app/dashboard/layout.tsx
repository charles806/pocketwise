"use client";
import { useState } from "react";
import { ReactNode } from "react";
import { useAuth } from "../../context/AuthContext";
import Sidebar from "./components/Sidebar";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: "home" },
  { href: "/dashboard?section=users-onboarding", label: "Users", icon: "users" },
  { href: "/dashboard?section=transactions-revenue", label: "Transactions", icon: "credit-card" },
  { href: "/dashboard?section=savings-goals", label: "Goals", icon: "target" },
  { href: "/dashboard?section=wallets", label: "Wallets", icon: "wallet" },
  { href: "/dashboard?section=waitlist-kyc", label: "Waitlist", icon: "user-plus" },
];

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 transform transition-transform duration-300 ease-out lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Sidebar navItems={NAV_ITEMS} user={user} onClose={() => setSidebarOpen(false)} />
      </aside>

      {/* Main content */}
      <div className="lg:pl-64 flex-1 min-w-0">
        {/* Page content */}
        <main className="p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
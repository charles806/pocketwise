"use client";
import { useState } from "react";
import { ReactNode } from "react";
import { useAuth } from "../../context/AuthContext";
import Sidebar from "./components/Sidebar";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: "home" },
  { href: "/dashboard?section=users", label: "Users", icon: "users" },
  { href: "/dashboard?section=transactions", label: "Transactions", icon: "credit-card" },
  { href: "/dashboard?section=goals", label: "Goals", icon: "target" },
  { href: "/dashboard?section=wallets", label: "Wallets", icon: "wallet" },
  { href: "/dashboard?section=waitlist", label: "Waitlist", icon: "user-plus" },
];

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#4f46e5] border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return null; // AuthContext will redirect to login
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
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
        <Sidebar navItems={NAV_ITEMS} user={user} />
      </aside>

      {/* Main content */}
      <div className="lg:pl-64 min-h-screen">
        {/* Page content */}
        <main className="p-6 lg:p-8 pt-8 lg:pt-10">
          {children}
        </main>
      </div>
    </div>
  );
}
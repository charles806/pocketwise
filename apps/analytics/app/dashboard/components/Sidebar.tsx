"use client";
import { useSearchParams } from "next/navigation";
import { Home, Users, CreditCard, Target, Wallet, UserPlus, BarChart3, LogOut, User } from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useAuth } from "../../../context/AuthContext";

interface NavItem {
  href: string;
  label: string;
  icon: string;
}

interface SidebarProps {
  navItems: NavItem[];
  user: {
    name: string;
    email: string;
  } | null;
}

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  home: Home,
  users: Users,
  "credit-card": CreditCard,
  target: Target,
  wallet: Wallet,
  "user-plus": UserPlus,
  chart: BarChart3,
};

export default function Sidebar({ navItems, user }: SidebarProps) {
  const searchParams = useSearchParams();
  const currentSection = searchParams.get("section") || "overview";
  const { logout } = useAuth();

  const isActive = (item: NavItem) => {
    if (item.href === "/dashboard") return currentSection === "overview";
    const itemSection = item.href.split("section=")[1];
    return itemSection === currentSection;
  };

  const handleLogout = async () => {
    await logout();
  };

  return (
    <div className="flex flex-col h-full p-4 lg:p-6">
      {/* Logo */}
      <Link href="/dashboard" className="flex items-center gap-3 mb-8 lg:mb-10 px-2">
        <div className="w-9 h-9 rounded-xl bg-[#4f46e5] flex items-center justify-center">
          <BarChart3 className="w-5 h-5 text-white" />
        </div>
        <span className="text-xl font-bold text-slate-900">PocketWise Analytics</span>
      </Link>

      {/* Navigation */}
      <nav className="flex-1 space-y-1">
        {navItems.map((item, index) => {
          const Icon = ICONS[item.icon] || Home;
          const active = isActive(item);
          return (
            <motion.button
              key={item.href}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05, duration: 0.3 }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                active
                  ? "bg-[#4f46e5]/10 text-[#4f46e5] border-l-4 border-[#4f46e5] pl-4"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span>{item.label}</span>
            </motion.button>
          );
        })}
      </nav>

      {/* User Profile & Logout */}
      <div className="pt-4 border-t border-slate-200/50 px-2">
        {user && (
          <div className="space-y-3">
            <div className="flex items-center gap-3 px-2 py-2">
              <div className="w-9 h-9 rounded-xl bg-[#4f46e5] flex items-center justify-center shrink-0">
                <User className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900 truncate">{user.name}</p>
                <p className="text-xs text-slate-500 truncate">{user.email}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-all duration-200"
            >
              <LogOut className="w-5 h-5 shrink-0" />
              <span>Sign out</span>
            </button>
          </div>
        )}
        <p className="text-xs text-slate-400 text-center mt-4">
          Internal use only • v1.0.0
        </p>
      </div>
    </div>
  );
}
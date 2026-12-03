"use client";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Home, Users, CreditCard, Target, Wallet, UserPlus, BarChart3, LogOut, User } from "lucide-react";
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
  onClose: () => void;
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

export default function Sidebar({ navItems, user, onClose }: SidebarProps) {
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
    onClose();
  };

  return (
    <div className="flex flex-col h-full p-4 lg:p-6">
      {/* Logo */}
      <Link
        href="/dashboard"
        className="flex items-center gap-3 mb-8 lg:mb-10 px-2"
        onClick={onClose}
      >
        <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shrink-0">
          <BarChart3 className="w-5 h-5 text-white" />
        </div>
        <span className="text-xl font-bold text-slate-900 tracking-tight">PocketWise Analytics</span>
      </Link>

      {/* Navigation */}
      <nav className="flex-1 space-y-0.5" aria-label="Main navigation">
        {navItems.map((item) => {
          const Icon = ICONS[item.icon] || Home;
          const active = isActive(item);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                active
                  ? "bg-primary/10 text-primary"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
              aria-current={active ? "page" : undefined}
            >
              <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* User Profile & Logout */}
      <div className="pt-4 border-t border-slate-200/50 px-2">
        {user && (
          <div className="space-y-3">
            <div className="flex items-center gap-3 px-2 py-2">
              <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shrink-0">
                <User className="w-5 h-5 text-white" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900 truncate">{user.name}</p>
                <p className="text-xs text-slate-500 truncate">{user.email}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-red-600 transition-colors"
            >
              <LogOut className="w-5 h-5 shrink-0" aria-hidden="true" />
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
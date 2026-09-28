"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useAdminAuth } from "../../context/AdminAuthContext";
import {
  Users,
  ArrowRightLeft,
  DollarSign,
  ShieldCheck,
  ListOrdered,
  LogOut,
  Loader2,
  Menu,
  X,
} from "lucide-react";

const navItems = [
  { label: "Users", href: "/users", icon: Users },
  { label: "Transactions", href: "/transactions", icon: ArrowRightLeft },
  { label: "Revenue", href: "/revenue", icon: DollarSign },
  { label: "KYC", href: "/kyc", icon: ShieldCheck },
  { label: "Waitlist", href: "/waitlist", icon: ListOrdered },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { admin, isLoading, logout } = useAdminAuth();
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && !admin) {
      router.push("/login");
    }
  }, [admin, isLoading, router]);

  // Navigating on a phone must dismiss the drawer, or it covers the page the
  // link just opened.
  useEffect(() => {
    setNavOpen(false);
  }, [pathname]);

  // Lock body scroll while the drawer is open, matching the dialog behaviour.
  useEffect(() => {
    if (!navOpen) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [navOpen]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Loading" />
      </div>
    );
  }

  if (!admin) return null;

  const initials = admin.name.charAt(0).toUpperCase();

  return (
    <div className="flex min-h-screen bg-background lg:h-screen lg:overflow-hidden">
      {/*
        Phone drawer. Rendered above the page rather than beside it, because a
        240px rail cannot coexist with a readable content column on a 360px
        screen — the previous fixed `w-60` rail was always visible and squeezed
        the table into a 120px-wide sliver.
      */}
      {navOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/50"
            onClick={() => setNavOpen(false)}
            aria-hidden="true"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col bg-dark-bg"
          >
            <Sidebar
              pathname={pathname}
              onSignOut={logout}
              onClose={() => setNavOpen(false)}
              initials={initials}
              name={admin.name}
              showClose
            />
          </aside>
        </div>
      )}

      {/* Persistent rail from `lg` up. */}
      <aside className="hidden w-64 flex-shrink-0 flex-col bg-dark-bg lg:flex">
        <Sidebar pathname={pathname} onSignOut={logout} initials={initials} name={admin.name} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 flex-shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:h-14 lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setNavOpen(true)}
              aria-label="Open navigation"
              className="-ml-2 flex h-11 w-11 items-center justify-center rounded-lg text-text-secondary hover:bg-slate-100 lg:hidden"
            >
              <Menu size={20} aria-hidden="true" />
            </button>
            <span className="truncate text-sm font-semibold text-text-primary lg:hidden">
              {currentLabel(pathname)}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden max-w-[16rem] truncate text-sm font-medium text-text-primary sm:block">
              {admin.name}
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10">
              <span className="text-xs font-bold text-primary">{initials}</span>
            </div>
          </div>
        </header>

        {/*
          Suspense is required: the list pages read filter state from the query
          string via useSearchParams, which opts them out of static
          prerendering unless an ancestor provides a boundary.
        */}
        <main className="min-w-0 flex-1 p-4 lg:overflow-auto lg:p-6">
          <Suspense
            fallback={
              <div className="flex items-center justify-center py-24">
                <Loader2 className="h-6 w-6 animate-spin text-primary" aria-label="Loading" />
              </div>
            }
          >
            {children}
          </Suspense>
        </main>
      </div>
    </div>
  );
}

function Sidebar({
  pathname,
  onSignOut,
  onClose,
  initials,
  name,
  showClose,
}: {
  pathname: string;
  onSignOut: () => void;
  onClose?: () => void;
  initials: string;
  name: string;
  showClose?: boolean;
}) {
  return (
    <>
      <div className="flex items-center gap-2.5 px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
          <span className="text-base font-bold text-white">P</span>
        </div>
        <span className="font-jakarta text-lg font-bold text-white">PocketWise</span>
        {showClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="ml-auto flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <X size={20} aria-hidden="true" />
          </button>
        )}
      </div>

      <span className="mb-1 mt-2 px-5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        Admin
      </span>

      <nav className="flex-1 space-y-0.5 px-3">
        {navItems.map(({ label, href, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-primary/15 text-white"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon size={18} strokeWidth={active ? 2 : 1.5} aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="px-3 pb-4">
        <div className="mb-2 flex items-center gap-3 px-3 py-2 lg:hidden">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
            <span className="text-xs font-bold text-primary">{initials}</span>
          </div>
          <span className="truncate text-sm text-slate-300">{name}</span>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
        >
          <LogOut size={18} strokeWidth={1.5} aria-hidden="true" />
          Sign out
        </button>
      </div>
    </>
  );
}

function currentLabel(pathname: string): string {
  return (
    navItems.find(({ href }) => pathname.startsWith(href))?.label ?? "PocketWise"
  );
}

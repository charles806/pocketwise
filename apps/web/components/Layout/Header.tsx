"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import logo from "../../app/logo.png";
import {
  Menu,
  X,
  // ChevronDown,
  // CreditCard,
  Sparkles,
} from "lucide-react";

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const close = () => setMenuOpen(false);
    window.addEventListener("scroll", close, { passive: true });
    return () => window.removeEventListener("scroll", close);
  }, [menuOpen]);

  const navLinks = [
    { label: "How it Works", href: "#how-it-works" },
    { label: "Features", href: "#features" },
    { label: "Security", href: "#security" },
  ];

  return (
    <>
      <header
        className={`fixed top-6 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 w-[95%] md:w-[80%] max-w-300 rounded-3xl border border-white/40 bg-white/70 backdrop-blur-md ${
          scrolled
            ? "shadow-[0_8px_30px_rgb(0,0,0,0.12)] bg-white/80"
            : "shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white/60"
        }`}
      >
        <div className="w-full px-5 sm:px-8">
          <div className="flex items-center justify-between h-14 sm:h-16">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-1 group">
              <Image src={logo} alt="PocketWise Logo" width={75} height={75} />
              <span className="font-jakarta font-bold text-lg text-gray-900 tracking-tight">
                PocketWise
              </span>
            </Link>

            {/* Desktop nav */}
            <nav className="hidden md:flex items-center gap-8">
              {navLinks?.map((l) => (
                <a
                  key={l?.href}
                  href={l?.href}
                  className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors duration-200"
                >
                  {l?.label}
                </a>
              ))}
              <a
                href="#waitlist"
                className="btn-primary flex items-center gap-2 text-sm font-semibold font-jakarta px-5 py-2.5 rounded-xl shadow-lg shadow-indigo-600/25 hover:shadow-indigo-600/40"
              >
                <Sparkles className="w-4 h-4" />
                Join Waitlist
              </a>
              {/* <span className="hidden xl:inline-block self-center max-w-36 text-center text-[10px] leading-tight text-gray-400">
                Get ₦1,000 credit on launch day
              </span> */}
            </nav>

            {/* Mobile hamburger */}
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              className="md:hidden flex items-center justify-center w-10 h-10 rounded-xl hover:bg-gray-100 transition-colors"
            >
              {menuOpen ? (
                <X className="w-5 h-5 text-gray-700" />
              ) : (
                <Menu className="w-5 h-5 text-gray-700" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile overlay */}
      <div
        className={`mobile-menu-overlay fixed inset-0 z-40 bg-white/98 backdrop-blur-xl flex flex-col pt-20 px-6 pb-8 md:hidden ${
          menuOpen ? "open" : "opacity-0 invisible"
        }`}
      >
        <nav className="flex flex-col gap-1">
          {navLinks?.map((l) => (
            <a
              key={l?.href}
              href={l?.href}
              onClick={() => setMenuOpen(false)}
              className="text-2xl font-jakarta font-semibold text-gray-900 py-4 border-b border-gray-100 hover:text-indigo-600 transition-colors"
            >
              {l?.label}
            </a>
          ))}
        </nav>
        <div className="mt-8 flex flex-col items-center gap-2">
          <a
            href="#waitlist"
            onClick={() => setMenuOpen(false)}
            className="btn-primary flex items-center justify-center gap-2 text-center text-base font-semibold font-jakarta px-6 py-4 rounded-xl shadow-lg shadow-indigo-600/25"
          >
            <Sparkles className="w-4 h-4" />
            Join Waitlist →
          </a>
          {/* <span className="text-xs text-gray-500">
            Get ₦1,000 credit on launch day
          </span> */}
        </div>
        <div className="mt-auto pt-6 flex flex-col items-center gap-3 text-sm text-gray-500">
          {/* TODO: Confirm exact wording of this badge before launch. */}
          {/* Anchor relationship wording removed pending legal approval - see docs/ANCHOR_WORDING_REMOVAL.md */}
          {/* <a
            href="#security"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-1.5 hover:text-indigo-600 transition-colors"
          >
            <Shield className="w-4 h-4" />
            <span>Funds held with Anchor, a CBN-licensed partner</span>
          </a> */}
          <Link
            href="/team"
            onClick={() => setMenuOpen(false)}
            className="text-sm text-gray-500 hover:text-gray-900 transition-colors"
          >
            Meet the team →
          </Link>
        </div>
      </div>
    </>
  );
}

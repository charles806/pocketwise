"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";

/**
 * Mobile-only sticky "Join Waitlist" bar (landing page).
 * Hides itself once the waitlist section (#waitlist) is on screen
 * or has been scrolled past.
 */
export default function StickyWaitlistCTA() {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const target = document.getElementById("waitlist");
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          // Waitlist section is on screen, or the page has scrolled past it.
          if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
            setHidden(true);
          } else {
            setHidden(false);
          }
        });
      },
      { threshold: 0 },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      aria-hidden={hidden}
      inert={hidden}
      className={`fixed bottom-0 inset-x-0 z-30 md:hidden px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] bg-white/85 backdrop-blur-md border-t border-gray-100 transition-transform duration-300 ${
        hidden ? "translate-y-full" : "translate-y-0"
      }`}
    >
      <a
        href="#waitlist"
        className="btn-primary flex items-center justify-center gap-2 w-full font-jakarta font-semibold text-sm px-6 py-3.5 rounded-xl shadow-lg shadow-indigo-600/25"
      >
        <Sparkles className="w-4 h-4" />
        Join Waitlist
      </a>
      {/* <p className="mt-1.5 text-center text-[10px] text-gray-500">
        Get ₦1,000 credit on launch day
      </p> */}
    </div>
  );
}

"use client";
import { useSearchParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { SECTION_ORDER, SECTION_LABELS, type AnalyticsSection } from "../../../types/analytics";

export default function SectionTabs() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const currentSection = (searchParams.get("section") as AnalyticsSection) || "users-onboarding";

  const handleSectionChange = (section: AnalyticsSection) => {
    const params = new URLSearchParams(searchParams.toString());
    if (section === "users-onboarding") {
      params.delete("section");
    } else {
      params.set("section", section);
    }
    router.push(`/dashboard?${params.toString()}`, { scroll: false });
  };

  return (
    <nav
      className="flex gap-1 overflow-x-auto pb-2 -mx-4 px-4 lg:mx-0 lg:px-0"
      role="tablist"
      aria-label="Analytics sections"
    >
      {SECTION_ORDER.map((section, index) => (
        <motion.button
          key={section}
          role="tab"
          aria-selected={currentSection === section}
          aria-label={SECTION_LABELS[section]}
          onClick={() => handleSectionChange(section)}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.05, duration: 0.3 }}
          className={`px-4 py-2.5 text-sm font-semibold whitespace-nowrap rounded-xl transition-all duration-200 flex-shrink-0 ${
            currentSection === section
              ? "bg-primary/10 text-primary shadow-[0_4px_14px_rgba(79,70,229,0.2)]"
              : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
          }`}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          {SECTION_LABELS[section]}
        </motion.button>
      ))}
    </nav>
  );
}
"use client";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Calendar, ChevronDown } from "lucide-react";
import { useDateRange } from "../../../hooks/useDateRange";
import { fmtDisplayDate } from "../../../lib/date";

interface DateRangePickerProps {
  className?: string;
}

export default function DateRangePicker({ className = "" }: DateRangePickerProps) {
  const {
    preset,
    customFrom,
    customTo,
    showCustom,
    isValid,
    setPreset,
    setCustomFrom,
    setCustomTo,
    toggleCustom,
    presets,
    today,
  } = useDateRange();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const getPresetLabel = (p: string) => {
    const found = presets.find((pr) => pr.key === p);
    return found?.label || p;
  };

  const formatRange = () => {
    if (preset === "custom" && showCustom) {
      return `${fmtDisplayDate(customFrom)} - ${fmtDisplayDate(customTo)}`;
    }
    return getPresetLabel(preset);
  };

  return (
    <div className={`relative ${className}`}>
      {/* Main trigger button */}
      <button
        ref={buttonRef}
        onClick={() => setDropdownOpen(!dropdownOpen)}
        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200/70 shadow-[0_4px_24px_rgba(15,23,42,0.06)] hover:border-slate-300 hover:shadow-[0_8px_30px_rgba(15,23,42,0.1)] transition-all duration-200"
        aria-expanded={dropdownOpen}
        aria-haspopup="true"
      >
        <Calendar className="w-4 h-4 text-slate-500" />
        <span className="text-sm font-medium text-slate-900">{formatRange()}</span>
        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${dropdownOpen ? "rotate-180" : ""}`} />
      </button>

      {/* Dropdown */}
      <AnimatePresence>
        {dropdownOpen && (
          <motion.div
            ref={dropdownRef}
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-[0_8px_30px_rgba(15,23,42,0.15)] border border-slate-200/70 overflow-hidden z-50"
          >
            {/* Preset buttons */}
            <div className="p-2 space-y-1">
              {presets.map((p) => (
                <button
                  key={p.key}
                  onClick={() => {
                    setPreset(p.key);
                    setDropdownOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors ${
                    preset === p.key
                      ? "bg-primary/10 text-primary"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <span>{p.label}</span>
                  {preset === p.key && <span className="w-4 h-4 text-primary">✓</span>}
                </button>
              ))}

              {/* Custom divider */}
              <div className="relative my-2">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200/50" />
                </div>
                <div className="relative flex justify-center text-xs text-slate-400 px-2 bg-white">
                  Custom range
                </div>
              </div>

              {/* Custom range inputs */}
              <AnimatePresence mode="wait">
                {showCustom && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="p-2 space-y-2"
                  >
                    <div>
                      <label className="block text-xs font-medium text-slate-500 mb-1">From</label>
                      <input
                        type="date"
                        value={customFrom}
                        onChange={(e) => setCustomFrom(e.target.value)}
                        max={today}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:border-primary focus:ring-2 focus:ring-primary/10 focus:bg-white outline-none text-sm transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-500 mb-1">To</label>
                      <input
                        type="date"
                        value={customTo}
                        onChange={(e) => setCustomTo(e.target.value)}
                        max={today}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:border-primary focus:ring-2 focus:ring-primary/10 focus:bg-white outline-none text-sm transition-colors"
                      />
                    </div>
                    {!isValid && (
                      <p className="text-xs text-red-600">End date must be after start date</p>
                    )}
                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={() => {
                          setPreset("30d");
                          setDropdownOpen(false);
                        }}
                        className="flex-1 px-3 py-2 text-sm font-medium text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => setDropdownOpen(false)}
                        disabled={!isValid}
                        className="flex-1 px-3 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        Apply
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Toggle custom */}
              {!showCustom && (
                <button
                  onClick={() => {
                    toggleCustom();
                  }}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-sm text-primary hover:bg-primary/10 transition-colors"
                >
                  <span>Custom range</span>
                  <ChevronDown className="w-4 h-4" />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
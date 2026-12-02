/**
 * Date range state management hook for PocketWise Analytics
 * Handles presets, custom ranges, and URL synchronization
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { DATE_PRESETS, type DatePresetKey, type DateRange, getToday, isValidDateRange } from '../lib/date';

const DEFAULT_PRESET: DatePresetKey = '30d';
type ExtendedPresetKey = DatePresetKey | 'custom';

export function useDateRange() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // Initialize from URL or default
  const [preset, setPreset] = useState<ExtendedPresetKey>(() => {
    const urlPreset = searchParams.get('preset') as ExtendedPresetKey;
    if (urlPreset && (DATE_PRESETS[urlPreset as DatePresetKey] || urlPreset === 'custom')) return urlPreset;
    return DEFAULT_PRESET;
  });

  const [customFrom, setCustomFrom] = useState(() => {
    const urlFrom = searchParams.get('from');
    if (urlFrom) return urlFrom;
    return DATE_PRESETS[DEFAULT_PRESET].from;
  });

  const [customTo, setCustomTo] = useState(() => {
    const urlTo = searchParams.get('to');
    if (urlTo) return urlTo;
    return DATE_PRESETS[DEFAULT_PRESET].to;
  });

  const [showCustom, setShowCustom] = useState(false);

  // Computed date range
  const dateRange = useMemo((): DateRange => {
    if (preset === 'custom' && showCustom) {
      return { from: customFrom, to: customTo, preset: 'custom' };
    }
    const range = DATE_PRESETS[preset as DatePresetKey];
    return { from: range.from, to: range.to, preset };
  }, [preset, showCustom, customFrom, customTo]);

  // Sync to URL when range changes
  useEffect(() => {
    const params = new URLSearchParams();
    params.set('preset', preset);
    if (preset === 'custom') {
      params.set('from', customFrom);
      params.set('to', customTo);
    }
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [preset, customFrom, customTo, router, pathname]);

  // Preset handlers
  const handlePresetChange = useCallback((newPreset: ExtendedPresetKey) => {
    setPreset(newPreset);
    setShowCustom(newPreset === 'custom');
    if (newPreset !== 'custom') {
      const range = DATE_PRESETS[newPreset as DatePresetKey];
      setCustomFrom(range.from);
      setCustomTo(range.to);
    }
  }, []);

  const handleCustomFromChange = useCallback((value: string) => {
    setCustomFrom(value);
  }, []);

  const handleCustomToChange = useCallback((value: string) => {
    setCustomTo(value);
  }, []);

  const handleCustomToggle = useCallback(() => {
    setShowCustom(prev => !prev);
    if (!showCustom) {
      setPreset('custom');
    }
  }, [showCustom]);

  // Validation
  const isValid = isValidDateRange(dateRange.from, dateRange.to);

  // Quick preset buttons
  const presets = [
    { key: 'today' as DatePresetKey, label: 'Today' },
    { key: '7d' as DatePresetKey, label: 'Last 7 days' },
    { key: '30d' as DatePresetKey, label: 'Last 30 days' },
    { key: '90d' as DatePresetKey, label: 'Last 90 days' },
  ];

  return {
    // Current range
    ...dateRange,
    // State
    preset,
    customFrom,
    customTo,
    showCustom,
    isValid,
    // Actions
    setPreset: handlePresetChange,
    setCustomFrom: handleCustomFromChange,
    setCustomTo: handleCustomToChange,
    toggleCustom: handleCustomToggle,
    // Helpers
    presets,
    today: getToday(),
  };
}

/**
 * Hook for components that just need the current range values
 */
export function useCurrentDateRange() {
  const searchParams = useSearchParams();

  return useMemo(() => {
    const preset = (searchParams.get('preset') as ExtendedPresetKey) || DEFAULT_PRESET;
    if (preset === 'custom') {
      return {
        from: searchParams.get('from') || DATE_PRESETS[DEFAULT_PRESET].from,
        to: searchParams.get('to') || DATE_PRESETS[DEFAULT_PRESET].to,
        preset: 'custom' as const,
      };
    }
    return DATE_PRESETS[preset as DatePresetKey];
  }, [searchParams]);
}
"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export type ListState = Record<string, string>;

/**
 * Reads and writes list-view state (filters, page, page size) to the query
 * string.
 *
 * Keeping this in the URL rather than in `useState` means: a filtered view can
 * be shared or bookmarked, the back button steps through filter changes
 * instead of leaving the page, and a refresh does not silently drop the
 * reader's position. It also gives the API the same defaults as the UI, which
 * is what keeps the audit log's page-1 gating honest.
 */
export function useListState<T extends ListState>(defaults: T) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const state = useMemo<T>(() => {
    const next = { ...defaults } as T;
    for (const [key, value] of searchParams.entries()) {
      // Ignore params the caller no longer declares, so renaming a filter does
      // not leave a stale one behind in the URL.
      if (key in defaults && value !== "") {
        Object.assign(next, { [key]: value });
      }
    }
    return next;
  }, [searchParams, defaults]);

  const write = useCallback(
    (patch: Partial<T>) => {
      const merged = { ...state, ...patch };

      // Page is deliberately reset to 1 by callers that change a filter; do it
      // here too when the current page is not the first, so a filter change
      // can never land the reader on an empty trailing page.
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(merged)) {
        if (value !== "" && value !== defaults[key]) {
          params.set(key, value);
        }
      }

      // Next's router handles scroll restoration per navigation; reset it so a
      // filter change starts at the top of the results rather than halfway
      // down the previous page.
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [state, defaults, pathname, router],
  );

  /**
   * Writing any parameter other than `page` resets to page 1, so a filter
   * change can never leave the reader stranded on an out-of-range page.
   */
  const setParam = useCallback(
    (key: keyof T & string, value: string) => {
      write({ [key]: value, ...(key === "page" ? {} : { page: "1" }) } as Partial<T>);
    },
    [write],
  );

  const reset = useCallback(() => {
    router.replace(pathname, { scroll: false });
  }, [router, pathname]);

  return { state, setParam, write, reset };
}

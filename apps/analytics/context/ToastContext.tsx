"use client";
import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, CheckCircle, AlertCircle } from "lucide-react";

interface Toast {
  id: number;
  message: string;
  type: "error" | "success" | "info";
}

interface ToastCtx {
  toast: (msg: string, type?: "error" | "success" | "info") => void;
  dismiss: (id: number) => void;
}

const Ctx = createContext<ToastCtx>({ toast: () => {}, dismiss: () => {} });

const TOAST_DURATION = 4000;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((message: string, type: "error" | "success" | "info" = "error") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), TOAST_DURATION);
  }, []);

  const dismiss = useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const getIcon = (type: Toast["type"]) => {
    switch (type) {
      case "success":
        return <CheckCircle className="w-5 h-5" />;
      case "error":
        return <AlertCircle className="w-5 h-5" />;
      default:
        return <AlertCircle className="w-5 h-5" />;
    }
  };

  const getBgClass = (type: Toast["type"]) => {
    switch (type) {
      case "success":
        return "bg-emerald-600";
      case "error":
        return "bg-red-600";
      default:
        return "bg-[#4f46e5]";
    }
  };

  return (
    <Ctx.Provider value={{ toast, dismiss }}>
      {children}
      <AnimatePresence>
        <div className="fixed top-4 right-4 z-50 space-y-2 pointer-events-none">
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 100, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 100, scale: 0.9 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="pointer-events-auto"
              onMouseEnter={() => {
                // Pause auto-dismiss on hover
              }}
            >
              <div className={`flex items-center gap-3 px-4 py-3 rounded-xl shadow-[0_8px_30px_rgba(15,23,42,0.15)] text-white text-sm min-w-[280px] max-w-[400px] ${getBgClass(t.type)}`}>
                <span className="flex-shrink-0">{getIcon(t.type)}</span>
                <p className="flex-1">{t.message}</p>
                <button
                  onClick={() => dismiss(t.id)}
                  className="flex-shrink-0 p-1 rounded-lg hover:bg-white/20 transition-colors"
                  aria-label="Dismiss"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </AnimatePresence>
    </Ctx.Provider>
  );
}

export function useToast() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useToast outside provider");
  return c;
}

// Fallback for non-React contexts
export function toast(msg: string) {
  console.error(msg);
}
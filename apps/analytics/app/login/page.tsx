"use client";
import { useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { TextField, InputAdornment, IconButton } from "@mui/material";
import { Loader2, Lock, Mail, Eye, EyeOff, Shield, BarChart3, Zap } from "lucide-react";

export default function LoginPage() {
  const { login } = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const submit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      toast((err as { message?: string })?.message || "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* Left illustration panel - Desktop */}
      <div className="hidden lg:flex lg:w-1/2 flex-col items-center justify-center p-12 bg-white border-r border-slate-200 relative overflow-hidden">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 max-w-md w-full text-center"
        >
          {/* Logo/Icon stack */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="flex items-center justify-center gap-3 mb-6"
          >
            <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center shadow-[0_4px_14px_rgba(79,70,229,0.3)]">
              <BarChart3 className="w-6 h-6 text-white" />
            </div>
            <div className="w-12 h-12 rounded-xl bg-savings flex items-center justify-center shadow-[0_4px_14px_rgba(16,185,129,0.3)]">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <div className="w-12 h-12 rounded-xl bg-emergency flex items-center justify-center shadow-[0_4px_14px_rgba(244,63,94,0.3)]">
              <Shield className="w-6 h-6 text-white" />
            </div>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="text-3xl lg:text-4xl font-bold text-slate-900 mb-3 tracking-tight"
          >
            PocketWise Analytics
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="text-lg text-slate-500 mb-10 max-w-sm mx-auto leading-relaxed"
          >
            Internal dashboard for the founding team. Track signups, revenue, savings goals, and wallet metrics in real-time.
          </motion.p>

          {/* Main illustration */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="relative mx-auto mb-10"
          >
            <Image
              src="/analytics_login.svg"
              alt="PocketWise Analytics Dashboard Preview"
              width={520}
              height={420}
              className="relative rounded-2xl shadow-[0_20px_40px_rgba(15,23,42,0.15)] border border-slate-200/50"
              priority
            />
          </motion.div>

          {/* Feature highlights */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-3 gap-4 text-center pt-6 border-t border-slate-200/50"
          >
            <div className="p-3">
              <div className="w-10 h-10 mx-auto mb-2 rounded-lg bg-primary/10 flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-primary" />
              </div>
              <p className="text-xs font-medium text-slate-600">Real-time Metrics</p>
            </div>
            <div className="p-3">
              <div className="w-10 h-10 mx-auto mb-2 rounded-lg bg-savings/10 flex items-center justify-center">
                <Zap className="w-5 h-5 text-savings" />
              </div>
              <p className="text-xs font-medium text-slate-600">Live Updates</p>
            </div>
            <div className="p-3">
              <div className="w-10 h-10 mx-auto mb-2 rounded-lg bg-emergency/10 flex items-center justify-center">
                <Shield className="w-5 h-5 text-emergency" />
              </div>
              <p className="text-xs font-medium text-slate-600">Secure Access</p>
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* Right login panel */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md">
          {/* Mobile illustration - Top */}
          <div className="lg:hidden mb-8 relative">
            <Image
              src="/analytics_login.svg"
              alt="PocketWise Analytics"
              width={320}
              height={260}
              className="relative mx-auto rounded-2xl shadow-[0_12px_24px_rgba(15,23,42,0.1)] border border-slate-200/50"
            />
          </div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
            className="bg-white rounded-2xl border border-slate-200/70 shadow-[0_4px_24px_rgba(15,23,42,0.06)] p-8 lg:p-10 relative overflow-hidden"
          >
            {/* Subtle top accent bar */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-primary" />

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="text-center mb-8"
            >
              <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight">Welcome back</h1>
              <p className="text-slate-500 text-sm mt-2">Sign in to access your analytics dashboard</p>
            </motion.div>

            <AnimatePresence mode="wait">
              <form onSubmit={submit} className="space-y-5" noValidate>
                {/* Email */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="relative"
                >
                  <TextField
                    fullWidth
                    id="email"
                    type="email"
                    label="Email address"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onFocus={() => setFocusedField('email')}
                    onBlur={() => setFocusedField(null)}
                    placeholder="Email address"
                    autoComplete="email"
                    disabled={loading}
                    variant="outlined"
                    // @ts-expect-error - MUI v9 TextField types don't properly infer InputProps with variant
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Mail
                            className={`transition-colors duration-200 ${
                              focusedField === 'email' ? 'text-primary' : 'text-slate-400'
                            }`}
                            size={18}
                            aria-hidden="true"
                          />
                        </InputAdornment>
                      ),
                    }}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: '12px',
                        backgroundColor: focusedField === 'email' ? '#fff' : '#f8fafc',
                        '&:hover fieldset': {
                          borderColor: '#cbd5e1',
                        },
                        '&.Mui-focused fieldset': {
                          borderColor: '#4f46e5',
                          borderWidth: 2,
                        },
                        '& fieldset': {
                          borderColor: '#e2e8f0',
                          transition: 'all 0.2s ease',
                        },
                        '&.Mui-disabled': {
                          backgroundColor: '#f1f5f9',
                        },
                      },
                      '& .MuiInputLabel-root': {
                        color: '#64748b',
                        '&.Mui-focused': {
                          color: '#4f46e5',
                        },
                      },
                      '& .MuiInputBase-input': {
                        padding: '14px 14px',
                        fontSize: '0.875rem',
                      },
                    }}
                  />
                </motion.div>

                {/* Password */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="relative"
                >
                  <TextField
                    fullWidth
                    id="password"
                    type={showPassword ? "text" : "password"}
                    label="Password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onFocus={() => setFocusedField('password')}
                    onBlur={() => setFocusedField(null)}
                    placeholder="Password"
                    autoComplete="current-password"
                    disabled={loading}
                    variant="outlined"
                    // @ts-expect-error - MUI v9 TextField types don't properly infer InputProps with variant
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Lock
                            className={`transition-colors duration-200 ${
                              focusedField === 'password' ? 'text-primary' : 'text-slate-400'
                            }`}
                            size={18}
                            aria-hidden="true"
                          />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            edge="end"
                            sx={{ color: '#94a3b8', '&:hover': { color: '#475569' } }}
                          >
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: '12px',
                        backgroundColor: focusedField === 'password' ? '#fff' : '#f8fafc',
                        '&:hover fieldset': {
                          borderColor: '#cbd5e1',
                        },
                        '&.Mui-focused fieldset': {
                          borderColor: '#4f46e5',
                          borderWidth: 2,
                        },
                        '& fieldset': {
                          borderColor: '#e2e8f0',
                          transition: 'all 0.2s ease',
                        },
                        '&.Mui-disabled': {
                          backgroundColor: '#f1f5f9',
                        },
                      },
                      '& .MuiInputLabel-root': {
                        color: '#64748b',
                        '&.Mui-focused': {
                          color: '#4f46e5',
                        },
                      },
                      '& .MuiInputBase-input': {
                        padding: '14px 14px',
                        fontSize: '0.875rem',
                      },
                    }}
                  />
                </motion.div>

                {/* Submit */}
                <motion.button
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-primary text-white font-semibold py-3.5 hover:bg-primary-dark disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all duration-200 shadow-[0_4px_14px_rgba(79,70,229,0.3)] hover:shadow-[0_6px_20px_rgba(79,70,229,0.4)] active:scale-[0.98]"
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  style={{ WebkitTapHighlightColor: 'transparent' }}
                >
                  {loading && <Loader2 className="animate-spin" size={18} />}
                  <span>{loading ? "Signing in..." : "Sign in"}</span>
                </motion.button>
              </form>
            </AnimatePresence>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7, duration: 0.3 }}
              className="mt-6 text-center text-xs text-slate-400"
            >
              Internal use only
            </motion.p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
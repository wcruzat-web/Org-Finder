import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, Loader2, Shield, CheckCircle, Sparkles } from "lucide-react";
import supabase from "../lib/supabase";

import sky from "../../../../assets/header/sky.svg";
import stars from "../../../../assets/header/stars.svg";
import mountainsBack from "../../../../assets/header/mountains-back.svg";
import mountainsFront from "../../../../assets/header/mountains-front.svg";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({ email, password });

      if (loginError) throw loginError;

      const { data: account, error: accountError } = await supabase
        .from("accounts")
        .select("role")
        .eq("auth_user_id", data.user.id)
        .single();

      if (accountError) throw accountError;

      if (account.role !== "admin") {
        await supabase.auth.signOut();
        throw new Error("Access denied. Admin accounts only.");
      }

      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Unable to log in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen grid grid-cols-1 md:grid-cols-[1.1fr_0.9fr] bg-primary font-ui">
      {/* LEFT HERO PANEL */}
      <section className="relative min-h-[390px] md:min-h-screen overflow-hidden bg-gradient-to-br from-accent-bg via-bg-secondary to-info-bg px-7 py-8 md:px-[7%] md:py-[42px] text-primary">
        {/* Subtle background pattern */}
        <div className="absolute inset-0 opacity-20">
          <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              <pattern id="dots" width="20" height="20" patternUnits="userSpaceOnUse">
                <circle cx="10" cy="10" r="1" fill="currentColor" />
              </pattern>
            </defs>
            <rect width="100" height="100" fill="url(#dots)" />
          </svg>
        </div>

        {/* Decorative blobs */}
        <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-accent/20 blur-3xl" />
        <div className="absolute -bottom-20 -left-20 w-72 h-72 rounded-full bg-info/15 blur-3xl" />

        <img src={sky} alt="" className="absolute inset-0 w-full h-full object-cover pointer-events-none opacity-30" />
        <img src={stars} alt="" className="absolute top-0 left-0 w-full h-[65%] object-contain object-top pointer-events-none opacity-40" />
        <img src={mountainsBack} alt="" className="absolute bottom-0 left-0 w-full h-auto pointer-events-none opacity-50" />
        <img src={mountainsFront} alt="" className="absolute bottom-0 left-0 w-full h-auto pointer-events-none" />

        <header className="relative z-10 flex items-center gap-3">
          <div className="w-[43px] h-[43px] grid place-items-center rounded-xl bg-accent text-on-accent text-[15px] font-extrabold font-display shadow-lg">
            OF
          </div>
          <div>
            <strong className="block text-[19px] tracking-wide font-display">OrgFinder</strong>
            <small className="block mt-0.5 text-[11px] text-muted">
              Student organization hub
            </small>
          </div>
        </header>

        <div className="relative z-10 max-w-[570px] mt-[60px] md:mt-[145px]">
          <p className="text-accent text-[11px] font-bold tracking-[2px] uppercase">
            YOUR CAMPUS. YOUR COMMUNITY.
          </p>

          <h1 className="max-w-[530px] mt-[18px] mb-[18px] text-[36px] sm:text-[42px] md:text-[55px] leading-[1.13] font-bold font-display text-primary">
            Manage your campus community in one place.
          </h1>

          <p className="max-w-[470px] text-[13px] sm:text-[15px] leading-[1.8] text-tertiary">
            Welcome to the OrgFinder administration portal. Sign in to manage
            organizations, accounts, vacancies, and announcements.
          </p>

          {/* Feature highlights */}
          <div className="mt-10 flex flex-wrap gap-3">
            {[
              { icon: Shield, label: "Secure Access" },
              { icon: CheckCircle, label: "Real-time Data" },
              { icon: Sparkles, label: "Modern Interface" },
            ].map((item, index) => (
              <div key={index} className="flex items-center gap-2 text-sm text-tertiary bg-secondary/80 backdrop-blur-sm px-3 py-2 rounded-lg border border-subtle shadow-sm">
                <item.icon size={16} className="text-accent" strokeWidth={2} />
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* RIGHT LOGIN PANEL */}
      <section className="flex items-center justify-center min-h-[520px] px-6 py-12 sm:px-12 bg-primary relative overflow-hidden md:min-h-screen">
        <div className="relative z-10 w-full max-w-[420px]">
          {/* Mobile Hero */}
          <div className="md:hidden mb-8 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-accent flex items-center justify-center shadow-lg">
              <span className="text-2xl font-extrabold font-display text-on-accent">OF</span>
            </div>
            <h2 className="font-display font-bold text-2xl text-primary mb-2">OrgFinder</h2>
            <p className="text-tertiary text-sm">Admin Console</p>
          </div>

          <div className="flex items-center gap-2 mb-8 text-muted text-[10px] font-bold tracking-[1.5px] uppercase">
            <span className="w-2 h-2 rounded-full bg-emerald" />
            ADMINISTRATOR ACCESS
          </div>

          <h2 className="font-display font-bold text-3xl text-primary mb-2">
            Welcome back
          </h2>

          <p className="mb-8 text-sm leading-relaxed text-tertiary">
            Sign in to your OrgFinder admin account.
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col" noValidate>
            <div className="form-group">
              <label htmlFor="email" className="label">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                placeholder="Enter your email address"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="input input-lg"
                disabled={loading}
                autoFocus
              />
            </div>

            <div className="form-group">
              <label htmlFor="password" className="label">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="input input-lg pr-12"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted hover:text-primary transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff size={18} strokeWidth={2} />
                  ) : (
                    <Eye size={18} strokeWidth={2} />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="form-group card border-error-border bg-error-bg p-3 flex items-start gap-3 animate-slideUp" role="alert">
                <svg className="w-5 h-5 text-error flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <p className="text-error text-sm">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary btn-lg mt-2 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" strokeWidth={2} />
                  Signing in...
                </>
              ) : (
                "Sign in"
              )}
            </button>
          </form>

          <p className="mt-10 text-center text-xs text-muted">
            OrgFinder Administration Portal
          </p>

          {/* Footer links */}
          <div className="mt-8 flex justify-center gap-6 text-xs text-muted">
            <a href="#" className="hover:text-primary transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-primary transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-primary transition-colors">Support</a>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Login;
import React, { useState } from "react";
import {
  Zap,
  CheckCircle2,
  Circle,
  Sparkles,
  ShieldCheck,
  Clock,
  Layers,
  Flame,
} from "lucide-react";

const INITIAL_DEMO_TASKS = [
  {
    id: 1,
    title: "Finalize Q4 sprint roadmap",
    priority: "High",
    due: "Today, 4:00 PM",
    done: true,
  },
  {
    id: 2,
    title: "Review team UI pull requests",
    priority: "Medium",
    due: "Today, 6:30 PM",
    done: false,
  },
  {
    id: 3,
    title: "Prepare weekly standup notes",
    priority: "Low",
    due: "Tomorrow",
    done: false,
  },
];

const PRIORITY_BADGE = {
  High: "bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/30",
  Medium: "bg-purple-500/20 text-purple-200 border-purple-400/30",
  Low: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30",
};

const HERO_COPY = {
  login: {
    badge: "Welcome back to clarity",
    title: "Pick up right where your focus left off.",
    subtitle:
      "Organize priorities, hit deadlines effortlessly, and keep every project moving forward in one calm workspace.",
  },
  signup: {
    badge: "Start free in seconds",
    title: "Turn scattered to-dos into daily momentum.",
    subtitle:
      "Join Taskly to organize tasks by priority, track completion streaks, and collaborate stress-free.",
  },
  otp: {
    badge: "Protected workspace",
    title: "One quick step to secure your account.",
    subtitle:
      "We verify your email with a one-time passcode so your tasks and team activity always stay safe.",
  },
};

/**
 * Shared split-screen authentication layout featuring an interactive Taskly
 * preview showcase on desktop and an elevated form card on all viewports.
 */
const AuthLayout = ({ mode = "login", onSwitchMode, children }) => {
  const [demoTasks, setDemoTasks] = useState(INITIAL_DEMO_TASKS);
  const copy = HERO_COPY[mode] || HERO_COPY.login;

  const toggleDemoTask = (id) => {
    setDemoTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, done: !task.done } : task
      )
    );
  };

  const completedCount = demoTasks.filter((t) => t.done).length;
  const progress = Math.round((completedCount / demoTasks.length) * 100);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-gradient-to-br from-purple-50 via-white to-fuchsia-50 font-sans selection:bg-purple-200 selection:text-purple-900">
      {/* Left Brand & Interactive Showcase Panel (Desktop) */}
      <aside className="hidden lg:flex lg:w-[48%] xl:w-1/2 relative overflow-hidden bg-gradient-to-br from-slate-950 via-purple-950 to-indigo-950 text-white p-10 xl:p-14 flex-col justify-between">
        {/* Ambient Decorative Glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-fuchsia-500/20 blur-3xl animate-floatSlow"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-10 -right-24 w-96 h-96 rounded-full bg-purple-500/25 blur-3xl animate-floatSlow"
          style={{ animationDelay: "3s" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(rgba(255,255,255,0.22) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        {/* Brand Header */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative w-11 h-11 flex items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500 via-purple-500 to-indigo-500 shadow-lg shadow-fuchsia-500/30">
              <Zap className="w-6 h-6 text-white" />
              <span className="absolute -bottom-1 -right-1 w-3 h-3 bg-emerald-400 rounded-full border-2 border-slate-950" />
            </div>
            <div>
              <span className="text-2xl font-extrabold tracking-wide bg-gradient-to-r from-white via-purple-100 to-fuchsia-200 bg-clip-text text-transparent">
                Taskly
              </span>
              <p className="text-xs text-purple-200/80 font-medium tracking-wide">
                Do more, stress less
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-white/10 border border-white/15 text-purple-100 backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 text-fuchsia-300" />
            Smart Workspace
          </span>
        </div>

        {/* Hero Copy + Interactive Preview Card */}
        <div className="relative z-10 my-auto py-8 space-y-8 max-w-lg">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-fuchsia-300">
              <Flame className="w-3.5 h-3.5" />
              {copy.badge}
            </span>
            <h1 className="text-3xl xl:text-4xl font-bold leading-tight tracking-tight text-white">
              {copy.title}
            </h1>
            <p className="text-sm xl:text-base text-purple-100/75 leading-relaxed">
              {copy.subtitle}
            </p>
          </div>

          {/* Interactive Mini Task Preview */}
          <div className="rounded-2xl bg-white/10 backdrop-blur-xl border border-white/15 p-5 shadow-2xl shadow-black/30 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-purple-200/80 uppercase tracking-wider">
                  Interactive Preview
                </p>
                <h2 className="text-sm font-semibold text-white">
                  Today&apos;s Focus Board
                </h2>
              </div>
              <div className="text-right">
                <span className="text-lg font-bold text-fuchsia-300">
                  {progress}%
                </span>
                <p className="text-[11px] text-purple-200/70">
                  {completedCount}/{demoTasks.length} done
                </p>
              </div>
            </div>

            {/* Live Progress Bar */}
            <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-fuchsia-400 via-purple-400 to-indigo-400 transition-all duration-500 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>

            {/* Clickable Demo Tasks */}
            <div className="space-y-2.5">
              {demoTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => toggleDemoTask(task.id)}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-all duration-200 cursor-pointer group ${
                    task.done
                      ? "bg-white/5 border-white/10 opacity-75"
                      : "bg-white/10 border-white/20 hover:bg-white/15 hover:border-purple-300/40"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {task.done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 transition-transform group-hover:scale-110" />
                    ) : (
                      <Circle className="w-4 h-4 text-purple-300 shrink-0 transition-transform group-hover:scale-110" />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-medium truncate ${
                          task.done
                            ? "line-through text-purple-200/60"
                            : "text-white"
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="text-[11px] text-purple-200/60 flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" />
                        {task.due}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${
                      PRIORITY_BADGE[task.priority]
                    }`}
                  >
                    {task.priority}
                  </span>
                </button>
              ))}
            </div>

            <p className="text-[11px] text-purple-200/65 text-center pt-0.5">
              Click any task above to preview live progress tracking
            </p>
          </div>
        </div>

        {/* Bottom Feature Highlights */}
        <div className="relative z-10 grid grid-cols-3 gap-3 pt-4 border-t border-white/10 text-xs text-purple-100/80">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-fuchsia-300 shrink-0" />
            <span>Priority Filters</span>
          </div>
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-purple-300 shrink-0" />
            <span>Instant Updates</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>OTP Protected</span>
          </div>
        </div>
      </aside>

      {/* Right Auth Form Panel */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:px-6 lg:px-10 relative overflow-hidden">
        {/* Soft Background Accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 right-0 w-72 h-72 rounded-full bg-fuchsia-200/40 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-0 w-72 h-72 rounded-full bg-purple-200/40 blur-3xl"
        />

        <div className="relative z-10 w-full max-w-md space-y-6 animate-fadeSlideUp">
          {/* Mobile Brand Header */}
          <div className="flex lg:hidden items-center justify-center gap-3">
            <div className="relative w-10 h-10 flex items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500 via-purple-500 to-indigo-500 shadow-lg shadow-purple-500/25">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-2xl font-extrabold bg-gradient-to-r from-fuchsia-600 to-purple-600 bg-clip-text text-transparent tracking-wide">
                Taskly
              </span>
              <p className="text-xs text-gray-500 font-medium">
                Do more, stress less
              </p>
            </div>
          </div>

          {/* Card Container */}
          <div className="bg-white/90 backdrop-blur-xl rounded-3xl shadow-2xl shadow-purple-900/10 border border-purple-100 p-6 sm:p-8 space-y-6">
            {/* Mode Switcher Tabs (Login / Signup) */}
            {(mode === "login" || mode === "signup") && onSwitchMode && (
              <div className="grid grid-cols-2 p-1 rounded-xl bg-purple-50/90 border border-purple-100">
                <button
                  type="button"
                  onClick={mode === "signup" ? onSwitchMode : undefined}
                  className={`py-2 text-sm font-semibold rounded-lg transition-all duration-200 cursor-pointer ${
                    mode === "login"
                      ? "bg-white text-purple-700 shadow-sm"
                      : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={mode === "login" ? onSwitchMode : undefined}
                  className={`py-2 text-sm font-semibold rounded-lg transition-all duration-200 cursor-pointer ${
                    mode === "signup"
                      ? "bg-white text-purple-700 shadow-sm"
                      : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  Create Account
                </button>
              </div>
            )}

            {children}
          </div>

          <p className="text-center text-xs text-gray-400">
            Secure authentication powered by Taskly
          </p>
        </div>
      </main>
    </div>
  );
};

export default AuthLayout;

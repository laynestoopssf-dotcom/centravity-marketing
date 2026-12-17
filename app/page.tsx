"use client";

import React, { useEffect, useState, FormEvent } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Building2,
  Calculator,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Compass,
  Cpu,
  ExternalLink,
  Eye,
  EyeOff,
  FileDown,
  FileText,
  Gauge,
  HeartHandshake,
  Hourglass,
  Layers,
  LineChart,
  Mail,
  MessageSquare,
  MoreHorizontal,
  PhoneCall,
  PieChart,
  PiggyBank,
  PlayCircle,
  Shield,
  ShieldCheck,
  Sparkles,
  Swords,
  Target,
  TrendingUp,
  Trophy,
  Users,
  Wallet,
  X,
} from "lucide-react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const APP_URL = "https://app.centravityhq.com";

// Live Beta 2.0 cohort feed (see centravity-app's app/api/cohort-status/route.ts). Public,
// aggregate-only, CORS-limited to the centravityhq.com origins - this fetch is a no-op 404/CORS
// failure in local dev and that's expected; it only resolves once this page is actually served
// from centravityhq.com or www.centravityhq.com.
const COHORT_STATUS_URL = "https://app.centravityhq.com/api/cohort-status";

// Public, no-email-required one-click entry into the read-only Evergreen Demo Agency (see
// centravity-app's app/demo/route.ts) - signs the visitor in as a dedicated read-only viewer and
// redirects straight to /dashboard. Safe to link to directly from anywhere on this page.
const DEMO_URL = "https://app.centravityhq.com/demo";

// Flip this on the day Layne's 90-second walkthrough is ready - the "Watch the Walkthrough"
// trigger and modal render nothing at all while it's empty, so there's nothing to hide/unhide
// elsewhere in the page.
const LAUNCH_VIDEO_URL = "";

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "Gameplan", href: "#gameplan" },
  { label: "Coaching", href: "#coaching" },
  { label: "Roles", href: "#roles" },
  { label: "Pricing", href: "#pricing" },
] as const;

const FEATURES = [
  {
    icon: Trophy,
    title: "Data-Driven Motivation",
    body: "While the dashboard gives you the 10,000-foot view, the gamified leaderboards translate those big revenue goals into clear, bite-sized daily targets for your producers.",
    iconClass: "bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white",
  },
  {
    icon: Calculator,
    title: "Built from the Desk, Not Silicon Valley",
    body: "Engineered specifically to handle the unique math of a multi-line insurance agency. We decouple Life & Health commissions from your P&C book entirely, eliminating the need for messy side-spreadsheets.",
    iconClass: "bg-purple-50 text-purple-600 group-hover:bg-purple-600 group-hover:text-white",
  },
  {
    icon: LineChart,
    title: "Active Course-Correction",
    body: "Stop waiting for month-end reports to realize you missed a tier. Centravity constantly recalculates your trajectory based on today's bound policies.",
    iconClass: "bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white",
  },
] as const;

const ROLE_TILES = [
  {
    icon: Target,
    role: "Sales Producers",
    title: "Know exactly where you stand—today.",
    body: "Real-time tracking for outbound calls, quoting KPIs, and pace to goal. No end-of-week surprises. No guessing if you're winning the day.",
    Visual: LivePacingVisual,
    iconClass: "bg-blue-50 text-blue-600",
    hoverBorder: "hover:border-blue-200",
  },
  {
    icon: Briefcase,
    role: "Office Managers & Operations",
    title: "Pipeline clarity without the chase.",
    body: "Clear workflow visibility across quotes, apps, and binds. Spot bottlenecks early and keep the floor moving—without hovering over every desk.",
    Visual: RollingMetricsVisual,
    iconClass: "bg-purple-50 text-purple-600",
    hoverBorder: "hover:border-purple-200",
  },
  {
    icon: Users,
    role: "Agency Owners",
    title: "Move from boss to mentor.",
    body: "Intuitive performance insights that power coaching conversations—not interrogation. Lead with data, develop people, grow production.",
    Visual: TeamVisibilityVisual,
    iconClass: "bg-emerald-50 text-emerald-600",
    hoverBorder: "hover:border-emerald-200",
  },
] as const;

const TREND_DATA = [
  { name: "Wk 1", Pacing: 58, Goal: 65 },
  { name: "Wk 2", Pacing: 64, Goal: 68 },
  { name: "Wk 3", Pacing: 70, Goal: 72 },
  { name: "Wk 4", Pacing: 79, Goal: 76 },
  { name: "Wk 5", Pacing: 88, Goal: 80 },
  { name: "Wk 6", Pacing: 96, Goal: 84 },
  { name: "Wk 7", Pacing: 104, Goal: 88 },
] as const;

// Year-end goal trajectory - same chart shape as TREND_DATA above, re-labeled to the annual view
// used in the Annual Pacing / IPS / Multi-Office controls visual.
const ANNUAL_TREND_DATA = [
  { name: "Jan", Pacing: 8, Goal: 8 },
  { name: "Mar", Pacing: 24, Goal: 25 },
  { name: "May", Pacing: 44, Goal: 42 },
  { name: "Jul", Pacing: 61, Goal: 58 },
  { name: "Sep", Pacing: 79, Goal: 75 },
  { name: "Nov", Pacing: 97, Goal: 92 },
] as const;

/** Demo data only - zero client PII. Styled after the real Scoreboard's "Jordan Price" style roster. */
const SCOREBOARD_RANGES = ["Daily", "Weekly", "MTD"] as const;
type ScoreboardRange = (typeof SCOREBOARD_RANGES)[number];

const SCOREBOARD_BY_RANGE: Record<
  ScoreboardRange,
  { outbound: number; quotes: number; bound: number; premium: string; pace: number }
> = {
  Daily: { outbound: 42, quotes: 9, bound: 4, premium: "$2,150", pace: 104 },
  Weekly: { outbound: 211, quotes: 46, bound: 18, premium: "$11,400", pace: 96 },
  MTD: { outbound: 884, quotes: 193, bound: 71, premium: "$44,850", pace: 101 },
};

const PRODUCTION_ROSTER = [
  { name: "Jordan Price", apps: 6, premium: 4200 },
  { name: "Sam Rivera", apps: 4, premium: 2850 },
  { name: "Casey Nguyen", apps: 3, premium: 1975 },
] as const;

const NOT_SOLD_YET = [
  { label: "Quoted — Auto Bundle", age: "2d", premium: 1240 },
  { label: "Quoted — Commercial GL", age: "5d", premium: 3600 },
  { label: "Quoted — Home + Umbrella", age: "1d", premium: 980 },
] as const;

const CONTACT_METHOD_SNAPSHOT = [
  { method: "Phone", Icon: PhoneCall, closeRate: 38 },
  { method: "Text", Icon: MessageSquare, closeRate: 44 },
  { method: "Email", Icon: Mail, closeRate: 22 },
  { method: "Other", Icon: MoreHorizontal, closeRate: 17 },
] as const;

const COMMISSION_LINES = [
  { label: "Auto Apps", value: 34, target: 40, color: "bg-blue-500" },
  { label: "Fire Apps", value: 21, target: 30, color: "bg-red-500" },
  { label: "Commercial Apps", value: 14, target: 20, color: "bg-indigo-500" },
  { label: "Life Apps", value: 9, target: 15, color: "bg-amber-500" },
  { label: "Health Apps", value: 18, target: 25, color: "bg-emerald-500" },
] as const;

const IPS_SNAPSHOT = { newMoney: 128400, deposits: 11, accounts: 7 };

const OFFICE_ROOFTOPS = ["Downtown", "Westside", "Eastgate"] as const;

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

/**
 * Hero + Features: literal clone of the Agent Dashboard's Floor Scoreboard - a live Daily/Weekly/MTD
 * toggle, the shared "Today's Production" roster, a Not-Sold-Yet pipeline strip (the same
 * not-yet-converted quotes every producer and their manager both see), and a Contact Method
 * attribution row (Phone/Text/Email/Other close rates). All data below is 100% fake demo data.
 */
function FloorScoreboardVisual() {
  const [range, setRange] = useState<ScoreboardRange>("MTD");
  const snapshot = SCOREBOARD_BY_RANGE[range];

  return (
    <div className="min-w-0 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl">
      {/* Window chrome */}
      <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-gray-200" />
          <span className="h-2.5 w-2.5 rounded-full bg-gray-200" />
          <span className="h-2.5 w-2.5 rounded-full bg-gray-200" />
        </div>
        <span className="text-[11px] font-bold text-gray-500">Floor Scoreboard</span>
        <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
          Demo Data
        </span>
      </div>

      <div className="space-y-3 p-4 sm:p-5">
        {/* Daily / Weekly / MTD toggle */}
        <div className="flex items-center gap-1 rounded-xl bg-gray-100 p-1">
          {SCOREBOARD_RANGES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`flex-1 rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                range === r ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        {/* KPI tiles */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <div className="rounded-xl border border-gray-100 bg-white p-3 shadow-sm">
            <div className="mb-2 flex items-center gap-1.5">
              <span className="rounded-lg bg-blue-50 p-1 text-blue-500">
                <PhoneCall size={12} aria-hidden />
              </span>
              <span className="text-[8px] font-bold uppercase tracking-wide text-gray-400">Outbound</span>
            </div>
            <p className="text-lg font-black text-gray-900">{snapshot.outbound}</p>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-gray-100">
              <div className="h-1.5 rounded-full bg-blue-500" style={{ width: "78%" }} />
            </div>
          </div>
          <div className="rounded-xl border border-gray-100 bg-white p-3 shadow-sm">
            <div className="mb-2 flex items-center gap-1.5">
              <span className="rounded-lg bg-purple-50 p-1 text-purple-500">
                <FileText size={12} aria-hidden />
              </span>
              <span className="text-[8px] font-bold uppercase tracking-wide text-gray-400">Quotes</span>
            </div>
            <p className="text-lg font-black text-gray-900">{snapshot.quotes}</p>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-gray-100">
              <div className="h-1.5 rounded-full bg-purple-500" style={{ width: "60%" }} />
            </div>
          </div>
          <div className="rounded-xl border border-gray-100 bg-white p-3 shadow-sm">
            <div className="mb-2 flex items-center gap-1.5">
              <span className="rounded-lg bg-emerald-50 p-1 text-emerald-500">
                <ShieldCheck size={12} aria-hidden />
              </span>
              <span className="text-[8px] font-bold uppercase tracking-wide text-gray-400">Bound</span>
            </div>
            <p className="text-lg font-black text-gray-900">{snapshot.bound}</p>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-gray-100">
              <div className="h-1.5 rounded-full bg-emerald-500" style={{ width: "80%" }} />
            </div>
          </div>
        </div>

        {/* Dark elevated "Premium" tile - literal clone of the gray-900 card pattern */}
        <div className="rounded-xl border border-gray-800 bg-gray-900 p-3.5 text-white">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[9px] font-bold uppercase tracking-wide text-gray-500">{range} Premium</span>
            <span className="text-[9px] font-bold uppercase tracking-wide text-gray-500">Pace {snapshot.pace}%</span>
          </div>
          <p className="text-xl font-black text-white">{snapshot.premium}</p>
          <div className="mt-2 h-1.5 w-full rounded-full bg-gray-800">
            <div className="h-1.5 rounded-full bg-gray-500" style={{ width: `${Math.min(100, snapshot.pace)}%` }} />
          </div>
        </div>

        {/* Today's Production roster - literal clone of the roster table */}
        <div className="overflow-hidden rounded-xl border border-gray-100">
          <div className="border-b border-gray-100 bg-gray-50 px-3 py-2">
            <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">Today&apos;s Production</p>
          </div>
          <table className="w-full text-left text-[10px]">
            <tbody className="divide-y divide-gray-50">
              {PRODUCTION_ROSTER.map((p) => (
                <tr key={p.name}>
                  <td className="px-3 py-2 font-bold text-gray-900">{p.name}</td>
                  <td className="px-3 py-2 text-center font-black text-emerald-600">{p.apps}</td>
                  <td className="px-3 py-2 text-right font-bold text-gray-600">${p.premium.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Not-Sold-Yet pipeline - the same shared conversion queue producers and managers both see */}
        <div className="overflow-hidden rounded-xl border border-amber-100 bg-amber-50/50">
          <div className="border-b border-amber-100 bg-amber-50 px-3 py-2">
            <p className="text-[9px] font-bold uppercase tracking-wider text-amber-700">Not-Sold-Yet Pipeline</p>
          </div>
          <ul className="divide-y divide-amber-100">
            {NOT_SOLD_YET.map((item) => (
              <li key={item.label} className="flex items-center justify-between px-3 py-1.5 text-[10px]">
                <span className="font-bold text-amber-900">{item.label}</span>
                <span className="flex items-center gap-2 font-semibold text-amber-600">
                  {item.age}
                  <span className="font-black text-amber-800">${item.premium.toLocaleString()}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Contact Method attribution - Phone / Text / Email / Other close rates */}
        <div className="grid grid-cols-4 gap-1.5">
          {CONTACT_METHOD_SNAPSHOT.map(({ method, Icon, closeRate }) => (
            <div key={method} className="rounded-lg border border-gray-100 bg-white px-1.5 py-2 text-center shadow-sm">
              <Icon size={12} className="mx-auto text-purple-500" aria-hidden />
              <p className="mt-1 text-[8px] font-bold uppercase tracking-wide text-gray-400">{method}</p>
              <p className="text-[11px] font-black text-emerald-600">{closeRate}%</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Micro-visual: flat live pacing bar, matching the Outbound tile's blue progress bar */
function LivePacingVisual() {
  return (
    <div className="mt-5 rounded-xl border border-gray-100 bg-gray-50 p-4">
      <div className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-wide text-gray-400">
        <span>Outbound Pace</span>
        <span className="text-blue-600">92%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-gray-200">
        <div className="h-full w-[92%] rounded-full bg-blue-500" />
      </div>
    </div>
  );
}

/** Micro-visual: flat rolling trend line, matching the Quotes chart's purple stroke */
function RollingMetricsVisual() {
  return (
    <div className="mt-5 rounded-xl border border-gray-100 bg-gray-50 p-4">
      <div className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-wide text-gray-400">
        <span>30-Day Trend</span>
        <span className="text-purple-600">+18%</span>
      </div>
      <svg viewBox="0 0 96 32" className="h-8 w-full" preserveAspectRatio="none" aria-hidden>
        <polyline
          points="0,28 12,24 24,26 36,18 48,20 60,12 72,14 84,6 96,8"
          fill="none"
          stroke="#8b5cf6"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="96" cy="8" r="2.5" fill="#8b5cf6" />
      </svg>
    </div>
  );
}

/** Micro-visual: overlapping team avatars, matching the Bound/emerald active-state theme */
function TeamVisibilityVisual() {
  return (
    <div className="mt-5 flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 p-4">
      <div className="flex -space-x-3">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={`h-8 w-8 rounded-full border-2 border-gray-50 ${
              i === 1 ? "bg-emerald-500 ring-2 ring-emerald-200" : "bg-gray-300"
            }`}
          />
        ))}
      </div>
      <span className="text-[11px] font-bold text-gray-500">4 producers online</span>
    </div>
  );
}

const GAMEPLAN_PRODUCERS = ["Jordan Price", "Sam Rivera", "Casey Nguyen"] as const;

type GpStatus = "Achieved" | "On Track" | "At Risk" | "Behind";
const GP_PILL: Record<GpStatus, string> = {
  Achieved: "border-transparent bg-emerald-600 text-white",
  "On Track": "border-emerald-200 bg-emerald-50 text-emerald-700",
  "At Risk": "border-amber-200 bg-amber-50 text-amber-700",
  Behind: "border-red-200 bg-red-50 text-red-700",
};
const GP_FILL: Record<GpStatus, string> = { Achieved: "bg-emerald-500", "On Track": "bg-emerald-500", "At Risk": "bg-amber-500", Behind: "bg-red-500" };

// Workday 13 of 22 (US office holidays excluded) -> Day 13 Benchmark (59%).
const GP_BENCHMARK = 59;
const GP_BENCHMARK_LABEL = "Day 13 Benchmark (59%)";

const GAMEPLAN_FUNNEL = [
  { label: "Outbound Activity", value: "292 of 286 · 102%", pct: 102, status: "Achieved", left: "Target achieved", right: "22.5/workday run-rate" },
  { label: "Quotes Logged", value: "95 of 88 · 108%", pct: 108, status: "Achieved", left: "Target achieved", right: "7.3/workday run-rate" },
  { label: "Bound Production", value: "15 of 32 · 47%", pct: 47, status: "At Risk", left: "1.7/workday across 10 workdays left", right: "$18,264 of $31,500 premium" },
] as const;

// Auto / Fire pace against the 60/40 split of Total Apps minus the Life target; Life paces its own quota.
const GAMEPLAN_LINES = [
  { label: "Auto", value: "4 of 18 · 22%", pct: 22, status: "Behind", left: "1.4/workday across 10 workdays left", right: "$3,912 premium · 60/40 P&C target" },
  { label: "Fire", value: "6 of 12 · 50%", pct: 50, status: "At Risk", left: "0.6/workday across 10 workdays left", right: "$7,513 premium · 60/40 P&C target" },
  { label: "Life", value: "3 of 2 · 150%", pct: 150, status: "Achieved", left: "Target achieved", right: "$3,278 premium · Custom target" },
] as const;

const GAMEPLAN_STANDINGS = [
  { name: "Jordan Price", items: 16, premium: "$21.6K" },
  { name: "Sam Rivera", items: 15, premium: "$18.3K" },
  { name: "Casey Nguyen", items: 13, premium: "$12.9K" },
  { name: "Riley Brooks", items: 12, premium: "$13.5K" },
] as const;

const GAMEPLAN_CONTRIBUTION = [
  { name: "Jordan Price", value: "$21.6K", pct: 33, fill: "bg-emerald-500" },
  { name: "Sam Rivera", value: "$18.3K", pct: 28, fill: "bg-indigo-500" },
  { name: "Riley Brooks", value: "$13.5K", pct: 20, fill: "bg-sky-500" },
  { name: "Casey Nguyen", value: "$12.9K", pct: 19, fill: "bg-amber-500" },
] as const;

function GpTick() {
  return <div className="absolute -top-1 -bottom-1 w-0.5 rounded-full bg-indigo-700" style={{ left: `calc(${GP_BENCHMARK}% - 1px)` }} title={GP_BENCHMARK_LABEL} />;
}

function GpGoalRow({ row }: { row: { label: string; value: string; pct: number; status: GpStatus; left: string; right: string } }) {
  return (
    <div>
      <div className="mb-1 flex items-start justify-between gap-2 text-[11px]">
        <span className="min-w-0">
          <span className="font-bold text-gray-900">{row.label}</span>{" "}
          <span className="font-semibold text-gray-500">{row.value}</span>
        </span>
        <span className={`shrink-0 rounded-full border px-2 py-px text-[9px] font-bold ${GP_PILL[row.status]}`}>{row.status}</span>
      </div>
      <div className="relative h-2 w-full rounded-full bg-gray-100">
        <div className={`absolute inset-y-0 left-0 rounded-full ${GP_FILL[row.status]}`} style={{ width: `${Math.min(100, row.pct)}%` }} />
        <GpTick />
      </div>
      <div className="mt-1 flex justify-between gap-2 text-[9px] font-semibold text-gray-500">
        <span>{row.left}</span>
        <span className="text-right">{row.right}</span>
      </div>
    </div>
  );
}

/** 360° pace ring: attainment stroke from 12 o'clock, the Day N Benchmark as a dot on the ring. */
function GpPaceRing({ pct }: { pct: number }) {
  const r = 48;
  const c = 2 * Math.PI * r;
  const a = (GP_BENCHMARK / 100) * 2 * Math.PI;
  return (
    <div className="relative mx-auto h-28 w-28 shrink-0">
      <svg viewBox="0 0 120 120" className="h-full w-full" role="img" aria-label={`${pct}% of goal; ${GP_BENCHMARK_LABEL}`}>
        <circle cx={60} cy={60} r={r} fill="none" strokeWidth={10} className="stroke-gray-100" />
        <circle cx={60} cy={60} r={r} fill="none" strokeWidth={10} strokeLinecap="round" strokeDasharray={`${(pct / 100) * c} ${c}`} transform="rotate(-90 60 60)" className="stroke-amber-500" />
        <circle cx={60 + r * Math.sin(a)} cy={60 - r * Math.cos(a)} r={4.5} strokeWidth={2} className="fill-indigo-700 stroke-white" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-black text-gray-900">{pct}%</span>
        <span className="text-[8px] font-black uppercase tracking-wider text-gray-500">Of Goal</span>
      </div>
    </div>
  );
}

/**
 * "My Gameplan": clone of the per-producer Gameplan - hero row (Comp & Tier Potential: Issued Pay MTD,
 * 90-Day Pending Hopper, Uncaptured Tier Bonus, Recent Policy Activity | the producer's Pace: 360° ring with
 * the Day N Benchmark dot plus the Activity-to-Bind Funnel), the 3-across Today's Playbook band with the
 * 2-Minute AI Spar bridge, then Product Line Pacing (Auto / Fire on the 60/40 P&C split, Life) beside Office
 * Contribution and Floor Standings, and the Owner/Manager Producer Desk Preview switcher. All data below is
 * 100% fake demo data.
 */
function GameplanVisual() {
  const [producerIndex, setProducerIndex] = useState(1);
  const [activityOpen, setActivityOpen] = useState(false);
  const producer = GAMEPLAN_PRODUCERS[producerIndex];
  const first = producer.split(" ")[0];
  const cycle = (delta: number) =>
    setProducerIndex((i) => (i + delta + GAMEPLAN_PRODUCERS.length) % GAMEPLAN_PRODUCERS.length);
  const card = "rounded-xl border border-gray-200 bg-white p-3";
  const cardTitle = "flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-gray-800";
  const eyebrow = "flex items-center gap-1 text-[9px] font-black uppercase tracking-wider";
  const maxItems = GAMEPLAN_STANDINGS[0].items;
  const focusIndex = GAMEPLAN_STANDINGS.findIndex((r) => r.name === producer);
  const chase =
    focusIndex === 0
      ? `${first} leads the pack by ${GAMEPLAN_STANDINGS[0].items - GAMEPLAN_STANDINGS[1].items} item`
      : `${first} is ${GAMEPLAN_STANDINGS[focusIndex - 1].items - GAMEPLAN_STANDINGS[focusIndex].items + 1} items from passing ${GAMEPLAN_STANDINGS[focusIndex - 1].name.split(" ")[0]} for #${focusIndex}`;

  return (
    <div className="min-w-0 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-bold text-gray-900">
          <Gauge className="text-emerald-500" size={20} aria-hidden />
          My Gameplan
        </h3>
        <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-gray-400">
          Demo Data
        </span>
      </div>

      {/* Owner/Manager "Showing: [Producer]" switcher */}
      <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5">
        <span className="text-[10px] font-black uppercase tracking-wider text-gray-800">Showing:</span>
        <button type="button" onClick={() => cycle(-1)} aria-label="Previous producer" className="rounded-lg border border-gray-200 bg-white p-1 text-gray-500 hover:bg-gray-100">
          <ChevronLeft size={14} aria-hidden />
        </button>
        <span className="min-w-[7rem] flex-1 truncate rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-center text-xs font-bold text-gray-900">{producer}</span>
        <button type="button" onClick={() => cycle(1)} aria-label="Next producer" className="rounded-lg border border-gray-200 bg-white p-1 text-gray-500 hover:bg-gray-100">
          <ChevronRight size={14} aria-hidden />
        </button>
        <span className="ml-auto hidden items-center gap-1 text-[10px] font-semibold text-gray-500 sm:flex">
          <Eye size={12} aria-hidden /> Producer Desk Preview
        </span>
      </div>

      {/* Row 1: Comp & Tier Potential | Pace */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,42fr)_minmax(0,58fr)]">
        <div className={`${card} flex flex-col gap-2`}>
          <p className={cardTitle}>
            <Wallet size={12} className="text-emerald-600" aria-hidden /> Comp &amp; Tier Potential
          </p>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2">
            <p className={`${eyebrow} text-emerald-700`}>
              <Wallet size={10} aria-hidden /> Issued Pay MTD
            </p>
            <p className="text-2xl font-black text-emerald-700">$1,405</p>
            <p className="text-[9px] font-semibold text-emerald-700">13 policies issued · Tier 3 of 4</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-dashed border-gray-300 px-2 py-1.5">
              <p className={`${eyebrow} text-gray-500`}>
                <Hourglass size={10} aria-hidden /> 90-Day Pending
              </p>
              <p className="text-base font-black text-gray-900">$373</p>
              <p className="text-[8px] font-semibold text-gray-500">3 policies awaiting issue</p>
            </div>
            <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-1.5">
              <p className={`${eyebrow} text-indigo-700`}>
                <Trophy size={10} aria-hidden /> Uncaptured Bonus
              </p>
              <p className="text-base font-black text-indigo-700">$239</p>
              <p className="text-[8px] font-semibold text-indigo-700">2 more Life/Health policies</p>
            </div>
          </div>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-px text-[9px] font-bold text-emerald-700">
              <TrendingUp size={10} aria-hidden /> +$311 since yesterday
            </span>
            <button
              type="button"
              onClick={() => setActivityOpen((o) => !o)}
              aria-expanded={activityOpen}
              className="flex items-center gap-0.5 text-[9px] font-bold text-indigo-700 hover:text-indigo-800"
            >
              Recent Policy Activity <ChevronDown size={11} className={activityOpen ? "rotate-180" : ""} aria-hidden />
            </button>
          </div>
          {activityOpen && (
            <ul className="space-y-0.5 text-[9px]">
              <li className="flex justify-between gap-1">
                <span className="font-semibold text-gray-700">Issued · Auto</span>
                <span className="font-bold text-emerald-700">+$186</span>
              </li>
              <li className="flex justify-between gap-1">
                <span className="font-semibold text-gray-700">Bound · Fire</span>
                <span className="font-semibold text-gray-500">~$125 pending</span>
              </li>
            </ul>
          )}
        </div>

        <div className={card}>
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className={cardTitle}>
              <Gauge size={12} className="text-emerald-600" aria-hidden /> {first}&apos;s Pace
            </p>
            <span className="text-[9px] font-semibold text-gray-500">Workday 13 of 22</span>
          </div>
          <div className="flex items-center gap-3">
            <GpPaceRing pct={52} />
            <div className="min-w-0 space-y-1">
              <p className="flex items-center gap-1 text-[9px] font-bold text-indigo-700">
                <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-indigo-700" /> {GP_BENCHMARK_LABEL}
              </p>
              <span className={`inline-block rounded-full border px-2 py-px text-[9px] font-bold ${GP_PILL["At Risk"]}`}>At Risk</span>
              <p className="text-[9px] font-semibold text-gray-500">Bound items + premium attainment</p>
            </div>
          </div>
          <div className="mt-2 space-y-2">
            {GAMEPLAN_FUNNEL.map((row) => (
              <GpGoalRow key={row.label} row={row} />
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Today's Playbook band */}
      <div className={`${card} mt-3`}>
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-1">
          <p className={cardTitle}>
            <ClipboardList size={12} className="text-emerald-600" aria-hidden /> Today&apos;s Playbook
          </p>
          <span className="text-[9px] font-semibold text-gray-500">4 of 7 paced targets on track</span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="flex flex-col gap-1 rounded-lg border border-indigo-200 bg-indigo-50 p-2">
            <p className={`${eyebrow} text-indigo-700`}>
              <Sparkles size={10} aria-hidden /> Next Tier
            </p>
            <p className="text-[10px] font-bold text-gray-900">2 more Life/Health policies unlock {first}&apos;s next tier</p>
            <p className="text-[9px] font-semibold text-indigo-700">+$239 upside</p>
          </div>
          <div className="flex flex-col gap-1 rounded-lg border border-amber-200 bg-amber-50 p-2">
            <p className={`${eyebrow} text-amber-700`}>
              <Target size={10} aria-hidden /> Daily Pace Recovery
            </p>
            <p className="text-[10px] font-bold text-gray-900">Auto</p>
            <p className="text-[9px] font-semibold text-amber-700">1.4/workday across 10 workdays left</p>
          </div>
          <div className="flex flex-col gap-1 rounded-lg border border-emerald-200 bg-emerald-50 p-2">
            <p className={`${eyebrow} text-emerald-700`}>
              <Swords size={10} aria-hidden /> Closest Target
            </p>
            <p className="text-[10px] font-bold text-gray-900">Fire: 6 to go (50% there)</p>
            <a href={DEMO_URL} className="mt-auto self-start rounded-md bg-emerald-600 px-2 py-1 text-[9px] font-bold text-white hover:bg-emerald-700">
              Run 2-Min AI Spar →
            </a>
          </div>
        </div>
      </div>

      {/* Row 3: Product Line Pacing | Office Contribution + Floor Standings */}
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,55fr)_minmax(0,45fr)]">
        <div className={card}>
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className={cardTitle}>
              <Layers size={12} className="text-indigo-600" aria-hidden /> Product Line Pacing
            </p>
            <span className="text-[9px] font-semibold text-gray-500">Bound items</span>
          </div>
          <div className="space-y-2.5">
            {GAMEPLAN_LINES.map((row) => (
              <GpGoalRow key={row.label} row={row} />
            ))}
          </div>
          <p className="mt-2 flex items-center gap-1 text-[9px] font-semibold text-gray-500">
            <span className="inline-block h-2.5 w-0.5 rounded-full bg-indigo-700" /> {GP_BENCHMARK_LABEL}
          </p>
        </div>

        <div className="min-w-0 space-y-3">
          <div className={card}>
            <p className={`${cardTitle} mb-2`}>
              <PieChart size={12} className="text-emerald-600" aria-hidden /> Office Contribution
            </p>
            <div className="flex h-2 w-full gap-px overflow-hidden rounded-full bg-gray-100">
              {GAMEPLAN_CONTRIBUTION.map((s) => (
                <div key={s.name} className={`h-full ${s.fill}`} style={{ width: `${s.pct}%` }} />
              ))}
            </div>
            <ul className="mt-2 space-y-0.5">
              {GAMEPLAN_CONTRIBUTION.map((s) => (
                <li key={s.name} className="flex items-center justify-between gap-1 text-[9px]">
                  <span className={`flex min-w-0 items-center gap-1 ${s.name === producer ? "font-black text-gray-900" : "font-semibold text-gray-700"}`}>
                    <span className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${s.fill}`} />
                    <span className="truncate">{s.name}</span>
                  </span>
                  <span className="shrink-0 font-semibold text-gray-500">
                    {s.value} • {s.pct}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className={card}>
            <p className={`${cardTitle} mb-2`}>
              <Trophy size={12} className="text-amber-600" aria-hidden /> Floor Standings
            </p>
            <p className="mb-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[9px] font-bold text-indigo-700">{chase}</p>
            <ol className="space-y-1">
              {GAMEPLAN_STANDINGS.map((r, i) => {
                const focus = r.name === producer;
                return (
                  <li key={r.name} className={`rounded-md px-1 py-0.5 ${focus ? "bg-emerald-50" : ""}`}>
                    <div className="flex items-center justify-between gap-1 text-[9px]">
                      <span className="flex min-w-0 items-center gap-1">
                        <span className={`w-4 shrink-0 font-black ${i === 0 ? "text-amber-600" : "text-gray-500"}`}>#{i + 1}</span>
                        <span className={`truncate ${focus ? "font-black text-emerald-700" : "font-semibold text-gray-800"}`}>{r.name}</span>
                      </span>
                      <span className="shrink-0 font-semibold text-gray-500">
                        <span className="font-black text-gray-900">{r.items}</span> • {r.premium}
                      </span>
                    </div>
                    <div className="ml-5 mt-0.5 h-1 rounded-full bg-gray-100">
                      <div className={`h-full rounded-full ${focus ? "bg-emerald-500" : "bg-indigo-400"}`} style={{ width: `${(r.items / maxItems) * 100}%` }} />
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>

      <p className="mt-4 text-center text-[11px] font-semibold text-gray-400">
        Try the Producer Desk Preview live in the{" "}
        <a href={DEMO_URL} className="font-bold text-purple-600 hover:text-purple-700">
          Demo
        </a>
        . Demo data for illustrative purposes only.
      </p>
    </div>
  );
}

/**
 * "Automated Commissions & 1-Click Payroll PDFs": literal clone of the Commission Engine - decoupled
 * multi-line comp, stacking Accelerators, the Earned (Issued) vs 90-Day Pending split, a docked
 * private bind-commission pop-up, and the Team Payroll / Producer Statement PDF export row.
 */
function CommissionEngineVisual() {
  return (
    <div className="relative min-w-0 overflow-visible rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <div className="mb-6 flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-bold text-gray-900">
          <Compass className="text-emerald-500" size={20} aria-hidden />
          Commission Engine
        </h3>
        <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-gray-400">
          Demo Data
        </span>
      </div>

      <div className="space-y-4">
        {COMMISSION_LINES.map((line) => (
          <div key={line.label}>
            <div className="mb-1.5 flex items-end justify-between">
              <span className="text-xs font-bold text-gray-800">{line.label}</span>
              <span className="text-[10px] font-bold text-gray-500">
                {line.value} / {line.target}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
              <div
                className={`h-2 rounded-full ${line.color}`}
                style={{ width: `${Math.min(100, (line.value / line.target) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Stacking Accelerator - matches the app's "stacking multipliers" tier-bonus logic */}
      <div className="mt-5 flex items-center justify-between rounded-xl border border-purple-100 bg-purple-50 px-4 py-3">
        <div>
          <p className="text-xs font-bold text-purple-700">Accelerator Bonus — Tier 3</p>
          <p className="text-[10px] text-purple-500">Monthly unlock gate cleared</p>
        </div>
        <span className="text-sm font-black text-purple-700">×1.18</span>
      </div>

      {/* Formula strip */}
      <div className="mt-3 truncate rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 font-mono text-[10px] text-gray-500">
        <span className="text-gray-600">Base Comp</span>
        <span className="mx-1 text-gray-400">×</span>
        <span className="text-gray-600">Tier Multiplier</span>
        <span className="mx-1 text-gray-400">+</span>
        <span className="font-bold text-purple-600">Accelerator Bonus</span>
        <span className="mx-1 text-gray-400">=</span>
        <span className="font-bold text-gray-900">Final Payout</span>
      </div>

      {/* Earned (Issued) vs 90-Day Pending split */}
      <div className="mt-5">
        <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wide text-gray-400">
          <span>Earned (Issued) vs. 90-Day Pending</span>
        </div>
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-gray-100">
          <div className="h-3 bg-emerald-500" style={{ width: "82%" }} />
          <div className="h-3 bg-amber-400" style={{ width: "18%" }} />
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] font-bold">
          <span className="text-emerald-600">Earned $14,200</span>
          <span className="text-amber-600">Pending $3,100</span>
        </div>
      </div>

      {/* 1-Click PDF export row */}
      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-4">
        <span className="text-[10px] font-bold uppercase tracking-wide text-gray-400">1-Click Payroll PDFs</span>
        <span className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-[11px] font-bold text-gray-700 shadow-sm">
          <FileDown size={12} className="text-gray-400" aria-hidden />
          Team Payroll.pdf
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-[11px] font-bold text-gray-700 shadow-sm">
          <FileDown size={12} className="text-gray-400" aria-hidden />
          Producer Statement.pdf
        </span>
      </div>

      {/* Docked private bind-commission pop-up - literal clone, scoped to the one producer who bound it */}
      <div className="absolute -bottom-6 -right-4 hidden w-56 rounded-2xl border border-gray-200 bg-white p-4 shadow-2xl sm:block">
        <div className="flex items-center gap-2">
          <span className="rounded-xl bg-emerald-50 p-1.5 text-emerald-600">
            <Sparkles size={14} aria-hidden />
          </span>
          <p className="text-[9px] font-bold uppercase tracking-wide text-gray-500">Est. Commission on Issue</p>
        </div>
        <p className="mt-2 text-2xl font-black text-emerald-600">+$428.00</p>
        <p className="mt-0.5 text-[10px] font-semibold text-gray-400">Private — visible only to Jordan Price</p>
      </div>
    </div>
  );
}

/**
 * "AI Coaching Ring & Objection Sparring Sandbox": literal clone of the Sparring Ring - producers
 * rehearse tough objections against an AI prospect and get a graded score, with zero call-center
 * surveillance. Pairs with the Anti-Micromanagement Hook section.
 */
function SparringRingVisual() {
  return (
    <div className="min-w-0 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-bold text-gray-900">
          <Swords className="text-purple-500" size={20} aria-hidden />
          Sparring Ring
        </h3>
        <span className="rounded-full bg-purple-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-purple-500">
          Product: Life
        </span>
      </div>

      <div className="space-y-2.5">
        <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-gray-100 px-4 py-2.5 text-xs text-gray-700">
          &ldquo;$140 a month feels like a lot for life insurance I may never use.&rdquo;
        </div>
        <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-purple-600 px-4 py-2.5 text-xs text-white">
          &ldquo;Totally fair — think of it less as a bill and more as locking in your rate at the
          healthiest you&apos;ll ever be again. What changes if we spread it over 20 years instead of 10?&rdquo;
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3">
        <Trophy size={16} className="shrink-0 text-emerald-600" aria-hidden />
        <p className="text-xs font-bold text-emerald-700">Grade: 8/10 — Strong reframe, soft close</p>
      </div>

      <p className="mt-4 text-center text-[11px] font-semibold text-gray-400">
        Practice without the pressure of a live call. Demo data for illustrative purposes only.
      </p>
    </div>
  );
}

/** "Real Coaching": literal recharts clone of the 7-Day Activity History chart, desensitized */
function CoachingTrendlineVisual() {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 font-bold text-gray-900">
          <BarChart3 size={18} className="text-gray-400" aria-hidden />
          Cockpit — Pacing Trend
        </h3>
        <div className="flex items-center gap-4 text-[10px] font-bold uppercase tracking-wide">
          <span className="flex items-center gap-1.5 text-blue-600">
            <span className="h-2 w-2 rounded-full bg-blue-500" />
            Current Pacing
          </span>
          <span className="flex items-center gap-1.5 text-gray-400">
            <span className="h-0.5 w-4 rounded-full border-t-2 border-dashed border-gray-400" />
            30-Day Goal
          </span>
        </div>
      </div>
      <div className="h-64 w-full sm:h-72">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={[...TREND_DATA]} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorPacing" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#9ca3af" }} dy={10} />
            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#9ca3af" }} />
            <Tooltip contentStyle={{ borderRadius: "12px", border: "none", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)" }} />
            <Area
              type="monotone"
              name="Current Pacing"
              dataKey="Pacing"
              stroke="#3b82f6"
              strokeWidth={3}
              fillOpacity={1}
              fill="url(#colorPacing)"
            />
            <Line type="monotone" name="30-Day Goal" dataKey="Goal" stroke="#9ca3af" strokeWidth={2} strokeDasharray="5 5" dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-4 text-center text-[11px] font-semibold text-gray-400">Demo data for illustrative purposes only.</p>
    </div>
  );
}

/**
 * "Annual Pacing, Financial Services (IPS) & Multi-Office Controls": year-end goal trajectory,
 * IPS New Money/deposit pacing, multi-office rooftop filtering, Leaderboard Stealth Mode, the Owner
 * Leaderboard toggle, and a 1-click Monday Huddle PDF export - all in one control-center visual.
 */
function AnnualControlsVisual() {
  const [office, setOffice] = useState<(typeof OFFICE_ROOFTOPS)[number]>(OFFICE_ROOFTOPS[0]);
  const [stealth, setStealth] = useState(true);
  const [ownerVisible, setOwnerVisible] = useState(false);

  return (
    <div className="min-w-0 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-bold text-gray-900">
          <Compass className="text-blue-500" size={20} aria-hidden />
          Annual &amp; Multi-Office Controls
        </h3>
        <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-gray-400">
          Demo Data
        </span>
      </div>

      {/* Year-end trajectory */}
      <div className="h-28 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={[...ANNUAL_TREND_DATA]} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#9ca3af" }} />
            <YAxis hide domain={[0, 100]} />
            <Line type="monotone" dataKey="Pacing" stroke="#3b82f6" strokeWidth={2.5} dot={false} />
            <Line type="monotone" dataKey="Goal" stroke="#9ca3af" strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <p className="-mt-1 text-center text-[10px] font-bold uppercase tracking-wide text-gray-400">
        Year-End Goal Trajectory
      </p>

      {/* IPS Production - Financial Services New Money */}
      <div className="mt-4 flex items-center justify-between rounded-xl border border-teal-100 bg-teal-50 px-4 py-3">
        <div className="flex items-center gap-2">
          <PiggyBank size={18} className="text-teal-600" aria-hidden />
          <div>
            <p className="text-xs font-bold text-teal-800">IPS Production — New Money</p>
            <p className="text-[10px] text-teal-600">
              {IPS_SNAPSHOT.deposits} deposits · {IPS_SNAPSHOT.accounts} accounts this month
            </p>
          </div>
        </div>
        <span className="text-sm font-black text-teal-700">${IPS_SNAPSHOT.newMoney.toLocaleString()}</span>
      </div>

      {/* Multi-office rooftop filtering */}
      <div className="mt-4">
        <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-gray-400">
          <Building2 size={12} aria-hidden /> Office
        </p>
        <div className="flex flex-wrap gap-1.5">
          {OFFICE_ROOFTOPS.map((rooftop) => (
            <button
              key={rooftop}
              type="button"
              onClick={() => setOffice(rooftop)}
              className={`rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                office === rooftop
                  ? "border-purple-600 bg-purple-600 text-white"
                  : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
              }`}
            >
              {rooftop}
            </button>
          ))}
        </div>
      </div>

      {/* Stealth Mode + Owner Leaderboard toggles */}
      <div className="mt-4 space-y-2">
        <button
          type="button"
          onClick={() => setStealth((v) => !v)}
          className="flex w-full items-center justify-between rounded-xl border border-gray-100 bg-gray-50 px-3.5 py-2.5"
        >
          <span className="flex items-center gap-2 text-xs font-bold text-gray-700">
            {stealth ? <EyeOff size={14} className="text-gray-400" aria-hidden /> : <Eye size={14} className="text-gray-400" aria-hidden />}
            Leaderboard Stealth Mode
          </span>
          <span className={`h-5 w-9 rounded-full p-0.5 transition ${stealth ? "bg-purple-600" : "bg-gray-300"}`}>
            <span className={`block h-4 w-4 rounded-full bg-white transition ${stealth ? "translate-x-4" : "translate-x-0"}`} />
          </span>
        </button>
        <button
          type="button"
          onClick={() => setOwnerVisible((v) => !v)}
          className="flex w-full items-center justify-between rounded-xl border border-gray-100 bg-gray-50 px-3.5 py-2.5"
        >
          <span className="flex items-center gap-2 text-xs font-bold text-gray-700">
            <Trophy size={14} className="text-gray-400" aria-hidden />
            Owner Visible on Leaderboard
          </span>
          <span className={`h-5 w-9 rounded-full p-0.5 transition ${ownerVisible ? "bg-purple-600" : "bg-gray-300"}`}>
            <span className={`block h-4 w-4 rounded-full bg-white transition ${ownerVisible ? "translate-x-4" : "translate-x-0"}`} />
          </span>
        </button>
      </div>

      {/* 1-click Monday Huddle PDF */}
      <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4">
        <span className="text-[10px] font-bold uppercase tracking-wide text-gray-400">1-Click Export</span>
        <span className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-[11px] font-bold text-gray-700 shadow-sm">
          <FileDown size={12} className="text-gray-400" aria-hidden />
          Monday Huddle Pack.pdf
        </span>
      </div>
    </div>
  );
}

/** Origin section: abstract blueprint geometry overlapping a stylized insurance application form */
function OriginBlueprintVisual() {
  return (
    <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-gray-800 bg-gray-900" aria-hidden>
      <svg viewBox="0 0 320 400" className="absolute inset-0 h-full w-full" fill="none">
        {/* Blueprint grid */}
        {Array.from({ length: 8 }).map((_, i) => (
          <line key={`h${i}`} x1="0" y1={i * 50} x2="320" y2={i * 50} stroke="#3b82f6" strokeWidth="0.5" opacity="0.15" />
        ))}
        {Array.from({ length: 7 }).map((_, i) => (
          <line key={`v${i}`} x1={i * 50} y1="0" x2={i * 50} y2="400" stroke="#3b82f6" strokeWidth="0.5" opacity="0.15" />
        ))}

        {/* Construction geometry */}
        <circle cx="160" cy="180" r="120" fill="none" stroke="#3b82f6" strokeWidth="0.75" strokeDasharray="4 6" opacity="0.4" />
        <circle cx="160" cy="180" r="80" fill="none" stroke="#3b82f6" strokeWidth="0.75" strokeDasharray="2 5" opacity="0.35" />
        <line x1="40" y1="180" x2="280" y2="180" stroke="#3b82f6" strokeWidth="0.5" strokeDasharray="3 4" opacity="0.3" />
        <line x1="160" y1="60" x2="160" y2="300" stroke="#3b82f6" strokeWidth="0.5" strokeDasharray="3 4" opacity="0.3" />
        <path d="M60 90 L100 90 L100 60" stroke="#3b82f6" strokeWidth="0.75" opacity="0.35" fill="none" />
        <path d="M260 270 L220 270 L220 300" stroke="#3b82f6" strokeWidth="0.75" opacity="0.35" fill="none" />
        <circle cx="60" cy="90" r="2.5" fill="#3b82f6" opacity="0.6" />
        <circle cx="260" cy="270" r="2.5" fill="#3b82f6" opacity="0.6" />

        {/* Stylized insurance application form, overlapping the blueprint */}
        <g>
          <rect x="105" y="110" width="110" height="150" rx="8" fill="#1f2937" stroke="#3b82f6" strokeWidth="1.5" />
          <rect x="119" y="126" width="60" height="8" rx="4" fill="#3b82f6" opacity="0.85" />
          <rect x="119" y="150" width="82" height="5" rx="2.5" fill="#374151" />
          <rect x="119" y="164" width="70" height="5" rx="2.5" fill="#374151" />
          <rect x="119" y="178" width="82" height="5" rx="2.5" fill="#374151" />
          <rect x="119" y="192" width="55" height="5" rx="2.5" fill="#374151" />
          <rect x="119" y="210" width="12" height="12" rx="3" fill="none" stroke="#3b82f6" strokeWidth="1.5" />
          <path d="M121.5 216 L125 219.5 L130.5 212" stroke="#3b82f6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <rect x="138" y="213" width="63" height="5" rx="2.5" fill="#374151" />
          <line x1="119" y1="240" x2="201" y2="240" stroke="#4b5563" strokeWidth="1" strokeDasharray="2 3" />
          <path
            d="M122 236 Q130 228 136 236 Q142 244 148 236 Q154 228 160 236"
            stroke="#3b82f6"
            strokeWidth="1.5"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      </svg>

      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-gray-900 via-gray-900/90 to-transparent px-5 pb-5 pt-16 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-400">Engineered from the Trenches</p>
        <p className="mt-1 text-sm font-semibold text-white">Blueprint meets bind sheet</p>
      </div>
    </div>
  );
}

/** Compact engine architecture concept */
function EngineConceptGraphic() {
  return (
    <div className="flex aspect-[4/3] flex-col justify-center gap-3 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm" aria-hidden>
      <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-center">
        <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600">Activity Capture</p>
        <p className="mt-1 text-sm font-bold text-gray-900">Calls · Quotes · Apps · Binds</p>
      </div>
      <div className="flex justify-center">
        <div className="h-6 w-px bg-gradient-to-b from-blue-300 to-purple-300" />
      </div>
      <div className="rounded-xl border border-purple-100 bg-purple-50 px-4 py-3 text-center">
        <p className="text-[10px] font-bold uppercase tracking-wider text-purple-700">Centravity Engine</p>
        <p className="mt-1 text-sm font-bold text-gray-900">Real-time multi-line math</p>
      </div>
      <div className="flex justify-center">
        <div className="h-6 w-px bg-gradient-to-b from-purple-300 to-emerald-300" />
      </div>
      <div className="grid grid-cols-3 gap-2">
        {["Producers", "Ops", "Owners"].map((role) => (
          <div key={role} className="rounded-lg border border-gray-100 bg-gray-50 px-2 py-2.5 text-center">
            <p className="text-[10px] font-bold text-gray-700">{role}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/** 90-second walkthrough trigger + modal. Renders nothing at all while LAUNCH_VIDEO_URL is empty. */
function WalkthroughVideo() {
  const [open, setOpen] = useState(false);

  if (!LAUNCH_VIDEO_URL) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center justify-center gap-2 text-sm font-semibold text-gray-600 transition hover:text-purple-700"
      >
        <PlayCircle size={18} aria-hidden />
        Watch the 90-Second Walkthrough
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-gray-900/80 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="relative w-full max-w-3xl overflow-hidden rounded-2xl bg-black shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close video"
              className="absolute right-3 top-3 z-10 rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80"
            >
              <X size={18} aria-hidden />
            </button>
            <div className="aspect-video w-full">
              <iframe
                src={LAUNCH_VIDEO_URL}
                title="Centravity 90-Second Walkthrough"
                className="h-full w-full"
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// =============================================================================
// Live Beta 2.0 cohort availability - mirrors centravity-app's Beta2Availability shape exactly
// (utils/billingPlans.ts) so this page can render the same "X of 20 Founding Spots Left" badge and
// pricing fallbacks the app itself uses. Kept as a plain local type (this repo has no dependency on
// centravity-app) rather than importing anything cross-repo.
// =============================================================================
interface Beta2Availability {
  active_cohort: "beta_2" | "retail";
  cap: number;
  claimed: number;
  remaining: number;
  is_full: boolean;
  trial_days: number;
  overflow_behavior: "waitlist" | "retail";
  prices?: {
    beta2Monthly: number;
    beta2Annual: number;
    retailMonthly: number;
    retailSetup: number;
    officeMonthly: number;
    officeAnnual: number;
  };
}

/** Static display fallback if /api/cohort-status is unreachable (e.g. local dev, or a CORS/offline blip). */
const FALLBACK_PRICES = {
  beta2Monthly: 79,
  beta2Annual: 790,
  retailMonthly: 129,
  retailSetup: 199,
  officeMonthly: 39,
  officeAnnual: 390,
};

export default function LandingPage() {
  const [betaFull, setBetaFull] = useState(false);
  const [name, setName] = useState("");
  const [agencyName, setAgencyName] = useState("");
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formStatus, setFormStatus] = useState<"idle" | "success">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState(
    "Application received. We'll be in touch."
  );

  // Live Beta 2.0 cohort availability for the #pricing section. null = still loading, or the public
  // endpoint is unreachable (e.g. local dev, where CORS blocks a non-centravityhq.com origin by
  // design) - the pricing section below falls back to the static Founding Offer in either case
  // rather than ever showing a broken or blank price.
  const [availability, setAvailability] = useState<Beta2Availability | null>(null);
  const [billingInterval, setBillingInterval] = useState<"month" | "year">("month");

  useEffect(() => {
    const checkBetaCapacity = async () => {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL as string,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string
      );

      const { data: count, error } = await supabase.rpc("get_beta_count");

      if (!error && count !== null && count >= 10) {
        setBetaFull(true);
      }
    };

    checkBetaCapacity();
  }, []);

  useEffect(() => {
    let cancelled = false;

    fetch(COHORT_STATUS_URL)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Beta2Availability | null) => {
        if (!cancelled && data) setAvailability(data);
      })
      .catch((err) => {
        // Expected in local dev (CORS is limited to the live centravityhq.com origins) and
        // whenever the endpoint is briefly offline - the pricing section's static fallback
        // copy covers this, so there's nothing more to do here than log it.
        console.error("[cohort-status] unavailable, using static fallback", err);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const prices = availability?.prices ?? FALLBACK_PRICES;
  const trialDays = availability?.trial_days ?? 60;
  const isRetail = availability?.active_cohort === "retail";
  const isFoundingFull = !isRetail && availability?.is_full === true;
  const overflowsToWaitlist = isFoundingFull && availability?.overflow_behavior !== "retail";
  const waitlistMode = betaFull || overflowsToWaitlist;
  const annual = !isRetail && billingInterval === "year";

  const spotsBadge = !availability
    ? { label: "Founding Cohort Open", tone: "bg-emerald-50 text-emerald-700 border-emerald-200" }
    : isRetail
    ? { label: "Standard Pricing", tone: "bg-gray-100 text-gray-600 border-gray-200" }
    : isFoundingFull
    ? { label: "Founding Cohort Full", tone: "bg-amber-50 text-amber-700 border-amber-200" }
    : { label: `${availability.remaining} of ${availability.cap} Founding Spots Left`, tone: "bg-emerald-50 text-emerald-700 border-emerald-200" };

  const primaryCtaLabel = overflowsToWaitlist
    ? "Cohort Full — Join Next Cohort Waitlist"
    : isRetail
    ? "Get Started"
    : `Start ${trialDays}-Day Free Trial ($0 Today)`;

  // Mirrors centravity-app's own signupGate()/currentOffer() exactly (utils/billingPlans.ts):
  // self-serve /signup is open whenever the live cohort isn't a full Beta 2.0 cohort overflowing to
  // the waitlist - i.e. active_cohort === "retail", or seats remain, or a full cohort auto-overflows
  // to retail (overflow_behavior === "retail"). That's precisely the inverse of overflowsToWaitlist
  // above, so the link target and the fallback scroll-to-#waitlist button are mutually exclusive.
  // /signup does not read any ?billing= query param (checked app/signup/page.tsx and SignupFlow.tsx -
  // both hardcode interval="month" on the offer card), so there's nothing to forward here.
  const signupHref = `${APP_URL}/signup`;

  /** The one primary trial CTA, reused in the Header, Hero and #pricing - routes straight to the
   * live self-serve signup when seats are open, or falls back to this page's own #waitlist capture
   * only when the founding cohort is full and configured to overflow to a waitlist. `label` lets the
   * compact Header instance use shorter copy so it never wraps the sticky header taller than itself. */
  function renderPrimaryCta(className: string, label: string = primaryCtaLabel) {
    if (overflowsToWaitlist) {
      return (
        <button type="button" onClick={() => scrollToId("waitlist")} className={className}>
          <span className="whitespace-nowrap">{label}</span>
          <ArrowRight size={16} className="shrink-0" aria-hidden />
        </button>
      );
    }
    return (
      <a href={signupHref} className={className}>
        <span className="whitespace-nowrap">{label}</span>
        <ArrowRight size={16} className="shrink-0" aria-hidden />
      </a>
    );
  }
  const headerCtaLabel = overflowsToWaitlist ? "Join Waitlist" : isRetail ? "Get Started" : "Start Free Trial";

  const handleLeadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail) return;

    if (!waitlistMode) {
      if (!name.trim() || !agencyName.trim()) return;
    }

    setIsSubmitting(true);

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL as string,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string
    );

    // The form still collects a single "name" field, but public.waitlist stores first/last
    // name separately - split on the first space, treating everything after it as the last name.
    const [firstName, ...lastNameParts] = name.trim().split(/\s+/);
    const lastName = lastNameParts.join(" ");

    // first_name / last_name / agency_name are all NOT NULL DEFAULT '' in public.waitlist, so the
    // email-only waitlist form sends "" - never null (null is a 23502 and the lead is lost).
    const payload = {
      email: trimmedEmail.toLowerCase(),
      first_name: waitlistMode ? "" : firstName || "",
      last_name: waitlistMode ? "" : lastName || "",
      agency_name: waitlistMode ? "" : agencyName.trim(),
    };

    // submit_waitlist_signup() validates, de-duplicates case-insensitively and never reveals
    // whether the email was already listed. Until that migration is live (PGRST202), fall back to
    // the plain anon insert - .upsert() would need SELECT, which anon intentionally lacks.
    let { error } = await supabase.rpc("submit_waitlist_signup", {
      p_email: payload.email,
      p_first_name: payload.first_name,
      p_last_name: payload.last_name,
      p_agency_name: payload.agency_name,
    });
    if (error?.code === "PGRST202") {
      ({ error } = await supabase.from("waitlist").insert(payload));
    }

    setIsSubmitting(false);

    if (error) {
      console.error("Waitlist submit error:", error);

      if (error.code === "22023") {
        setErrorMessage("Please enter a valid email address.");
        return;
      }
      if (error.code === "54000") {
        setErrorMessage("We're getting a lot of signups right now. Please try again in a few minutes.");
        return;
      }

      // Unique violation - this email is already on the waitlist. Treat it as a success from
      // the user's perspective instead of surfacing a red error for what isn't really a failure.
      if (error.code === "23505") {
        setSuccessMessage("You're already on the waitlist!");
        setFormStatus("success");
        setName("");
        setAgencyName("");
        setEmail("");
        return;
      }

      setErrorMessage("Something went wrong. Please try again.");
      return;
    }

    setSuccessMessage("Application received. We'll be in touch.");
    setFormStatus("success");
    setName("");
    setAgencyName("");
    setEmail("");
  };

  return (
    <div className="min-h-screen bg-white text-gray-900 antialiased">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-gray-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:px-8">
          <a href="#top" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50">
              <BarChart3 size={16} className="text-blue-600" aria-hidden />
            </span>
            <span className="text-sm font-bold tracking-[0.16em] text-gray-900">CENTRAVITY</span>
          </a>

          <nav className="hidden items-center gap-8 text-sm font-medium text-gray-500 md:flex">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} className="transition-colors hover:text-blue-600">
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <a
              href={APP_URL}
              className="hidden text-sm font-semibold text-gray-600 transition hover:text-purple-700 sm:inline-block"
            >
              Sign In
            </a>
            {renderPrimaryCta(
              "inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-purple-700 sm:px-4 sm:text-sm",
              headerCtaLabel
            )}
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="bg-white">
          <div className="mx-auto max-w-6xl px-5 pb-20 pt-14 md:px-8 md:pb-28 md:pt-20">
            <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-16">
              <div>
                <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-blue-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                  Coaching-first agency scoreboard
                </p>
                <h1 className="text-4xl font-bold leading-[1.12] tracking-tight text-gray-900 sm:text-5xl lg:text-[3.15rem]">
                  Stop Guessing Where Your Agency Will Finish the Year.
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-gray-600 sm:text-lg">
                  The first predictive growth engine built exclusively for insurance agents. Plug in your revenue
                  targets, and Centravity&apos;s What-If engine maps the exact daily production your team needs to
                  get there.
                </p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                  {renderPrimaryCta(
                    "inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-purple-700"
                  )}
                  <a
                    href={DEMO_URL}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-6 py-3.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-purple-200 hover:bg-purple-50 hover:text-purple-700"
                  >
                    <ExternalLink size={16} aria-hidden />
                    Explore Live Demo
                  </a>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <a href={APP_URL} className="text-xs font-semibold text-gray-500 transition hover:text-purple-700">
                    Sign In
                  </a>
                  <WalkthroughVideo />
                </div>
                <p className="mt-2 text-xs text-gray-500">
                  Built for high-performing, multi-line insurance agencies tired of spreadsheet chaos and
                  surveillance-style dashboards.
                </p>
              </div>

              <div id="scoreboard">
                <FloorScoreboardVisual />
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="border-t border-gray-200 bg-gray-50">
          <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-24">
            <div className="grid items-end gap-8 lg:grid-cols-[1.1fr_0.9fr]">
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">The Scoreboard Engine</p>
                <h2 className="mt-3 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                  Everything your agency needs to pace, compete, and close.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-gray-600">
                  Centravity turns production data into a living scoreboard—built for producers, managers, and owners
                  who refuse to run their agency on yesterday&apos;s tools.
                </p>
              </div>
              <div className="hidden lg:block">
                <FloorScoreboardVisual />
              </div>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, body, iconClass }) => (
                <article
                  key={title}
                  className="group rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
                >
                  <span className={`inline-flex h-11 w-11 items-center justify-center rounded-xl transition ${iconClass}`}>
                    <Icon size={20} aria-hidden />
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-gray-900">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-gray-600">{body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* My Gameplan: daily producer pace + Owner/Manager switcher */}
        <section id="gameplan" className="border-t border-gray-200 bg-gray-50">
          <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-24">
            <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12">
              <div>
                <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-600">
                  <Gauge size={14} aria-hidden />
                  My Gameplan
                </p>
                <h2 className="mt-3 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                  Every producer wakes up to their own daily gameplan.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-gray-600">
                  No more end-of-month surprises. Each producer sees exactly where they stand against Mon–Fri pace,
                  what&apos;s earned vs. still pending, and the one move that catches them up today—while owners and
                  managers can flip through every desk with the same &ldquo;Showing: [Producer]&rdquo; switcher.
                </p>
                <ul className="mt-6 space-y-3">
                  {[
                    "A 360\u00b0 pace ring with a live \u201cDay N Benchmark\u201d marker (US office holidays excluded)",
                    "Issued Pay MTD, the 90-Day Pending Hopper, and Uncaptured Tier Bonus on one Comp & Tier Potential card",
                    "\u201cToday\u2019s Playbook\u201d: Next Tier, Daily Pace Recovery, and Closest Target, one tap from a 2-Minute AI Spar",
                    "Product Line Pacing for Auto, Fire, Life, Commercial, and Health: Auto/Fire on a 60/40 P&C split, Commercial and Health Bonus / Uncapped",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-gray-600">
                      <Check size={16} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden />
                      {item}
                    </li>
                  ))}
                </ul>
                <p className="mt-6 text-sm text-gray-500">
                  Owners and managers switch between producers instantly to see exactly what each desk sees—try it
                  yourself inside the{" "}
                  <a href={DEMO_URL} className="font-semibold text-purple-600 hover:text-purple-700">
                    live Demo
                  </a>
                  .
                </p>
              </div>
              <GameplanVisual />
            </div>
          </div>
        </section>

        {/* Automated Commissions & 1-Click Payroll PDFs */}
        <section id="commissions" className="border-t border-gray-200 bg-white">
          <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-24">
            <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
              <div>
                <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-purple-600">
                  <Calculator size={14} aria-hidden />
                  Automated Commissions
                </p>
                <h2 className="mt-3 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                  1-click payroll. Zero side-spreadsheets.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-gray-600">
                  Centravity decouples every line of business into its own comp plan, applies monthly unlock gates
                  and stacking accelerators automatically, and keeps Earned (Issued) commission completely separate
                  from 90-Day Pending—so payroll never pays out on a policy that hasn&apos;t issued yet.
                </p>
                <ul className="mt-8 space-y-4">
                  {[
                    "Decoupled multi-line comp plans, tier by tier",
                    "Private bind-commission pop-ups, visible only to the producer who earned them",
                    "1-click Team Payroll and Individual Producer Statement PDFs",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-3 text-sm text-gray-700">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-purple-600" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <CommissionEngineVisual />
            </div>
          </div>
        </section>

        {/* Anti-Micromanagement Hook */}
        <section id="coaching" className="border-t border-gray-200 bg-gray-50">
          <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-24">
            <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
              <div>
                <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-600">
                  <HeartHandshake size={14} aria-hidden />
                  The Anti-Micromanagement Hook
                </p>
                <h2 className="mt-3 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                  Your team isn&apos;t a call center. Stop managing them like one.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-gray-600">
                  Older agency platforms were built for surveillance—scripts, quotas, and pressure. Centravity is
                  built on a human-centered coaching framework: producers rehearse their toughest objections in the
                  AI Sparring Ring, get a graded score, and walk into the real call ready—no one listening in required.
                </p>
                <ul className="mt-8 space-y-4">
                  {[
                    "Accountability without the awkward desk-side check-ins",
                    "Objection practice that builds confidence, not confrontation",
                    "A culture of ownership—not robotic script compliance",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-3 text-sm text-gray-700">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <SparringRingVisual />
            </div>
          </div>
        </section>

        {/* Candid Coaching / Mentorship Shot */}
        <section id="mentorship" className="border-t border-gray-200 bg-white">
          <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-24">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">Mentorship in Action</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                Real coaching. Real agencies. Real results.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-gray-600">
                Centravity is designed for the moments that matter—one-on-one mentorship, floor huddles, and
                performance conversations that grow people instead of policing them.
              </p>
            </div>
            <div className="mt-12">
              <CoachingTrendlineVisual />
            </div>
          </div>
        </section>

        {/* Role-Specific Clarity */}
        <section id="roles" className="border-t border-gray-200 bg-gray-50">
          <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-24">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">Role-Specific Clarity</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                One platform. Three vantage points. Zero noise.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-gray-600">
                Everyone sees what they need to win their role—nothing more. That&apos;s how you scale an agency without
                drowning in dashboards.
              </p>
            </div>

            <div className="mt-12 grid gap-4 lg:grid-cols-3">
              {ROLE_TILES.map(({ icon: Icon, role, title, body, Visual, iconClass, hoverBorder }) => (
                <article
                  key={role}
                  className={`rounded-2xl border border-gray-100 bg-gray-50 p-6 transition hover:bg-white hover:shadow-sm ${hoverBorder}`}
                >
                  <span className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${iconClass}`}>
                    <Icon size={20} aria-hidden />
                  </span>
                  <p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-blue-600">{role}</p>
                  <h3 className="mt-2 text-lg font-bold text-gray-900">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-gray-600">{body}</p>
                  <Visual />
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Annual Pacing, Financial Services (IPS) & Multi-Office Controls */}
        <section id="controls" className="border-t border-gray-200 bg-white">
          <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-24">
            <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
              <AnnualControlsVisual />
              <div>
                <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
                  <Building2 size={14} aria-hidden />
                  Built to Scale Past One Rooftop
                </p>
                <h2 className="mt-3 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                  Annual pacing, Financial Services, and every office—one view.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-gray-600">
                  Track the full year-end goal trajectory, pace IPS/Financial Services New Money right alongside P&amp;C
                  and Life &amp; Health, and filter every number by office the moment you add a second rooftop.
                </p>
                <ul className="mt-8 space-y-4">
                  {[
                    "Year-end goal trajectory, recalculated daily",
                    "IPS Production New Money and deposit pacing for Registered Reps",
                    "Multi-office filtering, Leaderboard Stealth Mode, and the Owner Leaderboard toggle",
                    "1-click Monday Huddle PDFs for Weekly Rank, Agency MTD, and Team Payroll",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-3 text-sm text-gray-700">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Origin / About */}
        <section id="founder" className="border-t border-gray-200 bg-gray-50">
          <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-24">
            <div className="grid items-center gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
              <div className="mx-auto w-full max-w-sm lg:mx-0">
                <OriginBlueprintVisual />
              </div>
              <div>
                <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
                  <Shield size={14} aria-hidden />
                  Born on the Sales Floor
                </p>
                <h2 className="mt-3 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                  Not another SaaS tool from people who&apos;ve never sat a desk.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-gray-600">
                  Centravity was born on the sales floor of a high-performing, multi-line agency—not in a boardroom.
                  It exists because legacy CRMs and generic SaaS dashboards flat-out ignore the blind spots that eat
                  into production every day: missed binds, messy multi-line math, and an end-of-day scoreboard
                  scramble nobody has time for.
                </p>
                <p className="mt-4 text-base leading-relaxed text-gray-600">
                  To fix it right, the agency partnered with a team of specialized enterprise software consultants
                  to engineer the platform from the ground up—built specifically to bridge the gap between what
                  producers actually do at their desks and the revenue pacing ownership needs to see.
                </p>
                <button
                  type="button"
                  onClick={() => scrollToId("pricing")}
                  className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 transition hover:text-blue-700"
                >
                  Join the founding agency cohort
                  <ArrowRight size={16} aria-hidden />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Centravity Engine */}
        <section id="engine" className="border-t border-gray-200 bg-white">
          <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-24">
            <div className="rounded-2xl border border-gray-100 bg-gray-50 px-6 py-10 md:px-12 md:py-14">
              <div className="grid items-center gap-10 lg:grid-cols-2">
                <div>
                  <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-purple-600">
                    <Cpu size={14} aria-hidden />
                    The Centravity Engine
                  </p>
                  <h2 className="mt-3 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                    Proprietary data-tracking architecture. Real-time accuracy. Zero spreadsheet chaos.
                  </h2>
                  <p className="mt-4 text-base leading-relaxed text-gray-600">
                    Under the scoreboard sits the Centravity Engine—our proprietary system that captures production
                    activity as it happens, calculates multi-line math cleanly, and keeps every role synced to the
                    same source of truth. No export gymnastics. No &ldquo;whose sheet is right?&rdquo; debates.
                  </p>
                  <div className="mt-8 grid gap-3 sm:grid-cols-2">
                    {[
                      "Live pacing across lines of business",
                      "Commission-ready calculations",
                      "Role-gated visibility by design",
                      "Built for multi-line agency workflows",
                    ].map((item) => (
                      <div
                        key={item}
                        className="rounded-xl border border-gray-100 bg-white px-4 py-3 text-sm font-medium text-gray-700 shadow-sm"
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
                <EngineConceptGraphic />
              </div>
            </div>
          </div>
        </section>

        {/* Live Beta 2.0 Pricing & 20-Spot Scarcity Funnel */}
        <section id="pricing" className="border-t border-gray-200 bg-gray-50">
          <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-24">
            <div className="mx-auto max-w-2xl text-center">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${spotsBadge.tone}`}
              >
                <Sparkles size={12} aria-hidden /> {spotsBadge.label}
              </span>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                {isRetail ? "Simple, straightforward pricing." : "The Beta 2.0 Founding Cohort Offer"}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-gray-600">
                {isRetail
                  ? "The founding cohort has graduated to standard pricing—same platform, same support."
                  : `Lock in founding pricing for life, before the price ever goes up. Only ${availability?.cap ?? 20} spots, ever.`}
              </p>
            </div>

            <div className="mx-auto mt-10 max-w-lg rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
              {!isRetail && (
                <div className="mb-6 inline-flex w-full rounded-xl bg-gray-100 p-1" role="group" aria-label="Billing interval">
                  {(["month", "year"] as const).map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setBillingInterval(value)}
                      aria-pressed={billingInterval === value}
                      className={`flex-1 rounded-lg px-3 py-2 text-xs font-bold transition ${
                        billingInterval === value ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
                      }`}
                    >
                      {value === "month" ? "Monthly" : "Annual (2 months free)"}
                    </button>
                  ))}
                </div>
              )}

              {isRetail ? (
                <div className="space-y-1">
                  <p className="text-4xl font-black text-gray-900">
                    ${prices.retailMonthly}
                    <span className="text-base font-bold text-gray-500">/mo</span>
                  </p>
                  <p className="text-sm font-semibold text-gray-500">+ ${prices.retailSetup} one-time setup</p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <p className="text-sm font-bold text-gray-400 line-through">
                    {annual ? `$${prices.retailMonthly * 12}/yr` : `$${prices.retailMonthly}/mo`}
                  </p>
                  <p className="text-4xl font-black text-gray-900">
                    ${annual ? prices.beta2Annual : prices.beta2Monthly}
                    <span className="text-base font-bold text-gray-500">/{annual ? "yr" : "mo"}</span>
                    <span className="ml-2 text-sm font-bold text-emerald-600">Locked for Life</span>
                  </p>
                  <p className="text-sm font-semibold text-gray-900">
                    <span className="text-gray-400 line-through">${prices.retailSetup} Setup</span>{" "}
                    <span className="text-emerald-600">$0 Onboarding &amp; Setup</span>
                  </p>
                  {trialDays > 0 && (
                    <p className="text-sm font-bold text-emerald-600">
                      {trialDays}-Day Free Trial — $0 Due Today
                    </p>
                  )}
                </div>
              )}

              <ul className="mt-5 space-y-2">
                {[
                  "Unlimited team members",
                  `1 office rooftop included, +$${annual ? prices.officeAnnual : prices.officeMonthly}/${annual ? "yr" : "mo"} per additional office`,
                  isRetail ? "Full platform access" : `Cancel anytime before Day ${trialDays + 1} in 1 click via the Stripe Customer Portal`,
                ].map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-gray-600">
                    <Check size={16} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden />
                    {f}
                  </li>
                ))}
              </ul>

              {renderPrimaryCta(
                "mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-purple-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-purple-700"
              )}
              <p className="mt-3 text-center text-xs text-gray-400">
                {overflowsToWaitlist
                  ? "The founding cohort is full—join the waitlist below and we'll reach out the moment the next cohort opens."
                  : "No card required to start. Trial billing details are confirmed before any charge."}
              </p>
              <p className="mt-4 text-center text-sm text-gray-600">
                Want to click around first?{" "}
                <a href={DEMO_URL} className="font-semibold text-purple-600 transition hover:text-purple-700">
                  Explore Jordan Price&apos;s Live Demo Agency (no email required) →
                </a>
              </p>
            </div>
          </div>
        </section>

        {/* Beta Application / Waitlist */}
        <section id="waitlist" className="border-t border-gray-200 bg-white">
          <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-24">
            <div className="rounded-2xl border border-gray-100 bg-gray-50 px-6 py-10 shadow-sm md:px-12 md:py-14">
              <div className="mx-auto max-w-lg text-center">
                {!waitlistMode ? (
                  <>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
                      Limited Access
                    </p>
                    <h2 className="mt-3 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                      Centravity Private Beta
                    </h2>
                    <p className="mt-3 text-base text-gray-600">
                      Apply for early access and help shape the coaching-first scoreboard built for multi-line
                      insurance agencies.
                    </p>

                    {formStatus === "success" ? (
                      <div className="mt-8 space-y-4">
                        <p className="text-sm font-semibold text-emerald-600">{successMessage}</p>
                        <a
                          href={`${APP_URL}/signup`}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-purple-700"
                        >
                          Create Your Account Now
                          <ArrowRight size={16} aria-hidden />
                        </a>
                      </div>
                    ) : (
                      <form onSubmit={handleLeadSubmit} className="mt-8 space-y-3 text-left">
                        <div>
                          <label htmlFor="beta-name" className="sr-only">
                            Name
                          </label>
                          <input
                            id="beta-name"
                            type="text"
                            required
                            disabled={isSubmitting}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Your name"
                            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm font-medium text-gray-900 outline-none placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
                          />
                        </div>
                        <div>
                          <label htmlFor="beta-agency" className="sr-only">
                            Agency name
                          </label>
                          <input
                            id="beta-agency"
                            type="text"
                            required
                            disabled={isSubmitting}
                            value={agencyName}
                            onChange={(e) => setAgencyName(e.target.value)}
                            placeholder="Agency name"
                            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm font-medium text-gray-900 outline-none placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
                          />
                        </div>
                        <div>
                          <label htmlFor="beta-email" className="sr-only">
                            Email
                          </label>
                          <input
                            id="beta-email"
                            type="email"
                            required
                            disabled={isSubmitting}
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@agency.com"
                            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm font-medium text-gray-900 outline-none placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="w-full rounded-xl bg-purple-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-70"
                        >
                          {isSubmitting ? "Submitting..." : `Start My ${trialDays}-Day Free Trial`}
                        </button>
                        {errorMessage ? (
                          <p className="text-center text-sm text-red-500">{errorMessage}</p>
                        ) : null}
                        <p className="text-center text-xs text-gray-500">
                          Currently accepting 10 founding agencies.
                        </p>
                      </form>
                    )}
                  </>
                ) : (
                  <>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-600">
                      Waitlist Open
                    </p>
                    <h2 className="mt-3 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                      Beta is currently at capacity
                    </h2>
                    <p className="mt-3 text-base text-gray-600">
                      Join the waitlist and we&apos;ll notify you as soon as launch spots open.
                    </p>

                    {formStatus === "success" ? (
                      <p className="mt-8 text-sm font-semibold text-emerald-600">
                        {successMessage}
                      </p>
                    ) : (
                      <form onSubmit={handleLeadSubmit} className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                        <label htmlFor="waitlist-email" className="sr-only">
                          Work email
                        </label>
                        <input
                          id="waitlist-email"
                          type="email"
                          required
                          disabled={isSubmitting}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@agency.com"
                          className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm font-medium text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500 disabled:opacity-60"
                        />
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="rounded-xl bg-purple-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-70"
                        >
                          {isSubmitting ? "Submitting..." : "Join Waitlist"}
                        </button>
                        {errorMessage ? (
                          <p className="w-full text-center text-sm text-red-500">{errorMessage}</p>
                        ) : null}
                      </form>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 text-sm text-gray-500 md:flex-row md:items-center md:justify-between md:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold tracking-[0.16em] text-gray-700">CENTRAVITY</span>
            <span className="text-gray-300">·</span>
            <span>© {new Date().getFullYear()} Centravity</span>
          </div>
          <div className="flex flex-wrap gap-6">
            <a href="#pricing" className="transition hover:text-blue-600">
              Pricing
            </a>
            <a href="#" className="transition hover:text-blue-600">
              Privacy
            </a>
            <a href="#" className="transition hover:text-blue-600">
              Terms
            </a>
            <a href={APP_URL} className="font-medium text-blue-600 transition hover:text-blue-700">
              Sign In
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

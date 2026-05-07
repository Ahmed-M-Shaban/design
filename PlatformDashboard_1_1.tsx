"use client";

import React, { useEffect, useReducer, useState } from "react";
import {
  LayoutDashboard, Building2, CreditCard, Scale, Settings2,
  CircleUser, LogOut, Bell, ChevronLeft, Wallet, CheckCircle2,
  Users, AlertTriangle, XCircle, TrendingUp, Briefcase,
  ChevronRight,
} from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts";

// ─────────────────────────────────────────────
// 1. TYPES
// ─────────────────────────────────────────────
interface PlatformStats {
  totalTenants: number;
  activeTenants: number;
  trialTenants: number;
  suspendedTenants: number;
  mrr: number;
  arr: number;
  mrrGrowth: number;
  totalUsers: number;
  totalCases: number;
  newTenantsThisMonth: number;
  churnedThisMonth: number;
  storageUsedGb: number;
  storageTotalGb: number;
}

interface MonthlyRevenueData {
  month: string;
  mrr: number;
  newTenants: number;
}

interface PlanDistribution {
  planName: string;
  planNameAr: string;
  count: number;
  color: string;
}

interface RecentTenant {
  _id: string;
  firmNameAr: string;
  firmName: string;
  slug: string;
  subscriptionPlan: { nameAr: string };
  subscriptionStatus: "trial" | "active" | "past_due" | "suspended" | "cancelled";
  createdAt: string;
}

interface ExpiringTenant {
  _id: string;
  firmNameAr: string;
  subscriptionStatus: "trial" | "active" | "past_due";
  subscriptionEnd: string;
  daysRemaining: number;
}

interface DevControlsState {
  simulateLoading: boolean;
  simulateError: boolean;
}

// ─────────────────────────────────────────────
// 2. MOCK DATA
// ─────────────────────────────────────────────
const MOCK_STATS: PlatformStats = {
  totalTenants: 47, activeTenants: 31, trialTenants: 9,
  suspendedTenants: 4, mrr: 24850, arr: 298200,
  mrrGrowth: 12.4, totalUsers: 183, totalCases: 1247,
  newTenantsThisMonth: 6, churnedThisMonth: 1,
  storageUsedGb: 38.4, storageTotalGb: 100,
};

const MOCK_MONTHLY_REVENUE: MonthlyRevenueData[] = [
  { month: "أغسطس", mrr: 17200, newTenants: 3 },
  { month: "سبتمبر", mrr: 18900, newTenants: 4 },
  { month: "أكتوبر", mrr: 19700, newTenants: 5 },
  { month: "نوفمبر", mrr: 21100, newTenants: 4 },
  { month: "ديسمبر", mrr: 22300, newTenants: 6 },
  { month: "يناير", mrr: 23500, newTenants: 5 },
  { month: "فبراير", mrr: 24850, newTenants: 6 },
];

const MOCK_PLAN_DISTRIBUTION: PlanDistribution[] = [
  { planName: "Basic", planNameAr: "الأساسية", count: 18, color: "#6B7280" },
  { planName: "Professional", planNameAr: "الاحترافية", count: 22, color: "#0F2544" },
  { planName: "Enterprise", planNameAr: "المؤسسية", count: 7, color: "#C9A84C" },
];

const MOCK_RECENT_TENANTS: RecentTenant[] = [
  { _id: "t1", firmNameAr: "مكتب الوفاء للاستشارات القانونية", firmName: "Al-Wafa Legal", slug: "alwafa", subscriptionPlan: { nameAr: "الاحترافية" }, subscriptionStatus: "trial", createdAt: new Date(Date.now() - 1 * 86400000).toISOString() },
  { _id: "t2", firmNameAr: "مجموعة الشروق للقانون والتحكيم", firmName: "Al-Shorouk Law", slug: "alshorouk", subscriptionPlan: { nameAr: "المؤسسية" }, subscriptionStatus: "active", createdAt: new Date(Date.now() - 3 * 86400000).toISOString() },
  { _id: "t3", firmNameAr: "مكتب النصر للقانون التجاري", firmName: "Al-Nasr Law", slug: "alnasr", subscriptionPlan: { nameAr: "الأساسية" }, subscriptionStatus: "trial", createdAt: new Date(Date.now() - 5 * 86400000).toISOString() },
  { _id: "t4", firmNameAr: "مكتب القدس للشؤون الجنائية", firmName: "Al-Quds Law", slug: "alquds", subscriptionPlan: { nameAr: "الاحترافية" }, subscriptionStatus: "active", createdAt: new Date(Date.now() - 7 * 86400000).toISOString() },
  { _id: "t5", firmNameAr: "مكتب الفاروق للشؤون القانونية", firmName: "Al-Farouq Legal", slug: "alfarouq", subscriptionPlan: { nameAr: "المؤسسية" }, subscriptionStatus: "active", createdAt: new Date(Date.now() - 9 * 86400000).toISOString() },
];

const MOCK_EXPIRING: ExpiringTenant[] = [
  { _id: "e1", firmNameAr: "مكتب النصر للقانون التجاري", subscriptionStatus: "trial", subscriptionEnd: new Date(Date.now() + 2 * 86400000).toISOString(), daysRemaining: 2 },
  { _id: "e2", firmNameAr: "مكتب الوفاء للاستشارات القانونية", subscriptionStatus: "trial", subscriptionEnd: new Date(Date.now() + 4 * 86400000).toISOString(), daysRemaining: 4 },
  { _id: "e3", firmNameAr: "مجموعة العدل للمحاماة", subscriptionStatus: "past_due", subscriptionEnd: new Date(Date.now() - 2 * 86400000).toISOString(), daysRemaining: -2 },
  { _id: "e4", firmNameAr: "مكتب الأمانة والقانون", subscriptionStatus: "active", subscriptionEnd: new Date(Date.now() + 6 * 86400000).toISOString(), daysRemaining: 6 },
];

// ─────────────────────────────────────────────
// 3. MOCK RTK QUERY HOOK
// ─────────────────────────────────────────────
interface DashboardData {
  stats: PlatformStats;
  monthlyRevenue: MonthlyRevenueData[];
  planDistribution: PlanDistribution[];
  recentTenants: RecentTenant[];
  expiringTenants: ExpiringTenant[];
}

function useGetPlatformStatsQuery(simulateLoading: boolean, simulateError: boolean): {
  data: DashboardData | undefined;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
} {
  const [state, setState] = React.useState<{
    data: DashboardData | undefined;
    isLoading: boolean;
    isError: boolean;
  }>({ data: undefined, isLoading: true, isError: false });

  const [tick, setTick] = React.useState(0);

  React.useEffect(() => {
    if (simulateLoading) {
      setState({ data: undefined, isLoading: true, isError: false });
      return;
    }
    setState({ data: undefined, isLoading: true, isError: false });
    const timer = setTimeout(() => {
      if (simulateError) {
        setState({ data: undefined, isLoading: false, isError: true });
      } else {
        setState({
          data: {
            stats: MOCK_STATS,
            monthlyRevenue: MOCK_MONTHLY_REVENUE,
            planDistribution: MOCK_PLAN_DISTRIBUTION,
            recentTenants: MOCK_RECENT_TENANTS,
            expiringTenants: MOCK_EXPIRING,
          },
          isLoading: false,
          isError: false,
        });
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, [simulateLoading, simulateError, tick]);

  return { ...state, refetch: () => setTick((t) => t + 1) };
}

// ─────────────────────────────────────────────
// 4. HELPERS
// ─────────────────────────────────────────────
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("ar-EG", { style: "currency", currency: "EGP", maximumFractionDigits: 0 }).format(amount);
}

function formatRelativeDate(isoString: string): string {
  const diff = Date.now() - new Date(isoString).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return "اليوم";
  if (days === 1) return "منذ يوم";
  if (days < 7) return `منذ ${days} أيام`;
  return `منذ ${Math.floor(days / 7)} أسابيع`;
}

function getDaysRemainingLabel(days: number): { label: string; cls: string } {
  if (days < 0) return { label: `منتهي منذ ${Math.abs(days)} أيام`, cls: "text-red-600 font-medium" };
  if (days === 0) return { label: "ينتهي اليوم", cls: "text-red-600 font-bold" };
  if (days <= 3) return { label: `ينتهي خلال ${days} أيام`, cls: "text-amber-600 font-medium" };
  return { label: `ينتهي خلال ${days} أيام`, cls: "text-neutral-600" };
}

const STATUS_CONFIG: Record<string, { cls: string; label: string }> = {
  trial: { cls: "bg-amber-100 text-amber-800", label: "تجريبي" },
  active: { cls: "bg-green-100 text-green-800", label: "نشط" },
  past_due: { cls: "bg-orange-100 text-orange-800", label: "متأخر" },
  suspended: { cls: "bg-red-100 text-red-800", label: "موقوف" },
  cancelled: { cls: "bg-neutral-100 text-neutral-600", label: "ملغي" },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG["cancelled"];
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}

function FirmInitialsAvatar({ name }: { name: string }) {
  const initials = name.trim().split(" ").slice(0, 2).map((w) => w[0]).join("");
  return (
    <div className="w-10 h-10 rounded-full bg-[#0F2544] flex items-center justify-center flex-shrink-0">
      <span className="text-white text-sm font-bold">{initials}</span>
    </div>
  );
}

// ─────────────────────────────────────────────
// 5. STAT CARD
// ─────────────────────────────────────────────
interface StatCardProps {
  title: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  subtext: string;
  subtextCls?: string;
  subtextIcon?: React.ComponentType<{ className?: string }>;
}

function StatCard({ title, value, icon: Icon, subtext, subtextCls = "text-neutral-500", subtextIcon: SubIcon }: StatCardProps) {
  return (
    <div className="bg-white rounded-lg border border-[#E4E2DC] shadow-sm p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium uppercase tracking-wider text-neutral-500">{title}</span>
        <div className="w-9 h-9 rounded-md bg-[#0F2544]/10 flex items-center justify-center">
          <Icon className="w-4 h-4 text-[#0F2544]" />
        </div>
      </div>
      <div className="text-3xl font-bold text-[#0F2544]">{value}</div>
      <div className={`flex items-center gap-1 mt-1 text-xs ${subtextCls}`}>
        {SubIcon && <SubIcon className="w-3 h-3" />}
        <span>{subtext}</span>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 6. CHARTS
// ─────────────────────────────────────────────
interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number; payload: MonthlyRevenueData }>;
  label?: string;
}

function CustomMRRTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload;
  return (
    <div className="bg-white border border-[#E4E2DC] rounded-lg shadow-lg p-3 text-right">
      <p className="text-xs font-semibold text-[#0F2544] mb-1">{label}</p>
      <p className="text-xs text-neutral-600">الإيراد: <span className="font-mono font-semibold text-[#0F2544]">{formatCurrency(d?.mrr ?? 0)}</span></p>
      <p className="text-xs text-neutral-600">مستأجرون جدد: <span className="font-semibold text-green-700">{d?.newTenants}</span></p>
    </div>
  );
}

function MRRLineChart({ data }: { data: MonthlyRevenueData[] }) {
  return (
    <div className="bg-white rounded-lg border border-[#E4E2DC] shadow-sm p-5">
      <h3 className="text-[15px] font-semibold text-[#0F2544] mb-4">الإيراد الشهري (MRR)</h3>
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="mrrGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#0F2544" stopOpacity={0.15} />
              <stop offset="95%" stopColor="#0F2544" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#E4E2DC" vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#6B7280", fontFamily: "Cairo, sans-serif" }} axisLine={false} tickLine={false} />
          <YAxis
            tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`}
            tick={{ fontSize: 11, fill: "#6B7280" }}
            axisLine={false}
            tickLine={false}
            width={40}
          />
          <Tooltip content={<CustomMRRTooltip />} />
          <Line
            type="monotone"
            dataKey="mrr"
            stroke="#0F2544"
            strokeWidth={2.5}
            dot={{ fill: "#C9A84C", strokeWidth: 2, r: 4, stroke: "#C9A84C" }}
            activeDot={{ r: 6, fill: "#C9A84C", stroke: "#fff", strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function PlanDonutChart({ data }: { data: PlanDistribution[] }) {
  const total = data.reduce((s, d) => s + d.count, 0);
  return (
    <div className="bg-white rounded-lg border border-[#E4E2DC] shadow-sm p-5">
      <h3 className="text-[15px] font-semibold text-[#0F2544] mb-4">توزيع خطط الاشتراك</h3>
      <div className="relative flex justify-center">
        <PieChart width={180} height={180}>
          <Pie
            data={data}
            cx={88}
            cy={88}
            innerRadius={58}
            outerRadius={84}
            paddingAngle={3}
            dataKey="count"
          >
            {data.map((entry, index) => (
              <Cell key={index} fill={entry.color} />
            ))}
          </Pie>
        </PieChart>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-2xl font-bold text-[#0F2544]">{total}</span>
          <span className="text-xs text-neutral-500">مكتب</span>
        </div>
      </div>
      <div className="mt-3 space-y-2">
        {data.map((d) => (
          <div key={d.planName} className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: d.color }} />
              <span className="text-neutral-700 font-medium">{d.planNameAr}</span>
            </div>
            <div className="flex items-center gap-2 text-neutral-500">
              <span className="font-mono">{d.count}</span>
              <span className="text-neutral-400">({((d.count / total) * 100).toFixed(0)}%)</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 7. RECENT TENANT ROW
// ─────────────────────────────────────────────
function RecentTenantRow({ tenant }: { tenant: RecentTenant }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 hover:bg-neutral-50/60 cursor-pointer transition-colors rounded-md">
      <FirmInitialsAvatar name={tenant.firmNameAr} />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-neutral-800 truncate">{tenant.firmNameAr}</p>
        <p className="text-xs text-neutral-400 font-mono mt-0.5">{tenant.slug}</p>
      </div>
      <div className="flex flex-col items-end gap-1">
        <StatusBadge status={tenant.subscriptionStatus} />
        <span className="text-xs text-neutral-400">{formatRelativeDate(tenant.createdAt)}</span>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 8. EXPIRING TENANT ROW
// ─────────────────────────────────────────────
function ExpiringTenantRow({ tenant }: { tenant: ExpiringTenant }) {
  const { label, cls } = getDaysRemainingLabel(tenant.daysRemaining);
  const iconCls = tenant.daysRemaining <= 0
    ? "text-red-500"
    : tenant.daysRemaining <= 3
    ? "text-amber-500"
    : "text-neutral-400";

  return (
    <div className="group flex items-center gap-3 px-4 py-3 hover:bg-neutral-50/60 transition-colors rounded-md">
      <AlertTriangle className={`w-4 h-4 flex-shrink-0 ${iconCls}`} />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-neutral-800 truncate">{tenant.firmNameAr}</p>
        <div className="flex items-center gap-2 mt-0.5">
          <StatusBadge status={tenant.subscriptionStatus} />
        </div>
      </div>
      <div className="flex flex-col items-end gap-1">
        <span className={`text-xs ${cls}`}>{label}</span>
        <button className="text-xs text-neutral-400 hover:text-[#0F2544] opacity-0 group-hover:opacity-100 transition-opacity border border-neutral-200 hover:border-[#0F2544] rounded px-2 py-0.5">
          تجديد
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 9. STORAGE METRIC
// ─────────────────────────────────────────────
function StorageMetric({ used, total }: { used: number; total: number }) {
  const pct = (used / total) * 100;
  const barCls = pct > 90 ? "bg-red-500" : pct > 70 ? "bg-amber-500" : "bg-green-500";
  return (
    <div className="bg-white rounded-lg border border-[#E4E2DC] shadow-sm p-5">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 rounded-md bg-[#0F2544]/10 flex items-center justify-center">
          <svg className="w-4 h-4 text-[#0F2544]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" /></svg>
        </div>
        <span className="text-xs font-medium uppercase tracking-wider text-neutral-500">استخدام التخزين</span>
      </div>
      <div className="w-full bg-neutral-100 rounded-full h-2.5 mb-2">
        <div className={`h-2.5 rounded-full transition-all ${barCls}`} style={{ width: `${pct}%` }} />
      </div>
      <div className="flex justify-between text-xs text-neutral-500 font-mono">
        <span>{used} جيجابايت مستخدم</span>
        <span>{total} جيجابايت</span>
      </div>
      <p className="text-xs text-neutral-400 mt-1">{pct.toFixed(1)}% من السعة الإجمالية</p>
    </div>
  );
}

// ─────────────────────────────────────────────
// 10. RETENTION RING
// ─────────────────────────────────────────────
function RetentionRing({ rate }: { rate: number }) {
  const r = 36;
  const circ = 2 * Math.PI * r;
  const offset = circ - (rate / 100) * circ;
  const ringCls = rate > 80 ? "#1A7F5A" : rate > 60 ? "#B45309" : "#B91C1C";

  return (
    <div className="bg-white rounded-lg border border-[#E4E2DC] shadow-sm p-5">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 rounded-md bg-[#0F2544]/10 flex items-center justify-center">
          <TrendingUp className="w-4 h-4 text-[#0F2544]" />
        </div>
        <span className="text-xs font-medium uppercase tracking-wider text-neutral-500">معدل الاحتفاظ</span>
      </div>
      <div className="flex items-center gap-4">
        <svg width={88} height={88} viewBox="0 0 88 88">
          <circle cx={44} cy={44} r={r} fill="none" stroke="#E4E2DC" strokeWidth={7} />
          <circle
            cx={44} cy={44} r={r} fill="none"
            stroke={ringCls} strokeWidth={7}
            strokeDasharray={circ}
            strokeDashoffset={offset}
            strokeLinecap="round"
            transform="rotate(-90 44 44)"
            style={{ transition: "stroke-dashoffset 0.8s ease" }}
          />
          <text x={44} y={48} textAnchor="middle" fontSize={14} fontWeight={700} fill="#0F2544" fontFamily="Cairo, sans-serif">
            {rate.toFixed(1)}%
          </text>
        </svg>
        <div>
          <p className="text-sm font-medium text-neutral-700">نسبة الاحتفاظ</p>
          <p className="text-xs text-neutral-500 mt-1">بناءً على المستأجرين النشطين</p>
          <p className="text-xs mt-2" style={{ color: ringCls }}>
            {rate > 80 ? "ممتاز" : rate > 60 ? "متوسط" : "يحتاج تحسين"}
          </p>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 11. CASES METRIC
// ─────────────────────────────────────────────
function CasesMetric({ totalCases, totalTenants }: { totalCases: number; totalTenants: number }) {
  return (
    <div className="bg-white rounded-lg border border-[#E4E2DC] shadow-sm p-5">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 rounded-md bg-[#0F2544]/10 flex items-center justify-center">
          <Briefcase className="w-4 h-4 text-[#0F2544]" />
        </div>
        <span className="text-xs font-medium uppercase tracking-wider text-neutral-500">إجمالي القضايا</span>
      </div>
      <div className="text-3xl font-bold text-[#0F2544] mb-1">
        {totalCases.toLocaleString("ar-EG")}
      </div>
      <p className="text-xs text-neutral-500">عبر جميع مكاتب المحاماة</p>
      <p className="text-xs text-neutral-400 mt-1 font-mono">
        ~{Math.round(totalCases / totalTenants)} قضية / مكتب
      </p>
    </div>
  );
}

// ─────────────────────────────────────────────
// 12. DASHBOARD SKELETON
// ─────────────────────────────────────────────
function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      {/* KPI row */}
      <div className="grid grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 bg-neutral-100 rounded-lg animate-pulse" />
        ))}
      </div>
      {/* pills */}
      <div className="flex gap-3">
        <div className="h-9 w-48 bg-neutral-100 rounded-lg animate-pulse" />
        <div className="h-9 w-48 bg-neutral-100 rounded-lg animate-pulse" />
      </div>
      {/* charts */}
      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 h-[300px] bg-neutral-100 rounded-lg animate-pulse" />
        <div className="h-[300px] bg-neutral-100 rounded-lg animate-pulse" />
      </div>
      {/* panels */}
      <div className="grid grid-cols-2 gap-6">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="bg-white rounded-lg border border-[#E4E2DC] shadow-sm p-4">
            <div className="h-5 w-40 bg-neutral-100 rounded animate-pulse mb-4" />
            {Array.from({ length: 5 }).map((_, j) => (
              <div key={j} className="h-14 bg-neutral-100 rounded-md animate-pulse mb-2" />
            ))}
          </div>
        ))}
      </div>
      {/* metrics */}
      <div className="grid grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-32 bg-neutral-100 rounded-lg animate-pulse" />
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 13. DEV CONTROLS
// ─────────────────────────────────────────────
function DevControlsPanel({
  state,
  onChange,
}: {
  state: DevControlsState;
  onChange: (next: Partial<DevControlsState>) => void;
}) {
  return (
    <div className="fixed bottom-4 left-4 z-50 bg-[#071829] text-white rounded-xl shadow-2xl p-4 w-56 text-xs font-mono border border-white/10">
      <p className="text-[#C9A84C] font-semibold mb-3 text-[11px] uppercase tracking-widest">⚙ Dev Controls</p>
      <label className="flex items-center justify-between mb-2 cursor-pointer">
        <span className="text-white/70">Simulate Loading</span>
        <button
          onClick={() => onChange({ simulateLoading: !state.simulateLoading, simulateError: false })}
          className={`w-9 h-5 rounded-full transition-colors relative ${state.simulateLoading ? "bg-[#C9A84C]" : "bg-white/20"}`}
        >
          <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${state.simulateLoading ? "left-4" : "left-0.5"}`} />
        </button>
      </label>
      <label className="flex items-center justify-between cursor-pointer">
        <span className="text-white/70">Simulate Error</span>
        <button
          onClick={() => onChange({ simulateError: !state.simulateError, simulateLoading: false })}
          className={`w-9 h-5 rounded-full transition-colors relative ${state.simulateError ? "bg-red-500" : "bg-white/20"}`}
        >
          <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${state.simulateError ? "left-4" : "left-0.5"}`} />
        </button>
      </label>
    </div>
  );
}

// ─────────────────────────────────────────────
// 14. SIDEBAR
// ─────────────────────────────────────────────
type NavItem = { icon: React.ComponentType<{ className?: string }>; label: string; id: string };
const NAV_ITEMS: NavItem[] = [
  { icon: LayoutDashboard, label: "نظرة عامة على المنصة", id: "dashboard" },
  { icon: Building2, label: "إدارة المستأجرين", id: "tenants" },
  { icon: CreditCard, label: "خطط الاشتراك", id: "plans" },
  { icon: Scale, label: "المحافظات والمحاكم", id: "courts" },
  { icon: Settings2, label: "إعدادات النظام", id: "settings" },
];

function Sidebar({ activeNav }: { activeNav: string }) {
  return (
    <div
      className="fixed top-0 right-0 h-full w-[260px] flex flex-col"
      style={{ background: "#071829", zIndex: 40 }}
    >
      {/* Logo */}
      <div className="px-5 pt-6 pb-5">
        <div className="flex items-center gap-2.5 mb-3">
          <Scale className="w-6 h-6 text-[#C9A84C]" />
          <span className="text-white font-bold text-lg tracking-tight">LMS</span>
        </div>
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#C9A84C]/20 text-[#C9A84C]">
          Super Admin
        </span>
      </div>
      <div className="mx-4 border-t border-white/10 mb-3" />

      {/* Nav */}
      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const active = item.id === activeNav;
          return (
            <button
              key={item.id}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors text-right ${
                active
                  ? "bg-white/10 text-[#C9A84C]"
                  : "text-white/60 hover:text-white hover:bg-white/8"
              }`}
            >
              <item.icon className="w-4 h-4 flex-shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom user */}
      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-2.5">
          <CircleUser className="w-8 h-8 text-white/70 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-white text-sm font-medium leading-tight">مدير النظام</p>
            <p className="text-white/40 text-xs truncate">super@lms.eg</p>
          </div>
          <button className="text-white/40 hover:text-white transition-colors">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 15. TOP BAR
// ─────────────────────────────────────────────
function TopBar() {
  return (
    <div
      className="fixed top-0 left-0 h-14 bg-white border-b border-[#E4E2DC] flex items-center px-6 z-30"
      style={{ right: 260 }}
    >
      {/* Breadcrumb — RTL: right side */}
      <div className="flex items-center gap-1.5 text-sm flex-1">
        <span className="text-neutral-400">الرئيسية</span>
        <ChevronLeft className="w-4 h-4 text-neutral-300 rtl:rotate-180" />
        <span className="text-[#0F2544] font-medium">نظرة عامة</span>
      </div>
      {/* Actions — left side */}
      <div className="flex items-center gap-3">
        <button className="relative p-2 rounded-md hover:bg-neutral-100 transition-colors">
          <Bell className="w-5 h-5 text-neutral-500" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#C9A84C] rounded-full" />
        </button>
        <div className="w-px h-5 bg-neutral-200" />
        <div className="w-8 h-8 rounded-full bg-[#0F2544] flex items-center justify-center">
          <span className="text-white text-xs font-bold">م.ن</span>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 16. PAGE COMPONENT (default export)
// ─────────────────────────────────────────────
export default function PlatformDashboardPage() {
  const [devState, setDevState] = useState<DevControlsState>({
    simulateLoading: false,
    simulateError: false,
  });
  const [dateRange, setDateRange] = useState("30");

  const { data, isLoading, isError, refetch } = useGetPlatformStatsQuery(
    devState.simulateLoading,
    devState.simulateError
  );

  const handleDevChange = (next: Partial<DevControlsState>) => {
    setDevState((prev) => ({ ...prev, ...next }));
  };

  const retentionRate = data
    ? parseFloat(((data.stats.activeTenants / data.stats.totalTenants) * 100).toFixed(1))
    : 0;

  return (
    <div dir="rtl" className="min-h-screen" style={{ background: "#F8F7F4", fontFamily: "Cairo, system-ui, sans-serif" }}>
      {/* Sidebar */}
      <Sidebar activeNav="dashboard" />

      {/* Top Bar */}
      <TopBar />

      {/* Main Content */}
      <main
        className="min-h-screen pt-14"
        style={{ marginRight: 260 }}
      >
        <div className="px-8 py-6">
          {/* Page Header */}
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="text-[22px] font-bold text-[#0F2544]">نظرة عامة على المنصة</h1>
              <p className="text-sm text-neutral-500 mt-1">ملخص شامل لأداء وإحصاءات المنظومة</p>
            </div>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="h-9 px-3 rounded-md border border-[#E4E2DC] text-sm text-neutral-600 bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20"
            >
              <option value="7">آخر 7 أيام</option>
              <option value="30">آخر 30 يوم</option>
              <option value="90">آخر 3 أشهر</option>
              <option value="365">آخر سنة</option>
            </select>
          </div>

          {/* ── LOADING STATE ── */}
          {isLoading && <DashboardSkeleton />}

          {/* ── ERROR STATE ── */}
          {isError && !isLoading && (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mb-4">
                <AlertTriangle className="w-8 h-8 text-red-400" />
              </div>
              <h3 className="text-[15px] font-semibold text-neutral-700 mb-2">تعذّر تحميل بيانات المنصة</h3>
              <p className="text-sm text-neutral-500 mb-6 max-w-xs">حدث خطأ أثناء جلب البيانات. يرجى المحاولة مجدداً.</p>
              <button
                onClick={refetch}
                className="h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] transition-colors"
              >
                إعادة المحاولة
              </button>
            </div>
          )}

          {/* ── LOADED STATE ── */}
          {data && !isLoading && !isError && (
            <div className="space-y-6">
              {/* SECTION 1 — KPI CARDS */}
              <div className="grid grid-cols-4 gap-4">
                <StatCard
                  title="إجمالي المستأجرين"
                  value={data.stats.totalTenants.toString()}
                  icon={Building2}
                  subtext={`+ ${data.stats.newTenantsThisMonth} هذا الشهر`}
                  subtextCls="text-green-600"
                  subtextIcon={TrendingUp}
                />
                <StatCard
                  title="الإيراد الشهري (MRR)"
                  value={formatCurrency(data.stats.mrr)}
                  icon={Wallet}
                  subtext={`+ ${data.stats.mrrGrowth}% من الشهر الماضي`}
                  subtextCls="text-green-600"
                  subtextIcon={TrendingUp}
                />
                <StatCard
                  title="المستأجرون النشطون"
                  value={data.stats.activeTenants.toString()}
                  icon={CheckCircle2}
                  subtext={`${data.stats.trialTenants} في فترة التجربة`}
                  subtextCls="text-amber-600"
                />
                <StatCard
                  title="إجمالي المستخدمين"
                  value={data.stats.totalUsers.toString()}
                  icon={Users}
                  subtext={`عبر ${data.stats.totalTenants} مكتب محاماة`}
                  subtextCls="text-neutral-500"
                />
              </div>

              {/* Alert pills */}
              <div className="flex gap-3">
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-amber-200 bg-amber-50 text-sm text-amber-700">
                  <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
                  <span>{data.stats.suspendedTenants} مستأجرون موقوفون</span>
                </div>
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-red-200 bg-red-50 text-sm text-red-700">
                  <XCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                  <span>{data.stats.churnedThisMonth} إلغاء هذا الشهر</span>
                </div>
              </div>

              {/* SECTION 2 — CHARTS */}
              <div className="grid grid-cols-3 gap-6">
                <div className="col-span-2">
                  <MRRLineChart data={data.monthlyRevenue} />
                </div>
                <PlanDonutChart data={data.planDistribution} />
              </div>

              {/* SECTION 3 — PANELS */}
              <div className="grid grid-cols-2 gap-6">
                {/* Recent Tenants */}
                <div className="bg-white rounded-lg border border-[#E4E2DC] shadow-sm">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-[#E4E2DC]">
                    <h3 className="text-[15px] font-semibold text-[#0F2544]">أحدث المستأجرين المنضمين</h3>
                    <button className="text-sm text-[#C9A84C] hover:text-[#B8942E] flex items-center gap-1 transition-colors">
                      عرض الكل
                      <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                    </button>
                  </div>
                  <div className="p-2">
                    {data.recentTenants.map((t) => (
                      <RecentTenantRow key={t._id} tenant={t} />
                    ))}
                  </div>
                </div>

                {/* Expiring Tenants */}
                <div className="bg-white rounded-lg border border-[#E4E2DC] shadow-sm">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-[#E4E2DC]">
                    <h3 className="text-[15px] font-semibold text-[#0F2544]">اشتراكات تنتهي قريباً</h3>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">
                      {data.expiringTenants.length}
                    </span>
                  </div>
                  <div className="p-2">
                    {data.expiringTenants.map((t) => (
                      <ExpiringTenantRow key={t._id} tenant={t} />
                    ))}
                  </div>
                </div>
              </div>

              {/* SECTION 4 — SYSTEM METRICS */}
              <div className="grid grid-cols-3 gap-4">
                <StorageMetric used={data.stats.storageUsedGb} total={data.stats.storageTotalGb} />
                <CasesMetric totalCases={data.stats.totalCases} totalTenants={data.stats.totalTenants} />
                <RetentionRing rate={retentionRate} />
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Dev Controls */}
      <DevControlsPanel state={devState} onChange={handleDevChange} />
    </div>
  );
}

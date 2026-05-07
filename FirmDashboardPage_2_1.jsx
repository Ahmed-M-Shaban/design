import { useState, useEffect } from "react";
import {
  LayoutDashboard, Users, ScrollText, Briefcase, CalendarDays,
  CheckSquare, Wallet, Settings2, Bell, Search, LogOut,
  TrendingUp, AlertTriangle, CheckCircle2,
  UserPlus, FileUp, Archive, ChevronDown,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

// ─────────────────────────────────────────────
// TYPES (JSDoc for reference)
// IFirmDashboardStats, IUpcomingSession, IOverdueTask, IRecentActivity, IMonthlyFinancialData
// ─────────────────────────────────────────────

// ─────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────
const BRAND_NAVY = "#0F2544";
const ACCENT_GOLD = "#C9A84C";
const PAGE_BG = "#F8F7F4";
const BORDER_FOG = "#E4E2DC";

const MOCK_CURRENT_USER = {
  _id: "u_admin",
  firstName: "محمد",
  lastName: "السيد",
  email: "admin@alhaq.com",
  role: "firm_admin",
  tenant: {
    _id: "t1",
    firmNameAr: "مكتب الحق للمحاماة",
    firmName: "Al-Haq Law",
  },
};

const MOCK_STATS = {
  activeCases: 47,
  activeCasesChange: 8.3,
  sessionsThisWeek: 9,
  sessionsToday: 3,
  overdueTasks: 5,
  pendingTasks: 12,
  outstandingBalance: 38500,
  collectedThisMonth: 22300,
  totalClients: 84,
  newClientsThisMonth: 4,
};

const MOCK_UPCOMING_SESSIONS = [
  {
    _id: "s1",
    case: { _id: "c1", internalFileNumber: "MLF-2025-047", caseSubject: "نزاع تجاري على عقد توريد" },
    client: { _id: "cl1", fullNameAr: "شركة النيل للتجارة" },
    court: { nameAr: "محكمة القاهرة التجارية" },
    department: { nameAr: "الدائرة التجارية الثالثة" },
    hearingDate: new Date(Date.now() + 2 * 3600000).toISOString(),
    status: "scheduled",
  },
  {
    _id: "s2",
    case: { _id: "c2", internalFileNumber: "MLF-2025-031", caseSubject: "دعوى إخلاء مسكن" },
    client: { _id: "cl2", fullNameAr: "أحمد منصور كمال" },
    court: { nameAr: "محكمة الجيزة الابتدائية" },
    department: { nameAr: "الدائرة المدنية الأولى" },
    hearingDate: new Date(Date.now() + 26 * 3600000).toISOString(),
    status: "scheduled",
  },
  {
    _id: "s3",
    case: { _id: "c3", internalFileNumber: "MLF-2025-019", caseSubject: "قضية طلاق وحضانة" },
    client: { _id: "cl3", fullNameAr: "سارة علي محمود" },
    court: { nameAr: "محكمة القاهرة الابتدائية" },
    department: { nameAr: "دائرة الأحوال الشخصية" },
    hearingDate: new Date(Date.now() + 50 * 3600000).toISOString(),
    status: "scheduled",
  },
  {
    _id: "s4",
    case: { _id: "c4", internalFileNumber: "MLF-2025-052", caseSubject: "استئناف حكم ابتدائي" },
    client: { _id: "cl4", fullNameAr: "خالد إبراهيم ناصر" },
    court: { nameAr: "محكمة استئناف القاهرة" },
    department: { nameAr: "الدائرة المدنية" },
    hearingDate: new Date(Date.now() + 74 * 3600000).toISOString(),
    status: "scheduled",
  },
];

const MOCK_OVERDUE_TASKS = [
  {
    _id: "t1",
    title: "استخراج شهادة قيد جنائي للموكل",
    case: { _id: "c1", internalFileNumber: "MLF-2025-047" },
    assignedTo: { _id: "u2", firstName: "رامي", lastName: "حسن" },
    priority: "urgent",
    dueDate: new Date(Date.now() - 3 * 86400000).toISOString(),
    daysOverdue: 3,
  },
  {
    _id: "t2",
    title: "تسليم مستندات القضية للمحكمة",
    case: { _id: "c2", internalFileNumber: "MLF-2025-031" },
    assignedTo: { _id: "u3", firstName: "نورا", lastName: "أحمد" },
    priority: "high",
    dueDate: new Date(Date.now() - 1 * 86400000).toISOString(),
    daysOverdue: 1,
  },
  {
    _id: "t3",
    title: "متابعة تحصيل الأتعاب من الموكل",
    case: null,
    assignedTo: { _id: "u1", firstName: "محمد", lastName: "السيد" },
    priority: "medium",
    dueDate: new Date(Date.now() - 5 * 86400000).toISOString(),
    daysOverdue: 5,
  },
];

const MOCK_ACTIVITY = [
  { _id: "a1", type: "payment_received", description: "تم تسجيل دفعة جديدة", performedBy: { firstName: "محمد", lastName: "السيد" }, targetLabel: "شركة النيل للتجارة — ١٢٬٠٠٠ ج.م.", createdAt: new Date(Date.now() - 30 * 60000).toISOString() },
  { _id: "a2", type: "session_scheduled", description: "تم جدولة جلسة جديدة", performedBy: { firstName: "نورا", lastName: "أحمد" }, targetLabel: "MLF-2025-052 — ١٦ أبريل", createdAt: new Date(Date.now() - 2 * 3600000).toISOString() },
  { _id: "a3", type: "case_created", description: "تم إنشاء قضية جديدة", performedBy: { firstName: "رامي", lastName: "حسن" }, targetLabel: "MLF-2025-053 — نزاع عقاري", createdAt: new Date(Date.now() - 5 * 3600000).toISOString() },
  { _id: "a4", type: "task_completed", description: "تم إغلاق مهمة", performedBy: { firstName: "نورا", lastName: "أحمد" }, targetLabel: "تقديم مذكرة دفاع — MLF-2025-031", createdAt: new Date(Date.now() - 8 * 3600000).toISOString() },
  { _id: "a5", type: "client_added", description: "تمت إضافة موكل جديد", performedBy: { firstName: "محمد", lastName: "السيد" }, targetLabel: "خالد إبراهيم ناصر", createdAt: new Date(Date.now() - 24 * 3600000).toISOString() },
  { _id: "a6", type: "document_uploaded", description: "تم رفع مستند جديد", performedBy: { firstName: "رامي", lastName: "حسن" }, targetLabel: "عقد وكالة — MLF-2025-047", createdAt: new Date(Date.now() - 26 * 3600000).toISOString() },
];

const MOCK_FINANCIALS = [
  { month: "أكتوبر", collected: 15400, fees: 18000, expenses: 2100 },
  { month: "نوفمبر", collected: 17200, fees: 21500, expenses: 1800 },
  { month: "ديسمبر", collected: 14800, fees: 19200, expenses: 2400 },
  { month: "يناير", collected: 19600, fees: 23000, expenses: 1600 },
  { month: "فبراير", collected: 21100, fees: 24500, expenses: 2200 },
  { month: "مارس", collected: 22300, fees: 26800, expenses: 1900 },
];

// ─────────────────────────────────────────────
// MOCK RTK QUERY HOOK
// ─────────────────────────────────────────────
function useGetFirmDashboardQuery({ simulateLoading }) {
  const [state, setState] = useState({
    data: undefined,
    isLoading: true,
    isError: false,
  });

  useEffect(() => {
    setState({ data: undefined, isLoading: true, isError: false });
    if (simulateLoading) return;
    const t = setTimeout(() => {
      setState({
        data: {
          stats: MOCK_STATS,
          sessions: MOCK_UPCOMING_SESSIONS,
          tasks: MOCK_OVERDUE_TASKS,
          activity: MOCK_ACTIVITY,
          financials: MOCK_FINANCIALS,
        },
        isLoading: false,
        isError: false,
      });
    }, 1200);
    return () => clearTimeout(t);
  }, [simulateLoading]);

  return { ...state, refetch: () => {} };
}

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
function formatCurrency(amount) {
  return new Intl.NumberFormat("ar-EG", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatRelativeTime(isoDate) {
  const diff = Date.now() - new Date(isoDate).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 60) return `منذ ${mins} دقيقة`;
  if (hours < 24) return `منذ ${hours} ساعة`;
  return `منذ ${days} يوم`;
}

function getSessionTimeLabel(isoDate) {
  const diff = new Date(isoDate).getTime() - Date.now();
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (hours < 4) return `بعد ${hours} ساعات`;
  if (days < 1) return "اليوم";
  if (days === 1) return "غداً";
  return `بعد ${days} أيام`;
}

function isToday(isoDate) {
  const d = new Date(isoDate);
  const now = new Date();
  return (
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear()
  );
}

function isThisWeek(isoDate) {
  const diff = new Date(isoDate).getTime() - Date.now();
  return diff >= 0 && diff <= 7 * 86400000;
}

const PRIORITY_DOTS = {
  urgent: "#B91C1C",
  high: "#EA580C",
  medium: "#D97706",
  low: "#9CA3AF",
};

const ACTIVITY_ICON_CFG = {
  payment_received:  { Icon: Wallet,      bg: "#D1FAE5", color: "#065F46" },
  session_scheduled: { Icon: CalendarDays, bg: "#DBEAFE", color: "#1E40AF" },
  case_created:      { Icon: Briefcase,   bg: "#E0E7FF", color: "#3730A3" },
  task_completed:    { Icon: CheckSquare, bg: "#D1FAE5", color: "#065F46" },
  client_added:      { Icon: UserPlus,    bg: "#F3E8FF", color: "#6B21A8" },
  document_uploaded: { Icon: FileUp,      bg: "#FEF3C7", color: "#92400E" },
};

// ─────────────────────────────────────────────
// NAV DATA
// ─────────────────────────────────────────────
const NAV_GROUPS = [
  {
    label: "الرئيسية",
    items: [{ Icon: LayoutDashboard, label: "لوحة التحكم", active: true }],
  },
  {
    label: "إدارة القضايا",
    items: [
      { Icon: Users,        label: "العملاء" },
      { Icon: ScrollText,   label: "التوكيلات" },
      { Icon: Briefcase,    label: "القضايا" },
      { Icon: CalendarDays, label: "الجلسات" },
    ],
  },
  {
    label: "التشغيل",
    items: [
      { Icon: CheckSquare, label: "المهام", badge: 5 },
      { Icon: Wallet,      label: "المالية" },
    ],
  },
  {
    label: "الإعدادات",
    items: [{ Icon: Settings2, label: "إعدادات المكتب" }],
  },
];

// ─────────────────────────────────────────────
// SIDEBAR
// ─────────────────────────────────────────────
function Sidebar() {
  return (
    <div
      style={{
        width: 220,
        minWidth: 220,
        background: BRAND_NAVY,
        display: "flex",
        flexDirection: "column",
        height: "100%",
        flexShrink: 0,
      }}
    >
      {/* Firm identity */}
      <div style={{ padding: "18px 14px 14px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 8,
              background: "rgba(201,168,76,0.18)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: ACCENT_GOLD,
              fontWeight: 700,
              fontSize: 16,
              flexShrink: 0,
            }}
          >
            م
          </div>
          <div style={{ overflow: "hidden" }}>
            <div
              style={{
                color: "#fff",
                fontWeight: 600,
                fontSize: 13,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {MOCK_CURRENT_USER.tenant.firmNameAr}
            </div>
            <div style={{ color: "rgba(255,255,255,0.38)", fontSize: 11 }}>
              {MOCK_CURRENT_USER.tenant.firmName}
            </div>
          </div>
        </div>
        <div style={{ height: 1, background: "rgba(255,255,255,0.07)" }} />
      </div>

      {/* Nav groups */}
      <div style={{ flex: 1, overflowY: "auto", padding: "4px 8px" }}>
        {NAV_GROUPS.map((group) => (
          <div key={group.label} style={{ marginBottom: 6 }}>
            <div
              style={{
                color: "rgba(255,255,255,0.28)",
                fontSize: 9.5,
                fontWeight: 600,
                letterSpacing: "0.09em",
                textTransform: "uppercase",
                padding: "8px 8px 4px",
              }}
            >
              {group.label}
            </div>
            {group.items.map((item) => (
              <div
                key={item.label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 9,
                  padding: "8px 10px",
                  borderRadius: 6,
                  marginBottom: 1,
                  cursor: "pointer",
                  background: item.active ? "rgba(255,255,255,0.09)" : "transparent",
                  color: item.active ? ACCENT_GOLD : "rgba(255,255,255,0.55)",
                  fontSize: 13,
                  fontWeight: 500,
                  transition: "all 0.13s",
                }}
              >
                <item.Icon size={15} style={{ flexShrink: 0 }} />
                <span style={{ flex: 1 }}>{item.label}</span>
                {item.badge > 0 && (
                  <span
                    style={{
                      background: "#B91C1C",
                      color: "#fff",
                      fontSize: 10,
                      fontWeight: 700,
                      padding: "1px 6px",
                      borderRadius: 999,
                      minWidth: 18,
                      textAlign: "center",
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* User bottom */}
      <div
        style={{
          borderTop: "1px solid rgba(255,255,255,0.07)",
          padding: "10px 12px",
          display: "flex",
          alignItems: "center",
          gap: 9,
        }}
      >
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: "50%",
            background: "rgba(201,168,76,0.18)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: ACCENT_GOLD,
            fontSize: 11,
            fontWeight: 700,
            flexShrink: 0,
          }}
        >
          مس
        </div>
        <div style={{ flex: 1, overflow: "hidden" }}>
          <div
            style={{
              color: "#fff",
              fontSize: 12,
              fontWeight: 500,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {MOCK_CURRENT_USER.firstName} {MOCK_CURRENT_USER.lastName}
          </div>
          <div style={{ color: "rgba(255,255,255,0.38)", fontSize: 10 }}>مدير المكتب</div>
        </div>
        <LogOut size={14} style={{ color: "rgba(255,255,255,0.28)", cursor: "pointer", flexShrink: 0 }} />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// TOP BAR
// ─────────────────────────────────────────────
function TopBar() {
  return (
    <div
      style={{
        height: 56,
        background: "#fff",
        borderBottom: `1px solid ${BORDER_FOG}`,
        display: "flex",
        alignItems: "center",
        paddingRight: 28,
        paddingLeft: 18,
        gap: 12,
        flexShrink: 0,
        zIndex: 10,
      }}
    >
      {/* Breadcrumb (RTL — right side) */}
      <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
        <span style={{ color: "#9CA3AF", cursor: "pointer" }}>الرئيسية</span>
        <span style={{ color: "#C4C9D4" }}>‹</span>
        <span style={{ color: BRAND_NAVY, fontWeight: 500 }}>لوحة التحكم</span>
      </div>

      {/* Actions (left side) */}
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <button
          style={{
            width: 34,
            height: 34,
            borderRadius: 7,
            border: "none",
            background: "transparent",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#6B7280",
          }}
        >
          <Search size={16} />
        </button>
        <div style={{ width: 1, height: 18, background: BORDER_FOG }} />
        <div style={{ position: "relative" }}>
          <button
            style={{
              width: 34,
              height: 34,
              borderRadius: 7,
              border: "none",
              background: "transparent",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#6B7280",
            }}
          >
            <Bell size={16} />
          </button>
          <span
            style={{
              position: "absolute",
              top: 7,
              left: 7,
              width: 7,
              height: 7,
              background: "#B91C1C",
              borderRadius: "50%",
              border: "1.5px solid #fff",
            }}
          />
        </div>
        <div style={{ width: 1, height: 18, background: BORDER_FOG }} />
        <div style={{ display: "flex", alignItems: "center", gap: 7, cursor: "pointer" }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: "50%",
              background: "rgba(15,37,68,0.09)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: BRAND_NAVY,
              fontSize: 11,
              fontWeight: 700,
            }}
          >
            مس
          </div>
          <ChevronDown size={13} style={{ color: "#9CA3AF" }} />
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// KPI CARD
// ─────────────────────────────────────────────
function KpiCard({ title, value, icon: Icon, iconBg, iconColor, trend, trendLabel, subtext, subtextColor, borderVariant }) {
  return (
    <div
      style={{
        background: borderVariant === "danger" ? "rgba(255,241,241,0.6)" : "#fff",
        border: `1px solid ${borderVariant === "danger" ? "#FECACA" : BORDER_FOG}`,
        borderRadius: 10,
        padding: 18,
        boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 10 }}>
        <span
          style={{
            fontSize: 10.5,
            fontWeight: 500,
            color: "#6B7280",
            textTransform: "uppercase",
            letterSpacing: "0.05em",
          }}
        >
          {title}
        </span>
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: 8,
            background: iconBg,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon size={15} style={{ color: iconColor }} />
        </div>
      </div>
      <div
        style={{
          fontSize: 29,
          fontWeight: 700,
          color: BRAND_NAVY,
          lineHeight: 1,
          marginBottom: 6,
          fontFamily: "'JetBrains Mono', monospace",
          letterSpacing: "-0.02em",
        }}
      >
        {value}
      </div>
      {trend !== undefined && (
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <TrendingUp size={11} style={{ color: "#1A7F5A" }} />
          <span style={{ fontSize: 11, color: "#1A7F5A" }}>{trendLabel}</span>
        </div>
      )}
      {subtext && (
        <div style={{ fontSize: 11, color: subtextColor || "#6B7280", marginTop: trend !== undefined ? 0 : 0 }}>
          {subtext}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// SESSION ROW
// ─────────────────────────────────────────────
function UpcomingSessionRow({ session }) {
  const [hovered, setHovered] = useState(false);
  const isNear = new Date(session.hearingDate).getTime() - Date.now() < 4 * 3600000;
  const label = getSessionTimeLabel(session.hearingDate);
  const dateStr = new Date(session.hearingDate).toLocaleDateString("ar-EG", {
    day: "2-digit",
    month: "2-digit",
  });

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "flex",
        alignItems: "center",
        padding: "9px 14px",
        borderBottom: `1px solid rgba(228,226,220,0.45)`,
        cursor: "pointer",
        background: hovered ? "#F9FAFB" : "transparent",
        transition: "background 0.1s",
        gap: 10,
      }}
    >
      <div
        style={{
          width: 3,
          height: 42,
          borderRadius: 2,
          background: isNear ? "#2563EB" : "#D1D5DB",
          flexShrink: 0,
          marginLeft: 8,
        }}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
          <code
            style={{
              fontFamily: "monospace",
              fontSize: 10.5,
              background: "#F3F4F6",
              padding: "1px 5px",
              borderRadius: 4,
              color: "#374151",
              flexShrink: 0,
            }}
          >
            {session.case.internalFileNumber}
          </code>
          <span
            style={{
              fontSize: 12.5,
              fontWeight: 500,
              color: "#111827",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {session.case.caseSubject}
          </span>
        </div>
        <div style={{ fontSize: 11, color: "#6B7280", marginBottom: 1 }}>
          {session.court.nameAr} — {session.department.nameAr}
        </div>
        <div style={{ fontSize: 11, color: "#9CA3AF" }}>{session.client.fullNameAr}</div>
      </div>
      <div style={{ textAlign: "left", flexShrink: 0 }}>
        <div style={{ fontSize: 11.5, fontWeight: 600, color: isNear ? "#1D4ED8" : "#374151" }}>
          {label}
        </div>
        <div style={{ fontSize: 10.5, color: "#9CA3AF", fontFamily: "monospace", marginTop: 1 }}>
          {dateStr}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// OVERDUE TASK ROW
// ─────────────────────────────────────────────
function OverdueTaskRow({ task }) {
  const [hovered, setHovered] = useState(false);
  const dotColor = PRIORITY_DOTS[task.priority] || PRIORITY_DOTS.low;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "10px 14px",
        borderBottom: `1px solid rgba(228,226,220,0.45)`,
        cursor: "pointer",
        background: hovered ? "#FFF9F9" : "transparent",
        transition: "background 0.1s",
      }}
    >
      <div
        style={{
          width: 7,
          height: 7,
          borderRadius: "50%",
          background: dotColor,
          flexShrink: 0,
          marginTop: 1,
        }}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontSize: 12.5,
            fontWeight: 500,
            color: "#111827",
            marginBottom: 3,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {task.title}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {task.case ? (
            <code
              style={{
                fontFamily: "monospace",
                fontSize: 10.5,
                background: "#F3F4F6",
                padding: "1px 5px",
                borderRadius: 4,
                color: "#374151",
              }}
            >
              {task.case.internalFileNumber}
            </code>
          ) : (
            <span style={{ fontSize: 11, color: "#6B7280" }}>مهمة عامة</span>
          )}
          <span style={{ fontSize: 11, color: "#9CA3AF" }}>
            مسؤول: {task.assignedTo.firstName} {task.assignedTo.lastName}
          </span>
        </div>
      </div>
      <span style={{ fontSize: 11.5, fontWeight: 600, color: "#B91C1C", flexShrink: 0 }}>
        متأخرة {task.daysOverdue} يوم
      </span>
    </div>
  );
}

// ─────────────────────────────────────────────
// FINANCIAL CHART
// ─────────────────────────────────────────────
function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: "#fff",
        border: `1px solid ${BORDER_FOG}`,
        borderRadius: 8,
        padding: "10px 14px",
        fontSize: 12,
        direction: "rtl",
        boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
      }}
    >
      <div style={{ fontWeight: 600, color: BRAND_NAVY, marginBottom: 8 }}>{label}</div>
      {payload.map((p) => (
        <div
          key={p.name}
          style={{ display: "flex", justifyContent: "space-between", gap: 14, marginBottom: 4 }}
        >
          <span style={{ color: p.fill }}>{p.name}</span>
          <span style={{ fontFamily: "monospace", fontWeight: 500, color: "#374151" }}>
            {new Intl.NumberFormat("ar-EG", {
              style: "currency",
              currency: "EGP",
              maximumFractionDigits: 0,
            }).format(p.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

function FinancialBarChart({ data }) {
  const totals = {
    collected: data.reduce((s, d) => s + d.collected, 0),
    fees: data.reduce((s, d) => s + d.fees, 0),
    expenses: data.reduce((s, d) => s + d.expenses, 0),
  };

  const summaryItems = [
    { label: "إجمالي المحصّل", value: totals.collected, color: "#1A7F5A", bg: "#D1FAE5" },
    { label: "إجمالي الأتعاب", value: totals.fees, color: "#1E3A5F", bg: "#E0E7FF" },
    { label: "إجمالي المصروفات", value: totals.expenses, color: "#92400E", bg: "#FEF3C7" },
  ];

  return (
    <div
      style={{
        background: "#fff",
        border: `1px solid ${BORDER_FOG}`,
        borderRadius: 10,
        padding: "18px 20px",
        boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
        marginBottom: 22,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 18 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600, color: BRAND_NAVY }}>
            الأداء المالي — آخر ٦ أشهر
          </div>
          <div style={{ fontSize: 12, color: "#6B7280", marginTop: 2 }}>
            أكتوبر ٢٠٢٤ — مارس ٢٠٢٥
          </div>
        </div>
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          {[
            { color: "#1A7F5A", label: "المحصّل" },
            { color: BRAND_NAVY, label: "الأتعاب" },
            { color: ACCENT_GOLD, label: "المصروفات" },
          ].map((l) => (
            <div key={l.label} style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <div
                style={{ width: 10, height: 10, borderRadius: 2, background: l.color, flexShrink: 0 }}
              />
              <span style={{ fontSize: 11, color: "#6B7280" }}>{l.label}</span>
            </div>
          ))}
        </div>
      </div>

      <ResponsiveContainer width="100%" height={195}>
        <BarChart data={data} barGap={2} barCategoryGap="28%">
          <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
          <XAxis
            dataKey="month"
            tick={{ fontSize: 11, fill: "#9CA3AF", fontFamily: "Cairo, sans-serif" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 10, fill: "#C4C9D4" }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
            width={34}
          />
          <Tooltip content={<ChartTooltip />} />
          <Bar dataKey="collected" name="المحصّل" fill="#1A7F5A" radius={[3, 3, 0, 0]} />
          <Bar dataKey="fees"      name="الأتعاب" fill={BRAND_NAVY} radius={[3, 3, 0, 0]} />
          <Bar dataKey="expenses"  name="المصروفات" fill={ACCENT_GOLD} radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>

      {/* Summary pills */}
      <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
        {summaryItems.map((s) => (
          <div
            key={s.label}
            style={{
              background: s.bg,
              borderRadius: 8,
              padding: "5px 12px",
              display: "flex",
              gap: 6,
              alignItems: "center",
            }}
          >
            <span style={{ fontSize: 11, color: s.color, fontWeight: 500 }}>{s.label}:</span>
            <span
              style={{
                fontSize: 11.5,
                fontWeight: 700,
                color: s.color,
                fontFamily: "monospace",
              }}
            >
              {new Intl.NumberFormat("ar-EG", {
                style: "currency",
                currency: "EGP",
                maximumFractionDigits: 0,
              }).format(s.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// ACTIVITY FEED ITEM
// ─────────────────────────────────────────────
function ActivityFeedItem({ activity }) {
  const cfg = ACTIVITY_ICON_CFG[activity.type] ?? ACTIVITY_ICON_CFG.case_created;
  const initials =
    activity.performedBy.firstName[0] + activity.performedBy.lastName[0];

  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 10,
        padding: "10px 0",
        borderBottom: `1px solid rgba(228,226,220,0.4)`,
      }}
    >
      <div style={{ position: "relative", flexShrink: 0 }}>
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: "50%",
            background: "rgba(15,37,68,0.07)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: BRAND_NAVY,
            fontSize: 11,
            fontWeight: 700,
          }}
        >
          {initials}
        </div>
        <div
          style={{
            position: "absolute",
            bottom: -2,
            left: -2,
            width: 14,
            height: 14,
            borderRadius: "50%",
            background: cfg.bg,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: "1.5px solid #fff",
          }}
        >
          <cfg.Icon size={7} style={{ color: cfg.color }} />
        </div>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 12.5, color: "#374151" }}>{activity.description}</div>
        <div
          style={{
            fontSize: 11.5,
            color: ACCENT_GOLD,
            fontWeight: 500,
            marginTop: 2,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {activity.targetLabel}
        </div>
      </div>
      <span style={{ fontSize: 10.5, color: "#9CA3AF", flexShrink: 0, whiteSpace: "nowrap" }}>
        {formatRelativeTime(activity.createdAt)}
      </span>
    </div>
  );
}

// ─────────────────────────────────────────────
// SKELETON
// ─────────────────────────────────────────────
function Skel({ w = "100%", h = 14, mb = 8, r = 6 }) {
  return (
    <div
      style={{
        width: w,
        height: h,
        background: "#EAECF0",
        borderRadius: r,
        marginBottom: mb,
        animation: "skPulse 1.5s ease-in-out infinite",
        flexShrink: 0,
      }}
    />
  );
}

function DashboardSkeleton() {
  return (
    <div style={{ padding: "28px 32px" }}>
      <style>{`@keyframes skPulse { 0%,100%{opacity:1} 50%{opacity:0.45} }`}</style>
      {/* KPI */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginBottom: 22 }}>
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 10, padding: 18 }}
          >
            <Skel w="55%" h={11} mb={12} />
            <Skel w="42%" h={30} mb={10} />
            <Skel w="72%" h={10} mb={0} />
          </div>
        ))}
      </div>
      {/* Panels */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 22 }}>
        {[1, 2].map((i) => (
          <div
            key={i}
            style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 10, overflow: "hidden" }}
          >
            <div style={{ padding: "13px 16px", borderBottom: "1px solid #F3F4F6" }}>
              <Skel w="38%" h={13} mb={0} />
            </div>
            {[1, 2, 3, 4].map((j) => (
              <div key={j} style={{ padding: "11px 16px", borderBottom: "1px solid rgba(228,226,220,0.4)" }}>
                <Skel w="68%" h={12} mb={6} />
                <Skel w="46%" h={10} mb={0} />
              </div>
            ))}
          </div>
        ))}
      </div>
      {/* Chart */}
      <div
        style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 10, padding: 20, marginBottom: 22 }}
      >
        <Skel w="38%" h={14} mb={18} />
        <Skel h={195} mb={0} r={8} />
      </div>
      {/* Bottom row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 20 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 10, padding: 16 }}
            >
              <Skel w="50%" h={11} mb={10} />
              <Skel w="35%" h={26} mb={0} />
            </div>
          ))}
        </div>
        <div style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 10, overflow: "hidden" }}>
          <div style={{ padding: "13px 16px", borderBottom: "1px solid #F3F4F6" }}>
            <Skel w="32%" h={13} mb={0} />
          </div>
          <div style={{ padding: "0 16px" }}>
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} style={{ padding: "10px 0", borderBottom: "1px solid rgba(228,226,220,0.4)", display: "flex", gap: 10 }}>
                <Skel w={34} h={34} mb={0} r={999} />
                <div style={{ flex: 1 }}>
                  <Skel w="60%" h={12} mb={6} />
                  <Skel w="45%" h={10} mb={0} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// DEV CONTROLS
// ─────────────────────────────────────────────
function DevControls({ devState, setDevState }) {
  const [open, setOpen] = useState(true);
  return (
    <div
      style={{
        position: "fixed",
        bottom: 18,
        left: 18,
        zIndex: 1000,
        background: "#1E293B",
        color: "#E2E8F0",
        borderRadius: 10,
        padding: open ? "12px 14px" : "8px 12px",
        fontSize: 12,
        minWidth: open ? 210 : "auto",
        boxShadow: "0 4px 20px rgba(0,0,0,0.35)",
      }}
    >
      <div
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", marginBottom: open ? 10 : 0 }}
        onClick={() => setOpen((o) => !o)}
      >
        <span style={{ fontSize: 10.5, fontWeight: 700, color: "#94A3B8", letterSpacing: "0.06em", textTransform: "uppercase" }}>
          Dev Controls
        </span>
        <span style={{ color: "#64748B", fontSize: 14 }}>{open ? "−" : "+"}</span>
      </div>
      {open && (
        <>
          {[
            { key: "simulateLoading", label: "Simulate Loading" },
            { key: "simulateNoOverdueTasks", label: "No Overdue Tasks" },
            { key: "simulateNoSessions", label: "No Upcoming Sessions" },
          ].map((ctrl) => (
            <label key={ctrl.key} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={devState[ctrl.key]}
                onChange={(e) =>
                  setDevState((prev) => ({ ...prev, [ctrl.key]: e.target.checked }))
                }
                style={{ accentColor: "#3B82F6" }}
              />
              <span style={{ fontSize: 11.5 }}>{ctrl.label}</span>
            </label>
          ))}
          <div
            style={{
              marginTop: 8,
              paddingTop: 8,
              borderTop: "1px solid rgba(255,255,255,0.08)",
              fontSize: 10.5,
              color: "#94A3B8",
              marginBottom: 6,
              fontWeight: 600,
              letterSpacing: "0.05em",
              textTransform: "uppercase",
            }}
          >
            Session Filter
          </div>
          <div style={{ display: "flex", gap: 4 }}>
            {[
              { k: "all", l: "الكل" },
              { k: "today", l: "اليوم" },
              { k: "week", l: "الأسبوع" },
            ].map((f) => (
              <button
                key={f.k}
                onClick={() => setDevState((prev) => ({ ...prev, sessionFilter: f.k }))}
                style={{
                  padding: "3px 8px",
                  borderRadius: 5,
                  border: "none",
                  background:
                    devState.sessionFilter === f.k ? "#3B82F6" : "rgba(255,255,255,0.08)",
                  color: "#fff",
                  fontSize: 11,
                  cursor: "pointer",
                  fontFamily: "Cairo, sans-serif",
                }}
              >
                {f.l}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// PANEL HEADER
// ─────────────────────────────────────────────
function PanelHeader({ icon: Icon, iconColor, title, linkLabel, badge }) {
  return (
    <div
      style={{
        padding: "12px 14px",
        borderBottom: "1px solid #F3F4F6",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Icon size={15} style={{ color: iconColor }} />
        <span style={{ fontSize: 13.5, fontWeight: 600, color: BRAND_NAVY }}>{title}</span>
        {badge !== undefined && badge > 0 && (
          <span
            style={{
              background: "#B91C1C",
              color: "#fff",
              fontSize: 10,
              fontWeight: 700,
              padding: "1px 6px",
              borderRadius: 999,
            }}
          >
            {badge}
          </span>
        )}
      </div>
      <a href="#" style={{ fontSize: 11, color: "#1D4ED8", textDecoration: "none" }}>
        {linkLabel}
      </a>
    </div>
  );
}

// ─────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────
export default function FirmDashboardPage() {
  const [devState, setDevState] = useState({
    simulateLoading: false,
    simulateNoOverdueTasks: false,
    simulateNoSessions: false,
    sessionFilter: "all",
  });

  const { data, isLoading } = useGetFirmDashboardQuery({
    simulateLoading: devState.simulateLoading,
  });

  const stats = data?.stats ?? MOCK_STATS;

  const filteredSessions = (() => {
    if (!data || devState.simulateNoSessions) return [];
    const all = data.sessions ?? [];
    if (devState.sessionFilter === "today") return all.filter((s) => isToday(s.hearingDate));
    if (devState.sessionFilter === "week") return all.filter((s) => isThisWeek(s.hearingDate));
    return all;
  })();

  const filteredTasks = devState.simulateNoOverdueTasks ? [] : data?.tasks ?? [];

  return (
    <div
      dir="rtl"
      style={{
        fontFamily: "'Cairo', 'Noto Sans Arabic', system-ui, sans-serif",
        display: "flex",
        minHeight: "100vh",
        background: PAGE_BG,
        fontSize: 14,
      }}
    >
      {/* Global keyframes */}
      <style>{`
        @keyframes skPulse { 0%,100%{opacity:1} 50%{opacity:0.45} }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #D1D5DB; border-radius: 3px; }
      `}</style>

      {/* Sidebar */}
      <Sidebar />

      {/* Right shell */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        {/* Top bar */}
        <TopBar />

        {/* Content */}
        {isLoading ? (
          <DashboardSkeleton />
        ) : (
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              padding: "26px 30px 48px",
            }}
          >
            {/* ── Page Header ── */}
            <div style={{ marginBottom: 22 }}>
              <h1 style={{ fontSize: 22, fontWeight: 700, color: BRAND_NAVY, margin: 0 }}>
                مرحباً، {MOCK_CURRENT_USER.firstName} 👋
              </h1>
              <p style={{ fontSize: 13, color: "#6B7280", margin: "4px 0 0" }}>
                هذا ملخص نشاط مكتبك اليوم — الأحد، ١٣ أبريل ٢٠٢٥
              </p>
            </div>

            {/* ── Section 1: KPI Cards ── */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, 1fr)",
                gap: 14,
                marginBottom: 22,
              }}
            >
              <KpiCard
                title="القضايا النشطة"
                value={stats.activeCases}
                icon={Briefcase}
                iconBg="rgba(15,37,68,0.08)"
                iconColor={BRAND_NAVY}
                trend={stats.activeCasesChange}
                trendLabel={`+${stats.activeCasesChange}% من الشهر الماضي`}
              />
              <KpiCard
                title="جلسات هذا الأسبوع"
                value={stats.sessionsThisWeek}
                icon={CalendarDays}
                iconBg="#DBEAFE"
                iconColor="#1D4ED8"
                subtext={
                  stats.sessionsToday > 0
                    ? `${stats.sessionsToday} جلسة اليوم`
                    : "لا جلسات اليوم"
                }
                subtextColor={stats.sessionsToday > 0 ? "#B45309" : "#6B7280"}
              />
              <KpiCard
                title="المهام المتأخرة"
                value={stats.overdueTasks}
                icon={AlertTriangle}
                iconBg="#FEE2E2"
                iconColor="#B91C1C"
                subtext={`${stats.pendingTasks} مهمة معلقة إضافياً`}
                subtextColor="#6B7280"
                borderVariant={stats.overdueTasks > 0 ? "danger" : undefined}
              />
              <KpiCard
                title="الرصيد المستحق"
                value={formatCurrency(stats.outstandingBalance)}
                icon={Wallet}
                iconBg="#FEF3C7"
                iconColor="#B45309"
                subtext={`تحصّل: ${formatCurrency(stats.collectedThisMonth)}`}
                subtextColor="#1A7F5A"
              />
            </div>

            {/* ── Section 2: Sessions + Tasks ── */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 18,
                marginBottom: 22,
              }}
            >
              {/* Upcoming Sessions */}
              <div
                style={{
                  background: "#fff",
                  border: `1px solid ${BORDER_FOG}`,
                  borderRadius: 10,
                  boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                  overflow: "hidden",
                }}
              >
                <PanelHeader
                  icon={CalendarDays}
                  iconColor="#1D4ED8"
                  title="الجلسات القادمة"
                  linkLabel="عرض التقويم"
                />
                {/* Filter pills */}
                <div
                  style={{
                    padding: "8px 14px",
                    borderBottom: "1px solid #F9FAFB",
                    display: "flex",
                    gap: 6,
                  }}
                >
                  {[
                    { k: "all", l: "الكل" },
                    { k: "today", l: "اليوم" },
                    { k: "week", l: "هذا الأسبوع" },
                  ].map((f) => (
                    <button
                      key={f.k}
                      onClick={() =>
                        setDevState((p) => ({ ...p, sessionFilter: f.k }))
                      }
                      style={{
                        padding: "3px 10px",
                        borderRadius: 999,
                        border: "none",
                        fontSize: 11,
                        fontWeight: 500,
                        cursor: "pointer",
                        fontFamily: "Cairo, sans-serif",
                        background:
                          devState.sessionFilter === f.k ? BRAND_NAVY : "#F3F4F6",
                        color:
                          devState.sessionFilter === f.k ? "#fff" : "#6B7280",
                        transition: "all 0.13s",
                      }}
                    >
                      {f.l}
                    </button>
                  ))}
                </div>
                {filteredSessions.length === 0 ? (
                  <div style={{ padding: "36px 20px", textAlign: "center" }}>
                    <div
                      style={{
                        width: 46,
                        height: 46,
                        borderRadius: "50%",
                        background: "#F3F4F6",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        margin: "0 auto 12px",
                      }}
                    >
                      <CalendarDays size={20} style={{ color: "#9CA3AF" }} />
                    </div>
                    <div
                      style={{ fontSize: 13, fontWeight: 600, color: "#374151", marginBottom: 4 }}
                    >
                      لا توجد جلسات
                    </div>
                    <div style={{ fontSize: 12, color: "#9CA3AF" }}>
                      لا توجد جلسات في هذه الفترة
                    </div>
                  </div>
                ) : (
                  filteredSessions.map((s) => (
                    <UpcomingSessionRow key={s._id} session={s} />
                  ))
                )}
              </div>

              {/* Overdue Tasks */}
              <div
                style={{
                  background: "#fff",
                  border: `1px solid ${BORDER_FOG}`,
                  borderRadius: 10,
                  boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                  overflow: "hidden",
                }}
              >
                <PanelHeader
                  icon={AlertTriangle}
                  iconColor="#B91C1C"
                  title="المهام المتأخرة"
                  linkLabel="عرض الكل"
                  badge={filteredTasks.length}
                />
                {filteredTasks.length === 0 ? (
                  <div style={{ padding: "36px 20px", textAlign: "center" }}>
                    <div
                      style={{
                        width: 46,
                        height: 46,
                        borderRadius: "50%",
                        background: "#D1FAE5",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        margin: "0 auto 12px",
                      }}
                    >
                      <CheckCircle2 size={20} style={{ color: "#1A7F5A" }} />
                    </div>
                    <div
                      style={{ fontSize: 13, fontWeight: 600, color: "#374151", marginBottom: 4 }}
                    >
                      لا توجد مهام متأخرة
                    </div>
                    <div style={{ fontSize: 12, color: "#9CA3AF" }}>
                      أحسنت! جميع المهام في موعدها
                    </div>
                  </div>
                ) : (
                  filteredTasks.map((t) => <OverdueTaskRow key={t._id} task={t} />)
                )}
              </div>
            </div>

            {/* ── Section 3: Financial Chart ── */}
            <FinancialBarChart data={data?.financials ?? MOCK_FINANCIALS} />

            {/* ── Section 4: Mini Stats + Activity ── */}
            <div
              style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 18 }}
            >
              {/* Mini stat cards */}
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {/* Clients */}
                <div
                  style={{
                    background: "#fff",
                    border: `1px solid ${BORDER_FOG}`,
                    borderRadius: 10,
                    padding: 16,
                    boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                    <span style={{ fontSize: 11, color: "#6B7280", fontWeight: 500 }}>
                      إجمالي الموكلين
                    </span>
                    <Users size={14} style={{ color: BRAND_NAVY }} />
                  </div>
                  <div style={{ fontSize: 26, fontWeight: 700, color: BRAND_NAVY, marginBottom: 4 }}>
                    {stats.totalClients}
                  </div>
                  <div style={{ fontSize: 11, color: "#1A7F5A" }}>
                    +{stats.newClientsThisMonth} موكل هذا الشهر
                  </div>
                </div>

                {/* Task completion rate */}
                <div
                  style={{
                    background: "#fff",
                    border: `1px solid ${BORDER_FOG}`,
                    borderRadius: 10,
                    padding: 16,
                    boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                    <span style={{ fontSize: 11, color: "#6B7280", fontWeight: 500 }}>
                      معدل إتمام المهام
                    </span>
                    <CheckSquare size={14} style={{ color: "#1A7F5A" }} />
                  </div>
                  <div style={{ fontSize: 26, fontWeight: 700, color: BRAND_NAVY, marginBottom: 10 }}>
                    ٧٦٪
                  </div>
                  <div
                    style={{
                      height: 6,
                      background: "#F3F4F6",
                      borderRadius: 3,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: "76%",
                        height: "100%",
                        background: "#1A7F5A",
                        borderRadius: 3,
                      }}
                    />
                  </div>
                </div>

                {/* Closed cases */}
                <div
                  style={{
                    background: "#fff",
                    border: `1px solid ${BORDER_FOG}`,
                    borderRadius: 10,
                    padding: 16,
                    boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                    <span style={{ fontSize: 11, color: "#6B7280", fontWeight: 500 }}>
                      القضايا المغلقة هذا الشهر
                    </span>
                    <Archive size={14} style={{ color: "#6B7280" }} />
                  </div>
                  <div style={{ fontSize: 26, fontWeight: 700, color: BRAND_NAVY }}>٣</div>
                </div>
              </div>

              {/* Activity feed */}
              <div
                style={{
                  background: "#fff",
                  border: `1px solid ${BORDER_FOG}`,
                  borderRadius: 10,
                  boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                  overflow: "hidden",
                }}
              >
                <PanelHeader
                  icon={LayoutDashboard}
                  iconColor={BRAND_NAVY}
                  title="آخر الأنشطة"
                  linkLabel="عرض السجل الكامل"
                />
                <div style={{ padding: "0 16px" }}>
                  {(data?.activity ?? MOCK_ACTIVITY).map((a) => (
                    <ActivityFeedItem key={a._id} activity={a} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Dev Controls */}
      <DevControls devState={devState} setDevState={setDevState} />
    </div>
  );
}

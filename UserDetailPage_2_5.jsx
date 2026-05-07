import { useState, useEffect, useCallback, useReducer } from "react";
import {
  LayoutDashboard, Users, ScrollText, Briefcase, CalendarDays,
  CheckSquare, Wallet, Settings2, Bell, Search, LogOut,
  ChevronDown, Pencil, MoreHorizontal, KeyRound, UserX, UserCheck,
  ShieldCheck, Shield, CheckCircle2, AlertTriangle, Clock,
  Camera, Lock, ChevronRight, RefreshCw, X, Loader2, AlertCircle,
  Phone, CreditCard, Mail, Calendar, FileText, DollarSign,
  ListChecks, User, Scale, ClipboardList, Info,
} from "lucide-react";

// ─────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────
const BRAND_NAVY = "#0F2544";
const ACCENT_GOLD = "#C9A84C";
const PAGE_BG = "#F8F7F4";
const BORDER_FOG = "#E4E2DC";
const SUCCESS = "#1A7F5A";
const DANGER = "#B91C1C";

const MOCK_CURRENT_USER = {
  _id: "u_admin", firstName: "محمد", lastName: "السيد",
  email: "admin@alhaq.com", role: "firm_admin",
  tenant: { _id: "t1", firmNameAr: "مكتب الحق للمحاماة", firmName: "Al-Haq Law" },
};

// ─────────────────────────────────────────────
// MOCK DATA
// ─────────────────────────────────────────────
const MOCK_USER_BASE = {
  _id: "u2", tenant: "t1", firstName: "رامي", lastName: "حسن",
  email: "rami@alhaq.com", phone: "+201198765432", nationalId: "29901011234567",
  role: "lawyer",
  permissions: ["cases:view","cases:create","cases:edit","cases:close","clients:view","clients:create","sessions:view","sessions:create","tasks:view","tasks:create","financials:view","reports:view"],
  isActive: true, isEmailVerified: true, twoFactorEnabled: false,
  lastLoginAt: new Date(Date.now() - 2 * 3600000).toISOString(),
  createdAt: "2024-04-01", activeCasesCount: 18, completedTasksCount: 31,
};

const MOCK_CASES = [
  { _id: "c1", internalFileNumber: "MLF-2025-047", caseSubject: "نزاع تجاري على عقد توريد", status: "active", client: { fullNameAr: "شركة النيل للتجارة" } },
  { _id: "c2", internalFileNumber: "MLF-2025-031", caseSubject: "دعوى إخلاء مسكن", status: "active", client: { fullNameAr: "أحمد منصور كمال" } },
  { _id: "c3", internalFileNumber: "MLF-2025-019", caseSubject: "قضية طلاق وحضانة", status: "adjourned", client: { fullNameAr: "سارة علي محمود" } },
  { _id: "c4", internalFileNumber: "MLF-2025-008", caseSubject: "استئناف حكم ابتدائي", status: "won", client: { fullNameAr: "خالد إبراهيم ناصر" } },
];

const MOCK_ACTIVITY = [
  { _id: "al1", action: "أضاف جلسة جديدة", targetType: "session", targetLabel: "MLF-2025-047 — ١٦ أبريل", createdAt: new Date(Date.now() - 30 * 60000).toISOString() },
  { _id: "al2", action: "عدّل بيانات موكل", targetType: "client", targetLabel: "شركة النيل للتجارة", createdAt: new Date(Date.now() - 3 * 3600000).toISOString() },
  { _id: "al3", action: "رفع مستنداً جديداً", targetType: "case", targetLabel: "MLF-2025-031", createdAt: new Date(Date.now() - 6 * 3600000).toISOString() },
  { _id: "al4", action: "أغلق مهمة", targetType: "task", targetLabel: "تقديم مذكرة دفاع", createdAt: new Date(Date.now() - 24 * 3600000).toISOString() },
  { _id: "al5", action: "سجّل دفعة مالية", targetType: "payment", targetLabel: "MLF-2025-047 — ٨٬٠٠٠ ج.م.", createdAt: new Date(Date.now() - 48 * 3600000).toISOString() },
];

// ─────────────────────────────────────────────
// PERMISSION GROUPS (reuse from 2.4)
// ─────────────────────────────────────────────
const PERMISSION_GROUPS = [
  { id: "cases", label: "القضايا", Icon: Briefcase, color: "#1D4ED8", iconBg: "#DBEAFE",
    items: [{ id: "cases:view", label: "عرض القضايا" }, { id: "cases:create", label: "إضافة قضايا" }, { id: "cases:edit", label: "تعديل القضايا" }, { id: "cases:close", label: "إغلاق القضايا" }, { id: "cases:delete", label: "حذف القضايا", danger: true }] },
  { id: "clients", label: "الموكلون", Icon: Users, color: "#7C3AED", iconBg: "#EDE9FE",
    items: [{ id: "clients:view", label: "عرض الموكلين" }, { id: "clients:create", label: "إضافة موكلين" }, { id: "clients:edit", label: "تعديل بيانات الموكلين" }, { id: "clients:delete", label: "حذف الموكلين", danger: true }] },
  { id: "poa", label: "التوكيلات", Icon: FileText, color: "#0F766E", iconBg: "#CCFBF1",
    items: [{ id: "poa:view", label: "عرض التوكيلات" }, { id: "poa:create", label: "إضافة توكيلات" }, { id: "poa:edit", label: "تعديل التوكيلات" }, { id: "poa:delete", label: "حذف التوكيلات", danger: true }] },
  { id: "sessions", label: "الجلسات", Icon: Calendar, color: "#0369A1", iconBg: "#E0F2FE",
    items: [{ id: "sessions:view", label: "عرض الجلسات" }, { id: "sessions:create", label: "جدولة جلسات" }, { id: "sessions:edit", label: "تعديل الجلسات" }, { id: "sessions:delete", label: "حذف الجلسات", danger: true }] },
  { id: "tasks", label: "المهام", Icon: ListChecks, color: "#B45309", iconBg: "#FEF3C7",
    items: [{ id: "tasks:view", label: "عرض المهام" }, { id: "tasks:create", label: "إنشاء مهام" }, { id: "tasks:edit", label: "تعديل المهام" }, { id: "tasks:assign", label: "توزيع المهام" }] },
  { id: "financials", label: "الشؤون المالية", Icon: DollarSign, color: "#166534", iconBg: "#DCFCE7",
    items: [{ id: "financials:view", label: "عرض البيانات المالية" }, { id: "financials:create", label: "تسجيل المعاملات" }, { id: "financials:edit", label: "تعديل المالية" }, { id: "financials:delete", label: "حذف المعاملات", danger: true }, { id: "reports:view", label: "عرض التقارير" }] },
  { id: "users", label: "المستخدمون", Icon: User, color: "#374151", iconBg: "#F3F4F6",
    items: [{ id: "users:view", label: "عرض قائمة المستخدمين", secretaryDisabled: true }] },
];

const DEFAULT_PERMISSIONS = {
  lawyer: ["cases:view","cases:create","cases:edit","cases:close","clients:view","clients:create","clients:edit","poa:view","poa:create","poa:edit","sessions:view","sessions:create","sessions:edit","tasks:view","tasks:create","tasks:edit","tasks:assign","financials:view","reports:view"],
  secretary: ["cases:view","clients:view","clients:create","poa:view","sessions:view","sessions:create","tasks:view","tasks:create"],
};

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
function getRoleConfig(role) {
  const map = {
    firm_admin: { label: "مدير المكتب", bg: "#F3E8FF", color: "#6B21A8" },
    lawyer: { label: "محامٍ", bg: "#DBEAFE", color: "#1D4ED8" },
    secretary: { label: "سكرتير", bg: "#CCFBF1", color: "#0F766E" },
  };
  return map[role] ?? map.lawyer;
}

function getAvatarBg(role) {
  return { firm_admin: ["#F3E8FF","#7C3AED"], lawyer: ["#DBEAFE","#1D4ED8"], secretary: ["#CCFBF1","#0F766E"] }[role] ?? ["#DBEAFE","#1D4ED8"];
}

function getCaseStatusConfig(status) {
  const map = {
    active:   { label: "نشط", bg: "#D1FAE5", color: "#065F46" },
    adjourned:{ label: "مؤجل", bg: "#DBEAFE", color: "#1E40AF" },
    won:      { label: "كسب", bg: "#D1FAE5", color: "#065F46" },
    lost:     { label: "خسارة", bg: "#FEE2E2", color: "#991B1B" },
    settled:  { label: "تسوية", bg: "#EDE9FE", color: "#5B21B6" },
    closed:   { label: "مغلق", bg: "#F3F4F6", color: "#374151" },
    archived: { label: "مؤرشف", bg: "#F3F4F6", color: "#6B7280" },
  };
  return map[status] ?? map.closed;
}

function getActivityConfig(type) {
  const map = {
    session: { color: "#1D4ED8", Icon: Calendar },
    client:  { color: "#7C3AED", Icon: Users },
    case:    { color: BRAND_NAVY, Icon: Briefcase },
    task:    { color: SUCCESS, Icon: CheckSquare },
    payment: { color: "#B45309", Icon: DollarSign },
    poa:     { color: "#0F766E", Icon: FileText },
  };
  return map[type] ?? map.case;
}

function formatRelative(iso) {
  if (!iso) return "لم يسجّل بعد";
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000), h = Math.floor(diff / 3600000), d = Math.floor(diff / 86400000);
  if (m < 60) return `منذ ${m} دقيقة`;
  if (h < 24) return `منذ ${h} ساعة`;
  return `منذ ${d} يوم`;
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString("ar-EG", { day: "2-digit", month: "long", year: "numeric" });
}

// ─────────────────────────────────────────────
// MOCK RTK HOOKS
// ─────────────────────────────────────────────
function useGetUserByIdQuery(id, simulateLoading) {
  const [state, setState] = useState({ data: undefined, isLoading: true, isError: false });
  useEffect(() => {
    setState({ data: undefined, isLoading: true, isError: false });
    if (simulateLoading) return;
    const t = setTimeout(() => setState({ data: MOCK_USER_BASE, isLoading: false, isError: false }), 900);
    return () => clearTimeout(t);
  }, [simulateLoading]);
  return { ...state, refetch: () => {} };
}

function useMutation(simulateError) {
  const [isLoading, setIsLoading] = useState(false);
  const mutate = useCallback((payload) => ({
    unwrap: () => new Promise((res, rej) => {
      setIsLoading(true);
      setTimeout(() => { setIsLoading(false); simulateError ? rej({ data: { message: "خطأ في الاتصال" } }) : res(payload); }, 1200);
    })
  }), [simulateError]);
  return [mutate, { isLoading }];
}

// ─────────────────────────────────────────────
// TOAST
// ─────────────────────────────────────────────
function useToast() {
  const [toasts, setToasts] = useState([]);
  const show = useCallback((type, title, desc) => {
    const id = Math.random().toString(36).slice(2);
    setToasts(p => [...p, { id, type, title, desc }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), type === "success" ? 4000 : 6000);
  }, []);
  return { toasts, success: (t, d) => show("success", t, d), error: (t, d) => show("error", t, d) };
}

function ToastContainer({ toasts }) {
  return (
    <div style={{ position: "fixed", bottom: 18, right: 18, zIndex: 9999, display: "flex", flexDirection: "column", gap: 8, maxWidth: 320 }}>
      {toasts.map(t => (
        <div key={t.id} style={{ background: "#fff", border: `1px solid ${t.type === "success" ? "#BBF7D0" : "#FECACA"}`, borderRight: `3px solid ${t.type === "success" ? SUCCESS : DANGER}`, borderRadius: 8, padding: "10px 14px", boxShadow: "0 4px 12px rgba(0,0,0,0.1)", display: "flex", gap: 8 }}>
          {t.type === "success" ? <CheckCircle2 size={15} style={{ color: SUCCESS, flexShrink: 0 }} /> : <AlertCircle size={15} style={{ color: DANGER, flexShrink: 0 }} />}
          <div><div style={{ fontSize: 13, fontWeight: 600, color: "#111827" }}>{t.title}</div>{t.desc && <div style={{ fontSize: 11.5, color: "#6B7280", marginTop: 2 }}>{t.desc}</div>}</div>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// SHARED PRIMITIVES
// ─────────────────────────────────────────────
function Btn({ onClick, disabled, variant = "primary", children, icon: Icon, small }) {
  const [hov, setHov] = useState(false);
  const styles = {
    primary: { background: hov && !disabled ? "#071829" : BRAND_NAVY, color: "#fff", border: "none" },
    secondary: { background: hov && !disabled ? "#F3F4F6" : "#fff", color: BRAND_NAVY, border: `1px solid ${BRAND_NAVY}` },
    ghost: { background: hov && !disabled ? "#F3F4F6" : "transparent", color: "#374151", border: `1px solid ${BORDER_FOG}` },
    "ghost-danger": { background: hov && !disabled ? "#FEF2F2" : "transparent", color: DANGER, border: "1px solid #FECACA" },
    danger: { background: hov && !disabled ? "#991B1B" : DANGER, color: "#fff", border: "none" },
  };
  return (
    <button onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)} onClick={onClick} disabled={disabled}
      style={{ height: small ? 30 : 36, padding: small ? "0 10px" : "0 14px", borderRadius: 7, fontSize: small ? 11.5 : 13, fontWeight: 500, fontFamily: "Cairo, sans-serif", cursor: disabled ? "not-allowed" : "pointer", display: "inline-flex", alignItems: "center", gap: 6, opacity: disabled ? 0.55 : 1, transition: "all 0.13s", ...styles[variant] }}>
      {Icon && <Icon size={small ? 12 : 13} />}{children}
    </button>
  );
}

function FInput({ value, onChange, placeholder, dir, disabled, hasError, icon: Icon, readOnly }) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{ position: "relative" }}>
      {Icon && <Icon size={13} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", color: "#9CA3AF" }} />}
      <input value={value} onChange={onChange} placeholder={placeholder} dir={dir} disabled={disabled || readOnly} readOnly={readOnly}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        style={{ width: "100%", height: 38, padding: Icon ? "0 32px 0 10px" : "0 10px", border: `1.5px solid ${hasError ? DANGER : focused && !readOnly ? BRAND_NAVY : BORDER_FOG}`, borderRadius: 8, fontSize: 13, fontFamily: "Cairo, sans-serif", outline: "none", background: readOnly || disabled ? "#F9FAFB" : "#fff", color: readOnly ? "#9CA3AF" : "#111827", boxSizing: "border-box" }}
      />
    </div>
  );
}

function FieldError({ msg }) {
  if (!msg) return null;
  return <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 4 }}><AlertCircle size={11} style={{ color: DANGER }} /><span style={{ fontSize: 10.5, color: DANGER }}>{msg}</span></div>;
}

function Label({ children, required }) {
  return <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#374151", marginBottom: 5 }}>{children}{required && <span style={{ color: DANGER, marginRight: 3 }}>*</span>}</label>;
}

// ─────────────────────────────────────────────
// SIDEBAR + TOPBAR
// ─────────────────────────────────────────────
const SIDEBAR_NAV = [
  { label: "الرئيسية", items: [{ Icon: LayoutDashboard, label: "لوحة التحكم" }] },
  { label: "إدارة القضايا", items: [{ Icon: Users, label: "العملاء" }, { Icon: ScrollText, label: "التوكيلات" }, { Icon: Briefcase, label: "القضايا" }, { Icon: CalendarDays, label: "الجلسات" }] },
  { label: "التشغيل", items: [{ Icon: CheckSquare, label: "المهام" }, { Icon: Wallet, label: "المالية" }] },
  { label: "الإعدادات", items: [{ Icon: Settings2, label: "إعدادات المكتب", active: true }] },
];

function Sidebar() {
  return (
    <div style={{ width: 220, minWidth: 220, background: BRAND_NAVY, display: "flex", flexDirection: "column", height: "100%", flexShrink: 0 }}>
      <div style={{ padding: "18px 14px 14px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
          <div style={{ width: 38, height: 38, borderRadius: 8, background: "rgba(201,168,76,0.18)", display: "flex", alignItems: "center", justifyContent: "center", color: ACCENT_GOLD, fontWeight: 700, fontSize: 16, flexShrink: 0 }}>م</div>
          <div><div style={{ color: "#fff", fontWeight: 600, fontSize: 13 }}>{MOCK_CURRENT_USER.tenant.firmNameAr}</div><div style={{ color: "rgba(255,255,255,0.38)", fontSize: 11 }}>{MOCK_CURRENT_USER.tenant.firmName}</div></div>
        </div>
        <div style={{ height: 1, background: "rgba(255,255,255,0.07)" }} />
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: "4px 8px" }}>
        {SIDEBAR_NAV.map(group => (
          <div key={group.label} style={{ marginBottom: 6 }}>
            <div style={{ color: "rgba(255,255,255,0.28)", fontSize: 9.5, fontWeight: 600, letterSpacing: "0.09em", textTransform: "uppercase", padding: "8px 8px 4px" }}>{group.label}</div>
            {group.items.map(item => (
              <div key={item.label} style={{ display: "flex", alignItems: "center", gap: 9, padding: "8px 10px", borderRadius: 6, marginBottom: 1, cursor: "pointer", background: item.active ? "rgba(255,255,255,0.09)" : "transparent", color: item.active ? ACCENT_GOLD : "rgba(255,255,255,0.55)", fontSize: 13, fontWeight: 500 }}>
                <item.Icon size={15} /><span style={{ flex: 1 }}>{item.label}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div style={{ borderTop: "1px solid rgba(255,255,255,0.07)", padding: "10px 12px", display: "flex", alignItems: "center", gap: 9 }}>
        <div style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(201,168,76,0.18)", display: "flex", alignItems: "center", justifyContent: "center", color: ACCENT_GOLD, fontSize: 11, fontWeight: 700, flexShrink: 0 }}>مس</div>
        <div style={{ flex: 1 }}><div style={{ color: "#fff", fontSize: 12, fontWeight: 500 }}>{MOCK_CURRENT_USER.firstName} {MOCK_CURRENT_USER.lastName}</div><div style={{ color: "rgba(255,255,255,0.38)", fontSize: 10 }}>مدير المكتب</div></div>
        <LogOut size={14} style={{ color: "rgba(255,255,255,0.28)", cursor: "pointer" }} />
      </div>
    </div>
  );
}

function TopBar({ user }) {
  return (
    <div style={{ height: 56, background: "#fff", borderBottom: `1px solid ${BORDER_FOG}`, display: "flex", alignItems: "center", paddingRight: 28, paddingLeft: 18, gap: 12, flexShrink: 0 }}>
      <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 6, fontSize: 13, flexWrap: "wrap" }}>
        <span style={{ color: "#9CA3AF" }}>الرئيسية</span><span style={{ color: "#C4C9D4" }}>‹</span>
        <span style={{ color: "#9CA3AF" }}>إعدادات المكتب</span><span style={{ color: "#C4C9D4" }}>‹</span>
        <span style={{ color: "#9CA3AF" }}>إدارة المستخدمين</span><span style={{ color: "#C4C9D4" }}>‹</span>
        <span style={{ color: BRAND_NAVY, fontWeight: 500 }}>{user ? `${user.firstName} ${user.lastName}` : "..."}</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <button style={{ width: 34, height: 34, borderRadius: 7, border: "none", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#6B7280" }}><Search size={16} /></button>
        <div style={{ width: 1, height: 18, background: BORDER_FOG }} />
        <div style={{ position: "relative" }}>
          <button style={{ width: 34, height: 34, borderRadius: 7, border: "none", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#6B7280" }}><Bell size={16} /></button>
          <span style={{ position: "absolute", top: 7, left: 7, width: 7, height: 7, background: DANGER, borderRadius: "50%", border: "1.5px solid #fff" }} />
        </div>
        <div style={{ width: 1, height: 18, background: BORDER_FOG }} />
        <div style={{ display: "flex", alignItems: "center", gap: 7, cursor: "pointer" }}>
          <div style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(15,37,68,0.09)", display: "flex", alignItems: "center", justifyContent: "center", color: BRAND_NAVY, fontSize: 11, fontWeight: 700 }}>مس</div>
          <ChevronDown size={13} style={{ color: "#9CA3AF" }} />
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// SKELETON
// ─────────────────────────────────────────────
function Sk({ w = "100%", h = 14, mb = 8, r = 6 }) {
  return <div style={{ width: w, height: h, background: "#EAECF0", borderRadius: r, marginBottom: mb, animation: "skP 1.5s ease-in-out infinite" }} />;
}

function PageSkeleton() {
  return (
    <div style={{ padding: "24px 28px" }}>
      <div style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 12, padding: 24, marginBottom: 20, display: "flex", gap: 20 }}>
        <Sk w={72} h={72} r={999} mb={0} />
        <div style={{ flex: 1 }}><Sk w="38%" h={22} mb={10} /><Sk w="28%" h={14} mb={10} /><Sk w="45%" h={20} /></div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 20 }}>
        {[1,2,3,4].map(i => <div key={i} style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 10, padding: 16 }}><Sk w="55%" h={11} mb={10} /><Sk w="35%" h={26} mb={0} /></div>)}
      </div>
      <div style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 12, padding: 20 }}>
        <div style={{ display: "flex", gap: 20, marginBottom: 20 }}>{["المعلومات الشخصية","القضايا المسندة","سجل النشاط"].map(t => <Sk key={t} w={120} h={32} mb={0} r={8} />)}</div>
        {[1,2,3,4,5].map(i => <Sk key={i} h={16} mb={10} w={`${70 + i * 5}%`} />)}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// USER AVATAR LARGE
// ─────────────────────────────────────────────
function UserAvatarLarge({ user, size = 72 }) {
  const [hov, setHov] = useState(false);
  const initials = `${user.firstName[0]}${user.lastName[0]}`;
  const [bg, color] = getAvatarBg(user.role);
  return (
    <div style={{ position: "relative", flexShrink: 0 }}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}>
      <div style={{ width: size, height: size, borderRadius: "50%", background: bg, display: "flex", alignItems: "center", justifyContent: "center", color, fontSize: size * 0.3, fontWeight: 700, border: "3px solid #fff", boxShadow: "0 2px 8px rgba(0,0,0,0.1)" }}>
        {initials}
      </div>
      {hov && (
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
          <Camera size={18} style={{ color: "#fff" }} />
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// PROFILE HERO
// ─────────────────────────────────────────────
function UserProfileHero({ user, onEdit, onAction }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const roleCfg = getRoleConfig(user.role);

  return (
    <div style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 12, padding: "20px 24px", marginBottom: 18, boxShadow: "0 1px 4px rgba(0,0,0,0.04)", display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 20 }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 18 }}>
        <UserAvatarLarge user={user} />
        <div>
          <div style={{ fontSize: 21, fontWeight: 700, color: BRAND_NAVY, marginBottom: 4 }}>{user.firstName} {user.lastName}</div>
          <div style={{ fontSize: 13, color: "#6B7280", fontFamily: "monospace", marginBottom: 10 }}>{user.email}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span style={{ background: roleCfg.bg, color: roleCfg.color, fontSize: 11, fontWeight: 600, padding: "2px 9px", borderRadius: 999 }}>{roleCfg.label}</span>
            {user.isActive ? (
              <span style={{ display: "flex", alignItems: "center", gap: 4, background: "#D1FAE5", color: "#065F46", fontSize: 11, fontWeight: 600, padding: "2px 9px", borderRadius: 999 }}>
                <div style={{ width: 5, height: 5, borderRadius: "50%", background: SUCCESS }} />نشط
              </span>
            ) : (
              <span style={{ display: "flex", alignItems: "center", gap: 4, background: "#FEE2E2", color: "#991B1B", fontSize: 11, fontWeight: 600, padding: "2px 9px", borderRadius: 999 }}>
                <div style={{ width: 5, height: 5, borderRadius: "50%", background: DANGER }} />موقوف
              </span>
            )}
            {user.twoFactorEnabled && (
              <span style={{ display: "flex", alignItems: "center", gap: 4, background: "#D1FAE5", color: "#065F46", fontSize: 11, fontWeight: 600, padding: "2px 9px", borderRadius: 999 }}>
                <ShieldCheck size={11} />2FA
              </span>
            )}
          </div>
          <div style={{ fontSize: 11, color: "#9CA3AF", marginTop: 8 }}>عضو منذ {formatDate(user.createdAt)}</div>
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <Btn variant="secondary" icon={Pencil} onClick={onEdit}>تعديل البيانات</Btn>
        <div style={{ position: "relative" }}>
          <button onClick={() => setMenuOpen(o => !o)} style={{ width: 36, height: 36, borderRadius: 7, border: `1px solid ${BORDER_FOG}`, background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#6B7280" }}>
            <MoreHorizontal size={15} />
          </button>
          {menuOpen && (
            <div style={{ position: "absolute", left: 0, top: 40, background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 9, boxShadow: "0 8px 24px rgba(0,0,0,0.1)", zIndex: 50, minWidth: 200, padding: 4 }}>
              {[
                { Icon: KeyRound, label: "إعادة تعيين كلمة المرور", action: "reset", color: "#374151" },
                null,
                user.isActive
                  ? { Icon: UserX, label: "إيقاف الحساب", action: "deactivate", color: DANGER }
                  : { Icon: UserCheck, label: "تفعيل الحساب", action: "activate", color: SUCCESS },
              ].map((item, i) => item === null
                ? <div key={i} style={{ height: 1, background: BORDER_FOG, margin: "3px 0" }} />
                : <button key={item.label} onClick={() => { onAction(item.action); setMenuOpen(false); }}
                    style={{ width: "100%", display: "flex", alignItems: "center", gap: 9, padding: "8px 12px", background: "none", border: "none", cursor: "pointer", borderRadius: 6, fontFamily: "Cairo, sans-serif", fontSize: 13, color: item.color }}>
                    <item.Icon size={13} />{item.label}
                  </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// QUICK STATS
// ─────────────────────────────────────────────
function UserQuickStats({ user }) {
  const stats = [
    { label: "القضايا النشطة", value: user.activeCasesCount, Icon: Briefcase, iconBg: "#DBEAFE", iconColor: "#1D4ED8" },
    { label: "المهام المنجزة", value: user.completedTasksCount, Icon: CheckSquare, iconBg: "#D1FAE5", iconColor: SUCCESS },
    { label: "آخر نشاط", value: formatRelative(user.lastLoginAt), Icon: Clock, iconBg: "#F3F4F6", iconColor: "#6B7280", isText: true },
    {
      label: "التحقق الثنائي",
      value: user.twoFactorEnabled ? "مفعّل" : "غير مفعّل",
      Icon: user.twoFactorEnabled ? ShieldCheck : Shield,
      iconBg: user.twoFactorEnabled ? "#D1FAE5" : "#F3F4F6",
      iconColor: user.twoFactorEnabled ? SUCCESS : "#9CA3AF",
      isText: true,
      valueColor: user.twoFactorEnabled ? SUCCESS : "#9CA3AF",
    },
  ];

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 18 }}>
      {stats.map(s => (
        <div key={s.label} style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 10, padding: "14px 16px", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <span style={{ fontSize: 10.5, fontWeight: 500, color: "#6B7280", textTransform: "uppercase", letterSpacing: "0.04em" }}>{s.label}</span>
            <div style={{ width: 30, height: 30, borderRadius: 7, background: s.iconBg, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <s.Icon size={14} style={{ color: s.iconColor }} />
            </div>
          </div>
          <div style={{ fontSize: s.isText ? 15 : 26, fontWeight: 700, color: s.valueColor ?? BRAND_NAVY, lineHeight: 1.2 }}>{s.value}</div>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// PERMISSIONS DISPLAY (read-only)
// ─────────────────────────────────────────────
function PermissionsDisplay({ permissions, onEdit }) {
  return (
    <div style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 10, overflow: "hidden" }}>
      <div style={{ padding: "12px 16px", borderBottom: "1px solid #F3F4F6", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: BRAND_NAVY }}>الصلاحيات الممنوحة</span>
        <button onClick={onEdit} style={{ fontSize: 11.5, color: "#1D4ED8", background: "none", border: "none", cursor: "pointer", fontFamily: "Cairo, sans-serif", display: "flex", alignItems: "center", gap: 4 }}>
          <Pencil size={11} />تعديل الصلاحيات
        </button>
      </div>
      <div style={{ padding: "12px 16px" }}>
        {PERMISSION_GROUPS.map(group => {
          const granted = group.items.filter(i => permissions.includes(i.id));
          const total = group.items.length;
          if (total === 0) return null;
          return (
            <div key={group.id} style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 6 }}>
                <div style={{ width: 20, height: 20, borderRadius: 5, background: group.iconBg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <group.Icon size={11} style={{ color: group.color }} />
                </div>
                <span style={{ fontSize: 11.5, fontWeight: 600, color: "#374151" }}>{group.label}</span>
                <span style={{ fontSize: 10, color: "#9CA3AF" }}>{granted.length}/{total}</span>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 5, paddingRight: 27 }}>
                {group.items.map(item => {
                  const isGranted = permissions.includes(item.id);
                  return (
                    <span key={item.id} style={{
                      fontSize: 10.5, fontWeight: 500, padding: "2px 8px", borderRadius: 999,
                      background: isGranted ? "rgba(15,37,68,0.07)" : "#F3F4F6",
                      color: isGranted ? BRAND_NAVY : "#C4C9D4",
                      textDecoration: isGranted ? "none" : "line-through",
                    }}>{item.label}</span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// TAB: PERSONAL INFO
// ─────────────────────────────────────────────
function PersonalInfoTab({ user, onEditPermissions }) {
  const rows = [
    { label: "الاسم الأول", value: user.firstName },
    { label: "اسم العائلة", value: user.lastName },
    { label: "البريد الإلكتروني", value: user.email, mono: true, extra: user.isEmailVerified
      ? <CheckCircle2 size={13} style={{ color: SUCCESS }} />
      : <AlertTriangle size={13} style={{ color: "#D97706" }} /> },
    { label: "الهاتف", value: user.phone, mono: true, ltr: true },
    { label: "الرقم القومي", value: user.nationalId ?? "—", mono: true },
    { label: "الدور", value: (() => { const c = getRoleConfig(user.role); return <span style={{ background: c.bg, color: c.color, fontSize: 11, fontWeight: 600, padding: "2px 9px", borderRadius: 999 }}>{c.label}</span>; })() },
  ];

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
      {/* Basic info card */}
      <div style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 10, overflow: "hidden" }}>
        <div style={{ padding: "12px 16px", borderBottom: "1px solid #F3F4F6" }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: BRAND_NAVY }}>البيانات الأساسية</span>
        </div>
        <div style={{ padding: "8px 16px" }}>
          {rows.map((row, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: i < rows.length - 1 ? "1px solid #F9FAFB" : "none" }}>
              <span style={{ fontSize: 11.5, color: "#6B7280", fontWeight: 500 }}>{row.label}</span>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                {row.extra}
                {typeof row.value === "string"
                  ? <span style={{ fontSize: 13, color: "#111827", fontFamily: row.mono ? "monospace" : "inherit", direction: row.ltr ? "ltr" : undefined }}>{row.value}</span>
                  : row.value
                }
              </div>
            </div>
          ))}
        </div>
      </div>
      {/* Permissions */}
      <PermissionsDisplay permissions={user.permissions} onEdit={onEditPermissions} />
    </div>
  );
}

// ─────────────────────────────────────────────
// TAB: ASSIGNED CASES
// ─────────────────────────────────────────────
function AssignedCasesTab({ cases }) {
  if (!cases.length) return (
    <div style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 10, padding: "56px 20px", textAlign: "center" }}>
      <div style={{ width: 46, height: 46, borderRadius: "50%", background: "#F3F4F6", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}><Briefcase size={20} style={{ color: "#9CA3AF" }} /></div>
      <div style={{ fontSize: 14, fontWeight: 600, color: "#374151", marginBottom: 4 }}>لا توجد قضايا مُسندة</div>
      <div style={{ fontSize: 12, color: "#9CA3AF" }}>لم يتم إسناد أي قضايا لهذا المستخدم بعد</div>
    </div>
  );

  return (
    <div style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 10, overflow: "hidden" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ background: "#FAFAFA" }}>
            {["رقم الملف","موضوع القضية","الموكل","الحالة"].map(h => (
              <th key={h} style={{ padding: "10px 16px", fontSize: 10.5, fontWeight: 600, color: "#6B7280", textTransform: "uppercase", letterSpacing: "0.05em", textAlign: "right", borderBottom: `1px solid ${BORDER_FOG}` }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {cases.map(c => {
            const st = getCaseStatusConfig(c.status);
            return (
              <tr key={c._id} style={{ borderTop: "1px solid rgba(228,226,220,0.4)", cursor: "pointer" }}>
                <td style={{ padding: "12px 16px" }}>
                  <code style={{ fontFamily: "monospace", fontSize: 12, background: "#F3F4F6", padding: "2px 8px", borderRadius: 4, color: "#374151" }}>{c.internalFileNumber}</code>
                </td>
                <td style={{ padding: "12px 16px", fontSize: 13, color: "#111827", fontWeight: 500, maxWidth: 220 }}>
                  <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.caseSubject}</div>
                </td>
                <td style={{ padding: "12px 16px", fontSize: 12.5, color: "#6B7280" }}>{c.client.fullNameAr}</td>
                <td style={{ padding: "12px 16px" }}>
                  <span style={{ background: st.bg, color: st.color, fontSize: 11, fontWeight: 600, padding: "2px 9px", borderRadius: 999 }}>{st.label}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ─────────────────────────────────────────────
// TAB: ACTIVITY TIMELINE
// ─────────────────────────────────────────────
function ActivityTimeline({ activities }) {
  if (!activities.length) return (
    <div style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 10, padding: "56px 20px", textAlign: "center" }}>
      <div style={{ width: 46, height: 46, borderRadius: "50%", background: "#F3F4F6", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}><Clock size={20} style={{ color: "#9CA3AF" }} /></div>
      <div style={{ fontSize: 14, fontWeight: 600, color: "#374151" }}>لا يوجد نشاط مسجّل بعد</div>
    </div>
  );

  return (
    <div style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 10, padding: "20px 24px" }}>
      <div style={{ position: "relative" }}>
        {/* Vertical line */}
        <div style={{ position: "absolute", right: 10, top: 0, bottom: 0, width: 2, background: "#E5E7EB", borderRadius: 1 }} />
        {activities.map((a, i) => {
          const cfg = getActivityConfig(a.targetType);
          return (
            <div key={a._id} style={{ display: "flex", alignItems: "flex-start", gap: 16, marginBottom: i < activities.length - 1 ? 18 : 0, position: "relative" }}>
              {/* Dot */}
              <div style={{ width: 22, height: 22, borderRadius: "50%", background: cfg.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, zIndex: 1, border: "2px solid #fff", boxShadow: "0 0 0 2px rgba(0,0,0,0.05)" }}>
                <cfg.Icon size={10} style={{ color: "#fff" }} />
              </div>
              {/* Card */}
              <div style={{ flex: 1, background: "#FAFAFA", border: `1px solid ${BORDER_FOG}`, borderRadius: 9, padding: "10px 14px" }}>
                <div style={{ fontSize: 13, fontWeight: 500, color: "#111827", marginBottom: 3 }}>{a.action}</div>
                <div style={{ fontSize: 12, color: ACCENT_GOLD, fontWeight: 500, marginBottom: 5 }}>{a.targetLabel}</div>
                <div style={{ fontSize: 10.5, color: "#9CA3AF", fontFamily: "monospace" }}>{formatRelative(a.createdAt)}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// PERMISSION GROUP (edit, from 2.4)
// ─────────────────────────────────────────────
function EditPermissionGroup({ group, selectedPerms, onToggle, onToggleGroup, role, isExpanded, onToggleExpand }) {
  const available = group.items.filter(i => !(i.secretaryDisabled && role === "secretary"));
  const checked = available.filter(i => selectedPerms.includes(i.id)).length;
  const allCk = checked === available.length && available.length > 0;
  const someCk = checked > 0 && !allCk;

  return (
    <div style={{ border: `1px solid ${BORDER_FOG}`, borderRadius: 9, overflow: "hidden", marginBottom: 6 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", background: "#FAFAFA", cursor: "pointer" }} onClick={onToggleExpand}>
        <div style={{ width: 26, height: 26, borderRadius: 6, background: group.iconBg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <group.Icon size={13} style={{ color: group.color }} />
        </div>
        <span style={{ flex: 1, fontSize: 12.5, fontWeight: 600, color: "#1F2937" }}>{group.label}</span>
        <span style={{ background: checked > 0 ? "rgba(15,37,68,0.08)" : "#F3F4F6", color: checked > 0 ? BRAND_NAVY : "#9CA3AF", fontSize: 10, fontWeight: 700, padding: "1px 7px", borderRadius: 999 }}>{checked}/{available.length}</span>
        <div style={{ width: 17, height: 17, borderRadius: 4, border: `2px solid ${allCk || someCk ? BRAND_NAVY : "#D1D5DB"}`, background: allCk ? BRAND_NAVY : "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
          onClick={e => { e.stopPropagation(); onToggleGroup(group.id, !allCk); }}>
          {allCk && <div style={{ width: 5, height: 5, background: "#fff", borderRadius: 1 }} />}
          {someCk && <div style={{ width: 7, height: 2, background: BRAND_NAVY, borderRadius: 1 }} />}
        </div>
        <ChevronRight size={13} style={{ color: "#9CA3AF", transform: isExpanded ? "rotate(90deg)" : "none", transition: "transform 0.2s" }} />
      </div>
      {isExpanded && (
        <div style={{ padding: "5px 8px" }}>
          {group.items.map(item => {
            const dis = item.secretaryDisabled && role === "secretary";
            const ck = selectedPerms.includes(item.id);
            return (
              <div key={item.id} style={{ display: "flex", alignItems: "center", gap: 9, padding: "6px 7px", borderRadius: 6, cursor: dis ? "not-allowed" : "pointer", opacity: dis ? 0.4 : 1 }}
                onClick={() => !dis && onToggle(item.id)}>
                <div style={{ width: 16, height: 16, borderRadius: 4, border: `2px solid ${ck && !dis ? BRAND_NAVY : "#D1D5DB"}`, background: ck && !dis ? BRAND_NAVY : "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  {ck && !dis && <div style={{ width: 5, height: 5, borderRadius: 1, background: "#fff" }} />}
                </div>
                <span style={{ fontSize: 12, color: item.danger ? DANGER : "#374151" }}>{item.label}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// EDIT DIALOG
// ─────────────────────────────────────────────
function EditUserDialog({ user, onClose, onSave, isLoading }) {
  const [activeTab, setActiveTab] = useState("info");
  const [form, setForm] = useState({
    firstName: user.firstName, lastName: user.lastName,
    phone: user.phone, nationalId: user.nationalId ?? "",
    role: user.role, isActive: user.isActive,
  });
  const [perms, setPerms] = useState([...user.permissions]);
  const [errors, setErrors] = useState({});
  const [expandedGroups, setExpandedGroups] = useState(
    PERMISSION_GROUPS.reduce((a, g) => ({ ...a, [g.id]: true }), {})
  );

  const setF = (k, v) => { setForm(p => ({ ...p, [k]: v })); setErrors(e => ({ ...e, [k]: undefined })); };

  const validate = () => {
    const errs = {};
    if (form.firstName.length < 2) errs.firstName = "الاسم الأول مطلوب";
    if (form.lastName.length < 2) errs.lastName = "اسم العائلة مطلوب";
    if (!/^\+20[0-9]{10}$/.test(form.phone)) errs.phone = "مثال: +201012345678";
    if (form.nationalId && form.nationalId.length !== 14) errs.nationalId = "يجب أن يكون 14 رقماً";
    return errs;
  };

  const handleSave = () => {
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); setActiveTab("info"); return; }
    onSave({ ...form, permissions: perms });
  };

  const togglePerm = (id) => setPerms(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);
  const toggleGroup = (gid, checked) => {
    const g = PERMISSION_GROUPS.find(x => x.id === gid);
    if (!g) return;
    const gPerms = g.items.filter(i => !(i.secretaryDisabled && form.role === "secretary")).map(i => i.id);
    setPerms(p => checked ? [...new Set([...p, ...gPerms])] : p.filter(x => !gPerms.includes(x)));
  };

  const tabs = [{ id: "info", label: "البيانات الأساسية" }, { id: "permissions", label: "الصلاحيات" }];

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center" }}
      onClick={e => e.target === e.currentTarget && !isLoading && onClose()}>
      <div style={{ background: "#fff", borderRadius: 14, width: 600, maxWidth: "92vw", maxHeight: "88vh", display: "flex", flexDirection: "column", boxShadow: "0 20px 60px rgba(0,0,0,0.2)", overflow: "hidden" }}>
        {/* Header */}
        <div style={{ padding: "16px 20px", borderBottom: `1px solid ${BORDER_FOG}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: "rgba(15,37,68,0.07)", display: "flex", alignItems: "center", justifyContent: "center" }}><Pencil size={16} style={{ color: BRAND_NAVY }} /></div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: BRAND_NAVY }}>تعديل بيانات المستخدم</div>
              <div style={{ fontSize: 11.5, color: "#6B7280" }}>{user.firstName} {user.lastName}</div>
            </div>
          </div>
          <button onClick={() => !isLoading && onClose()} style={{ width: 30, height: 30, borderRadius: 7, border: "none", background: "#F3F4F6", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><X size={14} /></button>
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", borderBottom: `1px solid ${BORDER_FOG}`, padding: "0 20px" }}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              style={{ padding: "11px 16px", border: "none", background: "none", cursor: "pointer", fontSize: 13, fontWeight: activeTab === t.id ? 600 : 400, color: activeTab === t.id ? BRAND_NAVY : "#6B7280", borderBottom: `2px solid ${activeTab === t.id ? BRAND_NAVY : "transparent"}`, marginBottom: -1, fontFamily: "Cairo, sans-serif", transition: "all 0.15s" }}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: "auto", padding: "20px" }}>
          {activeTab === "info" ? (
            <div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
                <div><Label required>الاسم الأول</Label><FInput value={form.firstName} onChange={e => setF("firstName", e.target.value)} disabled={isLoading} hasError={!!errors.firstName} /><FieldError msg={errors.firstName} /></div>
                <div><Label required>اسم العائلة</Label><FInput value={form.lastName} onChange={e => setF("lastName", e.target.value)} disabled={isLoading} hasError={!!errors.lastName} /><FieldError msg={errors.lastName} /></div>
                <div>
                  <Label required>الهاتف</Label>
                  <div style={{ position: "relative" }}>
                    <Phone size={13} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", color: "#9CA3AF" }} />
                    <input value={form.phone} onChange={e => setF("phone", e.target.value)} dir="ltr" disabled={isLoading}
                      style={{ width: "100%", height: 38, paddingRight: 32, paddingLeft: 10, border: `1.5px solid ${errors.phone ? DANGER : BORDER_FOG}`, borderRadius: 8, fontSize: 13, fontFamily: "monospace", outline: "none", background: "#fff", boxSizing: "border-box" }} />
                  </div>
                  <FieldError msg={errors.phone} />
                </div>
                <div>
                  <Label>الرقم القومي</Label>
                  <div style={{ position: "relative" }}>
                    <CreditCard size={13} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", color: "#9CA3AF" }} />
                    <input value={form.nationalId} onChange={e => setF("nationalId", e.target.value)} dir="ltr" disabled={isLoading} placeholder="14 رقماً"
                      style={{ width: "100%", height: 38, paddingRight: 32, paddingLeft: 10, border: `1.5px solid ${errors.nationalId ? DANGER : BORDER_FOG}`, borderRadius: 8, fontSize: 13, fontFamily: "monospace", outline: "none", background: "#fff", boxSizing: "border-box" }} />
                  </div>
                  <FieldError msg={errors.nationalId} />
                </div>
              </div>
              {/* Email read-only */}
              <div style={{ marginBottom: 14 }}>
                <Label>البريد الإلكتروني</Label>
                <div style={{ position: "relative" }}>
                  <Mail size={13} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", color: "#9CA3AF" }} />
                  <Lock size={12} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#C4C9D4" }} />
                  <input value={user.email} readOnly dir="ltr"
                    style={{ width: "100%", height: 38, paddingRight: 32, paddingLeft: 28, border: `1.5px solid ${BORDER_FOG}`, borderRadius: 8, fontSize: 13, fontFamily: "monospace", outline: "none", background: "#F9FAFB", color: "#9CA3AF", boxSizing: "border-box" }} />
                </div>
                <div style={{ fontSize: 10.5, color: "#9CA3AF", marginTop: 3 }}>البريد الإلكتروني لا يمكن تغييره</div>
              </div>
              {/* Role */}
              {user.role !== "firm_admin" && (
                <div style={{ marginBottom: 14 }}>
                  <Label>الدور الوظيفي</Label>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    {["lawyer", "secretary"].map(r => {
                      const cfg = getRoleConfig(r);
                      const isSelected = form.role === r;
                      return (
                        <button key={r} type="button" onClick={() => setF("role", r)} disabled={isLoading}
                          style={{ padding: "10px 12px", borderRadius: 8, border: `2px solid ${isSelected ? BRAND_NAVY : BORDER_FOG}`, background: isSelected ? "rgba(15,37,68,0.04)" : "#fff", cursor: "pointer", display: "flex", alignItems: "center", gap: 9, fontFamily: "Cairo, sans-serif" }}>
                          <span style={{ background: cfg.bg, color: cfg.color, fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 999 }}>{cfg.label}</span>
                          {isSelected && <CheckCircle2 size={14} style={{ color: BRAND_NAVY, marginRight: "auto" }} />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              {/* isActive switch */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 14px", background: "#F9FAFB", borderRadius: 8, border: `1px solid ${BORDER_FOG}` }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 500, color: "#111827" }}>الحساب نشط</div>
                  <div style={{ fontSize: 11, color: "#6B7280" }}>إيقاف الحساب يمنع المستخدم من تسجيل الدخول</div>
                </div>
                <button type="button" onClick={() => setF("isActive", !form.isActive)} disabled={user.role === "firm_admin" || isLoading}
                  style={{ width: 42, height: 24, borderRadius: 12, border: "none", background: form.isActive ? SUCCESS : "#D1D5DB", position: "relative", cursor: user.role === "firm_admin" ? "not-allowed" : "pointer", transition: "background 0.2s" }}>
                  <div style={{ position: "absolute", top: 3, [form.isActive ? "right" : "left"]: 3, width: 18, height: 18, borderRadius: "50%", background: "#fff", transition: "all 0.2s", boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }} />
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "#374151" }}>الصلاحيات الممنوحة ({perms.length})</span>
                <button onClick={() => setPerms([...DEFAULT_PERMISSIONS[form.role] ?? []])}
                  style={{ fontSize: 11.5, color: ACCENT_GOLD, background: "none", border: "none", cursor: "pointer", fontFamily: "Cairo, sans-serif", display: "flex", alignItems: "center", gap: 4 }}>
                  <RefreshCw size={11} />استخدام الإعدادات الافتراضية للدور
                </button>
              </div>
              {PERMISSION_GROUPS.map(g => (
                <EditPermissionGroup key={g.id} group={g} selectedPerms={perms} onToggle={togglePerm} onToggleGroup={toggleGroup} role={form.role}
                  isExpanded={expandedGroups[g.id] ?? true}
                  onToggleExpand={() => setExpandedGroups(p => ({ ...p, [g.id]: !p[g.id] }))} />
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: "14px 20px", borderTop: `1px solid ${BORDER_FOG}`, display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <Btn variant="ghost" onClick={onClose} disabled={isLoading}>إلغاء</Btn>
          <Btn onClick={handleSave} disabled={isLoading}>
            {isLoading ? <><Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} />جاري الحفظ...</> : "حفظ التعديلات"}
          </Btn>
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
    <div style={{ position: "fixed", bottom: 18, left: 18, zIndex: 900, background: "#1E293B", color: "#E2E8F0", borderRadius: 10, padding: open ? "12px 14px" : "8px 12px", fontSize: 12, minWidth: open ? 220 : "auto", boxShadow: "0 4px 20px rgba(0,0,0,0.35)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", marginBottom: open ? 10 : 0 }} onClick={() => setOpen(o => !o)}>
        <span style={{ fontSize: 10.5, fontWeight: 700, color: "#94A3B8", letterSpacing: "0.06em", textTransform: "uppercase" }}>Dev Controls</span>
        <span style={{ color: "#64748B" }}>{open ? "−" : "+"}</span>
      </div>
      {open && (
        <>
          {[{ key: "simulateLoading", label: "Simulate Loading" }, { key: "simulateError", label: "Simulate Save Error" }].map(ctrl => (
            <label key={ctrl.key} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7, cursor: "pointer" }}>
              <input type="checkbox" checked={devState[ctrl.key]} onChange={e => setDevState(p => ({ ...p, [ctrl.key]: e.target.checked }))} style={{ accentColor: "#3B82F6" }} />
              <span style={{ fontSize: 11.5 }}>{ctrl.label}</span>
            </label>
          ))}
          <div style={{ marginTop: 8, paddingTop: 8, borderTop: "1px solid rgba(255,255,255,0.08)", fontSize: 10.5, color: "#94A3B8", marginBottom: 6, fontWeight: 600, textTransform: "uppercase" }}>User Status</div>
          <div style={{ display: "flex", gap: 5, marginBottom: 8 }}>
            {["active","inactive"].map(s => (
              <button key={s} onClick={() => setDevState(p => ({ ...p, userStatus: s }))}
                style={{ padding: "3px 9px", borderRadius: 5, border: "none", background: devState.userStatus === s ? "#3B82F6" : "rgba(255,255,255,0.08)", color: "#fff", fontSize: 11, cursor: "pointer", fontFamily: "Cairo, sans-serif" }}>
                {s === "active" ? "نشط" : "موقوف"}
              </button>
            ))}
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7, cursor: "pointer" }}>
            <input type="checkbox" checked={devState.has2FA} onChange={e => setDevState(p => ({ ...p, has2FA: e.target.checked }))} style={{ accentColor: "#3B82F6" }} />
            <span style={{ fontSize: 11.5 }}>Has 2FA</span>
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
            <input type="checkbox" checked={devState.showEditDialog} onChange={e => setDevState(p => ({ ...p, showEditDialog: e.target.checked }))} style={{ accentColor: "#3B82F6" }} />
            <span style={{ fontSize: 11.5 }}>Show Edit Dialog</span>
          </label>
        </>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────
export default function UserDetailPage() {
  const [devState, setDevState] = useState({
    simulateLoading: false, simulateError: false,
    userStatus: "active", has2FA: false, showEditDialog: false,
  });

  const [activeTab, setActiveTab] = useState("info");
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [liveUser, setLiveUser] = useState(null);

  const { data, isLoading } = useGetUserByIdQuery("u2", devState.simulateLoading);
  const [updateUser, { isLoading: isSaving }] = useMutation(devState.simulateError);
  const toast = useToast();

  useEffect(() => {
    if (data) {
      setLiveUser({
        ...data,
        isActive: devState.userStatus === "active",
        twoFactorEnabled: devState.has2FA,
      });
    }
  }, [data, devState.userStatus, devState.has2FA]);

  useEffect(() => {
    if (devState.showEditDialog) setEditDialogOpen(true);
  }, [devState.showEditDialog]);

  const handleSave = async (payload) => {
    try {
      await updateUser(payload).unwrap();
      setLiveUser(prev => ({ ...prev, ...payload }));
      toast.success("تم حفظ التعديلات", "تم تحديث بيانات المستخدم بنجاح");
      setEditDialogOpen(false);
      setDevState(p => ({ ...p, showEditDialog: false }));
    } catch (err) {
      toast.error("فشل الحفظ", err?.data?.message ?? "حدث خطأ غير متوقع");
    }
  };

  const handleAction = (action) => {
    if (action === "deactivate") {
      setLiveUser(prev => prev ? { ...prev, isActive: false } : prev);
      setDevState(p => ({ ...p, userStatus: "inactive" }));
      toast.success("تم إيقاف الحساب");
    } else if (action === "activate") {
      setLiveUser(prev => prev ? { ...prev, isActive: true } : prev);
      setDevState(p => ({ ...p, userStatus: "active" }));
      toast.success("تم تفعيل الحساب");
    } else if (action === "reset") {
      toast.success("تم إرسال رابط إعادة التعيين", liveUser?.email ?? "");
    }
  };

  const TABS = [
    { id: "info", label: "المعلومات الشخصية" },
    { id: "cases", label: `القضايا المُسندة (${MOCK_CASES.length})` },
    { id: "activity", label: "سجل النشاط" },
  ];

  return (
    <div dir="rtl" style={{ fontFamily: "'Cairo', 'Noto Sans Arabic', system-ui, sans-serif", display: "flex", minHeight: "100vh", background: PAGE_BG, fontSize: 14 }}>
      <style>{`
        @keyframes skP { 0%,100%{opacity:1} 50%{opacity:0.45} }
        @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-thumb { background: #D1D5DB; border-radius: 3px; }
        tr:hover td { background: rgba(249,250,251,0.6) !important; }
      `}</style>

      <Sidebar />

      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <TopBar user={liveUser} />

        <div style={{ flex: 1, overflowY: "auto", padding: "24px 28px 48px" }}>
          {isLoading || !liveUser ? (
            <PageSkeleton />
          ) : (
            <>
              {/* Inactive banner */}
              {!liveUser.isActive && (
                <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 9, padding: "10px 16px", marginBottom: 16, display: "flex", alignItems: "center", gap: 9 }}>
                  <AlertTriangle size={15} style={{ color: DANGER, flexShrink: 0 }} />
                  <span style={{ fontSize: 13, color: "#991B1B" }}>هذا الحساب موقوف حالياً — لن يتمكن المستخدم من تسجيل الدخول حتى يتم تفعيله</span>
                </div>
              )}

              {/* Hero */}
              <UserProfileHero user={liveUser} onEdit={() => setEditDialogOpen(true)} onAction={handleAction} />

              {/* Quick stats */}
              <UserQuickStats user={liveUser} />

              {/* Tabs */}
              <div style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 12, overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
                <div style={{ display: "flex", borderBottom: `1px solid ${BORDER_FOG}`, padding: "0 20px" }}>
                  {TABS.map(t => (
                    <button key={t.id} onClick={() => setActiveTab(t.id)}
                      style={{ padding: "12px 16px", border: "none", background: "none", cursor: "pointer", fontSize: 13, fontWeight: activeTab === t.id ? 600 : 400, color: activeTab === t.id ? BRAND_NAVY : "#6B7280", borderBottom: `2px solid ${activeTab === t.id ? BRAND_NAVY : "transparent"}`, marginBottom: -1, fontFamily: "Cairo, sans-serif", transition: "all 0.15s", whiteSpace: "nowrap" }}>
                      {t.label}
                    </button>
                  ))}
                </div>
                <div style={{ padding: 20 }}>
                  {activeTab === "info" && <PersonalInfoTab user={liveUser} onEditPermissions={() => { setEditDialogOpen(true); }} />}
                  {activeTab === "cases" && <AssignedCasesTab cases={MOCK_CASES} />}
                  {activeTab === "activity" && <ActivityTimeline activities={MOCK_ACTIVITY} />}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Edit dialog */}
      {(editDialogOpen && liveUser) && (
        <EditUserDialog user={liveUser} onClose={() => { setEditDialogOpen(false); setDevState(p => ({ ...p, showEditDialog: false })); }} onSave={handleSave} isLoading={isSaving} />
      )}

      <ToastContainer toasts={toast.toasts} />
      <DevControls devState={devState} setDevState={setDevState} />
    </div>
  );
}

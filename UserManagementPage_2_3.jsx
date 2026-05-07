import { useState, useEffect, useReducer, useCallback } from "react";
import {
  LayoutDashboard, Users, ScrollText, Briefcase, CalendarDays,
  CheckSquare, Wallet, Settings2, Bell, Search, LogOut,
  ChevronDown, MoreHorizontal, Eye, Pencil, KeyRound, Trash2,
  ShieldCheck, Shield, AlertTriangle, CheckCircle2, Clock,
  UserPlus, X, Loader2, AlertCircle, RefreshCw, UserX, UserCheck,
  Mail,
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
const MOCK_USERS = [
  { _id: "u1", tenant: "t1", firstName: "محمد", lastName: "السيد", email: "admin@alhaq.com", phone: "+201012345678", role: "firm_admin", permissions: [], isActive: true, isEmailVerified: true, twoFactorEnabled: true, lastLoginAt: new Date(Date.now() - 30 * 60000).toISOString(), createdAt: "2024-03-10", activeCasesCount: 12, completedTasksCount: 47 },
  { _id: "u2", tenant: "t1", firstName: "رامي", lastName: "حسن", email: "rami@alhaq.com", phone: "+201198765432", role: "lawyer", permissions: [], isActive: true, isEmailVerified: true, twoFactorEnabled: false, lastLoginAt: new Date(Date.now() - 2 * 3600000).toISOString(), createdAt: "2024-04-01", activeCasesCount: 18, completedTasksCount: 31 },
  { _id: "u3", tenant: "t1", firstName: "نورا", lastName: "أحمد", email: "nora@alhaq.com", phone: "+201234567890", role: "lawyer", permissions: [], isActive: true, isEmailVerified: true, twoFactorEnabled: false, lastLoginAt: new Date(Date.now() - 5 * 3600000).toISOString(), createdAt: "2024-05-15", activeCasesCount: 11, completedTasksCount: 28 },
  { _id: "u4", tenant: "t1", firstName: "سارة", lastName: "محمود", email: "sara@alhaq.com", phone: "+201109876543", role: "secretary", permissions: [], isActive: true, isEmailVerified: true, twoFactorEnabled: false, lastLoginAt: new Date(Date.now() - 1 * 3600000).toISOString(), createdAt: "2024-06-01", activeCasesCount: 0, completedTasksCount: 15 },
  { _id: "u5", tenant: "t1", firstName: "خالد", lastName: "إبراهيم", email: "khaled@alhaq.com", phone: "+201567890123", role: "lawyer", permissions: [], isActive: false, isEmailVerified: true, twoFactorEnabled: false, lastLoginAt: new Date(Date.now() - 30 * 86400000).toISOString(), createdAt: "2024-02-10", activeCasesCount: 0, completedTasksCount: 52 },
  { _id: "u6", tenant: "t1", firstName: "ياسمين", lastName: "فريد", email: "yasmin@alhaq.com", phone: "+201333444555", role: "secretary", permissions: [], isActive: true, isEmailVerified: false, twoFactorEnabled: false, lastLoginAt: null, createdAt: "2025-03-28", activeCasesCount: 0, completedTasksCount: 0 },
];

const MOCK_PENDING_INVITES = [
  { _id: "inv1", email: "new.lawyer@email.com", role: "lawyer", invitedBy: "محمد السيد", invitedAt: new Date(Date.now() - 2 * 86400000).toISOString(), expiresAt: new Date(Date.now() + 46 * 3600000).toISOString() },
];

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
function getRoleConfig(role) {
  const map = {
    firm_admin: { label: "مدير المكتب", bg: "#F3E8FF", color: "#6B21A8" },
    lawyer:     { label: "محامٍ",        bg: "#DBEAFE", color: "#1D4ED8" },
    secretary:  { label: "سكرتير",       bg: "#CCFBF1", color: "#0F766E" },
  };
  return map[role] ?? map.lawyer;
}

function getAvatarBg(role) {
  const map = { firm_admin: ["#F3E8FF", "#7C3AED"], lawyer: ["#DBEAFE", "#1D4ED8"], secretary: ["#CCFBF1", "#0F766E"] };
  return map[role] ?? map.lawyer;
}

function formatRelative(iso) {
  if (!iso) return null;
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000), h = Math.floor(diff / 3600000), d = Math.floor(diff / 86400000);
  if (m < 60) return `منذ ${m} دقيقة`;
  if (h < 24) return `منذ ${h} ساعة`;
  return `منذ ${d} يوم`;
}

function formatDate(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function isExpired(iso) {
  return new Date(iso).getTime() < Date.now();
}

// ─────────────────────────────────────────────
// UI STATE REDUCER
// ─────────────────────────────────────────────
const initialUiState = {
  dialogMode: null,
  selectedUserId: null,
  filters: { search: "", role: "", isActive: "" },
  pagination: { page: 1, limit: 25 },
};

function uiReducer(state, action) {
  switch (action.type) {
    case "OPEN_INVITE_DIALOG": return { ...state, dialogMode: "invite", selectedUserId: null };
    case "OPEN_EDIT_DIALOG": return { ...state, dialogMode: "edit", selectedUserId: action.payload };
    case "OPEN_DEACTIVATE_DIALOG": return { ...state, dialogMode: "deactivate", selectedUserId: action.payload };
    case "OPEN_ACTIVATE_DIALOG": return { ...state, dialogMode: "activate", selectedUserId: action.payload };
    case "OPEN_RESET_PASSWORD_DIALOG": return { ...state, dialogMode: "resetPassword", selectedUserId: action.payload };
    case "CLOSE_DIALOG": return { ...state, dialogMode: null, selectedUserId: null };
    case "SET_FILTER": return { ...state, filters: { ...state.filters, ...action.payload }, pagination: { ...state.pagination, page: 1 } };
    default: return state;
  }
}

// ─────────────────────────────────────────────
// MOCK RTK HOOKS
// ─────────────────────────────────────────────
function useGetUsersQuery(params, simulateLoading) {
  const [state, setState] = useState({ data: undefined, isLoading: true, isError: false });
  useEffect(() => {
    setState({ data: undefined, isLoading: true, isError: false });
    if (simulateLoading) return;
    const t = setTimeout(() => {
      let filtered = [...MOCK_USERS];
      if (params.search) filtered = filtered.filter(u => `${u.firstName} ${u.lastName} ${u.email}`.includes(params.search));
      if (params.role) filtered = filtered.filter(u => u.role === params.role);
      if (params.isActive === "true") filtered = filtered.filter(u => u.isActive && u.isEmailVerified);
      else if (params.isActive === "false") filtered = filtered.filter(u => !u.isActive);
      else if (params.isActive === "unverified") filtered = filtered.filter(u => !u.isEmailVerified);
      setState({ data: { data: filtered, total: filtered.length }, isLoading: false, isError: false });
    }, 1000);
    return () => clearTimeout(t);
  }, [simulateLoading, params.search, params.role, params.isActive]);
  return { ...state, refetch: () => {} };
}

function useMutation(simulateError) {
  const [isLoading, setIsLoading] = useState(false);
  const mutate = useCallback((payload) => ({
    unwrap: () => new Promise((resolve, reject) => {
      setIsLoading(true);
      setTimeout(() => {
        setIsLoading(false);
        if (simulateError) reject({ data: { message: "خطأ في الاتصال بالخادم" } });
        else resolve(payload);
      }, 1200);
    })
  }), [simulateError]);
  return [mutate, { isLoading }];
}

// ─────────────────────────────────────────────
// TOAST SYSTEM
// ─────────────────────────────────────────────
function useToast() {
  const [toasts, setToasts] = useState([]);
  const show = useCallback((type, title, description) => {
    const id = Math.random().toString(36).slice(2);
    setToasts(p => [...p, { id, type, title, description }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), type === "success" ? 4000 : 6000);
  }, []);
  return { toasts, success: (t, d) => show("success", t, d), error: (t, d) => show("error", t, d) };
}

function ToastContainer({ toasts }) {
  return (
    <div style={{ position: "fixed", bottom: 18, right: 18, zIndex: 9999, display: "flex", flexDirection: "column", gap: 8, maxWidth: 320 }}>
      {toasts.map(t => (
        <div key={t.id} style={{ background: "#fff", border: `1px solid ${t.type === "success" ? "#BBF7D0" : "#FECACA"}`, borderRight: `3px solid ${t.type === "success" ? SUCCESS : DANGER}`, borderRadius: 8, padding: "10px 14px", boxShadow: "0 4px 12px rgba(0,0,0,0.1)", display: "flex", alignItems: "flex-start", gap: 8 }}>
          {t.type === "success" ? <CheckCircle2 size={15} style={{ color: SUCCESS, flexShrink: 0, marginTop: 1 }} /> : <AlertCircle size={15} style={{ color: DANGER, flexShrink: 0, marginTop: 1 }} />}
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#111827" }}>{t.title}</div>
            {t.description && <div style={{ fontSize: 11.5, color: "#6B7280", marginTop: 2 }}>{t.description}</div>}
          </div>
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
    ghost: { background: hov && !disabled ? "#F3F4F6" : "transparent", color: "#374151", border: `1px solid ${BORDER_FOG}` },
    danger: { background: hov && !disabled ? "#991B1B" : DANGER, color: "#fff", border: "none" },
    "ghost-danger": { background: hov && !disabled ? "#FEF2F2" : "transparent", color: DANGER, border: "1px solid #FECACA" },
    gold: { background: hov && !disabled ? "#B8942E" : ACCENT_GOLD, color: "#fff", border: "none" },
  };
  return (
    <button onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)} onClick={onClick} disabled={disabled}
      style={{ height: small ? 30 : 36, padding: small ? "0 10px" : "0 14px", borderRadius: 7, fontSize: small ? 11.5 : 13, fontWeight: 500, fontFamily: "Cairo, sans-serif", cursor: disabled ? "not-allowed" : "pointer", display: "inline-flex", alignItems: "center", gap: 6, opacity: disabled ? 0.55 : 1, transition: "all 0.13s", ...styles[variant] }}>
      {Icon && <Icon size={13} />}
      {children}
    </button>
  );
}

function FInput({ value, onChange, placeholder, dir }) {
  const [focused, setFocused] = useState(false);
  return (
    <input value={value} onChange={onChange} placeholder={placeholder} dir={dir}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={{ width: "100%", height: 36, padding: "0 10px", border: `1px solid ${focused ? BRAND_NAVY : BORDER_FOG}`, borderRadius: 7, fontSize: 13, fontFamily: "Cairo, sans-serif", outline: "none", background: "#fff", color: "#111827", boxShadow: focused ? "0 0 0 3px rgba(15,37,68,0.07)" : "none", transition: "border-color 0.15s" }}
    />
  );
}

function FSelect({ value, onChange, children }) {
  const [focused, setFocused] = useState(false);
  return (
    <select value={value} onChange={onChange} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={{ height: 36, padding: "0 10px", border: `1px solid ${focused ? BRAND_NAVY : BORDER_FOG}`, borderRadius: 7, fontSize: 13, fontFamily: "Cairo, sans-serif", outline: "none", background: "#fff", cursor: "pointer", appearance: "none", backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='none' viewBox='0 0 24 24'%3E%3Cpath stroke='%236B7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`, backgroundRepeat: "no-repeat", backgroundPosition: "left 8px center", paddingLeft: 26 }}>
      {children}
    </select>
  );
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
          <div style={{ overflow: "hidden" }}>
            <div style={{ color: "#fff", fontWeight: 600, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{MOCK_CURRENT_USER.tenant.firmNameAr}</div>
            <div style={{ color: "rgba(255,255,255,0.38)", fontSize: 11 }}>{MOCK_CURRENT_USER.tenant.firmName}</div>
          </div>
        </div>
        <div style={{ height: 1, background: "rgba(255,255,255,0.07)" }} />
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: "4px 8px" }}>
        {SIDEBAR_NAV.map(group => (
          <div key={group.label} style={{ marginBottom: 6 }}>
            <div style={{ color: "rgba(255,255,255,0.28)", fontSize: 9.5, fontWeight: 600, letterSpacing: "0.09em", textTransform: "uppercase", padding: "8px 8px 4px" }}>{group.label}</div>
            {group.items.map(item => (
              <div key={item.label} style={{ display: "flex", alignItems: "center", gap: 9, padding: "8px 10px", borderRadius: 6, marginBottom: 1, cursor: "pointer", background: item.active ? "rgba(255,255,255,0.09)" : "transparent", color: item.active ? ACCENT_GOLD : "rgba(255,255,255,0.55)", fontSize: 13, fontWeight: 500 }}>
                <item.Icon size={15} style={{ flexShrink: 0 }} />
                <span style={{ flex: 1 }}>{item.label}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div style={{ borderTop: "1px solid rgba(255,255,255,0.07)", padding: "10px 12px", display: "flex", alignItems: "center", gap: 9 }}>
        <div style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(201,168,76,0.18)", display: "flex", alignItems: "center", justifyContent: "center", color: ACCENT_GOLD, fontSize: 11, fontWeight: 700, flexShrink: 0 }}>مس</div>
        <div style={{ flex: 1, overflow: "hidden" }}>
          <div style={{ color: "#fff", fontSize: 12, fontWeight: 500 }}>{MOCK_CURRENT_USER.firstName} {MOCK_CURRENT_USER.lastName}</div>
          <div style={{ color: "rgba(255,255,255,0.38)", fontSize: 10 }}>مدير المكتب</div>
        </div>
        <LogOut size={14} style={{ color: "rgba(255,255,255,0.28)", cursor: "pointer" }} />
      </div>
    </div>
  );
}

function TopBar() {
  return (
    <div style={{ height: 56, background: "#fff", borderBottom: `1px solid ${BORDER_FOG}`, display: "flex", alignItems: "center", paddingRight: 28, paddingLeft: 18, gap: 12, flexShrink: 0 }}>
      <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
        <span style={{ color: "#9CA3AF" }}>الرئيسية</span>
        <span style={{ color: "#C4C9D4" }}>‹</span>
        <span style={{ color: "#9CA3AF" }}>إعدادات المكتب</span>
        <span style={{ color: "#C4C9D4" }}>‹</span>
        <span style={{ color: BRAND_NAVY, fontWeight: 500 }}>إدارة المستخدمين</span>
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
// USER AVATAR
// ─────────────────────────────────────────────
function UserAvatar({ user, size = 40 }) {
  const initials = `${user.firstName[0]}${user.lastName[0]}`;
  const [bg, color] = getAvatarBg(user.role);
  return (
    <div style={{ width: size, height: size, borderRadius: "50%", background: bg, display: "flex", alignItems: "center", justifyContent: "center", color, fontSize: size * 0.3, fontWeight: 700, flexShrink: 0 }}>
      {initials}
    </div>
  );
}

// ─────────────────────────────────────────────
// ROLE BADGE
// ─────────────────────────────────────────────
function RoleBadge({ role }) {
  const cfg = getRoleConfig(role);
  return (
    <span style={{ background: cfg.bg, color: cfg.color, fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 999 }}>{cfg.label}</span>
  );
}

// ─────────────────────────────────────────────
// STATUS CELL
// ─────────────────────────────────────────────
function UserStatusCell({ user }) {
  if (!user.isActive) return (
    <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
      <div style={{ width: 6, height: 6, borderRadius: "50%", background: DANGER }} />
      <span style={{ fontSize: 12, color: DANGER, fontWeight: 500 }}>موقوف</span>
    </div>
  );
  if (!user.isEmailVerified) return (
    <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
      <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#D97706" }} />
      <span style={{ fontSize: 12, color: "#D97706", fontWeight: 500 }}>لم يؤكد البريد</span>
    </div>
  );
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
      <div style={{ width: 6, height: 6, borderRadius: "50%", background: SUCCESS }} />
      <span style={{ fontSize: 12, color: SUCCESS, fontWeight: 500 }}>نشط</span>
    </div>
  );
}

// ─────────────────────────────────────────────
// PLAN LIMIT BANNER
// ─────────────────────────────────────────────
function PlanLimitBanner({ current, max }) {
  return (
    <div style={{ background: "#FFFBEB", border: "1px solid #FCD34D", borderRadius: 10, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
      <AlertTriangle size={18} style={{ color: "#D97706", flexShrink: 0 }} />
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: "#92400E" }}>وصلت إلى الحد الأقصى للمستخدمين في خطتك ({max} مستخدمين)</div>
        <div style={{ fontSize: 11.5, color: "#B45309", marginTop: 1 }}>لا يمكنك دعوة مستخدمين جدد حتى تقوم بترقية الخطة</div>
      </div>
      <Btn variant="gold" small>ترقية الخطة</Btn>
    </div>
  );
}

// ─────────────────────────────────────────────
// PENDING INVITES SECTION
// ─────────────────────────────────────────────
function PendingInvitesSection({ invites, onResend, onCancel, resendLoading, cancelLoading }) {
  if (!invites.length) return null;
  return (
    <div style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 10, overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
      <div style={{ padding: "12px 16px", borderBottom: "1px solid #F3F4F6", display: "flex", alignItems: "center", gap: 8 }}>
        <Clock size={14} style={{ color: "#D97706" }} />
        <span style={{ fontSize: 13.5, fontWeight: 600, color: "#92400E" }}>دعوات معلقة</span>
        <span style={{ background: "#FEF3C7", color: "#92400E", fontSize: 10.5, fontWeight: 700, padding: "1px 7px", borderRadius: 999 }}>{invites.length}</span>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ background: "#FAFAFA" }}>
            {["البريد الإلكتروني", "الدور", "دُعي بواسطة", "انتهاء الصلاحية", "إجراءات"].map(h => (
              <th key={h} style={{ padding: "8px 16px", fontSize: 10.5, fontWeight: 600, color: "#6B7280", textTransform: "uppercase", letterSpacing: "0.05em", textAlign: "right", whiteSpace: "nowrap" }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {invites.map(inv => {
            const expired = isExpired(inv.expiresAt);
            return (
              <tr key={inv._id} style={{ opacity: expired ? 0.6 : 1, borderTop: "1px solid rgba(228,226,220,0.5)" }}>
                <td style={{ padding: "10px 16px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <Mail size={13} style={{ color: "#9CA3AF" }} />
                    <span style={{ fontSize: 13, fontFamily: "monospace", color: "#374151" }}>{inv.email}</span>
                  </div>
                </td>
                <td style={{ padding: "10px 16px" }}><RoleBadge role={inv.role} /></td>
                <td style={{ padding: "10px 16px", fontSize: 12.5, color: "#6B7280" }}>{inv.invitedBy}</td>
                <td style={{ padding: "10px 16px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    {expired
                      ? <span style={{ background: "#FEF3C7", color: "#92400E", fontSize: 10.5, fontWeight: 600, padding: "2px 7px", borderRadius: 999 }}>منتهية</span>
                      : <span style={{ fontFamily: "monospace", fontSize: 11.5, color: "#6B7280" }}>{formatDate(inv.expiresAt)}</span>
                    }
                  </div>
                </td>
                <td style={{ padding: "10px 16px" }}>
                  <div style={{ display: "flex", gap: 6 }}>
                    <Btn variant="ghost" small onClick={() => onResend(inv._id)} disabled={resendLoading === inv._id} icon={resendLoading === inv._id ? Loader2 : RefreshCw}>إعادة الإرسال</Btn>
                    <Btn variant="ghost-danger" small onClick={() => onCancel(inv._id)} disabled={cancelLoading === inv._id} icon={X}>إلغاء</Btn>
                  </div>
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
// DROPDOWN MENU
// ─────────────────────────────────────────────
function ActionDropdown({ user, onEdit, onDeactivate, onActivate, onResetPassword }) {
  const [open, setOpen] = useState(false);
  const ref = useCallback(node => {
    if (!node) return;
    const handler = (e) => { if (!node.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const items = [
    { icon: Eye, label: "عرض الملف", onClick: () => { setOpen(false); }, color: "#374151" },
    { icon: Pencil, label: "تعديل البيانات", onClick: () => { onEdit(user._id); setOpen(false); }, color: "#374151" },
    { icon: KeyRound, label: "إعادة تعيين كلمة المرور", onClick: () => { onResetPassword(user._id); setOpen(false); }, color: "#374151" },
    null,
    user.isActive
      ? { icon: UserX, label: "إيقاف الحساب", onClick: () => { onDeactivate(user._id); setOpen(false); }, color: DANGER }
      : { icon: UserCheck, label: "تفعيل الحساب", onClick: () => { onActivate(user._id); setOpen(false); }, color: SUCCESS },
    null,
    { icon: Trash2, label: "حذف المستخدم", onClick: () => setOpen(false), color: DANGER, disabled: user.role === "firm_admin" },
  ];

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button onClick={() => setOpen(o => !o)} style={{ width: 32, height: 32, borderRadius: 6, border: `1px solid ${BORDER_FOG}`, background: open ? "#F3F4F6" : "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#6B7280" }}>
        <MoreHorizontal size={15} />
      </button>
      {open && (
        <div style={{ position: "absolute", left: 0, top: 36, background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 9, boxShadow: "0 8px 24px rgba(0,0,0,0.1)", zIndex: 100, minWidth: 190, padding: 4, whiteSpace: "nowrap" }}>
          {items.map((item, i) => item === null
            ? <div key={i} style={{ height: 1, background: BORDER_FOG, margin: "3px 0" }} />
            : (
              <button key={item.label} onClick={item.disabled ? undefined : item.onClick} disabled={item.disabled}
                style={{ width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", background: "none", border: "none", cursor: item.disabled ? "not-allowed" : "pointer", borderRadius: 6, fontFamily: "Cairo, sans-serif", fontSize: 12.5, color: item.disabled ? "#D1D5DB" : item.color, opacity: item.disabled ? 0.5 : 1 }}>
                <item.icon size={13} />
                {item.label}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// USER ACTION DIALOG (deactivate / activate / resetPassword)
// ─────────────────────────────────────────────
function UserActionDialog({ mode, user, onClose, onConfirm, isLoading }) {
  if (!user || !mode) return null;
  const fullName = `${user.firstName} ${user.lastName}`;

  const configs = {
    deactivate: {
      icon: <UserX size={22} style={{ color: DANGER }} />,
      iconBg: "#FEF2F2",
      title: `هل تريد إيقاف حساب ${fullName}؟`,
      desc: "لن يتمكن المستخدم من تسجيل الدخول حتى يتم تفعيل حسابه مجدداً.",
      note: "سيتم الاحتفاظ بجميع بياناته وقضاياه",
      confirmLabel: "إيقاف الحساب", confirmVariant: "danger",
    },
    activate: {
      icon: <CheckCircle2 size={22} style={{ color: SUCCESS }} />,
      iconBg: "#F0FDF4",
      title: `هل تريد تفعيل حساب ${fullName}؟`,
      desc: "سيتمكن المستخدم من تسجيل الدخول وإدارة القضايا مجدداً.",
      note: null,
      confirmLabel: "تفعيل الحساب", confirmVariant: "primary",
    },
    resetPassword: {
      icon: <KeyRound size={22} style={{ color: BRAND_NAVY }} />,
      iconBg: "rgba(15,37,68,0.06)",
      title: "إعادة تعيين كلمة المرور",
      desc: `سيتم إرسال رابط إعادة تعيين كلمة المرور إلى`,
      email: user.email,
      note: null,
      confirmLabel: "إرسال الرابط", confirmVariant: "primary",
    },
  };

  const cfg = configs[mode];

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center" }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: "#fff", borderRadius: 14, width: 400, maxWidth: "90vw", boxShadow: "0 20px 60px rgba(0,0,0,0.2)", overflow: "hidden" }}>
        {/* Header */}
        <div style={{ padding: "20px 20px 16px", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", borderBottom: `1px solid ${BORDER_FOG}` }}>
          <div style={{ width: 52, height: 52, borderRadius: "50%", background: cfg.iconBg, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 12 }}>
            {cfg.icon}
          </div>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#111827", marginBottom: 6 }}>{cfg.title}</div>
          <div style={{ fontSize: 13, color: "#6B7280", lineHeight: 1.6 }}>
            {cfg.desc}
            {cfg.email && <> <span style={{ fontFamily: "monospace", fontWeight: 600, color: BRAND_NAVY }}>{cfg.email}</span></>}
          </div>
          {cfg.note && (
            <div style={{ marginTop: 10, background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: 7, padding: "7px 12px", fontSize: 11.5, color: "#166534", display: "flex", alignItems: "center", gap: 5 }}>
              <CheckCircle2 size={12} />
              {cfg.note}
            </div>
          )}
        </div>
        {/* Footer */}
        <div style={{ padding: "14px 20px", display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <Btn variant="ghost" onClick={onClose}>إلغاء</Btn>
          <Btn variant={cfg.confirmVariant} onClick={onConfirm} disabled={isLoading}>
            {isLoading ? <><Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} />جاري التنفيذ...</> : cfg.confirmLabel}
          </Btn>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// INVITE USER DIALOG (Screen 2.4 — inline)
// ─────────────────────────────────────────────
function InviteUserDialog({ onClose, onInvite, isLoading }) {
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", role: "lawyer" });
  const [errors, setErrors] = useState({});

  const setF = (k, v) => { setForm(p => ({ ...p, [k]: v })); setErrors(e => ({ ...e, [k]: undefined })); };

  const validate = () => {
    const errs = {};
    if (form.firstName.length < 2) errs.firstName = "الاسم الأول مطلوب";
    if (form.lastName.length < 2) errs.lastName = "اسم العائلة مطلوب";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = "بريد إلكتروني غير صالح";
    if (!form.role) errs.role = "يرجى اختيار الدور";
    return errs;
  };

  const handleSubmit = () => {
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    onInvite(form);
  };

  const PERMISSIONS = [
    { id: "view_financials", label: "عرض المالية" },
    { id: "manage_clients", label: "إدارة الموكلين" },
    { id: "manage_sessions", label: "إدارة الجلسات" },
    { id: "export_data", label: "تصدير البيانات" },
  ];

  const [selectedPerms, setSelectedPerms] = useState([]);

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center" }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: "#fff", borderRadius: 14, width: 520, maxWidth: "92vw", boxShadow: "0 20px 60px rgba(0,0,0,0.2)", overflow: "hidden", maxHeight: "90vh", display: "flex", flexDirection: "column" }}>
        {/* Header */}
        <div style={{ padding: "16px 20px", borderBottom: `1px solid ${BORDER_FOG}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: BRAND_NAVY }}>دعوة مستخدم جديد</div>
            <div style={{ fontSize: 11.5, color: "#6B7280", marginTop: 2 }}>سيصله بريد إلكتروني لإتمام التسجيل</div>
          </div>
          <button onClick={onClose} style={{ width: 30, height: 30, borderRadius: 7, border: "none", background: "#F3F4F6", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><X size={14} /></button>
        </div>

        {/* Body */}
        <div style={{ padding: 20, overflowY: "auto", flex: 1 }}>
          {/* Name row */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
            <div>
              <label style={{ display: "block", fontSize: 11, fontWeight: 500, color: "#374151", marginBottom: 5 }}>الاسم الأول <span style={{ color: DANGER }}>*</span></label>
              <FInput value={form.firstName} onChange={e => setF("firstName", e.target.value)} placeholder="أحمد" />
              {errors.firstName && <div style={{ fontSize: 10.5, color: DANGER, marginTop: 3 }}>{errors.firstName}</div>}
            </div>
            <div>
              <label style={{ display: "block", fontSize: 11, fontWeight: 500, color: "#374151", marginBottom: 5 }}>اسم العائلة <span style={{ color: DANGER }}>*</span></label>
              <FInput value={form.lastName} onChange={e => setF("lastName", e.target.value)} placeholder="محمد" />
              {errors.lastName && <div style={{ fontSize: 10.5, color: DANGER, marginTop: 3 }}>{errors.lastName}</div>}
            </div>
          </div>

          {/* Email */}
          <div style={{ marginBottom: 14 }}>
            <label style={{ display: "block", fontSize: 11, fontWeight: 500, color: "#374151", marginBottom: 5 }}>البريد الإلكتروني <span style={{ color: DANGER }}>*</span></label>
            <div style={{ position: "relative" }}>
              <Mail size={13} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", color: "#9CA3AF" }} />
              <FInput value={form.email} onChange={e => setF("email", e.target.value)} placeholder="email@example.com" dir="ltr" />
            </div>
            {errors.email && <div style={{ fontSize: 10.5, color: DANGER, marginTop: 3 }}>{errors.email}</div>}
          </div>

          {/* Role */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", fontSize: 11, fontWeight: 500, color: "#374151", marginBottom: 5 }}>الدور <span style={{ color: DANGER }}>*</span></label>
            <div style={{ display: "flex", gap: 8 }}>
              {[{ val: "lawyer", label: "محامٍ", Icon: Briefcase }, { val: "secretary", label: "سكرتير", Icon: Users }, { val: "firm_admin", label: "مدير", Icon: ShieldCheck }].map(r => (
                <button key={r.val} onClick={() => setF("role", r.val)}
                  style={{ flex: 1, padding: "10px 8px", borderRadius: 8, border: `1.5px solid ${form.role === r.val ? BRAND_NAVY : BORDER_FOG}`, background: form.role === r.val ? "rgba(15,37,68,0.05)" : "#fff", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
                  <r.Icon size={15} style={{ color: form.role === r.val ? BRAND_NAVY : "#9CA3AF" }} />
                  <span style={{ fontSize: 12, fontWeight: form.role === r.val ? 600 : 400, color: form.role === r.val ? BRAND_NAVY : "#6B7280", fontFamily: "Cairo, sans-serif" }}>{r.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Permissions */}
          <div>
            <label style={{ display: "block", fontSize: 11, fontWeight: 500, color: "#374151", marginBottom: 8 }}>صلاحيات إضافية (اختياري)</label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
              {PERMISSIONS.map(p => (
                <label key={p.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 10px", border: `1px solid ${BORDER_FOG}`, borderRadius: 7, cursor: "pointer", background: selectedPerms.includes(p.id) ? "rgba(15,37,68,0.03)" : "#fff" }}>
                  <input type="checkbox" checked={selectedPerms.includes(p.id)} onChange={e => setSelectedPerms(prev => e.target.checked ? [...prev, p.id] : prev.filter(x => x !== p.id))} style={{ accentColor: BRAND_NAVY }} />
                  <span style={{ fontSize: 12, color: "#374151", fontFamily: "Cairo, sans-serif" }}>{p.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding: "14px 20px", borderTop: `1px solid ${BORDER_FOG}`, display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <Btn variant="ghost" onClick={onClose}>إلغاء</Btn>
          <Btn onClick={handleSubmit} disabled={isLoading} icon={isLoading ? Loader2 : UserPlus}>
            {isLoading ? "جاري الإرسال..." : "إرسال الدعوة"}
          </Btn>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// TABLE SKELETON
// ─────────────────────────────────────────────
function TableSkeleton() {
  return (
    <div>
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} style={{ height: 56, background: "#F3F4F6", borderRadius: 6, marginBottom: 6, animation: "skP 1.5s ease-in-out infinite", opacity: 1 - i * 0.1 }} />
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// DEV CONTROLS
// ─────────────────────────────────────────────
function DevControls({ devState, setDevState }) {
  const [open, setOpen] = useState(true);
  return (
    <div style={{ position: "fixed", bottom: 18, left: 18, zIndex: 900, background: "#1E293B", color: "#E2E8F0", borderRadius: 10, padding: open ? "12px 14px" : "8px 12px", fontSize: 12, minWidth: open ? 210 : "auto", boxShadow: "0 4px 20px rgba(0,0,0,0.35)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", marginBottom: open ? 10 : 0 }} onClick={() => setOpen(o => !o)}>
        <span style={{ fontSize: 10.5, fontWeight: 700, color: "#94A3B8", letterSpacing: "0.06em", textTransform: "uppercase" }}>Dev Controls</span>
        <span style={{ color: "#64748B", fontSize: 14 }}>{open ? "−" : "+"}</span>
      </div>
      {open && [
        { key: "simulateLoading", label: "Simulate Loading" },
        { key: "simulateError", label: "Simulate Error" },
        { key: "simulateAtUserLimit", label: "At User Limit" },
        { key: "showPendingInvites", label: "Show Pending Invites" },
        { key: "emptyState", label: "Empty State" },
      ].map(ctrl => (
        <label key={ctrl.key} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7, cursor: "pointer" }}>
          <input type="checkbox" checked={devState[ctrl.key]} onChange={e => setDevState(p => ({ ...p, [ctrl.key]: e.target.checked }))} style={{ accentColor: "#3B82F6" }} />
          <span style={{ fontSize: 11.5 }}>{ctrl.label}</span>
        </label>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────
export default function UserManagementPage() {
  const [devState, setDevState] = useState({
    simulateLoading: false, simulateError: false,
    simulateAtUserLimit: false, showPendingInvites: true, emptyState: false,
  });

  const [uiState, dispatch] = useReducer(uiReducer, initialUiState);
  const toast = useToast();

  const [deactivateMutation, { isLoading: deactivating }] = useMutation(devState.simulateError);
  const [activateMutation, { isLoading: activating }] = useMutation(devState.simulateError);
  const [resetPasswordMutation, { isLoading: resetting }] = useMutation(devState.simulateError);
  const [inviteMutation, { isLoading: inviting }] = useMutation(devState.simulateError);
  const [resendMutation] = useMutation(devState.simulateError);
  const [cancelMutation] = useMutation(devState.simulateError);

  const [resendLoading, setResendLoading] = useState(null);
  const [cancelLoading, setCancelLoading] = useState(null);

  const { data, isLoading } = useGetUsersQuery(uiState.filters, devState.simulateLoading || devState.emptyState);

  const users = devState.emptyState ? [] : (data?.data ?? []);
  const pendingInvites = devState.showPendingInvites ? MOCK_PENDING_INVITES : [];

  const selectedUser = users.find(u => u._id === uiState.selectedUserId) ?? null;

  const isDialogLoading = uiState.dialogMode === "deactivate" ? deactivating
    : uiState.dialogMode === "activate" ? activating
    : uiState.dialogMode === "resetPassword" ? resetting
    : inviting;

  const handleActionConfirm = async () => {
    if (!selectedUser) return;
    const fn = uiState.dialogMode === "deactivate" ? deactivateMutation
      : uiState.dialogMode === "activate" ? activateMutation
      : resetPasswordMutation;
    try {
      await fn(selectedUser._id).unwrap();
      const msgs = {
        deactivate: [`تم إيقاف حساب ${selectedUser.firstName}`, ""],
        activate: [`تم تفعيل حساب ${selectedUser.firstName}`, ""],
        resetPassword: ["تم إرسال رابط إعادة التعيين", `إلى ${selectedUser.email}`],
      };
      const [title, desc] = msgs[uiState.dialogMode] ?? ["تم", ""];
      toast.success(title, desc);
      dispatch({ type: "CLOSE_DIALOG" });
    } catch (err) {
      toast.error("فشل التنفيذ", err?.data?.message ?? "حدث خطأ غير متوقع");
    }
  };

  const handleInvite = async (payload) => {
    try {
      await inviteMutation(payload).unwrap();
      toast.success("تم إرسال الدعوة", `سيصل بريد تأكيد إلى ${payload.email}`);
      dispatch({ type: "CLOSE_DIALOG" });
    } catch (err) {
      toast.error("فشل الإرسال", err?.data?.message ?? "حدث خطأ");
    }
  };

  const handleResend = async (id) => {
    setResendLoading(id);
    try { await resendMutation(id).unwrap(); toast.success("تمت إعادة الإرسال"); }
    catch (e) { toast.error("فشل الإرسال"); }
    finally { setResendLoading(null); }
  };

  const handleCancel = async (id) => {
    setCancelLoading(id);
    try { await cancelMutation(id).unwrap(); toast.success("تم إلغاء الدعوة"); }
    catch (e) { toast.error("فشل الإلغاء"); }
    finally { setCancelLoading(null); }
  };

  // Summary counts
  const activeCount = MOCK_USERS.filter(u => u.isActive && u.isEmailVerified).length;
  const inactiveCount = MOCK_USERS.filter(u => !u.isActive).length;
  const totalCount = MOCK_USERS.length;

  const pillStyle = (bg, color) => ({ background: bg, color, fontSize: 11.5, fontWeight: 500, padding: "4px 12px", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 4 });

  const TH = ({ children }) => (
    <th style={{ padding: "10px 16px", fontSize: 10.5, fontWeight: 600, color: "#6B7280", textTransform: "uppercase", letterSpacing: "0.05em", textAlign: "right", background: "#FAFAFA", borderBottom: `1px solid ${BORDER_FOG}`, whiteSpace: "nowrap" }}>{children}</th>
  );

  return (
    <div dir="rtl" style={{ fontFamily: "'Cairo', 'Noto Sans Arabic', system-ui, sans-serif", display: "flex", minHeight: "100vh", background: PAGE_BG, fontSize: 14 }}>
      <style>{`
        @keyframes skP { 0%,100%{opacity:1} 50%{opacity:0.45} }
        @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-thumb { background: #D1D5DB; border-radius: 3px; }
        tr:hover td { background: rgba(249,250,251,0.7); }
      `}</style>

      <Sidebar />

      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <TopBar />

        <div style={{ flex: 1, overflowY: "auto", padding: "24px 28px 48px" }}>

          {/* Page header */}
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 20 }}>
            <div>
              <h1 style={{ fontSize: 22, fontWeight: 700, color: BRAND_NAVY, margin: 0 }}>إدارة المستخدمين</h1>
              <p style={{ fontSize: 13, color: "#6B7280", margin: "4px 0 0" }}>إدارة فريق مكتبك — المحامون والسكرتاريا</p>
            </div>
            <Btn icon={UserPlus} disabled={devState.simulateAtUserLimit} onClick={() => dispatch({ type: "OPEN_INVITE_DIALOG" })}>
              دعوة مستخدم جديد
            </Btn>
          </div>

          {/* Plan limit banner */}
          {devState.simulateAtUserLimit && <PlanLimitBanner current={6} max={6} />}

          {/* Summary pills */}
          <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
            <span style={pillStyle("#F3F4F6", "#374151")}>{totalCount} مستخدمون إجمالاً</span>
            <span style={pillStyle("#D1FAE5", "#065F46")}>{activeCount} نشطون</span>
            {inactiveCount > 0 && <span style={pillStyle("#FEE2E2", "#991B1B")}>{inactiveCount} محامٍ غير نشط</span>}
            {pendingInvites.length > 0 && (
              <span style={{ ...pillStyle("#FEF3C7", "#92400E"), cursor: "pointer" }}>
                <Clock size={11} />{pendingInvites.length} دعوة معلقة
              </span>
            )}
          </div>

          {/* Filters */}
          <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 200, position: "relative" }}>
              <Search size={14} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", color: "#9CA3AF" }} />
              <input
                value={uiState.filters.search}
                onChange={e => dispatch({ type: "SET_FILTER", payload: { search: e.target.value } })}
                placeholder="بحث بالاسم أو البريد..."
                style={{ width: "100%", height: 36, paddingRight: 32, paddingLeft: 10, border: `1px solid ${BORDER_FOG}`, borderRadius: 7, fontSize: 13, fontFamily: "Cairo, sans-serif", outline: "none", background: "#fff" }}
              />
            </div>
            <FSelect value={uiState.filters.role} onChange={e => dispatch({ type: "SET_FILTER", payload: { role: e.target.value } })}>
              <option value="">جميع الأدوار</option>
              <option value="firm_admin">مدير المكتب</option>
              <option value="lawyer">محامٍ</option>
              <option value="secretary">سكرتير</option>
            </FSelect>
            <FSelect value={uiState.filters.isActive} onChange={e => dispatch({ type: "SET_FILTER", payload: { isActive: e.target.value } })}>
              <option value="">جميع الحالات</option>
              <option value="true">نشط</option>
              <option value="false">موقوف</option>
              <option value="unverified">لم يسجّل بعد</option>
            </FSelect>
          </div>

          {/* Main table */}
          <div style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 10, overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,0.04)", marginBottom: 20 }}>
            {isLoading ? (
              <div style={{ padding: 16 }}><TableSkeleton /></div>
            ) : users.length === 0 ? (
              <div style={{ padding: "56px 20px", textAlign: "center" }}>
                <div style={{ width: 52, height: 52, borderRadius: "50%", background: "#F3F4F6", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px" }}>
                  <Users size={22} style={{ color: "#9CA3AF" }} />
                </div>
                <div style={{ fontSize: 14, fontWeight: 600, color: "#374151", marginBottom: 5 }}>لا يوجد مستخدمون بعد</div>
                <div style={{ fontSize: 12.5, color: "#9CA3AF", marginBottom: 16 }}>ابدأ بدعوة أعضاء فريقك للانضمام إلى المكتب</div>
                <Btn icon={UserPlus} onClick={() => dispatch({ type: "OPEN_INVITE_DIALOG" })}>دعوة أول مستخدم</Btn>
              </div>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <TH>المستخدم</TH>
                    <TH>الدور</TH>
                    <TH>الهاتف</TH>
                    <TH>آخر تسجيل دخول</TH>
                    <TH>الحالة</TH>
                    <TH>الأمان</TH>
                    <TH>القضايا</TH>
                    <TH>الإجراءات</TH>
                  </tr>
                </thead>
                <tbody>
                  {users.map(user => (
                    <tr key={user._id} style={{ borderTop: `1px solid rgba(228,226,220,0.5)`, transition: "background 0.1s" }}>
                      {/* User */}
                      <td style={{ padding: "12px 16px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <UserAvatar user={user} size={38} />
                          <div>
                            <div style={{ fontSize: 13.5, fontWeight: 600, color: "#111827", lineHeight: 1.3 }}>{user.firstName} {user.lastName}</div>
                            <div style={{ fontSize: 11.5, color: "#9CA3AF", fontFamily: "monospace" }}>{user.email}</div>
                          </div>
                        </div>
                      </td>
                      {/* Role */}
                      <td style={{ padding: "12px 16px" }}><RoleBadge role={user.role} /></td>
                      {/* Phone */}
                      <td style={{ padding: "12px 16px" }}>
                        <span style={{ fontFamily: "monospace", fontSize: 12.5, color: "#374151", direction: "ltr", display: "inline-block" }}>{user.phone ?? "—"}</span>
                      </td>
                      {/* Last login */}
                      <td style={{ padding: "12px 16px" }}>
                        {user.lastLoginAt ? (
                          <div>
                            <div style={{ fontSize: 12.5, color: "#374151", fontWeight: 500 }}>{formatRelative(user.lastLoginAt)}</div>
                            <div style={{ fontFamily: "monospace", fontSize: 10.5, color: "#9CA3AF", marginTop: 1 }}>{formatDate(user.lastLoginAt)}</div>
                          </div>
                        ) : (
                          <span style={{ background: "#FEF3C7", color: "#92400E", fontSize: 10.5, fontWeight: 600, padding: "2px 8px", borderRadius: 999 }}>لم يسجل بعد</span>
                        )}
                      </td>
                      {/* Status */}
                      <td style={{ padding: "12px 16px" }}><UserStatusCell user={user} /></td>
                      {/* Security */}
                      <td style={{ padding: "12px 16px" }}>
                        {user.twoFactorEnabled ? (
                          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                            <ShieldCheck size={13} style={{ color: SUCCESS }} />
                            <span style={{ fontSize: 11, color: SUCCESS, fontWeight: 600 }}>2FA</span>
                          </div>
                        ) : (
                          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                            <Shield size={13} style={{ color: "#9CA3AF" }} />
                            <span style={{ fontSize: 11, color: "#9CA3AF" }}>بدون 2FA</span>
                          </div>
                        )}
                      </td>
                      {/* Cases */}
                      <td style={{ padding: "12px 16px" }}>
                        {user.activeCasesCount > 0 ? (
                          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                            <Briefcase size={12} style={{ color: "#6B7280" }} />
                            <span style={{ fontSize: 12.5, color: "#374151" }}>{user.activeCasesCount} نشطة</span>
                          </div>
                        ) : (
                          <span style={{ fontSize: 11.5, color: "#C4C9D4" }}>—</span>
                        )}
                      </td>
                      {/* Actions */}
                      <td style={{ padding: "12px 16px" }}>
                        <ActionDropdown
                          user={user}
                          onEdit={id => dispatch({ type: "OPEN_EDIT_DIALOG", payload: id })}
                          onDeactivate={id => dispatch({ type: "OPEN_DEACTIVATE_DIALOG", payload: id })}
                          onActivate={id => dispatch({ type: "OPEN_ACTIVATE_DIALOG", payload: id })}
                          onResetPassword={id => dispatch({ type: "OPEN_RESET_PASSWORD_DIALOG", payload: id })}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* Pagination footer */}
            {users.length > 0 && (
              <div style={{ padding: "10px 16px", borderTop: `1px solid ${BORDER_FOG}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontSize: 12, color: "#6B7280" }}>عرض {users.length} من {totalCount} مستخدم</span>
                <div style={{ display: "flex", gap: 4 }}>
                  {[1].map(p => (
                    <button key={p} style={{ width: 28, height: 28, borderRadius: 5, border: `1px solid ${BRAND_NAVY}`, background: BRAND_NAVY, color: "#fff", fontSize: 12, cursor: "pointer", fontFamily: "Cairo, sans-serif" }}>{p}</button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Pending invites */}
          <PendingInvitesSection
            invites={pendingInvites}
            onResend={handleResend}
            onCancel={handleCancel}
            resendLoading={resendLoading}
            cancelLoading={cancelLoading}
          />
        </div>
      </div>

      {/* Dialogs */}
      {(uiState.dialogMode === "deactivate" || uiState.dialogMode === "activate" || uiState.dialogMode === "resetPassword") && (
        <UserActionDialog
          mode={uiState.dialogMode}
          user={selectedUser}
          onClose={() => dispatch({ type: "CLOSE_DIALOG" })}
          onConfirm={handleActionConfirm}
          isLoading={isDialogLoading}
        />
      )}

      {uiState.dialogMode === "invite" && (
        <InviteUserDialog
          onClose={() => dispatch({ type: "CLOSE_DIALOG" })}
          onInvite={handleInvite}
          isLoading={inviting}
        />
      )}

      <ToastContainer toasts={toast.toasts} />
      <DevControls devState={devState} setDevState={setDevState} />
    </div>
  );
}

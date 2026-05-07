import { useState, useEffect, useCallback, useRef } from "react";
import {
  LayoutDashboard, Users, ScrollText, Briefcase, CalendarDays,
  CheckSquare, Wallet, Settings2, Bell, Search, LogOut,
  ChevronDown, UserPlus, X, Loader2, AlertCircle, CheckCircle2,
  Scale, ClipboardList, Folder, User, FileText, Calendar,
  ListChecks, DollarSign, ChevronRight, Info, Mail, Phone,
  ShieldCheck, RefreshCw,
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
// PERMISSION SYSTEM
// ─────────────────────────────────────────────
const DEFAULT_PERMISSIONS = {
  lawyer: [
    "cases:view", "cases:create", "cases:edit", "cases:close",
    "clients:view", "clients:create", "clients:edit",
    "poa:view", "poa:create", "poa:edit",
    "sessions:view", "sessions:create", "sessions:edit",
    "tasks:view", "tasks:create", "tasks:edit", "tasks:assign",
    "financials:view", "reports:view",
  ],
  secretary: [
    "cases:view", "clients:view", "clients:create",
    "poa:view", "sessions:view", "sessions:create",
    "tasks:view", "tasks:create",
  ],
};

const PERMISSION_GROUPS = [
  {
    id: "cases",
    label: "القضايا",
    Icon: Briefcase,
    color: "#1D4ED8",
    iconBg: "#DBEAFE",
    items: [
      { id: "cases:view",   label: "عرض القضايا" },
      { id: "cases:create", label: "إضافة قضايا" },
      { id: "cases:edit",   label: "تعديل القضايا" },
      { id: "cases:close",  label: "إغلاق القضايا" },
      { id: "cases:delete", label: "حذف القضايا", danger: true, tooltip: "صلاحية حساسة — ستُحذف القضايا بشكل نهائي" },
    ],
  },
  {
    id: "clients",
    label: "الموكلون",
    Icon: Users,
    color: "#7C3AED",
    iconBg: "#EDE9FE",
    items: [
      { id: "clients:view",   label: "عرض الموكلين" },
      { id: "clients:create", label: "إضافة موكلين" },
      { id: "clients:edit",   label: "تعديل بيانات الموكلين" },
      { id: "clients:delete", label: "حذف الموكلين", danger: true, tooltip: "صلاحية حساسة" },
    ],
  },
  {
    id: "poa",
    label: "التوكيلات",
    Icon: FileText,
    color: "#0F766E",
    iconBg: "#CCFBF1",
    items: [
      { id: "poa:view",   label: "عرض التوكيلات" },
      { id: "poa:create", label: "إضافة توكيلات" },
      { id: "poa:edit",   label: "تعديل التوكيلات" },
      { id: "poa:delete", label: "حذف التوكيلات", danger: true, tooltip: "صلاحية حساسة" },
    ],
  },
  {
    id: "sessions",
    label: "الجلسات",
    Icon: Calendar,
    color: "#0369A1",
    iconBg: "#E0F2FE",
    items: [
      { id: "sessions:view",   label: "عرض الجلسات" },
      { id: "sessions:create", label: "جدولة جلسات" },
      { id: "sessions:edit",   label: "تعديل الجلسات" },
      { id: "sessions:delete", label: "حذف الجلسات", danger: true, tooltip: "صلاحية حساسة" },
    ],
  },
  {
    id: "tasks",
    label: "المهام",
    Icon: ListChecks,
    color: "#B45309",
    iconBg: "#FEF3C7",
    items: [
      { id: "tasks:view",   label: "عرض المهام" },
      { id: "tasks:create", label: "إنشاء مهام" },
      { id: "tasks:edit",   label: "تعديل المهام" },
      { id: "tasks:assign", label: "توزيع المهام" },
    ],
  },
  {
    id: "financials",
    label: "الشؤون المالية",
    Icon: DollarSign,
    color: "#166534",
    iconBg: "#DCFCE7",
    items: [
      { id: "financials:view",   label: "عرض البيانات المالية" },
      { id: "financials:create", label: "تسجيل المعاملات" },
      { id: "financials:edit",   label: "تعديل البيانات المالية" },
      { id: "financials:delete", label: "حذف المعاملات", danger: true, tooltip: "صلاحية حساسة جداً" },
      { id: "reports:view",      label: "عرض التقارير" },
    ],
  },
  {
    id: "users",
    label: "المستخدمون",
    Icon: User,
    color: "#374151",
    iconBg: "#F3F4F6",
    items: [
      { id: "users:view", label: "عرض قائمة المستخدمين", secretaryDisabled: true },
    ],
  },
];

// ─────────────────────────────────────────────
// MOCK RTK HOOKS
// ─────────────────────────────────────────────
function useInviteUserMutation(simulateError) {
  const [isLoading, setIsLoading] = useState(false);
  const mutate = useCallback((payload) => ({
    unwrap: () => new Promise((res, rej) => {
      setIsLoading(true);
      setTimeout(() => {
        setIsLoading(false);
        simulateError ? rej({ data: { message: "خطأ في الاتصال بالخادم" } }) : res(payload);
      }, 1200);
    })
  }), [simulateError]);
  return [mutate, { isLoading }];
}

function useCheckEmailMutation(simulateEmailTaken) {
  const [checking, setChecking] = useState(false);
  const [taken, setTaken] = useState(false);
  const check = useCallback((email) => {
    setChecking(true);
    setTimeout(() => {
      setChecking(false);
      setTaken(simulateEmailTaken && email.length > 4);
    }, 600);
  }, [simulateEmailTaken]);
  return { check, checking, taken, reset: () => setTaken(false) };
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

function Toasts({ toasts }) {
  return (
    <div style={{ position: "fixed", bottom: 18, right: 18, zIndex: 9999, display: "flex", flexDirection: "column", gap: 8, maxWidth: 320 }}>
      {toasts.map(t => (
        <div key={t.id} style={{ background: "#fff", border: `1px solid ${t.type === "success" ? "#BBF7D0" : "#FECACA"}`, borderRight: `3px solid ${t.type === "success" ? SUCCESS : DANGER}`, borderRadius: 8, padding: "10px 14px", boxShadow: "0 4px 12px rgba(0,0,0,0.1)", display: "flex", gap: 8, alignItems: "flex-start" }}>
          {t.type === "success" ? <CheckCircle2 size={15} style={{ color: SUCCESS, flexShrink: 0, marginTop: 1 }} /> : <AlertCircle size={15} style={{ color: DANGER, flexShrink: 0, marginTop: 1 }} />}
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#111827" }}>{t.title}</div>
            {t.desc && <div style={{ fontSize: 11.5, color: "#6B7280", marginTop: 2 }}>{t.desc}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// SHARED PRIMITIVES
// ─────────────────────────────────────────────
function Btn({ onClick, disabled, variant = "primary", children, icon: Icon, type = "button" }) {
  const [hov, setHov] = useState(false);
  const styles = {
    primary: { background: hov && !disabled ? "#071829" : BRAND_NAVY, color: "#fff", border: "none" },
    ghost: { background: hov && !disabled ? "#F3F4F6" : "transparent", color: "#374151", border: `1px solid ${BORDER_FOG}` },
  };
  return (
    <button type={type} onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)} onClick={onClick} disabled={disabled}
      style={{ height: 36, padding: "0 16px", borderRadius: 7, fontSize: 13, fontWeight: 500, fontFamily: "Cairo, sans-serif", cursor: disabled ? "not-allowed" : "pointer", display: "inline-flex", alignItems: "center", gap: 6, opacity: disabled ? 0.55 : 1, transition: "all 0.13s", ...styles[variant] }}>
      {Icon && <Icon size={13} style={disabled && variant === "primary" ? { animation: "spin 1s linear infinite" } : {}} />}
      {children}
    </button>
  );
}

function Label({ children, required }) {
  return (
    <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#374151", marginBottom: 5, letterSpacing: "0.01em" }}>
      {children}{required && <span style={{ color: DANGER, marginRight: 3 }}>*</span>}
    </label>
  );
}

function FInput({ value, onChange, onBlur, placeholder, dir, disabled, type = "text", hasError, icon: Icon }) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{ position: "relative" }}>
      {Icon && <Icon size={13} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", color: focused ? BRAND_NAVY : "#9CA3AF", zIndex: 1, transition: "color 0.15s" }} />}
      <input value={value} onChange={onChange} onBlur={onBlur} type={type} placeholder={placeholder} dir={dir} disabled={disabled}
        onFocus={() => setFocused(true)} onBlur2={() => setFocused(false)}
        onFocus2={() => setFocused(true)}
        style={{ width: "100%", height: 38, padding: Icon ? "0 32px 0 10px" : "0 10px", border: `1.5px solid ${hasError ? DANGER : focused ? BRAND_NAVY : BORDER_FOG}`, borderRadius: 8, fontSize: 13, fontFamily: "Cairo, sans-serif", outline: "none", background: disabled ? "#F9FAFB" : "#fff", color: "#111827", boxShadow: focused && !hasError ? "0 0 0 3px rgba(15,37,68,0.07)" : hasError ? "0 0 0 3px rgba(185,28,28,0.06)" : "none", transition: "border-color 0.15s, box-shadow 0.15s" }}
        onFocus={() => setFocused(true)}
        onBlur={(e) => { setFocused(false); onBlur && onBlur(e); }}
      />
    </div>
  );
}

function FieldError({ msg }) {
  if (!msg) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 4 }}>
      <AlertCircle size={11} style={{ color: DANGER, flexShrink: 0 }} />
      <span style={{ fontSize: 10.5, color: DANGER }}>{msg}</span>
    </div>
  );
}

// ─────────────────────────────────────────────
// TOOLTIP
// ─────────────────────────────────────────────
function Tooltip({ children, text }) {
  const [show, setShow] = useState(false);
  return (
    <div style={{ position: "relative", display: "inline-flex" }}
      onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
      {children}
      {show && (
        <div style={{ position: "absolute", bottom: "calc(100% + 6px)", left: "50%", transform: "translateX(-50%)", background: "#1E293B", color: "#fff", fontSize: 11, padding: "5px 9px", borderRadius: 6, whiteSpace: "nowrap", zIndex: 100, boxShadow: "0 4px 12px rgba(0,0,0,0.2)" }}>
          {text}
          <div style={{ position: "absolute", top: "100%", left: "50%", transform: "translateX(-50%)", width: 0, height: 0, borderLeft: "5px solid transparent", borderRight: "5px solid transparent", borderTop: "5px solid #1E293B" }} />
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// ROLE CARD
// ─────────────────────────────────────────────
function RoleCard({ role, isSelected, onSelect, disabled }) {
  const [hov, setHov] = useState(false);
  const cfg = {
    lawyer: {
      Icon: Scale, label: "محامٍ", desc: "يمكنه إدارة القضايا والجلسات والموكلين",
      selectedBorder: BRAND_NAVY, selectedBg: "rgba(15,37,68,0.04)",
      iconBg: "#DBEAFE", iconColor: "#1D4ED8",
      badge: { bg: "#DBEAFE", color: "#1E40AF", label: "محامٍ" },
    },
    secretary: {
      Icon: ClipboardList, label: "سكرتير", desc: "يمكنه متابعة المهام وجدولة الجلسات",
      selectedBorder: "#0F766E", selectedBg: "#F0FDFA",
      iconBg: "#CCFBF1", iconColor: "#0F766E",
      badge: { bg: "#CCFBF1", color: "#0F766E", label: "سكرتير" },
    },
  };
  const c = cfg[role];
  return (
    <button type="button" onClick={() => !disabled && onSelect(role)}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      disabled={disabled}
      style={{ padding: "14px 12px", borderRadius: 10, border: `2px solid ${isSelected ? c.selectedBorder : hov ? "#C4C9D4" : BORDER_FOG}`, background: isSelected ? c.selectedBg : hov ? "#FAFAFA" : "#fff", cursor: disabled ? "not-allowed" : "pointer", textAlign: "right", transition: "all 0.15s", display: "flex", flexDirection: "column", gap: 8, position: "relative" }}>
      {isSelected && (
        <div style={{ position: "absolute", top: 10, left: 10, width: 18, height: 18, borderRadius: "50%", background: c.selectedBorder, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <CheckCircle2 size={11} style={{ color: "#fff" }} />
        </div>
      )}
      <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
        <div style={{ width: 36, height: 36, borderRadius: 8, background: c.iconBg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <c.Icon size={17} style={{ color: c.iconColor }} />
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: "#111827", marginBottom: 1 }}>{c.label}</div>
          <span style={{ background: c.badge.bg, color: c.badge.color, fontSize: 9.5, fontWeight: 600, padding: "1px 7px", borderRadius: 999 }}>{c.badge.label}</span>
        </div>
      </div>
      <div style={{ fontSize: 11.5, color: "#6B7280", lineHeight: 1.5 }}>{c.desc}</div>
    </button>
  );
}

// ─────────────────────────────────────────────
// PERMISSION GROUP
// ─────────────────────────────────────────────
function PermissionGroup({ group, selectedPermissions, onToggle, onToggleGroup, role, isExpanded, onToggleExpand }) {
  const items = group.items;
  const availableItems = items.filter(item => !(item.secretaryDisabled && role === "secretary"));
  const checkedCount = availableItems.filter(item => selectedPermissions.includes(item.id)).length;
  const allChecked = checkedCount === availableItems.length && availableItems.length > 0;
  const someChecked = checkedCount > 0 && !allChecked;

  return (
    <div style={{ border: `1px solid ${BORDER_FOG}`, borderRadius: 9, overflow: "hidden", marginBottom: 8 }}>
      {/* Group header */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", background: "#FAFAFA", cursor: "pointer", userSelect: "none" }}
        onClick={onToggleExpand}>
        <div style={{ width: 28, height: 28, borderRadius: 7, background: group.iconBg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <group.Icon size={14} style={{ color: group.color }} />
        </div>
        <span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: "#1F2937" }}>{group.label}</span>
        <span style={{ background: checkedCount > 0 ? "rgba(15,37,68,0.08)" : "#F3F4F6", color: checkedCount > 0 ? BRAND_NAVY : "#9CA3AF", fontSize: 10.5, fontWeight: 700, padding: "2px 8px", borderRadius: 999 }}>
          {checkedCount}/{availableItems.length}
        </span>
        {/* Group checkbox */}
        <div style={{ position: "relative", width: 18, height: 18, cursor: "pointer" }}
          onClick={e => { e.stopPropagation(); onToggleGroup(group.id, !allChecked); }}>
          <div style={{ width: 18, height: 18, borderRadius: 5, border: `2px solid ${allChecked || someChecked ? BRAND_NAVY : "#D1D5DB"}`, background: allChecked ? BRAND_NAVY : "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
            {allChecked && <CheckCircle2 size={10} style={{ color: "#fff" }} />}
            {someChecked && <div style={{ width: 8, height: 2, background: BRAND_NAVY, borderRadius: 1 }} />}
          </div>
        </div>
        <ChevronRight size={14} style={{ color: "#9CA3AF", transform: isExpanded ? "rotate(90deg)" : "rotate(0deg)", transition: "transform 0.2s", flexShrink: 0 }} />
      </div>

      {/* Items */}
      {isExpanded && (
        <div style={{ padding: "6px 10px" }}>
          {items.map(item => {
            const isDisabled = item.secretaryDisabled && role === "secretary";
            const isChecked = selectedPermissions.includes(item.id);
            return (
              <div key={item.id}
                style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 8px", borderRadius: 7, opacity: isDisabled ? 0.45 : 1, cursor: isDisabled ? "not-allowed" : "pointer" }}
                onClick={() => !isDisabled && onToggle(item.id)}>
                {/* Custom checkbox */}
                <div style={{ width: 17, height: 17, borderRadius: 5, border: `2px solid ${isChecked && !isDisabled ? BRAND_NAVY : "#D1D5DB"}`, background: isChecked && !isDisabled ? BRAND_NAVY : "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  {isChecked && !isDisabled && <div style={{ width: 6, height: 6, borderRadius: 1, background: "#fff" }} />}
                </div>
                <span style={{ flex: 1, fontSize: 12.5, color: item.danger ? DANGER : "#374151", fontWeight: item.danger ? 500 : 400 }}>{item.label}</span>
                {item.danger && (
                  <Tooltip text={item.tooltip}>
                    <Info size={12} style={{ color: "#F87171", cursor: "help" }} />
                  </Tooltip>
                )}
                {isDisabled && (
                  <Tooltip text="غير متاح لدور السكرتير">
                    <Info size={12} style={{ color: "#9CA3AF", cursor: "help" }} />
                  </Tooltip>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// SIDEBAR + TOPBAR (background layer)
// ─────────────────────────────────────────────
const SIDEBAR_NAV = [
  { label: "الرئيسية", items: [{ Icon: LayoutDashboard, label: "لوحة التحكم" }] },
  { label: "إدارة القضايا", items: [{ Icon: Users, label: "العملاء" }, { Icon: ScrollText, label: "التوكيلات" }, { Icon: Briefcase, label: "القضايا" }, { Icon: CalendarDays, label: "الجلسات" }] },
  { label: "التشغيل", items: [{ Icon: CheckSquare, label: "المهام" }, { Icon: Wallet, label: "المالية" }] },
  { label: "الإعدادات", items: [{ Icon: Settings2, label: "إعدادات المكتب", active: true }] },
];

function BgSidebar() {
  return (
    <div style={{ width: 220, minWidth: 220, background: BRAND_NAVY, display: "flex", flexDirection: "column", height: "100%", flexShrink: 0, filter: "brightness(0.7)" }}>
      <div style={{ padding: "18px 14px 14px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
          <div style={{ width: 38, height: 38, borderRadius: 8, background: "rgba(201,168,76,0.18)", display: "flex", alignItems: "center", justifyContent: "center", color: ACCENT_GOLD, fontWeight: 700, fontSize: 16 }}>م</div>
          <div><div style={{ color: "#fff", fontWeight: 600, fontSize: 13 }}>{MOCK_CURRENT_USER.tenant.firmNameAr}</div><div style={{ color: "rgba(255,255,255,0.38)", fontSize: 11 }}>{MOCK_CURRENT_USER.tenant.firmName}</div></div>
        </div>
        <div style={{ height: 1, background: "rgba(255,255,255,0.07)" }} />
      </div>
      <div style={{ flex: 1, padding: "4px 8px" }}>
        {SIDEBAR_NAV.map(group => (
          <div key={group.label} style={{ marginBottom: 6 }}>
            <div style={{ color: "rgba(255,255,255,0.28)", fontSize: 9.5, fontWeight: 600, letterSpacing: "0.09em", textTransform: "uppercase", padding: "8px 8px 4px" }}>{group.label}</div>
            {group.items.map(item => (
              <div key={item.label} style={{ display: "flex", alignItems: "center", gap: 9, padding: "8px 10px", borderRadius: 6, marginBottom: 1, color: item.active ? ACCENT_GOLD : "rgba(255,255,255,0.45)", fontSize: 13 }}>
                <item.Icon size={15} /><span>{item.label}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function BgTopBar() {
  return (
    <div style={{ height: 56, background: "#fff", borderBottom: `1px solid ${BORDER_FOG}`, display: "flex", alignItems: "center", paddingRight: 28, paddingLeft: 18, filter: "brightness(0.9)" }}>
      <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
        <span style={{ color: "#9CA3AF" }}>الرئيسية</span><span style={{ color: "#C4C9D4" }}>‹</span>
        <span style={{ color: "#9CA3AF" }}>إعدادات المكتب</span><span style={{ color: "#C4C9D4" }}>‹</span>
        <span style={{ color: BRAND_NAVY, fontWeight: 500 }}>إدارة المستخدمين</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <div style={{ width: 34, height: 34, borderRadius: 7, display: "flex", alignItems: "center", justifyContent: "center", color: "#6B7280" }}><Search size={16} /></div>
        <div style={{ width: 1, height: 18, background: BORDER_FOG }} />
        <div style={{ width: 34, height: 34, borderRadius: 7, display: "flex", alignItems: "center", justifyContent: "center", color: "#6B7280" }}><Bell size={16} /></div>
        <div style={{ width: 1, height: 18, background: BORDER_FOG }} />
        <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
          <div style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(15,37,68,0.09)", display: "flex", alignItems: "center", justifyContent: "center", color: BRAND_NAVY, fontSize: 11, fontWeight: 700 }}>مس</div>
          <ChevronDown size={13} style={{ color: "#9CA3AF" }} />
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
    <div style={{ position: "fixed", bottom: 18, left: 18, zIndex: 1100, background: "#1E293B", color: "#E2E8F0", borderRadius: 10, padding: open ? "12px 14px" : "8px 12px", fontSize: 12, minWidth: open ? 220 : "auto", boxShadow: "0 4px 20px rgba(0,0,0,0.35)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", marginBottom: open ? 10 : 0 }} onClick={() => setOpen(o => !o)}>
        <span style={{ fontSize: 10.5, fontWeight: 700, color: "#94A3B8", letterSpacing: "0.06em", textTransform: "uppercase" }}>Dev Controls</span>
        <span style={{ color: "#64748B" }}>{open ? "−" : "+"}</span>
      </div>
      {open && (
        <>
          {[
            { key: "simulateEmailTaken", label: "Email Already Taken" },
            { key: "simulateError", label: "Simulate Send Error" },
          ].map(ctrl => (
            <label key={ctrl.key} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7, cursor: "pointer" }}>
              <input type="checkbox" checked={devState[ctrl.key]} onChange={e => setDevState(p => ({ ...p, [ctrl.key]: e.target.checked }))} style={{ accentColor: "#3B82F6" }} />
              <span style={{ fontSize: 11.5 }}>{ctrl.label}</span>
            </label>
          ))}
          <div style={{ marginTop: 8, paddingTop: 8, borderTop: "1px solid rgba(255,255,255,0.08)", fontSize: 10.5, color: "#94A3B8", marginBottom: 6, fontWeight: 600, textTransform: "uppercase" }}>Default Role</div>
          <div style={{ display: "flex", gap: 5 }}>
            {["none", "lawyer", "secretary"].map(r => (
              <button key={r} onClick={() => setDevState(p => ({ ...p, defaultRole: r }))}
                style={{ padding: "3px 9px", borderRadius: 5, border: "none", background: devState.defaultRole === r ? "#3B82F6" : "rgba(255,255,255,0.08)", color: "#fff", fontSize: 11, cursor: "pointer", fontFamily: "Cairo, sans-serif" }}>
                {r === "none" ? "None" : r === "lawyer" ? "محامٍ" : "سكرتير"}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// INVITE DIALOG
// ─────────────────────────────────────────────
function InviteUserDialog({ onClose, onSuccess, simulateError, simulateEmailTaken, defaultRole }) {
  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", phone: "",
    role: defaultRole !== "none" ? defaultRole : "",
  });
  const [errors, setErrors] = useState({});
  const [permissions, setPermissions] = useState(
    defaultRole !== "none" ? [...(DEFAULT_PERMISSIONS[defaultRole] ?? [])] : []
  );
  const [expandedGroups, setExpandedGroups] = useState(
    PERMISSION_GROUPS.reduce((acc, g) => ({ ...acc, [g.id]: true }), {})
  );

  const [sendInvite, { isLoading }] = useInviteUserMutation(simulateError);
  const emailCheck = useCheckEmailMutation(simulateEmailTaken);

  const setF = (k, v) => {
    setForm(p => ({ ...p, [k]: v }));
    setErrors(e => ({ ...e, [k]: undefined }));
  };

  const handleRoleSelect = (role) => {
    setF("role", role);
    setPermissions([...DEFAULT_PERMISSIONS[role]]);
    setErrors(e => ({ ...e, permissions: undefined }));
  };

  const togglePerm = (id) => {
    setPermissions(prev => prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]);
    setErrors(e => ({ ...e, permissions: undefined }));
  };

  const toggleGroup = (groupId, checked) => {
    const group = PERMISSION_GROUPS.find(g => g.id === groupId);
    if (!group) return;
    const groupPerms = group.items
      .filter(item => !(item.secretaryDisabled && form.role === "secretary"))
      .map(item => item.id);
    setPermissions(prev => checked ? [...new Set([...prev, ...groupPerms])] : prev.filter(p => !groupPerms.includes(p)));
  };

  const handleSelectAll = () => {
    const all = PERMISSION_GROUPS.flatMap(g =>
      g.items.filter(item => !(item.secretaryDisabled && form.role === "secretary")).map(i => i.id)
    );
    setPermissions(all);
  };

  const handleClearAll = () => setPermissions([]);
  const handleResetDefaults = () => {
    if (form.role) setPermissions([...DEFAULT_PERMISSIONS[form.role]]);
  };

  const validate = () => {
    const errs = {};
    if (form.firstName.length < 2) errs.firstName = "الاسم الأول مطلوب (٢ أحرف على الأقل)";
    if (form.lastName.length < 2) errs.lastName = "اسم العائلة مطلوب";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = "بريد إلكتروني غير صالح";
    if (emailCheck.taken) errs.email = "هذا البريد الإلكتروني مستخدم بالفعل";
    if (!/^\+20[0-9]{10}$/.test(form.phone)) errs.phone = "مثال: +201012345678";
    if (!form.role) errs.role = "يرجى اختيار الدور الوظيفي";
    if (permissions.length === 0) errs.permissions = "يرجى منح صلاحية واحدة على الأقل";
    return errs;
  };

  const handleSubmit = async () => {
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    try {
      await sendInvite({ ...form, permissions }).unwrap();
      onSuccess(form.email);
    } catch (err) {
      // error handled by parent
      throw err;
    }
  };

  const allPermsCount = PERMISSION_GROUPS.flatMap(g =>
    g.items.filter(item => !(item.secretaryDisabled && form.role === "secretary"))
  ).length;

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(2px)" }}
      onClick={e => e.target === e.currentTarget && !isLoading && onClose()}>
      <div style={{ background: "#fff", borderRadius: 16, width: 640, maxWidth: "94vw", maxHeight: "90vh", display: "flex", flexDirection: "column", boxShadow: "0 24px 80px rgba(0,0,0,0.25)", overflow: "hidden" }}>

        {/* ── Dialog Header ── */}
        <div style={{ padding: "18px 22px", borderBottom: `1px solid ${BORDER_FOG}`, display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: "rgba(15,37,68,0.07)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <UserPlus size={19} style={{ color: BRAND_NAVY }} />
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: BRAND_NAVY }}>دعوة مستخدم جديد</div>
              <div style={{ fontSize: 11.5, color: "#6B7280", marginTop: 2 }}>سيتلقى المستخدم بريداً إلكترونياً لإنشاء كلمة المرور وتفعيل حسابه</div>
            </div>
          </div>
          <button onClick={() => !isLoading && onClose()} style={{ width: 30, height: 30, borderRadius: 7, border: "none", background: "#F3F4F6", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <X size={14} style={{ color: "#6B7280" }} />
          </button>
        </div>

        {/* ── Dialog Body ── */}
        <div style={{ overflowY: "auto", flex: 1, padding: "20px 22px" }}>

          {/* SECTION 1: Basic Info */}
          <div style={{ marginBottom: 6 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#374151", marginBottom: 14, display: "flex", alignItems: "center", gap: 6 }}>
              <div style={{ width: 20, height: 20, borderRadius: "50%", background: BRAND_NAVY, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 10, fontWeight: 700 }}>١</div>
              البيانات الأساسية
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
              <div>
                <Label required>الاسم الأول</Label>
                <FInput value={form.firstName} onChange={e => setF("firstName", e.target.value)} placeholder="أحمد" disabled={isLoading} hasError={!!errors.firstName} />
                <FieldError msg={errors.firstName} />
              </div>
              <div>
                <Label required>اسم العائلة</Label>
                <FInput value={form.lastName} onChange={e => setF("lastName", e.target.value)} placeholder="محمد" disabled={isLoading} hasError={!!errors.lastName} />
                <FieldError msg={errors.lastName} />
              </div>
              <div>
                <Label required>البريد الإلكتروني</Label>
                <div style={{ position: "relative" }}>
                  <Mail size={13} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", color: "#9CA3AF" }} />
                  <input value={form.email}
                    onChange={e => { setF("email", e.target.value); emailCheck.reset(); }}
                    onBlur={() => form.email && emailCheck.check(form.email)}
                    placeholder="email@example.com" dir="ltr" disabled={isLoading}
                    style={{ width: "100%", height: 38, paddingRight: 32, paddingLeft: emailCheck.checking ? 34 : 10, border: `1.5px solid ${errors.email ? DANGER : BORDER_FOG}`, borderRadius: 8, fontSize: 13, fontFamily: "Cairo, sans-serif", outline: "none", background: "#fff", boxSizing: "border-box" }}
                  />
                  {emailCheck.checking && <Loader2 size={13} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#9CA3AF", animation: "spin 1s linear infinite" }} />}
                  {emailCheck.taken && !emailCheck.checking && <AlertCircle size={13} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: DANGER }} />}
                </div>
                <FieldError msg={errors.email} />
              </div>
              <div>
                <Label required>رقم الهاتف</Label>
                <div style={{ position: "relative" }}>
                  <Phone size={13} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", color: "#9CA3AF" }} />
                  <input value={form.phone} onChange={e => setF("phone", e.target.value)} placeholder="+201012345678" dir="ltr" disabled={isLoading}
                    style={{ width: "100%", height: 38, paddingRight: 32, paddingLeft: 10, border: `1.5px solid ${errors.phone ? DANGER : BORDER_FOG}`, borderRadius: 8, fontSize: 13, fontFamily: "'JetBrains Mono', monospace", outline: "none", background: "#fff", boxSizing: "border-box" }}
                  />
                </div>
                <FieldError msg={errors.phone} />
              </div>
            </div>

            {/* Role selection */}
            <div style={{ marginTop: 16 }}>
              <Label required>الدور الوظيفي</Label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 6 }}>
                <RoleCard role="lawyer" isSelected={form.role === "lawyer"} onSelect={handleRoleSelect} disabled={isLoading} />
                <RoleCard role="secretary" isSelected={form.role === "secretary"} onSelect={handleRoleSelect} disabled={isLoading} />
              </div>
              <FieldError msg={errors.role} />
            </div>
          </div>

          {/* SECTION 2: Permissions */}
          <div style={{ marginTop: 22, paddingTop: 20, borderTop: `1px solid ${BORDER_FOG}` }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ width: 20, height: 20, borderRadius: "50%", background: BRAND_NAVY, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 10, fontWeight: 700 }}>٢</div>
                <span style={{ fontSize: 13, fontWeight: 700, color: "#374151" }}>تخصيص الصلاحيات</span>
                <span style={{ background: permissions.length > 0 ? "rgba(15,37,68,0.08)" : "#F3F4F6", color: permissions.length > 0 ? BRAND_NAVY : "#9CA3AF", fontSize: 10.5, fontWeight: 700, padding: "2px 8px", borderRadius: 999 }}>
                  {permissions.length}/{allPermsCount}
                </span>
              </div>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <button onClick={handleSelectAll} disabled={!form.role || isLoading}
                  style={{ fontSize: 11.5, color: ACCENT_GOLD, background: "none", border: "none", cursor: form.role ? "pointer" : "not-allowed", fontFamily: "Cairo, sans-serif", opacity: form.role ? 1 : 0.4 }}>تحديد الكل</button>
                <span style={{ color: BORDER_FOG }}>|</span>
                <button onClick={handleClearAll} disabled={isLoading}
                  style={{ fontSize: 11.5, color: ACCENT_GOLD, background: "none", border: "none", cursor: "pointer", fontFamily: "Cairo, sans-serif" }}>إلغاء الكل</button>
                {form.role && (
                  <>
                    <span style={{ color: BORDER_FOG }}>|</span>
                    <button onClick={handleResetDefaults} disabled={isLoading}
                      style={{ fontSize: 11.5, color: "#6B7280", background: "none", border: "none", cursor: "pointer", fontFamily: "Cairo, sans-serif", display: "flex", alignItems: "center", gap: 3 }}>
                      <RefreshCw size={10} />استخدام الافتراضية
                    </button>
                  </>
                )}
              </div>
            </div>

            {!form.role ? (
              <div style={{ background: "#F9FAFB", border: `1px dashed ${BORDER_FOG}`, borderRadius: 10, padding: "24px 20px", textAlign: "center" }}>
                <ShieldCheck size={26} style={{ color: "#D1D5DB", margin: "0 auto 10px" }} />
                <div style={{ fontSize: 13, color: "#9CA3AF" }}>اختر الدور الوظيفي أولاً لتحديد الصلاحيات</div>
              </div>
            ) : (
              <>
                {errors.permissions && <FieldError msg={errors.permissions} />}
                <div style={{ marginTop: 8 }}>
                  {PERMISSION_GROUPS.map(group => (
                    <PermissionGroup
                      key={group.id}
                      group={group}
                      selectedPermissions={permissions}
                      onToggle={togglePerm}
                      onToggleGroup={toggleGroup}
                      role={form.role}
                      isExpanded={expandedGroups[group.id] ?? true}
                      onToggleExpand={() => setExpandedGroups(p => ({ ...p, [group.id]: !p[group.id] }))}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* ── Dialog Footer ── */}
        <div style={{ padding: "14px 22px", borderTop: `1px solid ${BORDER_FOG}`, flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ fontSize: 11.5, color: "#9CA3AF", display: "flex", alignItems: "center", gap: 5 }}>
              <Info size={12} />
              {form.email
                ? <span>رابط الدعوة صالح لـ 48 ساعة · سيُرسل إلى <span style={{ fontFamily: "monospace", color: "#374151" }}>{form.email}</span></span>
                : "أدخل البريد الإلكتروني لإرسال الدعوة"
              }
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <Btn variant="ghost" onClick={onClose} disabled={isLoading}>إلغاء</Btn>
              <Btn onClick={handleSubmit} disabled={isLoading} icon={isLoading ? Loader2 : UserPlus}>
                {isLoading ? "جاري الإرسال..." : "إرسال الدعوة"}
              </Btn>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// MAIN PAGE (dialog shown over background)
// ─────────────────────────────────────────────
export default function InviteUserPage() {
  const [devState, setDevState] = useState({
    simulateEmailTaken: false,
    simulateError: false,
    defaultRole: "none",
  });

  const [dialogOpen, setDialogOpen] = useState(true);
  const toast = useToast();

  const handleSuccess = async (email) => {
    toast.success("تم إرسال الدعوة بنجاح", `سيصل بريد التفعيل إلى ${email} خلال دقائق`);
    setDialogOpen(false);
  };

  const handleSubmitWithError = async (email) => {
    // Error handled inside dialog - parent just re-receives
    toast.error("فشل الإرسال", "خطأ في الاتصال بالخادم. يرجى المحاولة مجدداً.");
  };

  return (
    <div dir="rtl" style={{ fontFamily: "'Cairo', 'Noto Sans Arabic', system-ui, sans-serif", minHeight: "100vh", background: PAGE_BG, display: "flex", flexDirection: "column" }}>
      <style>{`
        @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-thumb { background: #D1D5DB; border-radius: 3px; }
      `}</style>

      {/* Background page (dimmed) */}
      <div style={{ display: "flex", flex: 1, filter: dialogOpen ? "blur(1px)" : "none", pointerEvents: dialogOpen ? "none" : "auto", transition: "filter 0.2s" }}>
        <BgSidebar />
        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          <BgTopBar />
          <div style={{ flex: 1, padding: "24px 28px", background: PAGE_BG }}>
            {/* Page header placeholder */}
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 20 }}>
              <div>
                <div style={{ fontSize: 22, fontWeight: 700, color: BRAND_NAVY, opacity: 0.4 }}>إدارة المستخدمين</div>
                <div style={{ fontSize: 13, color: "#6B7280", marginTop: 4, opacity: 0.4 }}>إدارة فريق مكتبك — المحامون والسكرتاريا</div>
              </div>
            </div>
            {/* Ghost table rows */}
            <div style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 10, overflow: "hidden", opacity: 0.5 }}>
              <div style={{ height: 44, background: "#FAFAFA", borderBottom: `1px solid ${BORDER_FOG}` }} />
              {[1,2,3,4,5,6].map(i => (
                <div key={i} style={{ height: 56, borderBottom: `1px solid rgba(228,226,220,0.5)`, display: "flex", alignItems: "center", padding: "0 16px", gap: 12 }}>
                  <div style={{ width: 38, height: 38, borderRadius: "50%", background: "#E5E7EB" }} />
                  <div style={{ flex: 1 }}><div style={{ width: "30%", height: 12, background: "#E5E7EB", borderRadius: 3, marginBottom: 6 }} /><div style={{ width: "45%", height: 10, background: "#F3F4F6", borderRadius: 3 }} /></div>
                  <div style={{ width: 60, height: 20, background: "#F3F4F6", borderRadius: 999 }} />
                  <div style={{ width: 100, height: 12, background: "#F3F4F6", borderRadius: 3 }} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Re-open button when dialog is closed */}
      {!dialogOpen && (
        <div style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)", zIndex: 500 }}>
          <button onClick={() => setDialogOpen(true)}
            style={{ padding: "14px 28px", borderRadius: 10, background: BRAND_NAVY, color: "#fff", border: "none", fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: "Cairo, sans-serif", display: "flex", alignItems: "center", gap: 8, boxShadow: "0 8px 24px rgba(0,0,0,0.2)" }}>
            <UserPlus size={16} />
            دعوة مستخدم جديد — (اضغط لإعادة فتح الحوار)
          </button>
        </div>
      )}

      {/* The actual dialog */}
      {dialogOpen && (
        <InviteUserDialog
          onClose={() => setDialogOpen(false)}
          onSuccess={handleSuccess}
          simulateError={devState.simulateError}
          simulateEmailTaken={devState.simulateEmailTaken}
          defaultRole={devState.defaultRole}
        />
      )}

      <Toasts toasts={toast.toasts} />
      <DevControls devState={devState} setDevState={setDevState} />
    </div>
  );
}

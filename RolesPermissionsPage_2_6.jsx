import { useState, useEffect, useReducer, useCallback } from "react";
import {
  LayoutDashboard, Users, ScrollText, Briefcase, CalendarDays,
  CheckSquare, Wallet, Settings2, Bell, Search, LogOut,
  ChevronDown, Lock, AlertTriangle, CheckCircle2, RotateCcw,
  Loader2, AlertCircle, X, ShieldCheck, Save,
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
// PERMISSION GROUPS DATA
// ─────────────────────────────────────────────
const PERMISSION_GROUPS = [
  {
    key: "cases", labelAr: "القضايا", Icon: Briefcase,
    iconBg: "#DBEAFE", iconColor: "#1D4ED8",
    permissions: [
      { key: "cases:view",   labelAr: "عرض القضايا",   description: "الاطلاع على قائمة وتفاصيل القضايا", isDangerous: false, unavailableFor: [] },
      { key: "cases:create", labelAr: "إضافة قضايا",   description: "إنشاء قضايا جديدة في النظام",        isDangerous: false, unavailableFor: [] },
      { key: "cases:edit",   labelAr: "تعديل القضايا", description: "تعديل بيانات القضايا الموجودة",        isDangerous: false, unavailableFor: [] },
      { key: "cases:close",  labelAr: "إغلاق القضايا", description: "تغيير حالة القضية إلى مغلقة أو منتهية", isDangerous: false, unavailableFor: ["secretary"] },
      { key: "cases:delete", labelAr: "حذف القضايا",   description: "حذف القضايا نهائياً من النظام",         isDangerous: true,  unavailableFor: ["secretary"] },
    ],
  },
  {
    key: "clients", labelAr: "الموكلون", Icon: Users,
    iconBg: "#EDE9FE", iconColor: "#7C3AED",
    permissions: [
      { key: "clients:view",   labelAr: "عرض الموكلين",        description: "الاطلاع على قائمة وتفاصيل الموكلين", isDangerous: false, unavailableFor: [] },
      { key: "clients:create", labelAr: "إضافة موكلين",        description: "إضافة موكلين جدد",                   isDangerous: false, unavailableFor: [] },
      { key: "clients:edit",   labelAr: "تعديل بيانات موكلين", description: "تعديل بيانات الموكلين الموجودين",     isDangerous: false, unavailableFor: [] },
      { key: "clients:delete", labelAr: "حذف الموكلين",        description: "حذف الموكلين نهائياً",               isDangerous: true,  unavailableFor: ["secretary"] },
    ],
  },
  {
    key: "poa", labelAr: "التوكيلات", Icon: ScrollText,
    iconBg: "#CCFBF1", iconColor: "#0F766E",
    permissions: [
      { key: "poa:view",   labelAr: "عرض التوكيلات",   description: "الاطلاع على التوكيلات",      isDangerous: false, unavailableFor: [] },
      { key: "poa:create", labelAr: "إضافة توكيلات",   description: "إضافة توكيلات جديدة",        isDangerous: false, unavailableFor: [] },
      { key: "poa:edit",   labelAr: "تعديل التوكيلات", description: "تعديل بيانات التوكيلات",     isDangerous: false, unavailableFor: [] },
      { key: "poa:delete", labelAr: "حذف التوكيلات",   description: "حذف التوكيلات نهائياً",      isDangerous: true,  unavailableFor: ["secretary"] },
    ],
  },
  {
    key: "sessions", labelAr: "الجلسات", Icon: CalendarDays,
    iconBg: "#E0F2FE", iconColor: "#0369A1",
    permissions: [
      { key: "sessions:view",   labelAr: "عرض الجلسات",   description: "الاطلاع على الجلسات والتقويم", isDangerous: false, unavailableFor: [] },
      { key: "sessions:create", labelAr: "إضافة جلسات",   description: "جدولة جلسات جديدة",            isDangerous: false, unavailableFor: [] },
      { key: "sessions:edit",   labelAr: "تعديل الجلسات", description: "تعديل بيانات الجلسات",         isDangerous: false, unavailableFor: [] },
      { key: "sessions:delete", labelAr: "حذف الجلسات",   description: "حذف الجلسات نهائياً",          isDangerous: true,  unavailableFor: ["secretary"] },
    ],
  },
  {
    key: "tasks", labelAr: "المهام", Icon: CheckSquare,
    iconBg: "#FEF3C7", iconColor: "#B45309",
    permissions: [
      { key: "tasks:view",   labelAr: "عرض المهام",   description: "الاطلاع على المهام الموجودة",        isDangerous: false, unavailableFor: [] },
      { key: "tasks:create", labelAr: "إضافة مهام",   description: "إنشاء مهام جديدة",                   isDangerous: false, unavailableFor: [] },
      { key: "tasks:edit",   labelAر: "تعديل المهام", description: "تعديل بيانات المهام",                isDangerous: false, unavailableFor: [] },
      { key: "tasks:assign", labelAر: "توزيع المهام", description: "تعيين المهام لمستخدمين آخرين",        isDangerous: false, unavailableFor: [] },
    ],
  },
  {
    key: "financials", labelAr: "الشؤون المالية", Icon: Wallet,
    iconBg: "#DCFCE7", iconColor: "#166534",
    permissions: [
      { key: "financials:view",   labelAر: "عرض السجلات المالية", description: "الاطلاع على المدفوعات والأتعاب", isDangerous: false, unavailableFor: ["secretary"] },
      { key: "financials:create", labelAر: "تسجيل معاملات مالية", description: "إضافة مدفوعات وأتعاب",           isDangerous: false, unavailableFor: ["secretary"] },
      { key: "financials:edit",   labelAر: "تعديل معاملات مالية", description: "تعديل السجلات المالية",          isDangerous: false, unavailableFor: ["secretary"] },
      { key: "financials:delete", labelAر: "حذف معاملات مالية",   description: "حذف السجلات المالية نهائياً",    isDangerous: true,  unavailableFor: ["secretary"] },
      { key: "reports:view",      labelAر: "عرض التقارير",        description: "الاطلاع على التقارير والإحصاءات", isDangerous: false, unavailableFor: ["secretary"] },
    ],
  },
  {
    key: "users", labelAr: "المستخدمون", Icon: Users,
    iconBg: "#F3F4F6", iconColor: "#374151",
    permissions: [
      { key: "users:view", labelAر: "عرض قائمة المستخدمين", description: "الاطلاع على قائمة أعضاء الفريق", isDangerous: false, unavailableFor: ["secretary"] },
    ],
  },
];

const INITIAL_MATRIX = {
  firm_admin: new Set(["cases:view","cases:create","cases:edit","cases:close","cases:delete","clients:view","clients:create","clients:edit","clients:delete","poa:view","poa:create","poa:edit","poa:delete","sessions:view","sessions:create","sessions:edit","sessions:delete","tasks:view","tasks:create","tasks:edit","tasks:assign","financials:view","financials:create","financials:edit","financials:delete","reports:view","users:view"]),
  lawyer:     new Set(["cases:view","cases:create","cases:edit","cases:close","clients:view","clients:create","clients:edit","poa:view","poa:create","poa:edit","sessions:view","sessions:create","sessions:edit","tasks:view","tasks:create","tasks:edit","tasks:assign","financials:view","reports:view"]),
  secretary:  new Set(["cases:view","clients:view","clients:create","poa:view","sessions:view","sessions:create","tasks:view","tasks:create"]),
};

function cloneMatrix(m) {
  return { firm_admin: new Set(m.firm_admin), lawyer: new Set(m.lawyer), secretary: new Set(m.secretary) };
}

function matricesEqual(a, b) {
  const sameSize = a.lawyer.size === b.lawyer.size && a.secretary.size === b.secretary.size;
  if (!sameSize) return false;
  for (const k of a.lawyer) if (!b.lawyer.has(k)) return false;
  for (const k of a.secretary) if (!b.secretary.has(k)) return false;
  return true;
}

// ─────────────────────────────────────────────
// MATRIX REDUCER
// ─────────────────────────────────────────────
function matrixReducer(state, action) {
  const next = cloneMatrix(state);
  if (action.type === "TOGGLE_PERMISSION") {
    const { role, permKey } = action;
    if (next[role].has(permKey)) next[role].delete(permKey);
    else next[role].add(permKey);
    return next;
  }
  if (action.type === "TOGGLE_GROUP") {
    const { role, groupKey } = action;
    const group = PERMISSION_GROUPS.find(g => g.key === groupKey);
    if (!group) return state;
    const available = group.permissions.filter(p => !p.unavailableFor.includes(role));
    const allChecked = available.every(p => next[role].has(p.key));
    if (allChecked) available.forEach(p => next[role].delete(p.key));
    else available.forEach(p => next[role].add(p.key));
    return next;
  }
  if (action.type === "RESTORE_DEFAULTS") return cloneMatrix(INITIAL_MATRIX);
  return state;
}

// ─────────────────────────────────────────────
// MOCK RTK HOOKS
// ─────────────────────────────────────────────
function useGetRolePermissionsQuery(simulateLoading) {
  const [state, setState] = useState({ data: undefined, isLoading: true });
  useEffect(() => {
    setState({ data: undefined, isLoading: true });
    if (simulateLoading) return;
    const t = setTimeout(() => setState({ data: cloneMatrix(INITIAL_MATRIX), isLoading: false }), 900);
    return () => clearTimeout(t);
  }, [simulateLoading]);
  return state;
}

function useMutation(simulateError) {
  const [isLoading, setIsLoading] = useState(false);
  const mutate = useCallback((payload) => ({
    unwrap: () => new Promise((res, rej) => {
      setIsLoading(true);
      setTimeout(() => { setIsLoading(false); simulateError ? rej({ data: { message: "خطأ في الخادم" } }) : res(payload); }, 1200);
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
// TOOLTIP
// ─────────────────────────────────────────────
function Tooltip({ children, text }) {
  const [show, setShow] = useState(false);
  return (
    <span style={{ position: "relative", display: "inline-flex" }}
      onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
      {children}
      {show && text && (
        <span style={{ position: "absolute", bottom: "calc(100% + 6px)", left: "50%", transform: "translateX(-50%)", background: "#1E293B", color: "#fff", fontSize: 11, padding: "4px 9px", borderRadius: 6, whiteSpace: "nowrap", zIndex: 200, boxShadow: "0 4px 12px rgba(0,0,0,0.2)", pointerEvents: "none" }}>
          {text}
          <span style={{ position: "absolute", top: "100%", left: "50%", transform: "translateX(-50%)", width: 0, height: 0, borderLeft: "4px solid transparent", borderRight: "4px solid transparent", borderTop: "4px solid #1E293B" }} />
        </span>
      )}
    </span>
  );
}

// ─────────────────────────────────────────────
// SHARED UI
// ─────────────────────────────────────────────
function Btn({ onClick, disabled, variant = "primary", children, icon: Icon, small }) {
  const [hov, setHov] = useState(false);
  const styles = {
    primary: { background: hov && !disabled ? "#071829" : BRAND_NAVY, color: "#fff", border: "none" },
    ghost: { background: hov && !disabled ? "#F3F4F6" : "transparent", color: "#374151", border: `1px solid ${BORDER_FOG}` },
    "ghost-danger": { background: hov && !disabled ? "#FEF2F2" : "transparent", color: DANGER, border: "1px solid #FECACA" },
  };
  return (
    <button onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)} onClick={onClick} disabled={disabled}
      style={{ height: small ? 30 : 36, padding: small ? "0 10px" : "0 14px", borderRadius: 7, fontSize: small ? 11.5 : 13, fontWeight: 500, fontFamily: "Cairo, sans-serif", cursor: disabled ? "not-allowed" : "pointer", display: "inline-flex", alignItems: "center", gap: 6, opacity: disabled ? 0.55 : 1, transition: "all 0.13s", ...styles[variant] }}>
      {Icon && <Icon size={small ? 12 : 13} />}{children}
    </button>
  );
}

// Custom checkbox (tri-state aware)
function MatrixCheckbox({ checked, indeterminate, onChange, disabled, isChanged }) {
  return (
    <button type="button" onClick={disabled ? undefined : onChange} disabled={disabled}
      style={{ width: 20, height: 20, borderRadius: 5, border: `2px solid ${disabled ? "#E5E7EB" : checked || indeterminate ? BRAND_NAVY : "#D1D5DB"}`, background: disabled ? "#F9FAFB" : (checked ? BRAND_NAVY : indeterminate ? BRAND_NAVY : "#fff"), display: "flex", alignItems: "center", justifyContent: "center", cursor: disabled ? "not-allowed" : "pointer", transition: "all 0.15s", outline: isChanged ? `2px solid ${ACCENT_GOLD}` : "none", outlineOffset: 2 }}>
      {checked && !disabled && <div style={{ width: 7, height: 7, borderRadius: 1.5, background: "#fff" }} />}
      {indeterminate && <div style={{ width: 8, height: 2, background: "#fff", borderRadius: 1 }} />}
    </button>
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

function TopBar({ isDirty, onSave, isSaving }) {
  return (
    <div style={{ height: 56, background: "#fff", borderBottom: `1px solid ${BORDER_FOG}`, display: "flex", alignItems: "center", paddingRight: 28, paddingLeft: 18, gap: 12, flexShrink: 0 }}>
      <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
        <span style={{ color: "#9CA3AF" }}>الرئيسية</span><span style={{ color: "#C4C9D4" }}>‹</span>
        <span style={{ color: "#9CA3AF" }}>إعدادات المكتب</span><span style={{ color: "#C4C9D4" }}>‹</span>
        <span style={{ color: BRAND_NAVY, fontWeight: 500 }}>الصلاحيات والأدوار</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {isDirty && (
          <Btn variant="primary" icon={isSaving ? Loader2 : Save} onClick={onSave} disabled={isSaving}>
            {isSaving ? "جاري الحفظ..." : "حفظ التغييرات"}
          </Btn>
        )}
        <div style={{ width: 1, height: 18, background: BORDER_FOG }} />
        <div style={{ position: "relative" }}>
          <button style={{ width: 34, height: 34, borderRadius: 7, border: "none", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#6B7280" }}><Bell size={16} /></button>
          <span style={{ position: "absolute", top: 7, left: 7, width: 7, height: 7, background: DANGER, borderRadius: "50%", border: "1.5px solid #fff" }} />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 7, cursor: "pointer" }}>
          <div style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(15,37,68,0.09)", display: "flex", alignItems: "center", justifyContent: "center", color: BRAND_NAVY, fontSize: 11, fontWeight: 700 }}>مس</div>
          <ChevronDown size={13} style={{ color: "#9CA3AF" }} />
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// UNSAVED CHANGES BANNER
// ─────────────────────────────────────────────
function UnsavedChangesBanner({ isDirty, onSave, isSaving, onDiscard }) {
  return (
    <div style={{
      height: isDirty ? 44 : 0, overflow: "hidden",
      transition: "height 0.25s ease",
      background: "#FFFBEB", borderBottom: "1px solid #FCD34D",
      display: "flex", alignItems: "center",
      paddingRight: 28, paddingLeft: 18, gap: 10,
      flexShrink: 0,
    }}>
      {isDirty && <>
        <AlertTriangle size={15} style={{ color: "#D97706", flexShrink: 0 }} />
        <span style={{ flex: 1, fontSize: 13, color: "#92400E", fontWeight: 500 }}>لديك تغييرات غير محفوظة في مصفوفة الصلاحيات</span>
        <div style={{ display: "flex", gap: 8 }}>
          <Btn variant="ghost" small onClick={onDiscard}>تراجع</Btn>
          <Btn variant="primary" small icon={isSaving ? Loader2 : Save} onClick={onSave} disabled={isSaving}>
            {isSaving ? "جاري الحفظ..." : "حفظ التغييرات"}
          </Btn>
        </div>
      </>}
    </div>
  );
}

// ─────────────────────────────────────────────
// ROLE EXPLANATION CARDS
// ─────────────────────────────────────────────
function RoleExplanationCard({ role, permCount, totalCount, onEdit }) {
  const cfgs = {
    firm_admin: { label: "مدير المكتب", desc: "صلاحيات كاملة غير قابلة للتعديل", bg: "#F5F3FF", border: "#DDD6FE", iconBg: "#EDE9FE", iconColor: "#7C3AED", Icon: ShieldCheck, locked: true },
    lawyer:     { label: "محامٍ",       desc: "يمكن تخصيص صلاحياته الافتراضية",  bg: "#EFF6FF", border: "#BFDBFE", iconBg: "#DBEAFE", iconColor: "#1D4ED8", Icon: Briefcase,  locked: false },
    secretary:  { label: "سكرتير",      desc: "يمكن تخصيص صلاحياته الافتراضية",  bg: "#F0FDFA", border: "#99F6E4", iconBg: "#CCFBF1", iconColor: "#0F766E", Icon: CheckSquare, locked: false },
  };
  const c = cfgs[role];
  return (
    <div style={{ background: c.bg, border: `1px solid ${c.border}`, borderRadius: 10, padding: "14px 16px" }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <div style={{ width: 34, height: 34, borderRadius: 8, background: c.iconBg, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <c.Icon size={16} style={{ color: c.iconColor }} />
          </div>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: "#111827" }}>{c.label}</div>
            <div style={{ fontSize: 11, color: "#6B7280", marginTop: 1 }}>{c.desc}</div>
          </div>
        </div>
        {c.locked ? (
          <Lock size={14} style={{ color: "#9CA3AF", marginTop: 2 }} />
        ) : (
          <button onClick={onEdit} style={{ fontSize: 11.5, color: "#1D4ED8", background: "none", border: "none", cursor: "pointer", fontFamily: "Cairo, sans-serif", display: "flex", alignItems: "center", gap: 3 }}>
            <Settings2 size={11} />تعديل سريع
          </button>
        )}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <div style={{ flex: 1, height: 4, borderRadius: 2, background: "rgba(0,0,0,0.06)", overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${(permCount / totalCount) * 100}%`, background: c.iconColor, borderRadius: 2 }} />
        </div>
        <span style={{ fontSize: 11, color: "#6B7280", whiteSpace: "nowrap" }}>{permCount} من {totalCount} صلاحية</span>
      </div>
      {c.locked && (
        <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 5, background: "rgba(201,168,76,0.1)", borderRadius: 5, padding: "4px 8px" }}>
          <Lock size={10} style={{ color: ACCENT_GOLD }} />
          <span style={{ fontSize: 10.5, color: "#92400E" }}>الصلاحيات ثابتة ولا يمكن تعديلها</span>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// SKELETON
// ─────────────────────────────────────────────
function MatrixSkeleton() {
  return (
    <div style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 12, overflow: "hidden" }}>
      {/* Header row */}
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", borderBottom: `1px solid ${BORDER_FOG}` }}>
        {[1,2,3,4].map(i => <div key={i} style={{ padding: "12px 16px", background: "#FAFAFA" }}><div style={{ height: 14, width: "60%", background: "#E5E7EB", borderRadius: 4, animation: "skP 1.5s ease-in-out infinite" }} /></div>)}
      </div>
      {Array.from({ length: 18 }).map((_, i) => (
        <div key={i} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", borderBottom: `1px solid rgba(228,226,220,0.4)` }}>
          <div style={{ padding: "12px 16px" }}><div style={{ height: 12, width: `${50 + (i % 3) * 15}%`, background: "#F3F4F6", borderRadius: 4, animation: "skP 1.5s ease-in-out infinite" }} /></div>
          {[1,2,3].map(j => <div key={j} style={{ padding: "12px 16px", display: "flex", justifyContent: "center" }}><div style={{ width: 20, height: 20, borderRadius: 5, background: "#F3F4F6", animation: "skP 1.5s ease-in-out infinite" }} /></div>)}
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// RESTORE DEFAULTS DIALOG
// ─────────────────────────────────────────────
function RestoreDefaultsDialog({ onConfirm, onClose }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: "#fff", borderRadius: 14, width: 400, maxWidth: "90vw", boxShadow: "0 20px 60px rgba(0,0,0,0.2)", overflow: "hidden" }}>
        <div style={{ padding: "20px 20px 16px", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", borderBottom: `1px solid ${BORDER_FOG}` }}>
          <div style={{ width: 50, height: 50, borderRadius: "50%", background: "#FEF3C7", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 12 }}>
            <RotateCcw size={22} style={{ color: "#D97706" }} />
          </div>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#111827", marginBottom: 6 }}>استعادة الإعدادات الافتراضية؟</div>
          <div style={{ fontSize: 13, color: "#6B7280", lineHeight: 1.6 }}>سيتم فقدان جميع التعديلات التي أجريتها على مصفوفة الصلاحيات وسيتم استعادة القيم الافتراضية</div>
        </div>
        <div style={{ padding: "14px 20px", display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <Btn variant="ghost" onClick={onClose}>إلغاء</Btn>
          <button onClick={onConfirm} style={{ height: 36, padding: "0 14px", borderRadius: 7, background: "#D97706", color: "#fff", border: "none", cursor: "pointer", fontSize: 13, fontWeight: 500, fontFamily: "Cairo, sans-serif", display: "inline-flex", alignItems: "center", gap: 6 }}>
            <RotateCcw size={13} />استعادة الافتراضية
          </button>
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
    <div style={{ position: "fixed", bottom: 18, left: 18, zIndex: 900, background: "#1E293B", color: "#E2E8F0", borderRadius: 10, padding: open ? "12px 14px" : "8px 12px", fontSize: 12, minWidth: open ? 200 : "auto", boxShadow: "0 4px 20px rgba(0,0,0,0.35)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", marginBottom: open ? 10 : 0 }} onClick={() => setOpen(o => !o)}>
        <span style={{ fontSize: 10.5, fontWeight: 700, color: "#94A3B8", letterSpacing: "0.06em", textTransform: "uppercase" }}>Dev Controls</span>
        <span style={{ color: "#64748B" }}>{open ? "−" : "+"}</span>
      </div>
      {open && [
        { key: "simulateLoading", label: "Simulate Loading" },
        { key: "simulateSaveError", label: "Simulate Save Error" },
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
export default function RolesPermissionsPage() {
  const [devState, setDevState] = useState({ simulateLoading: false, simulateSaveError: false });
  const [matrix, dispatch] = useReducer(matrixReducer, cloneMatrix(INITIAL_MATRIX));
  const [savedMatrix, setSavedMatrix] = useState(cloneMatrix(INITIAL_MATRIX));
  const [showRestoreDialog, setShowRestoreDialog] = useState(false);

  const { data, isLoading } = useGetRolePermissionsQuery(devState.simulateLoading);
  const [savePermissions, { isLoading: isSaving }] = useMutation(devState.simulateSaveError);
  const toast = useToast();

  const isDirty = !matricesEqual(matrix, savedMatrix);

  // Count all permissions
  const allPermsCount = PERMISSION_GROUPS.reduce((s, g) => s + g.permissions.length, 0);

  const countForRole = (role) => {
    return PERMISSION_GROUPS.reduce((s, g) => s + g.permissions.filter(p => matrix[role].has(p.key)).length, 0);
  };

  const handleSave = async () => {
    try {
      await savePermissions({ lawyer: [...matrix.lawyer], secretary: [...matrix.secretary] }).unwrap();
      setSavedMatrix(cloneMatrix(matrix));
      toast.success("تم حفظ الصلاحيات بنجاح", "سيتم تطبيق الصلاحيات الجديدة على الدعوات القادمة");
    } catch (err) {
      toast.error("فشل الحفظ", err?.data?.message ?? "حدث خطأ غير متوقع");
    }
  };

  const handleDiscard = () => dispatch({ type: "RESTORE_DEFAULTS" });

  const handleRestore = () => {
    dispatch({ type: "RESTORE_DEFAULTS" });
    setSavedMatrix(cloneMatrix(INITIAL_MATRIX));
    setShowRestoreDialog(false);
    toast.success("تم استعادة الإعدادات الافتراضية");
  };

  // Determine which cells changed
  const isChanged = (role, permKey) => {
    if (role === "firm_admin") return false;
    const inMatrix = matrix[role].has(permKey);
    const inSaved = savedMatrix[role].has(permKey);
    return inMatrix !== inSaved;
  };

  // Role column configs
  const roleColumns = [
    { role: "firm_admin", label: "مدير المكتب", bg: "#F5F3FF", headerColor: "#7C3AED", userCount: "١ مدير", locked: true },
    { role: "lawyer",     label: "محامٍ",       bg: "#EFF6FF", headerColor: "#1D4ED8", userCount: "٣ محامين", locked: false },
    { role: "secretary",  label: "سكرتير",      bg: "#F0FDFA", headerColor: "#0F766E", userCount: "٢ سكرتير", locked: false },
  ];

  const CELL_W = 120;

  return (
    <div dir="rtl" style={{ fontFamily: "'Cairo', 'Noto Sans Arabic', system-ui, sans-serif", display: "flex", minHeight: "100vh", background: PAGE_BG, fontSize: 14 }}>
      <style>{`
        @keyframes skP { 0%,100%{opacity:1} 50%{opacity:0.45} }
        @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 5px; height: 5px; }
        ::-webkit-scrollbar-thumb { background: #D1D5DB; border-radius: 3px; }
      `}</style>

      <Sidebar />

      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <TopBar isDirty={isDirty} onSave={handleSave} isSaving={isSaving} />
        <UnsavedChangesBanner isDirty={isDirty} onSave={handleSave} isSaving={isSaving} onDiscard={handleDiscard} />

        <div style={{ flex: 1, overflowY: "auto", padding: "24px 28px 48px" }}>

          {/* Page header */}
          <div style={{ marginBottom: 22 }}>
            <h1 style={{ fontSize: 22, fontWeight: 700, color: BRAND_NAVY, margin: 0 }}>الصلاحيات والأدوار</h1>
            <p style={{ fontSize: 13, color: "#6B7280", margin: "4px 0 0" }}>تحديد الصلاحيات الافتراضية لكل دور وظيفي في المكتب</p>
          </div>

          {/* Role cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14, marginBottom: 22 }}>
            {roleColumns.map(col => (
              <RoleExplanationCard key={col.role} role={col.role}
                permCount={countForRole(col.role)} totalCount={allPermsCount}
                onEdit={() => {}} />
            ))}
          </div>

          {/* Matrix */}
          {isLoading ? (
            <MatrixSkeleton />
          ) : (
            <div style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 12, overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
              {/* Sticky header */}
              <div style={{ display: "grid", gridTemplateColumns: `1fr ${CELL_W}px ${CELL_W}px ${CELL_W}px`, position: "sticky", top: 0, zIndex: 10, background: "#fff", borderBottom: `2px solid ${BORDER_FOG}` }}>
                <div style={{ padding: "12px 20px", display: "flex", alignItems: "center" }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#6B7280", textTransform: "uppercase", letterSpacing: "0.07em" }}>الصلاحية</span>
                </div>
                {roleColumns.map(col => (
                  <div key={col.role} style={{ padding: "12px 16px", background: col.bg, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", borderRight: `1px solid ${BORDER_FOG}`, gap: 3 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: col.headerColor }}>{col.label}</span>
                      {col.locked && <Lock size={12} style={{ color: "#9CA3AF" }} />}
                    </div>
                    <span style={{ fontSize: 10.5, color: "#9CA3AF" }}>{col.userCount}</span>
                  </div>
                ))}
              </div>

              {/* Groups & rows */}
              {PERMISSION_GROUPS.map((group, gi) => {
                const isLastGroup = gi === PERMISSION_GROUPS.length - 1;

                // Group-level tri-state for lawyer / secretary
                const groupStates = roleColumns.slice(1).map(col => {
                  const available = group.permissions.filter(p => !p.unavailableFor.includes(col.role));
                  const checkedCount = available.filter(p => matrix[col.role].has(p.key)).length;
                  return { all: checkedCount === available.length && available.length > 0, some: checkedCount > 0, none: checkedCount === 0, available };
                });

                return (
                  <div key={group.key}>
                    {/* Group header row */}
                    <div style={{ display: "grid", gridTemplateColumns: `1fr ${CELL_W}px ${CELL_W}px ${CELL_W}px`, background: "#F9FAFB", borderBottom: "1px solid #F3F4F6", borderTop: gi > 0 ? `2px solid ${BORDER_FOG}` : "none" }}>
                      <div style={{ padding: "8px 20px", display: "flex", alignItems: "center", gap: 9 }}>
                        <div style={{ width: 24, height: 24, borderRadius: 6, background: group.iconBg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                          <group.Icon size={13} style={{ color: group.iconColor }} />
                        </div>
                        <span style={{ fontSize: 11, fontWeight: 700, color: "#374151", textTransform: "uppercase", letterSpacing: "0.06em" }}>{group.labelAr}</span>
                        <span style={{ fontSize: 10, color: "#9CA3AF" }}>({group.permissions.length} صلاحيات)</span>
                      </div>

                      {/* firm_admin group col — always all */}
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", borderRight: `1px solid ${BORDER_FOG}` }}>
                        <Tooltip text="مدير المكتب لديه جميع الصلاحيات">
                          <div style={{ width: 20, height: 20, borderRadius: 5, background: "#7C3AED", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <div style={{ width: 7, height: 7, borderRadius: 1.5, background: "#fff" }} />
                          </div>
                        </Tooltip>
                      </div>

                      {/* Lawyer group col */}
                      {[{ role: "lawyer", idx: 0 }, { role: "secretary", idx: 1 }].map(({ role, idx }) => {
                        const gs = groupStates[idx];
                        return (
                          <div key={role} style={{ display: "flex", alignItems: "center", justifyContent: "center", borderRight: `1px solid ${BORDER_FOG}` }}>
                            <MatrixCheckbox
                              checked={gs.all}
                              indeterminate={gs.some && !gs.all}
                              onChange={() => dispatch({ type: "TOGGLE_GROUP", role, groupKey: group.key })}
                              disabled={gs.available.length === 0}
                            />
                          </div>
                        );
                      })}
                    </div>

                    {/* Permission rows */}
                    {group.permissions.map((perm, pi) => {
                      const isLast = pi === group.permissions.length - 1;
                      return (
                        <div key={perm.key} style={{ display: "grid", gridTemplateColumns: `1fr ${CELL_W}px ${CELL_W}px ${CELL_W}px`, borderBottom: isLast && isLastGroup ? "none" : `1px solid rgba(228,226,220,0.35)` }}>

                          {/* Permission label */}
                          <div style={{ padding: "11px 20px", display: "flex", alignItems: "flex-start", gap: 6, borderRight: perm.isDangerous ? "3px solid #FECACA" : "3px solid transparent" }}>
                            <div style={{ flex: 1 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                                <span style={{ fontSize: 13, fontWeight: 500, color: perm.isDangerous ? DANGER : "#111827" }}>{perm.labelAr}</span>
                                {perm.isDangerous && (
                                  <Tooltip text="صلاحية حساسة — تؤثر على حذف البيانات نهائياً">
                                    <AlertTriangle size={12} style={{ color: "#F87171", cursor: "help" }} />
                                  </Tooltip>
                                )}
                              </div>
                              <div style={{ fontSize: 11, color: "#9CA3AF", marginTop: 1 }}>{perm.description}</div>
                            </div>
                          </div>

                          {/* firm_admin — always checked, locked */}
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(243,240,255,0.4)", borderRight: `1px solid ${BORDER_FOG}` }}>
                            <Tooltip text="جميع الصلاحيات ممنوحة لمدير المكتب">
                              <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                <CheckCircle2 size={17} style={{ color: "#A78BFA" }} />
                              </span>
                            </Tooltip>
                          </div>

                          {/* Lawyer */}
                          {[
                            { role: "lawyer", bg: "rgba(239,246,255,0.5)", lockedBg: "rgba(243,244,246,0.5)" },
                            { role: "secretary", bg: "rgba(240,253,250,0.5)", lockedBg: "rgba(243,244,246,0.5)" },
                          ].map(({ role, bg, lockedBg }) => {
                            const unavailable = perm.unavailableFor.includes(role);
                            const checked = matrix[role].has(perm.key);
                            const changed = isChanged(role, perm.key);
                            return (
                              <div key={role} style={{ display: "flex", alignItems: "center", justifyContent: "center", background: unavailable ? lockedBg : (checked ? bg : "transparent"), borderRight: `1px solid ${BORDER_FOG}`, transition: "background 0.15s" }}>
                                {unavailable ? (
                                  <Tooltip text="غير متاح لهذا الدور">
                                    <span style={{ display: "flex", alignItems: "center", gap: 3, cursor: "not-allowed" }}>
                                      <span style={{ width: 16, height: 2, background: "#D1D5DB", borderRadius: 1 }} />
                                      <Lock size={11} style={{ color: "#D1D5DB" }} />
                                    </span>
                                  </Tooltip>
                                ) : (
                                  <MatrixCheckbox
                                    checked={checked}
                                    onChange={() => dispatch({ type: "TOGGLE_PERMISSION", role, permKey: perm.key })}
                                    isChanged={changed}
                                  />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}

          {/* Action row */}
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginTop: 20, flexWrap: "wrap", gap: 12 }}>
            <div>
              <Btn variant="ghost" icon={RotateCcw} onClick={() => setShowRestoreDialog(true)}>
                استعادة الإعدادات الافتراضية
              </Btn>
              <div style={{ fontSize: 11.5, color: "#9CA3AF", marginTop: 8, lineHeight: 1.6, maxWidth: 480 }}>
                <strong style={{ color: "#6B7280" }}>ملاحظة:</strong> تغيير الصلاحيات هنا يُحدّث الإعدادات الافتراضية للدعوات الجديدة فقط. لتعديل صلاحيات مستخدم موجود، انتقل إلى صفحة تفاصيل المستخدم.
              </div>
            </div>
            {isDirty && (
              <Btn icon={isSaving ? Loader2 : Save} onClick={handleSave} disabled={isSaving}>
                {isSaving ? "جاري الحفظ..." : "حفظ التغييرات"}
              </Btn>
            )}
          </div>
        </div>
      </div>

      {showRestoreDialog && (
        <RestoreDefaultsDialog onConfirm={handleRestore} onClose={() => setShowRestoreDialog(false)} />
      )}

      <ToastContainer toasts={toast.toasts} />
      <DevControls devState={devState} setDevState={setDevState} />
    </div>
  );
}

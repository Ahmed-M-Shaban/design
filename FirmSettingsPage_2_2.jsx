import { useState, useEffect, useRef, useCallback } from "react";
import {
  LayoutDashboard, Users, ScrollText, Briefcase, CalendarDays,
  CheckSquare, Wallet, Settings2, Bell, Search, LogOut,
  Building2, Image as ImageIcon, MessageCircle, ShieldCheck,
  ChevronDown, Lock, Upload, Trash2, Mail, KeyRound, Shield,
  Eye, EyeOff, AlertCircle, CheckCircle2, Loader2, X,
  Phone, Globe, Clock, Info,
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
  _id: "u_admin",
  firstName: "محمد",
  lastName: "السيد",
  email: "admin@alhaq.com",
  role: "firm_admin",
  tenant: { _id: "t1", firmNameAr: "مكتب الحق للمحاماة", firmName: "Al-Haq Law" },
};

const MOCK_FIRM = {
  _id: "t1",
  profile: {
    firmNameAr: "مكتب الحق للمحاماة والاستشارات",
    firmName: "Al-Haq Law Office",
    phone: "+201012345678",
    address: "١٥ شارع الجمهورية، المعادي، القاهرة",
    governorateId: "g1",
    governorate: { _id: "g1", nameAr: "القاهرة" },
    logoUrl: undefined,
  },
  settings: {
    language: "ar",
    timezone: "Africa/Cairo",
    currency: "EGP",
    whatsappEnabled: false,
    whatsappNumber: "",
    paymobEnabled: false,
  },
  slug: "al-haq-law",
  adminEmail: "admin@alhaq.com",
  subscriptionStatus: "active",
  subscriptionPlan: { nameAr: "الاحترافية" },
  subscriptionEnd: "2026-03-10",
};

const MOCK_GOVERNORATES = [
  { _id: "g1", nameAr: "القاهرة" },
  { _id: "g2", nameAr: "الجيزة" },
  { _id: "g3", nameAr: "الإسكندرية" },
  { _id: "g4", nameAr: "الدقهلية" },
  { _id: "g5", nameAr: "الشرقية" },
  { _id: "g6", nameAr: "المنيا" },
];

const TIMEZONES = [
  { value: "Africa/Cairo", label: "القاهرة (UTC+2)" },
  { value: "Asia/Riyadh", label: "الرياض (UTC+3)" },
  { value: "UTC", label: "UTC" },
];

const CURRENCIES = [
  { value: "EGP", label: "جنيه مصري (EGP)" },
  { value: "USD", label: "دولار أمريكي (USD)" },
  { value: "EUR", label: "يورو (EUR)" },
];

// ─────────────────────────────────────────────
// TOAST SYSTEM
// ─────────────────────────────────────────────
function useToast() {
  const [toasts, setToasts] = useState([]);
  const show = useCallback((type, title, description) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, type, title, description }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)),
      type === "success" ? 4000 : 6000);
  }, []);
  return { toasts, success: (t, d) => show("success", t, d), error: (t, d) => show("error", t, d) };
}

function ToastContainer({ toasts }) {
  return (
    <div style={{ position: "fixed", bottom: 18, right: 18, zIndex: 9999, display: "flex", flexDirection: "column", gap: 8, maxWidth: 320 }}>
      {toasts.map((t) => (
        <div key={t.id} style={{
          background: "#fff",
          border: `1px solid ${t.type === "success" ? "#BBF7D0" : "#FECACA"}`,
          borderRight: `3px solid ${t.type === "success" ? SUCCESS : DANGER}`,
          borderRadius: 8,
          padding: "10px 14px",
          boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
          display: "flex",
          alignItems: "flex-start",
          gap: 8,
        }}>
          {t.type === "success"
            ? <CheckCircle2 size={15} style={{ color: SUCCESS, flexShrink: 0, marginTop: 1 }} />
            : <AlertCircle size={15} style={{ color: DANGER, flexShrink: 0, marginTop: 1 }} />
          }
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
// MOCK RTK HOOKS
// ─────────────────────────────────────────────
function useGetFirmProfileQuery(simulateLoading) {
  const [state, setState] = useState({ data: undefined, isLoading: true, isError: false });
  useEffect(() => {
    setState({ data: undefined, isLoading: true, isError: false });
    if (simulateLoading) return;
    const t = setTimeout(() => setState({ data: MOCK_FIRM, isLoading: false, isError: false }), 1000);
    return () => clearTimeout(t);
  }, [simulateLoading]);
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
// NAV DATA
// ─────────────────────────────────────────────
const SIDEBAR_NAV = [
  { label: "الرئيسية", items: [{ Icon: LayoutDashboard, label: "لوحة التحكم" }] },
  { label: "إدارة القضايا", items: [
    { Icon: Users, label: "العملاء" },
    { Icon: ScrollText, label: "التوكيلات" },
    { Icon: Briefcase, label: "القضايا" },
    { Icon: CalendarDays, label: "الجلسات" },
  ]},
  { label: "التشغيل", items: [
    { Icon: CheckSquare, label: "المهام" },
    { Icon: Wallet, label: "المالية" },
  ]},
  { label: "الإعدادات", items: [{ Icon: Settings2, label: "إعدادات المكتب", active: true }] },
];

const SECTIONS = [
  { id: "info",    Icon: Building2,      label: "معلومات المكتب" },
  { id: "logo",    Icon: ImageIcon,      label: "الشعار والهوية" },
  { id: "general", Icon: Settings2,      label: "الإعدادات العامة" },
  { id: "comm",    Icon: MessageCircle,  label: "التواصل والإشعارات" },
  { id: "security",Icon: ShieldCheck,    label: "الأمان" },
];

// ─────────────────────────────────────────────
// PASSWORD STRENGTH
// ─────────────────────────────────────────────
function getPasswordStrength(pw) {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return score;
}

function PasswordStrengthMeter({ password }) {
  const strength = getPasswordStrength(password);
  const configs = [
    { label: "", color: "#E5E7EB" },
    { label: "ضعيفة", color: DANGER },
    { label: "مقبولة", color: "#D97706" },
    { label: "جيدة", color: "#2563EB" },
    { label: "قوية", color: SUCCESS },
  ];
  const cfg = configs[strength] ?? configs[0];
  if (!password) return null;
  return (
    <div style={{ marginTop: 6 }}>
      <div style={{ display: "flex", gap: 3, marginBottom: 4 }}>
        {[1, 2, 3, 4].map((i) => (
          <div key={i} style={{
            flex: 1, height: 3, borderRadius: 2,
            background: i <= strength ? cfg.color : "#E5E7EB",
            transition: "background 0.25s",
          }} />
        ))}
      </div>
      {cfg.label && <div style={{ fontSize: 10.5, color: cfg.color, fontWeight: 500 }}>{cfg.label}</div>}
    </div>
  );
}

// ─────────────────────────────────────────────
// SHARED UI PRIMITIVES
// ─────────────────────────────────────────────
function Label({ children, required }) {
  return (
    <label style={{ display: "block", fontSize: 11, fontWeight: 500, color: "#374151", marginBottom: 5 }}>
      {children}{required && <span style={{ color: DANGER, marginRight: 2 }}>*</span>}
    </label>
  );
}

function Input({ value, onChange, placeholder, dir, disabled, type = "text", style: sx }) {
  const [focused, setFocused] = useState(false);
  return (
    <input
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      dir={dir}
      disabled={disabled}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={{
        width: "100%",
        height: 38,
        padding: "0 10px",
        border: `1px solid ${focused ? BRAND_NAVY : BORDER_FOG}`,
        borderRadius: 7,
        fontSize: 13,
        fontFamily: "Cairo, sans-serif",
        background: disabled ? "#F9FAFB" : "#fff",
        color: disabled ? "#9CA3AF" : "#111827",
        outline: "none",
        boxShadow: focused ? `0 0 0 3px rgba(15,37,68,0.08)` : "none",
        transition: "border-color 0.15s, box-shadow 0.15s",
        ...sx,
      }}
    />
  );
}

function Select({ value, onChange, children, disabled }) {
  const [focused, setFocused] = useState(false);
  return (
    <select
      value={value}
      onChange={onChange}
      disabled={disabled}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={{
        width: "100%",
        height: 38,
        padding: "0 10px",
        border: `1px solid ${focused ? BRAND_NAVY : BORDER_FOG}`,
        borderRadius: 7,
        fontSize: 13,
        fontFamily: "Cairo, sans-serif",
        background: "#fff",
        color: "#111827",
        outline: "none",
        boxShadow: focused ? `0 0 0 3px rgba(15,37,68,0.08)` : "none",
        cursor: "pointer",
        appearance: "none",
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='none' viewBox='0 0 24 24'%3E%3Cpath stroke='%236B7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
        backgroundRepeat: "no-repeat",
        backgroundPosition: "left 10px center",
        paddingLeft: 28,
      }}
    >
      {children}
    </select>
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

function Switch({ checked, onChange, disabled }) {
  return (
    <button
      type="button"
      onClick={() => !disabled && onChange(!checked)}
      style={{
        width: 42,
        height: 24,
        borderRadius: 12,
        border: "none",
        background: checked ? SUCCESS : "#D1D5DB",
        position: "relative",
        cursor: disabled ? "not-allowed" : "pointer",
        transition: "background 0.2s",
        flexShrink: 0,
      }}
    >
      <div style={{
        position: "absolute",
        top: 3,
        right: checked ? 3 : undefined,
        left: checked ? undefined : 3,
        width: 18,
        height: 18,
        borderRadius: "50%",
        background: "#fff",
        transition: "left 0.2s, right 0.2s",
        boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
      }} />
    </button>
  );
}

function SectionCard({ children }) {
  return (
    <div style={{
      background: "#fff",
      border: `1px solid ${BORDER_FOG}`,
      borderRadius: 12,
      overflow: "hidden",
      boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
      marginBottom: 20,
    }}>
      {children}
    </div>
  );
}

function CardHeader({ title, subtitle }) {
  return (
    <div style={{ padding: "16px 20px", borderBottom: `1px solid #F3F4F6` }}>
      <div style={{ fontSize: 14, fontWeight: 600, color: BRAND_NAVY }}>{title}</div>
      {subtitle && <div style={{ fontSize: 12, color: "#6B7280", marginTop: 2 }}>{subtitle}</div>}
    </div>
  );
}

function CardFooter({ children }) {
  return (
    <div style={{ padding: "12px 20px", borderTop: `1px solid #F3F4F6`, display: "flex", justifyContent: "flex-start" }}>
      {children}
    </div>
  );
}

function Btn({ onClick, disabled, variant = "primary", children, icon: Icon, small }) {
  const [hovered, setHovered] = useState(false);
  const styles = {
    primary: {
      background: hovered && !disabled ? "#071829" : BRAND_NAVY,
      color: "#fff", border: "none",
    },
    ghost: {
      background: hovered && !disabled ? "#F3F4F6" : "transparent",
      color: "#374151", border: `1px solid ${BORDER_FOG}`,
    },
    danger: {
      background: hovered && !disabled ? "#991B1B" : DANGER,
      color: "#fff", border: "none",
    },
    "ghost-danger": {
      background: hovered && !disabled ? "#FEF2F2" : "transparent",
      color: DANGER, border: `1px solid #FECACA`,
    },
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        height: small ? 32 : 36,
        padding: small ? "0 10px" : "0 16px",
        borderRadius: 7,
        fontSize: small ? 11.5 : 13,
        fontWeight: 500,
        fontFamily: "Cairo, sans-serif",
        cursor: disabled ? "not-allowed" : "pointer",
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        opacity: disabled ? 0.55 : 1,
        transition: "all 0.13s",
        ...styles[variant],
      }}
    >
      {Icon && <Icon size={13} />}
      {children}
    </button>
  );
}

// ─────────────────────────────────────────────
// SKELETON
// ─────────────────────────────────────────────
function Sk({ w = "100%", h = 14, mb = 8, r = 6 }) {
  return (
    <div style={{
      width: w, height: h, background: "#EAECF0", borderRadius: r, marginBottom: mb,
      animation: "skP 1.5s ease-in-out infinite",
    }} />
  );
}

function SectionSkeleton() {
  return (
    <SectionCard>
      <div style={{ padding: 20 }}>
        <Sk w="38%" h={14} mb={18} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          {[1,2,3,4].map(i => <div key={i}><Sk w="45%" h={11} mb={6}/><Sk h={38}/></div>)}
        </div>
      </div>
    </SectionCard>
  );
}

// ─────────────────────────────────────────────
// SIDEBAR
// ─────────────────────────────────────────────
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
        {SIDEBAR_NAV.map((group) => (
          <div key={group.label} style={{ marginBottom: 6 }}>
            <div style={{ color: "rgba(255,255,255,0.28)", fontSize: 9.5, fontWeight: 600, letterSpacing: "0.09em", textTransform: "uppercase", padding: "8px 8px 4px" }}>{group.label}</div>
            {group.items.map((item) => (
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
          <div style={{ color: "#fff", fontSize: 12, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{MOCK_CURRENT_USER.firstName} {MOCK_CURRENT_USER.lastName}</div>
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
    <div style={{ height: 56, background: "#fff", borderBottom: `1px solid ${BORDER_FOG}`, display: "flex", alignItems: "center", paddingRight: 28, paddingLeft: 18, gap: 12, flexShrink: 0 }}>
      <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
        <span style={{ color: "#9CA3AF", cursor: "pointer" }}>الرئيسية</span>
        <span style={{ color: "#C4C9D4" }}>‹</span>
        <span style={{ color: BRAND_NAVY, fontWeight: 500 }}>إعدادات المكتب</span>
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
// SECTION NAV
// ─────────────────────────────────────────────
function SettingsSectionNav({ activeSection, onSelect, dirtyMap }) {
  return (
    <div style={{ width: 200, minWidth: 200, background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 12, padding: 8, alignSelf: "flex-start", position: "sticky", top: 0 }}>
      {SECTIONS.map((s) => {
        const active = activeSection === s.id;
        const dirty = dirtyMap[s.id];
        return (
          <button
            key={s.id}
            onClick={() => onSelect(s.id)}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              gap: 9,
              padding: "9px 11px",
              borderRadius: 8,
              border: "none",
              background: active ? `rgba(15,37,68,0.06)` : "transparent",
              cursor: "pointer",
              marginBottom: 2,
              textAlign: "right",
              fontFamily: "Cairo, sans-serif",
            }}
          >
            <s.Icon size={14} style={{ color: active ? BRAND_NAVY : "#9CA3AF", flexShrink: 0 }} />
            <span style={{ flex: 1, fontSize: 12.5, fontWeight: active ? 600 : 400, color: active ? BRAND_NAVY : "#4B5563" }}>{s.label}</span>
            {dirty && (
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#F59E0B", flexShrink: 0 }} title="تغييرات غير محفوظة" />
            )}
          </button>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────
// SECTION 1: FIRM INFO
// ─────────────────────────────────────────────
function FirmInfoSection({ firm, onSave, isSaving, onDirty }) {
  const [form, setForm] = useState({
    firmNameAr: firm.profile.firmNameAr,
    firmName: firm.profile.firmName,
    phone: firm.profile.phone,
    address: firm.profile.address,
    governorateId: firm.profile.governorateId,
  });
  const [errors, setErrors] = useState({});

  const setField = (k, v) => {
    setForm((p) => ({ ...p, [k]: v }));
    onDirty("info");
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const validate = () => {
    const errs = {};
    if (form.firmNameAr.length < 3) errs.firmNameAr = "الاسم العربي مطلوب (٣ أحرف على الأقل)";
    if (form.firmName.length < 2) errs.firmName = "الاسم الإنجليزي مطلوب";
    if (!/^\+20[0-9]{10}$/.test(form.phone)) errs.phone = "مثال: +201012345678";
    if (!form.governorateId) errs.governorateId = "يرجى اختيار المحافظة";
    return errs;
  };

  const handleSave = async () => {
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    await onSave(form);
  };

  return (
    <SectionCard>
      <CardHeader title="بيانات مكتب المحاماة" subtitle="المعلومات الرسمية الظاهرة للموكلين والمحاكم" />
      <div style={{ padding: 20 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          <div>
            <Label required>الاسم العربي للمكتب</Label>
            <Input value={form.firmNameAr} onChange={(e) => setField("firmNameAr", e.target.value)} placeholder="مكتب ... للمحاماة" />
            <FieldError msg={errors.firmNameAr} />
          </div>
          <div>
            <Label required>الاسم الإنجليزي</Label>
            <Input value={form.firmName} onChange={(e) => setField("firmName", e.target.value)} placeholder="Law Office Name" dir="ltr" />
            <FieldError msg={errors.firmName} />
          </div>
          <div>
            <Label required>رقم الهاتف</Label>
            <div style={{ position: "relative" }}>
              <Phone size={13} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", color: "#9CA3AF" }} />
              <Input value={form.phone} onChange={(e) => setField("phone", e.target.value)} placeholder="+201012345678" dir="ltr" style={{ paddingRight: 30 }} />
            </div>
            <FieldError msg={errors.phone} />
          </div>
          <div>
            <Label required>المحافظة</Label>
            <Select value={form.governorateId} onChange={(e) => setField("governorateId", e.target.value)}>
              <option value="">اختر المحافظة</option>
              {MOCK_GOVERNORATES.map((g) => (
                <option key={g._id} value={g._id}>{g.nameAr}</option>
              ))}
            </Select>
            <FieldError msg={errors.governorateId} />
          </div>
          <div style={{ gridColumn: "1 / -1" }}>
            <Label>العنوان التفصيلي</Label>
            <textarea
              value={form.address}
              onChange={(e) => setField("address", e.target.value)}
              placeholder="الشارع، الحي، المدينة"
              rows={2}
              style={{
                width: "100%",
                padding: "8px 10px",
                border: `1px solid ${BORDER_FOG}`,
                borderRadius: 7,
                fontSize: 13,
                fontFamily: "Cairo, sans-serif",
                color: "#111827",
                resize: "vertical",
                outline: "none",
                boxSizing: "border-box",
              }}
            />
          </div>
        </div>

        {/* Read-only row */}
        <div style={{ background: "#F9FAFB", border: `1px solid ${BORDER_FOG}`, borderRadius: 8, padding: "12px 14px", marginTop: 16 }}>
          <div style={{ fontSize: 11, color: "#6B7280", marginBottom: 10, display: "flex", alignItems: "center", gap: 5 }}>
            <Lock size={11} style={{ color: "#9CA3AF" }} />
            البيانات التالية لا يمكن تعديلها من هنا
          </div>
          <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
            <div>
              <div style={{ fontSize: 10.5, color: "#9CA3AF", marginBottom: 3 }}>المعرف</div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <code style={{ fontFamily: "monospace", fontSize: 12, background: "#E5E7EB", padding: "2px 8px", borderRadius: 4, color: "#374151" }}>{firm.slug}</code>
                <div style={{ position: "relative", display: "inline-block" }}>
                  <Info size={12} style={{ color: "#9CA3AF", cursor: "help" }} title="تواصل مع الدعم لتغيير المعرف" />
                </div>
              </div>
            </div>
            <div>
              <div style={{ fontSize: 10.5, color: "#9CA3AF", marginBottom: 3 }}>البريد الإلكتروني للمسؤول</div>
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <span style={{ fontSize: 12.5, color: "#374151", fontFamily: "monospace" }}>{firm.adminEmail}</span>
                <Lock size={11} style={{ color: "#9CA3AF" }} />
              </div>
            </div>
          </div>
        </div>
      </div>
      <CardFooter>
        <Btn onClick={handleSave} disabled={isSaving}>
          {isSaving ? <><Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} />جاري الحفظ...</> : "حفظ بيانات المكتب"}
        </Btn>
      </CardFooter>
    </SectionCard>
  );
}

// ─────────────────────────────────────────────
// SECTION 2: LOGO UPLOAD
// ─────────────────────────────────────────────
function SidebarLogoPreview({ firmNameAr, hasLogo }) {
  return (
    <div style={{ background: BRAND_NAVY, borderRadius: 8, padding: "10px 12px", width: 140 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
        <div style={{ width: 26, height: 26, borderRadius: 5, background: hasLogo ? ACCENT_GOLD : "rgba(201,168,76,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: hasLogo ? "#fff" : ACCENT_GOLD, flexShrink: 0 }}>
          {hasLogo ? "✓" : firmNameAr[0]}
        </div>
        <div style={{ overflow: "hidden" }}>
          <div style={{ color: "#fff", fontSize: 9, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{firmNameAr}</div>
          <div style={{ color: "rgba(255,255,255,0.38)", fontSize: 8 }}>Al-Haq Law</div>
        </div>
      </div>
    </div>
  );
}

function LogoUploadSection({ hasLogo, onToggleLogo, onDirty }) {
  const [dragOver, setDragOver] = useState(false);

  return (
    <SectionCard>
      <CardHeader title="شعار المكتب" subtitle="يظهر في الشريط الجانبي والمستندات الرسمية" />
      <div style={{ padding: 20 }}>
        {/* Upload area */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); onToggleLogo(true); onDirty("logo"); }}
          style={{
            border: `2px dashed ${dragOver ? BRAND_NAVY : (hasLogo ? "#BBF7D0" : BORDER_FOG)}`,
            borderRadius: 12,
            padding: "28px 20px",
            textAlign: "center",
            background: dragOver ? "rgba(15,37,68,0.02)" : (hasLogo ? "rgba(26,127,90,0.03)" : "#FAFAFA"),
            transition: "all 0.15s",
            marginBottom: 20,
          }}
        >
          {hasLogo ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
              <div style={{ width: 80, height: 80, borderRadius: 12, background: "linear-gradient(135deg, #0F2544, #1D4ED8)", display: "flex", alignItems: "center", justifyContent: "center", color: ACCENT_GOLD, fontSize: 28, fontWeight: 700 }}>ح</div>
              <div style={{ fontSize: 13, color: "#374151", fontWeight: 500 }}>مكتب الحق للمحاماة</div>
              <div style={{ fontSize: 11, color: "#9CA3AF" }}>logo.png · 48 كيلوبايت</div>
              <div style={{ display: "flex", gap: 8 }}>
                <Btn variant="ghost" small onClick={() => { onToggleLogo(true); onDirty("logo"); }} icon={Upload}>تغيير الشعار</Btn>
                <Btn variant="ghost-danger" small onClick={() => { onToggleLogo(false); onDirty("logo"); }} icon={Trash2}>حذف</Btn>
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <div style={{ width: 52, height: 52, borderRadius: "50%", background: "#F3F4F6", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 4 }}>
                <Upload size={22} style={{ color: "#9CA3AF" }} />
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 500, color: "#374151" }}>اسحب وأفلت صورة الشعار هنا</div>
              <div style={{ fontSize: 12, color: "#9CA3AF" }}>أو</div>
              <button
                onClick={() => { onToggleLogo(true); onDirty("logo"); }}
                style={{ fontSize: 12.5, color: "#1D4ED8", background: "none", border: "none", cursor: "pointer", textDecoration: "underline", fontFamily: "Cairo, sans-serif" }}
              >
                تصفح الملفات
              </button>
              <div style={{ fontSize: 11, color: "#C4C9D4", marginTop: 4 }}>PNG أو JPG · الحد الأقصى: 2 ميجابايت · مقاس مثالي: 200×200</div>
            </div>
          )}
        </div>

        {/* Preview */}
        <div>
          <div style={{ fontSize: 11.5, fontWeight: 500, color: "#6B7280", marginBottom: 10 }}>معاينة في الشريط الجانبي</div>
          <SidebarLogoPreview firmNameAr="مكتب الحق للمحاماة" hasLogo={hasLogo} />
        </div>
      </div>
      <CardFooter>
        <Btn disabled={!hasLogo} onClick={() => {}}>حفظ الشعار</Btn>
      </CardFooter>
    </SectionCard>
  );
}

// ─────────────────────────────────────────────
// SECTION 3: GENERAL SETTINGS
// ─────────────────────────────────────────────
function GeneralSettingsSection({ firm, onSave, isSaving, onDirty }) {
  const [form, setForm] = useState({
    language: firm.settings.language,
    timezone: firm.settings.timezone,
    currency: firm.settings.currency,
  });

  const setField = (k, v) => { setForm((p) => ({ ...p, [k]: v })); onDirty("general"); };

  return (
    <SectionCard>
      <CardHeader title="الإعدادات الإقليمية" subtitle="اللغة والتوقيت والعملة الافتراضية" />
      <div style={{ padding: 20 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14 }}>
          <div>
            <Label>اللغة الافتراضية</Label>
            <div style={{ position: "relative" }}>
              <Globe size={13} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", color: "#9CA3AF", zIndex: 1 }} />
              <Select value={form.language} onChange={(e) => setField("language", e.target.value)}>
                <option value="ar">عربي</option>
                <option value="en">English</option>
              </Select>
            </div>
          </div>
          <div>
            <Label>المنطقة الزمنية</Label>
            <div style={{ position: "relative" }}>
              <Clock size={13} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", color: "#9CA3AF", zIndex: 1 }} />
              <Select value={form.timezone} onChange={(e) => setField("timezone", e.target.value)}>
                {TIMEZONES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </Select>
            </div>
          </div>
          <div>
            <Label>العملة</Label>
            <Select value={form.currency} onChange={(e) => setField("currency", e.target.value)}>
              {CURRENCIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </Select>
          </div>
        </div>
      </div>
      <CardFooter>
        <Btn onClick={() => onSave(form)} disabled={isSaving}>
          {isSaving ? <><Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} />جاري الحفظ...</> : "حفظ الإعدادات"}
        </Btn>
      </CardFooter>
    </SectionCard>
  );
}

// ─────────────────────────────────────────────
// SECTION 4: COMMUNICATION
// ─────────────────────────────────────────────
function CommunicationSection({ firm, onSave, isSaving, onDirty, initWa, initPaymob }) {
  const [whatsappEnabled, setWhatsappEnabled] = useState(initWa);
  const [whatsappNumber, setWhatsappNumber] = useState(firm.settings.whatsappNumber);
  const [paymobEnabled, setPaymobEnabled] = useState(initPaymob);
  const [waError, setWaError] = useState("");
  const [testLoading, setTestLoading] = useState(false);

  const handleWaToggle = (v) => { setWhatsappEnabled(v); onDirty("comm"); };
  const handlePaymobToggle = (v) => { setPaymobEnabled(v); onDirty("comm"); };

  const handleTest = () => {
    setTestLoading(true);
    setTimeout(() => { setTestLoading(false); }, 1500);
  };

  const handleSave = async () => {
    if (whatsappEnabled && whatsappNumber.length < 9) { setWaError("رقم واتساب مطلوب عند تفعيل الإشعارات"); return; }
    setWaError("");
    await onSave({ whatsappEnabled, whatsappNumber, paymobEnabled });
  };

  return (
    <SectionCard>
      <CardHeader title="إعدادات التواصل" subtitle="تكامل واتساب وبوابات الدفع" />
      <div style={{ padding: 20 }}>

        {/* WhatsApp */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 14px", background: "#F9FAFB", borderRadius: 8, border: `1px solid ${BORDER_FOG}` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 34, height: 34, borderRadius: 8, background: "#DCF8C6", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <MessageCircle size={16} style={{ color: "#25D366" }} />
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#111827" }}>إشعارات واتساب</div>
                <div style={{ fontSize: 11, color: "#6B7280" }}>إرسال تنبيهات الجلسات والمدفوعات</div>
              </div>
            </div>
            <Switch checked={whatsappEnabled} onChange={handleWaToggle} />
          </div>

          {whatsappEnabled && (
            <div style={{ marginTop: 10, padding: "14px", border: `1px solid ${BORDER_FOG}`, borderRadius: 8, background: "#fff" }}>
              <Label required>رقم الأعمال على واتساب</Label>
              <Input
                value={whatsappNumber}
                onChange={(e) => { setWhatsappNumber(e.target.value); setWaError(""); onDirty("comm"); }}
                placeholder="+201012345678"
                dir="ltr"
              />
              {waError && <FieldError msg={waError} />}
              <div style={{ background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: 7, padding: "9px 12px", marginTop: 10, fontSize: 11.5, color: "#166534", display: "flex", alignItems: "flex-start", gap: 6 }}>
                <Info size={13} style={{ flexShrink: 0, marginTop: 1 }} />
                سيتم إرسال إشعارات الجلسات والمدفوعات تلقائياً لهذا الرقم
              </div>
              <div style={{ marginTop: 10 }}>
                <Btn variant="ghost" small onClick={handleTest} disabled={testLoading} icon={testLoading ? Loader2 : MessageCircle}>
                  {testLoading ? "جاري الإرسال..." : "اختبار الإرسال"}
                </Btn>
              </div>
            </div>
          )}
        </div>

        {/* Paymob */}
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 14px", background: "#F9FAFB", borderRadius: 8, border: `1px solid ${BORDER_FOG}` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 34, height: 34, borderRadius: 8, background: "#EEF2FF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 800, color: "#3730A3" }}>PM</div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#111827" }}>بوابة بايموب للدفع</div>
                <div style={{ fontSize: 11, color: "#6B7280" }}>استقبال المدفوعات الإلكترونية</div>
              </div>
            </div>
            <Switch checked={paymobEnabled} onChange={handlePaymobToggle} />
          </div>

          {paymobEnabled && (
            <div style={{ marginTop: 10, padding: "14px", border: `1px solid ${BORDER_FOG}`, borderRadius: 8, background: "#fff" }}>
              <div style={{ background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 7, padding: "9px 12px", fontSize: 11.5, color: "#1E40AF", display: "flex", alignItems: "flex-start", gap: 6, marginBottom: 10 }}>
                <Info size={13} style={{ flexShrink: 0, marginTop: 1 }} />
                للربط مع بايموب، يرجى التواصل مع مدير النظام لتفعيل مفتاح API الخاص بمكتبك
              </div>
              <Btn variant="ghost" small icon={Mail}>تواصل مع الدعم</Btn>
            </div>
          )}
        </div>
      </div>
      <CardFooter>
        <Btn onClick={handleSave} disabled={isSaving}>
          {isSaving ? <><Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} />جاري الحفظ...</> : "حفظ إعدادات التواصل"}
        </Btn>
      </CardFooter>
    </SectionCard>
  );
}

// ─────────────────────────────────────────────
// CHANGE PASSWORD DIALOG
// ─────────────────────────────────────────────
function ChangePasswordDialog({ onClose, toast }) {
  const [form, setForm] = useState({ current: "", newPw: "", confirm: "" });
  const [show, setShow] = useState({ current: false, newPw: false, confirm: false });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const setF = (k, v) => { setForm((p) => ({ ...p, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })); };

  const handleSave = async () => {
    const errs = {};
    if (!form.current) errs.current = "كلمة المرور الحالية مطلوبة";
    if (form.newPw.length < 8) errs.newPw = "كلمة المرور يجب أن تكون ٨ أحرف على الأقل";
    if (form.newPw !== form.confirm) errs.confirm = "كلمتا المرور غير متطابقتين";
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      toast.success("تم تغيير كلمة المرور بنجاح");
      onClose();
    }, 1200);
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center" }} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div style={{ background: "#fff", borderRadius: 14, width: 420, maxWidth: "90vw", boxShadow: "0 20px 60px rgba(0,0,0,0.2)", overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: `1px solid ${BORDER_FOG}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontSize: 15, fontWeight: 600, color: BRAND_NAVY }}>تغيير كلمة المرور</div>
          <button onClick={onClose} style={{ width: 28, height: 28, borderRadius: 6, border: "none", background: "#F3F4F6", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><X size={14} /></button>
        </div>
        <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
          {[
            { key: "current", label: "كلمة المرور الحالية", showKey: "current" },
            { key: "newPw", label: "كلمة المرور الجديدة", showKey: "newPw" },
            { key: "confirm", label: "تأكيد كلمة المرور الجديدة", showKey: "confirm" },
          ].map(({ key, label, showKey }) => (
            <div key={key}>
              <Label required>{label}</Label>
              <div style={{ position: "relative" }}>
                <Input
                  type={show[showKey] ? "text" : "password"}
                  value={form[key]}
                  onChange={(e) => setF(key, e.target.value)}
                  placeholder="••••••••"
                  style={{ paddingLeft: 36 }}
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => ({ ...s, [showKey]: !s[showKey] }))}
                  style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}
                >
                  {show[showKey] ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              {key === "newPw" && <PasswordStrengthMeter password={form.newPw} />}
              {errors[key] && <FieldError msg={errors[key]} />}
            </div>
          ))}
        </div>
        <div style={{ padding: "12px 20px", borderTop: `1px solid ${BORDER_FOG}`, display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <Btn variant="ghost" onClick={onClose}>إلغاء</Btn>
          <Btn onClick={handleSave} disabled={saving}>
            {saving ? <><Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} />جاري الحفظ...</> : "تغيير كلمة المرور"}
          </Btn>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// SECTION 5: SECURITY
// ─────────────────────────────────────────────
function SecuritySection({ toast }) {
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);

  return (
    <>
      <SectionCard>
        <CardHeader title="أمان حسابك" subtitle="كلمة المرور والمصادقة الثنائية والجلسات النشطة" />
        <div style={{ padding: 20 }}>

          {/* Info rows */}
          <div style={{ background: "#F9FAFB", border: `1px solid ${BORDER_FOG}`, borderRadius: 8, padding: 14, marginBottom: 16 }}>
            {[
              {
                label: "آخر تسجيل دخول",
                value: (
                  <span>
                    <span style={{ fontFamily: "monospace", fontSize: 12 }}>13/04/2025 — 09:14 ص</span>
                    <code style={{ fontFamily: "monospace", fontSize: 11, background: "#E5E7EB", padding: "1px 6px", borderRadius: 4, color: "#6B7280", marginRight: 8 }}>197.42.x.x</code>
                  </span>
                )
              },
              {
                label: "الجلسات النشطة",
                value: (
                  <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ fontSize: 12.5 }}>جلسة واحدة نشطة</span>
                    <span style={{ fontSize: 11.5, color: DANGER, textDecoration: "underline", cursor: "pointer" }}>إنهاء جميع الجلسات الأخرى</span>
                  </span>
                )
              },
            ].map((row, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: i === 0 ? `1px solid ${BORDER_FOG}` : "none" }}>
                <span style={{ fontSize: 12, color: "#6B7280", fontWeight: 500 }}>{row.label}</span>
                <div style={{ fontSize: 12.5, color: "#374151" }}>{row.value}</div>
              </div>
            ))}
          </div>

          {/* Action buttons */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <button
              onClick={() => setShowPasswordDialog(true)}
              style={{ display: "flex", alignItems: "center", gap: 8, padding: "11px 14px", background: "#F9FAFB", border: `1px solid ${BORDER_FOG}`, borderRadius: 8, cursor: "pointer", fontFamily: "Cairo, sans-serif" }}
            >
              <KeyRound size={15} style={{ color: BRAND_NAVY }} />
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 12.5, fontWeight: 500, color: "#111827" }}>تغيير كلمة المرور</div>
                <div style={{ fontSize: 11, color: "#9CA3AF" }}>آخر تغيير: منذ ٣ أشهر</div>
              </div>
            </button>
            <button
              style={{ display: "flex", alignItems: "center", gap: 8, padding: "11px 14px", background: "#F9FAFB", border: `1px solid ${BORDER_FOG}`, borderRadius: 8, cursor: "pointer", fontFamily: "Cairo, sans-serif" }}
            >
              <Shield size={15} style={{ color: "#7C3AED" }} />
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 12.5, fontWeight: 500, color: "#111827" }}>إعداد المصادقة الثنائية</div>
                <div style={{ fontSize: 11, color: "#9CA3AF" }}>غير مفعّلة حالياً</div>
              </div>
            </button>
          </div>
        </div>
      </SectionCard>

      {showPasswordDialog && (
        <ChangePasswordDialog onClose={() => setShowPasswordDialog(false)} toast={toast} />
      )}
    </>
  );
}

// ─────────────────────────────────────────────
// DEV CONTROLS
// ─────────────────────────────────────────────
function DevControls({ devState, setDevState }) {
  const [open, setOpen] = useState(true);
  return (
    <div style={{ position: "fixed", bottom: 18, left: 18, zIndex: 1000, background: "#1E293B", color: "#E2E8F0", borderRadius: 10, padding: open ? "12px 14px" : "8px 12px", fontSize: 12, minWidth: open ? 210 : "auto", boxShadow: "0 4px 20px rgba(0,0,0,0.35)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", marginBottom: open ? 10 : 0 }} onClick={() => setOpen((o) => !o)}>
        <span style={{ fontSize: 10.5, fontWeight: 700, color: "#94A3B8", letterSpacing: "0.06em", textTransform: "uppercase" }}>Dev Controls</span>
        <span style={{ color: "#64748B", fontSize: 14 }}>{open ? "−" : "+"}</span>
      </div>
      {open && (
        <>
          {[
            { key: "simulateLoading", label: "Simulate Loading" },
            { key: "simulateSaveError", label: "Simulate Save Error" },
            { key: "hasLogo", label: "Has Logo" },
          ].map((ctrl) => (
            <label key={ctrl.key} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7, cursor: "pointer" }}>
              <input type="checkbox" checked={devState[ctrl.key]} onChange={(e) => setDevState((p) => ({ ...p, [ctrl.key]: e.target.checked }))} style={{ accentColor: "#3B82F6" }} />
              <span style={{ fontSize: 11.5 }}>{ctrl.label}</span>
            </label>
          ))}
          <div style={{ marginTop: 8, paddingTop: 8, borderTop: "1px solid rgba(255,255,255,0.08)", fontSize: 10.5, color: "#94A3B8", marginBottom: 6, fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase" }}>Initial Toggles</div>
          {[
            { key: "initWa", label: "WhatsApp On" },
            { key: "initPaymob", label: "Paymob On" },
          ].map((ctrl) => (
            <label key={ctrl.key} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7, cursor: "pointer" }}>
              <input type="checkbox" checked={devState[ctrl.key]} onChange={(e) => setDevState((p) => ({ ...p, [ctrl.key]: e.target.checked }))} style={{ accentColor: "#3B82F6" }} />
              <span style={{ fontSize: 11.5 }}>{ctrl.label}</span>
            </label>
          ))}
        </>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// PAGE
// ─────────────────────────────────────────────
export default function FirmSettingsPage() {
  const [devState, setDevState] = useState({
    simulateLoading: false,
    simulateSaveError: false,
    hasLogo: false,
    initWa: false,
    initPaymob: false,
  });

  const [activeSection, setActiveSection] = useState("info");
  const [dirtyMap, setDirtyMap] = useState({});
  const [savingSection, setSavingSection] = useState(null);
  const [hasLogo, setHasLogo] = useState(devState.hasLogo);

  const { data, isLoading } = useGetFirmProfileQuery(devState.simulateLoading);
  const [saveProfile] = useMutation(devState.simulateSaveError);
  const [saveSettings] = useMutation(devState.simulateSaveError);
  const toast = useToast();

  useEffect(() => { setHasLogo(devState.hasLogo); }, [devState.hasLogo]);

  const markDirty = (sectionId) => setDirtyMap((p) => ({ ...p, [sectionId]: true }));
  const markClean = (sectionId) => setDirtyMap((p) => ({ ...p, [sectionId]: false }));

  const handleSave = async (sectionId, payload) => {
    setSavingSection(sectionId);
    try {
      await saveProfile(payload).unwrap();
      toast.success("تم الحفظ بنجاح", "تم تحديث بيانات المكتب");
      markClean(sectionId);
    } catch (error) {
      toast.error("فشل الحفظ", error?.data?.message ?? "حدث خطأ غير متوقع");
    } finally {
      setSavingSection(null);
    }
  };

  const firm = data ?? MOCK_FIRM;

  const sectionComponents = {
    info: (
      <FirmInfoSection
        firm={firm}
        onSave={(p) => handleSave("info", p)}
        isSaving={savingSection === "info"}
        onDirty={markDirty}
      />
    ),
    logo: (
      <LogoUploadSection
        hasLogo={hasLogo}
        onToggleLogo={(v) => { setHasLogo(v); markDirty("logo"); }}
        onDirty={markDirty}
      />
    ),
    general: (
      <GeneralSettingsSection
        firm={firm}
        onSave={(p) => handleSave("general", p)}
        isSaving={savingSection === "general"}
        onDirty={markDirty}
      />
    ),
    comm: (
      <CommunicationSection
        firm={firm}
        onSave={(p) => handleSave("comm", p)}
        isSaving={savingSection === "comm"}
        onDirty={markDirty}
        initWa={devState.initWa}
        initPaymob={devState.initPaymob}
      />
    ),
    security: <SecuritySection toast={toast} />,
  };

  return (
    <div dir="rtl" style={{ fontFamily: "'Cairo', 'Noto Sans Arabic', system-ui, sans-serif", display: "flex", minHeight: "100vh", background: PAGE_BG, fontSize: 14 }}>
      <style>{`
        @keyframes skP { 0%,100%{opacity:1} 50%{opacity:0.45} }
        @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-thumb { background: #D1D5DB; border-radius: 3px; }
      `}</style>

      <Sidebar />

      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <TopBar />

        <div style={{ flex: 1, overflowY: "auto", padding: "26px 28px 48px" }}>
          {/* Page header */}
          <div style={{ marginBottom: 24 }}>
            <h1 style={{ fontSize: 22, fontWeight: 700, color: BRAND_NAVY, margin: 0 }}>إعدادات المكتب</h1>
            <p style={{ fontSize: 13, color: "#6B7280", margin: "4px 0 0" }}>إدارة معلومات مكتبك والإعدادات العامة</p>
          </div>

          {/* Two-column layout */}
          <div style={{ display: "flex", gap: 20, alignItems: "flex-start" }}>
            {/* Nav */}
            <SettingsSectionNav
              activeSection={activeSection}
              onSelect={setActiveSection}
              dirtyMap={dirtyMap}
            />

            {/* Content */}
            <div style={{ flex: 1, minWidth: 0 }}>
              {isLoading ? (
                <>
                  <SectionSkeleton />
                  <SectionSkeleton />
                </>
              ) : (
                sectionComponents[activeSection]
              )}
            </div>
          </div>
        </div>
      </div>

      <ToastContainer toasts={toast.toasts} />
      <DevControls devState={devState} setDevState={setDevState} />
    </div>
  );
}

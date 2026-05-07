import { useState, useEffect, useCallback } from "react";
import {
  LayoutDashboard, Users, ScrollText, Briefcase, CalendarDays,
  CheckSquare, Wallet, Settings2, Bell, Search, LogOut,
  ChevronDown, CheckCircle2, AlertTriangle, Download, HardDrive,
  Loader2, AlertCircle, Mail, Phone, TrendingUp, Infinity,
  Star, Zap, Building2, Crown,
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
const MOCK_SUBSCRIPTION_BASE = {
  status: "active",
  plan: {
    planId: "plan_2", planName: "Professional", planNameAr: "الاحترافية",
    monthlyPrice: 699, annualPrice: 6990, billingCycle: "annual",
    maxUsers: 10, maxActiveCases: 150, maxStorageMb: 2048,
    features: ["كل ميزات الأساسية", "إدارة مالية متقدمة", "إشعارات واتساب", "تقارير مفصلة", "دعم ذو أولوية"],
  },
  subscriptionStart: "2024-03-10",
  subscriptionEnd: "2026-03-10",
  daysRemaining: 344,
  autoRenew: true,
  paymobEnabled: false,
};

const MOCK_USAGE = { currentUsers: 6, currentActiveCases: 47, storageUsedMb: 412 };

const MOCK_BILLING_HISTORY = [
  { _id: "b1", invoiceNumber: "INV-2025-0142", date: "2025-03-10", description: "تجديد خطة الاحترافية — سنوي",          amount: 6990, status: "paid",    receiptUrl: "#" },
  { _id: "b2", invoiceNumber: "INV-2024-0087", date: "2024-09-10", description: "خطة الاحترافية — نصف سنوي",           amount: 3495, status: "paid",    receiptUrl: "#" },
  { _id: "b3", invoiceNumber: "INV-2024-0031", date: "2024-03-10", description: "خطة الاحترافية — ٦ أشهر",             amount: 3495, status: "paid",    receiptUrl: "#" },
  { _id: "b4", invoiceNumber: "INV-2023-0158", date: "2023-09-10", description: "ترقية من الأساسية إلى الاحترافية",    amount: 2400, status: "paid",    receiptUrl: "#" },
  { _id: "b5", invoiceNumber: "INV-2023-0041", date: "2023-03-10", description: "خطة الأساسية — سنوي",                 amount: 2990, status: "paid",    receiptUrl: "#" },
];

const MOCK_AVAILABLE_PLANS = [
  { _id: "plan_1", name: "Basic",        nameAr: "الأساسية",    monthlyPrice: 299,  annualPrice: 2990,  maxUsers: 3,  maxActiveCases: 30,  maxStorageMb: 512,  features: ["إدارة القضايا الأساسية", "إدارة العملاء", "تقويم الجلسات"], isCurrentPlan: false },
  { _id: "plan_2", name: "Professional", nameAr: "الاحترافية",  monthlyPrice: 699,  annualPrice: 6990,  maxUsers: 10, maxActiveCases: 150, maxStorageMb: 2048, features: ["كل ميزات الأساسية", "إدارة مالية متقدمة", "إشعارات واتساب", "تقارير مفصلة"], isCurrentPlan: true },
  { _id: "plan_3", name: "Enterprise",   nameAr: "المؤسسية",    monthlyPrice: 1499, annualPrice: 14990, maxUsers: -1, maxActiveCases: -1,  maxStorageMb: 10240, features: ["مستخدمون غير محدودون", "قضايا غير محدودة", "تخزين 10 جيجابايت", "دعم بايموب", "مدير حساب مخصص"], isCurrentPlan: false },
];

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
function formatCurrency(n) {
  return new Intl.NumberFormat("ar-EG", { style: "currency", currency: "EGP", maximumFractionDigits: 0 }).format(n);
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString("ar-EG", { day: "2-digit", month: "long", year: "numeric" });
}

function formatMb(mb) {
  if (mb >= 1024) return `${(mb / 1024).toFixed(1)} جيجابايت`;
  return `${mb} ميجابايت`;
}

function getStatusConfig(status) {
  const map = {
    active:    { label: "نشط",    bg: "#D1FAE5", color: "#065F46", stripe: "#22C55E" },
    trial:     { label: "تجريبي", bg: "#FEF3C7", color: "#92400E", stripe: "#F59E0B" },
    past_due:  { label: "متأخر",  bg: "#FFEDD5", color: "#9A3412", stripe: "#F97316" },
    suspended: { label: "موقوف",  bg: "#FEE2E2", color: "#991B1B", stripe: "#EF4444" },
    cancelled: { label: "ملغي",   bg: "#F3F4F6", color: "#374151", stripe: "#9CA3AF" },
  };
  return map[status] ?? map.active;
}

function getBarColor(ratio) {
  if (ratio >= 0.9) return DANGER;
  if (ratio >= 0.7) return "#D97706";
  return SUCCESS;
}

function getRingColor(days) {
  if (days < 30) return DANGER;
  if (days < 90) return "#D97706";
  return SUCCESS;
}

function getBillingStatusConfig(status) {
  const map = {
    paid:     { label: "مدفوعة",  bg: "#D1FAE5", color: "#065F46" },
    pending:  { label: "معلقة",   bg: "#FEF3C7", color: "#92400E" },
    failed:   { label: "فشلت",    bg: "#FEE2E2", color: "#991B1B" },
    refunded: { label: "مُستردّة", bg: "#EDE9FE", color: "#5B21B6" },
  };
  return map[status] ?? map.pending;
}

// ─────────────────────────────────────────────
// MOCK RTK HOOKS
// ─────────────────────────────────────────────
function useGetSubscriptionQuery(simulateLoading) {
  const [state, setState] = useState({ data: undefined, isLoading: true });
  useEffect(() => {
    setState({ data: undefined, isLoading: true });
    if (simulateLoading) return;
    const t = setTimeout(() => setState({ data: { subscription: MOCK_SUBSCRIPTION_BASE, usage: MOCK_USAGE, plans: MOCK_AVAILABLE_PLANS }, isLoading: false }), 900);
    return () => clearTimeout(t);
  }, [simulateLoading]);
  return state;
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
    ghost:   { background: hov && !disabled ? "#F3F4F6" : "transparent", color: "#374151", border: `1px solid ${BORDER_FOG}` },
    gold:    { background: hov && !disabled ? "#B8942E" : ACCENT_GOLD, color: "#fff", border: "none" },
    danger:  { background: hov && !disabled ? "#991B1B" : DANGER, color: "#fff", border: "none" },
    orange:  { background: hov && !disabled ? "#9A3412" : "#EA580C", color: "#fff", border: "none" },
  };
  return (
    <button onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)} onClick={onClick} disabled={disabled}
      style={{ height: small ? 30 : 36, padding: small ? "0 10px" : "0 16px", borderRadius: 7, fontSize: small ? 11.5 : 13, fontWeight: 500, fontFamily: "Cairo, sans-serif", cursor: disabled ? "not-allowed" : "pointer", display: "inline-flex", alignItems: "center", gap: 6, opacity: disabled ? 0.5 : 1, transition: "all 0.13s", ...styles[variant] }}>
      {Icon && <Icon size={small ? 12 : 13} />}{children}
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

function TopBar() {
  return (
    <div style={{ height: 56, background: "#fff", borderBottom: `1px solid ${BORDER_FOG}`, display: "flex", alignItems: "center", paddingRight: 28, paddingLeft: 18, gap: 12, flexShrink: 0 }}>
      <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
        <span style={{ color: "#9CA3AF" }}>الرئيسية</span><span style={{ color: "#C4C9D4" }}>‹</span>
        <span style={{ color: "#9CA3AF" }}>إعدادات المكتب</span><span style={{ color: "#C4C9D4" }}>‹</span>
        <span style={{ color: BRAND_NAVY, fontWeight: 500 }}>الاشتراك والفوترة</span>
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
    <div>
      <div style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 12, padding: 24, marginBottom: 18 }}>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 24 }}>
          <div><Sk w="40%" h={22} mb={14} /><Sk w="65%" h={16} mb={12} /><Sk w="50%" h={14} /></div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}><Sk w={100} h={100} r={999} mb={0} /><Sk w="60%" h={14} /></div>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14, marginBottom: 18 }}>
        {[1,2,3].map(i => <div key={i} style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 10, padding: 18 }}><Sk w="55%" h={11} mb={12} /><Sk w="70%" h={22} mb={12} /><Sk h={8} mb={0} r={4} /></div>)}
      </div>
      <div style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 12, padding: 20, marginBottom: 18 }}>
        <Sk w="35%" h={16} mb={16} />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14 }}>
          {[1,2,3].map(i => <div key={i} style={{ border: `1px solid ${BORDER_FOG}`, borderRadius: 10, padding: 16 }}><Sk h={16} mb={10} /><Sk w="55%" h={22} mb={10} />{[1,2,3].map(j => <Sk key={j} h={11} mb={5} />)}</div>)}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// STATUS BANNER
// ─────────────────────────────────────────────
function SubscriptionStatusBanner({ status, daysRemaining, trialEndsAt }) {
  if (status === "active") return null;
  const configs = {
    trial: {
      bg: "#FFFBEB", border: "#FCD34D", iconColor: "#D97706",
      text: `أنت في فترة التجربة المجانية — تنتهي خلال ${daysRemaining} يوم`,
      btn: { label: "ترقية الخطة الآن", variant: "gold" },
    },
    past_due: {
      bg: "#FFF7ED", border: "#FED7AA", iconColor: "#EA580C",
      text: "⚠️ فاتورتك متأخرة — يرجى تسوية المستحقات لتجنب تعليق الخدمة",
      btn: { label: "تسوية الفاتورة الآن", variant: "orange" },
    },
    suspended: {
      bg: "#FEF2F2", border: "#FECACA", iconColor: DANGER,
      text: "تم تعليق خدمتك — تواصل مع فريق الدعم الفني لإعادة التفعيل",
      btn: { label: "تواصل مع الدعم", variant: "danger" },
    },
  };
  const cfg = configs[status];
  if (!cfg) return null;
  return (
    <div style={{ background: cfg.bg, border: `1px solid ${cfg.border}`, borderRadius: 10, padding: "12px 18px", marginBottom: 16, display: "flex", alignItems: "center", gap: 12 }}>
      <AlertTriangle size={18} style={{ color: cfg.iconColor, flexShrink: 0 }} />
      <span style={{ flex: 1, fontSize: 13, color: "#1F2937", fontWeight: 500 }}>{cfg.text}</span>
      <Btn variant={cfg.btn.variant} small>{cfg.btn.label}</Btn>
    </div>
  );
}

// ─────────────────────────────────────────────
// DAYS REMAINING RING
// ─────────────────────────────────────────────
function DaysRemainingRing({ days, totalDays = 365 }) {
  const ratio = Math.min(days / totalDays, 1);
  const r = 44;
  const circ = 2 * Math.PI * r;
  const dash = circ * ratio;
  const color = getRingColor(days);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
      <div style={{ position: "relative", width: 110, height: 110 }}>
        <svg width="110" height="110" viewBox="0 0 110 110" style={{ transform: "rotate(-90deg)" }}>
          <circle cx="55" cy="55" r={r} fill="none" stroke="#F3F4F6" strokeWidth="9" />
          <circle cx="55" cy="55" r={r} fill="none" stroke={color} strokeWidth="9"
            strokeDasharray={`${dash} ${circ - dash}`} strokeLinecap="round"
            style={{ transition: "stroke-dasharray 0.5s ease" }} />
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <span style={{ fontSize: 26, fontWeight: 800, color, fontFamily: "monospace", lineHeight: 1 }}>{days}</span>
        </div>
      </div>
      <span style={{ fontSize: 12, color: "#6B7280", fontWeight: 500 }}>يوم متبقٍ</span>
    </div>
  );
}

// ─────────────────────────────────────────────
// CURRENT PLAN HERO
// ─────────────────────────────────────────────
function CurrentPlanHeroCard({ subscription, usage, status }) {
  const st = getStatusConfig(status);

  return (
    <div style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 12, overflow: "hidden", marginBottom: 18, boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
      {/* Status stripe */}
      <div style={{ height: 5, background: st.stripe }} />

      <div style={{ padding: "20px 24px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 32 }}>
          {/* LEFT: plan info */}
          <div>
            {/* Badges */}
            <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
              <span style={{ background: st.bg, color: st.color, fontSize: 11, fontWeight: 700, padding: "2px 10px", borderRadius: 999 }}>{st.label}</span>
              <span style={{ background: "#E0E7FF", color: "#3730A3", fontSize: 11, fontWeight: 600, padding: "2px 10px", borderRadius: 999 }}>
                {subscription.plan.billingCycle === "annual" ? "سنوي" : "شهري"}
              </span>
            </div>

            {/* Plan name */}
            <div style={{ fontSize: 24, fontWeight: 800, color: BRAND_NAVY, marginBottom: 4 }}>
              {subscription.plan.planName} — {subscription.plan.planNameAr}
            </div>

            {/* Price */}
            <div style={{ marginBottom: 14 }}>
              <span style={{ fontSize: 28, fontWeight: 700, color: BRAND_NAVY, fontFamily: "monospace" }}>
                {formatCurrency(Math.round(subscription.plan.annualPrice / 12))}
              </span>
              <span style={{ fontSize: 13, color: "#6B7280", marginRight: 4 }}>/شهر</span>
              <span style={{ fontSize: 12, color: "#9CA3AF", marginRight: 8 }}>
                ({formatCurrency(subscription.plan.annualPrice)} سنوياً)
              </span>
            </div>

            {/* Dates */}
            <div style={{ display: "flex", gap: 24, marginBottom: 14, flexWrap: "wrap" }}>
              {[
                { label: "بدء الاشتراك", value: formatDate(subscription.subscriptionStart) },
                { label: "انتهاء الاشتراك", value: formatDate(subscription.subscriptionEnd), warn: subscription.daysRemaining < 30 },
              ].map(d => (
                <div key={d.label}>
                  <div style={{ fontSize: 10.5, color: "#9CA3AF", marginBottom: 2 }}>{d.label}</div>
                  <div style={{ fontFamily: "monospace", fontSize: 13, fontWeight: 600, color: d.warn ? "#D97706" : "#374151" }}>{d.value}</div>
                </div>
              ))}
            </div>

            {/* Auto-renew */}
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
              <div style={{ width: 32, height: 18, borderRadius: 9, background: subscription.autoRenew ? SUCCESS : "#D1D5DB", position: "relative" }}>
                <div style={{ position: "absolute", top: 2, [subscription.autoRenew ? "right" : "left"]: 2, width: 14, height: 14, borderRadius: "50%", background: "#fff", boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }} />
              </div>
              <span style={{ fontSize: 12.5, color: "#374151" }}>
                التجديد التلقائي — <strong>{subscription.autoRenew ? "مفعّل" : "موقوف"}</strong>
              </span>
            </div>

            {/* Features */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "4px 16px" }}>
              {subscription.plan.features.map(f => (
                <div key={f} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <CheckCircle2 size={13} style={{ color: SUCCESS, flexShrink: 0 }} />
                  <span style={{ fontSize: 12, color: "#374151" }}>{f}</span>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT: days ring + actions */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, paddingRight: 32, borderRight: `1px solid ${BORDER_FOG}`, minWidth: 140 }}>
            <DaysRemainingRing days={subscription.daysRemaining} />
            <div style={{ display: "flex", flexDirection: "column", gap: 8, width: "100%" }}>
              {status === "active" && <Btn variant="ghost" small>تجديد مبكر</Btn>}
              {(status === "trial" || status === "active") && <Btn variant="gold" small>ترقية الخطة</Btn>}
              {status === "past_due" && <Btn variant="orange" small>تسوية الفاتورة</Btn>}
              {status === "suspended" && <Btn variant="danger" small disabled>الخدمة موقوفة</Btn>}
            </div>
          </div>
        </div>

        {/* Paymob disabled banner */}
        {!subscription.paymobEnabled && (
          <div style={{ marginTop: 16, background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 8, padding: "8px 14px", display: "flex", alignItems: "center", gap: 8 }}>
            <AlertCircle size={13} style={{ color: "#1D4ED8", flexShrink: 0 }} />
            <span style={{ fontSize: 12, color: "#1E40AF" }}>الدفع الإلكتروني غير مفعّل — تواصل مع مسؤول النظام لتفعيله</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// USAGE METER CARD
// ─────────────────────────────────────────────
function UsageMeterCard({ label, current, max, Icon, iconBg, iconColor, isSuspended, showUpgrade }) {
  const unlimited = max === -1;
  const ratio = unlimited ? 0 : Math.min(current / max, 1);
  const barColor = unlimited ? SUCCESS : getBarColor(ratio);
  const atLimit = !unlimited && ratio >= 1;

  return (
    <div style={{ background: "#fff", border: `1px solid ${atLimit ? "#FECACA" : BORDER_FOG}`, borderRadius: 10, padding: "16px 18px", boxShadow: "0 1px 3px rgba(0,0,0,0.04)", opacity: isSuspended ? 0.55 : 1 }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 500, color: "#6B7280", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 8 }}>{label}</div>
          <div style={{ fontSize: 26, fontWeight: 700, color: BRAND_NAVY, fontFamily: "monospace", lineHeight: 1 }}>
            {unlimited ? <Infinity size={22} style={{ color: SUCCESS }} /> : current.toLocaleString("ar-EG")}
          </div>
          <div style={{ fontSize: 12, color: "#6B7280", marginTop: 3 }}>
            {unlimited ? "غير محدود" : `من ${max.toLocaleString("ar-EG")} ${label === "التخزين المستخدم" ? "" : ""}`}
          </div>
        </div>
        <div style={{ width: 36, height: 36, borderRadius: 8, background: iconBg, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon size={16} style={{ color: iconColor }} />
        </div>
      </div>

      {/* Progress bar */}
      <div style={{ height: 6, borderRadius: 3, background: "#F3F4F6", overflow: "hidden", marginBottom: atLimit ? 8 : 0 }}>
        {!unlimited && (
          <div style={{ width: `${ratio * 100}%`, height: "100%", background: barColor, borderRadius: 3, transition: "width 0.4s ease" }} />
        )}
        {unlimited && (
          <div style={{ width: "100%", height: "100%", background: SUCCESS, borderRadius: 3 }} />
        )}
      </div>

      {atLimit && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <AlertTriangle size={11} style={{ color: DANGER }} />
            <span style={{ fontSize: 10.5, color: DANGER, fontWeight: 500 }}>وصلت للحد الأقصى</span>
          </div>
          <button style={{ fontSize: 11, color: ACCENT_GOLD, background: "none", border: "none", cursor: "pointer", fontFamily: "Cairo, sans-serif", fontWeight: 600 }}>ترقية</button>
        </div>
      )}

      {!atLimit && !unlimited && (
        <div style={{ fontSize: 10.5, color: "#9CA3AF", marginTop: 6 }}>
          {Math.round(ratio * 100)}% مستخدم
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// PLAN CARD (upgrade section)
// ─────────────────────────────────────────────
function PlanCard({ plan, billingCycle, currentPlanId }) {
  const price = billingCycle === "annual" ? plan.annualPrice : plan.monthlyPrice * 12;
  const monthlyDisplay = billingCycle === "annual"
    ? Math.round(plan.annualPrice / 12)
    : plan.monthlyPrice;

  const isCurrent = plan.isCurrentPlan;
  const PLAN_IDX = { plan_1: 0, plan_2: 1, plan_3: 2 };
  const currentIdx = PLAN_IDX[currentPlanId] ?? 1;
  const thisIdx = PLAN_IDX[plan._id] ?? 0;
  const isUpgrade = thisIdx > currentIdx;
  const isDowngrade = thisIdx < currentIdx;

  const planIcons = { plan_1: Star, plan_2: Zap, plan_3: Crown };
  const PlanIcon = planIcons[plan._id] ?? Star;
  const planColors = {
    plan_1: { border: "#E5E7EB", bg: "#fff",    iconBg: "#F3F4F6", iconColor: "#6B7280" },
    plan_2: { border: BRAND_NAVY, bg: "rgba(15,37,68,0.02)", iconBg: "#DBEAFE", iconColor: "#1D4ED8" },
    plan_3: { border: ACCENT_GOLD, bg: "rgba(201,168,76,0.03)", iconBg: "#FEF3C7", iconColor: "#D97706" },
  };
  const colors = planColors[plan._id] ?? planColors.plan_1;

  return (
    <div style={{ border: `2px solid ${isCurrent ? BRAND_NAVY : colors.border}`, borderRadius: 12, background: colors.bg, padding: "18px 16px", position: "relative", transition: "all 0.15s" }}>
      {/* Badge */}
      {isCurrent && (
        <div style={{ position: "absolute", top: -10, right: 14, background: BRAND_NAVY, color: "#fff", fontSize: 10, fontWeight: 700, padding: "2px 10px", borderRadius: 999 }}>خطتك الحالية</div>
      )}
      {isUpgrade && !isCurrent && (
        <div style={{ position: "absolute", top: -10, right: 14, background: "#D1FAE5", color: "#065F46", fontSize: 10, fontWeight: 700, padding: "2px 10px", borderRadius: 999 }}>ترقية</div>
      )}

      {/* Icon + Name */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
        <div style={{ width: 36, height: 36, borderRadius: 8, background: colors.iconBg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <PlanIcon size={17} style={{ color: colors.iconColor }} />
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: "#111827" }}>{plan.nameAr}</div>
          <div style={{ fontSize: 11, color: "#9CA3AF" }}>{plan.name}</div>
        </div>
      </div>

      {/* Price */}
      <div style={{ marginBottom: 14 }}>
        <span style={{ fontSize: 24, fontWeight: 800, color: BRAND_NAVY, fontFamily: "monospace" }}>
          {formatCurrency(monthlyDisplay)}
        </span>
        <span style={{ fontSize: 12, color: "#6B7280", marginRight: 3 }}>/شهر</span>
        {billingCycle === "annual" && (
          <div style={{ fontSize: 11, color: "#9CA3AF", marginTop: 2 }}>{formatCurrency(price)} سنوياً</div>
        )}
      </div>

      {/* Limits */}
      <div style={{ background: "#F9FAFB", borderRadius: 7, padding: "8px 10px", marginBottom: 12 }}>
        {[
          { label: "مستخدمون", value: plan.maxUsers === -1 ? "∞" : plan.maxUsers },
          { label: "قضايا", value: plan.maxActiveCases === -1 ? "∞" : plan.maxActiveCases },
          { label: "تخزين", value: formatMb(plan.maxStorageMb) },
        ].map(l => (
          <div key={l.label} style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: "#374151", marginBottom: 3 }}>
            <span style={{ color: "#6B7280" }}>{l.label}</span>
            <span style={{ fontWeight: 600 }}>{l.value}</span>
          </div>
        ))}
      </div>

      {/* Features */}
      <div style={{ marginBottom: 14 }}>
        {plan.features.slice(0, 3).map(f => (
          <div key={f} style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 4 }}>
            <CheckCircle2 size={12} style={{ color: SUCCESS, flexShrink: 0 }} />
            <span style={{ fontSize: 11.5, color: "#374151" }}>{f}</span>
          </div>
        ))}
      </div>

      {/* CTA */}
      {!isCurrent && (
        <button style={{ width: "100%", padding: "8px", borderRadius: 7, border: `1px solid ${isUpgrade ? BRAND_NAVY : BORDER_FOG}`, background: isUpgrade ? BRAND_NAVY : "transparent", color: isUpgrade ? "#fff" : "#6B7280", fontSize: 12.5, fontWeight: 500, cursor: "pointer", fontFamily: "Cairo, sans-serif" }}>
          {isUpgrade ? "الترقية لهذه الخطة" : "التحويل لهذه الخطة"}
        </button>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// BILLING HISTORY TABLE
// ─────────────────────────────────────────────
function BillingHistoryTable({ history, onExport }) {
  const TH = ({ children, right }) => (
    <th style={{ padding: "10px 16px", fontSize: 10.5, fontWeight: 600, color: "#6B7280", textTransform: "uppercase", letterSpacing: "0.05em", textAlign: right ? "right" : "right", background: "#FAFAFA", borderBottom: `1px solid ${BORDER_FOG}` }}>{children}</th>
  );

  return (
    <div style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 12, overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
      <div style={{ padding: "14px 20px", borderBottom: `1px solid ${BORDER_FOG}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: BRAND_NAVY }}>سجل الفواتير</div>
        <Btn variant="ghost" icon={Download} small onClick={onExport}>تصدير الكل</Btn>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr><TH>رقم الفاتورة</TH><TH>التاريخ</TH><TH>الوصف</TH><TH>المبلغ</TH><TH>الحالة</TH><TH>إجراءات</TH></tr>
        </thead>
        <tbody>
          {history.map(entry => {
            const st = getBillingStatusConfig(entry.status);
            return (
              <tr key={entry._id} style={{ borderTop: "1px solid rgba(228,226,220,0.4)" }}>
                <td style={{ padding: "12px 16px" }}>
                  <code style={{ fontFamily: "monospace", fontSize: 12, background: "#F3F4F6", padding: "2px 8px", borderRadius: 4, color: "#374151" }}>{entry.invoiceNumber}</code>
                </td>
                <td style={{ padding: "12px 16px", fontFamily: "monospace", fontSize: 12.5, color: "#6B7280" }}>
                  {new Date(entry.date).toLocaleDateString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" })}
                </td>
                <td style={{ padding: "12px 16px", fontSize: 13, color: "#374151", maxWidth: 240 }}>
                  <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{entry.description}</div>
                </td>
                <td style={{ padding: "12px 16px", fontFamily: "monospace", fontSize: 13, fontWeight: 600, color: BRAND_NAVY }}>
                  {formatCurrency(entry.amount)}
                </td>
                <td style={{ padding: "12px 16px" }}>
                  <span style={{ background: st.bg, color: st.color, fontSize: 11, fontWeight: 600, padding: "2px 9px", borderRadius: 999 }}>{st.label}</span>
                </td>
                <td style={{ padding: "12px 16px" }}>
                  <button disabled={!entry.receiptUrl}
                    style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 10px", borderRadius: 6, border: `1px solid ${BORDER_FOG}`, background: "#fff", color: "#374151", fontSize: 11.5, cursor: entry.receiptUrl ? "pointer" : "not-allowed", opacity: entry.receiptUrl ? 1 : 0.4, fontFamily: "Cairo, sans-serif" }}>
                    <Download size={11} />تحميل الإيصال
                  </button>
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
          {[
            { key: "simulateLoading",    label: "Simulate Loading" },
            { key: "simulateAtUserLimit",label: "At User Limit" },
            { key: "simulateAtCasesLimit",label: "At Cases Limit" },
          ].map(ctrl => (
            <label key={ctrl.key} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7, cursor: "pointer" }}>
              <input type="checkbox" checked={devState[ctrl.key]} onChange={e => setDevState(p => ({ ...p, [ctrl.key]: e.target.checked }))} style={{ accentColor: "#3B82F6" }} />
              <span style={{ fontSize: 11.5 }}>{ctrl.label}</span>
            </label>
          ))}
          <div style={{ marginTop: 8, paddingTop: 8, borderTop: "1px solid rgba(255,255,255,0.08)", fontSize: 10.5, color: "#94A3B8", marginBottom: 6, fontWeight: 600, textTransform: "uppercase" }}>Subscription Status</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 8 }}>
            {["active","trial","past_due","suspended"].map(s => (
              <button key={s} onClick={() => setDevState(p => ({ ...p, subscriptionStatus: s }))}
                style={{ padding: "2px 8px", borderRadius: 4, border: "none", background: devState.subscriptionStatus === s ? "#3B82F6" : "rgba(255,255,255,0.08)", color: "#fff", fontSize: 10.5, cursor: "pointer", fontFamily: "Cairo, sans-serif" }}>
                {s}
              </button>
            ))}
          </div>
          <div style={{ fontSize: 10.5, color: "#94A3B8", marginBottom: 5, fontWeight: 600, textTransform: "uppercase" }}>Billing Cycle</div>
          <div style={{ display: "flex", gap: 4 }}>
            {[{ k: "monthly", l: "شهري" }, { k: "annual", l: "سنوي" }].map(c => (
              <button key={c.k} onClick={() => setDevState(p => ({ ...p, billingCycle: c.k }))}
                style={{ padding: "2px 10px", borderRadius: 4, border: "none", background: devState.billingCycle === c.k ? "#3B82F6" : "rgba(255,255,255,0.08)", color: "#fff", fontSize: 11, cursor: "pointer", fontFamily: "Cairo, sans-serif" }}>
                {c.l}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────
export default function BillingPage() {
  const [devState, setDevState] = useState({
    simulateLoading: false, simulateAtUserLimit: false, simulateAtCasesLimit: false,
    subscriptionStatus: "active", billingCycle: "annual",
  });

  const [planBillingCycle, setPlanBillingCycle] = useState("annual");
  const toast = useToast();

  const { data, isLoading } = useGetSubscriptionQuery(devState.simulateLoading);

  const subscription = {
    ...MOCK_SUBSCRIPTION_BASE,
    status: devState.subscriptionStatus,
    plan: { ...MOCK_SUBSCRIPTION_BASE.plan, billingCycle: devState.billingCycle },
    daysRemaining: devState.subscriptionStatus === "trial" ? 12 : devState.subscriptionStatus === "past_due" ? 0 : 344,
  };

  const usage = {
    currentUsers: devState.simulateAtUserLimit ? subscription.plan.maxUsers : MOCK_USAGE.currentUsers,
    currentActiveCases: devState.simulateAtCasesLimit ? subscription.plan.maxActiveCases : MOCK_USAGE.currentActiveCases,
    storageUsedMb: MOCK_USAGE.storageUsedMb,
  };

  const isSuspended = devState.subscriptionStatus === "suspended";

  const handleExport = () => {
    toast.success("جاري تحضير ملف التصدير", "سيتم تنزيل الملف خلال ثوانٍ");
  };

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
        <TopBar />

        <div style={{ flex: 1, overflowY: "auto", padding: "24px 28px 48px" }}>
          {/* Page header */}
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 20 }}>
            <div>
              <h1 style={{ fontSize: 22, fontWeight: 700, color: BRAND_NAVY, margin: 0 }}>الاشتراك والفوترة</h1>
              <p style={{ fontSize: 13, color: "#6B7280", margin: "4px 0 0" }}>إدارة خطة اشتراكك ومتابعة استخدامك</p>
            </div>
            {(devState.subscriptionStatus === "trial" || devState.subscriptionStatus === "active") && (
              <Btn variant="gold">ترقية الخطة</Btn>
            )}
          </div>

          {isLoading ? <PageSkeleton /> : (
            <>
              {/* Status banner */}
              <SubscriptionStatusBanner status={subscription.status} daysRemaining={subscription.daysRemaining} />

              {/* Section 1: Current plan hero */}
              <CurrentPlanHeroCard subscription={subscription} usage={usage} status={subscription.status} />

              {/* Section 2: Usage meters */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14, marginBottom: 22 }}>
                <UsageMeterCard
                  label="المستخدمون"
                  current={usage.currentUsers}
                  max={subscription.plan.maxUsers}
                  Icon={Users}
                  iconBg="#DBEAFE" iconColor="#1D4ED8"
                  isSuspended={isSuspended}
                />
                <UsageMeterCard
                  label="القضايا النشطة"
                  current={usage.currentActiveCases}
                  max={subscription.plan.maxActiveCases}
                  Icon={Briefcase}
                  iconBg="rgba(15,37,68,0.08)" iconColor={BRAND_NAVY}
                  isSuspended={isSuspended}
                />
                <UsageMeterCard
                  label="التخزين المستخدم"
                  current={usage.storageUsedMb}
                  max={subscription.plan.maxStorageMb}
                  Icon={HardDrive}
                  iconBg="#EDE9FE" iconColor="#7C3AED"
                  isSuspended={isSuspended}
                />
              </div>

              {/* Section 3: Upgrade plans */}
              <div style={{ background: "#fff", border: `1px solid ${BORDER_FOG}`, borderRadius: 12, padding: "20px 22px", marginBottom: 22, boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 600, color: BRAND_NAVY }}>استكشف الخطط المتاحة</div>
                    <div style={{ fontSize: 12, color: "#6B7280", marginTop: 2 }}>اختر الخطة التي تناسب احتياجات مكتبك</div>
                  </div>
                  {/* Billing cycle toggle */}
                  <div style={{ display: "flex", background: "#F3F4F6", borderRadius: 8, padding: 3, gap: 2 }}>
                    {[{ k: "monthly", l: "شهري" }, { k: "annual", l: "سنوي (وفّر 17%)" }].map(c => (
                      <button key={c.k} onClick={() => setPlanBillingCycle(c.k)}
                        style={{ padding: "5px 12px", borderRadius: 6, border: "none", background: planBillingCycle === c.k ? "#fff" : "transparent", color: planBillingCycle === c.k ? BRAND_NAVY : "#6B7280", fontSize: 12, fontWeight: planBillingCycle === c.k ? 600 : 400, cursor: "pointer", fontFamily: "Cairo, sans-serif", boxShadow: planBillingCycle === c.k ? "0 1px 3px rgba(0,0,0,0.1)" : "none", transition: "all 0.15s" }}>
                        {c.l}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14, marginBottom: 16 }}>
                  {MOCK_AVAILABLE_PLANS.map(plan => (
                    <PlanCard key={plan._id} plan={plan} billingCycle={planBillingCycle} currentPlanId={subscription.plan.planId} />
                  ))}
                </div>

                {/* Contact CTA */}
                <div style={{ background: "#F9FAFB", border: `1px solid ${BORDER_FOG}`, borderRadius: 9, padding: "14px 18px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "#111827" }}>للترقية أو تغيير خطتك</div>
                    <div style={{ fontSize: 12, color: "#6B7280", marginTop: 2 }}>تواصل مع فريق الدعم وسنساعدك في الانتقال</div>
                  </div>
                  <div style={{ display: "flex", gap: 10 }}>
                    <Btn variant="ghost" small icon={Mail}>البريد الإلكتروني</Btn>
                    <Btn variant="ghost" small icon={Phone}>الهاتف</Btn>
                  </div>
                </div>
              </div>

              {/* Section 4: Billing history */}
              <BillingHistoryTable history={MOCK_BILLING_HISTORY} onExport={handleExport} />
            </>
          )}
        </div>
      </div>

      <ToastContainer toasts={toast.toasts} />
      <DevControls devState={devState} setDevState={setDevState} />
    </div>
  );
}

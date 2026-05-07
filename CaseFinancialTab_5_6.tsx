"use client";

import React, { useState } from "react";
import {
  LayoutDashboard, Users, ScrollText, Briefcase, CalendarDays,
  CheckSquare, Wallet, Settings2, Bell, Search, LogOut,
  CheckCircle2, AlertCircle, Receipt, ArrowUp, ArrowDown,
  CornerDownLeft, Download, Pencil, Trash2, Loader2, Plus,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Cell,
  ResponsiveContainer, PieChart, Pie,
} from "recharts";

// ─── TYPES ─────────────────────────────────────────────────────────────────────

export type CaseStatus    = "active" | "adjourned" | "closed" | "won" | "lost" | "settled" | "archived";
export type LitigationDegree = "جزئي" | "ابتدائي" | "استئناف" | "نقض";
export type PaymentType   = "fee" | "payment_received" | "expense" | "refund";
export type PaymentMethod = "cash" | "bank_transfer" | "paymob" | "check";

export interface IUserRef { _id: string; firstName: string; lastName: string; }
export interface IClientRef { _id: string; fullNameAr: string; clientType: "individual" | "company"; phone: string; }
export interface ICourtRef  { _id: string; nameAr: string; courtType: string; }

export interface ICase {
  _id: string; tenant: string; internalFileNumber: string;
  litigationDegree: LitigationDegree; court: ICourtRef;
  caseSubject: string; caseType?: string; status: CaseStatus;
  client: IClientRef; responsibleLawyer: IUserRef; assignedLawyers: IUserRef[];
  totalFees: number; totalPaid: number; totalExpenses: number;
  documents: { name: string; url: string; uploadedBy: IUserRef; uploadedAt: string; }[];
  createdBy: IUserRef; createdAt: string; updatedAt: string;
}

export interface ICasePayment {
  _id: string; type: PaymentType; amount: number; currency: string;
  description: string; paymentMethod: PaymentMethod; paymentDate: string;
  paymobOrderId?: string | null; invoiceNumber?: string | null;
  receiptUrl?: string | null; recordedBy: IUserRef;
}

type PaymentFilterType = "all" | PaymentType;

// ─── MOCK DATA ──────────────────────────────────────────────────────────────────

const MOCK_LAWYERS: IUserRef[] = [
  { _id: "u1", firstName: "محمد",  lastName: "السيد" },
  { _id: "u2", firstName: "رامي",  lastName: "حسن"   },
];

const ACTIVE_CASE: ICase = {
  _id: "c1", tenant: "t1", internalFileNumber: "MLF-2025-047",
  litigationDegree: "ابتدائي", court: { _id: "ct3", nameAr: "محكمة القاهرة التجارية", courtType: "تجاري" },
  caseSubject: "نزاع تجاري على عقد توريد", caseType: "تجاري", status: "active",
  client: { _id: "cl2", fullNameAr: "شركة النيل للتجارة والتصدير", clientType: "company", phone: "+20222345678" },
  responsibleLawyer: MOCK_LAWYERS[0]!, assignedLawyers: [MOCK_LAWYERS[0]!, MOCK_LAWYERS[1]!],
  totalFees: 15000, totalPaid: 8000, totalExpenses: 1200,
  documents: [], createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-01-08", updatedAt: "2025-03-15",
};

const INITIAL_PAYMENTS: ICasePayment[] = [
  { _id: "pay1", type: "fee",              amount: 15000, currency: "EGP", description: "أتعاب المحاكمة — الدرجة الابتدائية",    paymentMethod: "cash",          paymentDate: "2025-01-08", invoiceNumber: null,            receiptUrl: null,  recordedBy: MOCK_LAWYERS[0]! },
  { _id: "pay2", type: "payment_received", amount: 8000,  currency: "EGP", description: "دفعة أولى من الأتعاب",                  paymentMethod: "bank_transfer", paymentDate: "2025-01-20", invoiceNumber: "INV-2025-0041", receiptUrl: "#",   recordedBy: MOCK_LAWYERS[0]! },
  { _id: "pay3", type: "expense",          amount: 800,   currency: "EGP", description: "رسوم دمغة وقيد المحكمة",                paymentMethod: "cash",          paymentDate: "2025-01-09", invoiceNumber: null,            receiptUrl: null,  recordedBy: MOCK_LAWYERS[1]! },
  { _id: "pay4", type: "expense",          amount: 400,   currency: "EGP", description: "رسوم الإعلان القضائي",                  paymentMethod: "cash",          paymentDate: "2025-01-25", invoiceNumber: null,            receiptUrl: null,  recordedBy: MOCK_LAWYERS[1]! },
];

// ─── HELPERS ───────────────────────────────────────────────────────────────────

function formatCurrency(n: number) {
  return new Intl.NumberFormat("ar-EG", { style: "currency", currency: "EGP", maximumFractionDigits: 0 }).format(n);
}
function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" });
}
function shortDate(iso: string) {
  const d = new Date(iso);
  return `${d.getDate()}/${d.getMonth() + 1}`;
}

// ─── PAYMENT CONFIG ────────────────────────────────────────────────────────────

function getPaymentConfig(t: PaymentType) {
  const m: Record<PaymentType, { label: string; cls: string; color: string }> = {
    fee:              { label: "أتعاب",       cls: "bg-blue-100 text-blue-800",    color: "#0F2544" },
    payment_received: { label: "دفعة مستلمة", cls: "bg-green-100 text-green-800",  color: "#1A7F5A" },
    expense:          { label: "مصروف",       cls: "bg-orange-100 text-orange-800", color: "#B45309" },
    refund:           { label: "استرداد",     cls: "bg-purple-100 text-purple-800", color: "#7C3AED" },
  };
  return m[t];
}

function getMethodConfig(m: PaymentMethod) {
  const map: Record<PaymentMethod, { label: string; cls: string }> = {
    cash:          { label: "نقداً",       cls: "bg-neutral-100 text-neutral-600" },
    bank_transfer: { label: "تحويل بنكي",  cls: "bg-blue-100 text-blue-700"      },
    check:         { label: "شيك",         cls: "bg-amber-100 text-amber-700"     },
    paymob:        { label: "بايموب",      cls: "bg-orange-100 text-orange-700"   },
  };
  return map[m];
}

// ─── MOCK RTK HOOKS ────────────────────────────────────────────────────────────

type MutationTuple<TArg, TResult> = [(arg: TArg) => { unwrap: () => Promise<TResult> }, { isLoading: boolean }];

function useMockMutation<TArg, TResult>(simulateError = false): MutationTuple<TArg, TResult> {
  const [isLoading, setIsLoading] = React.useState(false);
  return [
    (_arg: TArg) => ({
      unwrap: () => {
        setIsLoading(true);
        return new Promise<TResult>((resolve, reject) => setTimeout(() => {
          setIsLoading(false);
          if (simulateError) reject({ data: { message: "حدث خطأ في الخادم." } });
          else resolve({} as TResult);
        }, 1000));
      },
    }),
    { isLoading },
  ];
}

// ─── TOAST ────────────────────────────────────────────────────────────────────

function useToast() {
  const [toasts, setToasts] = React.useState<{ id: number; msg: string; type: "success" | "error" }[]>([]);
  const show = (msg: string, type: "success" | "error" = "success") => {
    const id = Date.now();
    setToasts((p) => [...p, { id, msg, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), type === "success" ? 4000 : 6000);
  };
  return { toasts, success: (m: string) => show(m, "success"), error: (m: string) => show(m, "error") };
}

function ToastContainer({ toasts }: { toasts: { id: number; msg: string; type: "success" | "error" }[] }) {
  return (
    <div className="fixed bottom-6 left-6 z-[9999] flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div key={t.id} className={`px-4 py-3 rounded-lg text-sm font-medium text-white shadow-lg ${t.type === "success" ? "bg-[#1A7F5A]" : "bg-[#B91C1C]"}`}>{t.msg}</div>
      ))}
    </div>
  );
}

// ─── KPI CARD ─────────────────────────────────────────────────────────────────

interface KpiCardProps { label: string; value: React.ReactNode; sub?: string; Icon: React.ElementType; iconBg: string; iconColor: string; }

function FinancialKpiCard({ label, value, sub, Icon, iconBg, iconColor }: KpiCardProps) {
  return (
    <div className="bg-white border border-[#E4E2DC] rounded-xl p-5 shadow-sm">
      <div className="flex items-start justify-between mb-3">
        <p className="text-[11px] font-medium text-neutral-500 uppercase tracking-wider">{label}</p>
        <div className={`w-9 h-9 rounded-lg ${iconBg} flex items-center justify-center shrink-0`}>
          <Icon className={`w-4 h-4 ${iconColor}`} />
        </div>
      </div>
      <div className="text-xl font-bold">{value}</div>
      {sub && <p className="text-xs text-neutral-400 mt-1">{sub}</p>}
    </div>
  );
}

// ─── COLLECTION PROGRESS BAR ──────────────────────────────────────────────────

function CollectionProgressBar({ totalFees, totalPaid, outstanding }: { totalFees: number; totalPaid: number; outstanding: number }) {
  const pct = totalFees > 0 ? Math.min(Math.round((totalPaid / totalFees) * 100), 100) : 0;
  const ticks = [25, 50, 75, 100];
  return (
    <div className="bg-white border border-[#E4E2DC] rounded-xl p-5 mb-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm font-semibold text-[#0F2544]">نسبة تحصيل الأتعاب</p>
        <p className="text-lg font-bold text-[#0F2544]">{pct}%</p>
      </div>
      {/* Tick marks */}
      <div className="relative mb-1">
        <div className="flex justify-between text-[10px] text-neutral-400 mb-1">
          {ticks.map((t) => <span key={t} style={{ position: "relative", left: "0" }}>{t}%</span>)}
        </div>
        <div className="h-4 bg-neutral-100 rounded-full overflow-hidden relative">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{ width: `${pct}%`, background: pct === 100 ? "#1A7F5A" : "linear-gradient(90deg, #1A7F5A, #22c55e)" }}
          />
          {/* Threshold lines */}
          {ticks.slice(0, -1).map((t) => (
            <div key={t} className="absolute top-0 bottom-0 w-px bg-white/70" style={{ left: `${t}%` }} />
          ))}
        </div>
      </div>
      <p className="text-xs text-neutral-500 mt-2">تم تحصيل <span className="font-semibold text-[#1A7F5A]">{formatCurrency(totalPaid)}</span> من أصل <span className="font-semibold">{formatCurrency(totalFees)}</span></p>
      {outstanding > 0 && (
        <div className="flex items-center gap-2 mt-3 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <p className="text-xs text-amber-700">متبقي <span className="font-semibold">{formatCurrency(outstanding)}</span> — يُنصح بمتابعة التحصيل</p>
        </div>
      )}
    </div>
  );
}

// ─── PIE CHART ────────────────────────────────────────────────────────────────

function PaymentTypePieChart({ payments }: { payments: ICasePayment[] }) {
  const types: PaymentType[] = ["fee", "payment_received", "expense", "refund"];
  const data = types.map((t) => ({
    type: t,
    label: getPaymentConfig(t).label,
    color: getPaymentConfig(t).color,
    value: payments.filter((p) => p.type === t).reduce((s, p) => s + p.amount, 0),
  })).filter((d) => d.value > 0);

  if (data.length === 0) return (
    <div className="flex items-center justify-center h-48 text-neutral-400 text-sm">لا توجد بيانات</div>
  );

  return (
    <div>
      <ResponsiveContainer width="100%" height={180}>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="label" cx="50%" cy="50%" innerRadius={48} outerRadius={80}>
            {data.map((d, i) => <Cell key={i} fill={d.color} />)}
          </Pie>
          <Tooltip formatter={(v: number) => formatCurrency(v)} />
        </PieChart>
      </ResponsiveContainer>
      <div className="space-y-1.5 mt-2">
        {data.map((d) => (
          <div key={d.type} className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: d.color }} />
              <span className="text-neutral-600">{d.label}</span>
            </div>
            <span className="font-mono font-semibold text-neutral-700">{formatCurrency(d.value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── BAR CHART ────────────────────────────────────────────────────────────────

function PaymentsTimelineBarChart({ payments }: { payments: ICasePayment[] }) {
  const sorted = [...payments].sort((a, b) => a.paymentDate.localeCompare(b.paymentDate));
  const data = sorted.map((p) => ({
    date: shortDate(p.paymentDate),
    amount: p.amount,
    color: getPaymentConfig(p.type).color,
    label: getPaymentConfig(p.type).label,
  }));

  if (data.length === 0) return (
    <div className="flex items-center justify-center h-48 text-neutral-400 text-sm">لا توجد معاملات</div>
  );

  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={data} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
        <XAxis dataKey="date" tick={{ fontSize: 11, fontFamily: "Cairo" }} />
        <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
        <Tooltip
          formatter={(v: number, _n: string, props: { payload?: { label?: string } }) => [formatCurrency(v), props.payload?.label ?? ""]}
          labelFormatter={(l) => `التاريخ: ${l}`}
        />
        <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
          {data.map((d, i) => <Cell key={i} fill={d.color} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

// ─── ADD PAYMENT DIALOG ───────────────────────────────────────────────────────

interface AddPaymentDialogProps { open: boolean; onClose: () => void; onSuccess: (p: ICasePayment) => void; }

function AddPaymentDialog({ open, onClose, onSuccess }: AddPaymentDialogProps) {
  const [addPayment, { isLoading }] = useMockMutation<unknown, unknown>();
  const [type, setType] = useState<PaymentType>("payment_received");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0] ?? "");
  const [invoiceNo, setInvoiceNo] = useState("");
  const [error, setError] = useState("");

  const payTypes: { value: PaymentType; label: string; bg: string; border: string }[] = [
    { value: "fee",              label: "أتعاب",       bg: "bg-blue-50",   border: "border-blue-400"   },
    { value: "payment_received", label: "دفعة مستلمة", bg: "bg-green-50",  border: "border-green-400"  },
    { value: "expense",          label: "مصروف",       bg: "bg-orange-50", border: "border-orange-400" },
    { value: "refund",           label: "استرداد",     bg: "bg-purple-50", border: "border-purple-400" },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !description) { setError("يرجى ملء الحقول المطلوبة"); return; }
    setError("");
    try {
      await addPayment({}).unwrap();
      const newP: ICasePayment = {
        _id: `pay_${Date.now()}`, type, amount: Number(amount), currency: "EGP",
        description, paymentMethod: method, paymentDate: date ?? "",
        invoiceNumber: invoiceNo || null, receiptUrl: null,
        recordedBy: MOCK_LAWYERS[0]!,
      };
      onSuccess(newP);
      onClose();
      setAmount(""); setDescription(""); setInvoiceNo("");
    } catch { setError("حدث خطأ. يرجى المحاولة مجدداً."); }
  };

  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-5" onClick={onClose}>
      <div className="bg-white rounded-xl w-full max-w-lg shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-6 py-5 border-b border-[#E4E2DC]">
          <div className="w-9 h-9 rounded-lg bg-green-100 flex items-center justify-center"><Wallet className="w-5 h-5 text-green-600" /></div>
          <h2 className="text-base font-bold text-[#0F2544]">تسجيل معاملة مالية</h2>
        </div>
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {/* Type selector */}
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-2">نوع المعاملة</label>
            <div className="grid grid-cols-4 gap-2">
              {payTypes.map((pt) => (
                <button key={pt.value} type="button" onClick={() => setType(pt.value)} className={`py-2 px-2 rounded-lg border-2 text-xs font-semibold transition-all ${type === pt.value ? `${pt.bg} ${pt.border}` : "border-[#E4E2DC] text-neutral-600 bg-white hover:border-neutral-300"}`}>{pt.label}</button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">المبلغ <span className="text-red-500">*</span></label>
              <div className="relative">
                <input type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full h-10 px-3 pl-12 rounded-md border border-[#E4E2DC] text-sm font-[Cairo] outline-none bg-white focus:border-[#0F2544]/40 focus:ring-2 focus:ring-[#0F2544]/10" dir="ltr" required />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-neutral-400">ج.م.</span>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">طريقة الدفع</label>
              <select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} className="w-full h-10 px-3 rounded-md border border-[#E4E2DC] text-sm font-[Cairo] outline-none bg-white focus:border-[#0F2544]/40">
                <option value="cash">نقداً</option>
                <option value="bank_transfer">تحويل بنكي</option>
                <option value="check">شيك</option>
                <option value="paymob">بايموب</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">الوصف <span className="text-red-500">*</span></label>
            <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="وصف المعاملة..." className="w-full h-10 px-3 rounded-md border border-[#E4E2DC] text-sm font-[Cairo] outline-none bg-white focus:border-[#0F2544]/40 focus:ring-2 focus:ring-[#0F2544]/10" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">تاريخ المعاملة</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full h-10 px-3 rounded-md border border-[#E4E2DC] text-sm font-mono outline-none bg-white focus:border-[#0F2544]/40" dir="ltr" />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">رقم الفاتورة</label>
              <input type="text" value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} placeholder="INV-2025-XXXX" className="w-full h-10 px-3 rounded-md border border-[#E4E2DC] text-sm font-mono outline-none bg-white focus:border-[#0F2544]/40" dir="ltr" />
            </div>
          </div>
          {error && <p className="text-xs text-red-600 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{error}</p>}
        </form>
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E4E2DC]">
          <button onClick={onClose} className="h-9 px-4 rounded-lg border border-[#E4E2DC] text-sm font-medium text-neutral-600 hover:bg-neutral-50 transition-colors">إلغاء</button>
          <button type="submit" form="add-payment-form" onClick={handleSubmit as unknown as React.MouseEventHandler} disabled={isLoading} className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#0F2544] text-sm font-medium text-white hover:bg-[#071829] disabled:opacity-50 transition-colors">
            {isLoading ? <><Loader2 className="w-4 h-4 animate-spin" />جاري التسجيل...</> : <><Wallet className="w-3.5 h-3.5" />تسجيل المعاملة</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── EDIT PAYMENT DIALOG ──────────────────────────────────────────────────────

function EditPaymentDialog({ payment, onClose, onSuccess }: { payment: ICasePayment | null; onClose: () => void; onSuccess: (p: ICasePayment) => void }) {
  const [editPayment, { isLoading }] = useMockMutation<unknown, unknown>();
  const [description, setDescription] = useState(payment?.description ?? "");
  const [amount, setAmount] = useState(String(payment?.amount ?? ""));
  const [method, setMethod] = useState<PaymentMethod>(payment?.paymentMethod ?? "cash");
  const [date, setDate] = useState(payment?.paymentDate ?? "");
  const [invoiceNo, setInvoiceNo] = useState(payment?.invoiceNumber ?? "");

  React.useEffect(() => {
    if (payment) { setDescription(payment.description); setAmount(String(payment.amount)); setMethod(payment.paymentMethod); setDate(payment.paymentDate); setInvoiceNo(payment.invoiceNumber ?? ""); }
  }, [payment]);

  if (!payment) return null;
  const pc = getPaymentConfig(payment.type);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await editPayment({}).unwrap();
      onSuccess({ ...payment, description, amount: Number(amount), paymentMethod: method, paymentDate: date, invoiceNumber: invoiceNo || null });
      onClose();
    } catch { /* handled */ }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-5" onClick={onClose}>
      <div className="bg-white rounded-xl w-full max-w-lg shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-6 py-5 border-b border-[#E4E2DC]">
          <div className="w-9 h-9 rounded-lg bg-neutral-100 flex items-center justify-center"><Pencil className="w-5 h-5 text-neutral-600" /></div>
          <div>
            <h2 className="text-base font-bold text-[#0F2544]">تعديل المعاملة</h2>
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${pc.cls}`}>{pc.label} — محدد مسبقاً ولا يمكن تغييره</span>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">المبلغ</label>
              <div className="relative"><input type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full h-10 px-3 pl-12 rounded-md border border-[#E4E2DC] text-sm font-[Cairo] outline-none bg-white focus:border-[#0F2544]/40" dir="ltr" /><span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-neutral-400">ج.م.</span></div>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">طريقة الدفع</label>
              <select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} className="w-full h-10 px-3 rounded-md border border-[#E4E2DC] text-sm font-[Cairo] outline-none bg-white focus:border-[#0F2544]/40">
                <option value="cash">نقداً</option><option value="bank_transfer">تحويل بنكي</option>
                <option value="check">شيك</option><option value="paymob">بايموب</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">الوصف</label>
            <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full h-10 px-3 rounded-md border border-[#E4E2DC] text-sm font-[Cairo] outline-none bg-white focus:border-[#0F2544]/40" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">التاريخ</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full h-10 px-3 rounded-md border border-[#E4E2DC] text-sm font-mono outline-none bg-white focus:border-[#0F2544]/40" dir="ltr" />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">رقم الفاتورة</label>
              <input type="text" value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} className="w-full h-10 px-3 rounded-md border border-[#E4E2DC] text-sm font-mono outline-none bg-white focus:border-[#0F2544]/40" dir="ltr" />
            </div>
          </div>
        </form>
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E4E2DC]">
          <button onClick={onClose} className="h-9 px-4 rounded-lg border border-[#E4E2DC] text-sm font-medium text-neutral-600 hover:bg-neutral-50 transition-colors">إلغاء</button>
          <button onClick={handleSubmit as unknown as React.MouseEventHandler} disabled={isLoading} className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#0F2544] text-sm font-medium text-white hover:bg-[#071829] disabled:opacity-50 transition-colors">
            {isLoading ? <><Loader2 className="w-4 h-4 animate-spin" />جاري الحفظ...</> : "حفظ التعديلات"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── DELETE PAYMENT DIALOG ────────────────────────────────────────────────────

function DeletePaymentDialog({ payment, onClose, onSuccess }: { payment: ICasePayment | null; onClose: () => void; onSuccess: (id: string) => void }) {
  const [deletePayment, { isLoading }] = useMockMutation<unknown, unknown>();
  if (!payment) return null;
  const isFee = payment.type === "fee";
  const handleDelete = async () => {
    try { await deletePayment({}).unwrap(); onSuccess(payment._id); onClose(); } catch { /* handled */ }
  };
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-5" onClick={onClose}>
      <div className="bg-white rounded-xl w-full max-w-sm shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-6 py-5 border-b border-red-200 bg-red-50 rounded-t-xl">
          <div className="w-9 h-9 rounded-lg bg-red-100 flex items-center justify-center"><Trash2 className="w-5 h-5 text-red-600" /></div>
          <h2 className="text-base font-bold text-[#0F2544]">حذف المعاملة</h2>
        </div>
        <div className="px-6 py-5 space-y-3">
          <p className="text-sm text-neutral-600 leading-relaxed">هل تريد حذف هذه المعاملة؟ لا يمكن التراجع عن هذا الإجراء.</p>
          <div className="bg-neutral-50 rounded-lg p-3 border border-[#E4E2DC]">
            <p className="text-xs text-neutral-500 mb-0.5">المعاملة</p>
            <p className="text-sm font-medium text-neutral-800">{payment.description}</p>
            <p className="font-mono text-sm font-bold text-[#0F2544] mt-0.5">{formatCurrency(payment.amount)}</p>
          </div>
          {isFee && (
            <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-700">حذف سجل الأتعاب سيؤثر على إجمالي الأتعاب المعروضة للقضية.</p>
            </div>
          )}
        </div>
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E4E2DC]">
          <button onClick={onClose} className="h-9 px-4 rounded-lg border border-[#E4E2DC] text-sm font-medium text-neutral-600 hover:bg-neutral-50 transition-colors">إلغاء</button>
          <button onClick={handleDelete} disabled={isLoading} className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-red-600 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50 transition-colors">
            {isLoading ? <><Loader2 className="w-4 h-4 animate-spin" />جاري الحذف...</> : <><Trash2 className="w-4 h-4" />حذف</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── FINANCIAL TAB (named export) ─────────────────────────────────────────────

interface FinancialTabProps { caseId: string; case_: ICase; simulateZeroBalance?: boolean; simulateNoPayments?: boolean; }

export function FinancialTab({ case_, simulateZeroBalance = false, simulateNoPayments = false }: FinancialTabProps) {
  const [payments, setPayments] = useState<ICasePayment[]>(simulateNoPayments ? [] : INITIAL_PAYMENTS);
  const [filter, setFilter] = useState<PaymentFilterType>("all");
  const [addOpen, setAddOpen] = useState(false);
  const [editPayment, setEditPayment] = useState<ICasePayment | null>(null);
  const [deletePayment, setDeletePayment] = useState<ICasePayment | null>(null);
  const toast = useToast();

  React.useEffect(() => {
    setPayments(simulateNoPayments ? [] : INITIAL_PAYMENTS);
  }, [simulateNoPayments]);

  const totalFees     = case_.totalFees;
  const totalPaid     = simulateZeroBalance ? case_.totalFees : case_.totalPaid;
  const totalExpenses = case_.totalExpenses;
  const outstanding   = totalFees - totalPaid;
  const collectionRate = totalFees > 0 ? (totalPaid / totalFees) * 100 : 0;

  const filtered = filter === "all" ? payments : payments.filter((p) => p.type === filter);

  const filterOpts: { value: PaymentFilterType; label: string }[] = [
    { value: "all",              label: "الكل"    },
    { value: "fee",              label: "أتعاب"   },
    { value: "payment_received", label: "مدفوعات" },
    { value: "expense",          label: "مصروفات" },
  ];

  const handleAddSuccess = (p: ICasePayment) => {
    setPayments((prev) => [p, ...prev]);
    toast.success("تم تسجيل المعاملة بنجاح");
  };
  const handleEditSuccess = (p: ICasePayment) => {
    setPayments((prev) => prev.map((x) => x._id === p._id ? p : x));
    toast.success("تم تعديل المعاملة بنجاح");
  };
  const handleDeleteSuccess = (id: string) => {
    setPayments((prev) => prev.filter((p) => p._id !== id));
    toast.success("تم حذف المعاملة");
  };

  return (
    <div>
      {/* Tab header */}
      <div className="flex items-center justify-between mb-5">
        <p className="text-sm font-medium text-neutral-700">الشؤون المالية للقضية</p>
        <button onClick={() => setAddOpen(true)} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#0F2544] text-xs font-medium text-white hover:bg-[#071829] transition-colors">
          <Wallet className="w-3.5 h-3.5" />+ تسجيل معاملة
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-4 mb-5">
        <FinancialKpiCard label="الأتعاب المستحقة" value={<span className="text-[#0F2544]">{formatCurrency(totalFees)}</span>} Icon={Wallet} iconBg="bg-[#0F2544]/10" iconColor="text-[#0F2544]" />
        <FinancialKpiCard label="المحصّل" value={<span className="text-[#1A7F5A]">{formatCurrency(totalPaid)}</span>} sub={`${collectionRate.toFixed(1)}% من الأتعاب`} Icon={CheckCircle2} iconBg="bg-green-100" iconColor="text-green-600" />
        <FinancialKpiCard
          label="الرصيد المستحق"
          value={outstanding > 0
            ? <span className="text-red-600">{formatCurrency(outstanding)}</span>
            : <span className="text-[#1A7F5A] text-base font-semibold">مكتمل السداد</span>
          }
          Icon={outstanding > 0 ? AlertCircle : CheckCircle2}
          iconBg={outstanding > 0 ? "bg-red-100" : "bg-green-100"}
          iconColor={outstanding > 0 ? "text-red-600" : "text-green-600"}
        />
        <FinancialKpiCard label="المصروفات" value={<span className="text-amber-700">{formatCurrency(totalExpenses)}</span>} Icon={Receipt} iconBg="bg-amber-100" iconColor="text-amber-700" />
      </div>

      {/* Collection Progress */}
      <CollectionProgressBar totalFees={totalFees} totalPaid={totalPaid} outstanding={outstanding} />

      {/* Charts */}
      {payments.length > 0 && (
        <div className="grid grid-cols-2 gap-5 mb-5">
          <div className="bg-white border border-[#E4E2DC] rounded-xl p-5 shadow-sm">
            <p className="text-sm font-semibold text-[#0F2544] mb-4">توزيع المعاملات</p>
            <PaymentTypePieChart payments={payments} />
          </div>
          <div className="bg-white border border-[#E4E2DC] rounded-xl p-5 shadow-sm">
            <p className="text-sm font-semibold text-[#0F2544] mb-4">المعاملات عبر الزمن</p>
            <PaymentsTimelineBarChart payments={payments} />
          </div>
        </div>
      )}

      {/* Transactions Table */}
      <div className="bg-white border border-[#E4E2DC] rounded-xl shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E4E2DC]">
          <p className="text-sm font-semibold text-[#0F2544]">سجل المعاملات</p>
          <div className="flex items-center gap-1.5">
            {filterOpts.map(({ value, label }) => (
              <button key={value} onClick={() => setFilter(value)} className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${filter === value ? "bg-[#0F2544] text-white" : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"}`}>{label}</button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <div className="w-14 h-14 rounded-full bg-neutral-100 flex items-center justify-center mb-3"><Wallet className="w-7 h-7 text-neutral-400" /></div>
            <p className="text-[15px] font-semibold text-neutral-700 mb-2">لا توجد معاملات مالية</p>
            <p className="text-sm text-neutral-500 mb-4 max-w-xs">سجّل الأتعاب والمدفوعات والمصروفات لمتابعة الوضع المالي للقضية.</p>
            <button onClick={() => setAddOpen(true)} className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#0F2544] text-sm font-medium text-white hover:bg-[#071829] transition-colors"><Plus className="w-3.5 h-3.5" />تسجيل معاملة</button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead className="bg-neutral-50 border-b border-[#E4E2DC]">
                <tr>
                  {["النوع", "الوصف", "المبلغ", "طريقة الدفع", "التاريخ", "الفاتورة", "الإيصال", "سجّل بواسطة", ""].map((h) => (
                    <th key={h} className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 text-right whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const pc = getPaymentConfig(p.type);
                  const mc = getMethodConfig(p.paymentMethod);
                  const amountColor = p.type === "fee" ? "text-[#0F2544]" : p.type === "payment_received" ? "text-[#1A7F5A]" : p.type === "expense" ? "text-amber-700" : "text-purple-600";
                  const AmountIcon = p.type === "payment_received" ? ArrowUp : p.type === "expense" ? ArrowDown : p.type === "refund" ? CornerDownLeft : null;
                  return (
                    <tr key={p._id} className="h-14 border-b border-[#E4E2DC]/50 hover:bg-neutral-50/60 transition-colors group">
                      <td className="px-4 align-middle"><span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${pc.cls}`}>{pc.label}</span></td>
                      <td className="px-4 align-middle max-w-[180px]"><p className="text-sm text-neutral-700 truncate">{p.description}</p></td>
                      <td className="px-4 align-middle">
                        <div className={`flex items-center gap-1 font-mono text-sm font-semibold ${amountColor}`}>
                          {AmountIcon && <AmountIcon className="w-3.5 h-3.5 shrink-0" />}
                          {formatCurrency(p.amount)}
                        </div>
                      </td>
                      <td className="px-4 align-middle"><span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${mc.cls}`}>{mc.label}</span></td>
                      <td className="px-4 align-middle"><code className="font-mono text-xs text-neutral-500">{formatDate(p.paymentDate)}</code></td>
                      <td className="px-4 align-middle">
                        {p.invoiceNumber ? <code className="font-mono text-xs bg-neutral-100 text-neutral-600 px-2 py-0.5 rounded">{p.invoiceNumber}</code> : <span className="text-neutral-300 text-sm">—</span>}
                      </td>
                      <td className="px-4 align-middle">
                        {p.receiptUrl ? <button className="w-7 h-7 rounded-md bg-blue-50 flex items-center justify-center text-blue-600 hover:bg-blue-100 transition-colors"><Download className="w-3.5 h-3.5" /></button> : <span className="text-neutral-300 text-sm">—</span>}
                      </td>
                      <td className="px-4 align-middle"><span className="text-xs text-neutral-500">{p.recordedBy.firstName} {p.recordedBy.lastName}</span></td>
                      <td className="px-2 align-middle w-20">
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => setEditPayment(p)} className="w-7 h-7 rounded-md bg-neutral-50 flex items-center justify-center text-neutral-600 hover:bg-neutral-100 transition-colors"><Pencil className="w-3.5 h-3.5" /></button>
                          <button onClick={() => setDeletePayment(p)} className="w-7 h-7 rounded-md bg-red-50 flex items-center justify-center text-red-500 hover:bg-red-100 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Dialogs */}
      <AddPaymentDialog open={addOpen} onClose={() => setAddOpen(false)} onSuccess={handleAddSuccess} />
      <EditPaymentDialog payment={editPayment} onClose={() => setEditPayment(null)} onSuccess={handleEditSuccess} />
      <DeletePaymentDialog payment={deletePayment} onClose={() => setDeletePayment(null)} onSuccess={handleDeleteSuccess} />

      <ToastContainer toasts={toast.toasts} />
    </div>
  );
}

// ─── SIDEBAR ──────────────────────────────────────────────────────────────────

function Sidebar() {
  const groups = [
    { label: "الرئيسية", items: [{ Icon: LayoutDashboard, label: "لوحة التحكم", active: false }] },
    { label: "إدارة القضايا", items: [
      { Icon: Users, label: "العملاء", active: false }, { Icon: ScrollText, label: "التوكيلات", active: false },
      { Icon: Briefcase, label: "القضايا", active: true }, { Icon: CalendarDays, label: "الجلسات", active: false },
    ]},
    { label: "التشغيل", items: [{ Icon: CheckSquare, label: "المهام", active: false }, { Icon: Wallet, label: "المالية", active: false }] },
    { label: "الإعدادات", items: [{ Icon: Settings2, label: "إعدادات المكتب", active: false }] },
  ];
  return (
    <aside className="w-[260px] min-w-[260px] bg-[#0F2544] flex flex-col h-screen fixed right-0 top-0 bottom-0 z-50 overflow-y-auto">
      <div className="px-4 py-5 border-b border-white/10">
        <div className="w-10 h-10 rounded-lg bg-[#C9A84C]/20 flex items-center justify-center text-[#C9A84C] font-bold text-lg mb-2">ح</div>
        <p className="text-white font-semibold text-sm">مكتب الحق للمحاماة</p>
        <p className="text-white/45 text-xs">Al-Haq Law Firm</p>
      </div>
      <nav className="flex-1 px-2 py-3">
        {groups.map((g) => (
          <div key={g.label}>
            <p className="text-white/30 text-[10px] uppercase tracking-widest px-3 py-2">{g.label}</p>
            {g.items.map(({ Icon, label, active }) => (
              <button key={label} className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13px] mb-0.5 transition-colors ${active ? "bg-white/10 text-[#C9A84C]" : "text-white/60 hover:text-white hover:bg-white/[0.08]"}`}>
                <Icon className="w-4 h-4 shrink-0" />{label}
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="p-3 border-t border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#C9A84C]/20 flex items-center justify-center text-[#C9A84C] text-[11px] font-bold shrink-0">مس</div>
          <div className="flex-1 min-w-0"><p className="text-white text-[13px] font-medium">محمد السيد</p><p className="text-white/45 text-[11px]">مدير المكتب</p></div>
          <button className="text-white/40 hover:text-white/70 transition-colors"><LogOut className="w-4 h-4" /></button>
        </div>
      </div>
    </aside>
  );
}

// ─── PAGE SHELL (standalone preview) ──────────────────────────────────────────

export default function CaseFinancialPage() {
  const [dev, setDev] = useState({ simulateZeroBalance: false, simulateNoPayments: false });

  return (
    <div className="flex h-screen overflow-hidden bg-[#F8F7F4]" dir="rtl" lang="ar">
      <Sidebar />
      <div className="flex flex-col flex-1 mr-[260px] h-screen overflow-hidden">
        <header className="h-14 bg-white border-b border-[#E4E2DC] flex items-center justify-between px-8 shrink-0">
          <nav className="flex items-center gap-1.5 text-[13px] text-neutral-500">
            <span>الرئيسية</span><span className="text-neutral-300">‹</span>
            <span>القضايا</span><span className="text-neutral-300">‹</span>
            <span>{ACTIVE_CASE.internalFileNumber}</span><span className="text-neutral-300">‹</span>
            <span className="text-[#0F2544] font-medium">المالية</span>
          </nav>
          <div className="flex items-center gap-3">
            <button className="w-9 h-9 rounded-lg border border-[#E4E2DC] flex items-center justify-center text-neutral-500 hover:bg-neutral-50 transition-colors"><Search className="w-4 h-4" /></button>
            <button className="w-9 h-9 rounded-lg border border-[#E4E2DC] flex items-center justify-center text-neutral-500 hover:bg-neutral-50 relative transition-colors"><Bell className="w-4 h-4" /><span className="absolute -top-1 -right-1 w-4 h-4 bg-[#B91C1C] rounded-full text-white text-[9px] flex items-center justify-center font-bold">٣</span></button>
            <div className="w-8 h-8 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[#0F2544] text-[11px] font-bold cursor-pointer">مس</div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-8 py-6">
          {/* Mini case header */}
          <div className="bg-white border border-[#E4E2DC] rounded-xl px-6 py-4 mb-5 shadow-sm flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <code className="font-mono text-lg font-bold text-[#0F2544]">{ACTIVE_CASE.internalFileNumber}</code>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-green-100 text-green-800">نشطة</span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-100 text-blue-800">ابتدائي</span>
              </div>
              <p className="text-sm text-neutral-600">{ACTIVE_CASE.caseSubject}</p>
            </div>
            <div className="flex border border-[#E4E2DC] rounded-lg overflow-hidden text-xs">
              {["نظرة عامة", "الجلسات", "المهام", "المستندات", "المالية", "سجل النشاط"].map((tab, i) => (
                <button key={tab} className={`px-3 py-2 border-l border-[#E4E2DC] last:border-l-0 transition-colors ${i === 4 ? "bg-[#0F2544] text-white" : "text-neutral-500 hover:bg-neutral-50"}`}>{tab}</button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#E4E2DC] rounded-xl shadow-sm p-6">
            <FinancialTab caseId={ACTIVE_CASE._id} case_={ACTIVE_CASE} simulateZeroBalance={dev.simulateZeroBalance} simulateNoPayments={dev.simulateNoPayments} />
          </div>
        </main>
      </div>

      {/* Dev Controls */}
      <div className="fixed bottom-5 left-5 bg-[#071829] text-white rounded-xl p-3.5 z-[999] min-w-[220px] shadow-2xl" dir="ltr">
        <p className="text-[#C9A84C] text-[10px] uppercase tracking-widest font-semibold mb-3">⚙ Dev Controls</p>
        {(["simulateZeroBalance", "simulateNoPayments"] as const).map((key) => (
          <div key={key} className="flex items-center justify-between mb-2 gap-3">
            <span className="text-white/70 text-[11px]">{{ simulateZeroBalance: "Zero Balance", simulateNoPayments: "No Payments" }[key]}</span>
            <button onClick={() => setDev((d) => ({ ...d, [key]: !d[key] }))} className={`w-9 h-5 rounded-full transition-colors relative ${dev[key] ? "bg-[#C9A84C]" : "bg-[#374151]"}`}>
              <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${dev[key] ? "left-0.5 translate-x-4" : "left-0.5"}`} />
            </button>
          </div>
        ))}
        <p className="text-white/30 text-[10px] mt-3">Click "+ تسجيل معاملة" to add,<br/>hover rows to edit/delete.</p>
      </div>
    </div>
  );
}

'use client';

import React, { useState, useEffect, useReducer, useRef } from 'react';
import {
  Wallet, CheckCircle2, Receipt, RotateCcw, Briefcase, Lock,
  Plus, Pencil, Loader2, AlertCircle, Paperclip, Zap,
  FileText, Building2, Banknote, X, Check, Sparkles,
  LayoutDashboard, Users, ScrollText, CalendarDays, CheckSquare,
  Settings2, LogOut, Search, Bell, ChevronLeft, AlertTriangle,
} from 'lucide-react';

// ─── TYPES ───────────────────────────────────────────────────────────────────

type PaymentType   = 'fee' | 'payment_received' | 'expense' | 'refund';
type PaymentMethod = 'cash' | 'bank_transfer' | 'paymob' | 'check';
type CaseStatus    = 'active'|'adjourned'|'closed'|'won'|'lost'|'settled'|'archived';

interface IUserRef { _id: string; firstName: string; lastName: string; }

interface ICaseRef {
  _id: string;
  internalFileNumber: string;
  caseSubject: string;
  caseType?: string;
  status: CaseStatus;
  client: { _id: string; fullNameAr: string; clientType: 'individual'|'company'; };
  responsibleLawyer: IUserRef;
}

interface IClientRef {
  _id: string;
  fullNameAr: string;
  clientType: 'individual'|'company';
  companyName?: string;
  phone: string;
}

interface IPayment {
  _id: string;
  tenant: string;
  case: ICaseRef;
  client: IClientRef;
  type: PaymentType;
  amount: number;
  currency: string;
  description: string;
  paymentMethod: PaymentMethod;
  paymentDate: string;
  paymobOrderId?: string | null;
  paymobTransactionId?: string | null;
  paymobStatus?: string | null;
  invoiceNumber?: string | null;
  receiptUrl?: string | null;
  recordedBy: IUserRef;
  createdAt: string;
  updatedAt: string;
}

interface TransactionForm {
  type: PaymentType | '';
  caseId: string;
  amount: number | '';
  description: string;
  paymentMethod: PaymentMethod | '';
  paymentDate: string;
  invoiceNumber: string;
  paymobOrderId: string;
  paymobTransactionId: string;
  paymobStatus: string;
  notes: string;
}

interface FormErrors {
  type?: string;
  caseId?: string;
  amount?: string;
  description?: string;
  paymentMethod?: string;
  paymentDate?: string;
}

interface DevControlsState {
  mode: 'create' | 'edit';
  hasPreSelectedCase: boolean;
  preSelectedType: PaymentType | null;
  simulateError: boolean;
}

// ─── HELPERS ─────────────────────────────────────────────────────────────────

const D = (days: number): string => new Date(Date.now() + days * 86400000).toISOString().split('T')[0] ?? '';

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 }).format(amount);
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('ar-EG', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function generateInvoiceNumber(): string {
  const n = Math.floor(Math.random() * 900) + 100;
  return `INV-${new Date().getFullYear()}-0${n}`;
}

function getPaymentTypeConfig(type: PaymentType) {
  const map: Record<PaymentType, { label: string; badge: string; amountColor: string; sign: string }> = {
    fee:              { label: 'أتعاب',        badge: 'bg-blue-100 text-blue-800',    amountColor: 'text-[#0F2544]',  sign: ''  },
    payment_received: { label: 'دفعة مستلمة', badge: 'bg-green-100 text-green-800',  amountColor: 'text-[#1A7F5A]',  sign: '+' },
    expense:          { label: 'مصروف',        badge: 'bg-orange-100 text-orange-800',amountColor: 'text-amber-700',  sign: '-' },
    refund:           { label: 'استرداد',      badge: 'bg-purple-100 text-purple-800',amountColor: 'text-purple-700', sign: '-' },
  };
  return map[type];
}

// ─── MOCK DATA ────────────────────────────────────────────────────────────────

const MOCK_LAWYERS: IUserRef[] = [
  { _id: 'u1', firstName: 'محمد',  lastName: 'السيد' },
  { _id: 'u2', firstName: 'رامي',  lastName: 'حسن'   },
];

const MOCK_CASES_REF: ICaseRef[] = [
  { _id:'c1', internalFileNumber:'MLF-2025-047', caseSubject:'نزاع تجاري على عقد توريد', caseType:'تجاري', status:'active',   client:{ _id:'cl2', fullNameAr:'شركة النيل للتجارة والتصدير', clientType:'company'    }, responsibleLawyer: MOCK_LAWYERS[0]! },
  { _id:'c2', internalFileNumber:'MLF-2025-031', caseSubject:'دعوى إخلاء مسكن',          caseType:'مدني',  status:'adjourned', client:{ _id:'cl1', fullNameAr:'أحمد منصور كمال',            clientType:'individual' }, responsibleLawyer: MOCK_LAWYERS[1]! },
  { _id:'c3', internalFileNumber:'MLF-2024-089', caseSubject:'استئناف حكم ابتدائي',       caseType:'تجاري', status:'won',       client:{ _id:'cl2', fullNameAr:'شركة النيل للتجارة والتصدير', clientType:'company'    }, responsibleLawyer: MOCK_LAWYERS[0]! },
  { _id:'c4', internalFileNumber:'MLF-2025-061', caseSubject:'مطالبة بدين — شيك مرتجع', caseType:'جنائي', status:'active',   client:{ _id:'cl4', fullNameAr:'خالد إبراهيم ناصر',           clientType:'individual' }, responsibleLawyer: MOCK_LAWYERS[0]! },
  { _id:'c5', internalFileNumber:'MLF-2023-008', caseSubject:'طعن بالنقض — نزاع عقاري', caseType:'عقاري', status:'lost',     client:{ _id:'cl5', fullNameAr:'مجموعة الفجر للاستثمار',      clientType:'company'    }, responsibleLawyer: MOCK_LAWYERS[0]! },
];

const MOCK_EDIT_PAYMENT: IPayment = {
  _id: 'p6', tenant: 't1', case: MOCK_CASES_REF[0]!, client: { _id: 'cl2', fullNameAr: 'شركة النيل للتجارة والتصدير', clientType: 'company', phone: '+20222345678' },
  type: 'payment_received', amount: 8000, currency: 'EGP',
  description: 'دفعة أولى من أتعاب قضية التوريد', paymentMethod: 'bank_transfer',
  paymentDate: D(-85), invoiceNumber: 'INV-2025-0041', receiptUrl: '#',
  paymobOrderId: null, paymobTransactionId: null, paymobStatus: null,
  recordedBy: MOCK_LAWYERS[0]!, createdAt: D(-85), updatedAt: D(-85),
};

// ─── MOCK MUTATIONS ───────────────────────────────────────────────────────────

function useCreatePaymentMutation(simulateError: boolean): [
  (data: Partial<TransactionForm>) => { unwrap: () => Promise<IPayment> },
  { isLoading: boolean }
] {
  const [isLoading, setIsLoading] = useState(false);
  const mutate = (_data: Partial<TransactionForm>) => ({
    unwrap: async (): Promise<IPayment> => {
      setIsLoading(true);
      await new Promise(r => setTimeout(r, 1200));
      setIsLoading(false);
      if (simulateError) throw { data: { message: 'فشل الاتصال بالخادم. يرجى المحاولة مجدداً.' } };
      return MOCK_EDIT_PAYMENT;
    },
  });
  return [mutate, { isLoading }];
}

function useUpdatePaymentMutation(simulateError: boolean): [
  (data: { id: string; body: Partial<TransactionForm> }) => { unwrap: () => Promise<IPayment> },
  { isLoading: boolean }
] {
  const [isLoading, setIsLoading] = useState(false);
  const mutate = (_data: { id: string; body: Partial<TransactionForm> }) => ({
    unwrap: async (): Promise<IPayment> => {
      setIsLoading(true);
      await new Promise(r => setTimeout(r, 1200));
      setIsLoading(false);
      if (simulateError) throw { data: { message: 'فشل تحديث المعاملة. يرجى المحاولة مجدداً.' } };
      return MOCK_EDIT_PAYMENT;
    },
  });
  return [mutate, { isLoading }];
}

// ─── TOAST ────────────────────────────────────────────────────────────────────

interface Toast { id: number; type: 'success'|'error'|'info'; title: string; desc?: string; }

function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const add = (type: Toast['type'], title: string, desc?: string) => {
    const id = Date.now();
    setToasts(ts => [...ts, { id, type, title, desc }]);
    setTimeout(() => setToasts(ts => ts.filter(t => t.id !== id)), type === 'error' ? 6000 : 4000);
  };
  return { toasts, success: (t: string, d?: string) => add('success', t, d), error: (t: string, d?: string) => add('error', t, d) };
}

function ToastContainer({ toasts }: { toasts: Toast[] }) {
  if (!toasts.length) return null;
  return (
    <div className="fixed bottom-4 left-4 z-[200] flex flex-col gap-2 pointer-events-none" style={{ maxWidth: 360 }}>
      {toasts.map(t => (
        <div key={t.id} className={`flex items-start gap-3 rounded-lg border px-4 py-3 shadow-lg bg-white text-sm ${t.type === 'success' ? 'border-green-200' : 'border-red-200'}`}>
          <div className={`w-5 h-5 flex-shrink-0 mt-0.5 rounded-full flex items-center justify-center ${t.type === 'success' ? 'bg-green-100' : 'bg-red-100'}`}>
            {t.type === 'success' ? <Check className="w-3 h-3 text-green-600" /> : <X className="w-3 h-3 text-red-600" />}
          </div>
          <div><div className="font-medium text-neutral-800">{t.title}</div>{t.desc && <div className="text-xs text-neutral-500 mt-0.5">{t.desc}</div>}</div>
        </div>
      ))}
    </div>
  );
}

// ─── CASE STATUS BADGE ────────────────────────────────────────────────────────

function CaseStatusBadge({ status }: { status: CaseStatus }) {
  const map: Record<CaseStatus, string> = {
    active: 'bg-green-100 text-green-800', adjourned: 'bg-blue-100 text-blue-800',
    closed: 'bg-neutral-100 text-neutral-600', won: 'bg-green-100 text-green-800',
    lost: 'bg-red-100 text-red-800', settled: 'bg-purple-100 text-purple-800',
    archived: 'bg-neutral-100 text-neutral-500',
  };
  const labels: Record<CaseStatus, string> = { active:'نشطة', adjourned:'مؤجلة', closed:'مغلقة', won:'كسب', lost:'خسارة', settled:'تسوية', archived:'مؤرشفة' };
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${map[status]}`}>{labels[status]}</span>;
}

// ─── SECTION A: TYPE SELECTOR ─────────────────────────────────────────────────

interface TypeSelectorProps { value: PaymentType | ''; onChange: (t: PaymentType) => void; disabled: boolean; error?: string; }

function TransactionTypeSelector({ value, onChange, disabled, error }: TypeSelectorProps) {
  const cards: { type: PaymentType; icon: React.ReactNode; label: string; desc: string; activeBorder: string; activeBg: string; iconColor: string }[] = [
    { type: 'fee',              icon: <Wallet className="w-5 h-5" />,      label: 'أتعاب',          desc: 'سجّل أتعاب المحاماة والخدمات القانونية', activeBorder: 'border-blue-500',   activeBg: 'bg-blue-50',   iconColor: 'text-blue-600'   },
    { type: 'payment_received', icon: <CheckCircle2 className="w-5 h-5" />, label: 'دفعة مستلمة',   desc: 'سجّل مبلغاً استلمته من الموكل',          activeBorder: 'border-green-500',  activeBg: 'bg-green-50',  iconColor: 'text-green-600'  },
    { type: 'expense',          icon: <Receipt className="w-5 h-5" />,     label: 'مصروف',           desc: 'رسوم المحاكم، الإعلانات، والنفقات الأخرى', activeBorder: 'border-amber-500',  activeBg: 'bg-amber-50',  iconColor: 'text-amber-600'  },
    { type: 'refund',           icon: <RotateCcw className="w-5 h-5" />,   label: 'استرداد',         desc: 'استرداد مبلغ للموكل',                    activeBorder: 'border-purple-500', activeBg: 'bg-purple-50', iconColor: 'text-purple-600' },
  ];

  return (
    <div>
      <label className="text-xs font-medium text-neutral-700 mb-2 block">نوع المعاملة <span className="text-red-500">*</span></label>
      <div className="grid grid-cols-2 gap-3">
        {cards.map(card => {
          const isSelected = value === card.type;
          return (
            <button
              key={card.type}
              type="button"
              onClick={() => !disabled && onChange(card.type)}
              className={`relative flex items-start gap-3 p-3.5 rounded-xl border-2 text-right transition-all ${
                disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:border-neutral-300'
              } ${isSelected ? `${card.activeBorder} ${card.activeBg}` : 'border-[#E4E2DC] bg-white'}`}
            >
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${isSelected ? card.activeBg : 'bg-neutral-100'} ${card.iconColor}`}>
                {card.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-neutral-800">{card.label}</div>
                <div className="text-xs text-neutral-500 mt-0.5 leading-relaxed">{card.desc}</div>
              </div>
              {isSelected && (
                <div className={`absolute top-2 left-2 w-5 h-5 rounded-full flex items-center justify-center ${card.activeBorder.replace('border-', 'bg-')}`}>
                  <Check className="w-3 h-3 text-white" />
                </div>
              )}
              {disabled && (
                <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-white/40">
                  <Lock className="w-4 h-4 text-neutral-400" />
                </div>
              )}
            </button>
          );
        })}
      </div>
      {disabled && (
        <p className="text-xs text-neutral-500 mt-2 flex items-center gap-1.5">
          <Lock className="w-3 h-3" />نوع المعاملة لا يمكن تغييره بعد التسجيل
        </p>
      )}
      {error && <p className="text-xs text-red-600 mt-1.5 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{error}</p>}
    </div>
  );
}

// ─── SECTION B: CASE COMBOBOX ─────────────────────────────────────────────────

interface CaseComboboxProps { value: string; onChange: (caseId: string) => void; error?: string; }

function CaseCombobox({ value, onChange, error }: CaseComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const selected = MOCK_CASES_REF.find(c => c._id === value);

  useEffect(() => {
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filtered = MOCK_CASES_REF.filter(c =>
    c.internalFileNumber.toLowerCase().includes(search.toLowerCase()) ||
    c.caseSubject.includes(search) ||
    c.client.fullNameAr.includes(search)
  );

  return (
    <div ref={ref} className="relative">
      <label className="text-xs font-medium text-neutral-700 mb-1 block">القضية <span className="text-red-500">*</span></label>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className={`w-full h-10 px-3 text-sm text-right rounded-md border flex items-center justify-between transition-all ${error ? 'border-red-400' : 'border-[#E4E2DC]'} focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 bg-white`}
      >
        {selected ? (
          <div className="flex items-center gap-2 min-w-0">
            <code className="font-mono text-xs bg-neutral-100 px-1.5 py-0.5 rounded flex-shrink-0">{selected.internalFileNumber}</code>
            <span className="truncate text-neutral-700">{selected.caseSubject}</span>
          </div>
        ) : <span className="text-neutral-400">اختر قضية...</span>}
        <ChevronLeft className={`w-4 h-4 text-neutral-400 flex-shrink-0 transition-transform ${open ? '-rotate-90' : 'rotate-90'}`} />
      </button>

      {open && (
        <div className="absolute top-12 right-0 left-0 z-50 bg-white border border-[#E4E2DC] rounded-xl shadow-xl overflow-hidden">
          <div className="p-2 border-b border-[#E4E2DC]">
            <div className="relative">
              <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="ابحث..." autoFocus className="w-full h-9 pr-9 pl-3 text-sm rounded-lg border border-[#E4E2DC] focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20" />
            </div>
          </div>
          <div className="max-h-52 overflow-y-auto">
            {filtered.length === 0 && <div className="py-8 text-center text-sm text-neutral-400">لا توجد نتائج</div>}
            {filtered.map(c => (
              <button key={c._id} type="button" onClick={() => { onChange(c._id); setOpen(false); setSearch(''); }}
                className={`w-full flex items-start gap-3 px-3 py-2.5 text-right hover:bg-neutral-50 transition-colors border-b border-[#E4E2DC]/60 last:border-0 ${value === c._id ? 'bg-[#0F2544]/5' : ''}`}>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <code className="font-mono text-xs bg-neutral-100 px-1.5 py-0.5 rounded">{c.internalFileNumber}</code>
                    <CaseStatusBadge status={c.status} />
                  </div>
                  <div className="text-sm font-medium text-neutral-700 truncate">{c.caseSubject}</div>
                  <div className="text-xs text-neutral-400">{c.client.fullNameAr}</div>
                </div>
                {value === c._id && <Check className="w-4 h-4 text-[#0F2544] flex-shrink-0 mt-1" />}
              </button>
            ))}
          </div>
        </div>
      )}
      {error && <p className="text-xs text-red-600 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{error}</p>}
    </div>
  );
}

// ─── LOCKED CASE STRIP ────────────────────────────────────────────────────────

function LockedCaseStrip({ caseRef }: { caseRef: ICaseRef }) {
  return (
    <div>
      <label className="text-xs font-medium text-neutral-700 mb-1 block">القضية</label>
      <div className="bg-[#0F2544]/5 border border-[#0F2544]/15 rounded-xl p-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#0F2544]/10 flex items-center justify-center flex-shrink-0">
            <Briefcase className="w-4 h-4 text-[#0F2544]" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <code className="font-mono text-xs bg-[#0F2544]/10 text-[#0F2544] px-2 py-0.5 rounded font-bold">{caseRef.internalFileNumber}</code>
              <CaseStatusBadge status={caseRef.status} />
            </div>
            <div className="text-sm text-neutral-700 truncate">{caseRef.caseSubject}</div>
          </div>
          <Lock className="w-3.5 h-3.5 text-neutral-400 flex-shrink-0" title="القضية محددة مسبقاً ولا يمكن تغييرها" />
        </div>
        <div className="mt-2 pt-2 border-t border-[#0F2544]/10 flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[#0F2544] text-[10px] font-bold flex-shrink-0">
            {caseRef.client.fullNameAr.charAt(0)}
          </div>
          <span className="text-sm text-neutral-600">{caseRef.client.fullNameAr}</span>
          <span className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium ${caseRef.client.clientType === 'company' ? 'bg-blue-100 text-blue-700' : 'bg-neutral-100 text-neutral-600'}`}>
            {caseRef.client.clientType === 'company' ? 'شركة' : 'فرد'}
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── CLIENT DISPLAY STRIP ─────────────────────────────────────────────────────

function ClientStrip({ caseRef }: { caseRef: ICaseRef }) {
  return (
    <div className="flex items-center gap-2.5 bg-neutral-50 border border-[#E4E2DC] rounded-lg px-3 py-2 mt-2">
      <div className="w-7 h-7 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[#0F2544] text-xs font-bold flex-shrink-0">
        {caseRef.client.fullNameAr.charAt(0)}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-neutral-700">{caseRef.client.fullNameAr}</span>
          <span className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium ${caseRef.client.clientType === 'company' ? 'bg-blue-100 text-blue-700' : 'bg-neutral-100 text-neutral-600'}`}>
            {caseRef.client.clientType === 'company' ? 'شركة' : 'فرد'}
          </span>
        </div>
      </div>
      <span className="text-[10px] text-neutral-400 flex-shrink-0">يُملأ تلقائياً</span>
    </div>
  );
}

// ─── SECTION C: AMOUNT INPUT ──────────────────────────────────────────────────

interface AmountInputProps { value: number | ''; onChange: (v: number | '') => void; error?: string; }

function AmountInput({ value, onChange, error }: AmountInputProps) {
  const quickAmounts = [1000, 2000, 5000, 10000, 20000, 50000];
  return (
    <div>
      <label className="text-xs font-medium text-neutral-700 mb-1 block">المبلغ <span className="text-red-500">*</span></label>
      <div className="relative">
        <input
          type="number"
          step="0.01"
          min="0"
          dir="ltr"
          value={value === '' ? '' : value}
          onChange={e => onChange(e.target.value === '' ? '' : parseFloat(e.target.value) || 0)}
          placeholder="0.00"
          className={`w-full h-10 pl-16 pr-3 text-sm rounded-md border transition-all focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 font-mono text-left ${error ? 'border-red-400' : 'border-[#E4E2DC]'}`}
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-medium text-neutral-500 pointer-events-none">ج.م.</div>
      </div>
      {value !== '' && typeof value === 'number' && value > 0 && (
        <div className="text-xs text-[#1A7F5A] mt-1 font-mono">{formatCurrency(value)}</div>
      )}
      <div className="flex flex-wrap gap-1.5 mt-2">
        {quickAmounts.map(a => (
          <button key={a} type="button" onClick={() => onChange(a)}
            className={`text-xs rounded-full px-3 py-1 transition-all border ${value === a ? 'bg-[#0F2544] text-white border-[#0F2544]' : 'bg-neutral-100 text-neutral-600 border-transparent hover:bg-[#0F2544] hover:text-white'}`}>
            {a.toLocaleString('ar-EG')}
          </button>
        ))}
      </div>
      {error && <p className="text-xs text-red-600 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{error}</p>}
    </div>
  );
}

// ─── PAYMOB EXTRA FIELDS ──────────────────────────────────────────────────────

interface PaymobFieldsProps { orderId: string; transactionId: string; status: string; onChange: (field: string, val: string) => void; }

function PaymobExtraFields({ orderId, transactionId, status, onChange }: PaymobFieldsProps) {
  return (
    <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 mt-3 space-y-3">
      <div className="flex items-center gap-2 mb-1">
        <Zap className="w-4 h-4 text-orange-600" />
        <span className="text-sm font-semibold text-orange-800">بيانات بايموب</span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-medium text-orange-700 mb-1 block">رقم الطلب</label>
          <input value={orderId} onChange={e => onChange('paymobOrderId', e.target.value)} dir="ltr"
            placeholder="ORD-XXXX" className="w-full h-9 px-3 text-sm font-mono rounded-md border border-orange-200 bg-white focus:outline-none focus:ring-2 focus:ring-orange-400/30" />
        </div>
        <div>
          <label className="text-xs font-medium text-orange-700 mb-1 block">رقم المعاملة</label>
          <input value={transactionId} onChange={e => onChange('paymobTransactionId', e.target.value)} dir="ltr"
            placeholder="TXN-XXXX" className="w-full h-9 px-3 text-sm font-mono rounded-md border border-orange-200 bg-white focus:outline-none focus:ring-2 focus:ring-orange-400/30" />
        </div>
      </div>
      <div>
        <label className="text-xs font-medium text-orange-700 mb-1 block">حالة المعاملة</label>
        <input value={status} onChange={e => onChange('paymobStatus', e.target.value)} dir="ltr"
          placeholder="SUCCESS / PENDING / FAILED" className="w-full h-9 px-3 text-sm font-mono rounded-md border border-orange-200 bg-white focus:outline-none focus:ring-2 focus:ring-orange-400/30" />
      </div>
    </div>
  );
}

// ─── DIRTY CLOSE GUARD ────────────────────────────────────────────────────────

interface DirtyCloseGuardProps { onLeave: () => void; onStay: () => void; }

function DirtyCloseGuard({ onLeave, onStay }: DirtyCloseGuardProps) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40" dir="rtl">
      <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-xl p-6 w-full max-w-xs mx-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0"><AlertTriangle className="w-5 h-5 text-amber-600" /></div>
          <h3 className="text-[15px] font-semibold text-neutral-800">تغييرات غير محفوظة</h3>
        </div>
        <p className="text-sm text-neutral-600 mb-5">هناك تعديلات لم يتم حفظها. هل تريد المغادرة دون حفظ؟</p>
        <div className="flex items-center gap-3 justify-end">
          <button onClick={onStay} className="h-9 px-4 text-sm font-medium text-neutral-600 hover:bg-neutral-100 rounded-md transition-colors">البقاء</button>
          <button onClick={onLeave} className="h-9 px-4 text-sm font-medium bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors">المغادرة</button>
        </div>
      </div>
    </div>
  );
}

// ─── DEV CONTROLS ─────────────────────────────────────────────────────────────

function DevControls({ state, dispatch }: { state: DevControlsState; dispatch: React.Dispatch<Partial<DevControlsState>> }) {
  return (
    <div className="fixed bottom-4 left-4 z-[80] bg-[#071829] text-white rounded-xl p-4 shadow-2xl text-xs w-56 font-mono" dir="ltr">
      <div className="font-bold mb-3 text-[#C9A84C] uppercase tracking-wider">⚙ Dev Controls</div>
      <label className="flex items-center justify-between mb-2 cursor-pointer">
        <span className="text-white/70">Mode</span>
        <button onClick={() => dispatch({ mode: state.mode === 'create' ? 'edit' : 'create', preSelectedType: state.mode === 'create' ? 'payment_received' : null })}
          className="text-[10px] bg-white/10 px-2 py-1 rounded font-medium hover:bg-white/20 transition-colors">{state.mode === 'create' ? 'CREATE' : 'EDIT'}</button>
      </label>
      {([['hasPreSelectedCase', 'Pre-Selected Case'], ['simulateError', 'Simulate Error']] as const).map(([key, label]) => (
        <label key={key} className="flex items-center justify-between mb-2 cursor-pointer">
          <span className="text-white/70">{label}</span>
          <button onClick={() => dispatch({ [key]: !state[key] })} className={`w-8 h-4 rounded-full transition-all relative ${state[key] ? 'bg-[#C9A84C]' : 'bg-white/20'}`}>
            <span className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all ${state[key] ? 'right-0.5' : 'left-0.5'}`} />
          </button>
        </label>
      ))}
      <div className="mt-2 pt-2 border-t border-white/10">
        <div className="text-white/30 mb-1 text-[10px]">Pre-Selected Type</div>
        <div className="flex flex-wrap gap-1">
          {(['', 'fee', 'payment_received', 'expense', 'refund'] as const).map(t => (
            <button key={t} onClick={() => dispatch({ preSelectedType: t === '' ? null : t })}
              className={`text-[10px] px-1.5 py-0.5 rounded transition-colors ${state.preSelectedType === (t || null) ? 'bg-[#C9A84C] text-white' : 'bg-white/10 text-white/60 hover:bg-white/20'}`}>
              {t || 'none'}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── SIDEBAR ──────────────────────────────────────────────────────────────────

function ScaleIcon(props: React.SVGProps<SVGSVGElement>) {
  return <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 16L12 4l-4 12"/><path d="M4 16h16"/><path d="M12 4v16"/></svg>;
}

function Sidebar() {
  const nav = [
    { label: 'لوحة التحكم', icon: LayoutDashboard }, { label: 'الموكلون', icon: Users },
    { label: 'التوكيلات', icon: ScrollText }, { label: 'القضايا', icon: Briefcase },
    { label: 'الجلسات', icon: CalendarDays }, { label: 'المهام', icon: CheckSquare },
    { label: 'المالية', icon: Wallet, active: true },
  ];
  return (
    <div className="fixed right-0 top-0 h-full w-[260px] bg-[#0F2544] flex flex-col z-40" dir="rtl">
      <div className="p-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#C9A84C]/20 flex items-center justify-center flex-shrink-0"><ScaleIcon className="w-5 h-5 text-[#C9A84C]" /></div>
          <div><div className="text-sm font-semibold text-white">مكتب الحق للمحاماة</div><div className="text-xs text-white/50">Al-Haq Law</div></div>
        </div>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {nav.map(item => (
          <div key={item.label} className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium cursor-pointer transition-colors ${'active' in item && item.active ? 'bg-white/10 text-[#C9A84C]' : 'text-white/60 hover:text-white hover:bg-white/5'}`}>
            <item.icon className="w-4 h-4 flex-shrink-0" />{item.label}
          </div>
        ))}
        <div className="border-t border-white/10 my-3" />
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium cursor-pointer text-white/60 hover:text-white hover:bg-white/5"><Settings2 className="w-4 h-4" />الإعدادات</div>
      </nav>
      <div className="p-4 border-t border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#C9A84C]/30 flex items-center justify-center text-[#C9A84C] text-xs font-bold">م</div>
          <div className="flex-1 min-w-0"><div className="text-sm font-medium text-white">محمد السيد</div><div className="text-xs text-white/40">مدير المكتب</div></div>
          <LogOut className="w-4 h-4 text-white/30" />
        </div>
      </div>
    </div>
  );
}

function TopBar() {
  return (
    <div className="fixed top-0 right-[260px] left-0 h-14 bg-white border-b border-[#E4E2DC] flex items-center justify-between px-6 z-30" dir="rtl">
      <div className="flex items-center gap-1.5 text-sm text-neutral-500">
        <span className="text-[#0F2544] font-medium">الرئيسية</span>
        <ChevronLeft className="w-3.5 h-3.5" /><span>الشؤون المالية</span>
        <ChevronLeft className="w-3.5 h-3.5" /><span className="text-neutral-700">تسجيل معاملة</span>
      </div>
      <div className="flex items-center gap-3">
        <div className="relative"><Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400" /><input placeholder="بحث..." className="h-8 pr-9 pl-3 text-sm rounded-md border border-[#E4E2DC] focus:outline-none w-44" /></div>
        <button className="h-8 w-8 flex items-center justify-center rounded-md border border-[#E4E2DC] text-neutral-500 hover:bg-neutral-50"><Bell className="w-4 h-4" /></button>
        <div className="w-8 h-8 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[#0F2544] text-xs font-bold">م</div>
      </div>
    </div>
  );
}

// ─── FORM VALIDATION ──────────────────────────────────────────────────────────

function validateForm(form: TransactionForm): FormErrors {
  const errors: FormErrors = {};
  if (!form.type) errors.type = 'نوع المعاملة مطلوب';
  if (!form.caseId) errors.caseId = 'القضية مطلوبة';
  if (form.amount === '' || form.amount === 0) errors.amount = 'المبلغ مطلوب';
  if (typeof form.amount === 'number' && form.amount < 0) errors.amount = 'يجب أن يكون المبلغ أكبر من صفر';
  if (!form.description || form.description.length < 3) errors.description = 'الوصف مطلوب (٣ أحرف على الأقل)';
  if (!form.paymentMethod) errors.paymentMethod = 'طريقة الدفع مطلوبة';
  if (!form.paymentDate) errors.paymentDate = 'تاريخ المعاملة مطلوب';
  return errors;
}

// ─── MAIN DIALOG ─────────────────────────────────────────────────────────────

interface RecordPaymentDialogProps {
  isOpen: boolean;
  onClose: () => void;
  caseId?: string | null;
  clientId?: string | null;
  editPayment?: IPayment | null;
  simulateError?: boolean;
}

function RecordPaymentDialog({ isOpen, onClose, caseId, editPayment, simulateError = false }: RecordPaymentDialogProps) {
  const isEditMode = !!editPayment;

  const buildInitialForm = (): TransactionForm => ({
    type: editPayment?.type ?? '',
    caseId: editPayment?.case._id ?? caseId ?? '',
    amount: editPayment?.amount ?? '',
    description: editPayment?.description ?? '',
    paymentMethod: editPayment?.paymentMethod ?? '',
    paymentDate: editPayment?.paymentDate ?? D(0),
    invoiceNumber: editPayment?.invoiceNumber ?? '',
    paymobOrderId: editPayment?.paymobOrderId ?? '',
    paymobTransactionId: editPayment?.paymobTransactionId ?? '',
    paymobStatus: editPayment?.paymobStatus ?? '',
    notes: '',
  });

  const [form, setForm] = useState<TransactionForm>(buildInitialForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isDirty, setIsDirty] = useState(false);
  const [showDirtyGuard, setShowDirtyGuard] = useState(false);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptDrag, setReceiptDrag] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [createPayment, { isLoading: isCreating }] = useCreatePaymentMutation(simulateError);
  const [updatePayment, { isLoading: isUpdating }] = useUpdatePaymentMutation(simulateError);
  const isSubmitting = isCreating || isUpdating;

  const toast = useToast();

  useEffect(() => {
    if (isOpen) { setForm(buildInitialForm()); setErrors({}); setIsDirty(false); setReceiptFile(null); }
  }, [isOpen, editPayment, caseId]);

  const update = <K extends keyof TransactionForm>(key: K, val: TransactionForm[K]) => {
    setForm(f => ({ ...f, [key]: val }));
    setIsDirty(true);
    if (errors[key as keyof FormErrors]) setErrors(e => ({ ...e, [key]: undefined }));
  };

  const selectedCase = MOCK_CASES_REF.find(c => c._id === form.caseId);
  const descPlaceholders: Record<PaymentType, string> = {
    fee:              'مثال: أتعاب المحاكمة — الدرجة الابتدائية',
    payment_received: 'مثال: دفعة أولى من أتعاب القضية',
    expense:          'مثال: رسوم دمغة وقيد المحكمة',
    refund:           'مثال: استرداد جزء من الدفعة المقدمة',
  };
  const descPlaceholder = form.type ? descPlaceholders[form.type] : 'وصف مختصر للمعاملة...';

  const handleClose = () => {
    if (isDirty && isEditMode) { setShowDirtyGuard(true); return; }
    onClose();
  };

  const handleSubmit = async () => {
    const errs = validateForm(form);
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    try {
      if (isEditMode && editPayment) {
        await updatePayment({ id: editPayment._id, body: form }).unwrap();
        toast.success('تم تحديث المعاملة', 'تم حفظ التعديلات بنجاح.');
      } else {
        await createPayment(form).unwrap();
        toast.success('تم تسجيل المعاملة بنجاح', 'تمت إضافة المعاملة إلى سجل الشؤون المالية.');
      }
      onClose();
    } catch (e) {
      const msg = (e as { data?: { message?: string } }).data?.message ?? 'حدث خطأ غير متوقع. يرجى المحاولة مجدداً.';
      toast.error('فشل الحفظ', msg);
    }
  };

  if (!isOpen) return null;

  const typeHeaderCfg = form.type ? getPaymentTypeConfig(form.type) : null;

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" dir="rtl">
        <div className="bg-white rounded-2xl border border-[#E4E2DC] shadow-2xl w-full max-w-2xl mx-4 flex flex-col max-h-[92vh]">

          {/* HEADER */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-[#E4E2DC] flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${isEditMode ? 'bg-amber-100' : 'bg-[#0F2544]/10'}`}>
                {isEditMode ? <Pencil className="w-5 h-5 text-amber-600" /> : <Plus className="w-5 h-5 text-[#0F2544]" />}
              </div>
              <div>
                <h2 className="text-[18px] font-bold text-[#0F2544]">{isEditMode ? 'تعديل المعاملة' : 'تسجيل معاملة مالية جديدة'}</h2>
                <p className="text-xs text-neutral-500 mt-0.5">سجّل أتعاباً أو دفعة مستلمة أو مصروفاً أو استرداداً</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {typeHeaderCfg && (
                <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${typeHeaderCfg.badge}`}>{typeHeaderCfg.label}</span>
              )}
              <button onClick={handleClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* BODY */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">

            {/* SECTION A: TYPE */}
            <TransactionTypeSelector value={form.type} onChange={t => update('type', t)} disabled={isEditMode} error={errors.type} />

            {/* SECTION B: CASE */}
            <div className="border-t border-[#E4E2DC] pt-5">
              <div className="flex items-center gap-2 mb-3">
                <Briefcase className="w-4 h-4 text-neutral-400" />
                <span className="text-sm font-semibold text-neutral-700">القضية والموكل</span>
              </div>
              {(caseId || isEditMode) && selectedCase ? (
                <LockedCaseStrip caseRef={selectedCase} />
              ) : (
                <>
                  <CaseCombobox value={form.caseId} onChange={v => { update('caseId', v); }} error={errors.caseId} />
                  {selectedCase && <ClientStrip caseRef={selectedCase} />}
                </>
              )}
            </div>

            {/* SECTION C: TRANSACTION DETAILS */}
            <div className="border-t border-[#E4E2DC] pt-5">
              <div className="flex items-center gap-2 mb-4">
                <Wallet className="w-4 h-4 text-neutral-400" />
                <span className="text-sm font-semibold text-neutral-700">تفاصيل المعاملة</span>
              </div>
              <div className="space-y-4">
                {/* AMOUNT */}
                <AmountInput value={form.amount} onChange={v => update('amount', v)} error={errors.amount} />

                {/* DESCRIPTION */}
                <div>
                  <label className="text-xs font-medium text-neutral-700 mb-1 block">الوصف / البيان <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={form.description}
                    onChange={e => update('description', e.target.value)}
                    placeholder={descPlaceholder}
                    className={`w-full h-10 px-3 text-sm rounded-md border transition-all focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 ${errors.description ? 'border-red-400' : 'border-[#E4E2DC]'}`}
                  />
                  {errors.description && <p className="text-xs text-red-600 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{errors.description}</p>}
                </div>

                {/* METHOD + DATE */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-neutral-700 mb-1 block">طريقة الدفع <span className="text-red-500">*</span></label>
                    <select
                      value={form.paymentMethod}
                      onChange={e => update('paymentMethod', e.target.value as PaymentMethod)}
                      className={`w-full h-10 px-3 text-sm rounded-md border transition-all focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 text-neutral-700 bg-white ${errors.paymentMethod ? 'border-red-400' : 'border-[#E4E2DC]'}`}
                    >
                      <option value="">اختر طريقة الدفع...</option>
                      <option value="cash">🏦 نقداً</option>
                      <option value="bank_transfer">🏢 تحويل بنكي</option>
                      <option value="paymob">⚡ بايموب</option>
                      <option value="check">📄 شيك</option>
                    </select>
                    {errors.paymentMethod && <p className="text-xs text-red-600 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{errors.paymentMethod}</p>}
                  </div>
                  <div>
                    <label className="text-xs font-medium text-neutral-700 mb-1 block">تاريخ المعاملة <span className="text-red-500">*</span></label>
                    <input
                      type="date"
                      value={form.paymentDate}
                      max={D(0)}
                      onChange={e => update('paymentDate', e.target.value)}
                      className={`w-full h-10 px-3 text-sm rounded-md border transition-all focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 ${errors.paymentDate ? 'border-red-400' : 'border-[#E4E2DC]'}`}
                    />
                    {errors.paymentDate && <p className="text-xs text-red-600 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{errors.paymentDate}</p>}
                  </div>
                </div>

                {/* PAYMOB EXTRA FIELDS */}
                {form.paymentMethod === 'paymob' && form.type === 'payment_received' && (
                  <PaymobExtraFields
                    orderId={form.paymobOrderId}
                    transactionId={form.paymobTransactionId}
                    status={form.paymobStatus}
                    onChange={(field, val) => update(field as keyof TransactionForm, val)}
                  />
                )}
              </div>
            </div>

            {/* SECTION D: INVOICE & RECEIPT */}
            <div className="border-t border-[#E4E2DC] pt-5">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="w-4 h-4 text-neutral-400" />
                <span className="text-sm font-semibold text-neutral-700">الفاتورة والإيصال <span className="text-xs font-normal text-neutral-400">(اختياري)</span></span>
              </div>
              <div className="space-y-4">
                {/* INVOICE NUMBER */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-neutral-700">رقم الفاتورة</label>
                    <button type="button" onClick={() => { update('invoiceNumber', generateInvoiceNumber()); }}
                      className="flex items-center gap-1 text-xs text-[#C9A84C] hover:text-amber-600 transition-colors font-medium">
                      <Sparkles className="w-3 h-3" />توليد تلقائي
                    </button>
                  </div>
                  <input
                    dir="ltr"
                    type="text"
                    value={form.invoiceNumber}
                    onChange={e => update('invoiceNumber', e.target.value)}
                    placeholder="INV-2025-0001"
                    className="w-full h-10 px-3 text-sm font-mono rounded-md border border-[#E4E2DC] focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 text-left"
                  />
                  <p className="text-xs text-neutral-400 mt-1">اترك فارغاً إذا لم تكن هناك فاتورة رسمية</p>
                </div>

                {/* RECEIPT UPLOAD */}
                <div>
                  <label className="text-xs font-medium text-neutral-700 mb-1 block">إيصال الدفع</label>
                  {editPayment?.receiptUrl && !receiptFile ? (
                    <div className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-lg px-3 py-2.5">
                      <FileText className="w-4 h-4 text-green-600 flex-shrink-0" />
                      <span className="text-sm text-green-700 flex-1">إيصال موجود</span>
                      <button type="button" onClick={() => fileInputRef.current?.click()} className="text-xs text-[#0F2544] font-medium hover:underline">استبدال</button>
                      <span className="text-neutral-300">·</span>
                      <button type="button" className="text-xs text-red-500 font-medium hover:underline">حذف</button>
                    </div>
                  ) : receiptFile ? (
                    <div className="flex items-center gap-3 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2.5">
                      <FileText className="w-4 h-4 text-blue-600 flex-shrink-0" />
                      <span className="text-sm text-blue-700 flex-1 truncate">{receiptFile.name}</span>
                      <button type="button" onClick={() => setReceiptFile(null)} className="text-xs text-red-500 hover:underline">إزالة</button>
                    </div>
                  ) : (
                    <div
                      onDragOver={e => { e.preventDefault(); setReceiptDrag(true); }}
                      onDragLeave={() => setReceiptDrag(false)}
                      onDrop={e => { e.preventDefault(); setReceiptDrag(false); const f = e.dataTransfer.files[0]; if (f) setReceiptFile(f); }}
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-xl h-20 flex items-center justify-center cursor-pointer transition-colors ${receiptDrag ? 'border-[#0F2544] bg-[#0F2544]/5' : 'border-[#E4E2DC] hover:border-[#0F2544]/40 hover:bg-neutral-50'}`}
                    >
                      <div className="flex items-center gap-2 text-neutral-400">
                        <Paperclip className="w-4 h-4" />
                        <span className="text-sm">+ إرفاق إيصال</span>
                      </div>
                    </div>
                  )}
                  <input ref={fileInputRef} type="file" accept="image/*,.pdf" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) setReceiptFile(f); }} />
                  <p className="text-xs text-neutral-400 mt-1">PNG أو JPG أو PDF · الحد الأقصى: 5 ميجابايت</p>
                </div>

                {/* NOTES */}
                <div>
                  <label className="text-xs font-medium text-neutral-700 mb-1 block">ملاحظات</label>
                  <textarea
                    rows={2}
                    value={form.notes}
                    onChange={e => update('notes', e.target.value)}
                    placeholder="ملاحظات إضافية على المعاملة..."
                    className="w-full px-3 py-2.5 text-sm rounded-md border border-[#E4E2DC] focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 resize-none leading-relaxed"
                  />
                </div>
              </div>
            </div>

            {/* LIVE PREVIEW */}
            {form.type && form.amount !== '' && typeof form.amount === 'number' && form.amount > 0 && (
              <div className={`rounded-xl p-4 border ${
                form.type === 'fee' ? 'bg-blue-50 border-blue-200' :
                form.type === 'payment_received' ? 'bg-green-50 border-green-200' :
                form.type === 'expense' ? 'bg-amber-50 border-amber-200' :
                'bg-purple-50 border-purple-200'
              }`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getPaymentTypeConfig(form.type).badge}`}>{getPaymentTypeConfig(form.type).label}</span>
                    {selectedCase && <code className="font-mono text-xs bg-white/60 px-2 py-0.5 rounded">{selectedCase.internalFileNumber}</code>}
                  </div>
                  <span className={`font-mono font-bold text-lg ${getPaymentTypeConfig(form.type).amountColor}`}>
                    {getPaymentTypeConfig(form.type).sign}{formatCurrency(form.amount)}
                  </span>
                </div>
                {form.description && <p className="text-xs text-neutral-600 mt-2 truncate">{form.description}</p>}
                {form.paymentDate && <p className="text-xs text-neutral-400 mt-1">{formatDate(form.paymentDate)}</p>}
              </div>
            )}
          </div>

          {/* FOOTER */}
          <div className="flex items-center justify-between px-6 py-4 border-t border-[#E4E2DC] flex-shrink-0 bg-neutral-50 rounded-b-2xl">
            <div className="text-xs text-neutral-400">
              {isDirty && isEditMode && (
                <span className="flex items-center gap-1.5 text-amber-600">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  تغييرات غير محفوظة
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button type="button" onClick={handleClose} className="h-9 px-4 text-sm font-medium text-neutral-600 hover:bg-neutral-200 rounded-lg transition-colors">إلغاء</button>
              <button type="button" onClick={handleSubmit} disabled={isSubmitting}
                className="h-9 px-5 text-sm font-medium bg-[#0F2544] text-white rounded-lg hover:bg-[#071829] disabled:opacity-70 flex items-center gap-2 transition-colors shadow-sm">
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {isSubmitting ? 'جاري الحفظ...' : isEditMode ? 'حفظ التعديلات' : 'تسجيل المعاملة'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {showDirtyGuard && <DirtyCloseGuard onLeave={() => { setShowDirtyGuard(false); onClose(); }} onStay={() => setShowDirtyGuard(false)} />}
      <ToastContainer toasts={toast.toasts} />
    </>
  );
}

// ─── PAGE WRAPPER (demo) ─────────────────────────────────────────────────────

function devReducer(s: DevControlsState, p: Partial<DevControlsState>): DevControlsState { return { ...s, ...p }; }

export default function RecordPaymentPage() {
  const [devState, devDispatch] = useReducer(devReducer, {
    mode: 'create', hasPreSelectedCase: false, preSelectedType: null, simulateError: false,
  });
  const [dialogOpen, setDialogOpen] = useState(true);

  const editPayment = devState.mode === 'edit' ? MOCK_EDIT_PAYMENT : null;
  const preCase = devState.hasPreSelectedCase ? MOCK_CASES_REF[3]!._id : undefined;

  return (
    <div className="min-h-screen bg-[#F8F7F4]" dir="rtl">
      <Sidebar />
      <TopBar />
      <main className="mr-[260px] mt-14 px-8 py-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-[22px] font-bold text-[#0F2544]">الشؤون المالية</h1>
            <p className="text-sm text-neutral-500 mt-1">سجل المعاملات المالية للمكتب</p>
          </div>
          <button onClick={() => setDialogOpen(true)} className="h-9 px-4 text-sm font-medium bg-[#0F2544] text-white rounded-md hover:bg-[#071829] flex items-center gap-2">
            <Plus className="w-4 h-4" />تسجيل معاملة
          </button>
        </div>

        {/* Trigger tiles */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'تسجيل معاملة (من الصفحة الرئيسية)',  mode: 'create' as const, noCase: true },
            { label: 'تسجيل دفعة (من جدول الذمم المدينة)', mode: 'create' as const, noCase: false },
            { label: 'تعديل معاملة موجودة',                mode: 'edit' as const,   noCase: false },
          ].map((t, i) => (
            <button key={i} onClick={() => {
              devDispatch({ mode: t.mode, hasPreSelectedCase: !t.noCase });
              setDialogOpen(true);
            }} className="bg-white border border-[#E4E2DC] rounded-xl p-5 text-right hover:border-[#0F2544]/30 hover:shadow-md transition-all group">
              <div className="w-9 h-9 rounded-lg bg-[#0F2544]/5 flex items-center justify-center mb-3 group-hover:bg-[#0F2544]/10 transition-colors">
                {t.mode === 'edit' ? <Pencil className="w-4 h-4 text-[#0F2544]" /> : <Plus className="w-4 h-4 text-[#0F2544]" />}
              </div>
              <div className="text-sm font-semibold text-neutral-800">{t.label}</div>
              <div className="text-xs text-neutral-400 mt-1">{t.mode === 'edit' ? 'p6 — دفعة أولى من قضية التوريد' : t.noCase ? 'بدون تحديد قضية مسبق' : 'قضية MLF-2025-061 محددة مسبقاً'}</div>
            </button>
          ))}
        </div>
      </main>

      <RecordPaymentDialog
        isOpen={dialogOpen}
        onClose={() => setDialogOpen(false)}
        caseId={devState.hasPreSelectedCase ? preCase : undefined}
        editPayment={editPayment}
        simulateError={devState.simulateError}
      />
      <DevControls state={devState} dispatch={devDispatch} />
    </div>
  );
}

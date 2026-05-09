'use client';

import React, { useState, useReducer, useEffect, useMemo } from 'react';
import {
  LayoutDashboard, Users, ScrollText, Briefcase, CalendarDays,
  CheckSquare, Wallet, Settings2, LogOut, Search, Bell,
  Plus, Download, Eye, Pencil, Trash2, FileText, MoreHorizontal,
  AlertTriangle, AlertCircle, ChevronLeft, ChevronDown, ChevronUp,
  Copy, Check, X, Loader2, RotateCcw, Receipt, ChevronsLeft, ChevronsRight,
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

interface PaymentsFilters {
  search: string;
  type: string;
  paymentMethod: string;
  caseId: string;
  clientId: string;
  dateFrom: string;
  dateTo: string;
  invoiceOnly: boolean;
}

interface PaymentsUiState {
  dialogMode: 'record'|'edit'|'invoice'|'delete'|null;
  selectedPaymentId: string | null;
  filters: PaymentsFilters;
  pagination: { page: number; limit: number; };
  showAdvancedFilters: boolean;
}

type PaymentsUiAction =
  | { type: 'SET_FILTER'; payload: Partial<PaymentsFilters> }
  | { type: 'CLEAR_FILTERS' }
  | { type: 'SET_PAGE'; payload: number }
  | { type: 'OPEN_RECORD' }
  | { type: 'OPEN_EDIT'; payload: string }
  | { type: 'OPEN_INVOICE'; payload: string }
  | { type: 'OPEN_DELETE'; payload: string }
  | { type: 'CLOSE_DIALOG' }
  | { type: 'TOGGLE_ADVANCED' };

interface DevControlsState {
  simulateLoading: boolean;
  simulateError: boolean;
  simulateEmpty: boolean;
}

// ─── HELPERS ─────────────────────────────────────────────────────────────────

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 }).format(amount);
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('ar-EG', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function formatRelativeTime(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days === 0) return 'اليوم';
  if (days === 1) return 'أمس';
  if (days < 7)  return `منذ ${days} أيام`;
  if (days < 30) return `منذ ${Math.floor(days / 7)} أسابيع`;
  return `منذ ${Math.floor(days / 30)} أشهر`;
}

function getPaymentTypeConfig(type: PaymentType) {
  const map: Record<PaymentType, { label: string; badge: string; amountColor: string; sign: string; rowTint: string }> = {
    fee:              { label: 'أتعاب',        badge: 'bg-blue-100 text-blue-800',    amountColor: 'text-[#0F2544]',   sign: '',  rowTint: 'bg-blue-50/30'   },
    payment_received: { label: 'دفعة مستلمة', badge: 'bg-green-100 text-green-800',  amountColor: 'text-[#1A7F5A]',   sign: '+', rowTint: 'bg-green-50/30'  },
    expense:          { label: 'مصروف',        badge: 'bg-orange-100 text-orange-800',amountColor: 'text-amber-700',   sign: '-', rowTint: 'bg-amber-50/20'  },
    refund:           { label: 'استرداد',      badge: 'bg-purple-100 text-purple-800',amountColor: 'text-purple-700',  sign: '-', rowTint: 'bg-purple-50/20' },
  };
  return map[type];
}

function getMethodConfig(method: PaymentMethod) {
  const map: Record<PaymentMethod, { label: string; badge: string }> = {
    cash:          { label: 'نقداً',       badge: 'bg-neutral-100 text-neutral-600' },
    bank_transfer: { label: 'تحويل بنكي', badge: 'bg-blue-100 text-blue-700'       },
    check:         { label: 'شيك',         badge: 'bg-amber-100 text-amber-700'     },
    paymob:        { label: 'بايموب',      badge: 'bg-orange-100 text-orange-700'   },
  };
  return map[method];
}

// ─── MOCK DATA ────────────────────────────────────────────────────────────────

const D = (days: number): string => new Date(Date.now() + days * 86400000).toISOString().split('T')[0] ?? '';

const MOCK_LAWYERS: IUserRef[] = [
  { _id: 'u1', firstName: 'محمد',  lastName: 'السيد' },
  { _id: 'u2', firstName: 'رامي',  lastName: 'حسن'   },
  { _id: 'u3', firstName: 'نورا',  lastName: 'أحمد'  },
];

const MOCK_CASES_REF: ICaseRef[] = [
  { _id:'c1', internalFileNumber:'MLF-2025-047', caseSubject:'نزاع تجاري على عقد توريد', caseType:'تجاري', status:'active',   client:{ _id:'cl2', fullNameAr:'شركة النيل للتجارة والتصدير', clientType:'company'    }, responsibleLawyer: MOCK_LAWYERS[0]! },
  { _id:'c2', internalFileNumber:'MLF-2025-031', caseSubject:'دعوى إخلاء مسكن',          caseType:'مدني',  status:'adjourned', client:{ _id:'cl1', fullNameAr:'أحمد منصور كمال',            clientType:'individual' }, responsibleLawyer: MOCK_LAWYERS[1]! },
  { _id:'c3', internalFileNumber:'MLF-2024-089', caseSubject:'استئناف حكم ابتدائي',       caseType:'تجاري', status:'won',       client:{ _id:'cl2', fullNameAr:'شركة النيل للتجارة والتصدير', clientType:'company'    }, responsibleLawyer: MOCK_LAWYERS[0]! },
  { _id:'c4', internalFileNumber:'MLF-2025-061', caseSubject:'مطالبة بدين — شيك مرتجع', caseType:'جنائي', status:'active',   client:{ _id:'cl4', fullNameAr:'خالد إبراهيم ناصر',           clientType:'individual' }, responsibleLawyer: MOCK_LAWYERS[0]! },
  { _id:'c5', internalFileNumber:'MLF-2023-008', caseSubject:'طعن بالنقض — نزاع عقاري', caseType:'عقاري', status:'lost',     client:{ _id:'cl5', fullNameAr:'مجموعة الفجر للاستثمار',      clientType:'company'    }, responsibleLawyer: MOCK_LAWYERS[0]! },
];

const MOCK_CLIENTS_REF: IClientRef[] = [
  { _id:'cl1', fullNameAr:'أحمد منصور كمال',                clientType:'individual', phone:'+201012345678' },
  { _id:'cl2', fullNameAr:'شركة النيل للتجارة والتصدير',    clientType:'company',    phone:'+20222345678',  companyName:'شركة النيل' },
  { _id:'cl4', fullNameAr:'خالد إبراهيم ناصر',             clientType:'individual', phone:'+201567890123' },
  { _id:'cl5', fullNameAr:'مجموعة الفجر للاستثمار العقاري', clientType:'company',    phone:'+20333456789',  companyName:'مجموعة الفجر' },
];

const ALL_PAYMENTS: IPayment[] = [
  { _id:'p1',  tenant:'t1', case:MOCK_CASES_REF[0]!, client:MOCK_CLIENTS_REF[1]!, type:'fee',              amount:15000, currency:'EGP', description:'أتعاب المحاكمة — الدرجة الابتدائية',              paymentMethod:'cash',          paymentDate:D(-90),  invoiceNumber:null,            receiptUrl:null, recordedBy:MOCK_LAWYERS[0]!, createdAt:D(-90),  updatedAt:D(-90)  },
  { _id:'p2',  tenant:'t1', case:MOCK_CASES_REF[1]!, client:MOCK_CLIENTS_REF[0]!, type:'fee',              amount:6000,  currency:'EGP', description:'أتعاب قضية الإخلاء — درجة ابتدائية',             paymentMethod:'cash',          paymentDate:D(-75),  invoiceNumber:null,            receiptUrl:null, recordedBy:MOCK_LAWYERS[1]!, createdAt:D(-75),  updatedAt:D(-75)  },
  { _id:'p3',  tenant:'t1', case:MOCK_CASES_REF[2]!, client:MOCK_CLIENTS_REF[1]!, type:'fee',              amount:22000, currency:'EGP', description:'أتعاب قضية الاستئناف — كاملة',                   paymentMethod:'bank_transfer',  paymentDate:D(-60),  invoiceNumber:null,            receiptUrl:null, recordedBy:MOCK_LAWYERS[0]!, createdAt:D(-60),  updatedAt:D(-60)  },
  { _id:'p4',  tenant:'t1', case:MOCK_CASES_REF[4]!, client:MOCK_CLIENTS_REF[3]!, type:'fee',              amount:35000, currency:'EGP', description:'أتعاب قضية النقض — الدرجة العليا',                paymentMethod:'bank_transfer',  paymentDate:D(-180), invoiceNumber:null,            receiptUrl:null, recordedBy:MOCK_LAWYERS[0]!, createdAt:D(-180), updatedAt:D(-180) },
  { _id:'p5',  tenant:'t1', case:MOCK_CASES_REF[3]!, client:MOCK_CLIENTS_REF[2]!, type:'fee',              amount:4500,  currency:'EGP', description:'أتعاب قضية الشيك المرتجع',                       paymentMethod:'cash',          paymentDate:D(-30),  invoiceNumber:null,            receiptUrl:null, recordedBy:MOCK_LAWYERS[0]!, createdAt:D(-30),  updatedAt:D(-30)  },
  { _id:'p6',  tenant:'t1', case:MOCK_CASES_REF[0]!, client:MOCK_CLIENTS_REF[1]!, type:'payment_received', amount:8000,  currency:'EGP', description:'دفعة أولى من أتعاب قضية التوريد',               paymentMethod:'bank_transfer',  paymentDate:D(-85),  invoiceNumber:'INV-2025-0041', receiptUrl:'#', recordedBy:MOCK_LAWYERS[0]!, createdAt:D(-85),  updatedAt:D(-85)  },
  { _id:'p7',  tenant:'t1', case:MOCK_CASES_REF[2]!, client:MOCK_CLIENTS_REF[1]!, type:'payment_received', amount:22000, currency:'EGP', description:'سداد كامل أتعاب قضية الاستئناف',                paymentMethod:'bank_transfer',  paymentDate:D(-55),  invoiceNumber:'INV-2024-0187', receiptUrl:'#', recordedBy:MOCK_LAWYERS[0]!, createdAt:D(-55),  updatedAt:D(-55)  },
  { _id:'p8',  tenant:'t1', case:MOCK_CASES_REF[4]!, client:MOCK_CLIENTS_REF[3]!, type:'payment_received', amount:35000, currency:'EGP', description:'سداد كامل أتعاب قضية النقض',                    paymentMethod:'check',          paymentDate:D(-170), invoiceNumber:'INV-2023-0158', receiptUrl:'#', recordedBy:MOCK_LAWYERS[0]!, createdAt:D(-170), updatedAt:D(-170) },
  { _id:'p9',  tenant:'t1', case:MOCK_CASES_REF[1]!, client:MOCK_CLIENTS_REF[0]!, type:'payment_received', amount:6000,  currency:'EGP', description:'سداد أتعاب قضية الإخلاء كاملة',                 paymentMethod:'cash',          paymentDate:D(-70),  invoiceNumber:'INV-2025-0038', receiptUrl:null, recordedBy:MOCK_LAWYERS[1]!, createdAt:D(-70),  updatedAt:D(-70)  },
  { _id:'p10', tenant:'t1', case:MOCK_CASES_REF[0]!, client:MOCK_CLIENTS_REF[1]!, type:'payment_received', amount:5000,  currency:'EGP', description:'دفعة ثانية — قضية التوريد',                     paymentMethod:'paymob',         paymentDate:D(-20),  invoiceNumber:'INV-2025-0058', receiptUrl:'#', recordedBy:MOCK_LAWYERS[0]!, createdAt:D(-20),  updatedAt:D(-20)  },
  { _id:'p11', tenant:'t1', case:MOCK_CASES_REF[0]!, client:MOCK_CLIENTS_REF[1]!, type:'expense',          amount:1200,  currency:'EGP', description:'رسوم دمغة وقيد المحكمة التجارية',               paymentMethod:'cash',          paymentDate:D(-89),  invoiceNumber:null,            receiptUrl:null, recordedBy:MOCK_LAWYERS[1]!, createdAt:D(-89),  updatedAt:D(-89)  },
  { _id:'p12', tenant:'t1', case:MOCK_CASES_REF[0]!, client:MOCK_CLIENTS_REF[1]!, type:'expense',          amount:400,   currency:'EGP', description:'رسوم إعلان قضائي — إعلان الخصم',               paymentMethod:'cash',          paymentDate:D(-80),  invoiceNumber:null,            receiptUrl:null, recordedBy:MOCK_LAWYERS[1]!, createdAt:D(-80),  updatedAt:D(-80)  },
  { _id:'p13', tenant:'t1', case:MOCK_CASES_REF[2]!, client:MOCK_CLIENTS_REF[1]!, type:'expense',          amount:2800,  currency:'EGP', description:'رسوم قيد الاستئناف وطوابع دمغة',               paymentMethod:'cash',          paymentDate:D(-59),  invoiceNumber:null,            receiptUrl:null, recordedBy:MOCK_LAWYERS[0]!, createdAt:D(-59),  updatedAt:D(-59)  },
  { _id:'p14', tenant:'t1', case:MOCK_CASES_REF[4]!, client:MOCK_CLIENTS_REF[3]!, type:'expense',          amount:5200,  currency:'EGP', description:'رسوم الطعن بالنقض والإعلانات القضائية',         paymentMethod:'bank_transfer',  paymentDate:D(-179), invoiceNumber:null,            receiptUrl:null, recordedBy:MOCK_LAWYERS[0]!, createdAt:D(-179), updatedAt:D(-179) },
  { _id:'p15', tenant:'t1', case:MOCK_CASES_REF[3]!, client:MOCK_CLIENTS_REF[2]!, type:'refund',           amount:1500,  currency:'EGP', description:'استرداد جزء من الدفعة المقدمة — تسوية الأتعاب', paymentMethod:'cash',          paymentDate:D(-10),  invoiceNumber:null,            receiptUrl:null, recordedBy:MOCK_LAWYERS[0]!, createdAt:D(-10),  updatedAt:D(-10)  },
  { _id:'p16', tenant:'t1', case:MOCK_CASES_REF[0]!, client:MOCK_CLIENTS_REF[1]!, type:'payment_received', amount:2000,  currency:'EGP', description:'دفعة ثالثة — أتعاب التوريد',                   paymentMethod:'bank_transfer',  paymentDate:D(-5),   invoiceNumber:'INV-2025-0071', receiptUrl:'#', recordedBy:MOCK_LAWYERS[0]!, createdAt:D(-5),   updatedAt:D(-5)   },
];

// ─── MOCK HOOKS ───────────────────────────────────────────────────────────────

function useGetPaymentsQuery(opts: { simulateLoading: boolean; simulateError: boolean; simulateEmpty: boolean }) {
  const [state, setState] = useState<{ data: IPayment[] | undefined; isLoading: boolean; isError: boolean }>({ data: undefined, isLoading: true, isError: false });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    setState({ data: undefined, isLoading: true, isError: false });
    const t = setTimeout(() => {
      if (opts.simulateError) { setState({ data: undefined, isLoading: false, isError: true }); return; }
      setState({ data: opts.simulateEmpty ? [] : ALL_PAYMENTS, isLoading: false, isError: false });
    }, opts.simulateLoading ? 99999 : 1200);
    return () => clearTimeout(t);
  }, [opts.simulateError, opts.simulateLoading, opts.simulateEmpty, tick]);
  return { ...state, refetch: () => setTick(t => t + 1) };
}

function useDeletePaymentMutation(): [(id: string) => { unwrap: () => Promise<void> }, { isLoading: boolean }] {
  const [isLoading, setIsLoading] = useState(false);
  const mutate = (id: string) => ({ unwrap: async () => { setIsLoading(true); await new Promise(r => setTimeout(r, 1000)); setIsLoading(false); } });
  return [mutate, { isLoading }];
}

function useGenerateInvoiceMutation(): [(id: string) => { unwrap: () => Promise<void> }, { isLoading: boolean }] {
  const [isLoading, setIsLoading] = useState(false);
  const mutate = (_id: string) => ({ unwrap: async () => { setIsLoading(true); await new Promise(r => setTimeout(r, 1200)); setIsLoading(false); } });
  return [mutate, { isLoading }];
}

// ─── REDUCERS ─────────────────────────────────────────────────────────────────

const initialFilters: PaymentsFilters = { search: '', type: '', paymentMethod: '', caseId: '', clientId: '', dateFrom: '', dateTo: '', invoiceOnly: false };

const initialUiState: PaymentsUiState = {
  dialogMode: null, selectedPaymentId: null,
  filters: initialFilters,
  pagination: { page: 1, limit: 5 },
  showAdvancedFilters: false,
};

function uiReducer(state: PaymentsUiState, action: PaymentsUiAction): PaymentsUiState {
  switch (action.type) {
    case 'SET_FILTER':   return { ...state, filters: { ...state.filters, ...action.payload }, pagination: { ...state.pagination, page: 1 } };
    case 'CLEAR_FILTERS': return { ...state, filters: initialFilters, pagination: { ...state.pagination, page: 1 } };
    case 'SET_PAGE':     return { ...state, pagination: { ...state.pagination, page: action.payload } };
    case 'OPEN_RECORD':  return { ...state, dialogMode: 'record', selectedPaymentId: null };
    case 'OPEN_EDIT':    return { ...state, dialogMode: 'edit', selectedPaymentId: action.payload };
    case 'OPEN_INVOICE': return { ...state, dialogMode: 'invoice', selectedPaymentId: action.payload };
    case 'OPEN_DELETE':  return { ...state, dialogMode: 'delete', selectedPaymentId: action.payload };
    case 'CLOSE_DIALOG': return { ...state, dialogMode: null, selectedPaymentId: null };
    case 'TOGGLE_ADVANCED': return { ...state, showAdvancedFilters: !state.showAdvancedFilters };
    default: return state;
  }
}

function devReducer(state: DevControlsState, patch: Partial<DevControlsState>): DevControlsState {
  return { ...state, ...patch };
}

// ─── TOAST (minimal inline) ───────────────────────────────────────────────────

interface Toast { id: number; type: 'success'|'error'|'info'; title: string; desc?: string; }

function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const add = (type: Toast['type'], title: string, desc?: string) => {
    const id = Date.now();
    setToasts(ts => [...ts, { id, type, title, desc }]);
    setTimeout(() => setToasts(ts => ts.filter(t => t.id !== id)), type === 'error' ? 6000 : 4000);
  };
  return { toasts, success: (t: string, d?: string) => add('success', t, d), error: (t: string, d?: string) => add('error', t, d), info: (t: string, d?: string) => add('info', t, d) };
}

function ToastContainer({ toasts }: { toasts: Toast[] }) {
  if (!toasts.length) return null;
  return (
    <div className="fixed bottom-4 left-4 z-[100] flex flex-col gap-2" style={{ maxWidth: 360 }}>
      {toasts.map(t => (
        <div key={t.id} className={`flex items-start gap-3 rounded-lg border px-4 py-3 shadow-lg bg-white text-sm ${t.type === 'success' ? 'border-green-200' : t.type === 'error' ? 'border-red-200' : 'border-blue-200'}`}>
          <div className={`w-5 h-5 flex-shrink-0 mt-0.5 rounded-full flex items-center justify-center ${t.type === 'success' ? 'bg-green-100' : t.type === 'error' ? 'bg-red-100' : 'bg-blue-100'}`}>
            {t.type === 'success' ? <Check className="w-3 h-3 text-green-600" /> : t.type === 'error' ? <X className="w-3 h-3 text-red-600" /> : <AlertCircle className="w-3 h-3 text-blue-600" />}
          </div>
          <div>
            <div className="font-medium text-neutral-800">{t.title}</div>
            {t.desc && <div className="text-xs text-neutral-500 mt-0.5">{t.desc}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── SKELETON ─────────────────────────────────────────────────────────────────

function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse bg-neutral-200 rounded-md ${className}`} />;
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
          <div className="w-10 h-10 rounded-lg bg-[#C9A84C]/20 flex items-center justify-center flex-shrink-0">
            <ScaleIcon className="w-5 h-5 text-[#C9A84C]" />
          </div>
          <div><div className="text-sm font-semibold text-white">مكتب الحق للمحاماة</div><div className="text-xs text-white/50">Al-Haq Law</div></div>
        </div>
      </div>
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {nav.map(item => (
          <div key={item.label} className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium cursor-pointer transition-colors ${'active' in item && item.active ? 'bg-white/10 text-[#C9A84C]' : 'text-white/60 hover:text-white hover:bg-white/5'}`}>
            <item.icon className="w-4 h-4 flex-shrink-0" />{item.label}
          </div>
        ))}
        <div className="border-t border-white/10 my-3" />
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium cursor-pointer text-white/60 hover:text-white hover:bg-white/5">
          <Settings2 className="w-4 h-4" />الإعدادات
        </div>
      </nav>
      <div className="p-4 border-t border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#C9A84C]/30 flex items-center justify-center text-[#C9A84C] text-xs font-bold flex-shrink-0">م</div>
          <div className="flex-1 min-w-0"><div className="text-sm font-medium text-white truncate">محمد السيد</div><div className="text-xs text-white/40">مدير المكتب</div></div>
          <LogOut className="w-4 h-4 text-white/30 hover:text-white cursor-pointer" />
        </div>
      </div>
    </div>
  );
}

// ─── TOP BAR ─────────────────────────────────────────────────────────────────

function TopBar() {
  return (
    <div className="fixed top-0 right-[260px] left-0 h-14 bg-white border-b border-[#E4E2DC] flex items-center justify-between px-6 z-30" dir="rtl">
      <div className="flex items-center gap-1.5 text-sm text-neutral-500">
        <span className="text-[#0F2544] font-medium">الرئيسية</span>
        <ChevronLeft className="w-3.5 h-3.5" /><span>الشؤون المالية</span>
        <ChevronLeft className="w-3.5 h-3.5" /><span className="text-neutral-700">سجل المعاملات</span>
      </div>
      <div className="flex items-center gap-3">
        <div className="relative"><Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400" /><input placeholder="بحث..." className="h-8 pr-9 pl-3 text-sm rounded-md border border-[#E4E2DC] focus:outline-none w-44" /></div>
        <button className="relative h-8 w-8 flex items-center justify-center rounded-md border border-[#E4E2DC] text-neutral-500 hover:bg-neutral-50"><Bell className="w-4 h-4" /><span className="absolute -top-1 -left-1 w-4 h-4 bg-red-500 rounded-full text-white text-[10px] flex items-center justify-center">٣</span></button>
        <div className="w-8 h-8 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[#0F2544] text-xs font-bold">م</div>
      </div>
    </div>
  );
}

// ─── FINANCIAL SUMMARY BAR ────────────────────────────────────────────────────

function FinancialSummaryBar({ payments }: { payments: IPayment[] }) {
  const totals = useMemo(() => ({
    fee:              payments.filter(p => p.type === 'fee').reduce((s, p) => s + p.amount, 0),
    payment_received: payments.filter(p => p.type === 'payment_received').reduce((s, p) => s + p.amount, 0),
    expense:          payments.filter(p => p.type === 'expense').reduce((s, p) => s + p.amount, 0),
    refund:           payments.filter(p => p.type === 'refund').reduce((s, p) => s + p.amount, 0),
  }), [payments]);

  const cells = [
    { label: 'إجمالي الأتعاب',  value: totals.fee,              color: 'text-[#0F2544]' },
    { label: 'إجمالي المحصّل',  value: totals.payment_received, color: 'text-[#1A7F5A]' },
    { label: 'إجمالي المصروفات',value: totals.expense,          color: 'text-amber-700'  },
    { label: 'الاستردادات',     value: totals.refund,           color: 'text-purple-700' },
  ];

  return (
    <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm p-4 mb-4">
      <div className="grid grid-cols-4 gap-4 divide-x divide-x-reverse divide-[#E4E2DC]">
        {cells.map((c, i) => (
          <div key={i} className={`${i > 0 ? 'pr-4' : ''}`}>
            <div className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-1">{c.label}</div>
            <div className={`text-lg font-bold font-mono ${c.color}`}>{formatCurrency(c.value)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── SUMMARY PILLS ────────────────────────────────────────────────────────────

interface SummaryPillsProps { payments: IPayment[]; activeType: string; onFilter: (type: string) => void; }

function SummaryPills({ payments, activeType, onFilter }: SummaryPillsProps) {
  const counts = useMemo(() => ({
    all:              payments.length,
    fee:              payments.filter(p => p.type === 'fee').length,
    payment_received: payments.filter(p => p.type === 'payment_received').length,
    expense:          payments.filter(p => p.type === 'expense').length,
    refund:           payments.filter(p => p.type === 'refund').length,
  }), [payments]);

  const pills = [
    { key: '',               label: `${counts.all} معاملة إجمالاً`,     cls: 'bg-neutral-50 border-neutral-200 text-neutral-600' },
    { key: 'fee',            label: `${counts.fee} أتعاب`,              cls: 'bg-blue-50 border-blue-200 text-blue-700' },
    { key: 'payment_received', label: `${counts.payment_received} مدفوعات مستلمة`, cls: 'bg-green-50 border-green-200 text-green-700' },
    { key: 'expense',        label: `${counts.expense} مصروفات`,        cls: 'bg-amber-50 border-amber-200 text-amber-700' },
    { key: 'refund',         label: `${counts.refund} استردادات`,       cls: 'bg-purple-50 border-purple-200 text-purple-700' },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2 mb-4">
      {pills.map(p => (
        <button
          key={p.key}
          onClick={() => onFilter(p.key)}
          className={`px-3 py-1.5 rounded-full border text-xs font-medium transition-all ${p.cls} ${activeType === p.key ? 'ring-2 ring-offset-1 ring-[#0F2544]/20 font-semibold' : 'opacity-80 hover:opacity-100'}`}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}

// ─── FILTERS ROW ─────────────────────────────────────────────────────────────

interface FiltersRowProps { filters: PaymentsFilters; showAdvanced: boolean; onToggleAdvanced: () => void; onFilter: (f: Partial<PaymentsFilters>) => void; onClear: () => void; filteredCount: number; totalCount: number; }

function FiltersRow({ filters, showAdvanced, onToggleAdvanced, onFilter, onClear, filteredCount, totalCount }: FiltersRowProps) {
  const hasActive = filters.search || filters.type || filters.paymentMethod || filters.caseId || filters.clientId || filters.dateFrom || filters.dateTo || filters.invoiceOnly;
  return (
    <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm p-4 mb-4">
      {/* Row 1 */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            value={filters.search}
            onChange={e => onFilter({ search: e.target.value })}
            placeholder="ابحث بوصف المعاملة أو رقم الملف أو اسم الموكل أو رقم الفاتورة..."
            className="w-full h-10 pr-9 pl-3 text-sm rounded-md border border-[#E4E2DC] focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20"
          />
        </div>
        <select value={filters.type} onChange={e => onFilter({ type: e.target.value })} className="h-10 px-3 text-sm rounded-md border border-[#E4E2DC] focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 text-neutral-700 bg-white min-w-[150px]">
          <option value="">نوع المعاملة: الكل</option>
          <option value="fee">أتعاب</option>
          <option value="payment_received">دفعة مستلمة</option>
          <option value="expense">مصروف</option>
          <option value="refund">استرداد</option>
        </select>
        <select value={filters.paymentMethod} onChange={e => onFilter({ paymentMethod: e.target.value })} className="h-10 px-3 text-sm rounded-md border border-[#E4E2DC] focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 text-neutral-700 bg-white min-w-[150px]">
          <option value="">طريقة الدفع: الكل</option>
          <option value="cash">نقداً</option>
          <option value="bank_transfer">تحويل بنكي</option>
          <option value="check">شيك</option>
          <option value="paymob">بايموب</option>
        </select>
        <label className="flex items-center gap-2 cursor-pointer select-none shrink-0">
          <div onClick={() => onFilter({ invoiceOnly: !filters.invoiceOnly })} className={`w-10 h-5 rounded-full relative transition-colors ${filters.invoiceOnly ? 'bg-[#0F2544]' : 'bg-neutral-200'}`}>
            <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-all ${filters.invoiceOnly ? 'right-0.5' : 'left-0.5'}`} />
          </div>
          <span className="text-sm text-neutral-600">ذات فاتورة فقط</span>
        </label>
        <button onClick={onToggleAdvanced} className="flex items-center gap-1.5 h-10 px-3 text-sm text-neutral-500 border border-[#E4E2DC] rounded-md hover:bg-neutral-50 transition-colors">
          فلاتر إضافية {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Row 2 (collapsible) */}
      {showAdvanced && (
        <div className="flex items-center gap-3 flex-wrap mt-3 pt-3 border-t border-[#E4E2DC]">
          <select value={filters.caseId} onChange={e => onFilter({ caseId: e.target.value })} className="h-10 px-3 text-sm rounded-md border border-[#E4E2DC] focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 text-neutral-700 bg-white min-w-[200px]">
            <option value="">القضية: الكل</option>
            {MOCK_CASES_REF.map(c => <option key={c._id} value={c._id}>{c.internalFileNumber} — {c.caseSubject.slice(0, 22)}</option>)}
          </select>
          <select value={filters.clientId} onChange={e => onFilter({ clientId: e.target.value })} className="h-10 px-3 text-sm rounded-md border border-[#E4E2DC] focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 text-neutral-700 bg-white min-w-[180px]">
            <option value="">الموكل: الكل</option>
            {MOCK_CLIENTS_REF.map(c => <option key={c._id} value={c._id}>{c.fullNameAr}</option>)}
          </select>
          <div className="flex items-center gap-2">
            <span className="text-sm text-neutral-500 shrink-0">من</span>
            <input type="date" value={filters.dateFrom} onChange={e => onFilter({ dateFrom: e.target.value })} className="h-10 px-3 text-sm rounded-md border border-[#E4E2DC] focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20" />
            <span className="text-sm text-neutral-500 shrink-0">إلى</span>
            <input type="date" value={filters.dateTo} onChange={e => onFilter({ dateTo: e.target.value })} className="h-10 px-3 text-sm rounded-md border border-[#E4E2DC] focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20" />
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between mt-3 pt-2">
        <span className="text-xs text-neutral-400">عرض <span className="font-semibold text-neutral-600">{filteredCount}</span> من أصل <span className="font-semibold text-neutral-600">{totalCount}</span> معاملة</span>
        {hasActive && (
          <button onClick={onClear} className="flex items-center gap-1.5 text-xs text-neutral-500 hover:text-red-600 transition-colors">
            <X className="w-3.5 h-3.5" />مسح الفلاتر
          </button>
        )}
      </div>
    </div>
  );
}

// ─── INVOICE NUMBER CELL ──────────────────────────────────────────────────────

function InvoiceNumberCell({ invoiceNumber }: { invoiceNumber?: string | null }) {
  const [copied, setCopied] = useState(false);
  if (!invoiceNumber) return <span className="text-neutral-300 text-sm">—</span>;
  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(invoiceNumber).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="flex items-center gap-1.5">
      <code className="font-mono text-xs bg-neutral-100 px-1.5 py-0.5 rounded text-neutral-600">{invoiceNumber}</code>
      <button onClick={handleCopy} title={copied ? 'تم النسخ' : 'نسخ'} className="text-neutral-400 hover:text-neutral-600 transition-colors">
        {copied ? <Check className="w-3 h-3 text-green-600" /> : <Copy className="w-3 h-3" />}
      </button>
    </div>
  );
}

// ─── DROPDOWN MENU ────────────────────────────────────────────────────────────

interface DropdownItem { label: string; icon: React.ReactNode; onClick: () => void; danger?: boolean; disabled?: boolean; dividerBefore?: boolean; }

function ActionDropdown({ items }: { items: DropdownItem[] }) {
  const [open, setOpen] = useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);
  return (
    <div ref={ref} className="relative" onClick={e => e.stopPropagation()}>
      <button onClick={() => setOpen(o => !o)} className="h-8 w-8 flex items-center justify-center rounded-md text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 transition-colors">
        <MoreHorizontal className="w-4 h-4" />
      </button>
      {open && (
        <div className="absolute left-0 top-9 z-50 bg-white border border-[#E4E2DC] rounded-lg shadow-lg py-1 min-w-[160px]" dir="rtl">
          {items.map((item, i) => (
            <React.Fragment key={i}>
              {item.dividerBefore && <div className="border-t border-[#E4E2DC] my-1" />}
              <button
                disabled={item.disabled}
                onClick={() => { item.onClick(); setOpen(false); }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm transition-colors ${item.disabled ? 'opacity-40 cursor-not-allowed' : item.danger ? 'text-red-600 hover:bg-red-50' : 'text-neutral-700 hover:bg-neutral-50'}`}
              >
                <span className="w-4 h-4 flex-shrink-0">{item.icon}</span>{item.label}
              </button>
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── DELETE DIALOG ────────────────────────────────────────────────────────────

interface DeletePaymentDialogProps { payment: IPayment | null; isOpen: boolean; onClose: () => void; onConfirm: () => Promise<void>; isDeleting: boolean; }

function DeletePaymentDialog({ payment, isOpen, onClose, onConfirm, isDeleting }: DeletePaymentDialogProps) {
  if (!isOpen || !payment) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" dir="rtl">
      <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-xl w-full max-w-sm mx-4">
        <div className="flex items-center gap-3 px-5 py-4 bg-red-50 rounded-t-xl border-b border-red-100">
          <div className="w-9 h-9 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0"><Trash2 className="w-5 h-5 text-red-600" /></div>
          <h2 className="text-[16px] font-semibold text-red-800">حذف المعاملة</h2>
        </div>
        <div className="px-5 py-4 space-y-3">
          <p className="text-sm text-neutral-700">هل تريد حذف هذه المعاملة؟ لا يمكن التراجع عن هذا الإجراء.</p>
          <div className="bg-neutral-50 border border-[#E4E2DC] rounded-md px-3 py-2 text-xs">
            <div className="font-medium text-neutral-700 mb-0.5">{payment.description}</div>
            <div className="text-neutral-500">{formatCurrency(payment.amount)} · {formatDate(payment.paymentDate)}</div>
          </div>
          {payment.type === 'fee' && (
            <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-md px-3 py-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-700">حذف سجل الأتعاب سيؤثر على إجمالي الأتعاب المرتبطة بالقضية.</p>
            </div>
          )}
        </div>
        <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-[#E4E2DC]">
          <button onClick={onClose} className="h-9 px-4 text-sm font-medium text-neutral-600 hover:bg-neutral-100 rounded-md transition-colors">إلغاء</button>
          <button onClick={onConfirm} disabled={isDeleting} className="h-9 px-4 text-sm font-medium bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-70 flex items-center gap-2">
            {isDeleting && <Loader2 className="w-4 h-4 animate-spin" />}
            {isDeleting ? 'جاري الحذف...' : 'حذف نهائياً'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── RECORD PAYMENT DIALOG (inline 8.3) ──────────────────────────────────────

interface RecordPaymentDialogProps { isOpen: boolean; mode: 'record'|'edit'; payment?: IPayment | null; onClose: () => void; onSave: () => Promise<void>; isSaving: boolean; }

function RecordPaymentDialog({ isOpen, mode, payment, onClose, onSave, isSaving }: RecordPaymentDialogProps) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" dir="rtl">
      <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-xl w-full max-w-lg mx-4">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4E2DC]">
          <h2 className="text-[18px] font-semibold text-[#0F2544]">{mode === 'edit' ? 'تعديل المعاملة' : 'تسجيل معاملة مالية'}</h2>
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-600 text-xl leading-none">✕</button>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-neutral-700 mb-1 block">نوع المعاملة</label>
              <select defaultValue={payment?.type ?? 'payment_received'} className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm text-neutral-700 focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20">
                <option value="payment_received">دفعة مستلمة</option><option value="fee">أتعاب</option><option value="expense">مصروف</option><option value="refund">استرداد</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-neutral-700 mb-1 block">طريقة الدفع</label>
              <select defaultValue={payment?.paymentMethod ?? 'cash'} className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm text-neutral-700 focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20">
                <option value="cash">نقداً</option><option value="bank_transfer">تحويل بنكي</option><option value="check">شيك</option><option value="paymob">بايموب</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-neutral-700 mb-1 block">القضية</label>
            <select defaultValue={payment?.case._id ?? ''} className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm text-neutral-700 focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20">
              <option value="">اختر قضية...</option>
              {MOCK_CASES_REF.map(c => <option key={c._id} value={c._id}>{c.internalFileNumber} — {c.caseSubject}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-neutral-700 mb-1 block">المبلغ (ج.م)</label>
              <input type="number" defaultValue={payment?.amount} placeholder="0" className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20" />
            </div>
            <div>
              <label className="text-xs font-medium text-neutral-700 mb-1 block">تاريخ المعاملة</label>
              <input type="date" defaultValue={payment?.paymentDate} className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-neutral-700 mb-1 block">الوصف / البيان</label>
            <input type="text" defaultValue={payment?.description} placeholder="وصف مختصر للمعاملة..." className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20" />
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E4E2DC]">
          <button onClick={onClose} className="h-9 px-4 text-sm font-medium text-neutral-600 hover:bg-neutral-100 rounded-md transition-colors">إلغاء</button>
          <button onClick={onSave} disabled={isSaving} className="h-9 px-4 text-sm font-medium bg-[#0F2544] text-white rounded-md hover:bg-[#071829] disabled:opacity-70 flex items-center gap-2">
            {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
            {isSaving ? 'جاري الحفظ...' : 'حفظ المعاملة'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── INVOICE DETAIL DIALOG (inline 8.4) ──────────────────────────────────────

interface InvoiceDetailDialogProps { payment: IPayment | null; isOpen: boolean; onClose: () => void; }

function InvoiceDetailDialog({ payment, isOpen, onClose }: InvoiceDetailDialogProps) {
  if (!isOpen || !payment) return null;
  const inv = payment.invoiceNumber ?? `INV-${new Date().getFullYear()}-DRAFT`;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" dir="rtl">
      <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4E2DC]">
          <div className="flex items-center gap-3">
            <FileText className="w-5 h-5 text-[#0F2544]" />
            <h2 className="text-[18px] font-semibold text-[#0F2544]">فاتورة {inv}</h2>
          </div>
          <div className="flex items-center gap-2">
            <button className="h-8 px-3 text-xs font-medium bg-[#0F2544] text-white rounded-md hover:bg-[#071829] flex items-center gap-1.5"><Download className="w-3.5 h-3.5" />تحميل PDF</button>
            <button onClick={onClose} className="text-neutral-400 hover:text-neutral-600 text-xl leading-none mr-1">✕</button>
          </div>
        </div>
        <div className="p-8">
          {/* Firm Header */}
          <div className="flex items-start justify-between mb-8">
            <div>
              <div className="text-xl font-bold text-[#0F2544] mb-1">مكتب الحق للمحاماة</div>
              <div className="text-sm text-neutral-500">Al-Haq Law Firm</div>
              <div className="text-sm text-neutral-500 mt-1">القاهرة، مصر · info@alhaq-law.com</div>
            </div>
            <div className="text-left">
              <code className="font-mono text-lg font-bold text-[#C9A84C] bg-amber-50 px-3 py-1 rounded-lg">{inv}</code>
              <div className="text-xs text-neutral-400 mt-2 text-left">تاريخ الإصدار: {formatDate(payment.paymentDate)}</div>
            </div>
          </div>
          {/* Client Info */}
          <div className="bg-neutral-50 rounded-xl p-5 mb-6">
            <div className="text-xs font-medium uppercase tracking-wider text-neutral-400 mb-3">بيانات الموكل</div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><span className="text-neutral-500">الاسم: </span><span className="font-medium text-neutral-800">{payment.client.fullNameAr}</span></div>
              <div><span className="text-neutral-500">رقم الهاتف: </span><span className="font-mono text-neutral-700">{payment.client.phone}</span></div>
              <div className="col-span-2"><span className="text-neutral-500">القضية: </span><code className="font-mono text-xs bg-neutral-200 px-1.5 py-0.5 rounded">{payment.case.internalFileNumber}</code><span className="text-neutral-700 mr-2">{payment.case.caseSubject}</span></div>
            </div>
          </div>
          {/* Line Items */}
          <table className="w-full mb-6 text-sm">
            <thead><tr className="border-b-2 border-[#0F2544]"><th className="text-right py-2 text-xs uppercase text-neutral-500 font-medium">البيان</th><th className="text-left py-2 text-xs uppercase text-neutral-500 font-medium">المبلغ</th></tr></thead>
            <tbody>
              <tr className="border-b border-[#E4E2DC]"><td className="py-4 text-neutral-800">{payment.description}</td><td className="py-4 font-mono font-semibold text-[#0F2544] text-left">{formatCurrency(payment.amount)}</td></tr>
            </tbody>
            <tfoot>
              <tr className="bg-[#0F2544] rounded-lg"><td className="py-3 px-4 font-bold text-white rounded-r-lg">الإجمالي</td><td className="py-3 px-4 font-mono font-bold text-[#C9A84C] text-left rounded-l-lg">{formatCurrency(payment.amount)}</td></tr>
            </tfoot>
          </table>
          <div className="text-xs text-neutral-400 text-center border-t border-[#E4E2DC] pt-4">
            شكراً لثقتكم · مكتب الحق للمحاماة · جميع الحقوق محفوظة {new Date().getFullYear()}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── PAGINATION ───────────────────────────────────────────────────────────────

interface PaginationProps { page: number; totalPages: number; onPage: (p: number) => void; }

function Pagination({ page, totalPages, onPage }: PaginationProps) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between px-5 py-3 border-t border-[#E4E2DC]">
      <span className="text-xs text-neutral-500">صفحة {page} من {totalPages}</span>
      <div className="flex items-center gap-1">
        <button disabled={page === 1} onClick={() => onPage(1)} className="h-8 w-8 flex items-center justify-center rounded-md border border-[#E4E2DC] disabled:opacity-40 hover:bg-neutral-50 transition-colors"><ChevronsRight className="w-4 h-4" /></button>
        <button disabled={page === 1} onClick={() => onPage(page - 1)} className="h-8 w-8 flex items-center justify-center rounded-md border border-[#E4E2DC] disabled:opacity-40 hover:bg-neutral-50 transition-colors"><ChevronLeft className="w-4 h-4 rotate-180" /></button>
        {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
          <button key={p} onClick={() => onPage(p)} className={`h-8 w-8 flex items-center justify-center rounded-md text-sm font-medium transition-colors ${p === page ? 'bg-[#0F2544] text-white' : 'border border-[#E4E2DC] text-neutral-600 hover:bg-neutral-50'}`}>{p}</button>
        ))}
        <button disabled={page === totalPages} onClick={() => onPage(page + 1)} className="h-8 w-8 flex items-center justify-center rounded-md border border-[#E4E2DC] disabled:opacity-40 hover:bg-neutral-50 transition-colors"><ChevronLeft className="w-4 h-4" /></button>
        <button disabled={page === totalPages} onClick={() => onPage(totalPages)} className="h-8 w-8 flex items-center justify-center rounded-md border border-[#E4E2DC] disabled:opacity-40 hover:bg-neutral-50 transition-colors"><ChevronsLeft className="w-4 h-4" /></button>
      </div>
    </div>
  );
}

// ─── DEV CONTROLS ─────────────────────────────────────────────────────────────

function DevControls({ state, dispatch }: { state: DevControlsState; dispatch: React.Dispatch<Partial<DevControlsState>> }) {
  return (
    <div className="fixed bottom-4 left-4 z-50 bg-[#071829] text-white rounded-xl p-4 shadow-2xl text-xs w-52 font-mono" dir="ltr">
      <div className="font-bold mb-3 text-[#C9A84C] text-xs uppercase tracking-wider">⚙ Dev Controls</div>
      {(['simulateLoading', 'simulateError', 'simulateEmpty'] as const).map(key => (
        <label key={key} className="flex items-center justify-between mb-2 cursor-pointer">
          <span className="text-white/70">{key === 'simulateLoading' ? 'Loading' : key === 'simulateError' ? 'Error' : 'Empty'}</span>
          <button onClick={() => dispatch({ [key]: !state[key] })} className={`w-8 h-4 rounded-full transition-all relative ${state[key] ? 'bg-[#C9A84C]' : 'bg-white/20'}`}>
            <span className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all ${state[key] ? 'right-0.5' : 'left-0.5'}`} />
          </button>
        </label>
      ))}
    </div>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────

export default function PaymentsListPage() {
  const [ui, dispatch] = useReducer(uiReducer, initialUiState);
  const [devState, devDispatch] = useReducer(devReducer, { simulateLoading: false, simulateError: false, simulateEmpty: false });
  const toast = useToast();

  const { data: allPayments, isLoading, isError, refetch } = useGetPaymentsQuery(devState);
  const [deletePayment, { isLoading: isDeleting }] = useDeletePaymentMutation();
  const [generateInvoice, { isLoading: isGenerating }] = useGenerateInvoiceMutation();
  const [, { isLoading: isSaving }] = [(_p: IPayment) => ({ unwrap: async () => { await new Promise(r => setTimeout(r, 1000)); } }), { isLoading: false }];
  const [savingState, setSavingState] = useState(false);

  // Client-side filtering
  const filtered = useMemo(() => {
    if (!allPayments) return [];
    const f = ui.filters;
    return allPayments.filter(p => {
      if (f.search) {
        const q = f.search.toLowerCase();
        if (!p.description.toLowerCase().includes(q) &&
            !p.case.internalFileNumber.toLowerCase().includes(q) &&
            !p.client.fullNameAr.includes(f.search) &&
            !(p.invoiceNumber?.toLowerCase().includes(q))) return false;
      }
      if (f.type && p.type !== f.type) return false;
      if (f.paymentMethod && p.paymentMethod !== f.paymentMethod) return false;
      if (f.caseId && p.case._id !== f.caseId) return false;
      if (f.clientId && p.client._id !== f.clientId) return false;
      if (f.invoiceOnly && !p.invoiceNumber) return false;
      if (f.dateFrom && p.paymentDate < f.dateFrom) return false;
      if (f.dateTo && p.paymentDate > f.dateTo) return false;
      return true;
    }).sort((a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime());
  }, [allPayments, ui.filters]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ui.pagination.limit));
  const page = Math.min(ui.pagination.page, totalPages);
  const paged = filtered.slice((page - 1) * ui.pagination.limit, page * ui.pagination.limit);
  const selectedPayment = ui.selectedPaymentId ? (allPayments ?? []).find(p => p._id === ui.selectedPaymentId) ?? null : null;

  const handleDelete = async () => {
    if (!ui.selectedPaymentId) return;
    try {
      await deletePayment(ui.selectedPaymentId).unwrap();
      toast.success('تم حذف المعاملة بنجاح');
      dispatch({ type: 'CLOSE_DIALOG' });
    } catch {
      toast.error('فشل الحذف', 'حدث خطأ أثناء حذف المعاملة.');
    }
  };

  const handleSave = async () => {
    setSavingState(true);
    await new Promise(r => setTimeout(r, 1200));
    setSavingState(false);
    toast.success(ui.dialogMode === 'edit' ? 'تم تحديث المعاملة' : 'تم تسجيل المعاملة بنجاح');
    dispatch({ type: 'CLOSE_DIALOG' });
  };

  const handleGenerateInvoice = async (id: string) => {
    try {
      await generateInvoice(id).unwrap();
      toast.success('تم إنشاء الفاتورة بنجاح', 'يمكنك الآن عرض وطباعة الفاتورة.');
    } catch {
      toast.error('فشل إنشاء الفاتورة');
    }
  };

  const headers = ['التاريخ', 'النوع', 'الوصف', 'المبلغ', 'طريقة الدفع', 'رقم الفاتورة', 'الإيصال', 'سجّل بواسطة', ''];

  return (
    <div className="min-h-screen bg-[#F8F7F4]" dir="rtl">
      <Sidebar />
      <TopBar />
      <main className="mr-[260px] mt-14 px-8 py-6">

        {/* Page Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-[22px] font-bold text-[#0F2544]">سجل المعاملات المالية</h1>
            <p className="text-sm text-neutral-500 mt-1">جميع الأتعاب والمدفوعات والمصروفات والاستردادات</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => toast.info('جاري تحضير ملف التصدير...')} className="h-9 px-4 text-sm font-medium rounded-md border border-[#E4E2DC] text-neutral-600 hover:bg-neutral-50 flex items-center gap-2 bg-white transition-colors">
              <Download className="w-4 h-4" />تصدير
            </button>
            <button onClick={() => dispatch({ type: 'OPEN_RECORD' })} className="h-9 px-4 text-sm font-medium bg-[#0F2544] text-white rounded-md hover:bg-[#071829] flex items-center gap-2 transition-colors">
              <Plus className="w-4 h-4" />تسجيل معاملة
            </button>
          </div>
        </div>

        {/* Financial Summary Bar */}
        {!isLoading && !isError && allPayments && (
          <FinancialSummaryBar payments={filtered} />
        )}
        {isLoading && (
          <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm p-4 mb-4">
            <div className="grid grid-cols-4 gap-4"><Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="h-10" /></div>
          </div>
        )}

        {/* Summary Pills */}
        {!isLoading && !isError && allPayments && (
          <SummaryPills payments={allPayments} activeType={ui.filters.type} onFilter={type => dispatch({ type: 'SET_FILTER', payload: { type } })} />
        )}

        {/* Filters */}
        {!isLoading && !isError && allPayments && (
          <FiltersRow
            filters={ui.filters}
            showAdvanced={ui.showAdvancedFilters}
            onToggleAdvanced={() => dispatch({ type: 'TOGGLE_ADVANCED' })}
            onFilter={f => dispatch({ type: 'SET_FILTER', payload: f })}
            onClear={() => dispatch({ type: 'CLEAR_FILTERS' })}
            filteredCount={filtered.length}
            totalCount={allPayments.length}
          />
        )}

        {/* ERROR */}
        {isError && (
          <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm flex flex-col items-center justify-center py-24">
            <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mb-4"><AlertTriangle className="w-8 h-8 text-red-600" /></div>
            <h3 className="text-[15px] font-semibold text-neutral-700 mb-2">تعذّر تحميل المعاملات المالية</h3>
            <p className="text-sm text-neutral-500 mb-6">حدث خطأ أثناء جلب البيانات.</p>
            <button onClick={refetch} className="h-9 px-4 text-sm font-medium bg-[#0F2544] text-white rounded-md hover:bg-[#071829]">إعادة المحاولة</button>
          </div>
        )}

        {/* TABLE CARD */}
        {!isError && (
          <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-neutral-50 border-b border-[#E4E2DC]">
                  {headers.map(h => (
                    <th key={h} className="text-right text-xs font-medium uppercase tracking-wider text-neutral-500 px-4 py-3 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {/* LOADING SKELETON ROWS */}
                {isLoading && Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b border-[#E4E2DC]/60">
                    {Array.from({ length: 9 }).map((_, j) => (
                      <td key={j} className="px-4 py-3"><Skeleton className="h-5" /></td>
                    ))}
                  </tr>
                ))}

                {/* EMPTY STATE */}
                {!isLoading && (paged.length === 0) && (
                  <tr>
                    <td colSpan={9}>
                      <div className="flex flex-col items-center justify-center py-24 text-center">
                        <div className="w-16 h-16 rounded-full bg-neutral-100 flex items-center justify-center mb-4">
                          <Wallet className="w-8 h-8 text-neutral-400" />
                        </div>
                        <h3 className="text-[15px] font-semibold text-neutral-700 mb-2">
                          {ui.filters.search || ui.filters.type || ui.filters.paymentMethod ? 'لا توجد نتائج مطابقة' : 'لا توجد معاملات مالية بعد'}
                        </h3>
                        <p className="text-sm text-neutral-500 mb-6 max-w-xs">
                          {ui.filters.search || ui.filters.type ? 'جرّب تعديل معايير البحث أو مسح الفلاتر.' : 'ابدأ بتسجيل أول معاملة مالية للمكتب.'}
                        </p>
                        {!ui.filters.search && !ui.filters.type && (
                          <button onClick={() => dispatch({ type: 'OPEN_RECORD' })} className="h-9 px-4 text-sm font-medium bg-[#0F2544] text-white rounded-md hover:bg-[#071829] flex items-center gap-2">
                            <Plus className="w-4 h-4" />تسجيل معاملة
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )}

                {/* DATA ROWS */}
                {!isLoading && paged.map(payment => {
                  const typeCfg = getPaymentTypeConfig(payment.type);
                  const methodCfg = getMethodConfig(payment.paymentMethod);
                  const canViewInvoice = !!payment.invoiceNumber;
                  const canGenerateInvoice = !payment.invoiceNumber && (payment.type === 'fee' || payment.type === 'payment_received');

                  return (
                    <tr
                      key={payment._id}
                      onClick={() => canViewInvoice ? dispatch({ type: 'OPEN_INVOICE', payload: payment._id }) : dispatch({ type: 'OPEN_EDIT', payload: payment._id })}
                      className={`h-14 border-b border-[#E4E2DC]/60 cursor-pointer transition-colors hover:brightness-95 ${typeCfg.rowTint}`}
                    >
                      {/* DATE */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-mono text-sm text-neutral-700">{formatDate(payment.paymentDate)}</div>
                        <div className="text-xs text-neutral-400">{formatRelativeTime(payment.paymentDate)}</div>
                      </td>

                      {/* TYPE BADGE */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${typeCfg.badge}`}>{typeCfg.label}</span>
                      </td>

                      {/* DESCRIPTION */}
                      <td className="px-4 py-3 max-w-[240px]">
                        <div className="text-sm font-medium text-neutral-800 truncate">{payment.description}</div>
                        <div className="flex items-center gap-1 mt-0.5">
                          <code className="font-mono text-xs bg-neutral-100 px-1.5 py-0.5 rounded text-neutral-600">{payment.case.internalFileNumber}</code>
                          <span className="text-xs text-neutral-400"> — </span>
                          <span className="text-xs text-neutral-500 truncate">{payment.client.fullNameAr}</span>
                        </div>
                      </td>

                      {/* AMOUNT */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`font-mono font-bold text-base ${typeCfg.amountColor}`}>
                          {typeCfg.sign}{formatCurrency(payment.amount)}
                        </span>
                      </td>

                      {/* METHOD */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${methodCfg.badge}`}>{methodCfg.label}</span>
                      </td>

                      {/* INVOICE NUMBER */}
                      <td className="px-4 py-3 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                        <InvoiceNumberCell invoiceNumber={payment.invoiceNumber} />
                      </td>

                      {/* RECEIPT */}
                      <td className="px-4 py-3 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                        {payment.receiptUrl ? (
                          <a href={payment.receiptUrl} className="flex items-center gap-1 text-blue-600 hover:text-blue-800 transition-colors">
                            <Download className="w-4 h-4" /><span className="text-xs">تحميل</span>
                          </a>
                        ) : <span className="text-neutral-300 text-sm">—</span>}
                      </td>

                      {/* RECORDED BY */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="text-sm text-neutral-500">{payment.recordedBy.firstName} {payment.recordedBy.lastName}</span>
                      </td>

                      {/* ACTIONS */}
                      <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                        <ActionDropdown items={[
                          { label: 'عرض الفاتورة',  icon: <Eye className="w-4 h-4" />,      onClick: () => dispatch({ type: 'OPEN_INVOICE', payload: payment._id }), disabled: !canViewInvoice },
                          { label: 'تعديل',         icon: <Pencil className="w-4 h-4" />,   onClick: () => dispatch({ type: 'OPEN_EDIT',    payload: payment._id }) },
                          { label: 'إنشاء فاتورة', icon: <FileText className="w-4 h-4" />,  onClick: () => handleGenerateInvoice(payment._id), disabled: !canGenerateInvoice },
                          { label: 'تحميل الإيصال',icon: <Download className="w-4 h-4" />,  onClick: () => {}, disabled: !payment.receiptUrl },
                          { label: 'حذف',           icon: <Trash2 className="w-4 h-4" />,   onClick: () => dispatch({ type: 'OPEN_DELETE',  payload: payment._id }), danger: true, dividerBefore: true },
                        ]} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* PAGINATION */}
            {!isLoading && filtered.length > ui.pagination.limit && (
              <Pagination page={page} totalPages={totalPages} onPage={p => dispatch({ type: 'SET_PAGE', payload: p })} />
            )}
          </div>
        )}
      </main>

      {/* DIALOGS */}
      <RecordPaymentDialog
        isOpen={ui.dialogMode === 'record' || ui.dialogMode === 'edit'}
        mode={ui.dialogMode === 'edit' ? 'edit' : 'record'}
        payment={ui.dialogMode === 'edit' ? selectedPayment : null}
        onClose={() => dispatch({ type: 'CLOSE_DIALOG' })}
        onSave={handleSave}
        isSaving={savingState}
      />
      <InvoiceDetailDialog
        payment={selectedPayment}
        isOpen={ui.dialogMode === 'invoice'}
        onClose={() => dispatch({ type: 'CLOSE_DIALOG' })}
      />
      <DeletePaymentDialog
        payment={selectedPayment}
        isOpen={ui.dialogMode === 'delete'}
        onClose={() => dispatch({ type: 'CLOSE_DIALOG' })}
        onConfirm={handleDelete}
        isDeleting={isDeleting}
      />

      <ToastContainer toasts={toast.toasts} />
      <DevControls state={devState} dispatch={devDispatch} />
    </div>
  );
}

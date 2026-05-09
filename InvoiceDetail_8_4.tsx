'use client';

import React, { useState, useReducer, useEffect, useRef } from 'react';
import {
  FileText, Download, Printer, X, CheckCircle2, Clock,
  Wallet, LayoutDashboard, Users, ScrollText, Briefcase,
  CalendarDays, CheckSquare, Settings2, LogOut, Search, Bell,
  ChevronLeft, Plus, Check, AlertCircle,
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

interface IFirmInfo {
  firmNameAr: string;
  firmName: string;
  address: string;
  phone: string;
  email: string;
  logoUrl?: string;
}

interface IInvoiceData {
  payment: IPayment;
  firmInfo: IFirmInfo;
}

interface DevControlsState {
  paymentIndex: number;
  simulateLoading: boolean;
}

// ─── HELPERS ─────────────────────────────────────────────────────────────────

const D = (days: number): string => new Date(Date.now() + days * 86400000).toISOString().split('T')[0] ?? '';

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 }).format(amount);
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('ar-EG', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function formatDateLong(iso: string): string {
  return new Date(iso).toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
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

function getMethodConfig(method: PaymentMethod) {
  const map: Record<PaymentMethod, { label: string; badge: string }> = {
    cash:          { label: 'نقداً',       badge: 'bg-neutral-100 text-neutral-600' },
    bank_transfer: { label: 'تحويل بنكي', badge: 'bg-blue-100 text-blue-700'       },
    check:         { label: 'شيك',         badge: 'bg-amber-100 text-amber-700'     },
    paymob:        { label: 'بايموب',      badge: 'bg-orange-100 text-orange-700'   },
  };
  return map[method];
}

// Arabic amount in words (hardcoded for mock amounts)
function amountInWords(amount: number): string {
  const map: Record<number, string> = {
    8000:  'ثمانية آلاف جنيه مصري فقط لا غير',
    22000: 'اثنان وعشرون ألف جنيه مصري فقط لا غير',
    35000: 'خمسة وثلاثون ألف جنيه مصري فقط لا غير',
    6000:  'ستة آلاف جنيه مصري فقط لا غير',
    5000:  'خمسة آلاف جنيه مصري فقط لا غير',
    2000:  'ألفا جنيه مصري فقط لا غير',
    15000: 'خمسة عشر ألف جنيه مصري فقط لا غير',
    4500:  'أربعة آلاف وخمسمائة جنيه مصري فقط لا غير',
    1200:  'ألف ومائتا جنيه مصري فقط لا غير',
    400:   'أربعمائة جنيه مصري فقط لا غير',
    2800:  'ألفان وثمانمائة جنيه مصري فقط لا غير',
    5200:  'خمسة آلاف ومائتا جنيه مصري فقط لا غير',
    1500:  'ألف وخمسمائة جنيه مصري فقط لا غير',
  };
  return map[amount] ?? `${amount.toLocaleString('ar-EG')} جنيه مصري فقط لا غير`;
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

const MOCK_CLIENTS_REF: IClientRef[] = [
  { _id:'cl1', fullNameAr:'أحمد منصور كمال',                clientType:'individual', phone:'+201012345678' },
  { _id:'cl2', fullNameAr:'شركة النيل للتجارة والتصدير',    clientType:'company',    phone:'+20222345678',  companyName:'شركة النيل للتجارة والتصدير' },
  { _id:'cl4', fullNameAr:'خالد إبراهيم ناصر',             clientType:'individual', phone:'+201567890123' },
  { _id:'cl5', fullNameAr:'مجموعة الفجر للاستثمار العقاري', clientType:'company',    phone:'+20333456789',  companyName:'مجموعة الفجر للاستثمار العقاري' },
];

const MOCK_PAYMENTS: IPayment[] = [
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

const MOCK_FIRM_INFO: IFirmInfo = {
  firmNameAr: 'مكتب الحق للمحاماة والاستشارات',
  firmName: 'Al-Haq Law Office',
  address: '١٥ شارع الجمهورية، المعادي، القاهرة',
  phone: '+201012345678',
  email: 'admin@alhaq.com',
};

// ─── MOCK HOOK ────────────────────────────────────────────────────────────────

function useGetPaymentByIdQuery(id: string, simulateLoading: boolean) {
  const [state, setState] = useState<{ data: IInvoiceData | undefined; isLoading: boolean; isError: boolean }>({ data: undefined, isLoading: true, isError: false });
  useEffect(() => {
    setState({ data: undefined, isLoading: true, isError: false });
    const t = setTimeout(() => {
      const payment = MOCK_PAYMENTS.find(p => p._id === id) ?? MOCK_PAYMENTS[5]!;
      setState({ data: { payment, firmInfo: MOCK_FIRM_INFO }, isLoading: false, isError: false });
    }, simulateLoading ? 99999 : 1000);
    return () => clearTimeout(t);
  }, [id, simulateLoading]);
  return state;
}

// ─── TOAST ────────────────────────────────────────────────────────────────────

interface Toast { id: number; type: 'success'|'info'; title: string; desc?: string; }

function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const add = (type: Toast['type'], title: string, desc?: string) => {
    const id = Date.now();
    setToasts(ts => [...ts, { id, type, title, desc }]);
    setTimeout(() => setToasts(ts => ts.filter(t => t.id !== id)), 4000);
  };
  return { toasts, success: (t: string, d?: string) => add('success', t, d), info: (t: string, d?: string) => add('info', t, d) };
}

function ToastContainer({ toasts }: { toasts: Toast[] }) {
  if (!toasts.length) return null;
  return (
    <div className="fixed bottom-4 left-4 z-[200] flex flex-col gap-2 pointer-events-none" style={{ maxWidth: 340 }}>
      {toasts.map(t => (
        <div key={t.id} className={`flex items-start gap-3 rounded-lg border px-4 py-3 shadow-lg bg-white text-sm ${t.type === 'success' ? 'border-green-200' : 'border-blue-200'}`}>
          <div className={`w-5 h-5 flex-shrink-0 mt-0.5 rounded-full flex items-center justify-center ${t.type === 'success' ? 'bg-green-100' : 'bg-blue-100'}`}>
            {t.type === 'success' ? <Check className="w-3 h-3 text-green-600" /> : <AlertCircle className="w-3 h-3 text-blue-600" />}
          </div>
          <div><div className="font-medium text-neutral-800">{t.title}</div>{t.desc && <div className="text-xs text-neutral-500 mt-0.5">{t.desc}</div>}</div>
        </div>
      ))}
    </div>
  );
}

// ─── SKELETON ─────────────────────────────────────────────────────────────────

function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse bg-neutral-200 rounded-md ${className}`} />;
}

function InvoiceSkeleton() {
  return (
    <div className="p-10 space-y-8">
      <div className="flex justify-between items-start">
        <div className="space-y-2"><Skeleton className="h-8 w-48" /><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-40" /></div>
        <div className="space-y-2 text-left"><Skeleton className="h-10 w-24" /><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-24" /></div>
      </div>
      <div className="border-t-2 border-neutral-200" />
      <div className="grid grid-cols-2 gap-8"><div className="space-y-2"><Skeleton className="h-4 w-20" /><Skeleton className="h-5 w-40" /><Skeleton className="h-3 w-28" /></div><div className="space-y-2"><Skeleton className="h-4 w-20" /><Skeleton className="h-3 w-36" /><Skeleton className="h-3 w-28" /></div></div>
      <div className="space-y-2"><Skeleton className="h-10 w-full rounded-lg" /><Skeleton className="h-14 w-full" /></div>
      <div className="flex justify-end"><div className="w-72 space-y-2"><Skeleton className="h-4 w-full" /><Skeleton className="h-12 w-full rounded-lg" /></div></div>
    </div>
  );
}

// ─── INVOICE HEADER ───────────────────────────────────────────────────────────

function InvoiceHeader({ firm, payment }: { firm: IFirmInfo; payment: IPayment }) {
  const inv = payment.invoiceNumber ?? `INV-${new Date().getFullYear()}-DRAFT`;
  return (
    <div className="flex items-start justify-between mb-0">
      {/* RIGHT: Firm */}
      <div className="flex items-start gap-4">
        <div className="w-16 h-16 rounded-xl bg-[#0F2544] flex items-center justify-center flex-shrink-0 shadow-md">
          <span className="text-white font-bold text-xl">ح</span>
        </div>
        <div>
          <div className="text-xl font-bold text-[#0F2544]">{firm.firmNameAr}</div>
          <div className="text-sm text-neutral-500 mt-0.5">{firm.firmName}</div>
          <div className="text-xs text-neutral-400 mt-2 space-y-0.5">
            <div>{firm.address}</div>
            <div className="font-mono">{firm.phone} · {firm.email}</div>
          </div>
        </div>
      </div>
      {/* LEFT: Invoice meta */}
      <div className="text-left">
        <div className="text-3xl font-bold text-[#0F2544]">فاتورة</div>
        <code className="font-mono text-base text-neutral-600 block mt-1">{inv}</code>
        <div className="text-xs text-neutral-400 mt-2">
          <div>تاريخ الإصدار: <span className="font-medium text-neutral-600">{formatDate(payment.paymentDate)}</span></div>
        </div>
      </div>
    </div>
  );
}

// ─── INVOICE PARTIES ROW ──────────────────────────────────────────────────────

function InvoicePartiesRow({ payment }: { payment: IPayment }) {
  const methodCfg = getMethodConfig(payment.paymentMethod);
  return (
    <div className="grid grid-cols-2 gap-8 mt-8">
      {/* RIGHT: Bill to */}
      <div className="bg-neutral-50 rounded-xl p-5">
        <div className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-3">فاتورة إلى</div>
        <div className="text-base font-semibold text-[#0F2544] mb-1">{payment.client.fullNameAr}</div>
        {payment.client.clientType === 'company' && payment.client.companyName && (
          <div className="text-sm text-neutral-600 mb-2">{payment.client.companyName}</div>
        )}
        <div className="flex items-center gap-2 mt-2">
          <code className="font-mono text-xs bg-[#0F2544]/10 text-[#0F2544] px-2 py-1 rounded font-bold">{payment.case.internalFileNumber}</code>
        </div>
        <div className="text-sm text-neutral-500 mt-1 italic">{payment.case.caseSubject}</div>
      </div>
      {/* LEFT: Transaction details */}
      <div className="bg-[#0F2544]/5 rounded-xl p-5">
        <div className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-3">بيانات المعاملة</div>
        <div className="space-y-2.5 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-neutral-500">رقم الفاتورة:</span>
            <code className="font-mono font-bold text-[#0F2544] bg-white px-2 py-0.5 rounded border border-[#E4E2DC]">{payment.invoiceNumber ?? '—'}</code>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-neutral-500">تاريخ الإصدار:</span>
            <span className="font-medium text-neutral-700 text-xs">{formatDateLong(payment.paymentDate)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-neutral-500">طريقة الدفع:</span>
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${methodCfg.badge}`}>{methodCfg.label}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-neutral-500">نوع المعاملة:</span>
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getPaymentTypeConfig(payment.type).badge}`}>{getPaymentTypeConfig(payment.type).label}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-neutral-500">القضية:</span>
            <code className="font-mono text-xs bg-white px-2 py-0.5 rounded border border-[#E4E2DC]">{payment.case.internalFileNumber}</code>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── INVOICE LINE ITEMS TABLE ─────────────────────────────────────────────────

function InvoiceLineItemsTable({ payment }: { payment: IPayment }) {
  return (
    <div className="mt-8">
      <table className="w-full">
        <thead>
          <tr className="bg-[#0F2544] text-white">
            <th className="text-right py-3 px-5 text-sm font-semibold rounded-r-lg w-12">البند</th>
            <th className="text-right py-3 px-5 text-sm font-semibold flex-1">الوصف</th>
            <th className="text-left py-3 px-5 text-sm font-semibold rounded-l-lg w-40">المبلغ</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-[#E4E2DC] bg-neutral-50/60">
            <td className="py-5 px-5 text-sm text-neutral-500 font-mono">١</td>
            <td className="py-5 px-5">
              <div className="text-sm font-medium text-neutral-800">{payment.description}</div>
              {payment.type === 'expense' && (
                <div className="text-xs text-amber-600 mt-1 italic">هذا المبلغ يمثل مصروفات قانونية مدفوعة نيابةً عن الموكل</div>
              )}
              {payment.type === 'refund' && (
                <div className="text-xs text-purple-600 mt-1 italic">هذا المبلغ يمثل استرداداً للموكل</div>
              )}
            </td>
            <td className="py-5 px-5 font-mono font-semibold text-left text-[#0F2544]">{formatCurrency(payment.amount)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

// ─── INVOICE TOTALS SECTION ───────────────────────────────────────────────────

function InvoiceTotalsSection({ payment }: { payment: IPayment }) {
  return (
    <div className="mt-6 flex justify-end">
      <div className="w-80">
        <div className="flex items-center justify-between py-2.5 border-b border-[#E4E2DC] text-sm">
          <span className="text-neutral-500">الإجمالي:</span>
          <span className="font-mono font-medium text-neutral-700">{formatCurrency(payment.amount)}</span>
        </div>
        <div className="flex items-center justify-between py-2.5 border-b border-[#E4E2DC] text-sm">
          <span className="text-neutral-500">الضريبة (القيمة المضافة):</span>
          <span className="font-mono text-neutral-400">٠ ج.م.</span>
        </div>
        <div className="flex items-center justify-between p-3 mt-2 bg-[#0F2544]/5 rounded-xl border border-[#0F2544]/15">
          <span className="font-bold text-[#0F2544] text-base">الإجمالي الكلي</span>
          <span className="font-mono font-bold text-[#0F2544] text-xl">{formatCurrency(payment.amount)}</span>
        </div>
        {/* Amount in words */}
        <div className="mt-3 bg-amber-50 border border-amber-200 rounded-lg p-3">
          <div className="text-xs text-neutral-500 mb-0.5">المبلغ بالكلمات:</div>
          <div className="text-sm text-[#0F2544] font-medium leading-relaxed">{amountInWords(payment.amount)}</div>
        </div>
      </div>
    </div>
  );
}

// ─── PAYMENT STATUS BANNER ────────────────────────────────────────────────────

function InvoicePaymentStatusBanner({ payment }: { payment: IPayment }) {
  const methodCfg = getMethodConfig(payment.paymentMethod);

  if (payment.type === 'payment_received') {
    return (
      <div className="mt-6 flex items-center gap-3 bg-green-50 border border-green-200 rounded-xl p-4">
        <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
          <CheckCircle2 className="w-5 h-5 text-[#1A7F5A]" />
        </div>
        <div className="flex-1">
          <div className="text-sm font-semibold text-[#1A7F5A]">تم السداد</div>
          <div className="text-xs text-green-600 mt-0.5">بتاريخ {formatDateLong(payment.paymentDate)}</div>
        </div>
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${methodCfg.badge}`}>{methodCfg.label}</span>
      </div>
    );
  }

  if (payment.type === 'fee') {
    return (
      <div className="mt-6 flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4">
        <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
          <Clock className="w-5 h-5 text-amber-600" />
        </div>
        <div className="flex-1">
          <div className="text-sm font-semibold text-amber-700">مستحق السداد</div>
          <div className="text-xs text-amber-600 mt-0.5">يرجى السداد في أقرب وقت ممكن. للاستفسار تواصل مع المكتب.</div>
        </div>
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-700">غير مسدد</span>
      </div>
    );
  }

  if (payment.type === 'expense') {
    return (
      <div className="mt-6 flex items-center gap-3 bg-orange-50 border border-orange-200 rounded-xl p-4">
        <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0">
          <CheckCircle2 className="w-5 h-5 text-orange-600" />
        </div>
        <div className="flex-1">
          <div className="text-sm font-semibold text-orange-700">مصروفات قانونية مدفوعة</div>
          <div className="text-xs text-orange-600 mt-0.5">تم سداد هذه المصروفات بتاريخ {formatDate(payment.paymentDate)}</div>
        </div>
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${methodCfg.badge}`}>{methodCfg.label}</span>
      </div>
    );
  }

  return (
    <div className="mt-6 flex items-center gap-3 bg-purple-50 border border-purple-200 rounded-xl p-4">
      <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
        <CheckCircle2 className="w-5 h-5 text-purple-600" />
      </div>
      <div className="flex-1">
        <div className="text-sm font-semibold text-purple-700">استرداد للموكل</div>
        <div className="text-xs text-purple-600 mt-0.5">تم الاسترداد بتاريخ {formatDate(payment.paymentDate)}</div>
      </div>
    </div>
  );
}

// ─── LEGAL FOOTER + SIGNATURE ─────────────────────────────────────────────────

function InvoiceLegalFooter({ payment, firm }: { payment: IPayment; firm: IFirmInfo }) {
  return (
    <div className="mt-8 border-t-2 border-[#E4E2DC] pt-6">
      {/* Legal note */}
      <p className="text-xs text-neutral-400 leading-relaxed">
        هذه الفاتورة صادرة عن <span className="font-medium">{firm.firmNameAr}</span> وهي وثيقة قانونية معتمدة تُثبت العلاقة التعاقدية بين المكتب والموكل.
        للاستفسار يرجى التواصل على <span className="font-mono">{firm.email}</span> أو <span className="font-mono">{firm.phone}</span>.
      </p>

      {/* Signature area */}
      <div className="grid grid-cols-2 gap-12 mt-8">
        {/* Right: Lawyer signature */}
        <div className="text-center">
          <div className="text-xs font-medium text-neutral-500 mb-8">توقيع المحامي المسؤول</div>
          <div className="border-b-2 border-neutral-300 mb-2 mx-4" />
          <div className="text-sm font-medium text-neutral-700">
            {payment.case.responsibleLawyer.firstName} {payment.case.responsibleLawyer.lastName}
          </div>
          <div className="text-xs text-neutral-400 mt-0.5">محامٍ مسؤول</div>
        </div>
        {/* Left: Firm stamp */}
        <div className="text-center flex flex-col items-center">
          <div className="text-xs font-medium text-neutral-500 mb-4">ختم المكتب</div>
          <div className="w-20 h-20 rounded-full border-2 border-dashed border-neutral-300 flex items-center justify-center">
            <span className="text-xs text-neutral-300">الختم</span>
          </div>
        </div>
      </div>

      {/* Invoice footer bar */}
      <div className="flex items-center justify-between mt-8 pt-4 border-t border-[#E4E2DC]/60 text-xs text-neutral-400">
        <div>سجّل بواسطة: {payment.recordedBy.firstName} {payment.recordedBy.lastName}</div>
        <div className="font-mono">{payment.invoiceNumber ?? '—'}</div>
        <div>طُبعت بواسطة منظومة LMS</div>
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
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-md text-sm cursor-pointer text-white/60 hover:text-white hover:bg-white/5"><Settings2 className="w-4 h-4" />الإعدادات</div>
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
        <ChevronLeft className="w-3.5 h-3.5" /><span>سجل المعاملات</span>
        <ChevronLeft className="w-3.5 h-3.5" /><span className="text-neutral-700">عرض الفاتورة</span>
      </div>
      <div className="flex items-center gap-3">
        <div className="relative"><Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400" /><input placeholder="بحث..." className="h-8 pr-9 pl-3 text-sm rounded-md border border-[#E4E2DC] focus:outline-none w-44" /></div>
        <button className="h-8 w-8 flex items-center justify-center rounded-md border border-[#E4E2DC] text-neutral-500"><Bell className="w-4 h-4" /></button>
        <div className="w-8 h-8 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[#0F2544] text-xs font-bold">م</div>
      </div>
    </div>
  );
}

// ─── DEV CONTROLS ─────────────────────────────────────────────────────────────

function DevControls({ state, dispatch }: { state: DevControlsState; dispatch: React.Dispatch<Partial<DevControlsState>> }) {
  const indexedPayments = MOCK_PAYMENTS.map((p, i) => ({ i, id: p._id, type: p.type, hasInv: !!p.invoiceNumber }));
  return (
    <div className="fixed bottom-4 left-4 z-[60] bg-[#071829] text-white rounded-xl p-4 shadow-2xl text-xs font-mono w-60" dir="ltr">
      <div className="font-bold mb-3 text-[#C9A84C] uppercase tracking-wider">⚙ Dev Controls</div>
      <label className="flex items-center justify-between mb-3 cursor-pointer">
        <span className="text-white/70">Simulate Loading</span>
        <button onClick={() => dispatch({ simulateLoading: !state.simulateLoading })} className={`w-8 h-4 rounded-full transition-all relative ${state.simulateLoading ? 'bg-[#C9A84C]' : 'bg-white/20'}`}>
          <span className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all ${state.simulateLoading ? 'right-0.5' : 'left-0.5'}`} />
        </button>
      </label>
      <div className="text-white/30 text-[10px] mb-1.5 uppercase tracking-wider">Payment (p{state.paymentIndex + 1})</div>
      <div className="grid grid-cols-4 gap-1 mb-2">
        {indexedPayments.map(({ i }) => (
          <button key={i} onClick={() => dispatch({ paymentIndex: i })}
            className={`text-[10px] py-1 rounded transition-colors ${state.paymentIndex === i ? 'bg-[#C9A84C] text-white' : 'bg-white/10 text-white/60 hover:bg-white/20'}`}>
            p{i + 1}
          </button>
        ))}
      </div>
      <div className="text-[10px] text-white/40 mt-1">
        {MOCK_PAYMENTS[state.paymentIndex]?.type} · {MOCK_PAYMENTS[state.paymentIndex]?.invoiceNumber ?? 'no inv'}
      </div>
    </div>
  );
}

// ─── INVOICE DETAIL DIALOG ────────────────────────────────────────────────────

interface InvoiceDetailDialogProps {
  paymentId: string;
  isOpen: boolean;
  onClose: () => void;
  simulateLoading?: boolean;
}

function InvoiceDetailDialog({ paymentId, isOpen, onClose, simulateLoading = false }: InvoiceDetailDialogProps) {
  const { data, isLoading } = useGetPaymentByIdQuery(paymentId, simulateLoading);
  const toast = useToast();
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    toast.info('جاري فتح نافذة الطباعة...', 'تأكد من اختيار الحجم A4');
    setTimeout(() => window.print(), 500);
  };

  const handleDownload = () => {
    toast.success('جاري تحضير ملف PDF...', 'سيتم تنزيل الملف خلال لحظات.');
  };

  if (!isOpen) return null;

  const inv = data?.payment.invoiceNumber ?? `INV-${new Date().getFullYear()}-DRAFT`;

  return (
    <>
      {/* Print styles injected inline */}
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          .invoice-print-area, .invoice-print-area * { visibility: visible !important; }
          .invoice-print-area { position: fixed !important; top: 0 !important; left: 0 !important; right: 0 !important; width: 100% !important; background: white !important; padding: 20mm !important; }
          .no-print { display: none !important; }
        }
      `}</style>

      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 no-print" dir="rtl">
        <div className="bg-white rounded-2xl border border-[#E4E2DC] shadow-2xl w-full max-w-4xl mx-4 flex flex-col max-h-[93vh]">

          {/* DIALOG HEADER (no-print) */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4E2DC] flex-shrink-0 no-print">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#0F2544]/10 flex items-center justify-center">
                <FileText className="w-5 h-5 text-[#0F2544]" />
              </div>
              <div>
                <h2 className="text-[16px] font-bold text-[#0F2544] flex items-center gap-2">
                  فاتورة —
                  <code className="font-mono font-bold text-[#C9A84C]">{inv}</code>
                </h2>
                {data && (
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getPaymentTypeConfig(data.payment.type).badge}`}>{getPaymentTypeConfig(data.payment.type).label}</span>
                    <span className="text-xs text-neutral-400">{data && formatCurrency(data.payment.amount)}</span>
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={handlePrint}
                className="flex items-center gap-2 h-9 px-4 text-sm font-medium rounded-lg border border-[#E4E2DC] text-neutral-600 hover:bg-neutral-50 transition-colors">
                <Printer className="w-4 h-4" />طباعة
              </button>
              <button onClick={handleDownload}
                className="flex items-center gap-2 h-9 px-4 text-sm font-medium bg-[#0F2544] text-white rounded-lg hover:bg-[#071829] transition-colors">
                <Download className="w-4 h-4" />تحميل PDF
              </button>
              <button onClick={onClose} className="h-9 px-3 text-sm font-medium text-neutral-600 hover:bg-neutral-100 rounded-lg transition-colors">إغلاق</button>
            </div>
          </div>

          {/* INVOICE BODY (printable) */}
          <div className="flex-1 overflow-y-auto bg-[#F8F7F4] p-4">
            <div ref={printRef} className="invoice-print-area bg-white rounded-xl border border-[#E4E2DC] shadow-sm p-10 min-h-[900px]" dir="rtl">
              {isLoading ? (
                <InvoiceSkeleton />
              ) : data ? (
                <>
                  {/* HEADER */}
                  <InvoiceHeader firm={data.firmInfo} payment={data.payment} />

                  {/* DIVIDERS */}
                  <div className="mt-6 mb-0">
                    <div className="border-t-2 border-[#0F2544]" />
                    <div className="border-t border-[#C9A84C] mt-0.5 opacity-60" />
                  </div>

                  {/* PARTIES */}
                  <InvoicePartiesRow payment={data.payment} />

                  {/* LINE ITEMS */}
                  <InvoiceLineItemsTable payment={data.payment} />

                  {/* TOTALS */}
                  <InvoiceTotalsSection payment={data.payment} />

                  {/* STATUS BANNER */}
                  <InvoicePaymentStatusBanner payment={data.payment} />

                  {/* PAYMOB DETAILS (if applicable) */}
                  {data.payment.paymentMethod === 'paymob' && (data.payment.paymobOrderId || data.payment.paymobTransactionId) && (
                    <div className="mt-4 bg-orange-50 border border-orange-200 rounded-lg p-3 text-xs space-y-1">
                      <div className="font-semibold text-orange-700 mb-1.5">بيانات بايموب</div>
                      {data.payment.paymobOrderId && <div className="flex gap-2"><span className="text-neutral-500">رقم الطلب:</span><code className="font-mono">{data.payment.paymobOrderId}</code></div>}
                      {data.payment.paymobTransactionId && <div className="flex gap-2"><span className="text-neutral-500">رقم المعاملة:</span><code className="font-mono">{data.payment.paymobTransactionId}</code></div>}
                      {data.payment.paymobStatus && <div className="flex gap-2"><span className="text-neutral-500">الحالة:</span><code className="font-mono">{data.payment.paymobStatus}</code></div>}
                    </div>
                  )}

                  {/* LEGAL FOOTER + SIGNATURES */}
                  <InvoiceLegalFooter payment={data.payment} firm={data.firmInfo} />
                </>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <ToastContainer toasts={toast.toasts} />
    </>
  );
}

// ─── DEV REDUCER ──────────────────────────────────────────────────────────────

function devReducer(s: DevControlsState, p: Partial<DevControlsState>): DevControlsState {
  return { ...s, ...p };
}

// ─── PAGE WRAPPER ─────────────────────────────────────────────────────────────

export default function InvoiceDetailPage() {
  const [devState, devDispatch] = useReducer(devReducer, { paymentIndex: 5, simulateLoading: false });
  const [dialogOpen, setDialogOpen] = useState(true);

  const selectedPayment = MOCK_PAYMENTS[devState.paymentIndex]!;
  const toast = useToast();

  return (
    <div className="min-h-screen bg-[#F8F7F4]" dir="rtl">
      <Sidebar />
      <TopBar />
      <main className="mr-[260px] mt-14 px-8 py-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-[22px] font-bold text-[#0F2544]">سجل المعاملات المالية</h1>
            <p className="text-sm text-neutral-500 mt-1">جميع الأتعاب والمدفوعات والمصروفات والاستردادات</p>
          </div>
        </div>

        {/* Payment tiles — click to view invoice */}
        <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm overflow-hidden mb-4">
          <div className="px-5 py-4 border-b border-[#E4E2DC] flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-[#0F2544]">المعاملات ذات الفواتير</h2>
            <span className="text-xs text-neutral-400">انقر على أي صف لعرض الفاتورة</span>
          </div>
          <table className="w-full text-sm">
            <thead><tr className="bg-neutral-50 border-b border-[#E4E2DC]">
              {['#', 'النوع', 'الوصف', 'المبلغ', 'رقم الفاتورة', ''].map(h => (
                <th key={h} className="text-right text-xs font-medium uppercase tracking-wider text-neutral-500 px-4 py-3">{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {MOCK_PAYMENTS.filter(p => p.invoiceNumber).map(p => {
                const cfg = getPaymentTypeConfig(p.type);
                return (
                  <tr key={p._id} onClick={() => { devDispatch({ paymentIndex: MOCK_PAYMENTS.indexOf(p) }); setDialogOpen(true); }}
                    className="h-14 border-b border-[#E4E2DC]/60 cursor-pointer hover:bg-neutral-50/60 transition-colors">
                    <td className="px-4 py-3"><code className="font-mono text-xs bg-neutral-100 px-2 py-0.5 rounded">{p._id}</code></td>
                    <td className="px-4 py-3"><span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${cfg.badge}`}>{cfg.label}</span></td>
                    <td className="px-4 py-3 text-sm text-neutral-700 truncate max-w-[200px]">{p.description}</td>
                    <td className="px-4 py-3 font-mono text-sm font-semibold text-[#0F2544]">{formatCurrency(p.amount)}</td>
                    <td className="px-4 py-3"><code className="font-mono text-xs bg-neutral-100 px-2 py-0.5 rounded text-neutral-600">{p.invoiceNumber}</code></td>
                    <td className="px-4 py-3">
                      <button className="flex items-center gap-1.5 text-xs font-medium text-[#0F2544] hover:text-[#C9A84C] transition-colors">
                        <FileText className="w-3.5 h-3.5" />عرض الفاتورة
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Non-invoice payments row */}
        <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E4E2DC] flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-[#0F2544]">معاملات بدون فاتورة <span className="text-xs font-normal text-neutral-400">(لعرض واجهة الفاتورة النائبة)</span></h2>
          </div>
          <table className="w-full text-sm">
            <thead><tr className="bg-neutral-50 border-b border-[#E4E2DC]">
              {['#', 'النوع', 'الوصف', 'المبلغ', ''].map(h => (
                <th key={h} className="text-right text-xs font-medium uppercase tracking-wider text-neutral-500 px-4 py-3">{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {MOCK_PAYMENTS.filter(p => !p.invoiceNumber).slice(0, 4).map(p => {
                const cfg = getPaymentTypeConfig(p.type);
                return (
                  <tr key={p._id} onClick={() => { devDispatch({ paymentIndex: MOCK_PAYMENTS.indexOf(p) }); setDialogOpen(true); }}
                    className="h-14 border-b border-[#E4E2DC]/60 cursor-pointer hover:bg-neutral-50/60 transition-colors">
                    <td className="px-4 py-3"><code className="font-mono text-xs bg-neutral-100 px-2 py-0.5 rounded">{p._id}</code></td>
                    <td className="px-4 py-3"><span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${cfg.badge}`}>{cfg.label}</span></td>
                    <td className="px-4 py-3 text-sm text-neutral-700 truncate max-w-[220px]">{p.description}</td>
                    <td className="px-4 py-3 font-mono text-sm font-semibold text-[#0F2544]">{formatCurrency(p.amount)}</td>
                    <td className="px-4 py-3">
                      <button className="flex items-center gap-1.5 text-xs font-medium text-neutral-400 hover:text-[#0F2544] transition-colors">
                        <Plus className="w-3.5 h-3.5" />إنشاء فاتورة
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </main>

      <InvoiceDetailDialog
        paymentId={selectedPayment._id}
        isOpen={dialogOpen}
        onClose={() => setDialogOpen(false)}
        simulateLoading={devState.simulateLoading}
      />

      <DevControls state={devState} dispatch={devDispatch} />
      <ToastContainer toasts={toast.toasts} />
    </div>
  );
}

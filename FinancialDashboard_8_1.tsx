'use client';

import React, { useState, useReducer, useEffect } from 'react';
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  LayoutDashboard, Users, ScrollText, Briefcase, CalendarDays,
  CheckSquare, Wallet, Settings2, LogOut, Search, Bell,
  TrendingUp, TrendingDown, AlertCircle, CheckCircle2, AlertTriangle,
  RotateCcw, Receipt, Plus, Download, Eye, Loader2, Building2,
  ChevronLeft,
} from 'lucide-react';

// ─── TYPES ───────────────────────────────────────────────────────────────────

type PaymentType   = 'fee' | 'payment_received' | 'expense' | 'refund';
type PaymentMethod = 'cash' | 'bank_transfer' | 'paymob' | 'check';
type CaseStatus    = 'active'|'adjourned'|'closed'|'won'|'lost'|'settled'|'archived';
type Period        = 'month' | 'quarter' | 'year' | 'all';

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

interface IFinancialKPIs {
  totalFeesCharged: number;
  totalCollected: number;
  totalExpenses: number;
  totalRefunds: number;
  outstandingBalance: number;
  collectionRate: number;
  netRevenue: number;
  thisMonthCollected: number;
  thisMonthFees: number;
  thisMonthExpenses: number;
}

interface IMonthlyFinancialData {
  month: string;
  fees: number;
  collected: number;
  expenses: number;
}

interface ICaseFinancialSummary {
  caseId: string;
  internalFileNumber: string;
  caseSubject: string;
  clientFullNameAr: string;
  totalFees: number;
  totalPaid: number;
  totalExpenses: number;
  outstanding: number;
  lastPaymentDate: string | null;
}

interface DevControlsState {
  simulateLoading: boolean;
  simulateError: boolean;
  simulateZeroOutstanding: boolean;
  period: Period;
}

// ─── HELPERS ─────────────────────────────────────────────────────────────────

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 }).format(amount);
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('ar-EG', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function getPaymentTypeConfig(type: PaymentType) {
  const map: Record<PaymentType, { label: string; badge: string; amountColor: string; sign: string }> = {
    fee:              { label: 'أتعاب',        badge: 'bg-blue-100 text-blue-800',    amountColor: 'text-[#0F2544]',   sign: ''  },
    payment_received: { label: 'دفعة مستلمة', badge: 'bg-green-100 text-green-800',  amountColor: 'text-[#1A7F5A]',   sign: '+' },
    expense:          { label: 'مصروف',        badge: 'bg-orange-100 text-orange-800',amountColor: 'text-amber-700',   sign: '-' },
    refund:           { label: 'استرداد',      badge: 'bg-purple-100 text-purple-800',amountColor: 'text-purple-700',  sign: '-' },
  };
  return map[type];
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
  { _id:'cl1', fullNameAr:'أحمد منصور كمال',               clientType:'individual', phone:'+201012345678' },
  { _id:'cl2', fullNameAr:'شركة النيل للتجارة والتصدير',   clientType:'company',    phone:'+20222345678', companyName:'شركة النيل' },
  { _id:'cl4', fullNameAr:'خالد إبراهيم ناصر',            clientType:'individual', phone:'+201567890123' },
  { _id:'cl5', fullNameAr:'مجموعة الفجر للاستثمار العقاري',clientType:'company',    phone:'+20333456789', companyName:'مجموعة الفجر' },
];

const MOCK_PAYMENTS: IPayment[] = [
  { _id:'p1',  tenant:'t1', case:MOCK_CASES_REF[0]!, client:MOCK_CLIENTS_REF[1]!, type:'fee',              amount:15000, currency:'EGP', description:'أتعاب المحاكمة — الدرجة الابتدائية',              paymentMethod:'cash',          paymentDate:D(-90),  invoiceNumber:null,           receiptUrl:null, recordedBy:MOCK_LAWYERS[0]!, createdAt:D(-90),  updatedAt:D(-90)  },
  { _id:'p2',  tenant:'t1', case:MOCK_CASES_REF[1]!, client:MOCK_CLIENTS_REF[0]!, type:'fee',              amount:6000,  currency:'EGP', description:'أتعاب قضية الإخلاء — درجة ابتدائية',             paymentMethod:'cash',          paymentDate:D(-75),  invoiceNumber:null,           receiptUrl:null, recordedBy:MOCK_LAWYERS[1]!, createdAt:D(-75),  updatedAt:D(-75)  },
  { _id:'p3',  tenant:'t1', case:MOCK_CASES_REF[2]!, client:MOCK_CLIENTS_REF[1]!, type:'fee',              amount:22000, currency:'EGP', description:'أتعاب قضية الاستئناف — كاملة',                   paymentMethod:'bank_transfer',  paymentDate:D(-60),  invoiceNumber:null,           receiptUrl:null, recordedBy:MOCK_LAWYERS[0]!, createdAt:D(-60),  updatedAt:D(-60)  },
  { _id:'p4',  tenant:'t1', case:MOCK_CASES_REF[4]!, client:MOCK_CLIENTS_REF[3]!, type:'fee',              amount:35000, currency:'EGP', description:'أتعاب قضية النقض — الدرجة العليا',                paymentMethod:'bank_transfer',  paymentDate:D(-180), invoiceNumber:null,           receiptUrl:null, recordedBy:MOCK_LAWYERS[0]!, createdAt:D(-180), updatedAt:D(-180) },
  { _id:'p5',  tenant:'t1', case:MOCK_CASES_REF[3]!, client:MOCK_CLIENTS_REF[2]!, type:'fee',              amount:4500,  currency:'EGP', description:'أتعاب قضية الشيك المرتجع',                       paymentMethod:'cash',          paymentDate:D(-30),  invoiceNumber:null,           receiptUrl:null, recordedBy:MOCK_LAWYERS[0]!, createdAt:D(-30),  updatedAt:D(-30)  },
  { _id:'p6',  tenant:'t1', case:MOCK_CASES_REF[0]!, client:MOCK_CLIENTS_REF[1]!, type:'payment_received', amount:8000,  currency:'EGP', description:'دفعة أولى من أتعاب قضية التوريد',               paymentMethod:'bank_transfer',  paymentDate:D(-85),  invoiceNumber:'INV-2025-0041', receiptUrl:'#', recordedBy:MOCK_LAWYERS[0]!, createdAt:D(-85),  updatedAt:D(-85)  },
  { _id:'p7',  tenant:'t1', case:MOCK_CASES_REF[2]!, client:MOCK_CLIENTS_REF[1]!, type:'payment_received', amount:22000, currency:'EGP', description:'سداد كامل أتعاب قضية الاستئناف',                paymentMethod:'bank_transfer',  paymentDate:D(-55),  invoiceNumber:'INV-2024-0187', receiptUrl:'#', recordedBy:MOCK_LAWYERS[0]!, createdAt:D(-55),  updatedAt:D(-55)  },
  { _id:'p8',  tenant:'t1', case:MOCK_CASES_REF[4]!, client:MOCK_CLIENTS_REF[3]!, type:'payment_received', amount:35000, currency:'EGP', description:'سداد كامل أتعاب قضية النقض',                    paymentMethod:'check',          paymentDate:D(-170), invoiceNumber:'INV-2023-0158', receiptUrl:'#', recordedBy:MOCK_LAWYERS[0]!, createdAt:D(-170), updatedAt:D(-170) },
  { _id:'p9',  tenant:'t1', case:MOCK_CASES_REF[1]!, client:MOCK_CLIENTS_REF[0]!, type:'payment_received', amount:6000,  currency:'EGP', description:'سداد أتعاب قضية الإخلاء كاملة',                 paymentMethod:'cash',          paymentDate:D(-70),  invoiceNumber:'INV-2025-0038', receiptUrl:null, recordedBy:MOCK_LAWYERS[1]!, createdAt:D(-70),  updatedAt:D(-70)  },
  { _id:'p10', tenant:'t1', case:MOCK_CASES_REF[0]!, client:MOCK_CLIENTS_REF[1]!, type:'payment_received', amount:5000,  currency:'EGP', description:'دفعة ثانية — قضية التوريد',                     paymentMethod:'paymob',         paymentDate:D(-20),  invoiceNumber:'INV-2025-0058', receiptUrl:'#', recordedBy:MOCK_LAWYERS[0]!, createdAt:D(-20),  updatedAt:D(-20)  },
  { _id:'p11', tenant:'t1', case:MOCK_CASES_REF[0]!, client:MOCK_CLIENTS_REF[1]!, type:'expense',          amount:1200,  currency:'EGP', description:'رسوم دمغة وقيد المحكمة التجارية',               paymentMethod:'cash',          paymentDate:D(-89),  invoiceNumber:null,           receiptUrl:null, recordedBy:MOCK_LAWYERS[1]!, createdAt:D(-89),  updatedAt:D(-89)  },
  { _id:'p12', tenant:'t1', case:MOCK_CASES_REF[0]!, client:MOCK_CLIENTS_REF[1]!, type:'expense',          amount:400,   currency:'EGP', description:'رسوم إعلان قضائي — إعلان الخصم',               paymentMethod:'cash',          paymentDate:D(-80),  invoiceNumber:null,           receiptUrl:null, recordedBy:MOCK_LAWYERS[1]!, createdAt:D(-80),  updatedAt:D(-80)  },
  { _id:'p13', tenant:'t1', case:MOCK_CASES_REF[2]!, client:MOCK_CLIENTS_REF[1]!, type:'expense',          amount:2800,  currency:'EGP', description:'رسوم قيد الاستئناف وطوابع دمغة',               paymentMethod:'cash',          paymentDate:D(-59),  invoiceNumber:null,           receiptUrl:null, recordedBy:MOCK_LAWYERS[0]!, createdAt:D(-59),  updatedAt:D(-59)  },
  { _id:'p14', tenant:'t1', case:MOCK_CASES_REF[4]!, client:MOCK_CLIENTS_REF[3]!, type:'expense',          amount:5200,  currency:'EGP', description:'رسوم الطعن بالنقض والإعلانات القضائية',         paymentMethod:'bank_transfer',  paymentDate:D(-179), invoiceNumber:null,           receiptUrl:null, recordedBy:MOCK_LAWYERS[0]!, createdAt:D(-179), updatedAt:D(-179) },
  { _id:'p15', tenant:'t1', case:MOCK_CASES_REF[3]!, client:MOCK_CLIENTS_REF[2]!, type:'refund',           amount:1500,  currency:'EGP', description:'استرداد جزء من الدفعة المقدمة — تسوية الأتعاب', paymentMethod:'cash',          paymentDate:D(-10),  invoiceNumber:null,           receiptUrl:null, recordedBy:MOCK_LAWYERS[0]!, createdAt:D(-10),  updatedAt:D(-10)  },
  { _id:'p16', tenant:'t1', case:MOCK_CASES_REF[0]!, client:MOCK_CLIENTS_REF[1]!, type:'payment_received', amount:2000,  currency:'EGP', description:'دفعة ثالثة — أتعاب التوريد',                   paymentMethod:'bank_transfer',  paymentDate:D(-5),   invoiceNumber:'INV-2025-0071', receiptUrl:'#', recordedBy:MOCK_LAWYERS[0]!, createdAt:D(-5),   updatedAt:D(-5)   },
];

const MOCK_KPIS_ALL: IFinancialKPIs = {
  totalFeesCharged:   82500,
  totalCollected:     78000,
  totalExpenses:       9600,
  totalRefunds:        1500,
  outstandingBalance:  4500,
  collectionRate:      94.5,
  netRevenue:         66900,
  thisMonthCollected:  7000,
  thisMonthFees:       4500,
  thisMonthExpenses:      0,
};

const MOCK_MONTHLY_DATA: IMonthlyFinancialData[] = [
  { month: 'أكتوبر', fees: 22000, collected: 22000, expenses: 2800 },
  { month: 'نوفمبر', fees: 6000,  collected:  6000, expenses:  400 },
  { month: 'ديسمبر', fees:     0, collected:     0, expenses:    0 },
  { month: 'يناير',  fees: 15000, collected:  8000, expenses: 1200 },
  { month: 'فبراير', fees:  4500, collected:  6000, expenses:    0 },
  { month: 'مارس',   fees:     0, collected:  7000, expenses:    0 },
];

const MOCK_CASE_SUMMARIES_ALL: ICaseFinancialSummary[] = [
  { caseId:'c1', internalFileNumber:'MLF-2025-047', caseSubject:'نزاع تجاري على عقد توريد', clientFullNameAr:'شركة النيل للتجارة',   totalFees:15000, totalPaid:15000, totalExpenses:1600, outstanding:   0, lastPaymentDate:D(-5)   },
  { caseId:'c2', internalFileNumber:'MLF-2025-031', caseSubject:'دعوى إخلاء مسكن',          clientFullNameAr:'أحمد منصور كمال',     totalFees:6000,  totalPaid:6000,  totalExpenses:   0, outstanding:   0, lastPaymentDate:D(-70)  },
  { caseId:'c3', internalFileNumber:'MLF-2024-089', caseSubject:'استئناف حكم ابتدائي',       clientFullNameAr:'شركة النيل للتجارة',  totalFees:22000, totalPaid:22000, totalExpenses:2800, outstanding:   0, lastPaymentDate:D(-55)  },
  { caseId:'c4', internalFileNumber:'MLF-2025-061', caseSubject:'مطالبة بدين — شيك مرتجع', clientFullNameAr:'خالد إبراهيم ناصر',   totalFees:4500,  totalPaid:   0,  totalExpenses:   0, outstanding:4500, lastPaymentDate:null    },
  { caseId:'c5', internalFileNumber:'MLF-2023-008', caseSubject:'طعن بالنقض — نزاع عقاري', clientFullNameAr:'مجموعة الفجر',        totalFees:35000, totalPaid:35000, totalExpenses:5200, outstanding:   0, lastPaymentDate:D(-170) },
];

// ─── MOCK HOOK ────────────────────────────────────────────────────────────────

interface DashboardData {
  kpis: IFinancialKPIs;
  monthlyData: IMonthlyFinancialData[];
  caseSummaries: ICaseFinancialSummary[];
  payments: IPayment[];
}

function useGetFinancialDashboardQuery(
  period: Period,
  opts: { simulateLoading: boolean; simulateError: boolean; simulateZeroOutstanding: boolean }
): { data: DashboardData | undefined; isLoading: boolean; isError: boolean; refetch: () => void } {
  const [state, setState] = useState<{ data: DashboardData | undefined; isLoading: boolean; isError: boolean }>({ data: undefined, isLoading: true, isError: false });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    setState({ data: undefined, isLoading: true, isError: false });
    const t = setTimeout(() => {
      if (opts.simulateError) { setState({ data: undefined, isLoading: false, isError: true }); return; }

      const sliceMap: Record<Period, number> = { month: 1, quarter: 3, year: 6, all: 6 };
      const monthlyData = MOCK_MONTHLY_DATA.slice(-sliceMap[period]);

      const caseSummaries = opts.simulateZeroOutstanding
        ? MOCK_CASE_SUMMARIES_ALL.map(s => ({ ...s, outstanding: 0 }))
        : MOCK_CASE_SUMMARIES_ALL;

      const kpis = opts.simulateZeroOutstanding
        ? { ...MOCK_KPIS_ALL, outstandingBalance: 0, collectionRate: 100 }
        : MOCK_KPIS_ALL;

      setState({ data: { kpis, monthlyData, caseSummaries, payments: MOCK_PAYMENTS }, isLoading: false, isError: false });
    }, opts.simulateLoading ? 99999 : 1200);
    return () => clearTimeout(t);
  }, [period, opts.simulateError, opts.simulateLoading, opts.simulateZeroOutstanding, tick]);

  return { ...state, refetch: () => setTick(t => t + 1) };
}

// ─── SKELETON ─────────────────────────────────────────────────────────────────

function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse bg-neutral-200 rounded-md ${className}`} />;
}

// ─── PERIOD SELECTOR ─────────────────────────────────────────────────────────

interface PeriodSelectorProps { value: Period; onChange: (p: Period) => void; }

function PeriodSelector({ value, onChange }: PeriodSelectorProps) {
  const options: { key: Period; label: string }[] = [
    { key: 'month',   label: 'هذا الشهر'  },
    { key: 'quarter', label: 'آخر ٣ أشهر' },
    { key: 'year',    label: 'هذا العام'  },
    { key: 'all',     label: 'كل الوقت'  },
  ];
  return (
    <div className="flex items-center bg-neutral-100 rounded-lg p-1 gap-0.5">
      {options.map(opt => (
        <button
          key={opt.key}
          onClick={() => onChange(opt.key)}
          className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
            value === opt.key
              ? 'bg-white shadow-sm text-[#0F2544]'
              : 'text-neutral-500 hover:text-neutral-700'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

// ─── KPI CARD ─────────────────────────────────────────────────────────────────

interface KpiCardProps {
  label: string;
  value: string;
  valueColor?: string;
  icon: React.ReactNode;
  iconBg: string;
  subtext?: React.ReactNode;
  trend?: React.ReactNode;
  borderClass?: string;
}

function KpiCard({ label, value, valueColor = 'text-[#0F2544]', icon, iconBg, subtext, trend, borderClass = 'border-[#E4E2DC]' }: KpiCardProps) {
  return (
    <div className={`bg-white rounded-xl border ${borderClass} p-5 shadow-sm`}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-neutral-500 uppercase tracking-wider">{label}</span>
        <div className={`w-9 h-9 rounded-md ${iconBg} flex items-center justify-center`}>{icon}</div>
      </div>
      <div className={`text-2xl font-bold font-mono ${valueColor} mb-1`}>{value}</div>
      {subtext && <div className="mt-1">{subtext}</div>}
      {trend && <div className="flex items-center gap-1 mt-1">{trend}</div>}
    </div>
  );
}

// ─── MONTHLY BAR CHART ────────────────────────────────────────────────────────

interface MonthlyBarChartProps { data: IMonthlyFinancialData[]; }

function MonthlyBarChart({ data }: MonthlyBarChartProps) {
  const fmt = (v: number) => `${(v / 1000).toFixed(0)}k`;
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 4 }} barGap={2} barCategoryGap="28%">
        <CartesianGrid strokeDasharray="3 3" stroke="#E4E2DC" vertical={false} />
        <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#6B7280', fontFamily: 'Cairo, sans-serif' }} axisLine={false} tickLine={false} />
        <YAxis tickFormatter={fmt} tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} width={40} />
        <Tooltip
          formatter={(value: number, name: string) => {
            const labels: Record<string, string> = { fees: 'الأتعاب', collected: 'المحصّل', expenses: 'المصروفات' };
            return [formatCurrency(value), labels[name] ?? name];
          }}
          contentStyle={{ fontFamily: 'Cairo, sans-serif', fontSize: 12, borderRadius: 8, border: '1px solid #E4E2DC', direction: 'rtl' }}
        />
        <Legend
          formatter={(value: string) => {
            const labels: Record<string, string> = { fees: 'الأتعاب', collected: 'المحصّل', expenses: 'المصروفات' };
            return <span style={{ fontSize: 12, fontFamily: 'Cairo, sans-serif', color: '#6B7280' }}>{labels[value] ?? value}</span>;
          }}
          iconType="square"
          iconSize={10}
        />
        <Bar dataKey="fees"      fill="#0F2544" radius={[3, 3, 0, 0]} />
        <Bar dataKey="collected" fill="#1A7F5A" radius={[3, 3, 0, 0]} />
        <Bar dataKey="expenses"  fill="#C9A84C" radius={[3, 3, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

// ─── PIE CHART ────────────────────────────────────────────────────────────────

interface TransactionTypePieChartProps { payments: IPayment[]; }

function TransactionTypePieChart({ payments }: TransactionTypePieChartProps) {
  const counts: Record<PaymentType, number> = { fee: 0, payment_received: 0, expense: 0, refund: 0 };
  payments.forEach(p => counts[p.type]++);
  const total = payments.length;

  const pieData = [
    { name: 'fee',              label: 'أتعاب',        value: counts['fee'],              color: '#0F2544' },
    { name: 'payment_received', label: 'دفعات مستلمة', value: counts['payment_received'], color: '#1A7F5A' },
    { name: 'expense',          label: 'مصروفات',      value: counts['expense'],          color: '#C9A84C' },
    { name: 'refund',           label: 'استردادات',    value: counts['refund'],           color: '#9333EA' },
  ].filter(d => d.value > 0);

  return (
    <div>
      <div className="relative" style={{ height: 200 }}>
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} dataKey="value" paddingAngle={3}>
              {pieData.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: number, _name: string, props: { payload?: { label: string } }) => [
                `${value} معاملة`,
                props.payload?.label ?? '',
              ]}
              contentStyle={{ fontFamily: 'Cairo, sans-serif', fontSize: 12, borderRadius: 8, border: '1px solid #E4E2DC', direction: 'rtl' }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center">
            <div className="text-2xl font-bold text-[#0F2544]">{total}</div>
            <div className="text-xs text-neutral-500">معاملة</div>
          </div>
        </div>
      </div>
      <div className="mt-3 space-y-1.5 px-2">
        {pieData.map(d => (
          <div key={d.name} className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm inline-block flex-shrink-0" style={{ backgroundColor: d.color }} />
              <span className="text-neutral-600">{d.label}</span>
            </div>
            <div className="flex items-center gap-2 text-neutral-500">
              <span>{d.value}</span>
              <span className="text-neutral-400">({Math.round((d.value / total) * 100)}%)</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── ACCOUNTS RECEIVABLE TABLE ────────────────────────────────────────────────

interface AccountsReceivableTableProps {
  summaries: ICaseFinancialSummary[];
  onRecordPayment: (caseId: string) => void;
}

function AccountsReceivableTable({ summaries, onRecordPayment }: AccountsReceivableTableProps) {
  const outstanding = summaries.filter(s => s.outstanding > 0);

  if (outstanding.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mb-4">
          <CheckCircle2 className="w-8 h-8 text-[#1A7F5A]" />
        </div>
        <h3 className="text-[15px] font-semibold text-[#1A7F5A] mb-2">ممتاز! لا توجد أرصدة مستحقة</h3>
        <p className="text-sm text-neutral-500">جميع القضايا تم تحصيل أتعابها بالكامل.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-neutral-50 border-b border-[#E4E2DC]">
            {['القضية', 'الموكل', 'الأتعاب', 'المحصّل', 'المصروفات', 'الرصيد المستحق', 'آخر دفعة', 'الإجراءات'].map(h => (
              <th key={h} className="text-right text-xs font-medium uppercase tracking-wider text-neutral-500 px-4 py-3 whitespace-nowrap">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {outstanding.map(s => (
            <tr key={s.caseId} className="h-14 hover:bg-neutral-50/60 border-b border-[#E4E2DC]/60 transition-colors">
              <td className="px-4 py-3">
                <code className="font-mono text-xs bg-neutral-100 px-2 py-0.5 rounded text-[#0F2544]">{s.internalFileNumber}</code>
                <div className="text-xs text-neutral-500 mt-0.5 truncate max-w-[180px]">{s.caseSubject}</div>
              </td>
              <td className="px-4 py-3 text-sm text-neutral-700 whitespace-nowrap">{s.clientFullNameAr}</td>
              <td className="px-4 py-3 font-mono text-sm text-[#0F2544] whitespace-nowrap">{formatCurrency(s.totalFees)}</td>
              <td className="px-4 py-3 font-mono text-sm text-[#1A7F5A] whitespace-nowrap">{formatCurrency(s.totalPaid)}</td>
              <td className="px-4 py-3 font-mono text-sm text-amber-700 whitespace-nowrap">{formatCurrency(s.totalExpenses)}</td>
              <td className="px-4 py-3 font-mono text-sm text-red-600 font-bold whitespace-nowrap">{formatCurrency(s.outstanding)}</td>
              <td className="px-4 py-3 text-xs text-neutral-400 font-mono whitespace-nowrap">
                {s.lastPaymentDate ? formatDate(s.lastPaymentDate) : 'لا توجد مدفوعات'}
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onRecordPayment(s.caseId)}
                    className="h-8 px-3 text-xs font-medium bg-[#0F2544] text-white rounded-md hover:bg-[#071829] transition-colors whitespace-nowrap"
                  >
                    تسجيل دفعة
                  </button>
                  <button className="h-8 w-8 flex items-center justify-center rounded-md border border-[#E4E2DC] text-neutral-500 hover:bg-neutral-50 transition-colors">
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── RECENT TRANSACTION ROW ───────────────────────────────────────────────────

interface RecentTransactionRowProps { payment: IPayment; isLast: boolean; }

function RecentTransactionRow({ payment, isLast }: RecentTransactionRowProps) {
  const cfg = getPaymentTypeConfig(payment.type);
  const icons: Record<PaymentType, React.ReactNode> = {
    fee:              <Wallet className="w-4 h-4 text-blue-600" />,
    payment_received: <CheckCircle2 className="w-4 h-4 text-[#1A7F5A]" />,
    expense:          <Receipt className="w-4 h-4 text-amber-700" />,
    refund:           <RotateCcw className="w-4 h-4 text-purple-600" />,
  };
  const iconBgs: Record<PaymentType, string> = {
    fee:              'bg-blue-100',
    payment_received: 'bg-green-100',
    expense:          'bg-amber-100',
    refund:           'bg-purple-100',
  };

  return (
    <div className={`flex items-center gap-4 py-3 ${!isLast ? 'border-b border-[#E4E2DC]/60' : ''}`}>
      <div className={`w-9 h-9 rounded-full ${iconBgs[payment.type]} flex items-center justify-center flex-shrink-0`}>
        {icons[payment.type]}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium text-neutral-800 truncate">{payment.description}</div>
        <div className="flex items-center gap-1 mt-0.5">
          <code className="font-mono text-xs bg-neutral-100 px-1.5 py-0.5 rounded text-neutral-600">{payment.case.internalFileNumber}</code>
          <span className="text-xs text-neutral-400"> — </span>
          <span className="text-xs text-neutral-500 truncate">{payment.client.fullNameAr}</span>
        </div>
      </div>
      <div className="text-right flex-shrink-0">
        <div className={`font-mono text-sm font-semibold ${cfg.amountColor}`}>
          {cfg.sign}{formatCurrency(payment.amount)}
        </div>
        <div className="font-mono text-xs text-neutral-400 mt-0.5">{formatDate(payment.paymentDate)}</div>
      </div>
    </div>
  );
}

// ─── RECORD PAYMENT DIALOG (Screen 8.3 inline) ───────────────────────────────

interface RecordPaymentDialogProps { isOpen: boolean; onClose: () => void; preselectedCaseId?: string | null; }

function RecordPaymentDialog({ isOpen, onClose, preselectedCaseId }: RecordPaymentDialogProps) {
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    await new Promise(r => setTimeout(r, 1200));
    setIsSaving(false);
    onClose();
  };

  if (!isOpen) return null;

  const preCase = preselectedCaseId
    ? MOCK_CASES_REF.find(c => c._id === preselectedCaseId)
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" dir="rtl">
      <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-xl w-full max-w-lg mx-4">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4E2DC]">
          <h2 className="text-[18px] font-semibold text-[#0F2544]">تسجيل معاملة مالية</h2>
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-600 text-xl leading-none">✕</button>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div>
            <label className="text-xs font-medium text-neutral-700 mb-1 block">نوع المعاملة</label>
            <select className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm text-neutral-700 focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20">
              <option value="payment_received">دفعة مستلمة</option>
              <option value="fee">أتعاب</option>
              <option value="expense">مصروف</option>
              <option value="refund">استرداد</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-neutral-700 mb-1 block">القضية</label>
            <select className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm text-neutral-700 focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20">
              {MOCK_CASES_REF.map(c => (
                <option key={c._id} value={c._id} selected={c._id === preselectedCaseId}>
                  {c.internalFileNumber} — {c.caseSubject}
                </option>
              ))}
            </select>
          </div>
          {preCase && (
            <div className="bg-blue-50 border border-blue-200 rounded-md px-3 py-2 text-xs text-blue-700">
              الموكل: {preCase.client.fullNameAr}
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-neutral-700 mb-1 block">المبلغ (ج.م)</label>
              <input type="number" placeholder="0.00" className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20" />
            </div>
            <div>
              <label className="text-xs font-medium text-neutral-700 mb-1 block">طريقة الدفع</label>
              <select className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm text-neutral-700 focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20">
                <option value="cash">نقداً</option>
                <option value="bank_transfer">تحويل بنكي</option>
                <option value="check">شيك</option>
                <option value="paymob">بايموب</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-neutral-700 mb-1 block">البيان / الوصف</label>
            <input type="text" placeholder="وصف مختصر للمعاملة..." className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20" />
          </div>
          <div>
            <label className="text-xs font-medium text-neutral-700 mb-1 block">تاريخ المعاملة</label>
            <input type="date" className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20" />
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E4E2DC]">
          <button onClick={onClose} className="h-9 px-4 text-sm font-medium text-neutral-600 hover:bg-neutral-100 rounded-md transition-colors">إلغاء</button>
          <button onClick={handleSave} disabled={isSaving} className="h-9 px-4 text-sm font-medium bg-[#0F2544] text-white rounded-md hover:bg-[#071829] disabled:opacity-70 flex items-center gap-2 transition-colors">
            {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
            {isSaving ? 'جاري الحفظ...' : 'حفظ المعاملة'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── DEV CONTROLS ─────────────────────────────────────────────────────────────

interface DevControlsProps { state: DevControlsState; dispatch: React.Dispatch<Partial<DevControlsState>>; }

function DevControls({ state, dispatch }: DevControlsProps) {
  return (
    <div className="fixed bottom-4 left-4 z-50 bg-[#071829] text-white rounded-xl p-4 shadow-2xl text-xs w-56 font-mono" dir="ltr">
      <div className="font-bold mb-3 text-[#C9A84C] text-xs uppercase tracking-wider">⚙ Dev Controls</div>
      {([
        ['simulateLoading',         'Simulate Loading'],
        ['simulateError',           'Simulate Error'],
        ['simulateZeroOutstanding', 'Zero Outstanding'],
      ] as const).map(([key, label]) => (
        <label key={key} className="flex items-center justify-between mb-2 cursor-pointer">
          <span className="text-white/70">{label}</span>
          <button
            onClick={() => dispatch({ [key]: !state[key] })}
            className={`w-8 h-4 rounded-full transition-all relative ${state[key] ? 'bg-[#C9A84C]' : 'bg-white/20'}`}
          >
            <span className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all ${state[key] ? 'right-0.5' : 'left-0.5'}`} />
          </button>
        </label>
      ))}
    </div>
  );
}

// ─── SIDEBAR ──────────────────────────────────────────────────────────────────

function Sidebar() {
  const navItems = [
    { label: 'لوحة التحكم', icon: LayoutDashboard, active: false },
    { label: 'الموكلون', icon: Users, active: false },
    { label: 'التوكيلات', icon: ScrollText, active: false },
    { label: 'القضايا', icon: Briefcase, active: false },
    { label: 'الجلسات', icon: CalendarDays, active: false },
    { label: 'المهام', icon: CheckSquare, active: false },
    { label: 'المالية', icon: Wallet, active: true },
  ];
  return (
    <div className="fixed right-0 top-0 h-full w-[260px] bg-[#0F2544] flex flex-col z-40" dir="rtl">
      <div className="p-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#C9A84C]/20 flex items-center justify-center flex-shrink-0">
            <Scale className="w-5 h-5 text-[#C9A84C]" />
          </div>
          <div>
            <div className="text-sm font-semibold text-white">مكتب الحق للمحاماة</div>
            <div className="text-xs text-white/50">Al-Haq Law</div>
          </div>
        </div>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        <div className="text-[10px] font-medium text-white/30 uppercase tracking-widest mb-2 px-3">القائمة الرئيسية</div>
        {navItems.map(item => (
          <div
            key={item.label}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium cursor-pointer transition-colors ${
              item.active ? 'bg-white/10 text-[#C9A84C]' : 'text-white/60 hover:text-white hover:bg-white/5'
            }`}
          >
            <item.icon className="w-4 h-4 flex-shrink-0" />
            {item.label}
          </div>
        ))}
        <div className="border-t border-white/10 my-3" />
        <div
          className="flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium cursor-pointer text-white/60 hover:text-white hover:bg-white/5 transition-colors"
        >
          <Settings2 className="w-4 h-4 flex-shrink-0" />
          الإعدادات
        </div>
      </nav>
      <div className="p-4 border-t border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#C9A84C]/30 flex items-center justify-center text-[#C9A84C] text-xs font-bold flex-shrink-0">م</div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-white truncate">محمد السيد</div>
            <div className="text-xs text-white/40">مدير المكتب</div>
          </div>
          <LogOut className="w-4 h-4 text-white/30 hover:text-white cursor-pointer" />
        </div>
      </div>
    </div>
  );
}

function Scale(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2L3 7l3 9h12l3-9z"/><path d="M12 2v20"/><path d="M3 16h18"/>
    </svg>
  );
}

// ─── TOP BAR ─────────────────────────────────────────────────────────────────

function TopBar() {
  return (
    <div className="fixed top-0 right-[260px] left-0 h-14 bg-white border-b border-[#E4E2DC] flex items-center justify-between px-6 z-30" dir="rtl">
      <div className="flex items-center gap-2 text-sm text-neutral-500">
        <span className="text-[#0F2544] font-medium">الرئيسية</span>
        <ChevronLeft className="w-4 h-4 rtl:scale-x-[-1]" />
        <span>الشؤون المالية</span>
      </div>
      <div className="flex items-center gap-3">
        <div className="relative">
          <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input placeholder="بحث..." className="h-8 pr-9 pl-3 text-sm rounded-md border border-[#E4E2DC] focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 w-48" />
        </div>
        <button className="relative h-8 w-8 flex items-center justify-center rounded-md border border-[#E4E2DC] text-neutral-500 hover:bg-neutral-50">
          <Bell className="w-4 h-4" />
          <span className="absolute -top-1 -left-1 w-4 h-4 bg-red-500 rounded-full text-white text-[10px] flex items-center justify-center">٣</span>
        </button>
        <div className="w-8 h-8 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[#0F2544] text-xs font-bold">م</div>
      </div>
    </div>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────

type DevAction = Partial<DevControlsState>;

function devReducer(state: DevControlsState, action: DevAction): DevControlsState {
  return { ...state, ...action };
}

export default function FinancialDashboardPage() {
  const [devState, devDispatch] = useReducer(devReducer, {
    simulateLoading: false,
    simulateError: false,
    simulateZeroOutstanding: false,
    period: 'all',
  });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [preselectedCaseId, setPreselectedCaseId] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useGetFinancialDashboardQuery(devState.period, {
    simulateLoading: devState.simulateLoading,
    simulateError: devState.simulateError,
    simulateZeroOutstanding: devState.simulateZeroOutstanding,
  });

  const openRecordPayment = (caseId?: string) => {
    setPreselectedCaseId(caseId ?? null);
    setDialogOpen(true);
  };

  const recentPayments = data?.payments
    ? [...data.payments].sort((a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime()).slice(0, 5)
    : [];

  const outstandingCount = data?.caseSummaries.filter(s => s.outstanding > 0).length ?? 0;

  return (
    <div className="min-h-screen bg-[#F8F7F4]" dir="rtl">
      <Sidebar />
      <TopBar />

      <main className="mr-[260px] mt-14 px-8 py-6">
        {/* Page Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-[22px] font-bold text-[#0F2544]">الشؤون المالية</h1>
            <p className="text-sm text-neutral-500 mt-1">ملخص مالي شامل للمكتب</p>
          </div>
          <div className="flex items-center gap-3">
            <PeriodSelector value={devState.period} onChange={p => devDispatch({ period: p })} />
            <button className="h-9 px-4 text-sm font-medium rounded-md border border-[#E4E2DC] text-neutral-600 hover:bg-neutral-50 flex items-center gap-2 transition-colors bg-white">
              <Download className="w-4 h-4" />
              تصدير التقرير
            </button>
            <button onClick={() => openRecordPayment()} className="h-9 px-4 text-sm font-medium bg-[#0F2544] text-white rounded-md hover:bg-[#071829] flex items-center gap-2 transition-colors">
              <Plus className="w-4 h-4" />
              تسجيل معاملة
            </button>
          </div>
        </div>

        {/* ERROR STATE */}
        {isError && (
          <div className="flex flex-col items-center justify-center py-32">
            <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mb-4">
              <AlertTriangle className="w-8 h-8 text-red-600" />
            </div>
            <h3 className="text-[15px] font-semibold text-neutral-700 mb-2">تعذّر تحميل البيانات المالية</h3>
            <p className="text-sm text-neutral-500 mb-6">حدث خطأ أثناء جلب البيانات. يرجى المحاولة مجدداً.</p>
            <button onClick={refetch} className="h-9 px-4 text-sm font-medium bg-[#0F2544] text-white rounded-md hover:bg-[#071829]">إعادة المحاولة</button>
          </div>
        )}

        {/* LOADING STATE */}
        {!isError && isLoading && (
          <>
            <div className="grid grid-cols-4 gap-4 mb-6">
              {[1,2,3,4].map(i => (
                <div key={i} className="bg-white rounded-xl border border-[#E4E2DC] p-5 shadow-sm">
                  <Skeleton className="h-3 w-24 mb-4" />
                  <Skeleton className="h-8 w-32 mb-2" />
                  <Skeleton className="h-3 w-20" />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-6 mb-6">
              <div className="col-span-2 bg-white rounded-xl border border-[#E4E2DC] p-5 shadow-sm">
                <Skeleton className="h-4 w-48 mb-4" />
                <Skeleton className="h-48 w-full" />
              </div>
              <div className="bg-white rounded-xl border border-[#E4E2DC] p-5 shadow-sm">
                <Skeleton className="h-4 w-36 mb-4" />
                <Skeleton className="h-48 w-full rounded-full mx-auto" style={{ maxWidth: 180 }} />
              </div>
            </div>
          </>
        )}

        {/* LOADED STATE */}
        {!isError && !isLoading && data && (
          <>
            {/* SECTION 1: KPI CARDS */}
            <div className="grid grid-cols-4 gap-4 mb-4">
              <KpiCard
                label="إجمالي الأتعاب المستحقة"
                value={formatCurrency(data.kpis.totalFeesCharged)}
                icon={<Wallet className="w-4 h-4 text-[#0F2544]" />}
                iconBg="bg-[#0F2544]/10"
                subtext={<span className="text-xs text-neutral-500">{formatCurrency(data.kpis.thisMonthFees)} هذا الشهر</span>}
              />
              <KpiCard
                label="إجمالي المحصّل"
                value={formatCurrency(data.kpis.totalCollected)}
                valueColor="text-[#1A7F5A]"
                icon={<CheckCircle2 className="w-4 h-4 text-[#1A7F5A]" />}
                iconBg="bg-green-100"
                subtext={<span className="text-xs text-[#1A7F5A]">{formatCurrency(data.kpis.thisMonthCollected)} هذا الشهر</span>}
                trend={<><TrendingUp className="w-3 h-3 text-[#1A7F5A]" /><span className="text-xs text-[#1A7F5A]">+{data.kpis.collectionRate}% معدل التحصيل</span></>}
              />
              <KpiCard
                label="الرصيد المستحق"
                value={data.kpis.outstandingBalance > 0 ? formatCurrency(data.kpis.outstandingBalance) : 'لا يوجد رصيد'}
                valueColor={data.kpis.outstandingBalance > 0 ? 'text-red-600' : 'text-[#1A7F5A]'}
                icon={data.kpis.outstandingBalance > 0 ? <AlertCircle className="w-4 h-4 text-red-600" /> : <CheckCircle2 className="w-4 h-4 text-[#1A7F5A]" />}
                iconBg={data.kpis.outstandingBalance > 0 ? 'bg-red-100' : 'bg-green-100'}
                borderClass={data.kpis.outstandingBalance > 5000 ? 'border-red-200' : 'border-[#E4E2DC]'}
                subtext={
                  <div>
                    <span className="text-xs text-neutral-500">نسبة التحصيل {data.kpis.collectionRate}%</span>
                    <div className="mt-1.5 h-1.5 rounded-full bg-neutral-100 overflow-hidden">
                      <div className="h-full bg-[#1A7F5A] rounded-full transition-all" style={{ width: `${data.kpis.collectionRate}%` }} />
                    </div>
                  </div>
                }
              />
              <KpiCard
                label="صافي الإيراد"
                value={formatCurrency(data.kpis.netRevenue)}
                valueColor={data.kpis.netRevenue >= 0 ? 'text-[#0F2544]' : 'text-red-600'}
                icon={<TrendingUp className="w-4 h-4 text-[#C9A84C]" />}
                iconBg="bg-[#C9A84C]/20"
                subtext={<span className="text-xs text-neutral-500">بعد المصروفات والاستردادات</span>}
              />
            </div>

            {/* SECONDARY STATS */}
            <div className="flex gap-3 mb-6">
              <div className="flex items-center gap-2 bg-orange-50 border border-orange-200 rounded-lg px-4 py-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span className="text-sm text-amber-700">إجمالي المصروفات: <span className="font-mono font-semibold">{formatCurrency(data.kpis.totalExpenses)}</span></span>
              </div>
              <div className="flex items-center gap-2 bg-purple-50 border border-purple-200 rounded-lg px-4 py-2">
                <RotateCcw className="w-4 h-4 text-purple-600 flex-shrink-0" />
                <span className="text-sm text-purple-700">إجمالي الاستردادات: <span className="font-mono font-semibold">{formatCurrency(data.kpis.totalRefunds)}</span></span>
              </div>
              <div className="flex items-center gap-2 bg-neutral-50 border border-neutral-200 rounded-lg px-4 py-2">
                <Receipt className="w-4 h-4 text-neutral-500 flex-shrink-0" />
                <span className="text-sm text-neutral-600"><span className="font-mono font-semibold">{data.payments.length}</span> معاملة مسجّلة إجمالاً</span>
              </div>
            </div>

            {/* SECTION 2: CHARTS */}
            <div className="grid grid-cols-3 gap-6 mb-6">
              <div className="col-span-2 bg-white rounded-xl border border-[#E4E2DC] shadow-sm p-5">
                <h2 className="text-[15px] font-semibold text-[#0F2544] mb-1">الأداء المالي الشهري</h2>
                <p className="text-xs text-neutral-500 mb-4">مقارنة الأتعاب والمحصّل والمصروفات</p>
                <MonthlyBarChart data={data.monthlyData} />
              </div>
              <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm p-5">
                <h2 className="text-[15px] font-semibold text-[#0F2544] mb-1">توزيع المعاملات</h2>
                <p className="text-xs text-neutral-500 mb-3">بحسب نوع المعاملة</p>
                <TransactionTypePieChart payments={data.payments} />
              </div>
            </div>

            {/* SECTION 3: ACCOUNTS RECEIVABLE */}
            <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm mb-6">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#E4E2DC]">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-[15px] font-semibold text-[#0F2544]">الذمم المدينة — الأرصدة المستحقة</h2>
                    {outstandingCount > 0 && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-medium">
                        {outstandingCount} قضية
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-neutral-500 mt-0.5">القضايا التي لم يتم تحصيل أتعابها بالكامل</p>
                </div>
              </div>
              <AccountsReceivableTable summaries={data.caseSummaries} onRecordPayment={openRecordPayment} />
            </div>

            {/* SECTION 4: RECENT TRANSACTIONS */}
            <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#E4E2DC]">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#0F2544]">آخر المعاملات المسجّلة</h2>
                  <p className="text-xs text-neutral-500 mt-0.5">أحدث ٥ معاملات مالية</p>
                </div>
                <button className="text-sm text-[#0F2544] font-medium hover:text-[#C9A84C] transition-colors">عرض الكل ←</button>
              </div>
              <div className="px-5">
                {recentPayments.map((payment, idx) => (
                  <RecentTransactionRow key={payment._id} payment={payment} isLast={idx === recentPayments.length - 1} />
                ))}
              </div>
            </div>
          </>
        )}
      </main>

      {/* DIALOG */}
      <RecordPaymentDialog
        isOpen={dialogOpen}
        onClose={() => setDialogOpen(false)}
        preselectedCaseId={preselectedCaseId}
      />

      {/* DEV CONTROLS */}
      <DevControls state={devState} dispatch={devDispatch} />
    </div>
  );
}

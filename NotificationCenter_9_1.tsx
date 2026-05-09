"use client";

import React, { useReducer, useState, useEffect } from "react";
import {
  Bell, BellDot, BellOff, Check, CheckCheck, Trash2, Eye, X,
  LayoutDashboard, Users, ScrollText, Briefcase, CalendarDays,
  CheckSquare, Wallet, Settings2, LogOut, Search, ChevronDown,
  AlertTriangle, Mail, MessageCircle, Plus, ChevronLeft,
} from "lucide-react";

// ─── TYPES ────────────────────────────────────────────────────────────────────

type NotificationType =
  | "session_reminder"
  | "payment_due"
  | "task_overdue"
  | "case_update"
  | "poa_expiry"
  | "system";

interface INotification {
  _id: string;
  type: NotificationType;
  title: string;
  body: string;
  isRead: boolean;
  caseId?: string;
  caseFileNumber?: string;
  sessionId?: string;
  taskId?: string;
  poaId?: string;
  sentViaEmail: boolean;
  sentViaWhatsapp: boolean;
  createdAt: string;
}

type NotifFilter = "all" | "unread";

type NotifUiAction =
  | { type: "MARK_READ"; payload: string }
  | { type: "MARK_ALL_READ" }
  | { type: "DELETE"; payload: string }
  | { type: "SET_FILTER"; payload: NotifFilter }
  | { type: "SET_TYPE_FILTER"; payload: string }
  | { type: "SET_NOTIFICATIONS"; payload: INotification[] };

interface NotifUiState {
  notifications: INotification[];
  filter: NotifFilter;
  typeFilter: string;
}

// ─── HELPERS ──────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("ar-EG", {
    day: "2-digit", month: "2-digit", year: "numeric",
  });
}

function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "الآن";
  if (mins < 60) return `منذ ${mins} دقيقة`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `منذ ${hours} ساعة`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "أمس";
  if (days < 7) return `منذ ${days} أيام`;
  return formatDate(iso);
}

function getNotificationConfig(type: NotificationType): {
  iconBg: string; iconColor: string; dot: string; label: string; borderColor: string;
} {
  const map: Record<NotificationType, { iconBg: string; iconColor: string; dot: string; label: string; borderColor: string }> = {
    session_reminder: { iconBg: "bg-blue-100",    iconColor: "text-blue-600",   dot: "bg-blue-500",    label: "تذكير جلسة",   borderColor: "border-blue-400"   },
    payment_due:      { iconBg: "bg-amber-100",   iconColor: "text-amber-600",  dot: "bg-amber-500",   label: "دفعة مستحقة",  borderColor: "border-amber-400"  },
    task_overdue:     { iconBg: "bg-red-100",     iconColor: "text-red-600",    dot: "bg-red-500",     label: "مهمة متأخرة",  borderColor: "border-red-400"    },
    case_update:      { iconBg: "bg-green-100",   iconColor: "text-green-600",  dot: "bg-green-500",   label: "تحديث قضية",   borderColor: "border-green-400"  },
    poa_expiry:       { iconBg: "bg-orange-100",  iconColor: "text-orange-600", dot: "bg-orange-500",  label: "انتهاء توكيل", borderColor: "border-orange-400" },
    system:           { iconBg: "bg-neutral-100", iconColor: "text-neutral-500",dot: "bg-neutral-400", label: "إشعار النظام", borderColor: "border-neutral-300"},
  };
  return map[type];
}

function getNotifIcon(type: NotificationType): React.ReactNode {
  const cls = `w-5 h-5 ${getNotificationConfig(type).iconColor}`;
  switch (type) {
    case "session_reminder": return <CalendarDays className={cls} />;
    case "payment_due":      return <Wallet className={cls} />;
    case "task_overdue":     return <AlertTriangle className={cls} />;
    case "case_update":      return <Briefcase className={cls} />;
    case "poa_expiry":       return <ScrollText className={cls} />;
    case "system":           return <Bell className={cls} />;
  }
}

// ─── MOCK DATA ────────────────────────────────────────────────────────────────

const D = (days: number) => new Date(Date.now() + days * 86400000).toISOString();
const M = (mins: number) => new Date(Date.now() - mins * 60000).toISOString();

const BASE_NOTIFICATIONS: INotification[] = [
  { _id:"n1", type:"session_reminder", isRead:false, title:"تذكير بجلسة اليوم", body:"لديك جلسة في محكمة القاهرة التجارية — الساعة ٩:٣٠ صباحاً — القضية MLF-2025-047", caseId:"c1", caseFileNumber:"MLF-2025-047", sessionId:"s1", sentViaEmail:true, sentViaWhatsapp:false, createdAt:M(30) },
  { _id:"n2", type:"task_overdue",     isRead:false, title:"مهمة متأخرة عن موعدها", body:'مهمة "متابعة تحصيل الأتعاب من الموكل" متأخرة ٥ أيام — تم التعيين لمحمد السيد', caseId:"c1", caseFileNumber:"MLF-2025-047", taskId:"t5", sentViaEmail:true, sentViaWhatsapp:false, createdAt:M(90) },
  { _id:"n3", type:"payment_due",      isRead:false, title:"رصيد مستحق من شركة النيل", body:"رصيد ٧٬٠٠٠ ج.م. مستحق من شركة النيل للتجارة — القضية MLF-2025-047 — آخر دفعة منذ ٢٠ يوماً", caseId:"c1", caseFileNumber:"MLF-2025-047", sentViaEmail:false, sentViaWhatsapp:false, createdAt:M(180) },
  { _id:"n4", type:"poa_expiry",       isRead:true,  title:"توكيل على وشك الانتهاء", body:"توكيل رقم ت/١١٠٢ للموكل أحمد منصور كمال ينتهي خلال ١٥ يوماً — يرجى التجديد", poaId:"poa3", sentViaEmail:true, sentViaWhatsapp:false, createdAt:M(240) },
  { _id:"n5", type:"session_reminder", isRead:true,  title:"تذكير بجلسة غداً", body:"جلسة غداً في محكمة الجيزة الابتدائية — الساعة ١١:٠٠ ص — الدائرة المدنية الأولى", caseId:"c2", caseFileNumber:"MLF-2025-031", sessionId:"s2", sentViaEmail:true, sentViaWhatsapp:true, createdAt:M(360) },
  { _id:"n6", type:"case_update",      isRead:true,  title:"تحديث على القضية MLF-2025-047", body:'تم رفع مستند جديد على القضية: "إشعار الإخلال بالعقد.pdf" — بواسطة رامي حسن', caseId:"c1", caseFileNumber:"MLF-2025-047", sentViaEmail:false, sentViaWhatsapp:false, createdAt:D(-2) },
  { _id:"n7", type:"task_overdue",     isRead:true,  title:"تذكير: مهمة مقبلة", body:"مهمة 'تحضير قائمة مستندات الجلسة' تستحق خلال ٣ أيام — المسؤول: رامي حسن", taskId:"t2", sentViaEmail:true, sentViaWhatsapp:false, createdAt:D(-3) },
  { _id:"n8", type:"system",           isRead:true,  title:"ترحيب بمنظومة LMS", body:"مرحباً بك في منظومة إدارة المكاتب القانونية. استكشف الميزات المتاحة لمكتبك.", sentViaEmail:true, sentViaWhatsapp:false, createdAt:D(-5) },
  { _id:"n9", type:"payment_due",      isRead:true,  title:"تذكير بالرصيد المستحق", body:"رصيد ٤٬٥٠٠ ج.م. مستحق من خالد إبراهيم ناصر — القضية MLF-2025-061", caseId:"c4", caseFileNumber:"MLF-2025-061", sentViaEmail:true, sentViaWhatsapp:false, createdAt:D(-10) },
  { _id:"n10",type:"case_update",      isRead:true,  title:"تحديث حالة القضية MLF-2024-089", body:'تم تغيير حالة القضية إلى "كسب" — تهانينا! — بواسطة محمد السيد', caseId:"c3", caseFileNumber:"MLF-2024-089", sentViaEmail:false, sentViaWhatsapp:false, createdAt:D(-14) },
];

// ─── REDUCER ──────────────────────────────────────────────────────────────────

function notifReducer(state: NotifUiState, action: NotifUiAction): NotifUiState {
  switch (action.type) {
    case "MARK_READ":
      return { ...state, notifications: state.notifications.map(n => n._id === action.payload ? { ...n, isRead: true } : n) };
    case "MARK_ALL_READ":
      return { ...state, notifications: state.notifications.map(n => ({ ...n, isRead: true })) };
    case "DELETE":
      return { ...state, notifications: state.notifications.filter(n => n._id !== action.payload) };
    case "SET_FILTER":
      return { ...state, filter: action.payload };
    case "SET_TYPE_FILTER":
      return { ...state, typeFilter: action.payload };
    case "SET_NOTIFICATIONS":
      return { ...state, notifications: action.payload };
    default:
      return state;
  }
}

// ─── MOCK HOOKS ───────────────────────────────────────────────────────────────

function useGetNotificationsQuery(simulateLoading: boolean, simulateEmpty: boolean) {
  const [isLoading, setIsLoading] = React.useState(true);
  React.useEffect(() => {
    if (simulateLoading) { setIsLoading(true); return; }
    const t = setTimeout(() => setIsLoading(false), 1200);
    return () => clearTimeout(t);
  }, [simulateLoading]);
  const data = simulateEmpty ? [] : BASE_NOTIFICATIONS;
  return { data, isLoading };
}

// ─── TOAST SYSTEM ─────────────────────────────────────────────────────────────

interface ToastMsg { id: string; type: "success" | "error" | "info"; title: string; desc?: string; }

function useToast() {
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const add = (t: Omit<ToastMsg, "id">) => {
    const id = Math.random().toString(36).slice(2);
    setToasts(p => [...p, { ...t, id }]);
    setTimeout(() => setToasts(p => p.filter(x => x.id !== id)), t.type === "error" ? 6000 : 4000);
  };
  const toast = {
    success: (title: string, desc?: string) => add({ type: "success", title, desc }),
    error:   (title: string, desc?: string) => add({ type: "error",   title, desc }),
    info:    (title: string, desc?: string) => add({ type: "info",    title, desc }),
  };
  return { toasts, toast };
}

function ToastContainer({ toasts }: { toasts: ToastMsg[] }) {
  return (
    <div className="fixed bottom-6 left-6 z-[9999] flex flex-col gap-2 w-72" dir="rtl">
      {toasts.map(t => (
        <div key={t.id} className={`rounded-xl px-4 py-3 shadow-lg text-white text-sm flex items-start gap-3 animate-slideUp ${t.type === "success" ? "bg-[#1A7F5A]" : t.type === "error" ? "bg-[#B91C1C]" : "bg-[#1D4ED8]"}`}>
          <div>
            <div className="font-semibold">{t.title}</div>
            {t.desc && <div className="text-white/80 text-xs mt-0.5">{t.desc}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── SKELETON ─────────────────────────────────────────────────────────────────

function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl border border-[#E4E2DC] p-4 flex items-start gap-4 animate-pulse">
      <div className="w-10 h-10 rounded-full bg-neutral-100 flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 bg-neutral-100 rounded w-2/3" />
        <div className="h-3 bg-neutral-100 rounded w-full" />
        <div className="h-3 bg-neutral-100 rounded w-4/5" />
      </div>
    </div>
  );
}

function SidebarSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      {[1,2,3,4,5].map(i => <div key={i} className="h-8 bg-neutral-100 rounded-lg" />)}
    </div>
  );
}

// ─── DELIVERY BADGES ──────────────────────────────────────────────────────────

function DeliveryBadges({ sentViaEmail, sentViaWhatsapp }: { sentViaEmail: boolean; sentViaWhatsapp: boolean }) {
  return (
    <div className="flex gap-1 mt-1.5">
      {sentViaEmail && (
        <div className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center" title="أُرسل بالبريد الإلكتروني">
          <Mail className="w-2.5 h-2.5 text-blue-600" />
        </div>
      )}
      {sentViaWhatsapp && (
        <div className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center" title="أُرسل بواتساب">
          <MessageCircle className="w-2.5 h-2.5 text-green-600" />
        </div>
      )}
    </div>
  );
}

// ─── NOTIFICATION CARD ────────────────────────────────────────────────────────

interface NotifCardProps {
  notification: INotification;
  onMarkRead: (id: string) => void;
  onDelete: (id: string) => void;
  onNavigate: (n: INotification) => void;
}

function NotificationCard({ notification: n, onMarkRead, onDelete, onNavigate }: NotifCardProps) {
  const cfg = getNotificationConfig(n.type);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = () => {
    if (!confirmDelete) { setConfirmDelete(true); return; }
    setDeleting(true);
    setTimeout(() => { onDelete(n._id); }, 300);
  };

  return (
    <div
      className={`group relative bg-white rounded-xl border transition-all duration-200 p-4 flex items-start gap-4
        ${!n.isRead ? `border-r-4 ${cfg.borderColor} border-t-[#E4E2DC] border-b-[#E4E2DC] border-l-[#E4E2DC] shadow-sm` : "border-[#E4E2DC] bg-neutral-50/40"}
        ${deleting ? "opacity-0 scale-95" : "opacity-100 scale-100"}
        hover:shadow-md`}
    >
      {/* Icon */}
      <div className="flex flex-col items-center gap-1 flex-shrink-0">
        <div className={`w-10 h-10 rounded-full ${cfg.iconBg} flex items-center justify-center`}>
          {getNotifIcon(n.type)}
        </div>
        <DeliveryBadges sentViaEmail={n.sentViaEmail} sentViaWhatsapp={n.sentViaWhatsapp} />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-4">
          <span className={`text-sm leading-snug ${!n.isRead ? "font-semibold text-[#0F2544]" : "font-normal text-neutral-600"}`}>
            {n.title}
          </span>
          <span className="text-xs text-neutral-400 flex-shrink-0 mt-0.5">{formatRelativeTime(n.createdAt)}</span>
        </div>
        <p className="text-xs text-neutral-500 leading-relaxed mt-1 line-clamp-2">{n.body}</p>
        <div className="flex items-center gap-3 mt-2 flex-wrap">
          {n.caseFileNumber && (
            <button
              onClick={() => onNavigate(n)}
              className="flex items-center gap-1 hover:opacity-70 transition-opacity"
            >
              <Briefcase className="w-3 h-3 text-[#C9A84C]" />
              <code className="font-mono text-xs text-[#C9A84C] bg-[#C9A84C]/10 px-1.5 py-0.5 rounded">
                {n.caseFileNumber}
              </code>
            </button>
          )}
          {!n.isRead && (
            <div className="flex items-center gap-1">
              <div className={`w-2 h-2 rounded-full ${cfg.dot}`} />
              <span className={`text-xs font-medium ${cfg.iconColor}`}>جديد</span>
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
        {!n.isRead && (
          <button
            onClick={() => onMarkRead(n._id)}
            className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-green-50 text-neutral-400 hover:text-green-600 transition-colors"
            title="تحديد كمقروء"
          >
            <Check className="w-4 h-4" />
          </button>
        )}
        {(n.caseId ?? n.taskId) && (
          <button
            onClick={() => onNavigate(n)}
            className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-[#C9A84C]/10 text-neutral-400 hover:text-[#C9A84C] transition-colors"
            title="عرض"
          >
            <Eye className="w-4 h-4" />
          </button>
        )}
        <button
          onClick={handleDelete}
          className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors ${confirmDelete ? "bg-red-50 text-red-500" : "hover:bg-red-50 text-neutral-400 hover:text-red-400"}`}
          title={confirmDelete ? "تأكيد الحذف" : "حذف"}
        >
          {confirmDelete ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
        </button>
        {confirmDelete && (
          <button
            onClick={() => setConfirmDelete(false)}
            className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-neutral-100 text-neutral-400 transition-colors"
            title="إلغاء"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
}

// ─── GROUPED SECTION ──────────────────────────────────────────────────────────

interface GroupSectionProps {
  title: string;
  notifications: INotification[];
  onMarkRead: (id: string) => void;
  onDelete: (id: string) => void;
  onNavigate: (n: INotification) => void;
}

function NotificationGroupSection({ title, notifications, onMarkRead, onDelete, onNavigate }: GroupSectionProps) {
  const unreadCount = notifications.filter(n => !n.isRead).length;
  if (notifications.length === 0) return null;
  return (
    <div className="mb-6">
      <div className="sticky top-[56px] bg-[#F8F7F4] py-2 mb-3 flex items-center justify-between z-10">
        <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">{title}</span>
        {unreadCount > 0 && (
          <span className="text-xs font-medium text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
            {unreadCount} غير مقروءة
          </span>
        )}
      </div>
      <div className="space-y-2">
        {notifications.map(n => (
          <NotificationCard key={n._id} notification={n} onMarkRead={onMarkRead} onDelete={onDelete} onNavigate={onNavigate} />
        ))}
      </div>
    </div>
  );
}

// ─── SUMMARY BAR ─────────────────────────────────────────────────────────────

function NotificationSummaryBar({ notifications, onFilterUnread }: { notifications: INotification[]; onFilterUnread: () => void }) {
  const unread   = notifications.filter(n => !n.isRead).length;
  const sessions = notifications.filter(n => n.type === "session_reminder").length;
  const tasks    = notifications.filter(n => n.type === "task_overdue").length;
  const payments = notifications.filter(n => n.type === "payment_due").length;
  return (
    <div className="flex items-center gap-2 mb-5 flex-wrap">
      <span className="text-sm text-neutral-500 font-medium">{notifications.length} إشعار</span>
      {unread > 0 && (
        <button onClick={onFilterUnread} className="px-2.5 py-1 text-xs font-medium bg-red-50 text-red-700 rounded-full hover:bg-red-100 transition-colors">
          {unread} غير مقروء
        </button>
      )}
      {sessions > 0 && <span className="px-2.5 py-1 text-xs font-medium bg-blue-50 text-blue-700 rounded-full">{sessions} جلسة</span>}
      {tasks    > 0 && <span className="px-2.5 py-1 text-xs font-medium bg-red-50 text-red-700 rounded-full">{tasks} مهمة</span>}
      {payments > 0 && <span className="px-2.5 py-1 text-xs font-medium bg-amber-50 text-amber-700 rounded-full">{payments} دفعة</span>}
    </div>
  );
}

// ─── LEFT FILTERS PANEL ───────────────────────────────────────────────────────

interface FiltersPanelProps {
  filter: NotifFilter;
  typeFilter: string;
  notifications: INotification[];
  onFilter: (f: NotifFilter) => void;
  onTypeFilter: (t: string) => void;
  onMarkAllRead: () => void;
  onDeleteAllRead: () => void;
}

const ALL_TYPES: NotificationType[] = ["session_reminder","payment_due","task_overdue","case_update","poa_expiry","system"];

function NotificationFiltersPanel({ filter, typeFilter, notifications, onFilter, onTypeFilter, onMarkAllRead, onDeleteAllRead }: FiltersPanelProps) {
  const unreadCount = notifications.filter(n => !n.isRead).length;
  const allRead = unreadCount === 0;

  return (
    <div className="bg-white rounded-xl border border-[#E4E2DC] p-4 sticky top-24">
      {/* Read filter */}
      <p className="text-xs font-medium uppercase tracking-wider text-neutral-400 mb-3">عرض</p>
      <div className="space-y-1 mb-4">
        {[
          { key: "all" as NotifFilter,    label: "جميع الإشعارات",  Icon: Bell    },
          { key: "unread" as NotifFilter, label: "غير المقروءة فقط", Icon: BellDot },
        ].map(({ key, label, Icon }) => (
          <button
            key={key}
            onClick={() => onFilter(key)}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors text-right ${filter === key ? "bg-[#0F2544]/5 text-[#0F2544] font-medium" : "text-neutral-600 hover:bg-neutral-50"}`}
          >
            <div className="flex items-center gap-2">
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </div>
            {key === "unread" && unreadCount > 0 && (
              <span className="text-xs font-bold bg-red-100 text-red-700 rounded-full px-1.5 py-0.5">{unreadCount}</span>
            )}
          </button>
        ))}
      </div>

      <div className="border-t border-[#E4E2DC] my-3" />

      {/* Type filter */}
      <p className="text-xs font-medium uppercase tracking-wider text-neutral-400 mb-3">حسب النوع</p>
      <div className="space-y-1 mb-4">
        <button
          onClick={() => onTypeFilter("")}
          className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors text-right ${typeFilter === "" ? "bg-[#0F2544]/5 text-[#0F2544] font-medium" : "text-neutral-600 hover:bg-neutral-50"}`}
        >
          <div className="w-2 h-2 rounded-full bg-neutral-300" />
          <span className="flex-1">الكل</span>
          <span className="text-xs text-neutral-400">{notifications.length}</span>
        </button>
        {ALL_TYPES.map(t => {
          const cfg = getNotificationConfig(t);
          const count = notifications.filter(n => n.type === t).length;
          if (count === 0) return null;
          return (
            <button
              key={t}
              onClick={() => onTypeFilter(t)}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors text-right ${typeFilter === t ? `${cfg.iconBg} ${cfg.iconColor} font-medium` : "text-neutral-600 hover:bg-neutral-50"}`}
            >
              <div className={`w-2 h-2 rounded-full ${cfg.dot} flex-shrink-0`} />
              <span className="flex-1">{cfg.label}</span>
              <span className="text-xs text-neutral-400">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="border-t border-[#E4E2DC] my-3" />

      {/* Actions */}
      <div className="space-y-1">
        <button
          onClick={onMarkAllRead}
          disabled={allRead}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-neutral-600 hover:bg-neutral-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <CheckCheck className="w-4 h-4" />
          <span>قراءة الكل</span>
        </button>
        <button
          onClick={onDeleteAllRead}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-red-600 hover:bg-red-50 transition-colors"
        >
          <Trash2 className="w-4 h-4" />
          <span>حذف المقروءة</span>
        </button>
      </div>
    </div>
  );
}

// ─── DEV CONTROLS ─────────────────────────────────────────────────────────────

interface DevControlsProps {
  simulateLoading: boolean;
  simulateAllRead: boolean;
  simulateEmpty: boolean;
  onToggle: (key: "simulateLoading" | "simulateAllRead" | "simulateEmpty") => void;
}

function DevControls({ simulateLoading, simulateAllRead, simulateEmpty, onToggle }: DevControlsProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className="fixed bottom-6 right-6 z-50" dir="ltr">
      <button
        onClick={() => setOpen(!open)}
        className="bg-[#0F2544] text-white text-xs px-3 py-1.5 rounded-full shadow-lg hover:bg-[#071829] transition-colors"
      >
        ⚙ Dev Controls
      </button>
      {open && (
        <div className="absolute bottom-9 right-0 bg-white border border-[#E4E2DC] rounded-xl shadow-xl p-4 w-56 space-y-2">
          <p className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-2">Simulation</p>
          {[
            { key: "simulateLoading" as const, label: "Loading State",  val: simulateLoading },
            { key: "simulateAllRead" as const, label: "All Read",        val: simulateAllRead },
            { key: "simulateEmpty"  as const, label: "Empty State",     val: simulateEmpty   },
          ].map(({ key, label, val }) => (
            <label key={key} className="flex items-center justify-between cursor-pointer">
              <span className="text-xs text-neutral-600">{label}</span>
              <button
                onClick={() => onToggle(key)}
                className={`w-8 h-4 rounded-full transition-colors relative ${val ? "bg-[#0F2544]" : "bg-neutral-200"}`}
              >
                <div className={`w-3 h-3 bg-white rounded-full absolute top-0.5 transition-all ${val ? "left-4.5 translate-x-0.5" : "left-0.5"}`} style={{ left: val ? "calc(100% - 14px)" : "2px" }} />
              </button>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── SIDEBAR ──────────────────────────────────────────────────────────────────

function Sidebar({ unreadCount }: { unreadCount: number }) {
  const navGroups = [
    { label: "الرئيسية", items: [{ icon: LayoutDashboard, label: "لوحة التحكم", active: false }] },
    { label: "إدارة القضايا", items: [
      { icon: Users,        label: "العملاء",    active: false },
      { icon: ScrollText,   label: "التوكيلات",  active: false },
      { icon: Briefcase,    label: "القضايا",    active: false },
      { icon: CalendarDays, label: "الجلسات",    active: false },
    ]},
    { label: "التشغيل", items: [
      { icon: CheckSquare, label: "المهام",    active: false },
      { icon: Wallet,      label: "المالية",   active: false },
    ]},
    { label: "الإعدادات", items: [
      { icon: Settings2, label: "إعدادات المكتب", active: false },
    ]},
  ];

  return (
    <div className="fixed right-0 top-0 h-screen w-[260px] bg-[#0F2544] flex flex-col z-30">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#C9A84C]/20 flex items-center justify-center">
            <Scale className="w-5 h-5 text-[#C9A84C]" />
          </div>
          <div>
            <div className="text-white font-bold text-sm leading-tight">مكتب الحق للمحاماة</div>
            <div className="text-white/50 text-xs">Al-Haq Law</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
        {navGroups.map(g => (
          <div key={g.label}>
            <p className="text-white/30 text-[10px] font-semibold uppercase tracking-widest px-3 mb-1">{g.label}</p>
            {g.items.map(item => (
              <button key={item.label} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-white/60 hover:text-white hover:bg-white/5 text-sm transition-colors text-right">
                <item.icon className="w-4 h-4 flex-shrink-0" />
                {item.label}
              </button>
            ))}
          </div>
        ))}
      </nav>

      {/* User */}
      <div className="px-4 py-4 border-t border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#C9A84C]/30 flex items-center justify-center flex-shrink-0">
            <span className="text-[#C9A84C] text-xs font-bold">م</span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-white text-xs font-semibold truncate">محمد السيد</div>
            <div className="text-white/40 text-[10px]">مدير المكتب</div>
          </div>
          <button className="text-white/30 hover:text-white/70 transition-colors">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

// Minimal Scale icon fallback
function Scale({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 16 L8 16" /><path d="M12 3 L12 16" />
      <path d="M5 7 L19 7" /><circle cx="5" cy="10" r="3" /><circle cx="19" cy="10" r="3" />
      <path d="M12 3 L3 7" /><path d="M12 3 L21 7" />
    </svg>
  );
}

// ─── TOP BAR ──────────────────────────────────────────────────────────────────

function TopBar({ unreadCount, onBellClick }: { unreadCount: number; onBellClick: () => void }) {
  return (
    <div className="fixed top-0 left-0 right-[260px] h-14 bg-white border-b border-[#E4E2DC] flex items-center justify-between px-6 z-20">
      {/* Breadcrumb RTL: right side */}
      <div className="flex items-center gap-1 text-sm text-neutral-500">
        <span className="text-[#0F2544] font-medium">مركز الإشعارات</span>
        <ChevronLeft className="w-4 h-4 rtl:scale-x-[-1]" />
        <span>الرئيسية</span>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3">
        <button className="w-8 h-8 rounded-md flex items-center justify-center hover:bg-neutral-100 text-neutral-500 transition-colors">
          <Search className="w-4 h-4" />
        </button>
        <button onClick={onBellClick} className="relative w-8 h-8 rounded-md flex items-center justify-center hover:bg-neutral-100 text-neutral-500 transition-colors">
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -left-1 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1">
              {unreadCount > 9 ? "٩+" : unreadCount}
            </span>
          )}
        </button>
        <div className="w-8 h-8 rounded-full bg-[#0F2544]/10 flex items-center justify-center cursor-pointer">
          <span className="text-[#0F2544] text-xs font-bold">م</span>
        </div>
      </div>
    </div>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────

export default function NotificationsPage() {
  const [devState, setDevState] = useState({
    simulateLoading: false,
    simulateAllRead: false,
    simulateEmpty: false,
  });

  const { data: rawData, isLoading } = useGetNotificationsQuery(devState.simulateLoading, devState.simulateEmpty);

  const [uiState, dispatch] = useReducer(notifReducer, {
    notifications: [],
    filter: "all",
    typeFilter: "",
  });

  useEffect(() => {
    if (!isLoading) {
      let data = [...rawData];
      if (devState.simulateAllRead) data = data.map(n => ({ ...n, isRead: true }));
      dispatch({ type: "SET_NOTIFICATIONS", payload: data });
    }
  }, [isLoading, rawData, devState.simulateAllRead]);

  const { toasts, toast } = useToast();
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(10);

  // Filtered notifications
  const filtered = uiState.notifications
    .filter(n => uiState.filter === "unread" ? !n.isRead : true)
    .filter(n => uiState.typeFilter ? n.type === uiState.typeFilter : true);

  const shown = filtered.slice(0, visibleCount);

  // Group by date
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfWeek  = startOfToday - 7 * 86400000;

  const todayNotifs    = shown.filter(n => new Date(n.createdAt).getTime() >= startOfToday);
  const thisWeekNotifs = shown.filter(n => { const t = new Date(n.createdAt).getTime(); return t < startOfToday && t >= startOfWeek; });
  const olderNotifs    = shown.filter(n => new Date(n.createdAt).getTime() < startOfWeek);

  const unreadCount = uiState.notifications.filter(n => !n.isRead).length;

  // Handlers
  const handleMarkRead = (id: string) => {
    dispatch({ type: "MARK_READ", payload: id });
    toast.success("تم تحديده كمقروء");
  };

  const handleMarkAllRead = () => {
    dispatch({ type: "MARK_ALL_READ" });
    toast.success("تم تحديد جميع الإشعارات كمقروءة");
  };

  const handleDelete = (id: string) => {
    dispatch({ type: "DELETE", payload: id });
    toast.success("تم حذف الإشعار");
  };

  const handleDeleteAllRead = () => {
    const readIds = uiState.notifications.filter(n => n.isRead).map(n => n._id);
    readIds.forEach(id => dispatch({ type: "DELETE", payload: id }));
    toast.success("تم حذف الإشعارات المقروءة", `${readIds.length} إشعار`);
    setDeleteConfirmOpen(false);
  };

  const handleNavigate = (n: INotification) => {
    toast.info("جاري الانتقال للقضية...", n.caseFileNumber);
  };

  const toggleDev = (key: keyof typeof devState) => {
    setDevState(p => ({ ...p, [key]: !p[key] }));
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4]" dir="rtl" style={{ fontFamily: "'Cairo', 'Noto Sans Arabic', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700;800&display=swap');
        @keyframes slideUp { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        .animate-slideUp { animation: slideUp 0.25s ease; }
      `}</style>

      <Sidebar unreadCount={unreadCount} />
      <TopBar unreadCount={unreadCount} onBellClick={() => dispatch({ type: "SET_FILTER", payload: "unread" })} />

      {/* Main content */}
      <div className="mr-[260px] mt-14 px-8 py-6">
        {/* Page header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-[22px] font-bold text-[#0F2544]">مركز الإشعارات</h1>
            <p className="text-sm text-neutral-500 mt-1">جميع إشعاراتك ومتابعاتك في مكان واحد</p>
          </div>
        </div>

        {/* Two-column layout */}
        <div className="grid grid-cols-4 gap-6">
          {/* Filters sidebar */}
          <div className="col-span-1">
            {isLoading ? (
              <div className="bg-white rounded-xl border border-[#E4E2DC] p-4">
                <SidebarSkeleton />
              </div>
            ) : (
              <NotificationFiltersPanel
                filter={uiState.filter}
                typeFilter={uiState.typeFilter}
                notifications={uiState.notifications}
                onFilter={f => dispatch({ type: "SET_FILTER", payload: f })}
                onTypeFilter={t => dispatch({ type: "SET_TYPE_FILTER", payload: t })}
                onMarkAllRead={handleMarkAllRead}
                onDeleteAllRead={() => setDeleteConfirmOpen(true)}
              />
            )}
          </div>

          {/* Main list */}
          <div className="col-span-3">
            {isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
              </div>
            ) : (
              <>
                {uiState.notifications.length > 0 && (
                  <NotificationSummaryBar
                    notifications={uiState.notifications}
                    onFilterUnread={() => dispatch({ type: "SET_FILTER", payload: "unread" })}
                  />
                )}

                {shown.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-24 text-center">
                    <div className="w-16 h-16 rounded-full bg-neutral-100 flex items-center justify-center mb-4">
                      <BellOff className="w-8 h-8 text-neutral-300" />
                    </div>
                    <h3 className="text-[15px] font-semibold text-neutral-700 mb-2">
                      {uiState.filter === "unread" ? "لا توجد إشعارات غير مقروءة" : "لا توجد إشعارات بعد"}
                    </h3>
                    {uiState.filter === "unread" && (
                      <button
                        onClick={() => dispatch({ type: "SET_FILTER", payload: "all" })}
                        className="text-sm text-[#0F2544] underline underline-offset-2 mt-1 hover:text-[#C9A84C] transition-colors"
                      >
                        عرض الكل
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    <NotificationGroupSection title="اليوم"       notifications={todayNotifs}    onMarkRead={handleMarkRead} onDelete={handleDelete} onNavigate={handleNavigate} />
                    <NotificationGroupSection title="هذا الأسبوع" notifications={thisWeekNotifs} onMarkRead={handleMarkRead} onDelete={handleDelete} onNavigate={handleNavigate} />
                    <NotificationGroupSection title="أقدم"        notifications={olderNotifs}    onMarkRead={handleMarkRead} onDelete={handleDelete} onNavigate={handleNavigate} />

                    {filtered.length > visibleCount && (
                      <div className="flex justify-center mt-4">
                        <button
                          onClick={() => setVisibleCount(v => v + 5)}
                          className="flex items-center gap-2 text-sm text-neutral-500 hover:text-[#0F2544] transition-colors px-4 py-2 rounded-lg hover:bg-white border border-transparent hover:border-[#E4E2DC]"
                        >
                          <ChevronDown className="w-4 h-4" />
                          تحميل المزيد
                        </button>
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Delete all read confirm dialog */}
      {deleteConfirmOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center" dir="rtl">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full mx-4 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                <Trash2 className="w-5 h-5 text-red-600" />
              </div>
              <h3 className="text-[17px] font-bold text-[#0F2544]">حذف الإشعارات المقروءة</h3>
            </div>
            <p className="text-sm text-neutral-500 mb-6">هل تريد حذف جميع الإشعارات المقروءة؟ لا يمكن التراجع عن هذا الإجراء.</p>
            <div className="flex gap-3 justify-start">
              <button
                onClick={handleDeleteAllRead}
                className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors"
              >
                حذف
              </button>
              <button
                onClick={() => setDeleteConfirmOpen(false)}
                className="px-4 py-2 text-sm font-medium text-neutral-600 rounded-lg hover:bg-neutral-100 transition-colors"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer toasts={toasts} />
      <DevControls
        simulateLoading={devState.simulateLoading}
        simulateAllRead={devState.simulateAllRead}
        simulateEmpty={devState.simulateEmpty}
        onToggle={toggleDev}
      />
    </div>
  );
}

import { useState } from "react";
import { Bell, Check } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useWithdrawals } from "@/context/WithdrawalContext";

type NotificationFilter = "all" | "unread" | "read";
type WithdrawalNotificationsProps = { variant: "icon" | "menu" };

export default function WithdrawalNotifications({ variant }: WithdrawalNotificationsProps) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<NotificationFilter>("all");
  const { notifications, markNotificationRead, markAllNotificationsRead } = useWithdrawals();
  const unreadCount = notifications.filter((notification) => !notification.read).length;
  const visibleNotifications = notifications.filter((notification) =>
    filter === "all" || (filter === "unread" ? !notification.read : notification.read)
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {variant === "icon" ? (
          <button
            type="button"
            aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
            data-testid="button-open-notifications"
            className="relative w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"
          >
            <Bell className="w-3.5 h-3.5 text-white" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-blue-600 text-white text-[9px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>
        ) : (
          <button
            type="button"
            aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
            data-testid="button-open-notifications"
            className="w-full flex items-center justify-between py-4 border-b border-[#1e2530]"
          >
            <span className="text-white text-base flex items-center gap-2">
              <Bell className="w-4 h-4" /> Notifications
            </span>
            {unreadCount > 0 && (
              <span className="bg-blue-600 text-white text-[10px] rounded-full min-w-5 h-5 px-1 flex items-center justify-center font-bold">
                {unreadCount}
              </span>
            )}
          </button>
        )}
      </DialogTrigger>
      <DialogContent
        className="max-h-[85vh] overflow-y-auto border-[#263242] bg-[#0f1923] p-5 text-white sm:rounded-2xl"
      >
        <DialogHeader className="pr-8 text-left">
          <DialogTitle className="text-white">Notifications</DialogTitle>
          <DialogDescription className="text-xs text-gray-400">
            Updates about your withdrawal requests.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1" aria-label="Notification filters">
            {(["all", "unread", "read"] as const).map((filterOption) => (
              <button
                key={filterOption}
                type="button"
                aria-pressed={filter === filterOption}
                data-testid={`button-filter-${filterOption}`}
                onClick={() => setFilter(filterOption)}
                className={`rounded-full px-3 py-1.5 text-xs capitalize ${
                  filter === filterOption ? "bg-blue-600 text-white" : "bg-[#182330] text-gray-400"
                }`}
              >
                {filterOption}
              </button>
            ))}
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              data-testid="button-mark-all-notifications-read"
              onClick={markAllNotificationsRead}
              className="text-xs text-blue-300 hover:text-blue-200"
            >
              Mark all read
            </button>
          )}
        </div>
        <div className="space-y-2">
          {visibleNotifications.length === 0 ? (
            <p data-testid="text-notification-empty" className="rounded-xl border border-[#263242] p-5 text-center text-sm text-gray-400">
              {filter === "unread" ? "No unread notifications." :
                filter === "read" ? "No read notifications." : "No withdrawal updates yet."}
            </p>
          ) : visibleNotifications.map((notification) => (
            <div
              key={notification.id}
              data-testid={`notification-${notification.id}`}
              className={`rounded-xl border p-3 ${
                notification.read
                  ? "border-[#263242] bg-[#111c28]"
                  : notification.status === "failed"
                    ? "border-red-800/50 bg-red-950/20"
                    : "border-amber-800/40 bg-amber-950/20"
              }`}
            >
              <div className="flex items-start gap-3">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                  notification.read ? "bg-gray-600" :
                    notification.status === "failed" ? "bg-red-400" : "bg-amber-400"
                }`} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white">
                    Withdrawal {notification.status}
                  </p>
                  <p className="mt-1 text-xs text-gray-300">
                    {notification.method} · ${notification.amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </p>
                  <p className="mt-1 text-[10px] text-gray-500">
                    {new Date(notification.createdAt).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })} · {notification.read ? "Read" : "Unread"}
                  </p>
                </div>
                {!notification.read && (
                  <button
                    type="button"
                    data-testid={`button-mark-notification-read-${notification.id}`}
                    aria-label={`Mark as read: Withdrawal ${notification.status}`}
                    onClick={() => markNotificationRead(notification.id)}
                    className="flex shrink-0 items-center gap-1 rounded-lg bg-[#1b2c3c] px-2 py-1.5 text-[10px] text-blue-200"
                  >
                    <Check className="h-3 w-3" /> Mark read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

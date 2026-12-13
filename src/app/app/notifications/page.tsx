"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { employeeService } from "@/lib/services/employeeService";
import { AppNotification } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export default function NotificationsPage() {
  const [items, setItems] = useState<AppNotification[]>([]);

  const load = async () => setItems(await employeeService.listNotifications());
  useEffect(() => {
    employeeService.listNotifications().then(setItems);
  }, []);

  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader
        title="Notifications Center"
        subtitle="Low stock alerts, overdue invoices, birthdays, and automation outcomes"
        actions={
          <>
            <Button size="sm" variant="outline" onClick={async () => { await employeeService.markAllNotificationsRead(); toast.success("All marked read"); load(); }}>
              <CheckCheck className="w-3.5 h-3.5" /> Mark All Read
            </Button>
            <Button size="sm" variant="outline" onClick={async () => { await employeeService.clearNotifications(); toast.success("Cleared"); load(); }}>
              <Trash2 className="w-3.5 h-3.5" /> Clear All
            </Button>
          </>
        }
      />

      {items.length === 0 ? (
        <EmptyState icon={Bell} title="All caught up" description="No unread notifications right now." />
      ) : (
        <Card>
          <CardContent className="p-0 divide-y divide-[#EFE9DC]">
            {items.map((n) => (
              <div key={n.id} className={`p-4 flex items-start justify-between gap-4 ${n.isRead ? "opacity-70" : "bg-[#FCFBF8]"}`}>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge tone={n.type === "low_stock" || n.type === "overdue" ? "danger" : "gold"}>{n.type}</Badge>
                    <h3 className="text-sm font-bold text-[#0B1F3A]">{n.title}</h3>
                  </div>
                  <p className="text-xs text-[#475569]">{n.message}</p>
                  {n.link && (
                    <Link href={n.link} className="inline-block text-xs font-semibold text-[#8A6719] hover:underline pt-1">
                      Open related screen →
                    </Link>
                  )}
                </div>
                {!n.isRead && (
                  <Button size="sm" variant="ghost" onClick={async () => { await employeeService.markNotificationRead(n.id); load(); }}>
                    Mark Read
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

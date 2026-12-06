"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  ClipboardList,
  FilePlus2,
  LayoutDashboard,
  LogIn,
  LogOut,
  Map as MapIcon,
  Menu,
  Radio,
  Settings2,
  ShieldCheck,
  UserCheck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn, formatRelativeTime } from "@/lib/utils/cn";
import type { CivicNotification, UserProfile } from "@/types/civic";

interface AppShellProps {
  user: UserProfile | null;
  supabaseConfigured: boolean;
  geminiConfigured: boolean;
  notifications?: CivicNotification[];
  children: React.ReactNode;
}

export function AppShell({
  user,
  supabaseConfigured,
  geminiConfigured,
  notifications = [],
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [busyRole, setBusyRole] = useState(false);

  const isAuthority =
    user?.role === "administrator" || user?.role === "department_officer";

  const unreadCount = notifications.filter((n) => !n.read_at).length;

  const citizenLinks = [
    { href: "/citizen", label: "Citizen Portal", icon: UserCheck },
    { href: "/citizen/report", label: "Report Issue", icon: FilePlus2 },
  ];

  const authorityLinks = [
    { href: "/dashboard", label: "Command Center", icon: LayoutDashboard },
    { href: "/complaints", label: "Complaints", icon: ClipboardList },
    { href: "/map", label: "City Map", icon: MapIcon },
    { href: "/analytics", label: "Analytics", icon: BarChart3 },
    { href: "/departments", label: "Departments", icon: Building2 },
  ];

  const navLinks = isAuthority
    ? [...authorityLinks, ...citizenLinks]
    : citizenLinks;

  async function handleLogout() {
    await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    window.location.assign("/login");
  }

  async function handleDemoRoleSwitch(
    role: "citizen" | "administrator" | "department_officer"
  ) {
    setBusyRole(true);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "demo_switch", role }),
      });
      if (res.ok) {
        if (role === "citizen" && pathname.startsWith("/dashboard")) {
          window.location.assign("/citizen");
        } else if (role !== "citizen" && pathname === "/citizen") {
          window.location.assign("/dashboard");
        } else {
          window.location.reload();
        }
      }
    } finally {
      setBusyRole(false);
    }
  }

  async function handleMarkRead(id: string) {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0b100e] text-[#f1f5f3]">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[#203029] bg-[#0e1513]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden rounded-md p-1.5 text-[#98aba2] hover:bg-[#16221d] hover:text-[#f1f5f3]"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[#b9f33d]/40 bg-[#15281f] text-[#b9f33d]">
                <Radio className="h-4 w-4" />
              </div>
              <div className="leading-tight">
                <span className="block text-sm font-semibold tracking-tight text-[#f1f5f3]">
                  CivicSignal
                </span>
                <span className="hidden sm:block text-[10px] uppercase tracking-widest text-[#7c9288]">
                  Urban Intelligence
                </span>
              </div>
            </Link>

            <div className="hidden 2xl:flex items-center gap-1.5 ml-2 pl-2 border-l border-[#203029]">
              <Link href="/setup">
                <Badge
                  variant={supabaseConfigured ? "default" : "high"}
                  className="cursor-pointer whitespace-nowrap"
                >
                  <Activity className="h-3 w-3" />
                  {supabaseConfigured ? "Supabase Live" : "Local Demo"}
                </Badge>
              </Link>
              <Badge variant={geminiConfigured ? "default" : "muted"} className="whitespace-nowrap">
                {geminiConfigured ? "Gemini Active" : "Gemini Pending"}
              </Badge>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-0.5">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href ||
                (item.href !== "/citizen" && pathname.startsWith(item.href + "/"));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors",
                    active
                      ? "bg-[#172821] text-[#b9f33d] border border-[#b9f33d]/25"
                      : "text-[#98aba2] hover:bg-[#14201b] hover:text-[#f1f5f3]"
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {!supabaseConfigured && (
              <div className="hidden 2xl:flex items-center gap-1 rounded-md border border-[#22332b] bg-[#111916] p-0.5">
                <span className="px-2 text-[10px] uppercase tracking-wider text-[#7c9288]">
                  Role:
                </span>
                {(
                  [
                    { role: "citizen", label: "Citizen" },
                    { role: "administrator", label: "Admin" },
                    { role: "department_officer", label: "Officer" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.role}
                    type="button"
                    disabled={busyRole}
                    onClick={() => handleDemoRoleSwitch(opt.role)}
                    className={cn(
                      "rounded px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                      user?.role === opt.role
                        ? "bg-[#b9f33d] text-[#0c1409]"
                        : "text-[#98aba2] hover:text-[#f1f5f3]"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {user && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  className="relative rounded-md border border-[#22332b] bg-[#111916] p-2 text-[#98aba2] hover:text-[#f1f5f3] cursor-pointer"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#b9f33d] text-[10px] font-bold text-[#0c1409]">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-lg border border-[#25372f] bg-[#121b18] p-3 shadow-xl z-50">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#f1f5f3]">
                        Status Updates
                      </span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs text-[#7c9288] hover:text-[#f1f5f3]"
                      >
                        Close
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-[#7c9288]">
                        No notifications yet.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {notifications.map((n) => (
                          <div
                            key={n.id}
                            className={cn(
                              "rounded-md border p-2.5 text-xs",
                              n.read_at
                                ? "border-[#1d2b24] bg-[#0e1513] text-[#8ca097]"
                                : "border-[#b9f33d]/30 bg-[#15241d] text-[#f1f5f3]"
                            )}
                          >
                            <p>{n.message}</p>
                            <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#7c9288]">
                              <span>{formatRelativeTime(n.created_at)}</span>
                              {!n.read_at && (
                                <button
                                  type="button"
                                  onClick={() => handleMarkRead(n.id)}
                                  className="text-[#b9f33d] hover:underline cursor-pointer"
                                >
                                  Mark read
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {user ? (
              <div className="flex items-center gap-2">
                <div className="hidden sm:flex flex-col items-end leading-tight max-w-[140px]">
                  <span className="text-xs font-medium text-[#f1f5f3] truncate w-full text-right">
                    {user.full_name}
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-[#b9f33d] flex items-center gap-1 whitespace-nowrap">
                    {isAuthority && <ShieldCheck className="h-2.5 w-2.5 shrink-0" />}
                    {user.role.replace("_", " ")}
                  </span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  title="Sign out"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </Button>
              </div>
            ) : (
              <Button asChild size="sm">
                <Link href="/login">
                  <LogIn className="h-3.5 w-3.5" />
                  Sign In
                </Link>
              </Button>
            )}
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-[#203029] bg-[#0e1513] px-4 py-3 space-y-2">
            <div className="flex flex-wrap gap-1.5 pb-2 border-b border-[#1d2b24]">
              <Link href="/setup" onClick={() => setMobileOpen(false)}>
                <Badge variant={supabaseConfigured ? "default" : "high"}>
                  {supabaseConfigured ? "Supabase Live" : "Local Demo Store"}
                </Badge>
              </Link>
              <Badge variant={geminiConfigured ? "default" : "muted"}>
                {geminiConfigured ? "Gemini Active" : "Gemini Pending"}
              </Badge>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {navLinks.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium",
                      active
                        ? "bg-[#172821] text-[#b9f33d]"
                        : "bg-[#111916] text-[#98aba2]"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </Link>
                );
              })}
              <Link
                href="/setup"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium bg-[#111916] text-[#98aba2]"
              >
                <Settings2 className="h-3.5 w-3.5" />
                System Setup
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6">
        {children}
      </main>
    </div>
  );
}

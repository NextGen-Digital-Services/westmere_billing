"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck, Store, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { authService } from "@/lib/services/authService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const ctx = await authService.login(email, password);
      toast.success(`Signed in to ${ctx.company.name} as ${ctx.user.roleName}`);
      router.push("/app");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (
    compId: "comp_royal" | "comp_urban",
    roleEmail?: string
  ) => {
    setLoading(true);
    try {
      const ctx = await authService.loginAsDemoCompany(compId, roleEmail);
      toast.success(`Welcome to ${ctx.company.name} (${ctx.user.roleName})`);
      router.push("/app");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Demo login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F1E8] flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid md:grid-cols-12 gap-6 items-stretch">
        <Card className="md:col-span-7">
          <CardContent className="p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between">
              <Link href="/" className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded bg-[#0B1F3A] text-[#C9A24B] font-serif font-bold flex items-center justify-center">
                  W
                </div>
                <span className="font-serif text-lg font-bold text-[#0B1F3A]">
                  Westmere Suite
                </span>
              </Link>
              <Link
                href="/super-admin/login"
                className="text-xs font-medium text-[#5B6472] hover:text-[#0B1F3A]"
              >
                Super Admin →
              </Link>
            </div>

            <div>
              <h1 className="text-2xl font-bold text-[#0B1F3A]">
                Sign in to your store
              </h1>
              <p className="text-xs text-[#5B6472] mt-1">
                Each company workspace is strictly isolated by tenant ID.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Email Address"
                type="email"
                required
                placeholder="owner@royalretail.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Input
                label="Password"
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <div className="flex items-center justify-between text-xs">
                <Link
                  href="/forgot-password"
                  className="text-[#0B1F3A] font-medium hover:underline"
                >
                  Forgot password?
                </Link>
                <Link
                  href="/register"
                  className="text-[#8A6719] font-semibold hover:underline"
                >
                  Register new company
                </Link>
              </div>
              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                <Lock className="w-4 h-4" />
                {loading ? "Signing in..." : "Sign In"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="md:col-span-5 bg-[#0B1F3A] text-white rounded-lg p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[#C9A24B] text-xs font-semibold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              Instant Presentation Demo
            </div>
            <h2 className="text-xl font-bold text-white">
              One-Click Tenant & Role Logins
            </h2>
            <div className="space-y-2.5">
              <Button
                variant="gold"
                className="w-full justify-start"
                disabled={loading}
                onClick={() => quickLogin("comp_royal")}
              >
                <Store className="w-4 h-4" />
                Login as Royal Retail Store (Owner)
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start bg-white/10 text-white border-white/20 hover:bg-white/20"
                disabled={loading}
                onClick={() => quickLogin("comp_urban")}
              >
                <Store className="w-4 h-4 text-[#C9A24B]" />
                Login as Urban Threads (Company 2)
              </Button>
            </div>

            <div className="pt-3 border-t border-white/15 space-y-2">
              <p className="text-[11px] uppercase tracking-wider text-white/60 font-semibold">
                Test RBAC Permissions (Royal Retail)
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => quickLogin("comp_royal", "cashier@royalretail.in")}
                  className="px-2.5 py-2 rounded bg-white/10 hover:bg-white/20 text-xs text-left flex items-center gap-1.5 cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5 text-[#C9A24B]" />
                  Cashier
                </button>
                <button
                  type="button"
                  onClick={() => quickLogin("comp_royal", "accounts@royalretail.in")}
                  className="px-2.5 py-2 rounded bg-white/10 hover:bg-white/20 text-xs text-left flex items-center gap-1.5 cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5 text-[#C9A24B]" />
                  Accountant
                </button>
                <button
                  type="button"
                  onClick={() => quickLogin("comp_royal", "sales@royalretail.in")}
                  className="px-2.5 py-2 rounded bg-white/10 hover:bg-white/20 text-xs text-left flex items-center gap-1.5 cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5 text-[#C9A24B]" />
                  Sales Staff
                </button>
                <button
                  type="button"
                  onClick={() => quickLogin("comp_royal", "manager@royalretail.in")}
                  className="px-2.5 py-2 rounded bg-white/10 hover:bg-white/20 text-xs text-left flex items-center gap-1.5 cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5 text-[#C9A24B]" />
                  Manager
                </button>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-white/60">
            Default demo password for all seeded accounts:{" "}
            <span className="font-mono text-[#C9A24B]">Demo@123</span>
          </p>
        </div>
      </div>
    </div>
  );
}

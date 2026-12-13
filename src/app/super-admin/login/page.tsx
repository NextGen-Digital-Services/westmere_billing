"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import {
  adminService,
  SUPER_ADMIN_DEMO_EMAIL,
  SUPER_ADMIN_DEMO_PASS,
} from "@/lib/services/adminService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";

export default function SuperAdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState(SUPER_ADMIN_DEMO_EMAIL);
  const [password, setPassword] = useState(SUPER_ADMIN_DEMO_PASS);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await adminService.loginSuperAdmin(email, password);
      toast.success("Signed in to Super Admin Control Tower");
      router.push("/super-admin");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1F3A] flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardContent className="p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-[#0B1F3A] text-[#C9A24B] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#0B1F3A]">Super Admin Login</h1>
              <p className="text-xs text-[#5B6472]">SaaS Platform Governance & Tenant Plans</p>
            </div>
          </div>

          <div className="p-3 rounded-md bg-[#F7F0DE] border border-[#E4CE96] text-xs text-[#8A6719] space-y-1">
            <p className="font-bold">Demo Super Admin Credentials</p>
            <p className="font-mono">Email: {SUPER_ADMIN_DEMO_EMAIL}</p>
            <p className="font-mono">Password: {SUPER_ADMIN_DEMO_PASS}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Admin Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            <Input label="Password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Authenticating..." : "Enter Control Tower"}
            </Button>
          </form>

          <div className="text-center">
            <Link href="/login" className="text-xs text-[#0B1F3A] hover:underline">
              ← Return to Tenant Store Login
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

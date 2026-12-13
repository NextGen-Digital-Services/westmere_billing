"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";
import { authService } from "@/lib/services/authService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [demoCode, setDemoCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authService.requestPasswordReset(email);
      setDemoCode(res.demoCode);
      setStep(2);
      toast.success("Verification code generated (Demo code shown on screen).");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim() !== demoCode) {
      toast.error("Invalid verification code.");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }
    setLoading(true);
    try {
      await authService.resetPassword(email, newPassword);
      toast.success("Password updated! Please sign in.");
      router.push("/login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F1E8] flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardContent className="p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-md bg-[#0B1F3A] text-[#C9A24B] flex items-center justify-center">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#0B1F3A]">Reset Password</h1>
              <p className="text-xs text-[#5B6472]">Simulated email recovery flow</p>
            </div>
          </div>

          {step === 1 ? (
            <form onSubmit={handleRequest} className="space-y-4">
              <Input
                label="Registered Email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@royalretail.in"
              />
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Sending..." : "Send Reset Code"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleReset} className="space-y-4">
              <div className="p-2.5 rounded bg-[#F7F0DE] border border-[#E4CE96] text-xs text-[#8A6719]">
                Demo verification code: <span className="font-mono font-bold">{demoCode}</span>
              </div>
              <Input
                label="6-Digit Code"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
              <Input
                label="New Password"
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Updating..." : "Set New Password"}
              </Button>
            </form>
          )}

          <div className="text-center">
            <Link href="/login" className="text-xs text-[#0B1F3A] hover:underline">
              ← Return to Sign In
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

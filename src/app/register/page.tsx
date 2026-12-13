"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Upload } from "lucide-react";
import { toast } from "sonner";
import { authService } from "@/lib/services/authService";
import { BUSINESS_CATEGORIES } from "@/lib/seed/catalogData";
import { BusinessCategory } from "@/lib/types";
import { INDIAN_STATES, isValidGstin } from "@/lib/utils/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";

function getPasswordStrength(pw: string): { label: string; score: number; color: string } {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { label: "Weak", score, color: "bg-[#B91C1C]" };
  if (score === 2) return { label: "Fair", score, color: "bg-[#B45309]" };
  if (score === 3) return { label: "Good", score, color: "bg-[#0B1F3A]" };
  return { label: "Strong", score, color: "bg-[#166534]" };
}

export default function RegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [logoBase64, setLogoBase64] = useState<string>("");
  const [form, setForm] = useState({
    companyName: "",
    ownerName: "",
    email: "",
    mobile: "",
    password: "",
    category: BUSINESS_CATEGORIES[0] as BusinessCategory,
    gstin: "",
    address: "",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400001",
  });

  const strength = getPasswordStrength(form.password);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setLogoBase64(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.gstin && !isValidGstin(form.gstin)) {
      toast.error("Invalid GSTIN format (e.g. 27AABCR5055K1Z3)");
      return;
    }
    if (form.password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }
    setLoading(true);
    try {
      await authService.registerCompany({
        ...form,
        logoBase64: logoBase64 || undefined,
      });
      toast.success("Workspace provisioned! Welcome aboard.");
      router.push("/onboarding");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F1E8] py-8 px-4">
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <Link href="/login" className="text-xs font-semibold text-[#0B1F3A] hover:underline">
            ← Back to Sign In
          </Link>
          <span className="text-xs text-[#5B6472]">14-Day Trial Workspace</span>
        </div>

        <Card>
          <CardContent className="p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-md bg-[#0B1F3A] text-[#C9A24B] flex items-center justify-center">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-[#0B1F3A]">
                  Create Company Workspace
                </h1>
                <p className="text-xs text-[#5B6472]">
                  Starts empty with default GST numbering, roles & WhatsApp templates.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <Input
                  label="Company Name"
                  required
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  placeholder="Kaveri Fine Jewels"
                />
                <Input
                  label="Owner Name"
                  required
                  value={form.ownerName}
                  onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                  placeholder="Siddharth Kulkarni"
                />
                <Input
                  label="Business Email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="owner@kaverijewels.in"
                />
                <Input
                  label="Mobile Number"
                  required
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  placeholder="9820123456"
                />
                <Select
                  label="Business Category"
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value as BusinessCategory })
                  }
                >
                  {BUSINESS_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
                <Input
                  label="GSTIN (Optional)"
                  value={form.gstin}
                  onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                  placeholder="27AABCK1234F1Z5"
                />
              </div>

              <div className="space-y-1.5">
                <Input
                  label="Password"
                  type="password"
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Create a strong password"
                />
                {form.password && (
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-[#E2DACB] rounded overflow-hidden flex gap-1">
                      {[1, 2, 3, 4].map((n) => (
                        <div
                          key={n}
                          className={`flex-1 ${
                            strength.score >= n ? strength.color : "bg-transparent"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] font-semibold text-[#475569]">
                      {strength.label}
                    </span>
                  </div>
                )}
              </div>

              <Input
                label="Business Address"
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Shop 4, MG Road, Camp"
              />

              <div className="grid sm:grid-cols-3 gap-4">
                <Input
                  label="City"
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
                <Select
                  label="State"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </Select>
                <Input
                  label="Pincode"
                  required
                  value={form.pincode}
                  onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                />
              </div>

              <div className="p-3.5 rounded-md border border-dashed border-[#D4CAB7] bg-[#FCFBF8] flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {logoBase64 ? (
                    <img
                      src={logoBase64}
                      alt="Logo preview"
                      className="w-12 h-12 rounded object-cover border border-[#E2DACB]"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded bg-[#F5F1E8] border border-[#E2DACB] flex items-center justify-center text-[#5B6472]">
                      <Upload className="w-4 h-4" />
                    </div>
                  )}
                  <div>
                    <p className="text-xs font-semibold text-[#0B1F3A]">
                      Company Logo (Optional)
                    </p>
                    <p className="text-[11px] text-[#5B6472]">
                      Appears in sidebar and generated PDF invoices.
                    </p>
                  </div>
                </div>
                <label className="px-3 py-1.5 rounded border border-[#D4CAB7] bg-white text-xs font-semibold text-[#0B1F3A] hover:bg-[#F5F1E8] cursor-pointer">
                  Upload Image
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleLogoUpload}
                  />
                </label>
              </div>

              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                {loading ? "Provisioning Workspace..." : "Create Isolated Workspace"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

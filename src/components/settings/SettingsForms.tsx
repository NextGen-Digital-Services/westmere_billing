"use client";

import React from "react";
import { Upload } from "lucide-react";
import { Company, CompanySettings } from "@/lib/types";
import { INDIAN_STATES } from "@/lib/utils/format";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

export function ProfileSettingsTab({
  companyForm,
  setCompanyForm,
  onSave,
}: {
  companyForm: Company;
  setCompanyForm: (c: Company) => void;
  onSave: () => void;
}) {
  const handleLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCompanyForm({ ...companyForm, logoBase64: String(reader.result || "") });
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 p-3.5 rounded border border-[#E2DACB] bg-[#FCFBF8]">
        {companyForm.logoBase64 ? (
          <img src={companyForm.logoBase64} alt="Logo" className="w-14 h-14 rounded object-cover border" />
        ) : (
          <div className="w-14 h-14 rounded bg-[#0B1F3A] text-[#C9A24B] font-serif font-bold text-lg flex items-center justify-center">
            {companyForm.name.slice(0, 2).toUpperCase()}
          </div>
        )}
        <div>
          <p className="text-xs font-bold text-[#0B1F3A]">Company Logo (UI & PDFs)</p>
          <label className="inline-flex items-center gap-1.5 mt-1.5 px-3 py-1 rounded border border-[#D4CAB7] bg-white text-xs font-medium cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> Change Logo
            <input type="file" accept="image/*" className="hidden" onChange={handleLogo} />
          </label>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <Input label="Company Name" value={companyForm.name} onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })} />
        <Input label="Owner Name" value={companyForm.ownerName} onChange={(e) => setCompanyForm({ ...companyForm, ownerName: e.target.value })} />
        <Input label="Mobile" value={companyForm.mobile} onChange={(e) => setCompanyForm({ ...companyForm, mobile: e.target.value })} />
        <Input label="GSTIN" value={companyForm.gstin || ""} onChange={(e) => setCompanyForm({ ...companyForm, gstin: e.target.value.toUpperCase() })} />
        <Input label="Address" value={companyForm.address} onChange={(e) => setCompanyForm({ ...companyForm, address: e.target.value })} />
        <Input label="City" value={companyForm.city} onChange={(e) => setCompanyForm({ ...companyForm, city: e.target.value })} />
        <Select label="State" value={companyForm.state} onChange={(e) => setCompanyForm({ ...companyForm, state: e.target.value })}>
          {INDIAN_STATES.map((st) => <option key={st} value={st}>{st}</option>)}
        </Select>
        <Input label="Pincode" value={companyForm.pincode} onChange={(e) => setCompanyForm({ ...companyForm, pincode: e.target.value })} />
      </div>
      <Button onClick={onSave}>Save Company Profile</Button>
    </div>
  );
}

export function InvoiceTaxSettingsTab({
  settingsForm,
  setSettingsForm,
  onSave,
}: {
  settingsForm: CompanySettings;
  setSettingsForm: (s: CompanySettings) => void;
  onSave: () => void;
}) {
  const handleSignature = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setSettingsForm({ ...settingsForm, signatureBase64: String(reader.result || "") });
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-3 gap-3">
        <Input label="Invoice Prefix" value={settingsForm.invoicePrefix} onChange={(e) => setSettingsForm({ ...settingsForm, invoicePrefix: e.target.value.toUpperCase() })} />
        <Input label="Number Format" value={settingsForm.invoiceNumberFormat} onChange={(e) => setSettingsForm({ ...settingsForm, invoiceNumberFormat: e.target.value })} />
        <Input label="Next Sequence #" type="number" min={1} value={settingsForm.nextInvoiceNumber} onChange={(e) => setSettingsForm({ ...settingsForm, nextInvoiceNumber: Number(e.target.value) })} />
        <Select label="Default GST Rate" value={settingsForm.defaultGstRate} onChange={(e) => setSettingsForm({ ...settingsForm, defaultGstRate: Number(e.target.value) })}>
          {[0, 5, 12, 18, 28].map((r) => <option key={r} value={r}>{r}%</option>)}
        </Select>
        <Select label="Financial Year Start" value={settingsForm.financialYearStartMonth} onChange={(e) => setSettingsForm({ ...settingsForm, financialYearStartMonth: Number(e.target.value) })}>
          <option value={4}>April (India FY)</option>
          <option value={1}>January</option>
        </Select>
        <Input label="Currency Symbol" value={settingsForm.currencySymbol} onChange={(e) => setSettingsForm({ ...settingsForm, currencySymbol: e.target.value })} />
      </div>

      <div className="flex flex-wrap gap-5 text-xs">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={settingsForm.gstEnabled} onChange={(e) => setSettingsForm({ ...settingsForm, gstEnabled: e.target.checked })} className="accent-[#0B1F3A]" />
          Enable GST Calculations
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={settingsForm.pricesIncludeTax} onChange={(e) => setSettingsForm({ ...settingsForm, pricesIncludeTax: e.target.checked })} className="accent-[#0B1F3A]" />
          Product Selling Prices Include GST
        </label>
      </div>

      <Textarea label="Payment Terms" rows={2} value={settingsForm.paymentTerms} onChange={(e) => setSettingsForm({ ...settingsForm, paymentTerms: e.target.value })} />
      <Textarea label="Terms & Conditions" rows={2} value={settingsForm.termsAndConditions} onChange={(e) => setSettingsForm({ ...settingsForm, termsAndConditions: e.target.value })} />
      <Input label="PDF Invoice Footer" value={settingsForm.invoiceFooter} onChange={(e) => setSettingsForm({ ...settingsForm, invoiceFooter: e.target.value })} />

      <div className="flex items-center gap-3">
        <label className="px-3 py-1.5 rounded border border-[#D4CAB7] bg-white text-xs font-medium cursor-pointer">
          Upload Signature Image (PDF)
          <input type="file" accept="image/*" className="hidden" onChange={handleSignature} />
        </label>
        {settingsForm.signatureBase64 && <span className="text-xs text-[#166534]">Signature uploaded ✓</span>}
      </div>

      <Button onClick={onSave}>Save Invoice & Tax Settings</Button>
    </div>
  );
}

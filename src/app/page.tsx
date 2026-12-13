import Link from "next/link";
import {
  ArrowRight,
  Award,
  BarChart3,
  MessageSquare,
  Receipt,
  ShieldCheck,
  Store,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#F5F1E8] text-[#0F172A]">
      <header className="bg-[#0B1F3A] text-white border-b border-[#C9A24B]/40">
        <div className="max-w-7xl mx-auto px-5 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded bg-[#C9A24B] text-[#0B1F3A] font-serif font-bold text-lg flex items-center justify-center">
              W
            </div>
            <div>
              <span className="font-serif text-lg font-bold tracking-tight">
                Westmere Suite
              </span>
              <span className="ml-2 text-[11px] px-2 py-0.5 rounded bg-white/10 text-[#C9A24B]">
                India Retail SaaS
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/super-admin/login"
              className="text-xs text-white/80 hover:text-[#C9A24B] hidden sm:inline"
            >
              Super Admin
            </Link>
            <Link
              href="/login"
              className="px-4 py-2 rounded-md text-xs font-semibold bg-white/10 hover:bg-white/20 text-white"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="px-4 py-2 rounded-md text-xs font-semibold bg-[#C9A24B] text-[#0B1F3A] hover:bg-[#B8913A]"
            >
              Create Workspace
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-5 py-14 space-y-14">
        <section className="grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded bg-[#F7F0DE] border border-[#E4CE96] text-xs font-semibold text-[#8A6719]">
              <Store className="w-3.5 h-3.5" />
              Client Presentation Demo — Multi-Tenant Billing + CRM + Loyalty
            </span>
            <h1 className="text-4xl sm:text-5xl font-bold text-[#0B1F3A] leading-[1.12]">
              Editorial-grade GST Billing, Customer CRM & Loyalty for Indian Retail.
            </h1>
            <p className="text-base text-[#475569] max-w-2xl leading-relaxed">
              Run multi-tenant storefronts with CGST/SGST/IGST invoicing, instant
              jsPDF tax bills, loyalty ledgers, 10-type coupon validation, simulated
              Meta WhatsApp automations, cash books, and role-based access control.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#132D52]"
              >
                Launch Demo Store (Royal Retail)
                <ArrowRight className="w-4 h-4 text-[#C9A24B]" />
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-white border border-[#D4CAB7] text-[#0B1F3A] text-sm font-semibold hover:bg-[#FAF7F0]"
              >
                Register New Company
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#E2DACB] rounded-lg p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#0B1F3A]">
              Included Demo Workspaces
            </h2>
            <div className="space-y-3 text-sm">
              <div className="p-3.5 rounded-md bg-[#FAF7F0] border border-[#E2DACB]">
                <p className="font-semibold text-[#0B1F3A]">
                  1. Royal Retail Store (Mumbai)
                </p>
                <p className="text-xs text-[#5B6472] mt-0.5">
                  120 products • 150 customers • 400 invoices • 6 employee roles
                </p>
                <p className="text-xs font-mono text-[#0B1F3A] mt-1.5">
                  owner@royalretail.in / Demo@123
                </p>
              </div>
              <div className="p-3.5 rounded-md bg-[#FAF7F0] border border-[#E2DACB]">
                <p className="font-semibold text-[#0B1F3A]">
                  2. Urban Threads Boutique (Bengaluru)
                </p>
                <p className="text-xs text-[#5B6472] mt-0.5">
                  Isolated tenant dataset to verify strict multi-tenancy
                </p>
                <p className="text-xs font-mono text-[#0B1F3A] mt-1.5">
                  owner@urbanthreads.in / Demo@123
                </p>
              </div>
              <div className="p-3.5 rounded-md bg-[#0B1F3A] text-white">
                <p className="font-semibold text-[#C9A24B]">
                  3. Super Admin Control Tower
                </p>
                <p className="text-xs text-white/80 mt-0.5">
                  12 tenants, subscription plans, limits & audited privacy access
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: Receipt,
              title: "GST POS & jsPDF Bills",
              desc: "Barcode scan, split Cash/UPI payments, automatic CGST/SGST or IGST & instant PDF.",
            },
            {
              icon: Award,
              title: "Loyalty & 10 Coupon Types",
              desc: "Automated points ledger, expiry jobs, BOGO, tiered spend & WELCOME100 rules.",
            },
            {
              icon: MessageSquare,
              title: "WhatsApp CRM Workflows",
              desc: "Simulated Meta Cloud API templates, campaigns & invoice-triggered automations.",
            },
            {
              icon: BarChart3,
              title: "12 Live Reports + RBAC",
              desc: "PDF, Excel & CSV exports alongside 7-role granular permission enforcement.",
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="bg-white border border-[#E2DACB] rounded-lg p-5 space-y-2.5"
              >
                <div className="w-9 h-9 rounded-md bg-[#F7F0DE] text-[#0B1F3A] flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-[#0B1F3A]">{feat.title}</h3>
                <p className="text-xs text-[#5B6472] leading-relaxed">{feat.desc}</p>
              </div>
            );
          })}
        </section>

        <footer className="pt-6 border-t border-[#E2DACB] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#5B6472]">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#C9A24B]" />
            Client-side Demo Architecture — Ready for Supabase / PostgreSQL Backend Swap
          </span>
          <span>Westmere Billing & CRM Suite</span>
        </footer>
      </main>
    </div>
  );
}

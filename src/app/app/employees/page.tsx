"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogIn, Plus, Shield, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { employeeService } from "@/lib/services/employeeService";
import { authService } from "@/lib/services/authService";
import { AuditLog, Role, RoleName, User } from "@/lib/types";
import { useAuth } from "@/lib/hooks/useAuth";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { PermissionMatrixModal } from "@/components/employees/PermissionMatrixModal";

const ROLE_NAMES: RoleName[] = ["Admin", "Manager", "Accountant", "Sales Staff", "Cashier", "Viewer"];

export default function EmployeesPage() {
  const router = useRouter();
  const { user: currentUser, canSpecial } = useAuth();
  const [employees, setEmployees] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [matrixRole, setMatrixRole] = useState<Role | null>(null);
  const [matrixEmp, setMatrixEmp] = useState<User | null>(null);
  const [form, setForm] = useState({ name: "", email: "", mobile: "", password: "Demo@123", roleName: "Cashier" as RoleName });

  const load = async () => {
    const [e, r, l] = await Promise.all([
      employeeService.listEmployees(),
      employeeService.listRoles(),
      employeeService.listActivityLogs(),
    ]);
    setEmployees(e);
    setRoles(r);
    setLogs(l);
  };

  useEffect(() => {
    Promise.all([
      employeeService.listEmployees(),
      employeeService.listRoles(),
      employeeService.listActivityLogs(),
    ]).then(([e, r, l]) => {
      setEmployees(e);
      setRoles(r);
      setLogs(l);
    });
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await employeeService.createEmployee(form);
      toast.success("Employee added");
      setAddOpen(false);
      setForm({ name: "", email: "", mobile: "", password: "Demo@123", roleName: "Cashier" });
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add employee");
    }
  };

  const switchToEmployee = async (emp: User) => {
    try {
      await authService.login(emp.email, "Demo@123");
      toast.success(`Switched to ${emp.name} (${emp.roleName})`);
      router.push("/app");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Use employee's set password on /login");
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Employees, Roles & Permissions"
        subtitle="Manage team members, 7-role RBAC permission matrix, and staff activity logs"
        actions={
          canSpecial("manage_roles") ? (
            <Button size="sm" onClick={() => setAddOpen(true)}><Plus className="w-3.5 h-3.5" /> Add Employee</Button>
          ) : null
        }
      />

      {/* Roles matrix quick cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {roles.map((r) => (
          <button
            key={r.id}
            type="button"
            disabled={!canSpecial("manage_roles")}
            onClick={() => { setMatrixEmp(null); setMatrixRole(r); }}
            className="bg-white border border-[#E2DACB] hover:border-[#C9A24B] rounded-lg p-3 text-left space-y-1 cursor-pointer disabled:cursor-not-allowed"
          >
            <div className="flex items-center justify-between">
              <Shield className="w-3.5 h-3.5 text-[#C9A24B]" />
              <span className="text-[10px] text-[#5B6472]">Edit Matrix</span>
            </div>
            <p className="text-xs font-bold text-[#0B1F3A]">{r.name}</p>
          </button>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle>Team Members ({employees.length})</CardTitle></CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#F8F5EE] border-b border-[#E2DACB] text-[11px] uppercase text-[#475569]">
                <th className="px-4 py-2.5">Name</th>
                <th className="px-4 py-2.5">Email</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE9DC]">
              {employees.map((emp) => (
                <tr key={emp.id}>
                  <td className="px-4 py-3 font-semibold text-[#0B1F3A]">
                    {emp.name} {emp.id === currentUser?.id && <Badge tone="gold" className="ml-1">You</Badge>}
                  </td>
                  <td className="px-4 py-3 text-[#5B6472]">{emp.email}</td>
                  <td className="px-4 py-3"><Badge tone="navy">{emp.roleName}</Badge></td>
                  <td className="px-4 py-3"><Badge tone={emp.isActive ? "success" : "danger"}>{emp.isActive ? "Active" : "Inactive"}</Badge></td>
                  <td className="px-4 py-3 text-right space-x-1.5">
                    {canSpecial("manage_roles") && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => { setMatrixRole(null); setMatrixEmp(emp); }}>
                          <UserCheck className="w-3 h-3" /> Perms
                        </Button>
                        {!emp.isOwner && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={async () => {
                              await employeeService.updateEmployee(emp.id, { isActive: !emp.isActive });
                              load();
                            }}
                          >
                            {emp.isActive ? "Deactivate" : "Activate"}
                          </Button>
                        )}
                      </>
                    )}
                    {emp.id !== currentUser?.id && emp.isActive && (
                      <Button size="sm" variant="gold" onClick={() => switchToEmployee(emp)}>
                        <LogIn className="w-3 h-3" /> Switch Login
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Employee Activity & Audit Log</CardTitle></CardHeader>
        <CardContent className="p-0 max-h-72 overflow-y-auto divide-y divide-[#EFE9DC]">
          {logs.slice(0, 30).map((l) => (
            <div key={l.id} className="px-5 py-2.5 flex justify-between text-xs">
              <div>
                <strong className="text-[#0B1F3A]">{l.actorName}</strong> ({l.actorRole}) • <span className="font-mono">{l.action}</span>
                <p className="text-[#5B6472]">{l.afterSummary || l.entityType}</p>
              </div>
              <span className="text-[#5B6472]">{l.createdAt.slice(0, 16).replace("T", " ")}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Team Member">
        <form onSubmit={handleAdd} className="space-y-3">
          <Input label="Full Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Mobile" required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} />
            <Select label="Role" value={form.roleName} onChange={(e) => setForm({ ...form, roleName: e.target.value as RoleName })}>
              {ROLE_NAMES.map((rn) => <option key={rn} value={rn}>{rn}</option>)}
            </Select>
          </div>
          <Input label="Initial Password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit">Create Employee</Button>
          </div>
        </form>
      </Modal>

      <PermissionMatrixModal
        open={Boolean(matrixRole || matrixEmp)}
        onClose={() => { setMatrixRole(null); setMatrixEmp(null); }}
        role={matrixRole}
        employee={matrixEmp}
        roles={roles}
        onSaved={load}
      />
    </div>
  );
}

"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { employeeService } from "@/lib/services/employeeService";
import { PermissionSet, Role, User } from "@/lib/types";
import {
  ALL_MODULES,
  SPECIAL_PERMISSION_LABELS,
  resolveUserPermissions,
} from "@/lib/utils/permissions";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";

function PermissionMatrixInner({
  role,
  employee,
  roles,
  onClose,
  onSaved,
}: {
  role: Role | null;
  employee: User | null;
  roles: Role[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [perms, setPerms] = useState<PermissionSet>(() => {
    if (role) return JSON.parse(JSON.stringify(role.permissions));
    const empRole = roles.find((r) => r.id === employee?.roleId) ?? null;
    return JSON.parse(JSON.stringify(resolveUserPermissions(employee, empRole)));
  });
  const [saving, setSaving] = useState(false);

  const toggleMod = (modKey: keyof PermissionSet["modules"], act: "view" | "create" | "edit" | "delete" | "export") => {
    setPerms({
      ...perms,
      modules: { ...perms.modules, [modKey]: { ...perms.modules[modKey], [act]: !perms.modules[modKey][act] } },
    });
  };

  const toggleSpecial = (key: keyof PermissionSet["special"]) => {
    setPerms({ ...perms, special: { ...perms.special, [key]: !perms.special[key] } });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (role) {
        await employeeService.updateRolePermissions(role.id, perms);
        toast.success(`Updated permissions for ${role.name} role`);
      } else if (employee) {
        await employeeService.updateEmployee(employee.id, { customPermissions: perms });
        toast.success(`Updated custom permissions for ${employee.name}`);
      }
      onSaved();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto border border-[#E2DACB] rounded">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-[#F8F5EE] border-b border-[#E2DACB] uppercase text-[10px] text-[#475569]">
              <th className="px-3 py-2">Module</th>
              <th className="px-2 py-2 text-center">View</th>
              <th className="px-2 py-2 text-center">Create</th>
              <th className="px-2 py-2 text-center">Edit</th>
              <th className="px-2 py-2 text-center">Delete</th>
              <th className="px-2 py-2 text-center">Export</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE9DC]">
            {ALL_MODULES.map((m) => (
              <tr key={m.key}>
                <td className="px-3 py-2 font-medium text-[#0B1F3A]">{m.label}</td>
                {(["view", "create", "edit", "delete", "export"] as const).map((act) => (
                  <td key={act} className="px-2 py-2 text-center">
                    <input type="checkbox" checked={perms.modules[m.key]?.[act] ?? false} onChange={() => toggleMod(m.key, act)} className="accent-[#0B1F3A] cursor-pointer" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="p-3 rounded border border-[#E2DACB] bg-[#FCFBF8] space-y-2">
        <p className="text-xs font-bold uppercase text-[#0B1F3A]">Special Operational Permissions</p>
        <div className="grid sm:grid-cols-2 gap-2 text-xs">
          {SPECIAL_PERMISSION_LABELS.map((sp) => (
            <label key={sp.key} className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={perms.special[sp.key]} onChange={() => toggleSpecial(sp.key)} className="accent-[#0B1F3A]" />
              <span>{sp.label}</span>
            </label>
          ))}
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={handleSave} disabled={saving}>{saving ? "Saving..." : "Save Permissions"}</Button>
      </div>
    </div>
  );
}

export function PermissionMatrixModal({
  open,
  onClose,
  role,
  employee,
  roles,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  role: Role | null;
  employee: User | null;
  roles: Role[];
  onSaved: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={role ? `Role Permissions — ${role.name}` : `Employee Override — ${employee?.name}`} maxWidth="max-w-3xl">
      {open && (role || employee) && (
        <PermissionMatrixInner key={role?.id ?? employee?.id ?? "none"} role={role} employee={employee} roles={roles} onClose={onClose} onSaved={onSaved} />
      )}
    </Modal>
  );
}

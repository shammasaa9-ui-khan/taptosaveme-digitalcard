"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Loader2, Shield, UserCheck, UserPlus, UserX } from "lucide-react";
import { ROLE_LABELS, STAFF_ROLES, USER_ROLES } from "@/constants";
import { getRolePermissions } from "@/lib/permissions";
import type { StaffRole, UserRole } from "@/types";
import { Badge, Button, SurfaceCard } from "@/components/ui";
import {
  assignStaffAction,
  toggleStaffStatusAction,
  updateStaffRoleAction,
} from "../services/actions";
import type { StaffMemberContract } from "../types";

interface StaffManagementConsoleProps {
  initialStaff: StaffMemberContract[];
  currentUserId: string;
}

const ALL_ROLES: readonly UserRole[] = [...STAFF_ROLES, USER_ROLES.CUSTOMER];

export function StaffManagementConsole({
  initialStaff,
  currentUserId,
}: StaffManagementConsoleProps) {
  const [staff, setStaff] = useState<StaffMemberContract[]>(initialStaff);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<StaffRole>("employee");
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isSubmitting, startSubmitTransition] = useTransition();
  const [pendingStaffId, setPendingStaffId] = useState<string | null>(null);

  function handleAssignStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatusMessage(null);

    startSubmitTransition(async () => {
      const result = await assignStaffAction({
        email,
        fullName,
        role,
      });

      if (!result.success || !result.data) {
        setStatusMessage({
          type: "error",
          text: result.message,
        });
        return;
      }

      const saved = result.data;
      setStaff((prev) => {
        const idx = prev.findIndex((item) => item.id === saved.id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = saved;
          return next;
        }
        return [saved, ...prev];
      });
      setEmail("");
      setFullName("");
      setStatusMessage({
        type: "success",
        text: result.message,
      });
    });
  }

  function handleRoleChange(staffId: string, nextRole: StaffRole) {
    setStatusMessage(null);
    setPendingStaffId(staffId);

    startSubmitTransition(async () => {
      const result = await updateStaffRoleAction(staffId, nextRole);
      setPendingStaffId(null);

      if (!result.success || !result.data) {
        setStatusMessage({
          type: "error",
          text: result.message,
        });
        return;
      }

      const updated = result.data;
      setStaff((prev) =>
        prev.map((member) => (member.id === updated.id ? updated : member))
      );
      setStatusMessage({
        type: "success",
        text: result.message,
      });
    });
  }

  function handleToggleStatus(member: StaffMemberContract) {
    setStatusMessage(null);
    setPendingStaffId(member.id);

    startSubmitTransition(async () => {
      const result = await toggleStaffStatusAction(member.id, !member.isActive);
      setPendingStaffId(null);

      if (!result.success || !result.data) {
        setStatusMessage({
          type: "error",
          text: result.message,
        });
        return;
      }

      const updated = result.data;
      setStaff((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setStatusMessage({
        type: "success",
        text: result.message,
      });
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <Badge>Super Admin · RBAC</Badge>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          Staff & Role Management
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Assign operational roles, manage staff access, and review server-side
          permission boundaries across all seven platform roles.
        </p>
      </div>

      {statusMessage ? (
        <div
          role="status"
          className={
            statusMessage.type === "success"
              ? "rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
              : "rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
          }
        >
          {statusMessage.text}
        </div>
      ) : null}

      {/* Assign Staff Form */}
      <SurfaceCard className="space-y-4">
        <div className="flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-violet-700" aria-hidden="true" />
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Assign or Update Staff Role
            </h2>
            <p className="text-xs text-slate-600">
              Enter the email address of a registered user to grant or update
              their staff role.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleAssignStaff}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div className="space-y-1.5">
            <label
              htmlFor="staff-email"
              className="block text-xs font-semibold text-slate-700"
            >
              User Email
            </label>
            <input
              id="staff-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="staff@taptosaveme.com"
              className="h-10 w-full rounded-xl border border-violet-200 px-3 text-sm text-slate-900 focus:border-violet-600 focus:outline-none"
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="staff-name"
              className="block text-xs font-semibold text-slate-700"
            >
              Display Name
            </label>
            <input
              id="staff-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Optional full name"
              className="h-10 w-full rounded-xl border border-violet-200 px-3 text-sm text-slate-900 focus:border-violet-600 focus:outline-none"
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="staff-role"
              className="block text-xs font-semibold text-slate-700"
            >
              Role
            </label>
            <select
              id="staff-role"
              value={role}
              onChange={(e) => setRole(e.target.value as StaffRole)}
              className="h-10 w-full rounded-xl border border-violet-200 bg-white px-3 text-sm text-slate-900 focus:border-violet-600 focus:outline-none"
              disabled={isSubmitting}
            >
              {STAFF_ROLES.map((staffRole) => (
                <option key={staffRole} value={staffRole}>
                  {ROLE_LABELS[staffRole]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <Button
              type="submit"
              className="h-10 w-full"
              disabled={isSubmitting}
            >
              {isSubmitting && !pendingStaffId ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Assigning...</span>
                </>
              ) : (
                "Assign Role"
              )}
            </Button>
          </div>
        </form>
      </SurfaceCard>

      {/* Active Staff Directory */}
      <SurfaceCard className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Staff Directory ({staff.length})
          </h2>
          <Badge variant="outline">Server & RLS Enforced</Badge>
        </div>

        {staff.length === 0 ? (
          <p className="rounded-xl border border-dashed border-violet-200 p-5 text-sm text-slate-500">
            No staff members have been added to the directory yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-violet-100 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-4">Member</th>
                  <th className="py-3 pr-4">Role</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-violet-100">
                {staff.map((member) => {
                  const isSelf = member.userId === currentUserId;
                  const isRowBusy = pendingStaffId === member.id && isSubmitting;

                  return (
                    <tr key={member.id}>
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-slate-900">
                          {member.fullName || member.email}
                          {isSelf ? (
                            <span className="ml-2 text-xs font-medium text-violet-700">
                              (You)
                            </span>
                          ) : null}
                        </p>
                        <p className="text-xs text-slate-500">{member.email}</p>
                      </td>
                      <td className="py-3 pr-4">
                        <select
                          aria-label={`Role for ${member.email}`}
                          value={member.role}
                          disabled={isSelf || isRowBusy}
                          onChange={(e) =>
                            handleRoleChange(member.id, e.target.value as StaffRole)
                          }
                          className="h-9 rounded-lg border border-violet-200 bg-white px-2.5 text-xs font-medium text-slate-900 disabled:opacity-60"
                        >
                          {STAFF_ROLES.map((staffRole) => (
                            <option key={staffRole} value={staffRole}>
                              {ROLE_LABELS[staffRole]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={member.isActive ? "purple" : "neutral"}>
                          {member.isActive ? "Active" : "Deactivated"}
                        </Badge>
                      </td>
                      <td className="py-3 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isSelf || isRowBusy}
                          onClick={() => handleToggleStatus(member)}
                        >
                          {isRowBusy ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : member.isActive ? (
                            <>
                              <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Deactivate</span>
                            </>
                          ) : (
                            <>
                              <UserCheck
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Activate</span>
                            </>
                          )}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SurfaceCard>

      {/* Supported Platform Roles Reference Matrix */}
      <SurfaceCard className="space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-violet-700" aria-hidden="true" />
          <h2 className="text-base font-bold text-slate-900">
            Supported Roles & Server Permissions Matrix
          </h2>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {ALL_ROLES.map((platformRole) => {
            const permissions = getRolePermissions(platformRole);
            return (
              <div
                key={platformRole}
                className="rounded-xl border border-violet-100 bg-violet-50/20 p-4 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900">
                    {ROLE_LABELS[platformRole]}
                  </span>
                  <code className="rounded bg-violet-100 px-2 py-0.5 text-xs text-violet-800">
                    {platformRole}
                  </code>
                </div>
                {permissions.length === 0 ? (
                  <p className="text-xs text-slate-600">
                    Customer Portal only (/dashboard when package includes dashboard
                    access). Blocked from all Admin & Super Admin routes.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {permissions.map((perm) => (
                      <span
                        key={perm}
                        className="rounded-md border border-violet-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {perm}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </SurfaceCard>
    </div>
  );
}

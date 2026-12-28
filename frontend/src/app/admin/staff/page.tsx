'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { KeyRound, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { initials, ROLE_META } from '@/lib/format';
import { useAuth, useToast } from '@/components/providers';
import type { Role, User } from '@/lib/types';
import {
  Alert,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FormError,
  Modal,
  PageLoader,
  Spinner,
  cn,
} from '@/components/ui';

const ROLES: Role[] = ['OWNER', 'INVENTORY_MANAGER', 'SALES_STAFF'];

export default function StaffPage() {
  const { user: me } = useAuth();
  const toast = useToast();

  const [staff, setStaff] = useState<User[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Add staff
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<Role>('SALES_STAFF');
  const [password, setPassword] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Deactivate confirm
  const [deactivate, setDeactivate] = useState<User | null>(null);

  // Reset password
  const [resetFor, setResetFor] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ staff: User[] }>('/staff');
      setStaff(res.staff);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load staff.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const replaceStaff = (updated: User) =>
    setStaff((prev) => (prev ? prev.map((s) => (s.id === updated.id ? updated : s)) : prev));

  const openAdd = () => {
    setName('');
    setEmail('');
    setPhone('');
    setRole('SALES_STAFF');
    setPassword('');
    setAddError(null);
    setAddOpen(true);
  };

  const onAdd = async (e: FormEvent) => {
    e.preventDefault();
    setAddError(null);
    if (name.trim().length < 2) return setAddError('Please enter the staff name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setAddError('Enter a valid email address.');
    if (password.length < 8) return setAddError('Password must be at least 8 characters.');
    setSaving(true);
    try {
      const res = await api<{ staff: User }>('/staff', {
        method: 'POST',
        body: {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || null,
          role,
          password,
        },
      });
      setStaff((prev) => (prev ? [...prev, res.staff] : [res.staff]));
      toast.success(`${res.staff.name} added. Share the email and password with them to log in.`);
      setAddOpen(false);
    } catch (err) {
      setAddError(err instanceof ApiError ? err.message : 'Could not add staff.');
    } finally {
      setSaving(false);
    }
  };

  const changeRole = async (member: User, nextRole: Role) => {
    if (nextRole === member.role) return;
    setBusyId(member.id);
    try {
      const res = await api<{ staff: User }>(`/staff/${member.id}`, { method: 'PATCH', body: { role: nextRole } });
      replaceStaff(res.staff);
      toast.success(`${member.name} is now ${ROLE_META[nextRole].label}.`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not change the role.');
      void load();
    } finally {
      setBusyId(null);
    }
  };

  const setActive = async (member: User, active: boolean) => {
    setBusyId(member.id);
    try {
      const res = await api<{ staff: User }>(`/staff/${member.id}`, { method: 'PATCH', body: { active } });
      replaceStaff(res.staff);
      toast.success(active ? `${member.name} is active again.` : `${member.name} is deactivated and logged out.`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not update the account.');
    } finally {
      setBusyId(null);
      setDeactivate(null);
    }
  };

  const openReset = (member: User) => {
    setResetFor(member);
    setNewPassword('');
    setResetError(null);
  };

  const onReset = async (e: FormEvent) => {
    e.preventDefault();
    if (!resetFor) return;
    setResetError(null);
    if (newPassword.length < 8) return setResetError('Password must be at least 8 characters.');
    setResetting(true);
    try {
      await api(`/staff/${resetFor.id}/password`, { method: 'POST', body: { password: newPassword } });
      toast.success(`Password updated for ${resetFor.name}.`);
      setResetFor(null);
    } catch (err) {
      setResetError(err instanceof ApiError ? err.message : 'Could not reset the password.');
    } finally {
      setResetting(false);
    }
  };

  if (loading && !staff) return <PageLoader label="Loading staff…" />;

  if (error && !staff) {
    return (
      <div>
        <h1 className="page-title">Staff</h1>
        <div className="mt-6">
          <ErrorState message={error} onRetry={() => void load()} />
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">Staff</h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Create accounts for your team and choose what each person can see and do.
          </p>
        </div>
        <button type="button" onClick={openAdd} className="btn-primary">
          <UserPlus size={17} /> Add staff
        </button>
      </div>

      {staff && staff.length === 0 ? (
        <div className="card mt-6">
          <EmptyState
            icon={Users}
            title="No staff accounts yet"
            description="Add your first staff member and assign a role."
            action={
              <button type="button" onClick={openAdd} className="btn-primary">
                <UserPlus size={17} /> Add staff
              </button>
            }
          />
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {staff?.map((member) => {
            const isSelf = member.id === me?.id;
            const busy = busyId === member.id;
            return (
              <div key={member.id} className={cn('card p-4 sm:p-5', !member.active && 'opacity-80')}>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={cn(
                        'grid h-12 w-12 shrink-0 place-items-center rounded-none text-sm font-bold',
                        member.active ? 'bg-brand-700 text-white' : 'bg-slate-200 text-slate-500',
                      )}
                    >
                      {initials(member.name)}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-[15px] font-bold text-ink">{member.name}</h2>
                        {isSelf && <span className="badge bg-brand-50 text-brand-800 border border-brand-200">You</span>}
                        <span className={cn('badge', member.active ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600 border border-slate-200')}>
                          {member.active ? 'Active' : 'Deactivated'}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-sm text-slate-600">{member.email}</p>
                      {member.phone && <p className="mt-0.5 text-sm text-slate-500">{member.phone}</p>}
                      <span className={cn('badge mt-2', ROLE_META[member.role].cls)}>{ROLE_META[member.role].label}</span>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{ROLE_META[member.role].description}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row sm:flex-wrap lg:flex-col lg:items-stretch">
                    <div>
                      <label htmlFor={`role-${member.id}`} className="sr-only">
                        Role for {member.name}
                      </label>
                      <select
                        id={`role-${member.id}`}
                        value={member.role}
                        disabled={isSelf || busy}
                        onChange={(e) => void changeRole(member, e.target.value as Role)}
                        className="input !min-h-[42px] !text-sm"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_META[r].label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" onClick={() => openReset(member)} className="btn-secondary btn-sm">
                        <KeyRound size={14} /> Password
                      </button>
                      {member.active ? (
                        <button
                          type="button"
                          onClick={() => setDeactivate(member)}
                          disabled={isSelf || busy}
                          className="btn-danger-soft btn-sm disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {busy ? <Spinner size={14} /> : 'Deactivate'}
                        </button>
                      ) : (
                        <button type="button" onClick={() => void setActive(member, true)} disabled={busy} className="btn-secondary btn-sm">
                          {busy ? <Spinner size={14} /> : 'Activate'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Role guide */}
      <section className="card mt-6 p-4 sm:p-5">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-none bg-brand-50 text-brand-600 ring-1 ring-brand-100">
            <ShieldCheck size={17} />
          </span>
          <h2 className="text-[15px] font-bold text-ink">What each role can do</h2>
        </div>
        <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {ROLES.map((r) => (
            <div key={r} className="rounded-none border border-slate-100 bg-slate-50/60 p-3.5">
              <span className={cn('badge', ROLE_META[r].cls)}>{ROLE_META[r].label}</span>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">{ROLE_META[r].description}</p>
              {r === 'SALES_STAFF' && <p className="mt-1.5 text-xs leading-relaxed text-slate-500">Purchase prices and profit reports are hidden from sales staff.</p>}
            </div>
          ))}
        </div>
        <Alert tone="info" className="mt-4">
          For security, nobody can create an admin account by themselves. Only an owner can add staff here, and
          deactivated staff are logged out immediately.
        </Alert>
      </section>

      {/* Add staff modal */}
      <Modal
        open={addOpen}
        onClose={saving ? () => undefined : () => setAddOpen(false)}
        title="Add staff account"
        footer={
          <button type="submit" form="add-staff-form" className="btn-primary w-full" disabled={saving}>
            {saving && <Spinner size={17} />}
            Create account
          </button>
        }
      >
        <form id="add-staff-form" onSubmit={onAdd} className="space-y-4" noValidate>
          {addError && <FormError message={addError} />}
          <div>
            <label htmlFor="st-name" className="label">
              Full name <span className="text-rose-500">*</span>
            </label>
            <input id="st-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ramesh Kumar" className="input" maxLength={80} autoFocus />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="st-email" className="label">
                Email (login) <span className="text-rose-500">*</span>
              </label>
              <input id="st-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className="input" autoComplete="off" />
            </div>
            <div>
              <label htmlFor="st-phone" className="label">
                Phone <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input id="st-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile number" className="input" maxLength={20} autoComplete="off" />
            </div>
          </div>
          <div>
            <label htmlFor="st-role" className="label">
              Role <span className="text-rose-500">*</span>
            </label>
            <select id="st-role" value={role} onChange={(e) => setRole(e.target.value as Role)} className="input">
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_META[r].label}
                </option>
              ))}
            </select>
            <p className="hint">{ROLE_META[role].description}</p>
          </div>
          <div>
            <label htmlFor="st-pass" className="label">
              Temporary password <span className="text-rose-500">*</span>
            </label>
            <input id="st-pass" type="text" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" className="input" autoComplete="new-password" />
            <p className="hint">Share this password with the staff member. They can ask you to reset it later from this page.</p>
          </div>
        </form>
      </Modal>

      {/* Reset password modal */}
      <Modal
        open={Boolean(resetFor)}
        onClose={resetting ? () => undefined : () => setResetFor(null)}
        title={`Reset password${resetFor ? ` · ${resetFor.name}` : ''}`}
        size="sm"
        footer={
          <button type="submit" form="reset-pass-form" className="btn-primary w-full" disabled={resetting}>
            {resetting && <Spinner size={17} />}
            Update password
          </button>
        }
      >
        <form id="reset-pass-form" onSubmit={onReset} className="space-y-4" noValidate>
          {resetError && <FormError message={resetError} />}
          <div>
            <label htmlFor="reset-pass" className="label">
              New password <span className="text-rose-500">*</span>
            </label>
            <input
              id="reset-pass"
              type="text"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="input"
              autoComplete="new-password"
            />
            <p className="hint">{resetFor?.id === me?.id ? 'Your other sessions will be logged out.' : 'This staff member will be logged out of all sessions.'}</p>
          </div>
        </form>
      </Modal>

      {/* Deactivate confirm */}
      <ConfirmDialog
        open={Boolean(deactivate)}
        title={`Deactivate ${deactivate?.name ?? ''}?`}
        message="This person will be logged out and cannot log in again until you activate the account."
        confirmLabel="Deactivate"
        danger
        loading={Boolean(deactivate && busyId === deactivate.id)}
        onClose={() => setDeactivate(null)}
        onConfirm={() => deactivate && void setActive(deactivate, false)}
      />
    </div>
  );
}

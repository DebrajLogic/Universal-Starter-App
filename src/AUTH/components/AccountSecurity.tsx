'use client';

import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { ActionButton } from '@/MainApp/ui/ActionButton';
import { changeMainAppPassword, deleteMainAppAccount } from '@/MainApp/data/auth.actions';

type NoticeType = 'success' | 'error';

interface AccountSecurityProps {
  redirectTo?: string;
  onNotice?: (type: NoticeType, message: string) => void;
  /** Render the full settings UI in a playground without changing account credentials or deleting the signed-in account. */
  previewOnly?: boolean;
}

export function AccountSecurity({ redirectTo = '/', onNotice, previewOnly = false }: AccountSecurityProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (previewOnly) return;
    setPasswordError('');
    if (newPassword !== confirmPassword) {
      setPasswordError('Your new passwords do not match.');
      return;
    }
    setPasswordBusy(true);
    try {
      const result = await changeMainAppPassword(currentPassword, newPassword);
      if (result && typeof result === 'object' && 'ok' in result && result.ok === false) {
        throw new Error(result.error);
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onNotice?.('success', 'Your password has been changed.');
    } catch (error) {
      setPasswordError(error instanceof Error ? error.message : 'Could not change your password.');
    } finally {
      setPasswordBusy(false);
    }
  }

  async function deleteAccount() {
    if (previewOnly || deleteConfirmation !== 'DELETE') return;
    setDeleteBusy(true);
    try {
      const result = await deleteMainAppAccount();
      if (result && typeof result === 'object' && 'ok' in result && result.ok === false) {
        throw new Error(result.error);
      }
      onNotice?.('success', 'Your account has been deleted.');
      window.location.replace(redirectTo);
    } catch (error) {
      onNotice?.('error', error instanceof Error ? error.message : 'Could not delete your account.');
      setDeleteBusy(false);
    }
  }

  const fieldClass = 'w-full rounded-xl border border-color_3 bg-color_1 px-4 py-3 pr-12 text-sm text-color_4 outline-none transition focus:border-color_6';

  return (
    <>
      {previewOnly && <p className="mb-4 rounded-xl border border-blue-500/20 bg-blue-500/5 px-4 py-3 text-xs text-color_5">Preview mode: explore the full account-security layout. Password changes and account deletion are disabled here.</p>}
      <section className="mt-6 overflow-hidden rounded-2xl border border-color_3 bg-color_2 shadow-sm">
        <div className="border-b border-color_3 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-color_3"><ShieldCheck size={19}/></div>
            <div><h2 className="text-lg font-semibold">Account security</h2><p className="mt-1 text-sm text-color_5">Update your password and check each field before saving.</p></div>
          </div>
        </div>
        <form onSubmit={changePassword} className="grid gap-5 p-6 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-color_5 sm:col-span-2">Current password
            <div className="relative mt-2">
              <input required type={showCurrent ? 'text' : 'password'} autoComplete="current-password" value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} className={fieldClass}/>
              <button type="button" onClick={() => setShowCurrent(value => !value)} aria-label={showCurrent ? 'Hide current password' : 'Show current password'} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-color_5 hover:text-color_4">{showCurrent ? <EyeOff size={17}/> : <Eye size={17}/>}</button>
            </div>
          </label>
          <label className="block text-xs font-semibold text-color_5">New password
            <div className="relative mt-2">
              <input required type={showNew ? 'text' : 'password'} minLength={8} maxLength={128} autoComplete="new-password" value={newPassword} onChange={event => setNewPassword(event.target.value)} className={fieldClass}/>
              <button type="button" onClick={() => setShowNew(value => !value)} aria-label={showNew ? 'Hide new password' : 'Show new password'} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-color_5 hover:text-color_4">{showNew ? <EyeOff size={17}/> : <Eye size={17}/>}</button>
            </div>
            <span className="mt-1.5 block text-[11px] font-normal text-color_5">Use at least 8 characters.</span>
          </label>
          <label className="block text-xs font-semibold text-color_5">Confirm new password
            <div className="relative mt-2">
              <input required type={showConfirm ? 'text' : 'password'} minLength={8} maxLength={128} autoComplete="new-password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} className={fieldClass}/>
              <button type="button" onClick={() => setShowConfirm(value => !value)} aria-label={showConfirm ? 'Hide confirmation password' : 'Show confirmation password'} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-color_5 hover:text-color_4">{showConfirm ? <EyeOff size={17}/> : <Eye size={17}/>}</button>
            </div>
          </label>
          {passwordError && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-500 sm:col-span-2">{passwordError}</p>}
          <div className="flex items-center justify-between gap-3 sm:col-span-2">
            <p className="text-[11px] text-color_5">Passwords stay hidden unless you choose to reveal them.</p>
            <ActionButton type="submit" isLoading={passwordBusy} disabled={previewOnly || !currentPassword || !newPassword || !confirmPassword} loadingText="Updating…" disabled={!currentPassword || !newPassword || !confirmPassword} className="rounded-full bg-color_6 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50">Update password</ActionButton>
          </div>
        </form>
      </section>
      <section className="mt-6 rounded-2xl border border-red-500/30 bg-color_2 p-6">
        <h2 className="text-lg font-semibold text-red-600">Delete account</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-color_5">Permanently delete your account and the data that connected mini-apps register for cleanup. This cannot be undone.</p>
        <button type="button" onClick={() => { setDeleteConfirmation(''); setDeleteConfirmOpen(true); }} disabled={deleteBusy} className="mt-4 rounded-full border border-red-500/40 px-5 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-500/10 disabled:opacity-50">Delete my account</button>
      </section>
      {deleteConfirmOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !deleteBusy) setDeleteConfirmOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="delete-account-title" className="w-full max-w-md rounded-2xl border border-color_3 bg-color_1 p-6 shadow-2xl">
            <h3 id="delete-account-title" className="text-lg font-semibold text-red-600">Are you sure?</h3>
            <p className="mt-2 text-sm leading-6 text-color_5">This removes your account and the data registered by connected mini-apps. This action cannot be undone.</p>
            <label className="mt-5 block text-sm font-medium">Type DELETE to confirm
              <input autoFocus value={deleteConfirmation} onChange={event => setDeleteConfirmation(event.target.value)} disabled={deleteBusy} className="mt-2 w-full rounded-xl border border-color_3 bg-color_2 px-4 py-3 text-sm outline-none focus:border-red-500" placeholder="DELETE" />
            </label>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setDeleteConfirmOpen(false)} disabled={deleteBusy} className="rounded-full border border-color_3 px-4 py-2.5 text-sm">Cancel</button>
              <ActionButton type="button" onClick={deleteAccount} isLoading={deleteBusy} disabled={previewOnly || deleteConfirmation !== 'DELETE'} loadingText="Deleting…" disabled={previewOnly || deleteConfirmation !== 'DELETE'} className="rounded-full bg-red-600 px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">Delete account</ActionButton>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

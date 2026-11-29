'use client';

// ============================================================================
// CONTENT LIBRARY — ADMIN DASHBOARD
// Checks the account role before showing admin tools.
// Includes a development-only form for testing the MainApp -> DB -> Appwrite
// CRUD path without touching real library data.
// ============================================================================

import { useState } from 'react';
import Link from 'next/link';
import type { AuthUser } from '@/MainApp/server';
import type { LibraryResource } from '../../content.types';

interface AdminDashboardProps {
  user: AuthUser | null;
  checkingUser: boolean;
  resources?: LibraryResource[];
}

interface CrudTestResult {
  ok?: boolean;
  status?: string;
  failedAt?: string | null;
  error?: string;
  steps?: Array<{
    step: string;
    status: string;
    error?: { code?: number | string | null; type?: string | null; message?: string };
    note?: string;
  }>;
  cleanup?: string;
}

export function AdminDashboard({ user, checkingUser, resources = [] }: AdminDashboardProps) {
  const [probe, setProbe] = useState('content-library-form-test');
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<CrudTestResult | null>(null);
  const [requestError, setRequestError] = useState('');

  async function runCrudTest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTesting(true);
    setResult(null);
    setRequestError('');

    try {
      const response = await fetch('/api/control-center/database-crud-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ probe: probe.trim() }),
      });
      const data = (await response.json()) as CrudTestResult;
      setResult(data);
      if (!response.ok && !data.failedAt) {
        setRequestError(data.error || 'The database test request failed.');
      }
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Could not reach the test endpoint.');
    } finally {
      setTesting(false);
    }
  }

  if (checkingUser) {
    return <p className="text-sm text-color_5">Checking your account...</p>;
  }

  if (!user) {
    return (
      <section className="max-w-xl rounded-2xl border border-color_3 bg-color_2 p-7">
        <h1 className="text-2xl font-bold">Admin sign-in required</h1>
        <p className="mt-2 text-sm leading-6 text-color_5">Sign in with an admin account to open this area.</p>
        <Link href="/login?next=%2Fcontent_library%2Fadmin" className="mt-5 inline-flex rounded-lg bg-color_6 px-4 py-3 text-sm font-semibold text-white">
          Sign in
        </Link>
      </section>
    );
  }

  if (user.role !== 'admin') {
    return (
      <section className="max-w-xl rounded-2xl border border-color_3 bg-color_2 p-7">
        <p className="text-xs font-semibold uppercase tracking-widest text-red-500">Access denied</p>
        <h1 className="mt-2 text-2xl font-bold">This area is for admins.</h1>
        <p className="mt-2 text-sm leading-6 text-color_5">You are signed in as {user.email}, with the role "{user.role}".</p>
        <Link href="/content_library" className="mt-5 inline-flex rounded-lg border border-color_3 px-4 py-3 text-sm font-semibold hover:bg-color_3">
          Back to the library
        </Link>
      </section>
    );
  }

  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-widest text-color_6">Admin area</p>
      <h1 className="mt-2 text-3xl font-bold">Manage your library</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-color_5">
        This is your admin workspace. Resource forms, categories, and publishing tools will live here.
      </p>

      <div className="mt-8 rounded-2xl border border-color_3 bg-color_2 p-6">
        <p className="text-sm font-semibold">Content inventory</p>
        <p className="mt-1 text-2xl font-bold">{resources.length}</p>
        <p className="text-sm text-color_5">Resources stored in MainApp</p>
      </div>

      <div className="mt-8 rounded-2xl border border-color_3 bg-color_2 p-6">
        <p className="text-sm font-semibold">Signed-in admin</p>
        <p className="mt-1 text-sm text-color_5">{user.name} · {user.email}</p>
        <p className="mt-4 inline-flex rounded-full border border-color_3 px-3 py-1 text-xs font-semibold uppercase">{user.role}</p>
      </div>

      {process.env.NODE_ENV === 'development' && (
        <section className="mt-8 rounded-2xl border border-color_3 bg-color_2 p-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-color_6">Development tool</p>
          <h2 className="mt-2 text-xl font-bold">Test the Appwrite connection</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-color_5">
            This test creates a temporary table, then creates, reads, updates, and deletes a row through the MainApp database contract. It removes the temporary table when finished. It does not touch your library data.
          </p>

          <form onSubmit={runCrudTest} className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="flex-1 text-sm font-medium">
              Test value
              <input
                value={probe}
                onChange={(event) => setProbe(event.target.value)}
                required
                minLength={1}
                maxLength={120}
                className="mt-2 w-full rounded-lg border border-color_3 bg-color_1 px-3 py-3 text-sm text-color_4 outline-none focus:border-color_6"
                placeholder="Enter a test value"
              />
            </label>
            <button
              type="submit"
              disabled={testing || !probe.trim()}
              className="rounded-lg bg-color_6 px-5 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {testing ? 'Testing database...' : 'Run CRUD test'}
            </button>
          </form>

          {requestError && (
            <p role="alert" className="mt-4 rounded-lg border border-red-500/40 p-3 text-sm text-red-500">
              {requestError}
            </p>
          )}

          {result && (
            <div className="mt-5 rounded-xl border border-color_3 p-4">
              <p className="font-semibold">
                {result.ok ? 'All database checks passed' : 'Database test failed'}
              </p>
              {result.failedAt && <p className="mt-1 text-sm text-red-500">Failed at: {result.failedAt}</p>}
              {result.error && <p className="mt-1 text-sm text-red-500">{result.error}</p>}
              <ul className="mt-4 space-y-2 text-sm">
                {result.steps?.map((step) => (
                  <li key={step.step} className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                    <span>{step.step.replaceAll('_', ' ')}</span>
                    <span className={step.status === 'passed' ? 'font-semibold text-green-600' : 'font-semibold text-red-500'}>
                      {step.status}
                    </span>
                    {step.error && (
                      <span className="basis-full text-xs text-red-500">
                        {[step.error.code, step.error.type, step.error.message].filter(Boolean).join(' — ')}
                      </span>
                    )}
                    {step.note && <span className="basis-full text-xs text-color_5">{step.note}</span>}
                  </li>
                ))}
              </ul>
              {result.cleanup && <p className="mt-4 text-xs text-color_5">Cleanup: {result.cleanup}</p>}
            </div>
          )}
        </section>
      )}
    </>
  );
}

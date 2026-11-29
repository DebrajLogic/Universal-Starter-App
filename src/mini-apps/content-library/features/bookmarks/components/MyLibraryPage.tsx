'use client';

import { useEffect, useState } from "react";
import { deleteDatabaseTestRecord, listDatabaseTestRecords, saveDatabaseTestRecord, type DatabaseTestRecord } from "../database-test.actions";

// ============================================================================
// CONTENT LIBRARY — PERSONAL LIBRARY
// Location: features/bookmarks/components/MyLibraryPage.tsx
// Purpose: Render the signed-in user's bookmarks supplied by the server.
// ============================================================================

import Link from "next/link";
import type { AuthUser } from "@/MainApp/server";
import type { LibraryResource } from "../../content/content.types";
import type { LibraryBookmark } from "../bookmark.types";

interface MyLibraryPageProps {
  user: AuthUser | null;
  checkingUser: boolean;
  bookmarks: LibraryBookmark[];
  resources: LibraryResource[];
}

export function MyLibraryPage({ user, checkingUser, bookmarks, resources }: MyLibraryPageProps) {
  if (checkingUser) return <p className="text-sm text-color_5">Checking your account...</p>;

  if (!user) {
    return (
      <section className="max-w-xl rounded-2xl border border-color_3 bg-color_2 p-7">
        <h1 className="text-2xl font-bold">Sign in to open your library</h1>
        <p className="mt-2 text-sm text-color_5">Your saved resources will live here.</p>
        <Link href="/login?next=%2Fcontent_library%2Fmy-library" className="mt-5 inline-flex rounded-lg bg-color_6 px-4 py-3 text-sm font-semibold text-white">Sign in</Link>
      </section>
    );
  }

  const saved = bookmarks.map((bookmark) => resources.find((item) => item.id === bookmark.contentId)).filter((item): item is LibraryResource => Boolean(item));
  const [testMessage, setTestMessage] = useState("");
  const [testRecords, setTestRecords] = useState<DatabaseTestRecord[]>([]);
  const [activeProvider, setActiveProvider] = useState<"local-json" | "appwrite" | null>(null);
  const [testBusy, setTestBusy] = useState(false);
  const [testError, setTestError] = useState("");
  const [testNotice, setTestNotice] = useState("");

  async function refreshDatabaseTests() {
    setTestError("");
    try {
      const result = await listDatabaseTestRecords();
      setActiveProvider(result.provider);
      setTestRecords(result.records);
    } catch (error) {
      setTestError(error instanceof Error ? error.message : "Could not load database test records.");
    }
  }

  useEffect(() => { void refreshDatabaseTests(); }, []);

  async function saveTestMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTestBusy(true);
    setTestError("");
    setTestNotice("");
    try {
      const result = await saveDatabaseTestRecord(testMessage);
      setActiveProvider(result.provider);
      setTestRecords((current) => [result.record, ...current]);
      setTestMessage("");
      setTestNotice("Saved to " + (result.provider === "appwrite" ? "Appwrite" : "Local JSON") + ". The record ID is shown below.");
    } catch (error) {
      setTestError(error instanceof Error ? error.message : "Could not save the test record.");
    } finally {
      setTestBusy(false);
    }
  }

  async function removeTestMessage(id: string) {
    setTestBusy(true);
    setTestError("");
    try {
      await deleteDatabaseTestRecord(id);
      setTestRecords((current) => current.filter((record) => record.id !== id));
      setTestNotice("Test record deleted from " + (activeProvider === "appwrite" ? "Appwrite" : "Local JSON") + ".");
    } catch (error) {
      setTestError(error instanceof Error ? error.message : "Could not delete the test record.");
    } finally {
      setTestBusy(false);
    }
  }

  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-widest text-color_6">Personal space</p>
      <h1 className="mt-2 text-3xl font-bold">Welcome, {user.name}.</h1>
      <p className="mt-3 text-sm leading-6 text-color_5">Your saved resources appear here.</p>
      <section className="mt-8 rounded-2xl border border-color_3 bg-color_2 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-color_6">MainApp storage check</p>
            <h2 className="mt-1 text-xl font-bold">Test the active database</h2>
            <p className="mt-1 text-sm text-color_5">Save a message here. MainApp writes it to the database selected in Control Center.</p>
          </div>
          <span className="rounded-full border border-color_3 px-3 py-1.5 text-xs font-semibold">{activeProvider === "appwrite" ? "Appwrite" : activeProvider === "local-json" ? "Local JSON" : "Checking provider…"}</span>
        </div>
        <form onSubmit={saveTestMessage} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input value={testMessage} onChange={(event) => setTestMessage(event.target.value)} maxLength={240} placeholder="Write a test message…" className="min-w-0 flex-1 rounded-xl border border-color_3 bg-color_1 px-4 py-3 text-sm outline-none focus:border-color_6" />
          <button type="submit" disabled={testBusy || !testMessage.trim()} className="rounded-xl bg-color_6 px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">{testBusy ? "Saving…" : "Save test message"}</button>
        </form>
        {testError && <p role="alert" className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">{testError}</p>}
        {testNotice && <p role="status" className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">{testNotice}</p>}
        <div className="mt-4 space-y-2">
          {testRecords.map((record) => (
            <article key={record.id} className="rounded-xl border border-color_3 bg-color_1 p-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold">{record.title.replace("__MAINAPP_DB_TEST__", "")}</p>
                  <p className="mt-1 break-all font-mono text-[11px] text-color_5">Record ID: {record.id}</p>
                  <p className="mt-1 text-[11px] text-color_5">Saved in the currently selected provider · {record.created_at ? new Date(record.created_at).toLocaleString() : "Timestamp returned by database"}</p>
                </div>
                <button type="button" disabled={testBusy} onClick={() => void removeTestMessage(record.id)} className="rounded-lg border border-color_3 px-3 py-1.5 text-xs font-semibold hover:bg-color_2 disabled:opacity-50">Delete</button>
              </div>
            </article>
          ))}
          {testRecords.length === 0 && <p className="rounded-xl border border-dashed border-color_3 p-4 text-sm text-color_5">No test messages in this database yet. Save one above to check it.</p>}
        </div>
        <button type="button" onClick={() => void refreshDatabaseTests()} className="mt-3 text-xs font-semibold text-color_6 underline">Reload records from active database</button>
      </section>
      <section className="mt-8 grid gap-4 md:grid-cols-2">
        {saved.map((item) => (
          <article key={item.id} className="rounded-2xl border border-color_3 bg-color_2 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-color_6">{item.type}</p>
            <h2 className="mt-2 text-lg font-semibold">{item.title}</h2>
            {item.description && <p className="mt-2 text-sm text-color_5">{item.description}</p>}
            {item.url && <a href={item.url} target="_blank" rel="noreferrer" className="mt-4 inline-flex text-sm font-semibold text-color_6 underline">Open resource</a>}
          </article>
        ))}
      </section>
      {saved.length === 0 && <p className="mt-6 rounded-xl border border-dashed border-color_3 p-6 text-sm text-color_5">You have not saved any resources yet.</p>}
    </>
  );
}

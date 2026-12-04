// SA-GATHER-INTAKE-SESSIONS-PANEL
// Keep session navigation separate so the writing canvas stays focused on the current draft.
import { ArrowLeft, MoreHorizontal, Plus, Trash2 } from "lucide-react";
import { Button } from "../../../components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "../../../components/ui/dropdown-menu";
import type { IntakeSessionRecord } from "../intake-session.types";

function formatSessionDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[date.getUTCMonth()]} ${date.getUTCDate()}`;
}

type IntakeSessionsPanelProps = {
  sessions: IntakeSessionRecord[];
  activeSessionId?: string;
  hasMounted: boolean;
  isCreatingSession: boolean;
  onNewSession: () => void;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onBack: () => void;
};

export function IntakeSessionsPanel({
  sessions, activeSessionId, hasMounted, isCreatingSession,
  onNewSession, onSelectSession, onDeleteSession, onBack,
}: IntakeSessionsPanelProps) {
  return (
    <aside data-component-id="SA-GATHER-INTAKE-SESSIONS-PANEL" className="flex h-full min-h-0 flex-col border-r border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Your space</p>
          <h2 className="mt-1 font-semibold">Intake sessions</h2>
        </div>
        <Button size="icon" variant="ghost" aria-label="New intake session" onClick={onNewSession} disabled={isCreatingSession}>
          <Plus className="size-4" />
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        <Button variant="outline" className="mb-3 w-full justify-start" onClick={onNewSession} disabled={isCreatingSession}>
          <Plus className="size-4" /> New session
        </Button>
        <p className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Recent sessions</p>
        <div className="space-y-1">
          {sessions.map((session) => (
            <div key={session.id} className={`group flex items-center gap-1 rounded-lg pr-1 transition-colors ${session.id === activeSessionId ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
              <button
                type="button"
                onClick={() => onSelectSession(session.id)}
                aria-current={session.id === activeSessionId ? "page" : undefined}
                className="min-w-0 flex-1 rounded-lg px-3 py-3 text-left"
              >
                <span className="block truncate text-sm font-medium">{session.title}</span>
                <span className="mt-1 block text-xs opacity-70">{hasMounted ? formatSessionDate(session.updated_at) : "\u00a0"}</span>
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`Actions for ${session.title}`}
                    title="Session actions"
                    className="size-8 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                  >
                    <MoreHorizontal className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onSelect={() => onDeleteSession(session.id)}
                  >
                    <Trash2 className="mr-2 size-4" /> Delete session
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ))}
          {!sessions.length && <p className="px-2 py-5 text-sm text-muted-foreground">Your sessions will show up here.</p>}
        </div>
      </div>
      <div className="border-t border-border p-3">
        <Button variant="ghost" className="w-full justify-start text-muted-foreground" onClick={onBack}>
          <ArrowLeft className="size-4" /> Back to Gather
        </Button>
      </div>
    </aside>
  );
}

"use client";

// SA-GATHER-BRAIN-DUMP-SPLITTER
// Turn a selected passage into a new capture without changing the original.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Scissors } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../../components/ui/dialog";
import { Input } from "../../../components/ui/input";
import { Label } from "../../../components/ui/label";
import { Textarea } from "../../../components/ui/textarea";
import type { ResourceRecord } from "../resource.types";

type BrainDumpSplitDialogProps = {
  open: boolean;
  resource: ResourceRecord | null;
  isSaving: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (input: { title: string; content: string }) => Promise<void>;
};

export function BrainDumpSplitDialog({
  open,
  resource,
  isSaving,
  onOpenChange,
  onCreate,
}: BrainDumpSplitDialogProps) {
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [selectedText, setSelectedText] = useState("");
  const [title, setTitle] = useState("");
  const [formError, setFormError] = useState("");

  const originalText = resource?.originalContent ?? resource?.content ?? "";

  useEffect(() => {
    if (!open) return;
    setSelectedText("");
    setTitle("");
    setFormError("");
  }, [open, resource]);

  function readSelection() {
    const field = textRef.current;
    if (!field) return;
    const selection = field.value.slice(field.selectionStart, field.selectionEnd).trim();
    setSelectedText(selection);
    setTitle(selection.split(/\r?\n/).map((line) => line.trim()).find(Boolean)?.slice(0, 100) ?? "");
    setFormError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedText) {
      setFormError("Select a passage in the original text first.");
      return;
    }
    try {
      await onCreate({
        title: title.trim() || "Untitled capture",
        content: selectedText,
      });
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "The new capture could not be created.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Scissors className="size-5 text-primary" /> Split this brain dump</DialogTitle>
          <DialogDescription>
            Select a passage below. Gather creates a new capture and leaves this original untouched.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="brain-dump-original">Original capture</Label>
            <Textarea
              ref={textRef}
              id="brain-dump-original"
              value={originalText}
              readOnly
              rows={9}
              onMouseUp={readSelection}
              onKeyUp={readSelection}
              className="select-text"
            />
            <p className="text-xs text-muted-foreground">
              Highlight the words you want to pull into their own capture.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="brain-dump-split-title">New capture title</Label>
            <Input id="brain-dump-split-title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} placeholder="Name this new thought" />
          </div>
          <div className="rounded-xl border bg-muted/50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Selected passage</p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{selectedText || "Nothing selected yet."}</p>
          </div>
          {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSaving || !selectedText}><Scissors /> {isSaving ? "Creating..." : "Create new capture"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

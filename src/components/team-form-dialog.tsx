import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MEMBERS_POOL, type Team } from "@/data/teams";
import { cn } from "@/lib/utils";

export type TeamFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  team?: Team;
  existingNames: string[];
  onSubmit: (input: { name: string; memberIds: number[] }) => void;
};

type FormState = { name: string; memberIds: number[] };

const EMPTY: FormState = { name: "", memberIds: [] };

function arraysEqualUnordered(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const sa = new Set(a);
  return b.every((x) => sa.has(x));
}

export function TeamFormDialog({
  open,
  onOpenChange,
  mode,
  team,
  existingNames,
  onSubmit,
}: TeamFormDialogProps) {
  const initial = useMemo<FormState>(() => {
    if (mode === "edit" && team) {
      return { name: team.name, memberIds: [...team.memberIds] };
    }
    return EMPTY;
  }, [mode, team]);

  const [name, setName] = useState(initial.name);
  const [memberIds, setMemberIds] = useState<number[]>(initial.memberIds);
  const [nameError, setNameError] = useState<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setName(initial.name);
      setMemberIds(initial.memberIds);
      setNameError(null);
    }
  }, [open, initial]);

  const toggle = (id: number, checked: boolean) => {
    setMemberIds((prev) =>
      checked ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter((x) => x !== id)
    );
  };

  const removeChip = (id: number) => {
    setMemberIds((prev) => prev.filter((x) => x !== id));
  };

  const selectedSet = useMemo(() => new Set(memberIds), [memberIds]);
  const selectedMembers = useMemo(
    () =>
      memberIds
        .map((id) => MEMBERS_POOL.find((m) => m.id === id))
        .filter((m): m is (typeof MEMBERS_POOL)[number] => Boolean(m)),
    [memberIds]
  );

  const isUnchanged =
    name.trim() === initial.name.trim() &&
    arraysEqualUnordered(memberIds, initial.memberIds);
  const isInvalid = name.trim().length === 0;
  const submitDisabled = isInvalid || isUnchanged;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length === 0) {
      setNameError("团队名称不能为空");
      nameInputRef.current?.focus();
      return;
    }
    if (trimmed.length > 50) {
      setNameError("团队名称不能超过 50 个字符");
      nameInputRef.current?.focus();
      return;
    }
    const otherNames = existingNames.filter(
      (n) => n !== (mode === "edit" ? team?.name : undefined)
    );
    if (otherNames.includes(trimmed)) {
      setNameError(`已存在同名团队「${trimmed}」`);
      nameInputRef.current?.focus();
      return;
    }
    onSubmit({ name: trimmed, memberIds });
  };

  const sortedPool = useMemo(
    () => [...MEMBERS_POOL].sort((a, b) => a.id - b.id),
    []
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "新增团队" : "编辑团队"}
          </DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "创建一个新团队并选择成员。"
              : "修改团队信息与成员。"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="team-name">
              团队名称 <span className="text-destructive">*</span>
            </Label>
            <Input
              id="team-name"
              ref={nameInputRef}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (nameError) setNameError(null);
              }}
              placeholder="例如：设计组"
              autoFocus
              aria-invalid={nameError ? true : undefined}
              aria-describedby={nameError ? "team-name-error" : undefined}
              className={cn(nameError && "border-destructive focus-visible:ring-destructive")}
            />
            {nameError && (
              <p id="team-name-error" className="text-xs text-destructive">
                {nameError}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <Label>团队成员</Label>
              <span className="text-xs text-muted-foreground">
                {memberIds.length > 0
                  ? `已选 ${memberIds.length} 人`
                  : "未选成员"}
              </span>
            </div>

            <div
              className={cn(
                "min-h-9 rounded-md border border-dashed border-input px-2 py-1.5",
                memberIds.length === 0 && "flex items-center"
              )}
            >
              {memberIds.length === 0 ? (
                <span className="text-sm text-muted-foreground">未选成员</span>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {selectedMembers.map((m) => (
                    <span
                      key={m.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary py-0.5 pl-1.5 pr-1 text-xs"
                    >
                      <Avatar className={cn("h-5 w-5 text-[9px]", m.color)}>
                        <AvatarFallback
                          className={cn(
                            "bg-transparent text-[9px] font-semibold text-white",
                            m.color
                          )}
                        >
                          {m.initials}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-foreground">{m.name}</span>
                      <button
                        type="button"
                        onClick={() => removeChip(m.id)}
                        className="ml-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
                        aria-label={`移除 ${m.name}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="max-h-64 overflow-y-auto rounded-md border border-border">
              <ul className="divide-y divide-border">
                {sortedPool.map((m) => {
                  const checked = selectedSet.has(m.id);
                  return (
                    <li key={m.id}>
                      <label
                        className={cn(
                          "flex cursor-pointer items-center gap-3 p-3 transition-colors hover:bg-accent/40",
                          checked && "bg-accent/30"
                        )}
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(c) => toggle(m.id, Boolean(c))}
                          aria-label={`选择 ${m.name}`}
                        />
                        <Avatar className={cn("h-8 w-8 text-xs", m.color)}>
                          <AvatarFallback
                            className={cn(
                              "bg-transparent text-xs font-semibold text-white",
                              m.color
                            )}
                          >
                            {m.initials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium text-foreground">
                            {m.name}
                          </div>
                          <div className="truncate text-xs text-muted-foreground">
                            {m.email}
                          </div>
                        </div>
                        <div className="hidden text-xs text-muted-foreground sm:block">
                          {m.role}
                        </div>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              取消
            </Button>
            <Button type="submit" disabled={submitDisabled}>
              保存
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

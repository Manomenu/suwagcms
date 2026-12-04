import type { ComponentProps, ReactNode } from "react";
import {
    Anchor,
    blockedByUsage,
    Button,
    InfoTip,
    ResourceEdit as Frame,
    type Mistake,
    UsagePanel,
    type Usage,
    type UsageLink,
} from "@maniumek/suwfrontkit";

import { ChangeIdDialog } from "@/design/changeIdDialog";
import { HistoryPanel, type HistoryPanelProps } from "@/design/page";

export function BackToList({ plural, backHref }: { plural: string; backHref: string }) {
    return (
        <div className="flex items-center gap-1 text-sm">
            <span aria-hidden="true" className="text-anchor">
                ←
            </span>
            <Anchor href={backHref}>Back to {plural}</Anchor>
        </div>
    );
}

function changeIdHelp(noun: string, idWord: string): string {
    return `Gives this ${noun} a new ${idWord} and rewrites every link and reference to it, all or nothing. You see what would change before anything does. Plain text naming it and versions already created stay as they are.`;
}

interface EditForm {
    saving: {
        submit: () => void;
        pending: boolean;
        refusal: { message: string } | null;
        mistakes: readonly Mistake[];
        forgetRefusal: () => void;
        cancel: () => void;
    };
    loose: readonly Mistake[];
    editing: boolean;
    reloadLabel: string;
    onReload: () => void;
}

function submissionOf({ saving, loose, editing, reloadLabel, onReload }: EditForm) {
    const moved = saving.mistakes.some((mistake) => mistake.code === "resource.stale");
    return {
        onSubmit: saving.submit,
        saving: saving.pending,
        saveLabel: editing ? "Save" : "Add",
        refusal: saving.mistakes.length === 0 ? (saving.refusal?.message ?? null) : null,
        mistakes: loose,
        onCancel: saving.cancel,
        footerActions: moved && (
            <Button
                type="button"
                variant="outline"
                onClick={() => {
                    saving.forgetRefusal();
                    onReload();
                }}
            >
                {reloadLabel}
            </Button>
        ),
    };
}

export interface ResourceEditProps<T> {
    noun: string;
    plural: string;
    addTitle: string;
    idWord?: string;
    backHref: string;
    ready: boolean;
    missingId: string | null;
    editedId: string | null;
    editable?: boolean;
    deleteFailure: string | null;
    dirty: boolean;
    changingId: boolean;
    onChangingId: (changing: boolean) => void;
    preview: ComponentProps<typeof ChangeIdDialog>["preview"];
    apply: ComponentProps<typeof ChangeIdDialog>["apply"];
    onChanged: (newId: string) => void;
    usage: { usage: Usage<T> | null; failure: string | null; linkOf: (entry: T) => UsageLink } | null;
    showUses?: boolean;
    onDelete: () => Promise<void>;
    history: HistoryPanelProps;
    notice?: ReactNode;
    panel?: ReactNode;
    after?: ReactNode;
}

export function ResourceEdit<T>({
    noun,
    plural,
    addTitle,
    idWord = "id",
    backHref,
    ready,
    missingId,
    editedId,
    editable = true,
    deleteFailure,
    dirty,
    changingId,
    onChangingId,
    preview,
    apply,
    onChanged,
    usage,
    showUses = true,
    onDelete,
    history,
    notice,
    panel,
    after,
    form,
    children,
}: ResourceEditProps<T> & { form?: EditForm; children: ReactNode }) {
    const canChange = editedId !== null && editable;
    const usedBy = usage === null ? 0 : (usage.usage?.usedBy.length ?? null);
    const capitalNoun = `${noun.charAt(0).toUpperCase()}${noun.slice(1)}`;
    const title = editedId === null ? addTitle : `${capitalNoun} ${editedId}`;
    return (
        <Frame
            title={title}
            width="full"
            backHref={backHref}
            backLabel={`Back to ${plural}`}
            ready={ready}
            failure={
                missingId === null ? null : `This bot has no ${noun} '${missingId}'. It may have been deleted, or its ${idWord} changed.`
            }
            actions={
                canChange ? (
                    <>
                        {dirty && <span className="text-sm text-muted-foreground">Save your changes first.</span>}
                        <Button
                            type="button"
                            variant="outline"
                            disabled={dirty}
                            onClick={() => {
                                onChangingId(true);
                            }}
                        >
                            Change {idWord}
                        </Button>
                        <InfoTip about={`changing the ${idWord}`} help={changeIdHelp(noun, idWord)} />
                    </>
                ) : undefined
            }
            above={
                <>
                    {notice}
                    {panel}
                    {changingId && editedId !== null && (
                        <ChangeIdDialog
                            noun={noun}
                            idWord={idWord}
                            id={editedId}
                            preview={preview}
                            apply={apply}
                            onChanged={onChanged}
                            onCancel={() => {
                                onChangingId(false);
                            }}
                        />
                    )}
                    {editedId !== null && usage !== null && <UsagePanel {...usage} showUses={showUses} />}
                </>
            }
            {...(canChange && usedBy !== null
                ? {
                      deletion: {
                          onDelete,
                          question: `Delete ${noun} ${editedId}?`,
                          consequence: "This cannot be undone. Versions already created keep it.",
                          blocked: blockedByUsage(usedBy),
                          failure: deleteFailure,
                          confirmLabel: `Delete ${noun}`,
                      },
                  }
                : {})}
            below={
                <>
                    {after}
                    {editedId !== null && <HistoryPanel {...history} />}
                </>
            }
            {...(form === undefined ? {} : submissionOf(form))}
        >
            {children}
        </Frame>
    );
}

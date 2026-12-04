import { Anchor, Badge, DiffLines, History, type DiffLine, type Paging } from "@maniumek/suwfrontkit";
import type { ReactNode } from "react";

export interface WrittenField {
    field: string;
    old: null | string;
    new: null | string;
    lines: null | { change: "Kept" | "Removed" | "Added" | "Folded"; text: string }[];
}

export interface WrittenPart {
    part: string;
    name: string;
    difference: "Added" | "Removed" | "Changed";
    fields: WrittenField[];
}

export interface ChangeLine {
    id: number | string;
    at: string;
    kind: string;
    resourceId: string;
    action: string;
    revision: null | number | string;
    changes: unknown[];
    batch: null | string;
    written?: null | { fields: WrittenField[]; parts: WrittenPart[] };
}

const VARIANTS: Record<string, "success" | "primary" | "danger" | "neutral"> = {
    added: "success",
    edited: "primary",
    changed: "primary",
    created: "primary",
    deleted: "danger",
    removed: "danger",
};

type WrittenLine = NonNullable<WrittenField["lines"]>[number];

const CHANGES: Record<WrittenLine["change"], DiffLine["change"]> = { Kept: "same", Removed: "removed", Added: "added", Folded: "folded" };

function Field({ field }: { field: WrittenField }) {
    if (field.lines === null) {
        return (
            <p className="text-sm">
                <span className="text-muted-foreground">{field.field}: </span>
                <span className="text-destructive">{field.old ?? "(none)"}</span> →{" "}
                <span className="text-success">{field.new ?? "(none)"}</span>
            </p>
        );
    }
    return (
        <div className="text-sm">
            <p className="text-muted-foreground">{field.field}</p>
            <DiffLines lines={field.lines.map((line) => ({ change: CHANGES[line.change], text: line.text }))} />
        </div>
    );
}

function Part({ part }: { part: WrittenPart }) {
    const line = `${part.part} '${part.name}' ${part.difference.toLowerCase()}`;
    if (part.fields.length === 0) return <p className="text-sm font-medium">{line}</p>;
    return (
        <details className="text-sm">
            <summary className="cursor-pointer font-medium">{line}</summary>
            <div className="flex flex-col gap-1 pl-4">
                {part.fields.map((field) => (
                    <Field key={field.field} field={field} />
                ))}
            </div>
        </details>
    );
}

function Change({ fields, parts }: { fields: WrittenField[]; parts: WrittenPart[] }) {
    return (
        <>
            {fields.map((field) => (
                <Field key={field.field} field={field} />
            ))}
            {parts.map((part) => (
                <Part key={`${part.part}-${part.name}`} part={part} />
            ))}
        </>
    );
}

function Action({ action }: { action: string }) {
    return <Badge variant={VARIANTS[action] ?? "neutral"}>{action}</Badge>;
}

export function ChangeRow({
    action,
    resource,
    fields,
    parts,
}: {
    action: string;
    resource: ReactNode;
    fields: WrittenField[];
    parts: WrittenPart[];
}) {
    return (
        <li className="flex flex-col gap-1 border-b border-border pb-2 last:border-b-0 last:pb-0">
            <div className="flex flex-wrap items-center gap-2 text-sm">
                <Action action={action} />
                <span>{resource}</span>
            </div>
            <Change fields={fields} parts={parts} />
        </li>
    );
}

function notesOf(line: ChangeLine): string[] {
    return [
        ...(line.revision === null ? [] : [`revision ${String(line.revision)}`]),
        ...(line.batch === null ? [] : [`batch ${line.batch.slice(0, 8)}`]),
        ...(line.action === "added" ? [`${String(line.changes.length)} ${line.changes.length === 1 ? "field" : "fields"}`] : []),
    ];
}

function entryOf(line: ChangeLine, hrefOf: ((line: ChangeLine) => string) | undefined) {
    const fields = line.written?.fields ?? [];
    const parts = line.written?.parts ?? [];
    return {
        id: String(line.id),
        at: line.at,
        what: (
            <span className="inline-flex flex-wrap items-center gap-2">
                <Action action={line.action} />
                {hrefOf !== undefined && (
                    <span>
                        {line.kind} <Anchor href={hrefOf(line)}>{line.resourceId}</Anchor>
                    </span>
                )}
                {notesOf(line).map((note) => (
                    <span key={note} className="text-muted-foreground">
                        {note}
                    </span>
                ))}
            </span>
        ),
        ...(fields.length + parts.length === 0 ? {} : { details: <Change fields={fields} parts={parts} /> }),
    };
}

export function ChangeList({
    entries,
    since,
    failure,
    paging,
    hrefOf,
    empty,
}: {
    entries: ChangeLine[] | null;
    since: string | null;
    failure: string | null;
    paging: Paging;
    hrefOf?: (line: ChangeLine) => string;
    empty?: string;
}) {
    return (
        <History
            entries={(entries ?? []).map((line) => entryOf(line, hrefOf))}
            page={paging.page}
            onPageChange={paging.onMove}
            pageSize={1}
            total={paging.pages}
            {...(paging.hasNext === undefined ? {} : { hasNext: paging.hasNext })}
            loading={entries === null || paging.asking}
            failure={failure ?? paging.failure}
            locale="en-GB"
            labels={{ list: "", empty: empty ?? `No change has been recorded since ${since?.slice(0, 10) ?? ""}.` }}
        />
    );
}

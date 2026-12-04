import { useSaveForm } from "@/api/saveForm";
import type { UsageLink } from "@/api/usage";
import { ResourceEdit, type ResourceEditProps } from "@/design/resourceEdit";

import { factsApi } from "./api";
import { bodyOf, fieldOf, type FactForm as FactFormState } from "./factForm";
import { FactFields } from "./FactFields";

export function FactForm({
    frame,
    bot,
    initial,
    editing,
    revision,
    onSaved,
    onReload,
    onCancel,
}: {
    frame: ResourceEditProps<UsageLink>;
    bot: string;
    initial: FactFormState;
    editing: boolean;
    revision: number;
    onSaved: () => void;
    onReload: () => void;
    onCancel: () => void;
}) {
    const saving = useSaveForm({
        initial,
        save: (form: FactFormState) => factsApi.save(bot, form.name, bodyOf(form), revision),
        onSaved,
        onCancel,
    });
    const { form, change, mistakes } = saving;

    const loose = mistakes.filter((mistake) => fieldOf(mistake) === null);
    return (
        <ResourceEdit {...frame} form={{ saving, loose, editing, reloadLabel: "Reload the facts", onReload }}>
            <div className="flex max-w-2xl flex-col gap-3">
                <FactFields bot={bot} form={form} mistakes={mistakes} nameLocked={editing} onChange={change} />
            </div>
        </ResourceEdit>
    );
}

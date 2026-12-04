import { useSaveForm } from "@/api/saveForm";
import type { UsageLink } from "@/api/usage";
import { ResourceEdit, type ResourceEditProps } from "@/design/resourceEdit";

import { bodyOf, placeOf, placesOf, type ActionForm as ActionFormState } from "./actionForm";
import { ActionFields } from "./ActionFields";
import { actionsApi } from "./api";

export function ActionForm({
    frame,
    bot,
    initial,
    editing,
    revision,
    onSaved,
    onReload,
    onCancel,
    testRun,
}: {
    frame: ResourceEditProps<UsageLink>;
    bot: string;
    initial: ActionFormState;
    editing: boolean;
    revision: number;
    onSaved: () => void;
    onReload: () => void;
    onCancel: () => void;
    testRun?: (unsaved: boolean) => React.ReactNode;
}) {
    const saving = useSaveForm({
        initial,
        save: (form: ActionFormState) => actionsApi.save(bot, form.id, bodyOf(form), revision),
        onSaved,
        onCancel,
    });
    const { form, change, mistakes } = saving;

    const places = placesOf(form);
    const loose = mistakes.filter((mistake) => !places.includes(placeOf(mistake)));
    return (
        <ResourceEdit
            {...frame}
            form={{ saving, loose, editing, reloadLabel: "Reload the actions", onReload }}
            after={testRun?.(saving.dirty)}
        >
            <ActionFields form={form} mistakes={mistakes} idLocked={editing} onChange={change} />
        </ResourceEdit>
    );
}

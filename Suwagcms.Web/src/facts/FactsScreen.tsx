import { Alert, Spinner } from "@maniumek/suwfrontkit";
import { Redirect } from "wouter";

import { useResourceEditor } from "@/api/resourceEditor";
import { ResourceEdit } from "@/design/resourceEdit";

import { factsApi } from "./api";
import { emptyForm, formOf } from "./factForm";
import { FactForm } from "./FactForm";
import { FactsView } from "./FactsView";

export function FactsScreen({ bot }: { bot: string }) {
    const editor = useResourceEditor({ bot, api: factsApi, idOf: (fact) => fact.name, usage: "facts" });

    if (editor.redirect !== null) return <Redirect to={editor.redirect} replace />;
    if (editor.failure !== null) return <Alert variant="destructive">{editor.failure}</Alert>;
    if (editor.items === null) return <Spinner label="Loading facts…" size="sm" />;
    if (!editor.isOpen)
        return <FactsView bot={bot} history={editor.listHistory} facts={editor.items} addHref={editor.addHref} hrefOf={editor.hrefOf} />;

    const frame = { showUses: false, noun: "fact", plural: "facts", addTitle: "Add a fact", idWord: "name", ...editor.panels };
    if (!frame.ready || frame.missingId !== null) return <ResourceEdit {...frame}>{null}</ResourceEdit>;
    return (
        <FactForm
            key={editor.item?.name ?? "add"}
            frame={frame}
            bot={bot}
            initial={editor.item === null ? emptyForm() : formOf(editor.item)}
            {...editor.formProps}
        />
    );
}

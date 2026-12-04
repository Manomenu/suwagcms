import { Alert, Spinner } from "@maniumek/suwfrontkit";
import { Redirect } from "wouter";

import { useAvailability } from "@/api/availability";
import { useResourceEditor } from "@/api/resourceEditor";
import { AvailabilityNotice, AvailabilityPanel } from "@/design/availabilityPanel";
import { ResourceEdit } from "@/design/resourceEdit";

import { emptyForm, formOf } from "./actionForm";
import { ActionForm } from "./ActionForm";
import { ActionsView } from "./ActionsView";
import { actionsApi, isCode } from "./api";
import { CodeActionPanel } from "./CodeActionPanel";
import { TestRunPanel } from "./TestRunPanel";

export function ActionsScreen({ bot }: { bot: string }) {
    const availability = useAvailability(bot);
    const editor = useResourceEditor({
        bot,
        api: actionsApi,
        idOf: (action) => action.id,
        usage: "actions",
        onRenamed: availability.reload,
    });

    if (editor.redirect !== null) return <Redirect to={editor.redirect} replace />;
    if (editor.failure !== null) return <Alert variant="destructive">{editor.failure}</Alert>;
    if (editor.items === null) return <Spinner label="Loading actions…" size="sm" />;

    const notice = <AvailabilityNotice delivery={availability.delivery} failure={availability.failure} onSend={availability.send} />;
    if (!editor.isOpen) {
        return (
            <ActionsView
                bot={bot}
                history={editor.listHistory}
                actions={editor.items}
                isOff={(id) => availability.isOff("action", id)}
                notice={notice}
                addHref={editor.addHref}
                hrefOf={editor.hrefOf}
            />
        );
    }

    const action = editor.item;
    const frame = {
        showUses: false,
        noun: "action",
        plural: "actions",
        addTitle: "Add an action",
        ...editor.panels,
        editable: action !== null && !isCode(action),
        notice,
        panel: action !== null && (
            <AvailabilityPanel
                id={action.id}
                off={availability.isOff("action", action.id)}
                delivery={availability.delivery}
                usedBy={editor.panels.usage?.usage?.usedBy ?? null}
                onTurn={(off) => {
                    availability.turn("action", action.id, off);
                }}
            />
        ),
    };
    if (!frame.ready || frame.missingId !== null) return <ResourceEdit {...frame}>{null}</ResourceEdit>;
    if (action !== null && isCode(action)) {
        return (
            <ResourceEdit {...frame}>
                <CodeActionPanel action={action} onClose={editor.close} />
                <TestRunPanel bot={bot} action={action} unsaved={false} />
            </ResourceEdit>
        );
    }
    return (
        <ActionForm
            key={action?.id ?? "add"}
            frame={frame}
            bot={bot}
            initial={action === null ? emptyForm() : formOf(action)}
            {...editor.formProps}
            {...(action === null ? {} : { testRun: (unsaved: boolean) => <TestRunPanel bot={bot} action={action} unsaved={unsaved} /> })}
        />
    );
}

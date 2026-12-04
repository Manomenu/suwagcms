import type { ReactNode } from "react";
import { Anchor, ErrorBoundary as Boundary, ErrorScreen } from "@maniumek/suwfrontkit";
import { useLocation } from "wouter";

export function ErrorBoundary({ children }: { children: ReactNode }) {
    const [pathname] = useLocation();
    return (
        <Boundary
            resetKey={pathname}
            fallback={({ error }) => (
                <ErrorScreen
                    error={error}
                    title="This screen failed to open."
                    actions={
                        <>
                            <Anchor href={window.location.href}>Reload</Anchor>
                            <Anchor href="/bots">← Back to the bots</Anchor>
                        </>
                    }
                />
            )}
        >
            {children}
        </Boundary>
    );
}

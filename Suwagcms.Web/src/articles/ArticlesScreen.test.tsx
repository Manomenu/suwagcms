// @vitest-environment jsdom
import { createQueryClient } from "@maniumek/suwfrontkit/query";
import { QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";

import type { Article } from "./api";
import { ArticlesScreen } from "./ArticlesScreen";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const cennik: Article = {
    id: "cennik",
    knowledgeBase: "oferta",
    language: "pl",
    title: "Cennik",
    content: "Wycena domu: 900 zł",
    llmGuide: "",
    description: "",
    revision: 3,
};

function json(body: unknown): Response {
    return new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } });
}

afterEach(() => {
    document.body.replaceChildren();
    vi.unstubAllGlobals();
});

describe("the article edit screen", () => {
    it("AC-web-shell-19: while the article loads the form is not there and asks for nothing; once it arrives the form asks for its link targets", async () => {
        let arrive: (article: Article) => void = () => undefined;
        const asked: string[] = [];
        vi.stubGlobal(
            "fetch",
            vi.fn((request: Request) => {
                const path = new URL(request.url).pathname;
                asked.push(path);
                if (path === "/api/bots/sklep/articles/cennik")
                    return new Promise<Response>((resolve) => {
                        arrive = (article) => {
                            resolve(json(article));
                        };
                    });
                if (path === "/api/bots/sklep/articles" || path === "/api/bots/sklep/knowledge-bases") return Promise.resolve(json([]));
                return new Promise<Response>(() => undefined);
            }),
        );
        const location = memoryLocation({ path: "/bots/sklep/articles/cennik/edit" });
        const container = document.createElement("div");
        document.body.append(container);
        const root = createRoot(container);

        act(() => {
            root.render(
                <QueryClientProvider client={createQueryClient()}>
                    <Router hook={location.hook} searchHook={location.searchHook}>
                        <ArticlesScreen bot="sklep" />
                    </Router>
                </QueryClientProvider>,
            );
        });
        await vi.waitFor(() => {
            expect(container.textContent).toContain("Back to articles");
        });
        await act(() => Promise.resolve());

        expect(container.querySelector("form")).toBeNull();
        expect(asked).not.toContain("/api/bots/sklep/procedures");

        act(() => {
            arrive(cennik);
        });
        await vi.waitFor(() => {
            expect(container.querySelector("form")).not.toBeNull();
        });
        await act(() => Promise.resolve());

        expect(asked.filter((path) => path === "/api/bots/sklep/procedures")).toHaveLength(1);
        act(() => {
            root.unmount();
        });
    });
});

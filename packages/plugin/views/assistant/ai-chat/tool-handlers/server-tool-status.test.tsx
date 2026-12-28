import { readdirSync } from "fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { App } from "obsidian";
import type { UIMessage } from "ai";
import {
  extractToolInvocationsFromMessage,
  toToolInvocation,
} from "../types/chat-api";
import type ToolInvocationHandlerType from "./tool-invocation-handler";

// The tools the plugin runs are not under test, and some do not load in jest
const PLUGIN_TOOL_HANDLERS = readdirSync(__dirname).filter(
  file => file.endsWith("-handler.tsx") && file !== "tool-invocation-handler.tsx"
);
PLUGIN_TOOL_HANDLERS.forEach(file =>
  jest.doMock(`./${file.replace(".tsx", "")}`, () => ({}))
);
// framer-motion resolves its own copy of React in jest
jest.doMock("framer-motion", () => ({ motion: { div: "div" } }));
const ToolInvocationHandler = (
  jest.requireActual("./tool-invocation-handler") as {
    default: typeof ToolInvocationHandlerType;
  }
).default;

// Shape copied from a saved chat (a real web search run by the server)
const webSearch = (part: object) =>
  toToolInvocation(
    extractToolInvocationsFromMessage({
      id: "m1",
      role: "assistant",
      parts: [
        {
          type: "tool-web_search_preview",
          toolCallId: "ws_1",
          input: {},
          providerExecuted: true,
          ...part,
        },
      ],
    } as unknown as UIMessage)[0]
  );

const render = (toolInvocation: ReturnType<typeof webSearch>) => {
  const addToolResult = jest.fn();
  const html = renderToStaticMarkup(
    <ToolInvocationHandler
      toolInvocation={toolInvocation}
      addToolResult={addToolResult}
      app={{} as App}
      chatStatus="streaming"
    />
  );
  return { html, addToolResult };
};

describe("tools the server runs", () => {
  it("shows what was searched for", () => {
    const { html, addToolResult } = render(
      webSearch({
        state: "output-available",
        output: { action: { type: "search", query: "projector cost" }, sources: [] },
      })
    );
    expect(html).toContain("Web Search");
    expect(html).toContain("Searched the web for &quot;projector cost&quot;");
    expect(html).not.toContain("Unknown tool");
    expect(addToolResult).not.toHaveBeenCalled();
  });

  it("never answers for a search that is still running", () => {
    const { html, addToolResult } = render(webSearch({ state: "input-available" }));
    expect(html).toContain("Searching the web...");
    expect(addToolResult).not.toHaveBeenCalled();
  });

  it("never answers for a server tool it does not know", () => {
    const { html, addToolResult } = render({
      toolCallId: "x1",
      toolName: "code_interpreter",
      args: {},
      providerExecuted: true,
    });
    expect(html).not.toContain("Unknown tool");
    expect(addToolResult).not.toHaveBeenCalled();
  });

  it("still reports an unknown tool the plugin was asked to run", () => {
    const { html, addToolResult } = render({ toolCallId: "u1", toolName: "nope", args: {} });
    expect(html).toContain("Unknown tool: nope");
    expect(addToolResult).toHaveBeenCalledTimes(1);
  });
});

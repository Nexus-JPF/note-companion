import React from "react";
import type { ToolInvocation } from "./types";

const WEB_SEARCH_TOOLS = new Set(["web_search_preview", "web_search"]);

/** Tools the server runs itself. The plugin only shows them; it never sends a result back. */
export const isServerTool = (tool: ToolInvocation) =>
  !!tool.providerExecuted || WEB_SEARCH_TOOLS.has(tool.toolName);

/** One line saying what a server tool did, including the words it searched for. */
export function describeServerTool(tool: ToolInvocation): string {
  const isDone = "result" in tool;
  if (!WEB_SEARCH_TOOLS.has(tool.toolName)) return isDone ? "Done" : "Working...";
  if (!isDone) return "Searching the web...";

  const action = (
    tool.result as
      | { action?: { type?: string; query?: string; url?: string } }
      | null
      | undefined
  )?.action;
  if (action?.query) return `Searched the web for "${action.query}"`;
  if (action?.url) return `Read ${action.url}`;
  return "Searched the web";
}

export function ServerToolStatus({
  toolInvocation,
}: {
  toolInvocation: ToolInvocation;
}) {
  return (
    <div className="text-sm text-[--text-muted] break-words">
      {describeServerTool(toolInvocation)}
    </div>
  );
}

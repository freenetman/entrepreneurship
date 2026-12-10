'use client';

import { useEffect } from 'react';
import { courseResources, courseResourcesTool } from '@/lib/agent-resources';

type ToolDefinition = typeof courseResourcesTool & {
  inputSchema: { type: 'object'; properties: Record<string, never> };
  annotations: { readOnlyHint: true };
  execute: () => { content: { type: 'text'; text: string }[] };
};

type ModelContext = {
  registerTool(tool: ToolDefinition, options?: { signal: AbortSignal }): Promise<void> | void;
  unregisterTool?(name: string): void;
};

export function WebMcp({ origin }: { origin: string }) {
  useEffect(() => {
    const current = (document as Document & { modelContext?: ModelContext }).modelContext;
    const context = current ?? (navigator as Navigator & { modelContext?: ModelContext }).modelContext;
    if (typeof context?.registerTool !== 'function') return;

    const controller = new AbortController();
    const tool: ToolDefinition = {
      ...courseResourcesTool,
      inputSchema: { type: 'object', properties: {} },
      annotations: { readOnlyHint: true },
      execute: () => ({
        content: [{ type: 'text', text: JSON.stringify(courseResources(origin)) }],
      }),
    };

    async function register() {
      try {
        if (current) await context?.registerTool(tool, { signal: controller.signal });
        else await context?.registerTool(tool);
      } catch (error) {
        if (!controller.signal.aborted) console.warn('WebMCP tool registration failed', error);
      }
    }

    void register();
    return () => {
      controller.abort();
      if (!current) context.unregisterTool?.(tool.name);
    };
  }, [origin]);

  return null;
}

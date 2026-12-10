import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { courseResources, courseResourcesTool } from '@/lib/agent-resources';
import { mcpCapabilities, mcpServerInfo } from '@/lib/mcp-server-info';
import { getSiteOrigin } from '@/lib/site-origin';

export async function POST(request: Request) {
  const siteOrigin = getSiteOrigin();
  const origin = request.headers.get('Origin');
  if (origin && origin !== siteOrigin) {
    return Response.json({
      jsonrpc: '2.0',
      error: { code: -32000, message: 'Origin not allowed' },
      id: null,
    }, { status: 403 });
  }

  const server = new McpServer(mcpServerInfo, { capabilities: mcpCapabilities });
  server.registerTool(courseResourcesTool.name, {
    description: courseResourcesTool.description,
    inputSchema: {},
    annotations: { readOnlyHint: true },
  }, () => ({
    content: [{ type: 'text', text: JSON.stringify(courseResources(siteOrigin)) }],
  }));

  const transport = new WebStandardStreamableHTTPServerTransport({ enableJsonResponse: true });
  try {
    await server.connect(transport);
    return await transport.handleRequest(request);
  } finally {
    await server.close();
  }
}

export function GET() {
  return new Response(null, { status: 405, headers: { Allow: 'POST' } });
}

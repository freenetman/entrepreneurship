import { LATEST_PROTOCOL_VERSION } from '@modelcontextprotocol/sdk/types.js';
import { mcpCapabilities, mcpServerInfo } from '@/lib/mcp-server-info';
import { SITE_DESCRIPTION } from '@/lib/site-identity';
import { getSiteOrigin } from '@/lib/site-origin';

export const dynamic = 'force-static';

export function GET() {
  const origin = getSiteOrigin();
  return Response.json({
    version: '1.0',
    protocolVersion: LATEST_PROTOCOL_VERSION,
    serverInfo: mcpServerInfo,
    description: SITE_DESCRIPTION,
    documentationUrl: origin + '/llms.txt',
    transport: { type: 'streamable-http', endpoint: origin + '/mcp' },
    capabilities: mcpCapabilities,
  }, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}

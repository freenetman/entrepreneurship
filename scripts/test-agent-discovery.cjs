const assert = require('node:assert/strict');
const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StreamableHTTPClientTransport } = require('@modelcontextprotocol/sdk/client/streamableHttp.js');

async function testAgentDiscovery({ base, siteOrigin, home, secureHome, browser }) {
  for (const href of ['/about', '/contact', '/terms', 'mailto:salam@iran-karafarin.com']) {
    assert.ok(home.querySelector(`a[href="${href}"]`), `Missing homepage link ${href}`);
  }
  const schema = home.querySelectorAll('script[type="application/ld+json"]').map(node => JSON.parse(node.rawText));
  const organization = schema.find(node => node['@type'] === 'Organization');
  assert.equal(organization.email, 'salam@iran-karafarin.com');
  assert.ok(organization.sameAs.includes('https://github.com/freenetman/entrepreneurship'));
  assert.equal(schema.find(node => node['@type'] === 'Course').hasPart.length, 16);

  const get = (path, options) => fetch(new URL(path, base), options);
  assert.match(secureHome.headers.get('link') ?? '', /<\/llms\.txt>/);
  assert.match(secureHome.headers.get('cache-control') ?? '', /\bno-store\b/i);
  assert.match(secureHome.headers.get('vary') ?? '', /\bRSC\b/i);
  const markdown = await get('/', { headers: { Accept: 'text/markdown' }, redirect: 'manual' });
  assert.equal(markdown.status, 200);
  assert.match(markdown.headers.get('content-type'), /^text\/markdown\b/);
  assert.match(markdown.headers.get('vary') ?? '', /\bAccept\b/i);
  assert.match(markdown.headers.get('link') ?? '', /<\/llms\.txt>/);
  const markdownText = await markdown.text();
  assert.ok(markdownText.startsWith('# دانشی برای ساختن'));
  assert.ok(markdownText.includes(siteOrigin + '/course/chapter-16'));
  const alternate = await get('/index.md');
  assert.equal(await alternate.text(), markdownText);
  const excluded = await get('/', { headers: { Accept: 'text/markdown;q=0, text/html' } });
  assert.match(excluded.headers.get('content-type'), /^text\/html\b/);

  const llms = await get('/llms.txt');
  assert.equal(llms.status, 200);
  assert.match(llms.headers.get('content-type'), /^text\/plain\b/);
  assert.match(await llms.text(), /^# دانشی برای ساختن[^\n]*\n\n> /);

  const cardResponse = await get('/.well-known/mcp/server-card.json');
  assert.equal(cardResponse.status, 200);
  assert.match(cardResponse.headers.get('content-type'), /^application\/json\b/);
  const card = await cardResponse.json();
  assert.deepEqual(card.transport, { type: 'streamable-http', endpoint: siteOrigin + '/mcp' });
  const client = new Client({ name: 'entrepreneurship-regression', version: '1.0.0' });
  let resources;
  try {
    await client.connect(new StreamableHTTPClientTransport(new URL('/mcp', base)));
    assert.deepEqual(client.getServerVersion(), card.serverInfo);
    assert.deepEqual(client.getServerCapabilities(), card.capabilities);
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map(tool => tool.name), ['list_course_resources']);
    assert.equal(tools[0].annotations.readOnlyHint, true);
    const result = await client.callTool({ name: tools[0].name, arguments: {} });
    resources = JSON.parse(result.content[0].text);
    assert.ok(resources.some(resource => resource.url === siteOrigin + '/workbook'));
    assert.ok(resources.some(resource=>resource.url===siteOrigin+'/hamrah#advanced-request'));
    assert.ok(resources.some(resource=>resource.url===siteOrigin+'/downloads/hamrah-resources/personal/index.md'));
    assert.ok(!resources.some(resource=>/\/downloads\/hamrah-advanced\.zip|\/hamrah-resources\/advanced\//.test(resource.url)));
    for (const mode of ['personal','advanced']) {
      const response=await get('/downloads/hamrah-resources/'+mode+'/index.md');
      assert.equal(response.status,200);
      assert.match(await response.text(), /SKILL\.md/);
    }
  } finally {
    await client.close();
  }

  for (const property of ['document', 'navigator']) {
    const context = await browser.newContext({ serviceWorkers: 'block' });
    try {
      await context.addInitScript(property => {
        Object.defineProperty(globalThis[property], 'modelContext', {
          value: { registerTool(tool) { window.testWebMcpTool = tool; } },
        });
        if (property === 'navigator') {
          Object.defineProperty(document, 'modelContext', { value: undefined });
        }
      }, property);
      const page = await context.newPage();
      await page.goto(base);
      await page.waitForFunction(() => window.testWebMcpTool?.name === 'list_course_resources');
      const result = await page.evaluate(() => JSON.parse(window.testWebMcpTool.execute({}).content[0].text));
      assert.deepEqual(result, resources);
    } finally {
      await context.close();
    }
  }
  console.log('PASS homepage contact and structured data, Markdown negotiation, agent index, MCP discovery and both WebMCP registration paths');
}

module.exports = { testAgentDiscovery };

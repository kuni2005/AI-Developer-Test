import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
// Extracts the Google Doc ID from common URL formats:
// https://docs.google.com/document/d/<ID>/edit
// https://docs.google.com/document/d/<ID>/
// https://docs.google.com/document/d/<ID>
function extractDocId(url) {
    try {
        const parsed = new URL(url);
        if (!parsed.hostname.endsWith('google.com'))
            return null;
        const match = parsed.pathname.match(/\/document\/d\/([a-zA-Z0-9_-]+)/);
        return match ? match[1] : null;
    }
    catch {
        return null;
    }
}
async function fetchGoogleDoc(url) {
    const docId = extractDocId(url);
    if (!docId) {
        return { ok: false, error: `Malformed Google Doc URL: "${url}". Expected format: https://docs.google.com/document/d/<ID>/edit` };
    }
    const exportUrl = `https://docs.google.com/document/d/${docId}/export?format=txt`;
    let response;
    try {
        response = await fetch(exportUrl, {
            redirect: 'follow',
            headers: { 'User-Agent': 'mcp-google-docs/1.0' },
        });
    }
    catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return { ok: false, error: `Network error fetching document: ${message}` };
    }
    if (response.status === 404) {
        return { ok: false, error: `Document not found (404). Check that the document ID is correct: ${docId}` };
    }
    if (response.status === 403) {
        return { ok: false, error: `Access denied (403). The document must be shared as "Anyone with the link can view".` };
    }
    if (!response.ok) {
        return { ok: false, error: `Unexpected HTTP ${response.status} from Google Docs export API.` };
    }
    const data = await response.text();
    return { ok: true, data };
}
const server = new McpServer({
    name: 'mcp-google-docs',
    version: '1.0.0',
});
server.registerTool('get_google_doc', {
    description: 'Fetches the plain-text content of a publicly shared Google Doc using its export URL. The document must be shared as "Anyone with the link can view".',
    inputSchema: z.object({
        url: z.string().describe('Full Google Doc URL, e.g. https://docs.google.com/document/d/<ID>/edit'),
    }),
}, async ({ url }) => {
    const result = await fetchGoogleDoc(url);
    return {
        content: [{ type: 'text', text: JSON.stringify(result) }],
    };
});
const transport = new StdioServerTransport();
await server.connect(transport);

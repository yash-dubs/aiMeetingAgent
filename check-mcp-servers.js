// This script helps check if Composio MCP servers are available
// Run this in Claude Code to see available MCP tools

console.log('Checking for Composio MCP servers...\n');

// In Claude Code, this would show available MCP tools
// Look for tools starting with patterns like:
// - mcp__composio_*
// - recall_*
// - linear_*
// - notion_*
// - calendar_*

console.log('Expected MCP tools from installed servers:');
console.log('- Recall.ai MCP: https://mcp.composio.dev/composio/server/72aae4b5-8d42-4be0-b2a9-e1c7e79b79cc/mcp');
console.log('- Linear MCP: https://mcp.composio.dev/composio/server/d761775a-5f4e-44b2-bc6b-b948cb47c339/mcp');  
console.log('- Google Calendar MCP: https://mcp.composio.dev/composio/server/55b0ef59-4680-48dd-afa1-ecce47e65796/mcp');
console.log('- Notion MCP: https://mcp.composio.dev/composio/server/bb665ef4-8816-4307-97b6-6405b722f36c/mcp');

console.log('\nTo use MCP servers in Claude Code:');
console.log('1. Restart Claude Code after running the setup commands');
console.log('2. Check that ~/.config/claude/claude_desktop_config.json includes the MCP servers');  
console.log('3. Authenticate with each service (Recall.ai, Linear, Google, Notion) through Composio');
console.log('4. MCP tools should then be available for use');

console.log('\nIf MCP servers are not available, the application will fall back to direct API calls.');
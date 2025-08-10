#!/usr/bin/env node

/**
 * MCP Authentication Helper
 * 
 * This script helps authenticate with Composio MCP servers.
 * Run this to trigger OAuth flows for each service.
 */

console.log('🔐 MCP Authentication Helper');
console.log('===============================\n');

console.log('Your MCP servers are configured but need authentication.');
console.log('Here\'s how to authenticate each service:\n');

console.log('1. **Restart Claude Code** (if you haven\'t already)');
console.log('   - Close and reopen Claude Code');
console.log('   - The MCP servers should now be loaded\n');

console.log('2. **Trigger Authentication** in Claude Code:');
console.log('   Try using each service by asking Claude Code to:');
console.log('   - "Connect to Linear and create a test issue"');
console.log('   - "Connect to Notion and create a test page"'); 
console.log('   - "Connect to Google Calendar and list my events"');
console.log('   - "Connect to Recall.ai and list my meetings"\n');

console.log('3. **Follow OAuth Links**:');
console.log('   - Claude Code will provide OAuth URLs');
console.log('   - Open each URL in your browser');
console.log('   - Complete the authorization flow');
console.log('   - Return to Claude Code\n');

console.log('4. **Verify Connection**:');
console.log('   - Ask Claude Code to list available MCP tools');
console.log('   - Should see tools like "mcp__composio_linear_create_issue"\n');

console.log('5. **Test Your System**:');
console.log('   - Run: node test-meeting.js');
console.log('   - Should now use MCP tools instead of API clients\n');

console.log('📋 Current MCP Server Status:');
console.log('============================');

import { execSync } from 'child_process';

try {
  const status = execSync('claude mcp list', { encoding: 'utf8' });
  console.log(status);
} catch (error) {
  console.log('❌ Unable to check MCP server status');
  console.log('💡 Make sure you\'re running this in the project directory');
}

console.log('\n🚀 Next Steps:');
console.log('- Restart Claude Code to load MCP servers');
console.log('- Ask Claude Code to connect to each service');
console.log('- Complete OAuth flows in your browser');
console.log('- Run test-meeting.js to verify everything works');
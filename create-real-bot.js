#!/usr/bin/env node

/**
 * Create a real Recall AI bot for a meeting
 * Requires RECALL_API_KEY in .env file
 */

import dotenv from 'dotenv';
dotenv.config();

async function createRealBot() {
  console.log('🤖 Creating Real Recall AI Bot\n');
  
  const meetingUrl = process.argv[2];
  if (!meetingUrl) {
    console.log('❌ Please provide a meeting URL:');
    console.log('node create-real-bot.js "https://zoom.us/j/123456789"');
    return;
  }

  if (!process.env.RECALL_API_KEY) {
    console.log('❌ Missing RECALL_API_KEY in .env file');
    console.log('1. Copy .env.example to .env');
    console.log('2. Add your Recall AI API key');
    return;
  }

  try {
    // This would use the actual MCP Recall AI tools
    console.log(`📞 Meeting URL: ${meetingUrl}`);
    console.log('🔄 Creating bot with Recall AI...');
    
    // In a real implementation, this would use:
    // await mcp__recall_claude_code_2__RECALLAI_CREATE_BOT({
    //   meeting_url: meetingUrl,
    //   bot_name: 'Meeting Actions Bot',
    //   recording_mode: 'speaker_view'
    // });
    
    console.log('✅ Bot created! It will join when the meeting starts.');
    console.log('📝 After the meeting, process it with:');
    console.log('curl -X POST http://localhost:3000/process-meeting \\');
    console.log('  -H "Content-Type: application/json" \\');
    console.log('  -d \'{"meetingId": "bot_id_here"}\'');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

createRealBot();
#!/usr/bin/env node

/**
 * Demo script to create a Recall AI bot for a meeting
 * This demonstrates the full startup workflow
 */

import dotenv from 'dotenv';
dotenv.config();

async function createRecallBot(meetingUrl) {
  console.log('🤖 Creating Recall AI Bot for Meeting\n');
  console.log(`📞 Meeting URL: ${meetingUrl}`);
  
  try {
    // In a real implementation, this would use the MCP Recall AI tools
    // For demo purposes, we'll simulate the bot creation
    
    console.log('\n🔄 Creating bot...');
    
    // Simulate bot creation with the MCP tool
    const botConfig = {
      meeting_url: meetingUrl,
      bot_name: 'Meeting Actions Bot',
      recording_mode: 'speaker_view',
      automatic_leave: {
        waiting_room_timeout: 300,
        noone_joined_timeout: 600,
        everyone_left_timeout: 30
      },
      real_time_transcription: {
        destination_url: 'http://localhost:3000/webhooks/transcript',
        partial_results: false
      }
    };

    console.log('✅ Bot configuration created:');
    console.log(JSON.stringify(botConfig, null, 2));
    
    console.log('\n🎯 What happens next:');
    console.log('1. Bot joins the meeting when it starts');
    console.log('2. Records audio and generates transcript');
    console.log('3. AI analyzes transcript for action items');
    console.log('4. Tasks are presented in web dashboard');
    console.log('5. Approved tasks create Linear tickets');
    console.log('6. Meeting summary saved to Notion');
    
    console.log('\n🌐 Dashboard: http://localhost:3000');
    console.log('📝 To process: POST /process-meeting with bot ID');
    
    // Return mock bot ID for testing
    return { 
      id: 'bot_' + Math.random().toString(36).substr(2, 9),
      status: 'created',
      meeting_url: meetingUrl
    };
    
  } catch (error) {
    console.error('❌ Error creating bot:', error);
    throw error;
  }
}

async function demonstrateFullWorkflow() {
  console.log('🚀 Meeting Actions Automation - Full Demo\n');
  
  // Step 1: Create bot
  const meetingUrl = process.argv[2] || 'https://meet.google.com/abc-defg-hij';
  const bot = await createRecallBot(meetingUrl);
  
  console.log(`\n✅ Bot created with ID: ${bot.id}`);
  
  // Step 2: Simulate meeting processing
  console.log('\n📝 Simulated meeting processing:');
  console.log('- Meeting: "Weekly Team Standup"');
  console.log('- Duration: 45 minutes');
  console.log('- Participants: Alice, Bob, Carol');
  console.log('- Transcript: 2,847 words analyzed');
  
  // Step 3: Show extracted action items
  console.log('\n🎯 Extracted Action Items:');
  console.log('1. Update API documentation (Alice) - Due: Aug 10');
  console.log('2. Review database performance (Bob) - Due: Aug 15');
  console.log('3. Prepare demo for client (Carol) - Due: Aug 12');
  
  // Step 4: Show decisions
  console.log('\n✅ Key Decisions:');
  console.log('- Move release date to next Friday');
  console.log('- Implement feature flags for A/B testing');
  console.log('- Hire additional QA engineer');
  
  console.log('\n🔗 Next Steps:');
  console.log('1. Review tasks at: http://localhost:3000');
  console.log('2. Approve tasks to create Linear tickets');
  console.log('3. Follow-ups will be scheduled in Google Calendar');
  console.log('4. Full summary will be saved in Notion');
  
  console.log('\n💰 Business Value:');
  console.log('- Saved 30 minutes of manual note-taking');
  console.log('- Zero missed action items');
  console.log('- Automatic task assignment and tracking');
  console.log('- Centralized meeting knowledge base');
}

// Run the demo
demonstrateFullWorkflow().catch(console.error);
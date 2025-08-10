import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { MeetingProcessor } from './processors/meetingProcessor.js';
import { webhookRouter } from './routes/webhooks.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../public')));

app.use('/webhooks', webhookRouter);

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// In-memory storage for demo purposes (in production, use a database)
let activeBots = new Map(); // Track active bots and their status
let processedMeetings = [
  {
    id: 'demo_meeting_001',
    title: 'Product Planning Meeting',
    date: '2024-08-03',
    attendees: ['Sarah Chen', 'Mike Johnson', 'Emily Davis', 'John Smith'],
    summary: 'Team discussed Q4 planning, API redesign progress, and upcoming deadlines. Key decisions made regarding analytics prioritization and release timeline adjustments.',
    decisions: [
      'Prioritize analytics widgets over notification system',
      'Push release date back to allow more buffer time',
      'Implement feature flags for gradual rollouts'
    ],
    actionItems: [
      {
        id: 'action_001',
        title: 'Complete API documentation',
        description: 'Finish documenting the new REST endpoints and prepare for frontend integration testing',
        owner: 'Mike Johnson',
        dueDate: '2024-08-09',
        priority: 'high'
      },
      {
        id: 'action_002', 
        title: 'Frontend integration testing',
        description: 'Help Mike with testing the new API endpoints integration',
        owner: 'Emily Davis',
        dueDate: '2024-08-12',
        priority: 'high'
      },
      {
        id: 'action_003',
        title: 'Database performance review',
        description: 'Review database schema changes and optimize slow queries',
        owner: 'John Smith', 
        dueDate: '2024-08-08',
        priority: 'medium'
      },
      {
        id: 'action_004',
        title: 'Update project timeline',
        description: 'Adjust project timeline to reflect new release date and priorities',
        owner: 'Emily Davis',
        dueDate: '2024-08-06',
        priority: 'medium'
      }
    ],
    followUps: [
      {
        id: 'followup_001',
        title: 'Q4 Progress Review Meeting',
        description: 'Review progress on action items and discuss any blockers',
        date: '2024-08-10',
        attendees: ['Sarah Chen', 'Mike Johnson', 'Emily Davis', 'John Smith']
      }
    ]
  }
];

// Background processing function
async function processCompletedMeeting(botId) {
  try {
    console.log(`🏁 PROCESSING COMPLETED MEETING: ${botId}`);
    
    // Update bot status to show we're processing
    if (activeBots.has(botId)) {
      const bot = activeBots.get(botId);
      bot.processing_status = 'processing';
      bot.processing_started_at = new Date().toISOString();
      activeBots.set(botId, bot);
      console.log(`🔄 Updated bot ${botId} status to processing`);
    }
    
    // Process the meeting using MeetingProcessor
    console.log('🔄 Creating meeting processor...');
    const processor = new MeetingProcessor();
    
    console.log('🧠 Processing meeting transcript with AI...');
    const result = await processor.processMeeting(botId, 'recall');
    
    console.log('📊 Processing Result:', JSON.stringify(result, null, 2));
    
    // Add to our in-memory storage
    if (result.status === 'completed') {
      processedMeetings.push(result.proposal);
      console.log('✅ MEETING PROCESSED AND ADDED TO DASHBOARD');
      console.log(`📈 Total processed meetings: ${processedMeetings.length}`);
      
      // Update bot status to ready
      if (activeBots.has(botId)) {
        const bot = activeBots.get(botId);
        bot.processing_status = 'ready';
        bot.processed_at = new Date().toISOString();
        activeBots.set(botId, bot);
        console.log(`🎯 Bot ${botId} status updated to READY`);
      }
    } else {
      console.log('⚠️  Meeting processing incomplete:', result.status);
      
      // Update bot to show processing failed
      if (activeBots.has(botId)) {
        const bot = activeBots.get(botId);
        bot.processing_status = 'failed';
        bot.processing_error = result.error || 'Processing incomplete';
        activeBots.set(botId, bot);
        console.log(`❌ Bot ${botId} processing FAILED`);
      }
    }
  } catch (processingError) {
    console.error('❌ MEETING PROCESSING ERROR:', processingError);
    console.error('❌ Processing Error Stack:', processingError.stack);
    
    // Update bot to show processing failed
    if (activeBots.has(botId)) {
      const bot = activeBots.get(botId);
      bot.processing_status = 'failed';
      bot.processing_error = processingError.message;
      activeBots.set(botId, bot);
      console.log(`❌ Bot ${botId} processing FAILED with error`);
    }
  }
}

// API Routes
app.get('/api/meetings', async (req, res) => {
  try {
    res.json(processedMeetings);
  } catch (error) {
    console.error('Error fetching meetings:', error);
    res.status(500).json({ error: 'Failed to fetch meetings' });
  }
});

app.get('/api/bots', async (req, res) => {
  try {
    const bots = Array.from(activeBots.values());
    console.log(`📊 Returning ${bots.length} active bots`);
    
    // Auto-update status for each bot by polling Recall API
    const updatedBots = [];
    for (const bot of bots) {
      try {
        console.log(`🔍 Polling status for bot ${bot.id}...`);
        
        const response = await fetch(`https://us-west-2.recall.ai/api/v1/bot/${bot.id}`, {
          headers: {
            'Authorization': `Token ${process.env.RECALL_API_KEY}`
          }
        });

        if (response.ok) {
          const botData = await response.json();
          console.log(`📊 Bot ${bot.id} API response:`, {
            status_changes: botData.status_changes?.length || 0,
            latest_status: botData.status_changes?.slice(-1)[0]?.code || 'none'
          });

          // Update bot status based on API response
          let currentStatus = 'waiting_to_join';
          let processingStatus = 'pending';
          let shouldTriggerProcessing = false;
          
          if (botData.status_changes && botData.status_changes.length > 0) {
            const latestStatus = botData.status_changes[botData.status_changes.length - 1];
            console.log(`🔄 Latest status for bot ${bot.id}:`, latestStatus);
            
            switch (latestStatus.code) {
              case 'bot_joined':
                currentStatus = 'in_meeting';
                console.log(`✅ Bot ${bot.id} has JOINED the meeting!`);
                break;
              case 'recording_started':
              case 'in_call_recording':
                currentStatus = 'recording';
                console.log(`🔴 Bot ${bot.id} started RECORDING!`);
                break;
              case 'in_waiting_room':
                currentStatus = 'in_waiting_room';
                console.log(`⏳ Bot ${bot.id} is in WAITING ROOM`);
                break;
              case 'bot_left':
              case 'recording_stopped':
              case 'call_ended':
              case 'done':
                currentStatus = 'completed';
                processingStatus = 'processing';
                console.log(`🏁 Bot ${bot.id} meeting COMPLETED!`);
                
                // Check if we need to trigger processing
                if (bot.status !== 'completed' && !processedMeetings.some(m => m.meetingId === bot.id)) {
                  shouldTriggerProcessing = true;
                  console.log(`🚀 Bot ${bot.id} needs processing - triggering automatic extraction`);
                }
                break;
              default:
                currentStatus = latestStatus.code;
                console.log(`📝 Bot ${bot.id} status: ${latestStatus.code}`);
            }
          }

          // Check if we have processed this meeting
          if (processedMeetings.some(m => m.meetingId === bot.id)) {
            processingStatus = 'ready';
            currentStatus = 'completed';
            console.log(`🎯 Bot ${bot.id} takeaways are READY!`);
          }

          bot.status = currentStatus;
          bot.processing_status = processingStatus;
          bot.last_updated = new Date().toISOString();
          bot.status_changes = botData.status_changes || [];
          
          activeBots.set(bot.id, bot);
          updatedBots.push(bot);
          
          // Trigger automatic processing if meeting just completed
          if (shouldTriggerProcessing) {
            console.log(`🧠 AUTOMATIC PROCESSING: Starting AI extraction for bot ${bot.id}`);
            
            // Don't await - process in background
            processCompletedMeeting(bot.id).catch(error => {
              console.error(`❌ Background processing failed for bot ${bot.id}:`, error);
            });
          }
        } else {
          console.error(`❌ Failed to get status for bot ${bot.id}: ${response.status}`);
          updatedBots.push(bot);
        }
      } catch (error) {
        console.error(`❌ Error polling bot ${bot.id}:`, error);
        updatedBots.push(bot);
      }
    }
    
    res.json(updatedBots);
  } catch (error) {
    console.error('Error fetching bots:', error);
    res.status(500).json({ error: 'Failed to fetch bots' });
  }
});

app.get('/api/bots/:botId/status', async (req, res) => {
  try {
    const { botId } = req.params;
    console.log(`🔍 Checking status for bot: ${botId}`);
    
    // Get real-time status from Recall API
    const response = await fetch(`https://us-west-2.recall.ai/api/v1/bot/${botId}`, {
      headers: {
        'Authorization': `Token ${process.env.RECALL_API_KEY}`
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to get bot status: ${response.status}`);
    }

    const botData = await response.json();
    console.log(`📊 Bot ${botId} status from API:`, botData.status_changes?.slice(-1));

    // Update our local tracking
    if (activeBots.has(botId)) {
      const bot = activeBots.get(botId);
      
      // Determine current status from Recall API
      let currentStatus = 'waiting_to_join';
      let processingStatus = 'pending';
      
      if (botData.status_changes && botData.status_changes.length > 0) {
        const latestStatus = botData.status_changes[botData.status_changes.length - 1];
        
        switch (latestStatus.code) {
          case 'bot_joined':
            currentStatus = 'in_meeting';
            break;
          case 'recording_started':
            currentStatus = 'recording';
            break;
          case 'bot_left':
            currentStatus = 'completed';
            processingStatus = 'processing';
            break;
          case 'recording_stopped':
            currentStatus = 'completed';
            processingStatus = 'processing';
            break;
          default:
            currentStatus = latestStatus.code;
        }
      }

      // Check if we have processed this meeting
      if (processedMeetings.some(m => m.meetingId === botId)) {
        processingStatus = 'ready';
        currentStatus = 'completed';
      }

      bot.status = currentStatus;
      bot.processing_status = processingStatus;
      bot.last_updated = new Date().toISOString();
      bot.status_changes = botData.status_changes || [];
      
      activeBots.set(botId, bot);
    }

    res.json({
      bot_id: botId,
      status: activeBots.get(botId)?.status || 'unknown',
      processing_status: activeBots.get(botId)?.processing_status || 'unknown',
      raw_data: botData
    });

  } catch (error) {
    console.error('Error getting bot status:', error);
    res.status(500).json({ error: 'Failed to get bot status' });
  }
});

app.post('/api/create-bot', async (req, res) => {
  try {
    const { meeting_url } = req.body;
    
    if (!meeting_url) {
      console.error('❌ CREATE BOT ERROR: No meeting URL provided');
      return res.status(400).json({ error: 'meeting_url is required' });
    }

    console.log(`🤖 STARTING BOT CREATION for: ${meeting_url}`);
    console.log(`🔑 Using Recall API Key: ${process.env.RECALL_API_KEY ? 'SET' : 'MISSING'}`);
    
    try {
      console.log('🔗 Making direct API call to Recall AI...');
      
      // Make direct API call to Recall AI
      const response = await fetch('https://us-west-2.recall.ai/api/v1/bot', {
        method: 'POST',
        headers: {
          'Authorization': `Token ${process.env.RECALL_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          meeting_url: meeting_url,
          bot_name: 'Meeting Actions Bot'
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Recall AI API Error Response:', errorText);
        throw new Error(`Recall AI API error: ${response.status} - ${errorText}`);
      }

      const bot = await response.json();

      console.log('✅ REAL BOT CREATED SUCCESSFULLY!');
      console.log('📋 Bot Details:', JSON.stringify(bot, null, 2));

      // Track the bot status
      activeBots.set(bot.id, {
        id: bot.id,
        meeting_url: meeting_url,
        meeting_id: bot.meeting_url?.meeting_id || 'unknown',
        platform: bot.meeting_url?.platform || 'unknown',
        bot_name: bot.bot_name,
        status: 'waiting_to_join',
        created_at: new Date().toISOString(),
        join_at: bot.join_at,
        processing_status: 'pending'
      });

      console.log(`📊 Active bots count: ${activeBots.size}`);

      res.json({
        success: true,
        bot_id: bot.id,
        meeting_url: meeting_url,
        status: 'created',
        message: 'Real Recall AI bot created! It will join when the meeting starts.',
        bot_details: bot
      });

    } catch (mcpError) {
      console.error('❌ MCP TOOL ERROR:', mcpError);
      console.error('❌ Error Type:', mcpError.constructor.name);
      console.error('❌ Error Message:', mcpError.message);
      console.error('❌ Error Stack:', mcpError.stack);
      
      console.log('🔄 FALLING BACK to demo mode...');
      
      // Fallback: simulate bot creation for demo
      const botId = 'demo_bot_' + Date.now();
      console.log('⚠️  DEMO MODE ACTIVE - Bot ID:', botId);
      
      res.json({
        success: true,
        bot_id: botId,
        meeting_url: meeting_url,
        status: 'demo',
        message: 'Demo bot created (real MCP tool failed)',
        error_details: {
          mcp_error: mcpError.message,
          fallback_used: true
        }
      });
    }

  } catch (error) {
    console.error('❌ CRITICAL CREATE BOT ERROR:', error);
    console.error('❌ Error Type:', error.constructor.name);
    console.error('❌ Error Stack:', error.stack);
    res.status(500).json({ 
      error: 'Failed to create bot',
      details: error.message
    });
  }
});

app.post('/webhooks/transcript', async (req, res) => {
  try {
    const { bot_id, transcript, status } = req.body;
    
    console.log(`📝 WEBHOOK RECEIVED for bot ${bot_id}`);
    console.log(`📊 Status: ${status}`);
    console.log(`📄 Transcript preview:`, transcript?.substring(0, 100) + '...');
    console.log(`📋 Full webhook payload:`, JSON.stringify(req.body, null, 2));
    
    // Update bot status
    if (activeBots.has(bot_id)) {
      const bot = activeBots.get(bot_id);
      bot.last_webhook = new Date().toISOString();
      
      if (status === 'recording') {
        bot.status = 'recording';
        bot.processing_status = 'pending';
      } else if (status === 'completed') {
        bot.status = 'completed';
        bot.processing_status = 'processing';
      }
      
      activeBots.set(bot_id, bot);
      console.log(`🔄 Updated bot ${bot_id} status to: ${bot.status}`);
    }
    
    if (status === 'completed') {
      console.log('🏁 MEETING ENDED - Starting automatic processing...');
      
      try {
        // Process the meeting automatically
        console.log('🔄 Creating meeting processor...');
        const processor = new MeetingProcessor();
        
        console.log('🧠 Processing meeting transcript with AI...');
        const result = await processor.processMeeting(bot_id, 'recall');
        
        console.log('📊 Processing Result:', JSON.stringify(result, null, 2));
        
        // Add to our in-memory storage
        if (result.status === 'completed') {
          processedMeetings.push(result.proposal);
          console.log('✅ MEETING PROCESSED AND ADDED TO DASHBOARD');
          console.log(`📈 Total processed meetings: ${processedMeetings.length}`);
          
          // Update bot status to ready
          if (activeBots.has(bot_id)) {
            const bot = activeBots.get(bot_id);
            bot.processing_status = 'ready';
            bot.processed_at = new Date().toISOString();
            activeBots.set(bot_id, bot);
            console.log(`🎯 Bot ${bot_id} status updated to READY`);
          }
        } else {
          console.log('⚠️  Meeting processing incomplete:', result.status);
        }
      } catch (processingError) {
        console.error('❌ MEETING PROCESSING ERROR:', processingError);
        console.error('❌ Processing Error Stack:', processingError.stack);
      }
    } else {
      console.log(`🔄 Meeting status update: ${status} - waiting for completion`);
    }
    
    res.json({ success: true, received_at: new Date().toISOString() });
  } catch (error) {
    console.error('❌ WEBHOOK PROCESSING ERROR:', error);
    console.error('❌ Webhook Error Stack:', error.stack);
    res.status(500).json({ 
      error: 'Failed to process transcript webhook',
      details: error.message
    });
  }
});

app.post('/api/create-tasks', async (req, res) => {
  try {
    const { actions } = req.body;
    
    if (!actions || !Array.isArray(actions)) {
      return res.status(400).json({ error: 'actions array is required' });
    }

    const processor = new MeetingProcessor();
    const results = { linearTickets: [], calendarEvents: [], notionPage: null };

    // Create Linear tickets for each action
    for (const action of actions) {
      try {
        const ticket = await processor.createLinearIssue(action);
        results.linearTickets.push(ticket);
      } catch (error) {
        console.error(`Failed to create Linear ticket for ${action.title}:`, error);
      }
    }

    res.json({
      success: true,
      results: {
        created: results.linearTickets.length,
        tickets: results.linearTickets
      }
    });
  } catch (error) {
    console.error('Error creating tasks:', error);
    res.status(500).json({ error: 'Failed to create tasks' });
  }
});

app.post('/process-meeting', async (req, res) => {
  try {
    const { meetingId, source = 'recall' } = req.body;
    
    if (!meetingId) {
      return res.status(400).json({ error: 'meetingId is required' });
    }

    const processor = new MeetingProcessor();
    const result = await processor.processMeeting(meetingId, source);
    
    res.json(result);
  } catch (error) {
    console.error('Error processing meeting:', error);
    res.status(500).json({ error: 'Failed to process meeting' });
  }
});

app.listen(port, () => {
  console.log(`Meeting Actions Automation server running on port ${port}`);
  console.log(`Health check: http://localhost:${port}/health`);
});
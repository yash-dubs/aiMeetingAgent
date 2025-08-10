#!/usr/bin/env node

/**
 * Simulate a meeting processing to test the UI
 * This populates the dashboard with sample data
 */

import axios from 'axios';

const BASE_URL = 'http://localhost:3000';

// Mock meeting data
const mockMeeting = {
  id: 'meeting_demo_001',
  title: 'Product Planning Meeting',
  date: '2024-08-03',
  attendees: ['Sarah Chen', 'Mike Johnson', 'Emily Davis', 'John Smith'],
  transcript: `Sarah: Alright everyone, let's dive into our Q4 planning. Mike, can you give us an update on the API redesign?

Mike: Sure! We've made good progress. The new REST endpoints are about 60% complete. I think we can have the documentation ready by next Friday. Emily, I'll need your help with the frontend integration testing.

Emily: Absolutely, I can help with that. I'm also working on the new user dashboard. Sarah, should we prioritize the analytics widgets or the notification system first?

Sarah: Let's go with analytics first. John, can you review the database schema changes? We need to make sure our queries will be optimized.

John: I'll do a performance review this week. I noticed some slow queries in our monitoring. I should have recommendations by Thursday.

Sarah: Perfect. Let's also schedule a follow-up meeting for next week to review progress. And we definitely need to push the release date back to give us more buffer time.

Emily: Makes sense. I'll update the project timeline accordingly.

Mike: One more thing - should we implement feature flags for the new components?

Sarah: Yes, that's a great idea. It'll help us do gradual rollouts.`,
  summary: 'Team discussed Q4 planning, API redesign progress, and upcoming deadlines. Key decisions made regarding analytics prioritization and release timeline adjustments.'
};

async function simulateProcessing() {
  console.log('🎭 Simulating Meeting Processing...\n');
  
  try {
    console.log('📝 Processing transcript with AI...');
    console.log('🧠 Extracting action items...');
    
    // Simulate the AI processing
    const extractedData = {
      decisions: [
        'Prioritize analytics widgets over notification system',
        'Push release date back to allow more buffer time',
        'Implement feature flags for gradual rollouts'
      ],
      items: [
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
    };

    // Store the processed meeting (in a real app, this would go to a database)
    console.log('💾 Storing processed meeting data...');
    
    // For demo purposes, we'll modify the API endpoint to return this data
    console.log('✅ Meeting processed successfully!\n');
    
    console.log('📊 EXTRACTED DATA:');
    console.log('🎯 Action Items:', extractedData.items.length);
    console.log('✅ Decisions:', extractedData.decisions.length); 
    console.log('📅 Follow-ups:', extractedData.followUps.length);
    
    console.log('\n🌐 View in dashboard: http://localhost:3000');
    console.log('📝 The UI will now show:');
    console.log('  - Meeting summary and attendees');
    console.log('  - Decisions made during the meeting');
    console.log('  - Action items with owners and due dates');
    console.log('  - Checkboxes to select items for approval');
    console.log('  - "Approve & Create Tasks" button');
    
    console.log('\n🔄 To make this data appear in the UI:');
    console.log('1. We need to modify the /api/meetings endpoint');
    console.log('2. Or implement a simple in-memory storage');
    console.log('3. Then refresh the dashboard');
    
    // Return the data for potential use
    return {
      meeting: mockMeeting,
      extracted: extractedData
    };
    
  } catch (error) {
    console.error('❌ Error simulating meeting:', error);
  }
}

simulateProcessing();
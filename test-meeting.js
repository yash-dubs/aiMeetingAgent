import { MeetingProcessor } from './src/processors/meetingProcessor.js';
import dotenv from 'dotenv';

dotenv.config();

const mockMeeting = {
  id: 'test-meeting-123',
  title: 'Project Planning Meeting',
  date: '2024-08-02',
  attendees: ['john@company.com', 'sarah@company.com', 'mike@company.com'],
  transcript: `
    John: Welcome everyone to the project planning meeting. We need to discuss the upcoming product launch.
    
    Sarah: I think we should prioritize the user interface improvements. We've gotten feedback that the current design is confusing.
    
    Mike: Agreed. I can take on the UI redesign. I estimate it will take about 2 weeks to complete.
    
    John: Perfect. Sarah, can you handle the API integration testing? We need to ensure all endpoints are working properly.
    
    Sarah: Yes, I'll start testing next week. I should have results by the end of the month.
    
    John: Great. Let's schedule a follow-up meeting in two weeks to check on progress.
    
    Mike: Sounds good. I'll also need to coordinate with the backend team for the API changes.
    
    John: Alright, so to summarize - Mike will redesign the UI, Sarah will test the API integration, and we'll meet again in two weeks.
  `,
  summary: 'Team discussed upcoming product launch priorities including UI improvements and API testing.',
  recordingUrl: 'https://example.com/recording.mp4'
};

class MockRecallClient {
  async getMeeting(meetingId) {
    console.log(`Mock: Fetching meeting ${meetingId}`);
    return mockMeeting;
  }
}

class MockLinearClient {
  async createIssue({ title, description, assigneeEmail, dueDate }) {
    console.log(`Mock: Creating Linear issue - ${title} (${assigneeEmail})`);
    return {
      id: `issue-${Math.random().toString(36).substr(2, 9)}`,
      identifier: `TEST-${Math.floor(Math.random() * 100)}`,
      title,
      url: `https://linear.app/issue/test-${Math.random().toString(36).substr(2, 9)}`,
      assignee: assigneeEmail?.split('@')[0] || 'unassigned'
    };
  }
}

class MockCalendarClient {
  async createEvent({ title, description, start, attendees }) {
    console.log(`Mock: Creating calendar event - ${title} on ${start}`);
    return {
      id: `event-${Math.random().toString(36).substr(2, 9)}`,
      title,
      start,
      url: `https://calendar.google.com/event/test-${Math.random().toString(36).substr(2, 9)}`,
      attendees: attendees.length
    };
  }
}

class MockNotionClient {
  async createMeetingPage(data) {
    console.log(`Mock: Creating Notion page - ${data.title}`);
    return {
      id: `page-${Math.random().toString(36).substr(2, 9)}`,
      url: `https://notion.so/page-${Math.random().toString(36).substr(2, 9)}`,
      title: data.title
    };
  }
}

async function testMeetingProcessing() {
  console.log('🚀 Starting Meeting Processing Test...\n');
  
  const processor = new MeetingProcessor();
  
  processor.recallClient = new MockRecallClient();
  processor.linearClient = new MockLinearClient();
  processor.calendarClient = new MockCalendarClient();
  processor.notionClient = new MockNotionClient();
  
  try {
    const result = await processor.processMeeting('test-meeting-123', 'recall');
    
    console.log('\n✅ Meeting processing completed successfully!');
    console.log('\n📊 Results Summary:');
    console.log(`- Linear tickets created: ${result.results.linearTickets.length}`);
    console.log(`- Calendar events created: ${result.results.calendarEvents.length}`);
    console.log(`- Notion page created: ${result.results.notionPage ? 'Yes' : 'No'}`);
    
    if (result.results.linearTickets.length > 0) {
      console.log('\n🎫 Linear Tickets:');
      result.results.linearTickets.forEach(ticket => {
        console.log(`  - ${ticket.identifier}: ${ticket.title} (${ticket.assignee})`);
      });
    }
    
    if (result.results.calendarEvents.length > 0) {
      console.log('\n📅 Calendar Events:');
      result.results.calendarEvents.forEach(event => {
        console.log(`  - ${event.title} on ${new Date(event.start).toDateString()}`);
      });
    }
    
  } catch (error) {
    console.error('❌ Error during testing:', error.message);
  }
}

if (process.argv[1].endsWith('test-meeting.js')) {
  testMeetingProcessing();
}
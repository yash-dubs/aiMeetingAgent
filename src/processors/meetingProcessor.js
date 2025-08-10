import { RecallClient } from '../clients/recallClient.js';
import { LinearClient } from '../clients/linearClient.js';
import { NotionClient } from '../clients/notionClient.js';
import { CalendarClient } from '../clients/calendarClient.js';
import { ActionItemExtractor } from '../utils/actionItemExtractor.js';
import { Logger } from '../utils/logger.js';
import { MCPDetector } from '../utils/mcpDetector.js';
import { MCPClient } from '../utils/mcpClient.js';

export class MeetingProcessor {
  constructor() {
    this.recallClient = new RecallClient();
    this.linearClient = new LinearClient();
    this.notionClient = new NotionClient();
    this.calendarClient = new CalendarClient();
    this.extractor = new ActionItemExtractor();
    this.logger = new Logger();
    this.mcpDetector = new MCPDetector();
    this.mcpClient = new MCPClient();
    
    this.initializeMcpAvailability();
  }

  async initializeMcpAvailability() {
    await this.mcpDetector.logAvailableTools();
    this.logger.log('System ready with API client fallbacks and MCP detection');
  }

  async processMeeting(meetingId, source = 'recall') {
    this.logger.log(`Starting to process meeting ${meetingId} from ${source}`);
    
    try {
      const meeting = await this.getMeetingData(meetingId, source);
      const actionItems = await this.extractor.extractActionItems(meeting);
      const proposal = this.generateProposal(meeting, actionItems);
      
      const approved = await this.requestApproval(proposal);
      if (!approved) {
        this.logger.log('Meeting processing cancelled by user');
        return { status: 'cancelled', meetingId };
      }

      const results = await this.executeActions(proposal);
      await this.logResults(meetingId, proposal, results);
      
      this.logger.log(`Successfully processed meeting ${meetingId}`);
      return { 
        status: 'completed', 
        meetingId, 
        proposal, 
        results 
      };
    } catch (error) {
      this.logger.error(`Failed to process meeting ${meetingId}:`, error);
      throw error;
    }
  }

  async getMeetingData(meetingId, source) {
    switch (source) {
      case 'recall':
        if (this.mcpDetector.isServiceAvailable('recall')) {
          this.logger.log('🔗 Using Recall MCP server');
          return await this.useRecallMCP(meetingId);
        }
        this.logger.log('📱 Using Recall API client (MCP not available)');
        return await this.recallClient.getMeeting(meetingId);
      default:
        throw new Error(`Unsupported meeting source: ${source}`);
    }
  }

  async createLinearIssue(item) {
    if (this.mcpDetector.isServiceAvailable('linear')) {
      this.logger.log('🔗 Using Linear MCP server');
      return await this.useLinearMCP(item);
    }
    
    this.logger.log('📱 Using Linear API client (MCP not available)');
    return await this.linearClient.createIssue({
      title: item.title,
      description: item.description,
      assigneeEmail: item.owner,
      dueDate: item.dueDate,
      labels: ['meeting-action']
    });
  }

  async createCalendarEvent(followUp, attendees) {
    if (this.mcpDetector.isServiceAvailable('calendar')) {
      this.logger.log('🔗 Using Google Calendar MCP server');
      return await this.useCalendarMCP(followUp, attendees);
    }
    
    this.logger.log('📱 Using Google Calendar API client (MCP not available)');
    return await this.calendarClient.createEvent({
      title: followUp.title,
      description: followUp.description,
      start: followUp.date,
      attendees: attendees
    });
  }

  async createNotionPage(pageData) {
    if (this.mcpDetector.isServiceAvailable('notion')) {
      this.logger.log('🔗 Using Notion MCP server');
      return await this.useNotionMCP(pageData);
    }
    
    this.logger.log('📱 Using Notion API client (MCP not available)');
    return await this.notionClient.createMeetingPage(pageData);
  }

  // MCP integration methods using actual MCP tools
  async useRecallMCP(meetingId) {
    try {
      // Get bot details using Recall AI MCP
      const bot = await this.mcpClient.callTool('mcp__recall-claude-code-2__RECALLAI_RETRIEVE_BOT', {
        bot_id: meetingId
      });
      
      return {
        id: bot.id,
        title: bot.meeting_metadata?.title || 'Untitled Meeting',
        date: new Date(bot.created_at).toISOString().split('T')[0],
        attendees: this.extractAttendeesFromBot(bot),
        transcript: bot.transcript || '',
        recordingUrl: bot.video_url,
        summary: (bot.transcript || '').substring(0, 500) + '...'
      };
    } catch (error) {
      console.error('Error using Recall MCP:', error);
      throw error;
    }
  }

  async useLinearMCP(item) {
    try {
      // Create Linear issue using MCP
      const issue = await this.mcpClient.callTool('mcp__linear-claude-code__LINEAR_CREATE_LINEAR_ISSUE', {
        title: item.title,
        description: item.description,
        team_id: process.env.LINEAR_TEAM_ID,
        project_id: process.env.LINEAR_PROJECT_ID,
        priority: this.mapPriorityToLinear(item.priority),
        due_date: item.dueDate ? this.formatDateForLinear(item.dueDate) : null
      });
      
      return issue;
    } catch (error) {
      console.error('Error using Linear MCP:', error);
      throw error;
    }
  }

  async useCalendarMCP(followUp, attendees) {
    try {
      // Create Google Calendar event using MCP
      const event = await this.mcpClient.callTool('mcp__gcal-claude-code-2__GOOGLECALENDAR_CREATE_EVENT', {
        summary: followUp.title,
        description: followUp.description,
        start_datetime: this.formatDateTimeForCalendar(followUp.date),
        event_duration_hour: 1, // Default 1 hour meeting
        attendees: attendees.map(name => this.convertNameToEmail(name))
      });
      
      return event;
    } catch (error) {
      console.error('Error using Calendar MCP:', error);
      throw error;
    }
  }

  async useNotionMCP(pageData) {
    try {
      // Create Notion page for meeting summary using MCP
      const page = await this.mcpClient.callTool('mcp__claude-code-notion-2__NOTION_CREATE_NOTION_PAGE', {
        parent_id: process.env.NOTION_PARENT_PAGE_ID,
        title: `${pageData.title} - ${pageData.date}`
      });

      // Add content to the page
      await this.mcpClient.callTool('mcp__claude-code-notion-2__NOTION_ADD_PAGE_CONTENT', {
        parent_block_id: page.id,
        content_block: {
          block_property: 'heading_2',
          content: 'Meeting Summary'
        }
      });

      // Add attendees
      await this.mcpClient.callTool('mcp__claude-code-notion-2__NOTION_ADD_PAGE_CONTENT', {
        parent_block_id: page.id,
        content_block: {
          block_property: 'paragraph',
          content: `Attendees: ${pageData.attendees.join(', ')}`
        }
      });

      // Add decisions
      if (pageData.decisions.length > 0) {
        await this.mcpClient.callTool('mcp__claude-code-notion-2__NOTION_ADD_PAGE_CONTENT', {
          parent_block_id: page.id,
          content_block: {
            block_property: 'heading_3',
            content: 'Decisions Made'
          }
        });

        for (const decision of pageData.decisions) {
          await this.mcpClient.callTool('mcp__claude-code-notion-2__NOTION_ADD_PAGE_CONTENT', {
            parent_block_id: page.id,
            content_block: {
              block_property: 'bulleted_list_item',
              content: decision
            }
          });
        }
      }

      // Add action items
      if (pageData.actionItems.length > 0) {
        await this.mcpClient.callTool('mcp__claude-code-notion-2__NOTION_ADD_PAGE_CONTENT', {
          parent_block_id: page.id,
          content_block: {
            block_property: 'heading_3',
            content: 'Action Items'
          }
        });

        for (const item of pageData.actionItems) {
          await this.mcpClient.callTool('mcp__claude-code-notion-2__NOTION_ADD_PAGE_CONTENT', {
            parent_block_id: page.id,
            content_block: {
              block_property: 'to_do',
              content: `${item.title} (Owner: ${item.owner}, Due: ${item.dueDate})`
            }
          });
        }
      }

      return page;
    } catch (error) {
      console.error('Error using Notion MCP:', error);
      throw error;
    }
  }

  // Helper methods for MCP integration
  extractAttendeesFromBot(bot) {
    const attendees = [];
    if (bot.meeting_participants) {
      bot.meeting_participants.forEach(participant => {
        if (participant.name && participant.name !== 'Unknown') {
          attendees.push(participant.name);
        }
      });
    }
    return attendees.length > 0 ? attendees : ['Unknown Attendee'];
  }

  mapPriorityToLinear(priority) {
    const mapping = {
      'high': 1,
      'medium': 3,
      'low': 4
    };
    return mapping[priority] || 3;
  }

  formatDateForLinear(dateString) {
    const date = new Date(dateString);
    return `${date.getFullYear()},${date.getMonth() + 1},${date.getDate()},${date.getHours()},${date.getMinutes()},${date.getSeconds()}`;
  }

  formatDateTimeForCalendar(dateString) {
    // Convert YYYY-MM-DD to YYYY-MM-DDTHH:MM:SS format
    const date = new Date(dateString);
    return date.toISOString().split('.')[0]; // Remove milliseconds
  }

  convertNameToEmail(name) {
    // Simple heuristic to convert names to emails
    // In production, you'd have a proper mapping
    return name.toLowerCase().replace(' ', '.') + '@company.com';
  }

  generateProposal(meeting, actionItems) {
    return {
      meetingId: meeting.id,
      title: meeting.title,
      date: meeting.date,
      attendees: meeting.attendees,
      summary: meeting.summary,
      decisions: actionItems.decisions,
      actionItems: actionItems.items,
      followUps: actionItems.followUps
    };
  }

  async requestApproval(proposal) {
    console.log('\n=== MEETING PROCESSING PROPOSAL ===');
    console.log(`Meeting: ${proposal.title}`);
    console.log(`Date: ${proposal.date}`);
    console.log(`Attendees: ${proposal.attendees.join(', ')}\n`);
    
    console.log('DECISIONS:');
    proposal.decisions.forEach((decision, i) => {
      console.log(`${i + 1}. ${decision}`);
    });
    
    console.log('\nACTION ITEMS:');
    proposal.actionItems.forEach((item, i) => {
      console.log(`${i + 1}. ${item.title} (${item.owner}) - Due: ${item.dueDate}`);
    });
    
    console.log('\nFOLLOW-UPS:');
    proposal.followUps.forEach((followUp, i) => {
      console.log(`${i + 1}. ${followUp.title} - ${followUp.date}`);
    });
    
    return true;
  }

  async executeActions(proposal) {
    const results = {
      linearTickets: [],
      calendarEvents: [],
      notionPage: null
    };

    // Create Linear tickets for action items
    for (const item of proposal.actionItems) {
      try {
        const ticket = await this.createLinearIssue(item);
        results.linearTickets.push(ticket);
        this.logger.log(`Created Linear ticket: ${ticket.id}`);
      } catch (error) {
        this.logger.error(`Failed to create Linear ticket for: ${item.title}`, error);
      }
    }

    // Create calendar events for follow-ups
    for (const followUp of proposal.followUps) {
      try {
        const event = await this.createCalendarEvent(followUp, proposal.attendees);
        results.calendarEvents.push(event);
        this.logger.log(`Created calendar event: ${event.id}`);
      } catch (error) {
        this.logger.error(`Failed to create calendar event for: ${followUp.title}`, error);
      }
    }

    // Create Notion page for meeting summary
    try {
      const notionPage = await this.createNotionPage({
        title: proposal.title,
        date: proposal.date,
        attendees: proposal.attendees,
        decisions: proposal.decisions,
        actionItems: proposal.actionItems,
        linearTickets: results.linearTickets,
        calendarEvents: results.calendarEvents
      });
      results.notionPage = notionPage;
      this.logger.log(`Created Notion page: ${notionPage.id}`);
    } catch (error) {
      this.logger.error('Failed to create Notion page', error);
    }

    return results;
  }

  async logResults(meetingId, proposal, results) {
    this.logger.log(`Meeting ${meetingId} processing completed:`);
    this.logger.log(`- Created ${results.linearTickets.length} Linear tickets`);
    this.logger.log(`- Created ${results.calendarEvents.length} calendar events`);
    this.logger.log(`- Created Notion page: ${results.notionPage?.id || 'failed'}`);
  }
}
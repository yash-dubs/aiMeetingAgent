import { Client } from '@notionhq/client';

export class NotionClient {
  constructor() {
    this.notion = new Client({
      auth: process.env.NOTION_API_KEY
    });
    this.databaseId = process.env.NOTION_DATABASE_ID;
  }

  async createMeetingPage({ title, date, attendees, decisions, actionItems, linearTickets = [], calendarEvents = [] }) {
    const properties = {
      'Meeting Title': {
        title: [
          {
            text: {
              content: title
            }
          }
        ]
      },
      'Date': {
        date: {
          start: date
        }
      },
      'Status': {
        select: {
          name: 'Processed'
        }
      }
    };

    if (attendees && attendees.length > 0) {
      properties['Attendees'] = {
        multi_select: attendees.map(attendee => ({ name: attendee }))
      };
    }

    const children = [
      {
        object: 'block',
        type: 'heading_2',
        heading_2: {
          rich_text: [{ type: 'text', text: { content: 'Meeting Summary' } }]
        }
      },
      {
        object: 'block',
        type: 'paragraph',
        paragraph: {
          rich_text: [
            {
              type: 'text',
              text: {
                content: `Date: ${date}\nAttendees: ${attendees.join(', ')}`
              }
            }
          ]
        }
      }
    ];

    if (decisions && decisions.length > 0) {
      children.push(
        {
          object: 'block',
          type: 'heading_3',
          heading_3: {
            rich_text: [{ type: 'text', text: { content: 'Decisions Made' } }]
          }
        },
        {
          object: 'block',
          type: 'bulleted_list_item',
          bulleted_list_item: {
            rich_text: decisions.map(decision => ({
              type: 'text',
              text: { content: decision }
            }))
          }
        }
      );
    }

    if (actionItems && actionItems.length > 0) {
      children.push(
        {
          object: 'block',
          type: 'heading_3',
          heading_3: {
            rich_text: [{ type: 'text', text: { content: 'Action Items' } }]
          }
        }
      );

      actionItems.forEach(item => {
        children.push({
          object: 'block',
          type: 'to_do',
          to_do: {
            rich_text: [
              {
                type: 'text',
                text: {
                  content: `${item.title} (${item.owner}) - Due: ${item.dueDate}`
                }
              }
            ],
            checked: false
          }
        });
      });
    }

    if (linearTickets.length > 0) {
      children.push(
        {
          object: 'block',
          type: 'heading_3',
          heading_3: {
            rich_text: [{ type: 'text', text: { content: 'Linear Tickets Created' } }]
          }
        }
      );

      linearTickets.forEach(ticket => {
        children.push({
          object: 'block',
          type: 'paragraph',
          paragraph: {
            rich_text: [
              {
                type: 'text',
                text: { content: `${ticket.identifier}: ` }
              },
              {
                type: 'text',
                text: { content: ticket.title },
                annotations: { bold: true }
              },
              {
                type: 'text',
                text: { content: ` (${ticket.assignee})` }
              }
            ]
          }
        });
      });
    }

    if (calendarEvents.length > 0) {
      children.push(
        {
          object: 'block',
          type: 'heading_3',
          heading_3: {
            rich_text: [{ type: 'text', text: { content: 'Follow-up Events Scheduled' } }]
          }
        }
      );

      calendarEvents.forEach(event => {
        children.push({
          object: 'block',
          type: 'paragraph',
          paragraph: {
            rich_text: [
              {
                type: 'text',
                text: { content: `${event.title} - ${new Date(event.start).toLocaleDateString()}` }
              }
            ]
          }
        });
      });
    }

    try {
      const response = await this.notion.pages.create({
        parent: { database_id: this.databaseId },
        properties,
        children
      });

      return {
        id: response.id,
        url: response.url,
        title: title
      };
    } catch (error) {
      console.error('Error creating Notion page:', error);
      throw error;
    }
  }

  async createDatabase() {
    const databaseSchema = {
      parent: {
        type: 'page_id',
        page_id: process.env.NOTION_PARENT_PAGE_ID
      },
      title: [
        {
          type: 'text',
          text: {
            content: 'Meeting Action Items Log'
          }
        }
      ],
      properties: {
        'Meeting Title': {
          title: {}
        },
        'Date': {
          date: {}
        },
        'Attendees': {
          multi_select: {
            options: []
          }
        },
        'Status': {
          select: {
            options: [
              { name: 'Pending', color: 'yellow' },
              { name: 'Processing', color: 'blue' },
              { name: 'Processed', color: 'green' },
              { name: 'Failed', color: 'red' }
            ]
          }
        },
        'Linear Tickets': {
          number: {}
        },
        'Calendar Events': {
          number: {}
        }
      }
    };

    try {
      const response = await this.notion.databases.create(databaseSchema);
      console.log('Created Notion database:', response.id);
      return response;
    } catch (error) {
      console.error('Error creating Notion database:', error);
      throw error;
    }
  }

  async appendRunLog(pageId, logData) {
    const logBlock = {
      object: 'block',
      type: 'callout',
      callout: {
        rich_text: [
          {
            type: 'text',
            text: {
              content: `Run Log - ${new Date().toISOString()}\n` +
                       `Linear tickets: ${logData.createdIssues?.length || 0}\n` +
                       `Calendar events: ${logData.calendarEvents?.length || 0}`
            }
          }
        ],
        icon: {
          emoji: '📋'
        }
      }
    };

    try {
      await this.notion.blocks.children.append({
        block_id: pageId,
        children: [logBlock]
      });
    } catch (error) {
      console.error('Error appending run log to Notion page:', error);
    }
  }
}
import axios from 'axios';

export class LinearClient {
  constructor() {
    this.apiKey = process.env.LINEAR_API_KEY;
    this.teamId = process.env.LINEAR_TEAM_ID;
    this.baseURL = 'https://api.linear.app/graphql';
    
    this.client = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Authorization': this.apiKey,
        'Content-Type': 'application/json'
      }
    });
  }

  async createIssue({ title, description, assigneeEmail, dueDate, labels = [] }) {
    const mutation = `
      mutation CreateIssue($input: IssueCreateInput!) {
        issueCreate(input: $input) {
          success
          issue {
            id
            identifier
            title
            url
            state {
              name
            }
            assignee {
              email
              name
            }
          }
        }
      }
    `;

    const assignee = assigneeEmail ? await this.findUserByEmail(assigneeEmail) : null;
    
    const variables = {
      input: {
        teamId: this.teamId,
        title,
        description: description || '',
        assigneeId: assignee?.id,
        dueDate: dueDate ? new Date(dueDate).toISOString() : null,
        labelIds: []
      }
    };

    try {
      const response = await this.client.post('', {
        query: mutation,
        variables
      });

      if (response.data.errors) {
        throw new Error(`Linear API error: ${response.data.errors[0].message}`);
      }

      const issue = response.data.data.issueCreate.issue;
      return {
        id: issue.id,
        identifier: issue.identifier,
        title: issue.title,
        url: issue.url,
        assignee: issue.assignee?.name || 'Unassigned'
      };
    } catch (error) {
      console.error('Error creating Linear issue:', error);
      throw error;
    }
  }

  async findUserByEmail(email) {
    const query = `
      query Users {
        users {
          nodes {
            id
            email
            name
          }
        }
      }
    `;

    try {
      const response = await this.client.post('', { query });
      
      if (response.data.errors) {
        console.warn(`Linear API error: ${response.data.errors[0].message}`);
        return null;
      }

      const users = response.data.data.users.nodes;
      return users.find(user => user.email === email) || null;
    } catch (error) {
      console.error('Error finding user by email:', error);
      return null;
    }
  }

  async getTeams() {
    const query = `
      query Teams {
        teams {
          nodes {
            id
            name
            key
          }
        }
      }
    `;

    try {
      const response = await this.client.post('', { query });
      return response.data.data.teams.nodes;
    } catch (error) {
      console.error('Error fetching teams:', error);
      throw error;
    }
  }
}
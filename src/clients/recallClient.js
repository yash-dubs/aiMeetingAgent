import axios from 'axios';

export class RecallClient {
  constructor() {
    this.apiKey = process.env.RECALL_API_KEY;
    this.baseURL = 'https://api.recall.ai';
    
    this.client = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      }
    });
  }

  async getMeeting(meetingId) {
    try {
      const response = await this.client.get(`/api/v1/bots/${meetingId}`);
      const bot = response.data;
      
      const transcript = await this.getTranscript(meetingId);
      
      return {
        id: bot.id,
        title: bot.meeting_metadata?.title || 'Untitled Meeting',
        date: new Date(bot.created_at).toISOString().split('T')[0],
        attendees: this.extractAttendees(bot),
        transcript: transcript,
        recordingUrl: bot.video_url,
        summary: transcript.substring(0, 500) + '...'
      };
    } catch (error) {
      console.error('Error fetching meeting from Recall:', error);
      throw new Error(`Failed to fetch meeting ${meetingId} from Recall.ai`);
    }
  }

  async getTranscript(meetingId) {
    try {
      const response = await this.client.get(`/api/v1/bots/${meetingId}/transcript`);
      
      if (response.data && response.data.words) {
        return response.data.words
          .map(word => word.text)
          .join(' ');
      }
      
      return '';
    } catch (error) {
      console.error('Error fetching transcript:', error);
      return '';
    }
  }

  extractAttendees(bot) {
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

  async listMeetings(limit = 10) {
    try {
      const response = await this.client.get('/api/v1/bots', {
        params: { limit }
      });
      
      return response.data.results || [];
    } catch (error) {
      console.error('Error listing meetings:', error);
      throw error;
    }
  }
}
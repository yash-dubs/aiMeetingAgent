import Anthropic from '@anthropic-ai/sdk';

export class ActionItemExtractor {
  constructor() {
    this.anthropic = new Anthropic({
      apiKey: process.env.CLAUDE_API_KEY
    });
  }

  async extractActionItems(meeting) {
    const prompt = this.buildExtractionPrompt(meeting);
    
    try {
      const response = await this.anthropic.messages.create({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 2000,
        temperature: 0.3,
        messages: [
          {
            role: 'user',
            content: `You are an expert at analyzing meeting transcripts and extracting structured action items, decisions, and follow-ups. Return only valid JSON.

${prompt}`
          }
        ]
      });

      const content = response.content[0].text;
      // Extract JSON from response (in case Claude adds explanatory text)
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      const jsonString = jsonMatch ? jsonMatch[0] : content;
      
      return JSON.parse(jsonString);
    } catch (error) {
      console.error('Error extracting action items:', error);
      throw error;
    }
  }

  buildExtractionPrompt(meeting) {
    return `
Analyze this meeting transcript and extract structured information:

Meeting Title: ${meeting.title}
Date: ${meeting.date}
Attendees: ${meeting.attendees.join(', ')}
Transcript: ${meeting.transcript}

Extract and return a JSON object with this exact structure:
{
  "decisions": [
    "Clear decision statements made during the meeting"
  ],
  "items": [
    {
      "title": "Action item title",
      "description": "Detailed description",
      "owner": "person@email.com",
      "dueDate": "YYYY-MM-DD",
      "priority": "high|medium|low"
    }
  ],
  "followUps": [
    {
      "title": "Follow-up meeting/check-in title",
      "description": "What needs to be discussed",
      "date": "YYYY-MM-DD",
      "attendees": ["person1@email.com", "person2@email.com"]
    }
  ]
}

Guidelines:
- Only extract explicit action items with clear owners
- For owners, use email addresses if mentioned, otherwise use names from attendees
- Set realistic due dates based on context (default to 1 week if not specified)
- Only create follow-ups for explicit mentions of future meetings/check-ins
- Be concise but capture the essential details
- If no clear action items exist, return empty arrays
`;
  }
}
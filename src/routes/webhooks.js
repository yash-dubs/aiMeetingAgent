import express from 'express';
import crypto from 'crypto';
import { MeetingProcessor } from '../processors/meetingProcessor.js';

const router = express.Router();

router.post('/recall', async (req, res) => {
  try {
    const signature = req.headers['x-recall-signature'];
    const body = JSON.stringify(req.body);
    
    if (!verifyRecallSignature(body, signature)) {
      return res.status(401).json({ error: 'Invalid signature' });
    }

    const { event, data } = req.body;
    
    if (event === 'bot.recording_ready' || event === 'bot.transcript_ready') {
      const processor = new MeetingProcessor();
      
      res.status(200).json({ received: true });
      
      processor.processMeeting(data.bot_id, 'recall')
        .then(result => {
          console.log('Meeting processed successfully:', result);
        })
        .catch(error => {
          console.error('Error processing meeting:', error);
        });
    } else {
      res.status(200).json({ received: true, ignored: true });
    }
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/zoom', async (req, res) => {
  try {
    const { event, payload } = req.body;
    
    if (event === 'recording.completed') {
      const processor = new MeetingProcessor();
      
      res.status(200).json({ received: true });
      
      processor.processMeeting(payload.object.id, 'zoom')
        .then(result => {
          console.log('Zoom meeting processed successfully:', result);
        })
        .catch(error => {
          console.error('Error processing Zoom meeting:', error);
        });
    } else {
      res.status(200).json({ received: true, ignored: true });
    }
  } catch (error) {
    console.error('Zoom webhook error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

function verifyRecallSignature(body, signature) {
  if (!process.env.RECALL_WEBHOOK_SECRET || !signature) {
    return process.env.NODE_ENV === 'development';
  }

  const expectedSignature = crypto
    .createHmac('sha256', process.env.RECALL_WEBHOOK_SECRET)
    .update(body)
    .digest('hex');

  return signature === `sha256=${expectedSignature}`;
}

export { router as webhookRouter };
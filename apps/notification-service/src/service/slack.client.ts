import https from 'https';
import http from 'http';
import { URL } from 'url';
import { logger } from '../utils/logger';

export async function sendSlackMessage(text: string): Promise<void> {
  const webhookUrl = process.env.SLACK_WEBHOOK_URL;

  if (!webhookUrl || webhookUrl.includes('REPLACE_ME')) {
    logger.warn('[Slack] Webhook URL not configured, skipping notification');
    logger.info(`[Slack] Would have sent: ${text}`);
    return;
  }

  const url = new URL(webhookUrl);

  // Validate that the URL points to Slack
  if (!url.hostname.endsWith('slack.com')) {
    logger.error('[Slack] Invalid webhook URL: must be a slack.com domain');
    return;
  }

  const payload = JSON.stringify({ text });

  const transport = url.protocol === 'https:' ? https : http;

  return new Promise((resolve) => {
    const req = transport.request(
      url,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload),
        },
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          if (res.statusCode === 200) {
            logger.info(`[Slack] Message sent successfully`);
          } else {
            logger.error(`[Slack] Failed with status ${res.statusCode}: ${body}`);
          }
          resolve();
        });
      },
    );

    req.on('error', (err) => {
      logger.error('[Slack] Request failed', err);
      resolve(); // Don't crash on Slack failure
    });

    req.write(payload);
    req.end();
  });
}

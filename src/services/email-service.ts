import Imap from 'imap';
import { simpleParser } from 'mailparser';
import { config } from '../config';
import { EmailSummary } from '../types';
import { Logger } from '../utils/logger';
import { OpenAIAdapter } from '../llm/openai-adapter';

export class EmailService {
  private imap: Imap | null = null;
  private llm: OpenAIAdapter;
  private logger = new Logger('EmailService');

  constructor() {
    this.llm = new OpenAIAdapter();
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.imap = new Imap({
        user: config.email.user,
        password: config.email.password,
        host: config.email.imapHost,
        port: config.email.imapPort,
        tls: true,
      });

      this.imap.once('ready', () => {
        this.logger.info('Email service connected');
        resolve();
      });

      this.imap.once('error', (err) => {
        this.logger.error('Email service connection error', err);
        reject(err);
      });

      this.imap.connect();
    });
  }

  async getEmailSummaries(count: number): Promise<EmailSummary[]> {
    if (!this.imap) {
      await this.connect();
    }

    return new Promise((resolve, reject) => {
      this.imap!.openBox('INBOX', false, (err, box) => {
        if (err) {
          reject(err);
          return;
        }

        const f = this.imap!.fetch(box.messages.total - count + 1 + ':*', {
          bodies: ['HEADER.FIELDS (FROM TO SUBJECT DATE)', 'TEXT'],
          struct: true,
        });

        const summaries: EmailSummary[] = [];

        f.on('message', async (msg) => {
          msg.on('body', async (stream) => {
            try {
              const parsed = await simpleParser(stream);
              const importance = this.determineImportance(parsed.subject || '');
              const summary = await this.llm.summarize(parsed.text || '', 100);

              summaries.push({
                id: parsed.messageId || '',
                subject: parsed.subject || '',
                sender: parsed.from?.text || '',
                date: parsed.date || new Date(),
                summary,
                importance,
              });
            } catch (error) {
              this.logger.error('Failed to parse email', error);
            }
          });
        });

        f.once('error', (err) => {
          reject(err);
        });

        f.once('end', () => {
          resolve(summaries);
        });
      });
    });
  }

  private determineImportance(subject: string): 'high' | 'medium' | 'low' {
    const subjectLower = subject.toLowerCase();
    
    if (subjectLower.includes('urgent') || 
        subjectLower.includes('紧急') || 
        subjectLower.includes('important') ||
        subjectLower.includes('重要')) {
      return 'high';
    }

    if (subjectLower.includes('re:') || 
        subjectLower.includes('回复')) {
      return 'medium';
    }

    return 'low';
  }

  async searchEmails(query: string): Promise<EmailSummary[]> {
    return [];
  }
}
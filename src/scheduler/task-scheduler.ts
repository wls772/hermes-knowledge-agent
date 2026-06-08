import { CronJob } from 'cron';
import { EmailService } from '../services/email-service';
import { NewsService } from '../services/news-service';
import { JobTracker } from '../services/job-tracker';
import { MessageGateway } from '../gateway/message-gateway';
import { Logger } from '../utils/logger';

export class TaskScheduler {
  private emailService: EmailService;
  private newsService: NewsService;
  private jobTracker: JobTracker;
  private messageGateway: MessageGateway;
  private jobs: CronJob[] = [];
  private logger = new Logger('TaskScheduler');

  constructor(
    emailService: EmailService,
    newsService: NewsService,
    jobTracker: JobTracker,
    messageGateway: MessageGateway
  ) {
    this.emailService = emailService;
    this.newsService = newsService;
    this.jobTracker = jobTracker;
    this.messageGateway = messageGateway;
  }

  async init() {
    this.scheduleDailyNewsBrief();
    this.scheduleDailyEmailSummary();
    this.scheduleJobTrackingUpdate();
    
    this.jobs.forEach(job => job.start());
    this.logger.info('Task scheduler initialized successfully');
  }

  private scheduleDailyNewsBrief() {
    const job = new CronJob(
      '0 8 * * *',
      async () => {
        this.logger.info('Running daily news brief task');
        try {
          const articles = await this.newsService.getNewsBrief(['technology', 'finance']);
          const summary = this.formatNewsSummary(articles);
          await this.broadcastToUsers('daily_news', summary);
        } catch (error) {
          this.logger.error('Failed to run daily news brief', error);
        }
      },
      null,
      true,
      'Asia/Shanghai'
    );
    this.jobs.push(job);
  }

  private scheduleDailyEmailSummary() {
    const job = new CronJob(
      '0 9 * * *',
      async () => {
        this.logger.info('Running daily email summary task');
        try {
          const summaries = await this.emailService.getEmailSummaries(10);
          const summary = this.formatEmailSummary(summaries);
          await this.broadcastToUsers('daily_email', summary);
        } catch (error) {
          this.logger.error('Failed to run daily email summary', error);
        }
      },
      null,
      true,
      'Asia/Shanghai'
    );
    this.jobs.push(job);
  }

  private scheduleJobTrackingUpdate() {
    const job = new CronJob(
      '0 18 * * *',
      async () => {
        this.logger.info('Running job tracking update task');
        try {
          const updates = await this.jobTracker.checkForUpdates();
          if (updates.length > 0) {
            const summary = this.formatJobUpdate(updates);
            await this.broadcastToUsers('job_update', summary);
          }
        } catch (error) {
          this.logger.error('Failed to run job tracking update', error);
        }
      },
      null,
      true,
      'Asia/Shanghai'
    );
    this.jobs.push(job);
  }

  private formatNewsSummary(articles: any[]): string {
    if (articles.length === 0) {
      return '今日暂无新闻更新。';
    }

    let summary = '📰 今日新闻简报\n\n';
    articles.forEach((article, index) => {
      summary += `${index + 1}. ${article.title}\n   ${article.source}\n   ${article.summary}\n\n`;
    });

    return summary;
  }

  private formatEmailSummary(summaries: any[]): string {
    if (summaries.length === 0) {
      return '今日暂无新邮件。';
    }

    const highPriority = summaries.filter(s => s.importance === 'high');
    const mediumPriority = summaries.filter(s => s.importance === 'medium');

    let summary = '📧 今日邮件摘要\n\n';
    
    if (highPriority.length > 0) {
      summary += '🔴 重要邮件:\n';
      highPriority.forEach(s => {
        summary += `   • ${s.subject} - ${s.sender}\n`;
      });
      summary += '\n';
    }

    if (mediumPriority.length > 0) {
      summary += '🟡 普通邮件:\n';
      mediumPriority.forEach(s => {
        summary += `   • ${s.subject} - ${s.sender}\n`;
      });
    }

    summary += `\n共 ${summaries.length} 封邮件`;
    return summary;
  }

  private formatJobUpdate(updates: any[]): string {
    let summary = '💼 求职申请更新\n\n';
    updates.forEach(update => {
      summary += `${update.company} - ${update.position}\n`;
      summary += `   状态: ${update.status}\n`;
      summary += `   更新时间: ${update.lastUpdated}\n\n`;
    });
    return summary;
  }

  private async broadcastToUsers(type: string, message: string): Promise<void> {
    const testUserId = 'test_user';
    const platforms: ('wechat' | 'telegram')[] = ['telegram', 'wechat'];

    for (const platform of platforms) {
      try {
        await this.messageGateway.sendResponse(testUserId, platform, message);
      } catch (error) {
        this.logger.warn(`Failed to broadcast to ${platform}`, error);
      }
    }
  }

  stop() {
    this.jobs.forEach(job => job.stop());
    this.logger.info('Task scheduler stopped');
  }
}
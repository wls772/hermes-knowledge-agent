import { MemoryManager } from '../memory/memory-manager';
import { SkillManager } from '../skill/skill-manager';
import { OpenAIAdapter } from '../llm/openai-adapter';
import { EmailService } from '../services/email-service';
import { NewsService } from '../services/news-service';
import { JobTracker } from '../services/job-tracker';
import { Message } from '../types';
import { Logger } from '../utils/logger';

export class MessageHandler {
  private memoryManager: MemoryManager;
  private skillManager: SkillManager;
  private llm: OpenAIAdapter;
  private emailService: EmailService;
  private newsService: NewsService;
  private jobTracker: JobTracker;
  private logger = new Logger('MessageHandler');

  constructor(
    memoryManager: MemoryManager,
    skillManager: SkillManager,
    llm: OpenAIAdapter,
    emailService: EmailService,
    newsService: NewsService,
    jobTracker: JobTracker
  ) {
    this.memoryManager = memoryManager;
    this.skillManager = skillManager;
    this.llm = llm;
    this.emailService = emailService;
    this.newsService = newsService;
    this.jobTracker = jobTracker;
  }

  async handle(message: Message): Promise<string> {
    const content = message.content.toLowerCase();

    if (content.includes('邮件') || content.includes('email')) {
      return await this.handleEmailRequest(message);
    }

    if (content.includes('新闻') || content.includes('简报')) {
      return await this.handleNewsRequest(message);
    }

    if (content.includes('求职') || content.includes('工作')) {
      return await this.handleJobRequest(message);
    }

    if (content.includes('技能') || content.includes('skill')) {
      return await this.handleSkillRequest(message);
    }

    if (content.includes('记忆') || content.includes('memory')) {
      return await this.handleMemoryRequest(message);
    }

    return await this.handleGeneralRequest(message);
  }

  private async handleEmailRequest(message: Message): Promise<string> {
    if (message.content.includes('摘要') || message.content.includes('summary')) {
      const summaries = await this.emailService.getEmailSummaries(5);
      if (summaries.length === 0) {
        return '暂无新邮件。';
      }
      return this.formatEmailSummaries(summaries);
    }

    return '请问您需要处理什么邮件相关的任务？\n- 获取邮件摘要\n- 发送邮件\n- 搜索邮件';
  }

  private async handleNewsRequest(message: Message): Promise<string> {
    const categories = this.extractCategories(message.content);
    const articles = await this.newsService.getNewsBrief(categories);
    
    if (articles.length === 0) {
      return '暂无新闻简报。';
    }

    return this.formatNewsBrief(articles);
  }

  private async handleJobRequest(message: Message): Promise<string> {
    if (message.content.includes('状态') || message.content.includes('status')) {
      const applications = await this.jobTracker.getApplications();
      return this.formatJobStatus(applications);
    }

    if (message.content.includes('添加') || message.content.includes('add')) {
      const { company, position } = this.extractJobInfo(message.content);
      await this.jobTracker.addApplication(company, position);
      return `已添加职位申请：${company} - ${position}`;
    }

    return '请问您需要处理什么求职相关的任务？\n- 查看申请状态\n- 添加新申请\n- 更新申请状态';
  }

  private async handleSkillRequest(message: Message): Promise<string> {
    if (message.content.includes('列表') || message.content.includes('list')) {
      const skills = await this.skillManager.getAllSkills();
      return skills.map(s => `${s.name} - ${s.description}`).join('\n');
    }

    if (message.content.includes('学习') || message.content.includes('learn')) {
      return '请描述您想要学习的技能，我会记录下来。';
    }

    return '请问您需要处理什么技能相关的任务？\n- 查看技能列表\n- 搜索技能\n- 学习新技能';
  }

  private async handleMemoryRequest(message: Message): Promise<string> {
    if (message.content.includes('搜索') || message.content.includes('search')) {
      const query = message.content.replace(/(搜索|search)/g, '').trim();
      const memories = await this.memoryManager.retrieveRelevantMemories(query, message.userId, 3);
      return memories.map(m => m.content).join('\n\n');
    }

    if (message.content.includes('清除') || message.content.includes('clear')) {
      this.memoryManager.clearUserMemory(message.userId);
      return '已清除您的对话记忆。';
    }

    return '请问您需要处理什么记忆相关的任务？\n- 搜索记忆\n- 清除记忆';
  }

  private async handleGeneralRequest(message: Message): Promise<string> {
    const context = this.memoryManager.getConversationContext(message.userId);
    const prompt = `
Context: ${context}

User: ${message.content}

Please provide a helpful response.
`;

    return await this.llm.generateContent(prompt);
  }

  private extractCategories(content: string): string[] {
    const categoryMap: Record<string, string> = {
      '科技': 'technology',
      '财经': 'finance',
      '娱乐': 'entertainment',
      '体育': 'sports',
      '政治': 'politics',
    };

    return Object.entries(categoryMap)
      .filter(([chinese]) => content.includes(chinese))
      .map(([, english]) => english);
  }

  private extractJobInfo(content: string): { company: string; position: string } {
    const companyMatch = content.match(/公司[\s：:]([\u4e00-\u9fa5a-zA-Z0-9]+)/);
    const positionMatch = content.match(/职位[\s：:]([\u4e00-\u9fa5a-zA-Z0-9]+)/);

    return {
      company: companyMatch?.[1] || '未知公司',
      position: positionMatch?.[1] || '未知职位',
    };
  }

  private formatEmailSummaries(summaries: any[]): string {
    return summaries.map((s, i) => 
      `${i + 1}. [${s.importance.toUpperCase()}] ${s.subject}\n   发件人: ${s.sender}\n   摘要: ${s.summary}\n`
    ).join('\n');
  }

  private formatNewsBrief(articles: any[]): string {
    return articles.map((a, i) => 
      `${i + 1}. ${a.title}\n   来源: ${a.source}\n   ${a.summary}\n   ${a.url}\n`
    ).join('\n');
  }

  private formatJobStatus(applications: any[]): string {
    if (applications.length === 0) return '暂无职位申请记录。';
    
    return applications.map((a, i) => 
      `${i + 1}. ${a.company} - ${a.position}\n   状态: ${this.getStatusText(a.status)}\n   申请日期: ${a.appliedDate.toLocaleDateString()}\n`
    ).join('\n');
  }

  private getStatusText(status: string): string {
    const statusMap: Record<string, string> = {
      applied: '已申请',
      interview: '面试中',
      offer: '已录取',
      rejected: '已拒绝',
    };
    return statusMap[status] || status;
  }
}
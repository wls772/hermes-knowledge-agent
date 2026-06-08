import { Agent } from './agent/agent';
import { MemoryManager } from './memory/memory-manager';
import { SkillManager } from './skill/skill-manager';
import { MessageGateway } from './gateway/message-gateway';
import { TaskScheduler } from './scheduler/task-scheduler';
import { VectorStore } from './memory/vector-store';
import { ShortTermMemory } from './memory/short-term-memory';
import { SkillRepository } from './skill/skill-repository';
import { MessageHandler } from './gateway/message-handler';
import { EmailService } from './services/email-service';
import { NewsService } from './services/news-service';
import { JobTracker } from './services/job-tracker';
import { OpenAIAdapter } from './llm/openai-adapter';

export class Container {
  private memoryManager: MemoryManager;
  private skillManager: SkillManager;
  private messageGateway: MessageGateway;
  private taskScheduler: TaskScheduler;
  private agent: Agent;

  async init() {
    const vectorStore = new VectorStore();
    await vectorStore.init();

    const shortTermMemory = new ShortTermMemory();

    const skillRepository = new SkillRepository();
    await skillRepository.init();

    const llm = new OpenAIAdapter();
    await llm.init();

    this.memoryManager = new MemoryManager(vectorStore, shortTermMemory);
    this.skillManager = new SkillManager(skillRepository, llm);
    
    const emailService = new EmailService();
    const newsService = new NewsService();
    const jobTracker = new JobTracker();

    const messageHandler = new MessageHandler(
      this.memoryManager,
      this.skillManager,
      llm,
      emailService,
      newsService,
      jobTracker
    );

    this.messageGateway = new MessageGateway(messageHandler);
    await this.messageGateway.init();

    this.taskScheduler = new TaskScheduler(
      emailService,
      newsService,
      jobTracker,
      this.messageGateway
    );
    await this.taskScheduler.init();

    this.agent = new Agent(
      this.memoryManager,
      this.skillManager,
      this.messageGateway,
      this.taskScheduler
    );
  }

  getAgent(): Agent {
    return this.agent;
  }

  getMemoryManager(): MemoryManager {
    return this.memoryManager;
  }

  getSkillManager(): SkillManager {
    return this.skillManager;
  }

  getMessageGateway(): MessageGateway {
    return this.messageGateway;
  }

  getTaskScheduler(): TaskScheduler {
    return this.taskScheduler;
  }
}
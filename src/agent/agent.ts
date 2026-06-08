import { MemoryManager } from '../memory/memory-manager';
import { SkillManager } from '../skill/skill-manager';
import { MessageGateway } from '../gateway/message-gateway';
import { TaskScheduler } from '../scheduler/task-scheduler';
import { ReActEngine } from './react-engine';
import { OpenAIAdapter } from '../llm/openai-adapter';
import { Logger } from '../utils/logger';
import { Message } from '../types';

export class Agent {
  private memoryManager: MemoryManager;
  private skillManager: SkillManager;
  private messageGateway: MessageGateway;
  private taskScheduler: TaskScheduler;
  private reActEngine: ReActEngine;
  private llm: OpenAIAdapter;
  private logger = new Logger('Agent');

  constructor(
    memoryManager: MemoryManager,
    skillManager: SkillManager,
    messageGateway: MessageGateway,
    taskScheduler: TaskScheduler
  ) {
    this.memoryManager = memoryManager;
    this.skillManager = skillManager;
    this.messageGateway = messageGateway;
    this.taskScheduler = taskScheduler;
    this.llm = new OpenAIAdapter();
    this.reActEngine = new ReActEngine(memoryManager, skillManager, this.llm);
  }

  async start() {
    this.messageGateway.onMessage(async (message: Message) => {
      await this.handleMessage(message);
    });

    this.logger.info('Agent started successfully');
  }

  async handleMessage(message: Message): Promise<void> {
    try {
      await this.memoryManager.addMessage(message);

      const { finalAnswer, thoughts } = await this.reActEngine.execute(
        message.content,
        message.userId
      );

      await this.messageGateway.sendResponse(message.userId, message.platform, finalAnswer);

      await this.learnFromInteraction(message.content, thoughts, finalAnswer);

    } catch (error) {
      this.logger.error('Failed to handle message', error);
      await this.messageGateway.sendResponse(
        message.userId,
        message.platform,
        'Sorry, I encountered an error while processing your request.'
      );
    }
  }

  private async learnFromInteraction(
    query: string,
    thoughts: { thought: string; action: string; actionInput: string; observation: string; isFinal: boolean }[],
    result: string
  ): Promise<void> {
    if (thoughts.length > 1) {
      const executionSteps = thoughts
        .filter(t => !t.isFinal)
        .map(t => `${t.action}: ${t.actionInput}`);

      await this.skillManager.learnFromExperience(query, executionSteps, result, true);
    }
  }

  async sendNotification(userId: string, platform: 'wechat' | 'telegram' | 'web', message: string): Promise<void> {
    await this.messageGateway.sendResponse(userId, platform, message);
  }

  stop() {
    this.logger.info('Agent stopping...');
  }
}
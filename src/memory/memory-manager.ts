import { VectorStore } from './vector-store';
import { ShortTermMemory } from './short-term-memory';
import { MemoryEntry, MemoryMetadata, Message } from '../types';
import { Logger } from '../utils/logger';
import { OpenAIAdapter } from '../llm/openai-adapter';
import { v4 as uuidv4 } from 'uuid';

export class MemoryManager {
  private vectorStore: VectorStore;
  private shortTermMemory: ShortTermMemory;
  private llm: OpenAIAdapter;
  private logger = new Logger('MemoryManager');

  constructor(vectorStore: VectorStore, shortTermMemory: ShortTermMemory) {
    this.vectorStore = vectorStore;
    this.shortTermMemory = shortTermMemory;
    this.llm = new OpenAIAdapter();
  }

  async addMessage(message: Message): Promise<void> {
    this.shortTermMemory.addMessage(message);
    
    if (message.type === 'text' && message.content.length > 0) {
      await this.persistToLongTerm(message);
    }
  }

  private async persistToLongTerm(message: Message): Promise<void> {
    try {
      const embedding = await this.llm.createEmbedding(message.content);
      
      const entry: MemoryEntry = {
        id: uuidv4(),
        content: message.content,
        embedding,
        metadata: {
          userId: message.userId,
          source: message.platform,
          tags: ['message', message.type],
        },
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await this.vectorStore.upsertMemory(entry);
      this.logger.debug(`Persisted message to long-term memory: ${message.id}`);
    } catch (error) {
      this.logger.error('Failed to persist message to long-term memory', error);
    }
  }

  async retrieveRelevantMemories(
    query: string,
    userId: string,
    topK: number = 5
  ): Promise<MemoryEntry[]> {
    try {
      const embedding = await this.llm.createEmbedding(query);
      return await this.vectorStore.queryMemories(embedding, userId, topK);
    } catch (error) {
      this.logger.error('Failed to retrieve relevant memories', error);
      return [];
    }
  }

  getRecentMessages(userId: string, count: number = 10): Message[] {
    return this.shortTermMemory.getRecentMessages(userId, count);
  }

  getConversationContext(userId: string): string {
    const recentMessages = this.shortTermMemory.getRecentMessages(userId, 20);
    return recentMessages.map(m => `[${m.timestamp.toISOString()}] ${m.content}`).join('\n');
  }

  clearUserMemory(userId: string): void {
    this.shortTermMemory.clearHistory(userId);
    this.logger.info(`Cleared memory for user ${userId}`);
  }
}
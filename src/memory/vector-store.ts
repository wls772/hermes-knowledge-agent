import { Pinecone } from '@pinecone-database/pinecone';
import { config } from '../config';
import { Logger } from '../utils/logger';
import { MemoryEntry, MemoryMetadata } from '../types';

export class VectorStore {
  private pinecone: Pinecone | null = null;
  private index: any = null;
  private logger = new Logger('VectorStore');

  async init() {
    try {
      this.pinecone = new Pinecone({
        apiKey: config.pinecone.apiKey,
        environment: config.pinecone.environment,
      });

      this.index = await this.pinecone.Index(config.pinecone.indexName);
      this.logger.info('Vector store initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize vector store', error);
      throw error;
    }
  }

  async upsertMemory(entry: MemoryEntry): Promise<void> {
    try {
      await this.index.upsert([{
        id: entry.id,
        values: entry.embedding,
        metadata: {
          userId: entry.metadata.userId,
          source: entry.metadata.source,
          tags: entry.metadata.tags.join(','),
          content: entry.content,
          createdAt: entry.createdAt.toISOString(),
        },
      }]);
    } catch (error) {
      this.logger.error('Failed to upsert memory', error);
      throw error;
    }
  }

  async queryMemories(
    embedding: number[],
    userId: string,
    topK: number = 5
  ): Promise<MemoryEntry[]> {
    try {
      const result = await this.index.query({
        vector: embedding,
        topK,
        filter: { userId },
        includeMetadata: true,
      });

      return result.matches.map((match: any) => ({
        id: match.id,
        content: match.metadata.content,
        embedding: match.values,
        metadata: {
          userId: match.metadata.userId,
          source: match.metadata.source,
          tags: match.metadata.tags?.split(',') || [],
          relevanceScore: match.score,
        },
        createdAt: new Date(match.metadata.createdAt),
        updatedAt: new Date(),
      }));
    } catch (error) {
      this.logger.error('Failed to query memories', error);
      throw error;
    }
  }

  async deleteMemory(id: string): Promise<void> {
    try {
      await this.index.deleteOne(id);
    } catch (error) {
      this.logger.error('Failed to delete memory', error);
      throw error;
    }
  }

  async getMemory(id: string): Promise<MemoryEntry | null> {
    try {
      const result = await this.index.fetch([id]);
      const record = result.records[id];
      if (!record) return null;

      return {
        id: record.id,
        content: record.metadata.content,
        embedding: record.values,
        metadata: {
          userId: record.metadata.userId,
          source: record.metadata.source,
          tags: record.metadata.tags?.split(',') || [],
        },
        createdAt: new Date(record.metadata.createdAt),
        updatedAt: new Date(),
      };
    } catch (error) {
      this.logger.error('Failed to get memory', error);
      throw error;
    }
  }
}
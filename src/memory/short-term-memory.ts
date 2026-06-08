import { Message } from '../types';
import { Logger } from '../utils/logger';

export class ShortTermMemory {
  private messageHistory: Map<string, Message[]> = new Map();
  private maxHistorySize = 50;
  private logger = new Logger('ShortTermMemory');

  addMessage(message: Message): void {
    const history = this.messageHistory.get(message.userId) || [];
    history.push(message);
    
    if (history.length > this.maxHistorySize) {
      history.shift();
    }
    
    this.messageHistory.set(message.userId, history);
    this.logger.debug(`Added message to history for user ${message.userId}`);
  }

  getHistory(userId: string): Message[] {
    return this.messageHistory.get(userId) || [];
  }

  clearHistory(userId: string): void {
    this.messageHistory.delete(userId);
    this.logger.debug(`Cleared history for user ${userId}`);
  }

  getRecentMessages(userId: string, count: number = 10): Message[] {
    const history = this.messageHistory.get(userId) || [];
    return history.slice(-count);
  }

  getHistorySize(userId: string): number {
    return this.messageHistory.get(userId)?.length || 0;
  }
}
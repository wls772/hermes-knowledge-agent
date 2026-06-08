import TelegramBot from 'node-telegram-bot-api';
import { WechatyBuilder } from 'wechaty';
import { MessageHandler } from './message-handler';
import { config } from '../config';
import { Message } from '../types';
import { Logger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

export class MessageGateway {
  private telegramBot: TelegramBot | null = null;
  private wechatBot: any = null;
  private messageHandler: MessageHandler;
  private messageListeners: ((message: Message) => void)[] = [];
  private logger = new Logger('MessageGateway');

  constructor(messageHandler: MessageHandler) {
    this.messageHandler = messageHandler;
  }

  async init() {
    await this.initTelegram();
    await this.initWechat();
    this.logger.info('Message gateway initialized successfully');
  }

  private async initTelegram() {
    if (!config.telegram.botToken) {
      this.logger.warn('Telegram bot token not configured, skipping');
      return;
    }

    try {
      this.telegramBot = new TelegramBot(config.telegram.botToken, { polling: true });

      this.telegramBot.on('message', async (msg) => {
        if (!msg.text) return;

        const message: Message = {
          id: uuidv4(),
          userId: msg.from?.id?.toString() || 'unknown',
          platform: 'telegram',
          content: msg.text,
          timestamp: new Date(),
          type: 'text',
        };

        this.notifyListeners(message);

        const response = await this.messageHandler.handle(message);
        await this.telegramBot!.sendMessage(msg.chat.id, response);
      });

      this.logger.info('Telegram gateway initialized');
    } catch (error) {
      this.logger.error('Failed to initialize Telegram gateway', error);
    }
  }

  private async initWechat() {
    try {
      this.wechatBot = WechatyBuilder.build({
        puppet: config.wechaty.puppet,
        puppetOptions: config.wechaty.token ? { token: config.wechaty.token } : {},
      });

      this.wechatBot.on('message', async (msg: any) => {
        if (msg.self()) return;

        const message: Message = {
          id: uuidv4(),
          userId: msg.from()?.id || 'unknown',
          platform: 'wechat',
          content: msg.text() || '',
          timestamp: new Date(msg.date()),
          type: 'text',
        };

        if (message.content) {
          this.notifyListeners(message);

          const response = await this.messageHandler.handle(message);
          await msg.say(response);
        }
      });

      await this.wechatBot.start();
      this.logger.info('WeChat gateway initialized');
    } catch (error) {
      this.logger.error('Failed to initialize WeChat gateway', error);
    }
  }

  onMessage(listener: (message: Message) => void) {
    this.messageListeners.push(listener);
  }

  private notifyListeners(message: Message) {
    this.messageListeners.forEach(listener => listener(message));
  }

  async sendResponse(userId: string, platform: 'wechat' | 'telegram' | 'web', content: string): Promise<void> {
    try {
      switch (platform) {
        case 'telegram':
          if (this.telegramBot) {
            await this.telegramBot.sendMessage(userId, content);
          }
          break;
        case 'wechat':
          if (this.wechatBot) {
            const contact = await this.wechatBot.Contact.find({ id: userId });
            if (contact) {
              await contact.say(content);
            }
          }
          break;
        default:
          this.logger.debug(`Sending response to ${platform} user ${userId}: ${content}`);
      }
    } catch (error) {
      this.logger.error('Failed to send response', error);
    }
  }
}
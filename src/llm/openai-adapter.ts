import OpenAI from 'openai';
import { config } from '../config';
import { Logger } from '../utils/logger';

export class OpenAIAdapter {
  private client: OpenAI | null = null;
  private logger = new Logger('OpenAIAdapter');

  async init() {
    try {
      this.client = new OpenAI({
        apiKey: config.openai.apiKey,
      });
      this.logger.info('OpenAI adapter initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize OpenAI adapter', error);
      throw error;
    }
  }

  async generateContent(prompt: string, maxTokens: number = 2000): Promise<string> {
    try {
      const response = await this.client!.chat.completions.create({
        model: config.openai.model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: maxTokens,
        temperature: 0.7,
      });

      return response.choices[0].message.content || '';
    } catch (error) {
      this.logger.error('Failed to generate content', error);
      throw error;
    }
  }

  async createEmbedding(text: string): Promise<number[]> {
    try {
      const response = await this.client!.embeddings.create({
        model: 'text-embedding-3-small',
        input: text,
      });

      return response.data[0].embedding;
    } catch (error) {
      this.logger.error('Failed to create embedding', error);
      throw error;
    }
  }

  async generateReActThought(
    prompt: string,
    context: string
  ): Promise<{ thought: string; action: string; actionInput: string }> {
    const reactPrompt = `
You are an AI assistant using the ReAct reasoning framework.

Context:
${context}

User Query: ${prompt}

Please provide your reasoning in the following JSON format:
{
  "thought": "Your reasoning about what to do next",
  "action": "The action to take (one of: search_memory, use_skill, execute_task, finish)",
  "actionInput": "The input for the action"
}

- search_memory: When you need to recall past information
- use_skill: When you have a relevant skill to apply
- execute_task: When you need to perform a specific task
- finish: When the task is complete and you have an answer
`;

    try {
      const response = await this.client!.chat.completions.create({
        model: config.openai.model,
        messages: [{ role: 'user', content: reactPrompt }],
        response_format: { type: 'json_object' },
      });

      const content = response.choices[0].message.content || '{}';
      return JSON.parse(content);
    } catch (error) {
      this.logger.error('Failed to generate ReAct thought', error);
      throw error;
    }
  }

  async summarize(text: string, maxLength: number = 300): Promise<string> {
    const prompt = `
Summarize the following text in ${maxLength} words or less:

${text}

Summary:
`;

    try {
      const response = await this.client!.chat.completions.create({
        model: config.openai.model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: maxLength,
      });

      return response.choices[0].message.content || '';
    } catch (error) {
      this.logger.error('Failed to summarize text', error);
      throw error;
    }
  }
}
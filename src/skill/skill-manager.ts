import { SkillRepository } from './skill-repository';
import { Skill, LearningResult } from '../types';
import { Logger } from '../utils/logger';
import { OpenAIAdapter } from '../llm/openai-adapter';
import { v4 as uuidv4 } from 'uuid';

export class SkillManager {
  private skillRepository: SkillRepository;
  private llm: OpenAIAdapter;
  private logger = new Logger('SkillManager');

  constructor(skillRepository: SkillRepository, llm: OpenAIAdapter) {
    this.skillRepository = skillRepository;
    this.llm = llm;
  }

  async learnFromExperience(
    taskDescription: string,
    executionSteps: string[],
    result: string,
    success: boolean
  ): Promise<LearningResult | null> {
    try {
      if (!success) {
        this.logger.debug('Skipping learning from failed experience');
        return null;
      }

      const skillContent = await this.generateSkillDocument(
        taskDescription,
        executionSteps,
        result
      );

      if (!skillContent) {
        return null;
      }

      const skill: Skill = {
        id: uuidv4(),
        name: this.extractSkillName(taskDescription),
        description: taskDescription,
        content: skillContent,
        category: this.inferCategory(taskDescription),
        usageCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await this.skillRepository.saveSkill(skill);
      
      this.logger.info(`Learned new skill: ${skill.name}`);
      
      return {
        skill,
        improvement: 'New skill created from successful execution',
        confidence: 0.85,
      };
    } catch (error) {
      this.logger.error('Failed to learn from experience', error);
      return null;
    }
  }

  private async generateSkillDocument(
    taskDescription: string,
    executionSteps: string[],
    result: string
  ): Promise<string | null> {
    const prompt = `
You are an AI assistant that learns from successful task executions. 
Your job is to create a detailed, reusable skill document in Markdown format.

Task Description: ${taskDescription}

Execution Steps:
${executionSteps.map((step, i) => `${i + 1}. ${step}`).join('\n')}

Result: ${result}

Please create a comprehensive skill document that includes:
1. Skill Name
2. Purpose/Goal
3. Prerequisites
4. Step-by-Step Procedure
5. Expected Output
6. Tips and Best Practices

Format your response as a valid Markdown document.
`;

    try {
      const response = await this.llm.generateContent(prompt);
      return response;
    } catch (error) {
      this.logger.error('Failed to generate skill document', error);
      return null;
    }
  }

  private extractSkillName(taskDescription: string): string {
    const name = taskDescription.substring(0, 50).trim();
    return name.endsWith('.') ? name.slice(0, -1) : name;
  }

  private inferCategory(taskDescription: string): string {
    const categories = [
      { name: 'data_processing', keywords: ['data', 'process', 'clean', 'analyze', 'extract'] },
      { name: 'reporting', keywords: ['report', 'summarize', 'generate', 'document'] },
      { name: 'communication', keywords: ['email', 'message', 'send', 'notify'] },
      { name: 'research', keywords: ['research', 'search', 'find', 'information'] },
      { name: 'automation', keywords: ['automate', 'schedule', 'cron', 'task'] },
    ];

    const lowerDesc = taskDescription.toLowerCase();
    for (const category of categories) {
      if (category.keywords.some(keyword => lowerDesc.includes(keyword))) {
        return category.name;
      }
    }

    return 'general';
  }

  async getRelevantSkills(query: string): Promise<Skill[]> {
    try {
      return await this.skillRepository.searchSkills(query);
    } catch (error) {
      this.logger.error('Failed to get relevant skills', error);
      return [];
    }
  }

  async getAllSkills(): Promise<Skill[]> {
    try {
      return await this.skillRepository.getAllSkills();
    } catch (error) {
      this.logger.error('Failed to get all skills', error);
      return [];
    }
  }

  async getSkill(id: string): Promise<Skill | null> {
    try {
      return await this.skillRepository.getSkill(id);
    } catch (error) {
      this.logger.error('Failed to get skill', error);
      return null;
    }
  }

  async useSkill(id: string): Promise<void> {
    try {
      await this.skillRepository.incrementUsage(id);
    } catch (error) {
      this.logger.error('Failed to increment skill usage', error);
    }
  }
}
import mongoose from 'mongoose';
import { config } from '../config';
import { Skill } from '../types';
import { Logger } from '../utils/logger';

const SkillSchema = new mongoose.Schema<Skill>({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  description: { type: String, required: true },
  content: { type: String, required: true },
  category: { type: String, required: true },
  usageCount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

const SkillModel = mongoose.model<Skill>('Skill', SkillSchema);

export class SkillRepository {
  private logger = new Logger('SkillRepository');

  async init() {
    try {
      await mongoose.connect(config.mongodb.uri);
      this.logger.info('Skill repository initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize skill repository', error);
      throw error;
    }
  }

  async saveSkill(skill: Skill): Promise<void> {
    try {
      await SkillModel.findOneAndUpdate({ id: skill.id }, skill, { upsert: true });
      this.logger.debug(`Saved skill: ${skill.name}`);
    } catch (error) {
      this.logger.error('Failed to save skill', error);
      throw error;
    }
  }

  async getSkill(id: string): Promise<Skill | null> {
    try {
      return await SkillModel.findOne({ id });
    } catch (error) {
      this.logger.error('Failed to get skill', error);
      throw error;
    }
  }

  async getAllSkills(): Promise<Skill[]> {
    try {
      return await SkillModel.find();
    } catch (error) {
      this.logger.error('Failed to get all skills', error);
      throw error;
    }
  }

  async getSkillsByCategory(category: string): Promise<Skill[]> {
    try {
      return await SkillModel.find({ category });
    } catch (error) {
      this.logger.error('Failed to get skills by category', error);
      throw error;
    }
  }

  async deleteSkill(id: string): Promise<void> {
    try {
      await SkillModel.deleteOne({ id });
      this.logger.debug(`Deleted skill: ${id}`);
    } catch (error) {
      this.logger.error('Failed to delete skill', error);
      throw error;
    }
  }

  async incrementUsage(id: string): Promise<void> {
    try {
      await SkillModel.findOneAndUpdate(
        { id },
        { $inc: { usageCount: 1 }, updatedAt: new Date() }
      );
    } catch (error) {
      this.logger.error('Failed to increment usage', error);
      throw error;
    }
  }

  async searchSkills(query: string): Promise<Skill[]> {
    try {
      return await SkillModel.find({
        $or: [
          { name: { $regex: query, $options: 'i' } },
          { description: { $regex: query, $options: 'i' } },
          { content: { $regex: query, $options: 'i' } },
        ],
      });
    } catch (error) {
      this.logger.error('Failed to search skills', error);
      throw error;
    }
  }
}
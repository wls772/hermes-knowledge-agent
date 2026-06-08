import mongoose from 'mongoose';
import { config } from '../config';
import { JobApplication } from '../types';
import { Logger } from '../utils/logger';

const JobApplicationSchema = new mongoose.Schema<JobApplication>({
  id: { type: String, required: true, unique: true },
  company: { type: String, required: true },
  position: { type: String, required: true },
  status: { 
    type: String, 
    enum: ['applied', 'interview', 'offer', 'rejected'],
    default: 'applied'
  },
  appliedDate: { type: Date, default: Date.now },
  lastUpdated: { type: Date, default: Date.now },
  notes: { type: [String], default: [] },
});

const JobApplicationModel = mongoose.model<JobApplication>('JobApplication', JobApplicationSchema);

export class JobTracker {
  private logger = new Logger('JobTracker');

  async init() {
    try {
      if (mongoose.connection.readyState === 0) {
        await mongoose.connect(config.mongodb.uri);
      }
      this.logger.info('Job tracker initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize job tracker', error);
      throw error;
    }
  }

  async addApplication(company: string, position: string): Promise<void> {
    try {
      const application: JobApplication = {
        id: `${company}-${position}-${Date.now()}`,
        company,
        position,
        status: 'applied',
        appliedDate: new Date(),
        lastUpdated: new Date(),
        notes: [],
      };

      await JobApplicationModel.create(application);
      this.logger.info(`Added job application: ${company} - ${position}`);
    } catch (error) {
      this.logger.error('Failed to add job application', error);
      throw error;
    }
  }

  async getApplications(): Promise<JobApplication[]> {
    try {
      return await JobApplicationModel.find().sort({ appliedDate: -1 });
    } catch (error) {
      this.logger.error('Failed to get job applications', error);
      throw error;
    }
  }

  async updateStatus(id: string, status: JobApplication['status']): Promise<void> {
    try {
      await JobApplicationModel.findOneAndUpdate(
        { id },
        { status, lastUpdated: new Date() }
      );
      this.logger.info(`Updated job application status: ${id} -> ${status}`);
    } catch (error) {
      this.logger.error('Failed to update job application status', error);
      throw error;
    }
  }

  async addNote(id: string, note: string): Promise<void> {
    try {
      await JobApplicationModel.findOneAndUpdate(
        { id },
        { $push: { notes: note }, lastUpdated: new Date() }
      );
      this.logger.info(`Added note to job application: ${id}`);
    } catch (error) {
      this.logger.error('Failed to add note to job application', error);
      throw error;
    }
  }

  async checkForUpdates(): Promise<JobApplication[]> {
    try {
      const twoDaysAgo = new Date();
      twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

      return await JobApplicationModel.find({
        status: { $in: ['applied', 'interview'] },
        lastUpdated: { $lt: twoDaysAgo },
      });
    } catch (error) {
      this.logger.error('Failed to check for job updates', error);
      throw error;
    }
  }

  async deleteApplication(id: string): Promise<void> {
    try {
      await JobApplicationModel.deleteOne({ id });
      this.logger.info(`Deleted job application: ${id}`);
    } catch (error) {
      this.logger.error('Failed to delete job application', error);
      throw error;
    }
  }
}
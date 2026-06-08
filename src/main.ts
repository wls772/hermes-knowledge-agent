import 'dotenv/config';
import { Container } from './container';
import { Logger } from './utils/logger';

async function bootstrap() {
  const logger = new Logger('Main');
  logger.info('Starting Hermes Knowledge Agent...');

  try {
    const container = new Container();
    await container.init();
    
    const agent = container.getAgent();
    await agent.start();

    logger.info('Hermes Knowledge Agent started successfully');
  } catch (error) {
    logger.error('Failed to start Hermes Knowledge Agent', error);
    process.exit(1);
  }
}

bootstrap();
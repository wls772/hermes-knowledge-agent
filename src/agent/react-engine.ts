import { MemoryManager } from '../memory/memory-manager';
import { SkillManager } from '../skill/skill-manager';
import { OpenAIAdapter } from '../llm/openai-adapter';
import { ReActThought } from '../types';
import { Logger } from '../utils/logger';

export class ReActEngine {
  private memoryManager: MemoryManager;
  private skillManager: SkillManager;
  private llm: OpenAIAdapter;
  private logger = new Logger('ReActEngine');
  private maxThoughts = 10;

  constructor(
    memoryManager: MemoryManager,
    skillManager: SkillManager,
    llm: OpenAIAdapter
  ) {
    this.memoryManager = memoryManager;
    this.skillManager = skillManager;
    this.llm = llm;
  }

  async execute(
    userQuery: string,
    userId: string
  ): Promise<{ finalAnswer: string; thoughts: ReActThought[] }> {
    const thoughts: ReActThought[] = [];
    let currentContext = '';

    for (let i = 0; i < this.maxThoughts; i++) {
      try {
        const thought = await this.generateThought(userQuery, currentContext, userId);
        thoughts.push(thought);

        this.logger.debug(`Thought ${i + 1}: ${thought.thought}`);

        if (thought.isFinal) {
          return { finalAnswer: thought.observation, thoughts };
        }

        const observation = await this.executeAction(thought.action, thought.actionInput, userId);
        currentContext += `\nStep ${i + 1}: ${thought.thought}\nAction: ${thought.action}\nObservation: ${observation}\n`;

      } catch (error) {
        this.logger.error('Error in ReAct execution', error);
        return { 
          finalAnswer: 'An error occurred while processing your request.', 
          thoughts 
        };
      }
    }

    return { 
      finalAnswer: 'I need more information to complete this task. Please provide additional details.', 
      thoughts 
    };
  }

  private async generateThought(
    userQuery: string,
    context: string,
    userId: string
  ): Promise<ReActThought> {
    const conversationContext = this.memoryManager.getConversationContext(userId);
    
    const prompt = `
You are an AI assistant using the ReAct reasoning framework.

Conversation History:
${conversationContext}

Execution Context:
${context}

User Query: ${userQuery}

Please provide your reasoning step by step in the following format:

Thought: [Your reasoning about what to do next]
Action: [search_memory|use_skill|execute_task|finish]
Action Input: [The input for the action]

If you have a final answer, use action "finish" and provide the answer in Action Input.
`;

    const response = await this.llm.generateContent(prompt);
    return this.parseThoughtResponse(response);
  }

  private parseThoughtResponse(response: string): ReActThought {
    const thoughtMatch = response.match(/Thought:\s*(.+)/);
    const actionMatch = response.match(/Action:\s*(\w+)/);
    const actionInputMatch = response.match(/Action Input:\s*(.+)/);

    const action = actionMatch?.[1] || 'finish';
    const isFinal = action === 'finish';

    return {
      thought: thoughtMatch?.[1] || '',
      action,
      actionInput: actionInputMatch?.[1] || '',
      observation: '',
      isFinal,
    };
  }

  private async executeAction(
    action: string,
    actionInput: string,
    userId: string
  ): Promise<string> {
    switch (action) {
      case 'search_memory':
        return await this.searchMemory(actionInput, userId);
      case 'use_skill':
        return await this.useSkill(actionInput);
      case 'execute_task':
        return await this.executeTask(actionInput);
      case 'finish':
        return actionInput;
      default:
        return `Unknown action: ${action}`;
    }
  }

  private async searchMemory(query: string, userId: string): Promise<string> {
    const memories = await this.memoryManager.retrieveRelevantMemories(query, userId, 3);
    
    if (memories.length === 0) {
      return 'No relevant memories found.';
    }

    return memories.map((m, i) => 
      `${i + 1}. ${m.content.substring(0, 100)}... (relevance: ${(m.metadata.relevanceScore || 0).toFixed(2)})`
    ).join('\n');
  }

  private async useSkill(skillId: string): Promise<string> {
    const skill = await this.skillManager.getSkill(skillId);
    
    if (!skill) {
      return `Skill not found: ${skillId}`;
    }

    await this.skillManager.useSkill(skillId);
    return `Applied skill: ${skill.name}`;
  }

  private async executeTask(taskDescription: string): Promise<string> {
    return `Task executed: ${taskDescription}`;
  }
}
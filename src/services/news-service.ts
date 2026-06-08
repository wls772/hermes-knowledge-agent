import axios from 'axios';
import { convert } from 'html-to-text';
import { NewsArticle } from '../types';
import { Logger } from '../utils/logger';
import { OpenAIAdapter } from '../llm/openai-adapter';

export class NewsService {
  private llm: OpenAIAdapter;
  private logger = new Logger('NewsService');

  private newsSources = {
    technology: [
      { url: 'https://tech.sina.com.cn/', name: '新浪科技' },
      { url: 'https://www.techweb.com.cn/', name: 'TechWeb' },
    ],
    finance: [
      { url: 'https://finance.sina.com.cn/', name: '新浪财经' },
      { url: 'https://www.eastmoney.com/', name: '东方财富网' },
    ],
  };

  constructor() {
    this.llm = new OpenAIAdapter();
  }

  async getNewsBrief(categories: string[]): Promise<NewsArticle[]> {
    const articles: NewsArticle[] = [];
    
    for (const category of categories) {
      const sources = this.newsSources[category as keyof typeof this.newsSources];
      if (!sources) continue;

      for (const source of sources) {
        try {
          const categoryArticles = await this.fetchFromSource(source.url, source.name, category);
          articles.push(...categoryArticles);
        } catch (error) {
          this.logger.error(`Failed to fetch news from ${source.name}`, error);
        }
      }
    }

    return articles.slice(0, 10);
  }

  private async fetchFromSource(url: string, sourceName: string, category: string): Promise<NewsArticle[]> {
    try {
      const response = await axios.get(url);
      const html = response.data;
      const articles = this.parseArticles(html, sourceName, category);
      return articles;
    } catch (error) {
      this.logger.error(`Failed to fetch from ${url}`, error);
      return [];
    }
  }

  private parseArticles(html: string, sourceName: string, category: string): NewsArticle[] {
    const text = convert(html, {
      wordwrap: false,
      selectors: [
        { selector: 'a', options: { ignoreHref: true } },
      ],
    });

    const lines = text.split('\n').filter(line => line.trim().length > 0);
    const articles: NewsArticle[] = [];

    for (let i = 0; i < lines.length; i++) {
      if (lines[i].length > 10 && lines[i].length < 100) {
        articles.push({
          id: `${sourceName}-${i}`,
          title: lines[i].trim(),
          source: sourceName,
          url: '#',
          summary: lines[i + 1] || '',
          publishedAt: new Date(),
          category,
        });
        i++;
      }
    }

    return articles.slice(0, 5);
  }

  async summarizeArticle(url: string): Promise<string> {
    try {
      const response = await axios.get(url);
      const text = convert(response.data);
      return await this.llm.summarize(text, 200);
    } catch (error) {
      this.logger.error(`Failed to summarize article ${url}`, error);
      return '';
    }
  }
}
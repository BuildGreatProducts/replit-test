import { 
  type NewsSource, 
  type InsertNewsSource,
  type Article,
  type InsertArticle,
  type Episode,
  type InsertEpisode,
  type UserPreferences,
  type InsertUserPreferences
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // News Sources
  getNewsSources(): Promise<NewsSource[]>;
  getActiveNewsSources(): Promise<NewsSource[]>;
  getNewsSource(id: string): Promise<NewsSource | undefined>;
  createNewsSource(source: InsertNewsSource): Promise<NewsSource>;
  updateNewsSource(id: string, updates: Partial<NewsSource>): Promise<NewsSource | undefined>;
  deleteNewsSource(id: string): Promise<boolean>;

  // Articles
  getArticles(): Promise<Article[]>;
  getRecentArticles(limit?: number): Promise<Article[]>;
  getArticlesBySource(sourceId: string): Promise<Article[]>;
  createArticle(article: InsertArticle): Promise<Article>;
  getArticlesByIds(ids: string[]): Promise<Article[]>;

  // Episodes
  getEpisodes(): Promise<Episode[]>;
  getEpisode(id: string): Promise<Episode | undefined>;
  getRecentEpisodes(limit?: number): Promise<Episode[]>;
  createEpisode(episode: InsertEpisode): Promise<Episode>;
  updateEpisode(id: string, updates: Partial<Episode>): Promise<Episode | undefined>;

  // User Preferences
  getUserPreferences(): Promise<UserPreferences | undefined>;
  updateUserPreferences(preferences: Partial<UserPreferences>): Promise<UserPreferences>;
}

export class MemStorage implements IStorage {
  private newsSources: Map<string, NewsSource>;
  private articles: Map<string, Article>;
  private episodes: Map<string, Episode>;
  private userPreferences: UserPreferences | undefined;

  constructor() {
    this.newsSources = new Map();
    this.articles = new Map();
    this.episodes = new Map();
    this.userPreferences = undefined;

    // Initialize with some default news sources
    this.initializeDefaultSources();
  }

  private initializeDefaultSources() {
    const defaultSources: InsertNewsSource[] = [
      {
        name: "BBC News",
        url: "http://feeds.bbci.co.uk/news/rss.xml",
        category: "General",
        description: "Breaking news and top stories from BBC",
        isActive: true,
      },
      {
        name: "CNN",
        url: "http://rss.cnn.com/rss/edition.rss",
        category: "General", 
        description: "Latest news from CNN",
        isActive: true,
      },
      {
        name: "Reuters",
        url: "https://feeds.reuters.com/reuters/topNews",
        category: "General",
        description: "Top news from Reuters",
        isActive: true,
      },
      {
        name: "The Guardian",
        url: "https://www.theguardian.com/uk/rss",
        category: "General",
        description: "UK news from The Guardian",
        isActive: true,
      },
      {
        name: "TechCrunch",
        url: "https://techcrunch.com/feed/",
        category: "Technology",
        description: "Latest startup news and technology trends",
        isActive: false,
      },
      {
        name: "Financial Times",
        url: "https://www.ft.com/rss/home",
        category: "Finance",
        description: "Global financial news and market analysis",
        isActive: false,
      },
    ];

    defaultSources.forEach(source => {
      this.createNewsSource(source);
    });
  }

  // News Sources
  async getNewsSources(): Promise<NewsSource[]> {
    return Array.from(this.newsSources.values());
  }

  async getActiveNewsSources(): Promise<NewsSource[]> {
    return Array.from(this.newsSources.values()).filter(source => source.isActive);
  }

  async getNewsSource(id: string): Promise<NewsSource | undefined> {
    return this.newsSources.get(id);
  }

  async createNewsSource(insertSource: InsertNewsSource): Promise<NewsSource> {
    const id = randomUUID();
    const source: NewsSource = {
      ...insertSource,
      id,
      description: insertSource.description || null,
      isActive: insertSource.isActive || false,
      lastFetched: null,
      createdAt: new Date(),
    };
    this.newsSources.set(id, source);
    return source;
  }

  async updateNewsSource(id: string, updates: Partial<NewsSource>): Promise<NewsSource | undefined> {
    const source = this.newsSources.get(id);
    if (!source) return undefined;

    const updatedSource = { ...source, ...updates };
    this.newsSources.set(id, updatedSource);
    return updatedSource;
  }

  async deleteNewsSource(id: string): Promise<boolean> {
    return this.newsSources.delete(id);
  }

  // Articles
  async getArticles(): Promise<Article[]> {
    return Array.from(this.articles.values());
  }

  async getRecentArticles(limit: number = 50): Promise<Article[]> {
    return Array.from(this.articles.values())
      .sort((a, b) => b.fetchedAt.getTime() - a.fetchedAt.getTime())
      .slice(0, limit);
  }

  async getArticlesBySource(sourceId: string): Promise<Article[]> {
    return Array.from(this.articles.values()).filter(article => article.sourceId === sourceId);
  }

  async createArticle(insertArticle: InsertArticle): Promise<Article> {
    const id = randomUUID();
    const article: Article = {
      ...insertArticle,
      id,
      description: insertArticle.description || null,
      content: insertArticle.content || null,
      fetchedAt: new Date(),
    };
    this.articles.set(id, article);
    return article;
  }

  async getArticlesByIds(ids: string[]): Promise<Article[]> {
    return ids.map(id => this.articles.get(id)).filter(Boolean) as Article[];
  }

  // Episodes
  async getEpisodes(): Promise<Episode[]> {
    return Array.from(this.episodes.values());
  }

  async getEpisode(id: string): Promise<Episode | undefined> {
    return this.episodes.get(id);
  }

  async getRecentEpisodes(limit: number = 10): Promise<Episode[]> {
    return Array.from(this.episodes.values())
      .sort((a, b) => b.generatedAt.getTime() - a.generatedAt.getTime())
      .slice(0, limit);
  }

  async createEpisode(insertEpisode: InsertEpisode): Promise<Episode> {
    const id = randomUUID();
    const episode: Episode = {
      ...insertEpisode,
      id,
      description: insertEpisode.description || null,
      audioUrl: insertEpisode.audioUrl || null,
      duration: insertEpisode.duration || null,
      status: insertEpisode.status || "pending",
      articleIds: (insertEpisode.articleIds || []) as string[],
      generatedAt: new Date(),
    };
    this.episodes.set(id, episode);
    return episode;
  }

  async updateEpisode(id: string, updates: Partial<Episode>): Promise<Episode | undefined> {
    const episode = this.episodes.get(id);
    if (!episode) return undefined;

    const updatedEpisode = { ...episode, ...updates };
    this.episodes.set(id, updatedEpisode);
    return updatedEpisode;
  }

  // User Preferences
  async getUserPreferences(): Promise<UserPreferences | undefined> {
    if (!this.userPreferences) {
      // Create default preferences
      this.userPreferences = {
        id: randomUUID(),
        autoGenerate: true,
        generationTime: "06:00",
        voiceType: "professional_male",
        episodeDuration: 600,
      };
    }
    return this.userPreferences;
  }

  async updateUserPreferences(preferences: Partial<UserPreferences>): Promise<UserPreferences> {
    const current = await this.getUserPreferences();
    this.userPreferences = { ...current!, ...preferences };
    return this.userPreferences;
  }
}

export const storage = new MemStorage();

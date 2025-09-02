import { 
  type NewsSource, 
  type InsertNewsSource,
  type Article,
  type InsertArticle,
  type Episode,
  type InsertEpisode,
  type UserPreferences,
  type InsertUserPreferences,
  type User,
  type UpsertUser,
  type UserSource,
  type InsertUserSource,
  newsSources,
  articles,
  episodes,
  userPreferences,
  users,
  userSources
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // User Sources
  getUserSources(userId: string): Promise<UserSource[]>;
  createUserSource(userSource: InsertUserSource): Promise<UserSource>;
  deleteUserSource(userId: string, sourceId: string): Promise<boolean>;
  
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
  getEpisodes(userId?: string): Promise<Episode[]>;
  getEpisode(id: string): Promise<Episode | undefined>;
  getRecentEpisodes(userId: string, limit?: number): Promise<Episode[]>;
  createEpisode(episode: InsertEpisode): Promise<Episode>;
  updateEpisode(id: string, updates: Partial<Episode>): Promise<Episode | undefined>;

  // User Preferences
  getUserPreferences(userId: string): Promise<UserPreferences | undefined>;
  updateUserPreferences(userId: string, preferences: Partial<UserPreferences>): Promise<UserPreferences>;
}

export class DatabaseStorage implements IStorage {
  // User operations (required for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // User Sources
  async getUserSources(userId: string): Promise<UserSource[]> {
    return await db.select().from(userSources).where(eq(userSources.userId, userId));
  }

  async createUserSource(userSource: InsertUserSource): Promise<UserSource> {
    const [created] = await db.insert(userSources).values(userSource).returning();
    return created;
  }

  async deleteUserSource(userId: string, sourceId: string): Promise<boolean> {
    const result = await db.delete(userSources)
      .where(and(eq(userSources.userId, userId), eq(userSources.sourceId, sourceId)));
    return true;
  }

  // News Sources
  async getNewsSources(): Promise<NewsSource[]> {
    return await db.select().from(newsSources);
  }

  async getActiveNewsSources(): Promise<NewsSource[]> {
    return await db.select().from(newsSources).where(eq(newsSources.isActive, true));
  }

  async getNewsSource(id: string): Promise<NewsSource | undefined> {
    const [source] = await db.select().from(newsSources).where(eq(newsSources.id, id));
    return source;
  }

  async createNewsSource(insertSource: InsertNewsSource): Promise<NewsSource> {
    const [source] = await db.insert(newsSources).values(insertSource).returning();
    return source;
  }

  async updateNewsSource(id: string, updates: Partial<NewsSource>): Promise<NewsSource | undefined> {
    const [updated] = await db.update(newsSources)
      .set(updates)
      .where(eq(newsSources.id, id))
      .returning();
    return updated;
  }

  async deleteNewsSource(id: string): Promise<boolean> {
    await db.delete(newsSources).where(eq(newsSources.id, id));
    return true;
  }

  // Articles
  async getArticles(): Promise<Article[]> {
    return await db.select().from(articles);
  }

  async getRecentArticles(limit: number = 50): Promise<Article[]> {
    return await db.select().from(articles)
      .orderBy(desc(articles.fetchedAt))
      .limit(limit);
  }

  async getArticlesBySource(sourceId: string): Promise<Article[]> {
    return await db.select().from(articles).where(eq(articles.sourceId, sourceId));
  }

  async createArticle(insertArticle: InsertArticle): Promise<Article> {
    const [article] = await db.insert(articles).values(insertArticle).returning();
    return article;
  }

  async getArticlesByIds(ids: string[]): Promise<Article[]> {
    if (ids.length === 0) return [];
    const results = await Promise.all(
      ids.map(id => db.select().from(articles).where(eq(articles.id, id)))
    );
    return results.flat();
  }

  // Episodes
  async getEpisodes(userId?: string): Promise<Episode[]> {
    if (userId) {
      return await db.select().from(episodes).where(eq(episodes.userId, userId));
    }
    return await db.select().from(episodes);
  }

  async getEpisode(id: string): Promise<Episode | undefined> {
    const [episode] = await db.select().from(episodes).where(eq(episodes.id, id));
    return episode;
  }

  async getRecentEpisodes(userId: string, limit: number = 10): Promise<Episode[]> {
    return await db.select().from(episodes)
      .where(eq(episodes.userId, userId))
      .orderBy(desc(episodes.generatedAt))
      .limit(limit);
  }

  async createEpisode(insertEpisode: InsertEpisode): Promise<Episode> {
    const [episode] = await db.insert(episodes).values([insertEpisode]).returning();
    return episode;
  }

  async updateEpisode(id: string, updates: Partial<Episode>): Promise<Episode | undefined> {
    const [updated] = await db.update(episodes)
      .set(updates)
      .where(eq(episodes.id, id))
      .returning();
    return updated;
  }

  // User Preferences
  async getUserPreferences(userId: string): Promise<UserPreferences | undefined> {
    const [prefs] = await db.select().from(userPreferences).where(eq(userPreferences.userId, userId));
    return prefs;
  }

  async updateUserPreferences(userId: string, preferences: Partial<UserPreferences>): Promise<UserPreferences> {
    const existing = await this.getUserPreferences(userId);
    
    if (existing) {
      const [updated] = await db.update(userPreferences)
        .set(preferences)
        .where(eq(userPreferences.userId, userId))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(userPreferences)
        .values({ ...preferences, userId })
        .returning();
      return created;
    }
  }
}

// In-memory storage for development (kept for backwards compatibility)
export class MemStorage implements IStorage {
  // User operations (required for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    // Mock implementation for in-memory storage
    return undefined;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    // Mock implementation for in-memory storage
    return {
      id: userData.id || randomUUID(),
      email: userData.email || null,
      firstName: userData.firstName || null,
      lastName: userData.lastName || null,
      profileImageUrl: userData.profileImageUrl || null,
      hasCompletedOnboarding: userData.hasCompletedOnboarding || false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  // User Sources
  private userSources: Map<string, UserSource[]> = new Map();

  async getUserSources(userId: string): Promise<UserSource[]> {
    return this.userSources.get(userId) || [];
  }

  async createUserSource(userSource: InsertUserSource): Promise<UserSource> {
    const sources = this.userSources.get(userSource.userId) || [];
    const newSource: UserSource = {
      ...userSource,
      id: `${Date.now()}`,
      isActive: userSource.isActive ?? true,
      createdAt: new Date(),
    };
    sources.push(newSource);
    this.userSources.set(userSource.userId, sources);
    return newSource;
  }

  async deleteUserSource(userId: string, sourceId: string): Promise<boolean> {
    const sources = this.userSources.get(userId) || [];
    const filtered = sources.filter(s => s.sourceId !== sourceId);
    this.userSources.set(userId, filtered);
    return true;
  }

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
  async getEpisodes(userId?: string): Promise<Episode[]> {
    if (userId) {
      return Array.from(this.episodes.values()).filter(e => (e as any).userId === userId);
    }
    return Array.from(this.episodes.values());
  }

  async getEpisode(id: string): Promise<Episode | undefined> {
    return this.episodes.get(id);
  }

  async getRecentEpisodes(userId: string, limit: number = 10): Promise<Episode[]> {
    return Array.from(this.episodes.values())
      .filter(e => (e as any).userId === userId)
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
  private userPreferencesMap: Map<string, UserPreferences> = new Map();

  async getUserPreferences(userId: string): Promise<UserPreferences | undefined> {
    let prefs = this.userPreferencesMap.get(userId);
    if (!prefs) {
      // Create default preferences
      prefs = {
        id: `${Date.now()}`,
        userId,
        autoGenerate: true,
        generationTime: "06:00",
        voiceType: "professional_male",
        episodeDuration: 600,
      };
      this.userPreferencesMap.set(userId, prefs);
    }
    return prefs;
  }

  async updateUserPreferences(userId: string, preferences: Partial<UserPreferences>): Promise<UserPreferences> {
    const current = await this.getUserPreferences(userId);
    const updated = { ...current!, ...preferences };
    this.userPreferencesMap.set(userId, updated);
    return updated;
  }
}

// Use DatabaseStorage for production
export const storage = new DatabaseStorage();

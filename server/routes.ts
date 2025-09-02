import type { Express } from "express";
import { createServer, type Server } from "http";
import express from "express";
import { storage } from "./storage";
import { podcastGenerator } from "./services/podcastGenerator";
import { rssParser } from "./services/rssParser";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { 
  insertNewsSourceSchema, 
  insertUserPreferencesSchema 
} from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Serve static audio files
  app.use('/audio', express.static('public/audio'));

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // News Sources Routes - Public sources for onboarding
  app.get("/api/sources", async (req, res) => {
    try {
      const sources = await storage.getNewsSources();
      res.json(sources);
    } catch (error) {
      console.error("Error fetching sources:", error);
      res.status(500).json({ error: "Failed to fetch news sources" });
    }
  });

  // User's active sources
  app.get("/api/sources/active", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const userSources = await storage.getUserSources(userId);
      const sourceIds = userSources.filter(us => us.isActive).map(us => us.sourceId);
      
      const allSources = await storage.getNewsSources();
      const activeSources = allSources.filter(s => sourceIds.includes(s.id));
      
      res.json(activeSources);
    } catch (error) {
      console.error("Error fetching active sources:", error);
      res.status(500).json({ error: "Failed to fetch active news sources" });
    }
  });

  // User source management
  app.post("/api/user/sources/:sourceId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { sourceId } = req.params;
      
      const source = await storage.createUserSource({
        userId,
        sourceId,
        isActive: true
      });
      
      res.status(201).json(source);
    } catch (error) {
      console.error("Error adding user source:", error);
      res.status(500).json({ error: "Failed to add user source" });
    }
  });

  app.delete("/api/user/sources/:sourceId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { sourceId } = req.params;
      
      await storage.deleteUserSource(userId, sourceId);
      res.status(204).send();
    } catch (error) {
      console.error("Error removing user source:", error);
      res.status(500).json({ error: "Failed to remove user source" });
    }
  });

  // Complete onboarding
  app.post("/api/user/complete-onboarding", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.upsertUser({
        id: userId,
        hasCompletedOnboarding: true
      });
      res.json(user);
    } catch (error) {
      console.error("Error completing onboarding:", error);
      res.status(500).json({ error: "Failed to complete onboarding" });
    }
  });

  // Admin source management (for adding new sources to the system)
  app.post("/api/sources", isAuthenticated, async (req, res) => {
    try {
      const sourceData = insertNewsSourceSchema.parse(req.body);
      const source = await storage.createNewsSource(sourceData);
      res.status(201).json(source);
    } catch (error) {
      console.error("Error creating source:", error);
      res.status(400).json({ error: "Invalid source data" });
    }
  });

  app.patch("/api/sources/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const source = await storage.updateNewsSource(id, updates);
      
      if (!source) {
        return res.status(404).json({ error: "News source not found" });
      }
      
      res.json(source);
    } catch (error) {
      console.error("Error updating source:", error);
      res.status(500).json({ error: "Failed to update news source" });
    }
  });

  app.delete("/api/sources/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteNewsSource(id);
      
      if (!deleted) {
        return res.status(404).json({ error: "News source not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting source:", error);
      res.status(500).json({ error: "Failed to delete news source" });
    }
  });

  // Episodes Routes - User specific
  app.get("/api/episodes", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const episodes = await storage.getEpisodes(userId);
      res.json(episodes);
    } catch (error) {
      console.error("Error fetching episodes:", error);
      res.status(500).json({ error: "Failed to fetch episodes" });
    }
  });

  app.get("/api/episodes/recent", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const limit = parseInt(req.query.limit as string) || 10;
      const episodes = await storage.getRecentEpisodes(userId, limit);
      res.json(episodes);
    } catch (error) {
      console.error("Error fetching recent episodes:", error);
      res.status(500).json({ error: "Failed to fetch recent episodes" });
    }
  });

  app.get("/api/episodes/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const episode = await storage.getEpisode(id);
      
      if (!episode) {
        return res.status(404).json({ error: "Episode not found" });
      }
      
      // Check if episode belongs to user
      const userId = req.user.claims.sub;
      if (episode.userId !== userId) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      res.json(episode);
    } catch (error) {
      console.error("Error fetching episode:", error);
      res.status(500).json({ error: "Failed to fetch episode" });
    }
  });

  // Podcast Generation Routes - User specific
  app.post("/api/generate", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      console.log("Starting podcast generation for user:", userId);
      const episodeId = await podcastGenerator.generateDailyPodcast(userId);
      res.json({ episodeId, message: "Podcast generated successfully" });
    } catch (error) {
      console.error("Error generating podcast:", error);
      res.status(500).json({ error: `Failed to generate podcast: ${error}` });
    }
  });

  app.post("/api/generate/custom", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { sourceIds } = req.body;
      
      if (!sourceIds || !Array.isArray(sourceIds)) {
        return res.status(400).json({ error: "sourceIds array is required" });
      }
      
      const episodeId = await podcastGenerator.generatePodcastFromSources(sourceIds, userId);
      res.json({ episodeId, message: "Custom podcast generated successfully" });
    } catch (error) {
      console.error("Error generating custom podcast:", error);
      res.status(500).json({ error: `Failed to generate custom podcast: ${error}` });
    }
  });

  // Articles Routes
  app.get("/api/articles", isAuthenticated, async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 50;
      const articles = await storage.getRecentArticles(limit);
      res.json(articles);
    } catch (error) {
      console.error("Error fetching articles:", error);
      res.status(500).json({ error: "Failed to fetch articles" });
    }
  });

  app.get("/api/articles/source/:sourceId", isAuthenticated, async (req, res) => {
    try {
      const { sourceId } = req.params;
      const articles = await storage.getArticlesBySource(sourceId);
      res.json(articles);
    } catch (error) {
      console.error("Error fetching articles by source:", error);
      res.status(500).json({ error: "Failed to fetch articles by source" });
    }
  });

  // User Preferences Routes - User specific
  app.get("/api/preferences", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      let preferences = await storage.getUserPreferences(userId);
      
      // Create default preferences if they don't exist
      if (!preferences) {
        preferences = await storage.updateUserPreferences(userId, {
          autoGenerate: true,
          generationTime: "06:00",
          voiceType: "professional_male",
          episodeDuration: 600
        });
      }
      
      res.json(preferences);
    } catch (error) {
      console.error("Error fetching preferences:", error);
      res.status(500).json({ error: "Failed to fetch user preferences" });
    }
  });

  app.patch("/api/preferences", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const updates = req.body;
      const preferences = await storage.updateUserPreferences(userId, updates);
      res.json(preferences);
    } catch (error) {
      console.error("Error updating preferences:", error);
      res.status(500).json({ error: "Failed to update user preferences" });
    }
  });

  // RSS Testing Route - Admin only
  app.post("/api/test-rss", isAuthenticated, async (req, res) => {
    try {
      const { url, sourceId } = req.body;
      
      if (!url || !sourceId) {
        return res.status(400).json({ error: "URL and sourceId are required" });
      }
      
      const articles = await rssParser.fetchArticlesFromFeed(url, sourceId);
      res.json({ articles: articles.slice(0, 5), total: articles.length });
    } catch (error) {
      console.error("Error testing RSS feed:", error);
      res.status(500).json({ error: `Failed to test RSS feed: ${error}` });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
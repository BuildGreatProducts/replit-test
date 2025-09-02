import type { Express } from "express";
import { createServer, type Server } from "http";
import express from "express";
import { storage } from "./storage";
import { podcastGenerator } from "./services/podcastGenerator";
import { rssParser } from "./services/rssParser";
import { 
  insertNewsSourceSchema, 
  insertUserPreferencesSchema 
} from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Serve static audio files
  app.use('/audio', express.static('public/audio'));

  // News Sources Routes
  app.get("/api/sources", async (req, res) => {
    try {
      const sources = await storage.getNewsSources();
      res.json(sources);
    } catch (error) {
      console.error("Error fetching sources:", error);
      res.status(500).json({ error: "Failed to fetch news sources" });
    }
  });

  app.get("/api/sources/active", async (req, res) => {
    try {
      const sources = await storage.getActiveNewsSources();
      res.json(sources);
    } catch (error) {
      console.error("Error fetching active sources:", error);
      res.status(500).json({ error: "Failed to fetch active news sources" });
    }
  });

  app.post("/api/sources", async (req, res) => {
    try {
      const sourceData = insertNewsSourceSchema.parse(req.body);
      const source = await storage.createNewsSource(sourceData);
      res.status(201).json(source);
    } catch (error) {
      console.error("Error creating source:", error);
      res.status(400).json({ error: "Invalid source data" });
    }
  });

  app.patch("/api/sources/:id", async (req, res) => {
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

  app.delete("/api/sources/:id", async (req, res) => {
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

  // Episodes Routes
  app.get("/api/episodes", async (req, res) => {
    try {
      const episodes = await storage.getEpisodes();
      res.json(episodes);
    } catch (error) {
      console.error("Error fetching episodes:", error);
      res.status(500).json({ error: "Failed to fetch episodes" });
    }
  });

  app.get("/api/episodes/recent", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const episodes = await storage.getRecentEpisodes(limit);
      res.json(episodes);
    } catch (error) {
      console.error("Error fetching recent episodes:", error);
      res.status(500).json({ error: "Failed to fetch recent episodes" });
    }
  });

  app.get("/api/episodes/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const episode = await storage.getEpisode(id);
      
      if (!episode) {
        return res.status(404).json({ error: "Episode not found" });
      }
      
      res.json(episode);
    } catch (error) {
      console.error("Error fetching episode:", error);
      res.status(500).json({ error: "Failed to fetch episode" });
    }
  });

  // Podcast Generation Routes
  app.post("/api/generate", async (req, res) => {
    try {
      console.log("Starting podcast generation...");
      const episodeId = await podcastGenerator.generateDailyPodcast();
      res.json({ episodeId, message: "Podcast generated successfully" });
    } catch (error) {
      console.error("Error generating podcast:", error);
      res.status(500).json({ error: `Failed to generate podcast: ${error}` });
    }
  });

  app.post("/api/generate/custom", async (req, res) => {
    try {
      const { sourceIds } = req.body;
      
      if (!sourceIds || !Array.isArray(sourceIds)) {
        return res.status(400).json({ error: "sourceIds array is required" });
      }
      
      const episodeId = await podcastGenerator.generatePodcastFromSources(sourceIds);
      res.json({ episodeId, message: "Custom podcast generated successfully" });
    } catch (error) {
      console.error("Error generating custom podcast:", error);
      res.status(500).json({ error: `Failed to generate custom podcast: ${error}` });
    }
  });

  // Articles Routes
  app.get("/api/articles", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 50;
      const articles = await storage.getRecentArticles(limit);
      res.json(articles);
    } catch (error) {
      console.error("Error fetching articles:", error);
      res.status(500).json({ error: "Failed to fetch articles" });
    }
  });

  app.get("/api/articles/source/:sourceId", async (req, res) => {
    try {
      const { sourceId } = req.params;
      const articles = await storage.getArticlesBySource(sourceId);
      res.json(articles);
    } catch (error) {
      console.error("Error fetching articles by source:", error);
      res.status(500).json({ error: "Failed to fetch articles by source" });
    }
  });

  // User Preferences Routes
  app.get("/api/preferences", async (req, res) => {
    try {
      const preferences = await storage.getUserPreferences();
      res.json(preferences);
    } catch (error) {
      console.error("Error fetching preferences:", error);
      res.status(500).json({ error: "Failed to fetch user preferences" });
    }
  });

  app.patch("/api/preferences", async (req, res) => {
    try {
      const updates = req.body;
      const preferences = await storage.updateUserPreferences(updates);
      res.json(preferences);
    } catch (error) {
      console.error("Error updating preferences:", error);
      res.status(500).json({ error: "Failed to update user preferences" });
    }
  });

  // RSS Testing Route
  app.post("/api/test-rss", async (req, res) => {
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

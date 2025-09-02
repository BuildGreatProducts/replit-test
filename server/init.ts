import { storage } from "./storage";
import type { InsertNewsSource } from "@shared/schema";

export async function initializeDatabase() {
  try {
    // Check if we already have news sources
    const existingSources = await storage.getNewsSources();
    
    if (existingSources.length === 0) {
      console.log("Initializing default news sources...");
      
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
        {
          name: "NPR News",
          url: "https://feeds.npr.org/1001/rss.xml",
          category: "General",
          description: "National Public Radio news",
          isActive: false,
        },
        {
          name: "Axios",
          url: "https://api.axios.com/feed/",
          category: "General",
          description: "Smart brevity news",
          isActive: false,
        },
      ];

      for (const source of defaultSources) {
        try {
          await storage.createNewsSource(source);
          console.log(`Added news source: ${source.name}`);
        } catch (error) {
          console.error(`Error adding source ${source.name}:`, error);
        }
      }
      
      console.log("Default news sources initialized successfully");
    } else {
      console.log(`Found ${existingSources.length} existing news sources`);
    }
  } catch (error) {
    console.error("Error initializing database:", error);
  }
}
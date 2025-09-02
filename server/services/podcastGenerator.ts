import { storage } from '../storage';
import { rssParser } from './rssParser';
import { openaiService } from './openaiService';
import { elevenLabsService } from './elevenLabsService';
import type { InsertEpisode } from '@shared/schema';

export class PodcastGeneratorService {
  async generateDailyPodcast(userId: string): Promise<string> {
    try {
      console.log('Starting daily podcast generation...');

      // Get user's active news sources
      const userSources = await storage.getUserSources(userId);
      const activeSourceIds = userSources.filter(us => us.isActive).map(us => us.sourceId);
      
      if (activeSourceIds.length === 0) {
        throw new Error('No active news sources found. Please select news sources.');
      }

      const allSources = await storage.getNewsSources();
      const activeSources = allSources.filter(s => activeSourceIds.includes(s.id));

      console.log(`Found ${activeSources.length} active sources`);

      // Fetch latest articles
      const sourceUrls = activeSources.map(source => ({
        id: source.id,
        url: source.url
      }));

      const articles = await rssParser.fetchAllActiveSources(sourceUrls);
      console.log(`Fetched ${articles.length} articles`);

      // Store articles in database
      const storedArticles = [];
      for (const article of articles.slice(0, 20)) { // Limit to recent articles
        try {
          const stored = await storage.createArticle(article);
          storedArticles.push(stored);
        } catch (error) {
          console.error('Error storing article:', error);
          // Continue with other articles
        }
      }

      if (storedArticles.length === 0) {
        throw new Error('No articles could be processed');
      }

      // Update last fetched time for sources
      for (const source of activeSources) {
        await storage.updateNewsSource(source.id, {
          lastFetched: new Date()
        });
      }

      // Summarize articles with OpenAI
      console.log('Generating podcast script...');
      const articleData = storedArticles.map(article => ({
        title: article.title,
        content: article.content || article.description || '',
        url: article.url
      }));
      
      console.log(`Sending ${articleData.length} articles to OpenAI for script generation`);
      const {
        podcastScript,
        episodeTitle,
        episodeDescription
      } = await openaiService.summarizeArticles(articleData);
      
      console.log(`Generated script: "${episodeTitle}" (${podcastScript.length} chars)`);

      // Create episode record
      const episode: InsertEpisode = {
        userId,
        title: episodeTitle,
        description: episodeDescription,
        articleIds: storedArticles.map(a => a.id),
        status: 'generating'
      };

      const createdEpisode = await storage.createEpisode(episode);
      console.log('Episode created:', createdEpisode.id);

      // Generate speech with ElevenLabs
      console.log('Generating audio...');
      const preferences = await storage.getUserPreferences(userId);
      const voiceId = elevenLabsService.getVoiceIdByType(preferences?.voiceType || 'professional_male');
      
      console.log(`Using voice ID: ${voiceId} for speech generation`);
      const audioUrl = await elevenLabsService.generateSpeech(podcastScript, voiceId);
      console.log(`Audio generated and saved at: ${audioUrl}`);
      
      const duration = await elevenLabsService.getAudioDuration(audioUrl);
      console.log(`Audio duration: ${duration} seconds`);

      // Update episode with audio details
      await storage.updateEpisode(createdEpisode.id, {
        audioUrl,
        duration,
        status: 'completed'
      });

      console.log('Podcast generation completed successfully');
      return createdEpisode.id;

    } catch (error) {
      console.error('Error generating podcast:', error);
      
      // Try to update episode status to failed if we have an episode
      try {
        const failedEpisodes = await storage.getEpisodes(userId);
        const latestEpisode = failedEpisodes.find(ep => ep.status === 'generating');
        if (latestEpisode) {
          await storage.updateEpisode(latestEpisode.id, {
            status: 'failed'
          });
          console.log(`Updated episode ${latestEpisode.id} status to failed`);
        }
      } catch (updateError) {
        console.error('Failed to update episode status:', updateError);
      }
      
      throw error;
    }
  }

  async generatePodcastFromSources(sourceIds: string[], userId: string): Promise<string> {
    try {
      const sources = [];
      for (const id of sourceIds) {
        const source = await storage.getNewsSource(id);
        if (source) {
          sources.push(source);
        }
      }

      if (sources.length === 0) {
        throw new Error('No valid sources found');
      }

      // Similar process but for specific sources
      const sourceUrls = sources.map(source => ({
        id: source.id,
        url: source.url
      }));

      const articles = await rssParser.fetchAllActiveSources(sourceUrls);
      
      const storedArticles = [];
      for (const article of articles.slice(0, 15)) {
        try {
          const stored = await storage.createArticle(article);
          storedArticles.push(stored);
        } catch (error) {
          console.error('Error storing article:', error);
        }
      }

      const {
        podcastScript,
        episodeTitle,
        episodeDescription
      } = await openaiService.summarizeArticles(
        storedArticles.map(article => ({
          title: article.title,
          content: article.content || article.description || '',
          url: article.url
        }))
      );

      const episode: InsertEpisode = {
        userId,
        title: episodeTitle,
        description: episodeDescription,
        articleIds: storedArticles.map(a => a.id),
        status: 'generating'
      };

      const createdEpisode = await storage.createEpisode(episode);

      const preferences = await storage.getUserPreferences(userId);
      const voiceId = elevenLabsService.getVoiceIdByType(preferences?.voiceType || 'professional_male');
      
      const audioUrl = await elevenLabsService.generateSpeech(podcastScript, voiceId);
      const duration = await elevenLabsService.getAudioDuration(audioUrl);

      await storage.updateEpisode(createdEpisode.id, {
        audioUrl,
        duration,
        status: 'completed'
      });

      return createdEpisode.id;

    } catch (error) {
      console.error('Error generating custom podcast:', error);
      throw error;
    }
  }
}

export const podcastGenerator = new PodcastGeneratorService();

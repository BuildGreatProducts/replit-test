import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import EpisodeCard from "@/components/EpisodeCard";
import SourceCard from "@/components/SourceCard";
import AudioPlayer from "@/components/AudioPlayer";
import { useToast } from "@/hooks/use-toast";
import { Calendar, Clock, Newspaper, Play, Settings, TrendingUp } from "lucide-react";
import type { Episode, NewsSource, UserPreferences } from "@shared/schema";

export default function Dashboard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch recent episodes
  const { data: episodes = [], isLoading: episodesLoading } = useQuery<Episode[]>({
    queryKey: ["/api/episodes/recent"],
  });

  // Fetch active sources
  const { data: activeSources = [], isLoading: sourcesLoading } = useQuery<NewsSource[]>({
    queryKey: ["/api/sources/active"],
  });

  // Fetch user preferences
  const { data: preferences, isLoading: preferencesLoading } = useQuery<UserPreferences>({
    queryKey: ["/api/preferences"],
  });

  // Generate podcast mutation
  const generateMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to generate podcast");
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Podcast Generation Started",
        description: "Your daily podcast is being generated. This may take a few minutes.",
      });
      // Refetch episodes after generation
      queryClient.invalidateQueries({ queryKey: ["/api/episodes"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Generation Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Update preferences mutation
  const updatePreferencesMutation = useMutation({
    mutationFn: async (updates: Partial<UserPreferences>) => {
      const response = await fetch("/api/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!response.ok) throw new Error("Failed to update preferences");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/preferences"] });
      toast({
        title: "Preferences Updated",
        description: "Your settings have been saved.",
      });
    },
  });

  const todayEpisode = episodes.find(episode => {
    const today = new Date();
    const episodeDate = new Date(episode.generatedAt);
    return (
      episodeDate.getDate() === today.getDate() &&
      episodeDate.getMonth() === today.getMonth() &&
      episodeDate.getFullYear() === today.getFullYear()
    );
  });

  const recentEpisodes = episodes.filter(episode => episode.id !== todayEpisode?.id).slice(0, 3);

  const handleAutoGenerateToggle = (checked: boolean) => {
    updatePreferencesMutation.mutate({ autoGenerate: checked });
  };

  const generateStats = () => {
    const thisWeekEpisodes = episodes.filter(episode => {
      const episodeDate = new Date(episode.generatedAt);
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return episodeDate >= weekAgo;
    });

    const totalListeningTime = thisWeekEpisodes.reduce((total, episode) => 
      total + (episode.duration || 0), 0
    );

    const totalArticles = thisWeekEpisodes.reduce((total, episode) => 
      total + episode.articleIds.length, 0
    );

    return {
      episodesCount: thisWeekEpisodes.length,
      listeningTime: Math.floor(totalListeningTime / 60), // Convert to minutes
      articlesCount: totalArticles,
      activeSources: activeSources.length,
    };
  };

  const stats = generateStats();

  if (episodesLoading || sourcesLoading || preferencesLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <Skeleton className="h-96 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
          <div className="space-y-8">
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="dashboard-page">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column - Main Content */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Today's Podcast */}
          {todayEpisode ? (
            <EpisodeCard 
              episode={todayEpisode} 
              isToday={true}
              data-testid="today-episode-card"
            />
          ) : (
            <Card data-testid="no-episode-card">
              <CardContent className="p-6">
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl">🎙️</span>
                  </div>
                  <h3 className="text-xl font-semibold mb-2">No Episode Today</h3>
                  <p className="text-muted-foreground mb-4">
                    Generate your daily podcast from the latest news sources.
                  </p>
                  <Button 
                    onClick={() => generateMutation.mutate()}
                    disabled={generateMutation.isPending}
                    className="bg-primary text-primary-foreground hover:bg-primary/90"
                    data-testid="button-generate-today"
                  >
                    {generateMutation.isPending ? "Generating..." : "Generate Today's Podcast"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
          
          {/* Recent Episodes */}
          <Card data-testid="recent-episodes-section">
            <CardHeader>
              <CardTitle className="text-2xl font-bold">Recent Episodes</CardTitle>
            </CardHeader>
            <CardContent>
              {recentEpisodes.length > 0 ? (
                <div className="space-y-4">
                  {recentEpisodes.map(episode => (
                    <EpisodeCard 
                      key={episode.id} 
                      episode={episode} 
                      compact={true}
                    />
                  ))}
                  <Button 
                    variant="ghost" 
                    className="w-full mt-4"
                    onClick={() => window.location.href = '/library'}
                    data-testid="button-view-all-episodes"
                  >
                    View All Episodes
                  </Button>
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No episodes yet. Generate your first podcast!
                </div>
              )}
            </CardContent>
          </Card>
        </div>
        
        {/* Right Column - Sidebar */}
        <div className="space-y-8">
          
          {/* Generation Status */}
          <Card data-testid="generation-status-card">
            <CardHeader>
              <CardTitle className="text-lg flex items-center">
                <Settings className="w-5 h-5 mr-2" />
                Generation Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Next Episode</span>
                <span className="text-sm font-medium text-primary">
                  Tomorrow {preferences?.generationTime || "6:00 AM"}
                </span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Auto Generate</span>
                <Switch
                  checked={preferences?.autoGenerate || false}
                  onCheckedChange={handleAutoGenerateToggle}
                  disabled={updatePreferencesMutation.isPending}
                  data-testid="switch-auto-generate"
                />
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Voice</span>
                <span className="text-sm font-medium">
                  {preferences?.voiceType === 'professional_male' && 'Professional Male'}
                  {preferences?.voiceType === 'professional_female' && 'Professional Female'}
                  {preferences?.voiceType === 'casual_male' && 'Casual Male'}
                  {preferences?.voiceType === 'casual_female' && 'Casual Female'}
                </span>
              </div>
              
              <Button 
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={() => generateMutation.mutate()}
                disabled={generateMutation.isPending}
                data-testid="button-generate-now"
              >
                {generateMutation.isPending ? "Generating..." : "Generate Now"}
              </Button>
            </CardContent>
          </Card>
          
          {/* Active Sources */}
          <Card data-testid="active-sources-card">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Active Sources</CardTitle>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => window.location.href = '/sources'}
                  data-testid="button-manage-sources"
                >
                  Manage
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {activeSources.length > 0 ? (
                <div className="space-y-3">
                  {activeSources.slice(0, 4).map(source => (
                    <div key={source.id} className="flex items-center space-x-3 p-3 bg-muted rounded-lg">
                      <Newspaper className="w-6 h-6 text-primary" />
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-medium truncate" data-testid={`text-active-source-${source.id}`}>
                          {source.name}
                        </h4>
                        <p className="text-xs text-muted-foreground">
                          Updated {source.lastFetched ? 'recently' : 'never'}
                        </p>
                      </div>
                      <div className="w-2 h-2 bg-primary rounded-full" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4 text-muted-foreground text-sm">
                  No active sources. Add some sources to get started.
                </div>
              )}
            </CardContent>
          </Card>
          
          {/* Quick Stats */}
          <Card data-testid="quick-stats-card">
            <CardHeader>
              <CardTitle className="text-lg flex items-center">
                <TrendingUp className="w-5 h-5 mr-2" />
                This Week
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-2xl font-bold text-primary" data-testid="stat-episodes-count">
                      {stats.episodesCount}
                    </p>
                    <p className="text-sm text-muted-foreground">Episodes Generated</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold" data-testid="stat-listening-time">
                      {stats.listeningTime}m
                    </p>
                    <p className="text-sm text-muted-foreground">Total Listening</p>
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-2xl font-bold text-chart-2" data-testid="stat-articles-count">
                      {stats.articlesCount}
                    </p>
                    <p className="text-sm text-muted-foreground">Articles Summarized</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-chart-3" data-testid="stat-active-sources">
                      {stats.activeSources}
                    </p>
                    <p className="text-sm text-muted-foreground">Sources Active</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

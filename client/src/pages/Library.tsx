import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import EpisodeCard from "@/components/EpisodeCard";
import AudioPlayer from "@/components/AudioPlayer";
import { useToast } from "@/hooks/use-toast";
import { Search, Filter, Download, Play, Calendar, Clock, Trash2, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Episode } from "@shared/schema";

export default function Library() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [viewMode, setViewMode] = useState<"grid" | "list">("list");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch all episodes
  const { data: episodes = [], isLoading } = useQuery<Episode[]>({
    queryKey: ["/api/episodes"],
  });

  // Generate new podcast mutation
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
        description: "Your new podcast is being generated. This may take a few minutes.",
      });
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

  // Filter and sort episodes
  const filteredAndSortedEpisodes = episodes
    .filter(episode => {
      const matchesSearch = episode.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           episode.description?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === "all" || episode.status === statusFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "newest":
          return new Date(b.generatedAt).getTime() - new Date(a.generatedAt).getTime();
        case "oldest":
          return new Date(a.generatedAt).getTime() - new Date(b.generatedAt).getTime();
        case "duration":
          return (b.duration || 0) - (a.duration || 0);
        case "title":
          return a.title.localeCompare(b.title);
        default:
          return 0;
      }
    });

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(new Date(date));
  };

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getTotalStats = () => {
    const completedEpisodes = episodes.filter(ep => ep.status === 'completed');
    const totalDuration = completedEpisodes.reduce((total, ep) => total + (ep.duration || 0), 0);
    const totalArticles = episodes.reduce((total, ep) => total + ep.articleIds.length, 0);
    
    return {
      totalEpisodes: episodes.length,
      completedEpisodes: completedEpisodes.length,
      totalDuration: Math.floor(totalDuration / 60), // Convert to minutes
      totalArticles
    };
  };

  const stats = getTotalStats();

  const handleDownloadAll = () => {
    const completedEpisodes = episodes.filter(ep => ep.status === 'completed' && ep.audioUrl);
    
    if (completedEpisodes.length === 0) {
      toast({
        title: "No Episodes to Download",
        description: "There are no completed episodes available for download.",
        variant: "destructive",
      });
      return;
    }

    // Download each episode
    completedEpisodes.forEach(episode => {
      if (episode.audioUrl) {
        const link = document.createElement('a');
        link.href = episode.audioUrl;
        link.download = `${episode.title}.mp3`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    });

    toast({
      title: "Download Started",
      description: `Downloading ${completedEpisodes.length} episodes.`,
    });
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-8">
          <Skeleton className="h-16 w-full" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="library-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Podcast Library</h1>
          <p className="text-muted-foreground">
            Your complete collection of AI-generated news podcasts.
          </p>
        </div>
        
        <div className="flex space-x-3 mt-4 sm:mt-0">
          <Button 
            variant="outline"
            onClick={handleDownloadAll}
            disabled={stats.completedEpisodes === 0}
            data-testid="button-download-all"
          >
            <Download className="w-4 h-4 mr-2" />
            Download All
          </Button>
          <Button 
            onClick={() => generateMutation.mutate()}
            disabled={generateMutation.isPending}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
            data-testid="button-generate-new"
          >
            <RefreshCw className={cn("w-4 h-4 mr-2", generateMutation.isPending && "animate-spin")} />
            {generateMutation.isPending ? "Generating..." : "Generate New"}
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card data-testid="stat-total-episodes">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Calendar className="w-6 h-6 text-primary" />
              </div>
              <div className="ml-4">
                <p className="text-2xl font-bold" data-testid="text-total-episodes">
                  {stats.totalEpisodes}
                </p>
                <p className="text-sm text-muted-foreground">Total Episodes</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="stat-completed-episodes">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-chart-2/10 rounded-lg">
                <Play className="w-6 h-6 text-chart-2" />
              </div>
              <div className="ml-4">
                <p className="text-2xl font-bold text-chart-2" data-testid="text-completed-episodes">
                  {stats.completedEpisodes}
                </p>
                <p className="text-sm text-muted-foreground">Ready to Play</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="stat-total-duration">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-chart-3/10 rounded-lg">
                <Clock className="w-6 h-6 text-chart-3" />
              </div>
              <div className="ml-4">
                <p className="text-2xl font-bold text-chart-3" data-testid="text-total-duration">
                  {stats.totalDuration}m
                </p>
                <p className="text-sm text-muted-foreground">Total Content</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="stat-total-articles">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-chart-4/10 rounded-lg">
                <Search className="w-6 h-6 text-chart-4" />
              </div>
              <div className="ml-4">
                <p className="text-2xl font-bold text-chart-4" data-testid="text-total-articles">
                  {stats.totalArticles}
                </p>
                <p className="text-sm text-muted-foreground">Articles Processed</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card className="mb-8" data-testid="search-filters-card">
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Search episodes..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-episodes"
                />
              </div>
            </div>
            
            <div className="flex gap-3">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40" data-testid="select-status-filter">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="generating">Generating</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                </SelectContent>
              </Select>

              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-40" data-testid="select-sort-by">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest First</SelectItem>
                  <SelectItem value="oldest">Oldest First</SelectItem>
                  <SelectItem value="duration">By Duration</SelectItem>
                  <SelectItem value="title">By Title</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Episodes List */}
      <Card data-testid="episodes-list-card">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Episodes ({filteredAndSortedEpisodes.length})</span>
            <div className="flex space-x-2">
              <Button
                variant={viewMode === "list" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("list")}
                data-testid="button-view-list"
              >
                List
              </Button>
              <Button
                variant={viewMode === "grid" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("grid")}
                data-testid="button-view-grid"
              >
                Grid
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredAndSortedEpisodes.length > 0 ? (
            <div className={cn(
              viewMode === "grid" 
                ? "grid grid-cols-1 lg:grid-cols-2 gap-6" 
                : "space-y-4"
            )}>
              {filteredAndSortedEpisodes.map(episode => (
                <EpisodeCard
                  key={episode.id}
                  episode={episode}
                  compact={viewMode === "list"}
                  className={viewMode === "grid" ? "h-full" : ""}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🎙️</span>
              </div>
              <h3 className="text-lg font-semibold mb-2">
                {searchTerm || statusFilter !== "all" ? "No Episodes Found" : "No Episodes Yet"}
              </h3>
              <p className="text-muted-foreground mb-4">
                {searchTerm || statusFilter !== "all" 
                  ? "Try adjusting your search criteria or filters."
                  : "Generate your first podcast to get started."
                }
              </p>
              {!searchTerm && statusFilter === "all" && (
                <Button 
                  onClick={() => generateMutation.mutate()}
                  disabled={generateMutation.isPending}
                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                  data-testid="button-generate-first"
                >
                  {generateMutation.isPending ? "Generating..." : "Generate First Podcast"}
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recently Played Section */}
      {episodes.length > 0 && (
        <Card className="mt-8" data-testid="recently-played-card">
          <CardHeader>
            <CardTitle>Quick Access</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {episodes
                .filter(ep => ep.status === 'completed')
                .slice(0, 3)
                .map(episode => (
                  <div 
                    key={episode.id} 
                    className="p-4 bg-muted rounded-lg hover:bg-muted/80 transition-colors"
                    data-testid={`quick-access-episode-${episode.id}`}
                  >
                    <h4 className="font-medium mb-2 truncate" data-testid={`text-quick-title-${episode.id}`}>
                      {episode.title}
                    </h4>
                    <p className="text-sm text-muted-foreground mb-3">
                      {formatDate(episode.generatedAt)} • {formatDuration(episode.duration)}
                    </p>
                    {episode.audioUrl && (
                      <AudioPlayer 
                        src={episode.audioUrl}
                        title={episode.title}
                        compact={true}
                        showDownload={false}
                      />
                    )}
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

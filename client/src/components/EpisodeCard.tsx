import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import AudioPlayer from "./AudioPlayer";
import { Calendar, Clock, Newspaper, Play, Download } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Episode } from "@shared/schema";

interface EpisodeCardProps {
  episode: Episode;
  isToday?: boolean;
  compact?: boolean;
  className?: string;
}

export default function EpisodeCard({ 
  episode, 
  isToday = false, 
  compact = false,
  className 
}: EpisodeCardProps) {
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }).format(new Date(date));
  };

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-primary text-primary-foreground';
      case 'generating':
        return 'bg-yellow-500 text-white';
      case 'failed':
        return 'bg-destructive text-destructive-foreground';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  if (compact) {
    return (
      <div 
        className={cn(
          "flex items-center space-x-4 p-4 bg-muted rounded-lg hover:bg-muted/80 transition-colors episode-card",
          className
        )}
        data-testid={`episode-card-compact-${episode.id}`}
      >
        <div className="w-16 h-16 bg-primary/20 rounded-lg flex items-center justify-center flex-shrink-0">
          <span className="text-2xl">🎙️</span>
        </div>
        
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-card-foreground truncate" data-testid={`text-episode-title-${episode.id}`}>
            {episode.title}
          </h3>
          <p className="text-sm text-muted-foreground line-clamp-2" data-testid={`text-episode-description-${episode.id}`}>
            {episode.description}
          </p>
          <div className="flex items-center space-x-3 mt-2 text-xs text-muted-foreground">
            <span className="flex items-center">
              <Clock className="w-3 h-3 mr-1" />
              {formatDuration(episode.duration)}
            </span>
            <span className="flex items-center">
              <Calendar className="w-3 h-3 mr-1" />
              {formatDate(episode.generatedAt)}
            </span>
            <span className="flex items-center">
              <Newspaper className="w-3 h-3 mr-1" />
              {episode.articleIds.length} Sources
            </span>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          {episode.audioUrl && episode.status === 'completed' ? (
            <>
              <AudioPlayer
                src={episode.audioUrl}
                title={episode.title}
                compact={true}
                showDownload={false}
                className="w-10"
              />
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-foreground"
                onClick={() => {
                  const link = document.createElement('a');
                  link.href = episode.audioUrl!;
                  link.download = `${episode.title}.mp3`;
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                }}
                data-testid={`button-download-episode-${episode.id}`}
              >
                <Download className="w-4 h-4" />
              </Button>
            </>
          ) : (
            <Badge className={getStatusColor(episode.status)}>
              {episode.status}
            </Badge>
          )}
        </div>
      </div>
    );
  }

  return (
    <Card className={cn("episode-card", className)} data-testid={`episode-card-full-${episode.id}`}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-card-foreground" data-testid={`text-episode-title-full-${episode.id}`}>
              {episode.title}
            </h2>
            {isToday && (
              <Badge className="mt-2 bg-primary text-primary-foreground">
                Today's Episode
              </Badge>
            )}
          </div>
          <Badge className={getStatusColor(episode.status)}>
            {episode.status === 'completed' ? 'Ready' : episode.status}
          </Badge>
        </div>
        
        <div className="flex flex-col md:flex-row gap-6">
          <div className="flex-shrink-0">
            <div className="w-48 h-48 md:w-32 md:h-32 lg:w-48 lg:h-48 bg-primary/20 rounded-lg flex items-center justify-center">
              <span className="text-6xl md:text-4xl lg:text-6xl">🎙️</span>
            </div>
          </div>
          
          <div className="flex-1 min-w-0">
            <p className="text-muted-foreground mb-4 leading-relaxed" data-testid={`text-episode-description-full-${episode.id}`}>
              {episode.description}
            </p>
            
            <div className="flex items-center space-x-4 text-sm text-muted-foreground mb-4">
              <span className="flex items-center">
                <Clock className="w-4 h-4 mr-1" />
                {formatDuration(episode.duration)}
              </span>
              <span className="flex items-center">
                <Calendar className="w-4 h-4 mr-1" />
                {formatDate(episode.generatedAt)}
              </span>
              <span className="flex items-center">
                <Newspaper className="w-4 h-4 mr-1" />
                {episode.articleIds.length} Sources
              </span>
            </div>
            
            {episode.audioUrl && episode.status === 'completed' ? (
              <AudioPlayer 
                src={episode.audioUrl} 
                title={episode.title}
                className="mb-4"
              />
            ) : (
              <div className="bg-muted rounded-lg p-4 mb-4">
                <div className="text-center text-muted-foreground">
                  {episode.status === 'generating' && 'Audio is being generated...'}
                  {episode.status === 'pending' && 'Episode is pending generation'}
                  {episode.status === 'failed' && 'Episode generation failed'}
                </div>
              </div>
            )}
            
            <div className="flex space-x-3">
              <Button 
                variant="outline"
                className="flex-1"
                disabled={episode.status !== 'completed' || !episode.audioUrl}
                onClick={() => {
                  if (episode.audioUrl) {
                    const link = document.createElement('a');
                    link.href = episode.audioUrl;
                    link.download = `${episode.title}.mp3`;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  }
                }}
                data-testid={`button-download-now-${episode.id}`}
              >
                <Download className="w-4 h-4 mr-2" />
                Download Episode
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

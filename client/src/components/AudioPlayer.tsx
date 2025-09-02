import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { useAudioPlayer } from "@/hooks/useAudioPlayer";
import WaveformVisualizer from "./WaveformVisualizer";
import { Download, Play, Pause, SkipBack, SkipForward } from "lucide-react";
import { cn } from "@/lib/utils";

interface AudioPlayerProps {
  src?: string;
  title?: string;
  showDownload?: boolean;
  className?: string;
  compact?: boolean;
}

export default function AudioPlayer({ 
  src, 
  title, 
  showDownload = true, 
  className,
  compact = false 
}: AudioPlayerProps) {
  const {
    isPlaying,
    currentTime,
    duration,
    isLoading,
    toggle,
    seek,
    skipForward,
    skipBackward,
    formatTime,
    progress,
  } = useAudioPlayer({ src });

  const handleProgressChange = (value: number[]) => {
    const newTime = (value[0] / 100) * duration;
    seek(newTime);
  };

  const handleDownload = () => {
    if (src) {
      const link = document.createElement('a');
      link.href = src;
      link.download = title || 'podcast.mp3';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  if (!src) {
    return (
      <div className={cn("bg-muted rounded-lg p-4", className)}>
        <div className="text-center text-muted-foreground">
          No audio available
        </div>
      </div>
    );
  }

  if (compact) {
    return (
      <div className={cn("bg-muted rounded-lg p-3", className)} data-testid="audio-player-compact">
        <div className="flex items-center space-x-3">
          <Button
            size="sm"
            onClick={toggle}
            disabled={isLoading}
            className="w-8 h-8 bg-primary text-primary-foreground hover:bg-primary/90"
            data-testid="button-play-compact"
          >
            {isLoading ? (
              <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-3 h-3" />
            ) : (
              <Play className="w-3 h-3" />
            )}
          </Button>
          
          <div className="flex-1">
            <Slider
              value={[progress]}
              onValueChange={handleProgressChange}
              max={100}
              step={1}
              className="w-full"
              data-testid="slider-progress-compact"
            />
          </div>
          
          <span className="text-xs text-muted-foreground min-w-fit">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("bg-muted rounded-lg p-4 audio-player", className)} data-testid="audio-player-full">
      <div className="flex items-center space-x-4 mb-3">
        <Button
          onClick={toggle}
          disabled={isLoading}
          className="w-10 h-10 bg-primary text-primary-foreground rounded-full hover:bg-primary/90"
          data-testid="button-play-main"
        >
          {isLoading ? (
            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
          ) : isPlaying ? (
            <Pause className="w-4 h-4" />
          ) : (
            <Play className="w-4 h-4" />
          )}
        </Button>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={() => skipBackward(15)}
          disabled={isLoading}
          className="text-muted-foreground hover:text-foreground"
          data-testid="button-skip-back"
        >
          <SkipBack className="w-4 h-4" />
        </Button>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={() => skipForward(15)}
          disabled={isLoading}
          className="text-muted-foreground hover:text-foreground"
          data-testid="button-skip-forward"
        >
          <SkipForward className="w-4 h-4" />
        </Button>
        
        <div className="flex-1">
          <Slider
            value={[progress]}
            onValueChange={handleProgressChange}
            max={100}
            step={0.1}
            className="w-full"
            disabled={isLoading}
            data-testid="slider-progress-main"
          />
        </div>
        
        <span className="text-xs text-muted-foreground min-w-fit">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>
        
        {showDownload && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDownload}
            disabled={isLoading}
            className="text-muted-foreground hover:text-foreground"
            data-testid="button-download"
          >
            <Download className="w-4 h-4" />
          </Button>
        )}
      </div>
      
      <WaveformVisualizer 
        isPlaying={isPlaying} 
        className="mb-2"
      />
    </div>
  );
}

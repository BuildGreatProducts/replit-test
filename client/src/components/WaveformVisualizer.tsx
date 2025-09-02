import { cn } from "@/lib/utils";

interface WaveformVisualizerProps {
  isPlaying?: boolean;
  className?: string;
  barCount?: number;
}

export default function WaveformVisualizer({ 
  isPlaying = false, 
  className,
  barCount = 20 
}: WaveformVisualizerProps) {
  return (
    <div className={cn("flex items-end space-x-1 h-8", className)} data-testid="waveform-visualizer">
      {Array.from({ length: barCount }).map((_, index) => (
        <div
          key={index}
          className={cn(
            "w-1 rounded-full transition-all duration-300",
            isPlaying 
              ? "bg-primary waveform-bar" 
              : "bg-primary/30",
            // Vary the opacity for visual interest
            index % 3 === 0 && "opacity-60",
            index % 5 === 0 && "opacity-80",
          )}
          style={{
            height: isPlaying ? undefined : '4px',
            animationDelay: isPlaying ? `${index * 0.1}s` : undefined,
          }}
          data-testid={`waveform-bar-${index}`}
        />
      ))}
    </div>
  );
}

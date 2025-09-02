import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Newspaper, ExternalLink, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import type { NewsSource } from "@shared/schema";

interface SourceCardProps {
  source: NewsSource;
  onToggle?: (id: string, isActive: boolean) => void;
  showToggle?: boolean;
  className?: string;
}

export default function SourceCard({ 
  source, 
  onToggle, 
  showToggle = true,
  className 
}: SourceCardProps) {
  const formatLastFetched = (date: Date | null) => {
    if (!date) return "Never";
    
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - new Date(date).getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return "Just now";
    if (diffInHours < 24) return `${diffInHours} hours ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays === 1) return "1 day ago";
    if (diffInDays < 7) return `${diffInDays} days ago`;
    
    return new Date(date).toLocaleDateString();
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      'General': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
      'Technology': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
      'Finance': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
      'Science': 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200',
      'Sports': 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
    };
    return colors[category] || 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';
  };

  return (
    <Card 
      className={cn("source-card hover:shadow-md transition-all", className)}
      data-testid={`source-card-${source.id}`}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
              <Newspaper className="w-5 h-5 text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="font-semibold text-card-foreground truncate" data-testid={`text-source-name-${source.id}`}>
                {source.name}
              </h4>
              <Badge 
                variant="secondary" 
                className={cn("text-xs", getCategoryColor(source.category))}
                data-testid={`badge-source-category-${source.id}`}
              >
                {source.category}
              </Badge>
            </div>
          </div>
          
          {source.isActive && (
            <div className="w-2 h-2 bg-primary rounded-full flex-shrink-0" data-testid={`indicator-active-${source.id}`} />
          )}
        </div>
        
        <p className="text-sm text-muted-foreground mb-3 line-clamp-2" data-testid={`text-source-description-${source.id}`}>
          {source.description}
        </p>
        
        <div className="flex items-center justify-between text-xs text-muted-foreground mb-3">
          <span className="flex items-center">
            <Clock className="w-3 h-3 mr-1" />
            Last updated: {formatLastFetched(source.lastFetched)}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-xs"
            onClick={() => window.open(source.url, '_blank')}
            data-testid={`button-visit-source-${source.id}`}
          >
            <ExternalLink className="w-3 h-3 mr-1" />
            Visit
          </Button>
        </div>
        
        {showToggle && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              {source.isActive ? 'Active' : 'Inactive'}
            </span>
            <Switch
              checked={source.isActive}
              onCheckedChange={(checked) => onToggle?.(source.id, checked)}
              data-testid={`switch-source-toggle-${source.id}`}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { apiRequest } from "@/lib/queryClient";
import { Loader2, ChevronRight, Newspaper } from "lucide-react";
import { useLocation } from "wouter";

interface NewsSource {
  id: string;
  name: string;
  url: string;
  category: string;
  description: string | null;
  isActive: boolean;
}

export default function Onboarding() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const [selectedSources, setSelectedSources] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  // Fetch available news sources
  const { data: sources = [], isLoading } = useQuery<NewsSource[]>({
    queryKey: ["/api/sources"],
  });

  // Add source mutation
  const addSourceMutation = useMutation({
    mutationFn: async (sourceId: string) => {
      await apiRequest(`/api/user/sources/${sourceId}`, "POST");
    },
  });

  // Complete onboarding mutation
  const completeOnboardingMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("/api/user/complete-onboarding", "POST");
    },
  });

  // Generate first podcast mutation
  const generatePodcastMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("/api/generate", "POST");
    },
  });

  const handleSourceToggle = (sourceId: string) => {
    setSelectedSources(prev => 
      prev.includes(sourceId) 
        ? prev.filter(id => id !== sourceId)
        : [...prev, sourceId]
    );
  };

  const handleContinue = async () => {
    if (selectedSources.length === 0) {
      toast({
        title: "Select Sources",
        description: "Please select at least one news source to continue.",
        variant: "destructive",
      });
      return;
    }

    try {
      // Add selected sources
      for (const sourceId of selectedSources) {
        await addSourceMutation.mutateAsync(sourceId);
      }

      // Complete onboarding
      await completeOnboardingMutation.mutateAsync();

      // Generate first podcast
      setIsGenerating(true);
      toast({
        title: "Generating Your First Podcast",
        description: "This may take a few minutes. Please wait...",
      });

      await generatePodcastMutation.mutateAsync();

      toast({
        title: "Welcome to NewsWave!",
        description: "Your first podcast has been generated successfully.",
      });

      navigate("/");
    } catch (error) {
      console.error("Onboarding error:", error);
      toast({
        title: "Error",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
      setIsGenerating(false);
    }
  };

  // Group sources by category
  const sourcesByCategory = sources.reduce((acc, source) => {
    const category = source.category || "General";
    if (!acc[category]) acc[category] = [];
    acc[category].push(source);
    return acc;
  }, {} as Record<string, NewsSource[]>);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-12">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">Welcome to NewsWave!</h1>
          <p className="text-xl text-muted-foreground">
            Let's personalize your news experience. Choose the sources you'd like to follow.
          </p>
        </div>

        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Select Your News Sources</CardTitle>
            <CardDescription>
              Choose at least one news source to get started. You can always add or remove sources later.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {Object.entries(sourcesByCategory).map(([category, categorySources]) => (
                <div key={category}>
                  <h3 className="font-semibold text-lg mb-3">{category}</h3>
                  <div className="grid gap-3">
                    {categorySources.map((source) => (
                      <div
                        key={source.id}
                        className={`flex items-start space-x-3 p-4 rounded-lg border cursor-pointer transition-colors ${
                          selectedSources.includes(source.id)
                            ? "bg-primary/5 border-primary"
                            : "bg-card hover:bg-muted/50"
                        }`}
                        onClick={() => handleSourceToggle(source.id)}
                        data-testid={`source-${source.id}`}
                      >
                        <Checkbox
                          checked={selectedSources.includes(source.id)}
                          onCheckedChange={() => handleSourceToggle(source.id)}
                          className="mt-0.5"
                          onClick={(e) => e.stopPropagation()}
                          data-testid={`checkbox-${source.id}`}
                        />
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Newspaper className="w-4 h-4 text-muted-foreground" />
                            <span className="font-medium">{source.name}</span>
                          </div>
                          {source.description && (
                            <p className="text-sm text-muted-foreground">{source.description}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-between items-center">
          <p className="text-muted-foreground">
            {selectedSources.length} source{selectedSources.length !== 1 ? "s" : ""} selected
          </p>
          <Button
            size="lg"
            onClick={handleContinue}
            disabled={selectedSources.length === 0 || isGenerating}
            data-testid="button-continue"
          >
            {isGenerating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating Podcast...
              </>
            ) : (
              <>
                Continue
                <ChevronRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
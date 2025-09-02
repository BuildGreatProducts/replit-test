import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import SourceCard from "@/components/SourceCard";
import { useToast } from "@/hooks/use-toast";
import { Plus, Search, Filter } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { NewsSource, InsertNewsSource } from "@shared/schema";

const addSourceSchema = z.object({
  name: z.string().min(1, "Name is required"),
  url: z.string().url("Must be a valid URL"),
  category: z.string().min(1, "Category is required"),
  description: z.string().optional(),
});

type AddSourceForm = z.infer<typeof addSourceSchema>;

export default function Sources() {
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch all sources
  const { data: sources = [], isLoading } = useQuery<NewsSource[]>({
    queryKey: ["/api/sources"],
  });

  // Form for adding new source
  const form = useForm<AddSourceForm>({
    resolver: zodResolver(addSourceSchema),
    defaultValues: {
      name: "",
      url: "",
      category: "",
      description: "",
    },
  });

  // Toggle source active state
  const toggleSourceMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const response = await fetch(`/api/sources/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive }),
      });
      if (!response.ok) throw new Error("Failed to update source");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sources"] });
      queryClient.invalidateQueries({ queryKey: ["/api/sources/active"] });
      toast({
        title: "Source Updated",
        description: "Source status has been updated.",
      });
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Failed to update source status.",
        variant: "destructive",
      });
    },
  });

  // Add new source
  const addSourceMutation = useMutation({
    mutationFn: async (data: InsertNewsSource) => {
      const response = await fetch("/api/sources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to add source");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sources"] });
      setIsAddDialogOpen(false);
      form.reset();
      toast({
        title: "Source Added",
        description: "New news source has been added successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to Add Source",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Delete source
  const deleteSourceMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/sources/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to delete source");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sources"] });
      queryClient.invalidateQueries({ queryKey: ["/api/sources/active"] });
      toast({
        title: "Source Deleted",
        description: "News source has been removed.",
      });
    },
    onError: () => {
      toast({
        title: "Delete Failed",
        description: "Failed to delete source.",
        variant: "destructive",
      });
    },
  });

  const handleToggleSource = (id: string, isActive: boolean) => {
    toggleSourceMutation.mutate({ id, isActive });
  };

  const handleAddSource = (data: AddSourceForm) => {
    addSourceMutation.mutate({
      ...data,
      isActive: false, // New sources start as inactive
    });
  };

  // Filter sources
  const filteredSources = sources.filter(source => {
    const matchesSearch = source.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         source.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === "all" || source.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const activeSources = filteredSources.filter(source => source.isActive);
  const inactiveSources = filteredSources.filter(source => !source.isActive);

  // Get unique categories
  const categories = Array.from(new Set(sources.map(source => source.category)));

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-8">
          <Skeleton className="h-16 w-full" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-48 w-full" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="sources-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">News Sources</h1>
          <p className="text-muted-foreground">
            Manage your news sources and customize your daily podcast content.
          </p>
        </div>
        
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button 
              className="bg-primary text-primary-foreground hover:bg-primary/90 mt-4 sm:mt-0"
              data-testid="button-add-source"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Source
            </Button>
          </DialogTrigger>
          <DialogContent data-testid="dialog-add-source">
            <DialogHeader>
              <DialogTitle>Add News Source</DialogTitle>
            </DialogHeader>
            <form onSubmit={form.handleSubmit(handleAddSource)} className="space-y-4">
              <div>
                <Label htmlFor="name">Source Name</Label>
                <Input
                  id="name"
                  placeholder="e.g., BBC News"
                  {...form.register("name")}
                  data-testid="input-source-name"
                />
                {form.formState.errors.name && (
                  <p className="text-sm text-destructive mt-1">
                    {form.formState.errors.name.message}
                  </p>
                )}
              </div>
              
              <div>
                <Label htmlFor="url">RSS Feed URL</Label>
                <Input
                  id="url"
                  type="url"
                  placeholder="https://feeds.bbci.co.uk/news/rss.xml"
                  {...form.register("url")}
                  data-testid="input-source-url"
                />
                {form.formState.errors.url && (
                  <p className="text-sm text-destructive mt-1">
                    {form.formState.errors.url.message}
                  </p>
                )}
              </div>
              
              <div>
                <Label htmlFor="category">Category</Label>
                <Select onValueChange={(value) => form.setValue("category", value)}>
                  <SelectTrigger data-testid="select-source-category">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="General">General</SelectItem>
                    <SelectItem value="Technology">Technology</SelectItem>
                    <SelectItem value="Finance">Finance</SelectItem>
                    <SelectItem value="Science">Science</SelectItem>
                    <SelectItem value="Sports">Sports</SelectItem>
                    <SelectItem value="Health">Health</SelectItem>
                    <SelectItem value="Entertainment">Entertainment</SelectItem>
                  </SelectContent>
                </Select>
                {form.formState.errors.category && (
                  <p className="text-sm text-destructive mt-1">
                    {form.formState.errors.category.message}
                  </p>
                )}
              </div>
              
              <div>
                <Label htmlFor="description">Description (Optional)</Label>
                <Textarea
                  id="description"
                  placeholder="Brief description of the news source"
                  {...form.register("description")}
                  data-testid="textarea-source-description"
                />
              </div>
              
              <div className="flex space-x-3">
                <Button 
                  type="submit" 
                  disabled={addSourceMutation.isPending}
                  className="flex-1"
                  data-testid="button-save-source"
                >
                  {addSourceMutation.isPending ? "Adding..." : "Add Source"}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsAddDialogOpen(false)}
                  className="flex-1"
                  data-testid="button-cancel-add"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search and Filters */}
      <Card className="mb-8" data-testid="search-filters-card">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Search sources..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-sources"
                />
              </div>
            </div>
            
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full sm:w-48" data-testid="select-category-filter">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map(category => (
                  <SelectItem key={category} value={category}>{category}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Sources Tabs */}
      <Tabs defaultValue="active" className="space-y-6" data-testid="sources-tabs">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="active" data-testid="tab-active-sources">
            Active Sources ({activeSources.length})
          </TabsTrigger>
          <TabsTrigger value="inactive" data-testid="tab-inactive-sources">
            Available Sources ({inactiveSources.length})
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="active" className="space-y-6">
          {activeSources.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {activeSources.map(source => (
                <SourceCard
                  key={source.id}
                  source={source}
                  onToggle={handleToggleSource}
                  showToggle={true}
                />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="p-8 text-center">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">📰</span>
                </div>
                <h3 className="text-lg font-semibold mb-2">No Active Sources</h3>
                <p className="text-muted-foreground mb-4">
                  Activate some news sources to start generating podcasts.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
        
        <TabsContent value="inactive" className="space-y-6">
          {inactiveSources.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {inactiveSources.map(source => (
                <SourceCard
                  key={source.id}
                  source={source}
                  onToggle={handleToggleSource}
                  showToggle={true}
                />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="p-8 text-center">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">✅</span>
                </div>
                <h3 className="text-lg font-semibold mb-2">All Sources Active</h3>
                <p className="text-muted-foreground mb-4">
                  All your news sources are currently active.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

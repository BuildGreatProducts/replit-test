import { Headphones, Newspaper, Mic, Clock, CheckCircle, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-transparent" />
        <div className="container mx-auto px-4 py-20 relative">
          <div className="text-center max-w-4xl mx-auto">
            <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6">
              Your Daily News,
              <span className="text-primary block mt-2">Delivered as a Podcast</span>
            </h1>
            <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              NewsWave transforms your favorite news sources into personalized 10-minute AI-generated podcasts. 
              Stay informed while you commute, exercise, or relax.
            </p>
            <div className="flex gap-4 justify-center">
              <Button 
                size="lg" 
                className="text-lg px-8 py-6"
                onClick={() => window.location.href = '/api/login'}
                data-testid="button-login"
              >
                Get Started
              </Button>
              <Button 
                size="lg" 
                variant="outline" 
                className="text-lg px-8 py-6"
                onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
                data-testid="button-learn-more"
              >
                Learn More
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div id="features" className="py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-12">
            Why Choose NewsWave?
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <FeatureCard
              icon={<Newspaper className="w-10 h-10 text-primary" />}
              title="Multiple News Sources"
              description="Choose from top news outlets like BBC, CNN, Reuters, and more to create your perfect news mix."
            />
            <FeatureCard
              icon={<Mic className="w-10 h-10 text-primary" />}
              title="AI-Powered Narration"
              description="Professional voice synthesis powered by ElevenLabs creates natural, engaging podcast episodes."
            />
            <FeatureCard
              icon={<Clock className="w-10 h-10 text-primary" />}
              title="10-Minute Episodes"
              description="Perfect length for your daily commute or coffee break. Get informed without the time commitment."
            />
            <FeatureCard
              icon={<Zap className="w-10 h-10 text-primary" />}
              title="Daily Updates"
              description="Automatically generated fresh episodes every morning, ready when you are."
            />
            <FeatureCard
              icon={<Headphones className="w-10 h-10 text-primary" />}
              title="Listen Anywhere"
              description="Stream or download your podcasts to listen offline, wherever you go."
            />
            <FeatureCard
              icon={<CheckCircle className="w-10 h-10 text-primary" />}
              title="Personalized Content"
              description="Select only the news sources you care about for a truly personalized experience."
            />
          </div>
        </div>
      </div>

      {/* How It Works Section */}
      <div className="py-20">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-12">
            How It Works
          </h2>
          <div className="max-w-4xl mx-auto">
            <div className="space-y-8">
              <Step number="1" title="Sign Up" description="Create your free account in seconds" />
              <Step number="2" title="Choose Your Sources" description="Select from our curated list of trusted news outlets" />
              <Step number="3" title="Set Your Preferences" description="Choose voice type and generation schedule" />
              <Step number="4" title="Enjoy Your Podcast" description="Listen to your personalized news podcast daily" />
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="py-20 bg-primary/5">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">
            Ready to Transform Your News Experience?
          </h2>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Join NewsWave today and never miss important news again.
          </p>
          <Button 
            size="lg" 
            className="text-lg px-8 py-6"
            onClick={() => window.location.href = '/api/login'}
            data-testid="button-start-free"
          >
            Start Free Today
          </Button>
        </div>
      </div>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="bg-card p-6 rounded-lg border shadow-sm hover:shadow-md transition-shadow">
      <div className="mb-4">{icon}</div>
      <h3 className="text-xl font-semibold mb-2">{title}</h3>
      <p className="text-muted-foreground">{description}</p>
    </div>
  );
}

function Step({ number, title, description }: { number: string; title: string; description: string }) {
  return (
    <div className="flex gap-4 items-start">
      <div className="w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-lg flex-shrink-0">
        {number}
      </div>
      <div>
        <h3 className="text-xl font-semibold mb-1">{title}</h3>
        <p className="text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}
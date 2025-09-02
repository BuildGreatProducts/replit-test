import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";

export default function Navigation() {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "Dashboard", icon: "📊" },
    { href: "/library", label: "Library", icon: "📚" },
    { href: "/sources", label: "Sources", icon: "📰" },
  ];

  return (
    <header className="bg-background border-b border-border sticky top-0 z-50" data-testid="navigation-header">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-4">
            <Link href="/" className="flex items-center space-x-2" data-testid="link-logo">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <span className="text-primary-foreground text-sm font-bold">📻</span>
              </div>
              <h1 className="text-xl font-bold text-foreground">NewsWave</h1>
            </Link>
          </div>
          
          <nav className="hidden md:flex space-x-8">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "text-muted-foreground hover:text-primary transition-colors font-medium",
                  (location === item.href || (item.href === "/" && location === "/dashboard")) &&
                    "text-foreground nav-link-active"
                )}
                data-testid={`link-nav-${item.label.toLowerCase()}`}
              >
                <span className="hidden sm:inline">{item.icon} </span>
                {item.label}
              </Link>
            ))}
          </nav>
          
          <div className="flex items-center space-x-4">
            <button 
              className="p-2 text-muted-foreground hover:text-foreground transition-colors"
              data-testid="button-notifications"
            >
              🔔
            </button>
            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
              <span className="text-primary-foreground text-sm font-semibold">JD</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

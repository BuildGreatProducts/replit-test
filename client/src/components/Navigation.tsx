import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import type { User } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function Navigation() {
  const [location] = useLocation();
  const { user } = useAuth();
  const typedUser = user as User | undefined;

  const navItems = [
    { href: "/", label: "Dashboard", icon: "📊" },
    { href: "/library", label: "Library", icon: "📚" },
    { href: "/sources", label: "Sources", icon: "📰" },
  ];

  // Get user initials
  const getUserInitials = () => {
    if (!typedUser) return "U";
    if (typedUser.firstName && typedUser.lastName) {
      return `${typedUser.firstName[0]}${typedUser.lastName[0]}`.toUpperCase();
    }
    if (typedUser.firstName) return typedUser.firstName.slice(0, 2).toUpperCase();
    if (typedUser.email) return typedUser.email.slice(0, 2).toUpperCase();
    return "U";
  };

  const getUserName = () => {
    if (!typedUser) return "User";
    if (typedUser.firstName && typedUser.lastName) {
      return `${typedUser.firstName} ${typedUser.lastName}`;
    }
    if (typedUser.firstName) return typedUser.firstName;
    if (typedUser.email) return typedUser.email;
    return "User";
  };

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
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="relative h-8 w-8 rounded-full"
                  data-testid="button-user-menu"
                >
                  {typedUser?.profileImageUrl ? (
                    <img
                      src={typedUser.profileImageUrl}
                      alt={getUserName()}
                      className="h-8 w-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="h-8 w-8 bg-primary rounded-full flex items-center justify-center">
                      <span className="text-primary-foreground text-sm font-semibold">
                        {getUserInitials()}
                      </span>
                    </div>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="flex items-center justify-start gap-2 p-2">
                  <div className="flex flex-col space-y-1 leading-none">
                    <p className="font-medium">{getUserName()}</p>
                    {typedUser?.email && (
                      <p className="w-[200px] truncate text-sm text-muted-foreground">
                        {typedUser.email}
                      </p>
                    )}
                  </div>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <a href="/api/logout" data-testid="link-logout">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </a>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  );
}
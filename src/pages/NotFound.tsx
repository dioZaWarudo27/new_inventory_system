import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-8">
      <div className="text-center space-y-6">
        <div className="space-y-2">
          <h1 className="text-display-lg font-bold text-foreground">404</h1>
          <p className="text-heading-sm text-muted-foreground">Page not found</p>
          <p className="text-body-md text-muted-foreground max-w-md mx-auto">
            The page you're looking for doesn't exist or has been moved to a different location.
          </p>
        </div>
        <Button 
          onClick={() => window.location.href = '/'}
          className="professional-gradient"
        >
          Return to Dashboard
        </Button>
      </div>
    </div>
  );
};

export default NotFound;

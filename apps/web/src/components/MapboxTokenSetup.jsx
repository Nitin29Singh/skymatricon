import React, { useState, useEffect } from 'react';
import { AlertCircle, ExternalLink } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const MapboxTokenSetup = ({ onTokenSet, onOpenGuide }) => {
  const [token, setToken] = useState('');
  const [showInput, setShowInput] = useState(false);

  useEffect(() => {
    const envToken = import.meta.env.VITE_MAPBOX_TOKEN;
    if (envToken) {
      onTokenSet(envToken);
      return;
    }

    const storedToken = localStorage.getItem('mapbox_token');
    if (storedToken) {
      onTokenSet(storedToken);
    }
  }, [onTokenSet]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (token.trim()) {
      localStorage.setItem('mapbox_token', token.trim());
      onTokenSet(token.trim());
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-2xl w-full space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-balance" style={{letterSpacing: '-0.02em'}}>
            SkyMetricon
          </h1>
          <p className="text-muted-foreground text-lg">
            Real-time aviation tracking platform
          </p>
        </div>

        <Alert className="border-primary/50">
          <AlertCircle className="h-4 w-4 text-primary" />
          <AlertTitle>Mapbox token required</AlertTitle>
          <AlertDescription className="space-y-4">
            <p>
              To display the interactive map, you need a free Mapbox access token.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button
                onClick={onOpenGuide}
                variant="default"
                className="gap-2"
              >
                <ExternalLink className="h-4 w-4" />
                Setup guide
              </Button>
              <Button
                onClick={() => setShowInput(!showInput)}
                variant="outline"
              >
                {showInput ? 'Hide input' : 'I have a token'}
              </Button>
            </div>
          </AlertDescription>
        </Alert>

        {showInput && (
          <form onSubmit={handleSubmit} className="space-y-4 data-panel rounded-xl p-6">
            <div className="space-y-2">
              <Label htmlFor="token">Mapbox access token</Label>
              <Input
                id="token"
                type="text"
                placeholder="pk.eyJ1..."
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="font-mono text-sm"
              />
              <p className="text-sm text-muted-foreground">
                Your token will be stored locally in your browser
              </p>
            </div>
            <Button type="submit" className="w-full">
              Save and continue
            </Button>
          </form>
        )}

        <div className="text-center text-sm text-muted-foreground">
          <p>
            Alternatively, set the <code className="bg-muted px-2 py-1 rounded">VITE_MAPBOX_TOKEN</code> environment variable
          </p>
        </div>
      </div>
    </div>
  );
};

export default MapboxTokenSetup;
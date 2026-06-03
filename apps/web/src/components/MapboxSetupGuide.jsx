import React from 'react';
import { ExternalLink, Copy, Check } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { useState } from 'react';

const MapboxSetupGuide = ({ open, onOpenChange }) => {
  const [copiedStep, setCopiedStep] = useState(null);

  const copyToClipboard = (text, step) => {
    navigator.clipboard.writeText(text);
    setCopiedStep(step);
    setTimeout(() => setCopiedStep(null), 2000);
  };

  const envExample = 'VITE_MAPBOX_TOKEN=pk.eyJ1IjoieW91ci11c2VybmFtZSIsImEiOiJ5b3VyLXRva2VuIn0...';

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-2xl">Mapbox setup guide</SheetTitle>
          <SheetDescription>
            Follow these steps to get your free Mapbox access token
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Step 1 */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground font-semibold">
                1
              </div>
              <h3 className="text-lg font-semibold">Create a Mapbox account</h3>
            </div>
            <p className="text-muted-foreground ml-11">
              Sign up for a free Mapbox account. The free tier includes 50,000 map loads per month.
            </p>
            <div className="ml-11">
              <Button
                variant="outline"
                className="gap-2"
                onClick={() => window.open('https://account.mapbox.com/auth/signup', '_blank')}
              >
                <ExternalLink className="h-4 w-4" />
                Sign up at Mapbox
              </Button>
            </div>
          </div>

          {/* Step 2 */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground font-semibold">
                2
              </div>
              <h3 className="text-lg font-semibold">Get your access token</h3>
            </div>
            <p className="text-muted-foreground ml-11">
              After signing up, navigate to your account dashboard. Your default public token will be displayed.
            </p>
            <div className="ml-11">
              <Button
                variant="outline"
                className="gap-2"
                onClick={() => window.open('https://account.mapbox.com/', '_blank')}
              >
                <ExternalLink className="h-4 w-4" />
                Open Mapbox dashboard
              </Button>
            </div>
          </div>

          {/* Step 3 */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground font-semibold">
                3
              </div>
              <h3 className="text-lg font-semibold">Add token to application</h3>
            </div>
            <p className="text-muted-foreground ml-11">
              You can add your token in two ways:
            </p>
            
            <div className="ml-11 space-y-4">
              <div className="space-y-2">
                <p className="font-medium text-sm">Option A: Environment variable (recommended)</p>
                <p className="text-sm text-muted-foreground">
                  Create a <code className="bg-muted px-1.5 py-0.5 rounded">.env</code> file in your project root:
                </p>
                <div className="relative">
                  <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto">
                    <code>{envExample}</code>
                  </pre>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="absolute top-2 right-2"
                    onClick={() => copyToClipboard(envExample, 'env')}
                  >
                    {copiedStep === 'env' ? (
                      <Check className="h-4 w-4 text-green-500" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <p className="font-medium text-sm">Option B: Browser storage</p>
                <p className="text-sm text-muted-foreground">
                  Click "I have a token" on the setup screen and paste your token. It will be stored in your browser's local storage.
                </p>
              </div>
            </div>
          </div>

          {/* Step 4 */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground font-semibold">
                4
              </div>
              <h3 className="text-lg font-semibold">Verify setup</h3>
            </div>
            <p className="text-muted-foreground ml-11">
              After adding your token, refresh the page. The map should load successfully. If you see any errors, double-check that your token is correct.
            </p>
          </div>

          <div className="ml-11 p-4 bg-muted rounded-lg">
            <p className="text-sm font-medium mb-2">Token format</p>
            <p className="text-sm text-muted-foreground">
              Your token should start with <code className="bg-background px-1.5 py-0.5 rounded">pk.</code> followed by a long string of characters.
            </p>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default MapboxSetupGuide;
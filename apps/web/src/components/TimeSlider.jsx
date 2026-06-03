import React, { useState } from 'react';
import { Play, Pause, SkipBack, SkipForward, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';

const TimeSlider = ({ visible, onClose }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState([100]); // 0 to 100

  if (!visible) return null;

  const handleSliderChange = (val) => {
    setProgress(val);
    // In a real app, this would dispatch a time change to the data layer
    // fetching historical positions.
  };

  const formatSimulatedTime = (percent) => {
    const now = new Date();
    // Simulate up to 24 hours ago
    const hoursOffset = 24 - (percent / 100 * 24);
    const simTime = new Date(now.getTime() - (hoursOffset * 60 * 60 * 1000));
    return simTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-2xl pointer-events-none"
      >
        <div className="data-panel bg-card text-card-foreground shadow-2xl backdrop-blur-md bg-opacity-95 p-4 rounded-xl border border-border pointer-events-auto">
          
          <div className="flex items-center gap-4 mb-2">
            <div className="flex items-center gap-2 text-primary font-semibold">
              <Clock className="h-4 w-4" />
              <span>Time Machine</span>
            </div>
            <div className="flex-1 text-center font-mono text-sm">
              {progress[0] === 100 ? 'LIVE' : formatSimulatedTime(progress[0])}
            </div>
            <Button variant="ghost" size="sm" onClick={onClose} className="h-6 px-2 text-xs">
              Exit
            </Button>
          </div>

          <div className="flex items-center gap-4 mt-4">
            <Button variant="outline" size="icon" className="h-8 w-8 rounded-full">
              <SkipBack className="h-4 w-4" />
            </Button>
            <Button 
              variant="default" 
              size="icon" 
              className="h-10 w-10 rounded-full bg-primary hover:bg-primary/90"
              onClick={() => setIsPlaying(!isPlaying)}
            >
              {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-1" />}
            </Button>
            <Button variant="outline" size="icon" className="h-8 w-8 rounded-full">
              <SkipForward className="h-4 w-4" />
            </Button>

            <div className="flex-1 px-4">
              <Slider 
                value={progress}
                onValueChange={handleSliderChange}
                max={100}
                step={1}
                className="cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-muted-foreground mt-2 font-mono uppercase">
                <span>-24h</span>
                <span>-12h</span>
                <span>Live</span>
              </div>
            </div>
          </div>
          
          <div className="mt-2 text-center">
            {progress[0] < 100 && (
              <p className="text-xs text-amber-500 animate-pulse font-medium">
                Historical playback active. Live tracking suspended.
              </p>
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default TimeSlider;


import React, { useState, useEffect, useRef } from 'react';

interface TimerProps {
  initialSeconds: number;
  onTimeUp: () => void;
  isActive: boolean;
}

const Timer: React.FC<TimerProps> = ({ initialSeconds, onTimeUp, isActive }) => {
  const [seconds, setSeconds] = useState(initialSeconds);
  // Fix: Use any to avoid dependency on NodeJS.Timeout which is not standard in browser environments
  const timerRef = useRef<any>(null);

  useEffect(() => {
    setSeconds(initialSeconds);
  }, [initialSeconds]);

  useEffect(() => {
    if (isActive && seconds > 0) {
      timerRef.current = setInterval(() => {
        setSeconds((prev) => prev - 1);
      }, 1000);
    } else if (seconds === 0) {
      if (timerRef.current) clearInterval(timerRef.current);
      onTimeUp();
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, seconds, onTimeUp]);

  const percentage = (seconds / initialSeconds) * 100;
  const color = seconds < 10 ? 'bg-red-500' : seconds < 30 ? 'bg-yellow-500' : 'bg-emerald-500';

  return (
    <div className="w-full bg-gray-200 rounded-full h-2.5 mb-4 overflow-hidden">
      <div 
        className={`${color} h-2.5 transition-all duration-1000 ease-linear`} 
        style={{ width: `${percentage}%` }}
      ></div>
      <div className="flex justify-between mt-1 text-xs font-medium text-gray-500">
        <span>Time Remaining</span>
        <span className={seconds < 10 ? 'text-red-600 font-bold' : ''}>{seconds}s</span>
      </div>
    </div>
  );
};

export default Timer;

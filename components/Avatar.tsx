
import React from 'react';

interface AvatarProps {
  type: 'PLAYER' | 'DEALER';
  isActing?: boolean;
  lives: number;
  maxLives: number;
}

export const Avatar: React.FC<AvatarProps> = ({ type, isActing, lives, maxLives }) => {
  const isPlayer = type === 'PLAYER';
  const color = isPlayer ? 'bg-cyan-900' : 'bg-[#4a0404]';
  const shadow = isPlayer ? 'shadow-[0_0_20px_rgba(8,145,178,0.4)]' : 'shadow-[0_0_20px_rgba(153,27,27,0.4)]';

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Avatar Body */}
      <div className={`relative w-32 h-32 rounded-full ${color} ${shadow} ${isActing ? 'animate-pulse-slow scale-110' : ''} transition-all duration-300 overflow-hidden border-2 ${isPlayer ? 'border-cyan-700' : 'border-red-900'}`}>
        {/* Head */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 w-12 h-12 bg-black rounded-full border-2 border-white/10"></div>
        {/* Shoulders */}
        <div className="absolute top-16 left-1/2 -translate-x-1/2 w-24 h-24 bg-black rounded-t-full border-2 border-white/5"></div>
        
        {/* Face details */}
        <div className="absolute top-8 left-1/2 -translate-x-1/2 flex gap-3">
          <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${isPlayer ? 'bg-cyan-400' : 'bg-red-500'}`}></div>
          <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${isPlayer ? 'bg-cyan-400' : 'bg-red-500'}`}></div>
        </div>
      </div>

      {/* Hearts display */}
      <div className="flex gap-1">
        {Array.from({ length: maxLives }).map((_, i) => (
          <span key={i} className={`text-2xl transition-all duration-500 ${i < lives ? 'grayscale-0 scale-100' : 'grayscale opacity-10 scale-90'}`}>
            {isPlayer ? '💙' : '❤️'}
          </span>
        ))}
      </div>
      
      <div className={`text-[10px] font-bold tracking-widest uppercase pixel-font ${isPlayer ? 'text-cyan-500' : 'text-red-700'}`}>
        {type} {isActing && "• TURN"}
      </div>
    </div>
  );
};

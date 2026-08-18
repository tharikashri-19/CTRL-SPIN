import React, { useState, useEffect, useRef } from 'react';
import { Game } from '../../types';
import { soundFx } from '../../services/sound';
import { Brain, Code, Puzzle, Zap, Trophy, Sparkles, AlertCircle } from 'lucide-react';
import confetti from 'canvas-confetti';

interface SpinWheelProps {
  games: Game[];
  targetSliceIndex: number | null;
  isSpinning: boolean;
  onSpinComplete: () => void;
}

const ICON_MAP: Record<string, any> = {
  brain: Brain,
  code: Code,
  puzzle: Puzzle,
  zap: Zap,
};

export const SpinWheel: React.FC<SpinWheelProps> = ({
  games,
  targetSliceIndex,
  isSpinning,
  onSpinComplete
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rotationAngle, setRotationAngle] = useState(0);
  const animationFrameRef = useRef<number | null>(null);
  const lastSliceRef = useRef<number>(-1);

  const totalSlices = games.length > 0 ? games.length : 4;
  const sliceAngle = (Math.PI * 2) / totalSlices;

  // Render Canvas Wheel
  const drawWheel = (angle: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(centerX, centerY) - 20;

    ctx.clearRect(0, 0, width, height);

    // Outer Neon Glow Ring
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 10, 0, Math.PI * 2);
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 15;
    ctx.stroke();
    ctx.restore();

    // Draw Slices
    games.forEach((game, index) => {
      const startAngle = angle + index * sliceAngle;
      const endAngle = startAngle + sliceAngle;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, startAngle, endAngle);
      ctx.closePath();

      // Alternate gradient styling
      const grad = ctx.createRadialGradient(centerX, centerY, 10, centerX, centerY, radius);
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(1, game.color || '#00f0ff');

      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#080c14';
      ctx.stroke();

      // Text and Icon
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(startAngle + sliceAngle / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px Outfit, sans-serif';
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 6;
      ctx.fillText(game.game_name, radius - 40, 6);
      ctx.restore();

      ctx.restore();
    });

    // Center Cap
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, 40, 0, Math.PI * 2);
    ctx.fillStyle = '#080c14';
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 20;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#00f0ff';
    ctx.stroke();

    // Inner Emblem
    ctx.fillStyle = '#00f0ff';
    ctx.font = 'bold 12px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CTRL+SPIN', centerX, centerY);
    ctx.restore();
  };

  useEffect(() => {
    drawWheel(rotationAngle);
  }, [games, rotationAngle]);

  // Deceleration Spin Physics Animation
  useEffect(() => {
    if (!isSpinning || targetSliceIndex === null) return;

    let startTime: number | null = null;
    const spinDuration = 4500; // 4.5 seconds smooth decelerating spin
    const numRotations = 5; // 5 full 360-degree rotations

    // Target slice angle alignment (Top pointer is at -90deg or 1.5 * PI)
    const targetSliceCenterAngle = targetSliceIndex * sliceAngle + sliceAngle / 2;
    // Pointer is at top (-PI/2), so wheel angle needs to align:
    const finalWheelAngle = (3 * Math.PI) / 2 - targetSliceCenterAngle + numRotations * Math.PI * 2;
    const startAngle = rotationAngle % (Math.PI * 2);

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / spinDuration, 1);

      // Ease Out Cubic physics deceleration curve
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const currentAngle = startAngle + (finalWheelAngle - startAngle) * easeOut;

      setRotationAngle(currentAngle);

      // Calculate slice for audio tick feedback
      const normalizedAngle = ((3 * Math.PI) / 2 - currentAngle) % (Math.PI * 2);
      const positiveAngle = normalizedAngle < 0 ? normalizedAngle + Math.PI * 2 : normalizedAngle;
      const currentSlice = Math.floor(positiveAngle / sliceAngle);

      if (currentSlice !== lastSliceRef.current) {
        soundFx.playTick();
        lastSliceRef.current = currentSlice;
      }

      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(animate);
      } else {
        // Spin finished
        soundFx.playWin();
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 }
        });
        onSpinComplete();
      }
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isSpinning, targetSliceIndex]);

  return (
    <div className="relative flex flex-col items-center justify-center p-4">
      {/* Top Pointer Indicator */}
      <div className="z-10 -mb-5 flex flex-col items-center animate-bounce">
        <div className="w-0 h-0 border-l-[18px] border-l-transparent border-r-[18px] border-r-transparent border-t-[30px] border-t-cyan-400 filter drop-shadow-[0_0_10px_rgba(0,240,255,0.9)]" />
      </div>

      {/* Canvas Container */}
      <div className="relative p-3 rounded-full bg-slate-900/80 border border-cyan-500/30 shadow-[0_0_40px_rgba(0,240,255,0.15)]">
        <canvas
          ref={canvasRef}
          width={440}
          height={440}
          className="max-w-full h-auto rounded-full"
        />
      </div>
    </div>
  );
};

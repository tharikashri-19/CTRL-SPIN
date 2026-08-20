import React, { useState, useEffect, useRef } from 'react';
import { Game } from '../../types';
import { soundFx } from '../../services/sound';
import confetti from 'canvas-confetti';

interface SpinWheelProps {
  games: Game[];
  targetSliceIndex: number | null;
  isSpinning: boolean;
  onSpinComplete: () => void;
}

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

  // Default GDG 4-color fallback palette
  const defaultPalette = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];

  const totalSlices = games.length > 0 ? games.length : 4;
  const sliceAngle = (Math.PI * 2) / totalSlices;

  // Render Canvas Wheel in GDG Light Theme
  const drawWheel = (angle: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(centerX, centerY) - 18;

    ctx.clearRect(0, 0, width, height);

    // 1. Outer Ring with subtle shadow
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 10, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(66, 133, 244, 0.25)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 4;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#e2e8f0';
    ctx.stroke();
    ctx.restore();

    // 2. Draw Slices with vibrant GDG Colors
    games.forEach((game, index) => {
      const startAngle = angle + index * sliceAngle;
      const endAngle = startAngle + sliceAngle;
      const sliceColor = game.color || defaultPalette[index % defaultPalette.length];

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, startAngle, endAngle);
      ctx.closePath();

      ctx.fillStyle = sliceColor;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      // Text inside Slice
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(startAngle + sliceAngle / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px Google Sans, Outfit, sans-serif';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 1;
      ctx.fillText(game.game_name, radius - 24, 5);
      ctx.restore();

      ctx.restore();
    });

    // 3. Center Hub Cap (White with GDG Colors)
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, 42, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.15)';
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#4285F4';
    ctx.stroke();

    // Center Logo / Text
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 11px Google Sans, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GDG', centerX, centerY - 6);

    ctx.fillStyle = '#4285F4';
    ctx.font = 'bold 9px monospace';
    ctx.fillText('CTRL+SPIN', centerX, centerY + 8);
    ctx.restore();
  };

  useEffect(() => {
    drawWheel(rotationAngle);
  }, [games, rotationAngle]);

  // Deceleration Spin Physics Animation
  useEffect(() => {
    if (!isSpinning || targetSliceIndex === null) return;

    let startTime: number | null = null;
    const spinDuration = 4200; // 4.2 seconds smooth decelerating spin
    const numRotations = 5; // 5 full 360-degree rotations

    // Target slice angle alignment (Top pointer is at -90deg or 1.5 * PI)
    const targetSliceCenterAngle = targetSliceIndex * sliceAngle + sliceAngle / 2;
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
          particleCount: 90,
          spread: 80,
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
    <div className="relative flex flex-col items-center justify-center p-1 sm:p-2 w-full">
      {/* Top Pointer Indicator */}
      <div className="z-10 -mb-3 sm:-mb-4 flex flex-col items-center animate-bounce">
        <div className="w-0 h-0 border-l-[12px] sm:border-l-[16px] border-l-transparent border-r-[12px] sm:border-r-[16px] border-r-transparent border-t-[22px] sm:border-t-[28px] border-t-[#EA4335] filter drop-shadow-[0_4px_6px_rgba(234,67,53,0.4)]" />
      </div>

      {/* Canvas Container in Light GDG Card */}
      <div className="relative p-1 sm:p-2 rounded-full bg-white/95 border-2 border-slate-200 shadow-[0_12px_40px_rgba(66,133,244,0.15)] max-w-[300px] xs:max-w-[350px] sm:max-w-[420px] w-full aspect-square flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={420}
          height={420}
          className="w-full h-full rounded-full block"
        />
      </div>
    </div>
  );
};

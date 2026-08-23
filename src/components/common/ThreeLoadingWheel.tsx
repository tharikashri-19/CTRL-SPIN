import React from 'react';
import { AnimatedSvgLoader } from './AnimatedSvgLoader';

interface ThreeLoadingWheelProps {
  message?: string;
  subMessage?: string;
  fullScreen?: boolean;
}

export const ThreeLoadingWheel: React.FC<ThreeLoadingWheelProps> = (props) => {
  return <AnimatedSvgLoader {...props} />;
};

export default ThreeLoadingWheel;

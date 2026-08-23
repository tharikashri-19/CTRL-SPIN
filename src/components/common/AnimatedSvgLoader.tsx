import React from 'react';
import { GDGLoadingAnimation } from './GDGLoadingAnimation';

interface AnimatedSvgLoaderProps {
  message?: string;
  subMessage?: string;
  fullScreen?: boolean;
  size?: number;
}

export const AnimatedSvgLoader: React.FC<AnimatedSvgLoaderProps> = (props) => {
  return <GDGLoadingAnimation {...props} />;
};

export default AnimatedSvgLoader;

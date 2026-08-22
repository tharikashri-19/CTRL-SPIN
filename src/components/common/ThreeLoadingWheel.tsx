import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface ThreeLoadingWheelProps {
  message?: string;
  subMessage?: string;
  fullScreen?: boolean;
}

export const ThreeLoadingWheel: React.FC<ThreeLoadingWheelProps> = ({
  message = 'CONNECTING TO GDG CTRL+SPIN...',
  subMessage = 'Loading your team challenges, round allocation & live standing...',
  fullScreen = true
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let animationFrameId: number;

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 320;

    // 1. Scene & Camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(65, width / height, 0.1, 1000);
    camera.position.set(0, 0, 7.5);

    // 2. WebGL Renderer with transparency & antialiasing
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 3. Wheel Group
    const wheelGroup = new THREE.Group();
    scene.add(wheelGroup);

    // GDG 4-Color Palette: Google Blue, Red, Yellow, Green
    const colors = [0x4285F4, 0xEA4335, 0xFBBC04, 0x34A853];
    const segments = 4;
    const radius = 2.8;
    const thickness = 0.55;

    for (let i = 0; i < segments; i++) {
      const geometry = new THREE.CylinderGeometry(
        radius,
        radius,
        thickness,
        48,
        1,
        false,
        (i * Math.PI * 2) / segments,
        (Math.PI * 2) / segments
      );
      const material = new THREE.MeshPhongMaterial({
        color: colors[i],
        side: THREE.DoubleSide,
        shininess: 90,
        specular: 0x222222
      });
      const segment = new THREE.Mesh(geometry, material);
      segment.rotation.x = Math.PI / 2;
      wheelGroup.add(segment);
    }

    // Outer Chrome Rim
    const rimGeo = new THREE.TorusGeometry(radius + 0.08, 0.08, 16, 64);
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.6,
      roughness: 0.2
    });
    const rim = new THREE.Mesh(rimGeo, rimMat);
    wheelGroup.add(rim);

    // Center Hub Pin
    const pinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.85, 32);
    const pinMat = new THREE.MeshStandardMaterial({
      color: 0x202124,
      metalness: 0.8,
      roughness: 0.2
    });
    const pin = new THREE.Mesh(pinGeo, pinMat);
    pin.rotation.x = Math.PI / 2;
    wheelGroup.add(pin);

    // Inner Pin Ring (White Accent)
    const pinRingGeo = new THREE.TorusGeometry(0.44, 0.05, 16, 32);
    const pinRingMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const pinRing = new THREE.Mesh(pinRingGeo, pinRingMat);
    wheelGroup.add(pinRing);

    // 4. Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambientLight);

    const pointLight1 = new THREE.PointLight(0xffffff, 1.2, 50);
    pointLight1.position.set(5, 5, 8);
    scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(0x4285F4, 0.8, 50);
    pointLight2.position.set(-6, -4, 6);
    scene.add(pointLight2);

    // 5. Interactive & Animated Rotation
    let targetRotation = 0;
    let currentRotation = 0;
    let isFastSpinning = true;
    targetRotation = Math.PI * 6; // Initial launch spin

    // Slight 3D tilt
    wheelGroup.rotation.x = 0.25;
    wheelGroup.rotation.y = -0.15;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      if (isFastSpinning) {
        currentRotation += (targetRotation - currentRotation) * 0.045;
        wheelGroup.rotation.z = currentRotation;
        if (Math.abs(targetRotation - currentRotation) < 0.01) {
          isFastSpinning = false;
        }
      } else {
        // Continuous smooth idle spin
        wheelGroup.rotation.z += 0.022;
      }

      // Gentle floating sway
      wheelGroup.position.y = Math.sin(Date.now() * 0.002) * 0.12;

      renderer.render(scene, camera);
    };

    animate();

    // Resize Observer / Handler
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 320;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    // Click to spin faster
    const handleClick = () => {
      targetRotation += Math.PI * 3 + Math.random() * Math.PI * 2;
      isFastSpinning = true;
    };
    container.addEventListener('click', handleClick);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      container.removeEventListener('click', handleClick);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      className={`flex flex-col items-center justify-center select-none ${
        fullScreen
          ? 'min-h-[75vh] w-full px-4 py-12'
          : 'w-full py-8'
      }`}
    >
      {/* Three.js 3D Canvas Mount Container */}
      <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center cursor-pointer group">
        <div
          ref={mountRef}
          className="w-full h-full filter drop-shadow-[0_12px_24px_rgba(66,133,244,0.25)] transition-transform duration-300 group-hover:scale-105"
        />

        {/* Pointer Tag */}
        <div className="absolute -top-1 left-1/2 -translate-x-1/2 pointer-events-none z-10">
          <div className="w-4 h-5 bg-gradient-to-b from-[#EA4335] to-rose-600 rounded-b-md shadow-md border border-white" />
        </div>
      </div>

      {/* Loading Information & Animated Indicator */}
      <div className="text-center space-y-2 max-w-md mx-auto mt-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#4285F4]/10 border border-[#4285F4]/30 text-[#4285F4] text-xs font-mono font-black uppercase tracking-widest shadow-sm">
          <span className="w-2 h-2 rounded-full bg-[#4285F4] animate-ping" />
          {message}
        </div>

        <p className="text-slate-500 text-xs sm:text-sm font-sans px-2">
          {subMessage}
        </p>

        {/* Animated 4-Color Progress Bar */}
        <div className="w-48 sm:w-56 h-1.5 bg-slate-200 rounded-full mx-auto overflow-hidden relative mt-2">
          <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-[#4285F4] via-[#EA4335] via-[#FBBC04] to-[#34A853] animate-pulse rounded-full" />
        </div>
      </div>
    </div>
  );
};

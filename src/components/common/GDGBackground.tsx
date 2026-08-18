import React from 'react';

/**
 * GDGBackground — Exact replica of GDG on Campus CIT background:
 * - Pure white (#fafafa) base with subtle gray grid lines
 * - Pastel solid circles, hollow rings, triangle, capsule, dots, lines, plus markers
 * - All elements float slowly using CSS keyframe animations
 */
export const GDGBackground: React.FC = () => {
  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none"
      style={{
        backgroundColor: '#fafafa',
        backgroundImage:
          'linear-gradient(to right, rgba(203,213,225,0.55) 1px, transparent 1px), linear-gradient(to bottom, rgba(203,213,225,0.55) 1px, transparent 1px)',
        backgroundSize: '38px 38px',
      }}
    >
      {/* ── LARGE SOLID CIRCLES ── */}

      {/* Top-Right: Large pastel blue circle */}
      <div
        className="absolute animate-float-slow-1"
        style={{
          top: '-80px',
          right: '-60px',
          width: '400px',
          height: '400px',
          borderRadius: '50%',
          backgroundColor: '#dde8f8',
        }}
      />

      {/* Top-Left: Large pastel pink circle */}
      <div
        className="absolute animate-float-slow-2"
        style={{
          top: '10px',
          left: '-110px',
          width: '300px',
          height: '300px',
          borderRadius: '50%',
          backgroundColor: '#f8e0de',
        }}
      />

      {/* Bottom-Left: Large pastel green circle */}
      <div
        className="absolute animate-float-slow-3"
        style={{
          bottom: '-90px',
          left: '4%',
          width: '350px',
          height: '350px',
          borderRadius: '50%',
          backgroundColor: '#d9eedf',
        }}
      />

      {/* Bottom-Right: Large pastel yellow circle */}
      <div
        className="absolute animate-float-slow-4"
        style={{
          bottom: '-50px',
          right: '-60px',
          width: '260px',
          height: '260px',
          borderRadius: '50%',
          backgroundColor: '#fef3cc',
        }}
      />

      {/* ── HOLLOW OUTLINE RINGS ── */}

      {/* Top center: Green ring */}
      <div
        className="absolute animate-float-slow-2"
        style={{
          top: '6%',
          left: '48%',
          width: '50px',
          height: '50px',
          borderRadius: '50%',
          border: '2px solid #81c995',
          opacity: 0.7,
        }}
      />

      {/* Mid left: Blue ring */}
      <div
        className="absolute animate-float-slow-1"
        style={{
          top: '44%',
          left: '31%',
          width: '68px',
          height: '68px',
          borderRadius: '50%',
          border: '2px solid #aecbfa',
          opacity: 0.65,
        }}
      />

      {/* Mid right: Yellow ring */}
      <div
        className="absolute animate-float-slow-3"
        style={{
          top: '50%',
          right: '5%',
          width: '64px',
          height: '64px',
          borderRadius: '50%',
          border: '2px solid #fde292',
          opacity: 0.75,
        }}
      />

      {/* Bottom right: Blue hollow ring */}
      <div
        className="absolute animate-float-slow-4"
        style={{
          bottom: '14%',
          right: '7%',
          width: '80px',
          height: '80px',
          borderRadius: '50%',
          border: '2px solid #aecbfa',
          opacity: 0.6,
        }}
      />

      {/* ── SMALL SOLID DOTS ── */}

      {/* Blue dot, top center */}
      <div
        className="absolute animate-float-slow-3"
        style={{
          top: '11%',
          left: '38%',
          width: '13px',
          height: '13px',
          borderRadius: '50%',
          backgroundColor: '#aecbfa',
        }}
      />

      {/* Pink/Red dot, mid center */}
      <div
        className="absolute animate-float-slow-1"
        style={{
          top: '46%',
          left: '52%',
          width: '20px',
          height: '20px',
          borderRadius: '50%',
          backgroundColor: '#f6aea9',
        }}
      />

      {/* Green dot */}
      <div
        className="absolute animate-float-slow-2"
        style={{
          top: '60%',
          left: '63%',
          width: '11px',
          height: '11px',
          borderRadius: '50%',
          backgroundColor: '#81c995',
        }}
      />

      {/* Blue tiny dot below green */}
      <div
        className="absolute animate-float-slow-4"
        style={{
          top: '65%',
          left: '64%',
          width: '9px',
          height: '9px',
          borderRadius: '50%',
          backgroundColor: '#aecbfa',
        }}
      />

      {/* Yellow dot mid-right */}
      <div
        className="absolute animate-float-slow-3"
        style={{
          top: '55%',
          right: '15%',
          width: '13px',
          height: '13px',
          borderRadius: '50%',
          backgroundColor: '#fde292',
        }}
      />

      {/* Blue dot upper right */}
      <div
        className="absolute animate-float-slow-1"
        style={{
          top: '22%',
          right: '13%',
          width: '14px',
          height: '14px',
          borderRadius: '50%',
          backgroundColor: '#aecbfa',
        }}
      />

      {/* Small grey dot left center */}
      <div
        className="absolute animate-float-slow-2"
        style={{
          top: '52%',
          left: '8%',
          width: '8px',
          height: '8px',
          borderRadius: '50%',
          backgroundColor: '#cbd5e1',
        }}
      />

      {/* ── SVG TRIANGLES ── */}

      {/* Blue triangle — left side */}
      <div className="absolute animate-float-slow-2" style={{ top: '27%', left: '15%' }}>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <polygon points="10,1 19,19 1,19" fill="#aecbfa" />
        </svg>
      </div>

      {/* Red triangle — upper right */}
      <div className="absolute animate-float-slow-3" style={{ top: '14%', right: '23%' }}>
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
          <polygon points="10,1 19,19 1,19" fill="#f6aea9" />
        </svg>
      </div>

      {/* ── CAPSULE / PILL SHAPES ── */}

      {/* Yellow capsule — left */}
      <div
        className="absolute animate-float-slow-4"
        style={{
          top: '37%',
          left: '11%',
          width: '62px',
          height: '20px',
          borderRadius: '999px',
          backgroundColor: '#fde292',
          transform: 'rotate(-8deg)',
        }}
      />

      {/* Green capsule — bottom center */}
      <div
        className="absolute animate-float-slow-1"
        style={{
          bottom: '17%',
          left: '62%',
          width: '70px',
          height: '18px',
          borderRadius: '999px',
          backgroundColor: '#81c995',
          opacity: 0.75,
          transform: 'rotate(5deg)',
        }}
      />

      {/* Pink/Red line segment — right */}
      <div
        className="absolute animate-float-slow-2"
        style={{
          top: '68%',
          right: '13%',
          width: '48px',
          height: '5px',
          borderRadius: '999px',
          backgroundColor: '#f6aea9',
          opacity: 0.8,
          transform: 'rotate(-10deg)',
        }}
      />

      {/* Green line — top right */}
      <div
        className="absolute animate-float-slow-3"
        style={{
          top: '9%',
          right: '33%',
          width: '42px',
          height: '4px',
          borderRadius: '999px',
          backgroundColor: '#81c995',
          opacity: 0.7,
          transform: 'rotate(14deg)',
        }}
      />

      {/* ── PLUS (+) MARKERS ── */}

      <div
        className="absolute animate-float-slow-1"
        style={{
          top: '15%',
          left: '25%',
          fontSize: '20px',
          fontWeight: 900,
          color: '#aecbfa',
          lineHeight: 1,
        }}
      >
        +
      </div>

      <div
        className="absolute animate-float-slow-3"
        style={{
          top: '38%',
          right: '29%',
          fontSize: '18px',
          fontWeight: 900,
          color: '#81c995',
          lineHeight: 1,
        }}
      >
        +
      </div>

      <div
        className="absolute animate-float-slow-2"
        style={{
          bottom: '26%',
          left: '57%',
          fontSize: '20px',
          fontWeight: 900,
          color: '#f6aea9',
          lineHeight: 1,
        }}
      >
        +
      </div>

      <div
        className="absolute animate-float-slow-4"
        style={{
          top: '73%',
          right: '37%',
          fontSize: '16px',
          fontWeight: 900,
          color: '#fde292',
          lineHeight: 1,
        }}
      >
        +
      </div>
    </div>
  );
};

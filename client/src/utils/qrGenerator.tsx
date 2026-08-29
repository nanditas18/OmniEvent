import React from 'react';

interface QRCodeSVGProps {
  value: string;
  size?: number;
  fgColor?: string;
  bgColor?: string;
}

// Deterministic pseudo-random number generator from string hash
function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export const UniqueQRCodeSVG: React.FC<QRCodeSVGProps> = ({
  value,
  size = 160,
  fgColor = '#5C1D24',
  bgColor = '#FFFFFF',
}) => {
  const gridSize = 21; // Standard Version 1 QR code grid size (21x21 modules)
  const hash = hashString(value);

  // Helper to check if coordinates fall within finder patterns (top-left, top-right, bottom-left)
  const isFinderPattern = (r: number, c: number): boolean => {
    // Top-Left (0..6, 0..6)
    if (r <= 6 && c <= 6) return true;
    // Top-Right (0..6, 14..20)
    if (r <= 6 && c >= 14) return true;
    // Bottom-Left (14..20, 0..6)
    if (r >= 14 && c <= 6) return true;
    return false;
  };

  // Helper to check if coordinate is part of timing pattern lines
  const isTimingPattern = (r: number, c: number): boolean => {
    if (r === 6 || c === 6) return true;
    return false;
  };

  // Generate 21x21 module matrix
  const matrix: boolean[][] = Array.from({ length: gridSize }, () =>
    Array(gridSize).fill(false)
  );

  // Fill data modules deterministically based on string characters & hash
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (isFinderPattern(r, c)) continue; // Handled separately for crisp render

      // Deterministic calculation based on charCode at offset + hash
      const charIndex = (r * gridSize + c) % value.length;
      const charCode = value.charCodeAt(charIndex);
      const seed = (hash * (r + 1) * (c + 1) + charCode * 31) % 100;
      matrix[r][c] = seed > 42;
    }
  }

  const moduleSize = size / gridSize;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="rounded-lg shadow-sm border border-rose-border"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Background */}
      <rect width={size} height={size} fill={bgColor} />

      {/* 1. Finder Pattern Top-Left */}
      <rect x={0} y={0} width={moduleSize * 7} height={moduleSize * 7} fill={fgColor} />
      <rect x={moduleSize} y={moduleSize} width={moduleSize * 5} height={moduleSize * 5} fill={bgColor} />
      <rect x={moduleSize * 2} y={moduleSize * 2} width={moduleSize * 3} height={moduleSize * 3} fill={fgColor} />

      {/* 2. Finder Pattern Top-Right */}
      <rect x={moduleSize * 14} y={0} width={moduleSize * 7} height={moduleSize * 7} fill={fgColor} />
      <rect x={moduleSize * 15} y={moduleSize} width={moduleSize * 5} height={moduleSize * 5} fill={bgColor} />
      <rect x={moduleSize * 16} y={moduleSize * 2} width={moduleSize * 3} height={moduleSize * 3} fill={fgColor} />

      {/* 3. Finder Pattern Bottom-Left */}
      <rect x={0} y={moduleSize * 14} width={moduleSize * 7} height={moduleSize * 7} fill={fgColor} />
      <rect x={moduleSize} y={moduleSize * 15} width={moduleSize * 5} height={moduleSize * 5} fill={bgColor} />
      <rect x={moduleSize * 2} y={moduleSize * 16} width={moduleSize * 3} height={moduleSize * 3} fill={fgColor} />

      {/* Data modules */}
      {matrix.map((row, r) =>
        row.map((isDark, c) => {
          if (isFinderPattern(r, c)) return null;
          if (isDark) {
            return (
              <rect
                key={`${r}-${c}`}
                x={c * moduleSize}
                y={r * moduleSize}
                width={moduleSize}
                height={moduleSize}
                fill={fgColor}
              />
            );
          }
          return null;
        })
      )}
    </svg>
  );
};

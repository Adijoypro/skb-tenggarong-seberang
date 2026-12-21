import { useMemo } from 'react';
import { generateQrMatrix, qrMatrixToSvgPath } from '@/lib/qr';

interface Props {
  value: string;
  size?: number;
  className?: string;
  label?: string;
}

export default function QrCodeSvg({ value, size = 128, className = '', label = 'QR Code Verifikasi' }: Props) {
  const svgData = useMemo(() => {
    try {
      const matrix = generateQrMatrix(value);
      return qrMatrixToSvgPath(matrix, 2);
    } catch {
      return null;
    }
  }, [value]);

  if (!svgData) return null;

  return (
    <svg
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox={svgData.viewBox}
      shapeRendering="crispEdges"
      className={`rounded-xl bg-white p-1 shadow-xs ${className}`}
    >
      <rect width="100%" height="100%" fill="#ffffff" />
      <path d={svgData.path} fill="#09090b" />
    </svg>
  );
}

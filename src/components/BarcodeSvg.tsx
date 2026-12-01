import { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';

interface BarcodeSvgProps {
  code: string;
  height?: number;
  className?: string;
}

export function BarcodeSvg({ code, height = 56, className = 'w-full h-16' }: BarcodeSvgProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl || !code) return;

    try {
      svgEl.innerHTML = '';
      JsBarcode(svgEl, code, {
        format: 'CODE128',
        lineColor: '#0f172a',
        width: 2,
        height,
        displayValue: false,
        margin: 0,
      });
    } catch (err) {
      console.warn('바코드 생성 오류:', err);
    }
  }, [code, height]);

  return <svg ref={svgRef} className={className} />;
}

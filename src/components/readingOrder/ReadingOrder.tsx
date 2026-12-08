import { useMemo } from 'react';

import { rotateViewport } from '../../services/bboxService';
import type { IColorScheme, PageReadingOrderItem } from '../bbox/Bbox';

import './ReadingOrder.scss';

interface IReadingOrderLayerProps {
  items: PageReadingOrderItem[];
  selectedIds: ReadonlySet<string>;
  viewport: number[];
  rotation: number;
  pageScale: number;
  colorScheme?: IColorScheme;
}

export function ReadingOrderLayer({
  items,
  selectedIds,
  viewport,
  rotation,
  pageScale,
  colorScheme,
}: IReadingOrderLayerProps) {
  const [viewportX0, viewportY0, viewportX1, viewportY1] = rotateViewport(rotation, viewport);
  const width = useMemo(() => viewportX1 - viewportX0, [viewportX1, viewportX0]);
  const height = useMemo(() => viewportY1 - viewportY0, [viewportY1, viewportY0]);
  const points = useMemo(
    () =>
      [...items]
        .sort((a, b) => a.order - b.order)
        .map((item) => {
          const [x, y, bboxWidth, bboxHeight] = item.location.map(Number);

          return {
            id: item.id,
            order: item.order,
            x: x + bboxWidth / 2,
            y: height - y - bboxHeight / 2,
          };
        }),
    [items, height],
  );
  const markerPoints = useMemo(
    () =>
      [...points].sort((a, b) => {
        const aSelected = selectedIds.has(a.id);
        const bSelected = selectedIds.has(b.id);
        if (aSelected !== bSelected) return aSelected ? 1 : -1;
        return b.order - a.order;
      }),
    [points, selectedIds],
  );

  return (
    <svg
      className="reading-order-layer"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {points.slice(0, -1).map((point, index) => {
        const nextPoint = points[index + 1];

        return (
          <line
            key={`${point.id}-${nextPoint.id}`}
            x1={point.x}
            y1={point.y}
            x2={nextPoint.x}
            y2={nextPoint.y}
            className="reading-order-line"
          />
        );
      })}
      {markerPoints.map((point) => (
        <g
          key={`${point.id}-${point.order}`}
          className={`reading-order-marker${selectedIds.has(point.id) ? ' reading-order-marker_selected' : ''}`}
        >
          <g transform={`translate(${point.x}, ${point.y})`}>
            <circle
              r={10 / pageScale}
              style={
                selectedIds.has(point.id)
                  ? { fill: colorScheme?.readingOrderSelected || 'rgba(57, 105, 226, 0.95)' }
                  : undefined
              }
            />
            <text textAnchor="middle" dominantBaseline="central" fontSize={10 / pageScale}>
              {point.order}
            </text>
          </g>
        </g>
      ))}
    </svg>
  );
}

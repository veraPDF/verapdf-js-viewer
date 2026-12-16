import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';

import { rotateViewport } from '../../services/bboxService';
import { IColorScheme, PageReadingOrderItem, ReadingOrderItem } from '../bbox/Bbox';

import './ReadingOrder.scss';

interface IReadingOrderLayerProps {
  items: PageReadingOrderItem[];
  selectedIds: ReadonlySet<string>;
  targetReadingPoint?: ReadingOrderItem;
  viewport: number[];
  rotation: number;
  pageScale: number;
  colorScheme?: IColorScheme;
  onCircleClick: (point: PageReadingOrderItem) => void;
  disabled: boolean;
}

interface IPosition {
  x: number;
  y: number;
}

type IReadingOrderPoint = PageReadingOrderItem & IPosition;

interface ICluster {
  id: string;
  x: number;
  y: number;
  minOrder: number;
  points: IReadingOrderPoint[];
}

interface IClusterPopupLayout extends IPosition {
  columns: number;
  contentWidth: number;
  contentHeight: number;
  width: number;
  height: number;
}

interface IReadingOrderColorStyle extends CSSProperties {
  '--reading-order-line': string;
  '--reading-order-border': string;
  '--reading-order-outline': string;
  '--reading-order-hover': string;
  '--reading-order-selected': string;
  '--reading-order-target': string;
  '--reading-order-circle': string;
  '--reading-order-circle-hover': string;
  '--reading-order-text': string;
  '--reading-order-disabled': string;
  '--reading-order-popup-background': string;
  '--reading-order-popup-shadow': string;
}

const CLUSTER_THRESHOLD = 16; // max circle distance for grouping
const CIRCLE_RADIUS = 10;
const CLUSTER_STACK_OFFSET = 3;
const CC_MIN_WIDTH = CIRCLE_RADIUS * 2;
const CC_HORIZONTAL_PADDING = 10;
const CC_CHARACTER_WIDTH = 6;
const CP_MARKER_GAP = 8; // gap between circle and popup
const CP_CIRCLE_SIZE = 26;
const CP_CIRCLE_RADIUS = 9;
const CP_PADDING = 8;
const CP_FRAME = 10;
const CP_MAX_COLUMNS = 6;
const CP_OPTION_FONT_SIZE = 10;
const READING_ORDER_BLUE_FALLBACK = 'rgba(57, 105, 226, 0.95)';

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const getClusterPopupLayout = (
  point: IPosition,
  pointCount: number,
  viewportWidth: number,
  viewportHeight: number,
  pageScale: number,
): IClusterPopupLayout => {
  const columns = clamp(pointCount, 1, CP_MAX_COLUMNS);
  const rows = Math.ceil(pointCount / columns);
  const contentWidth = columns * CP_CIRCLE_SIZE + CP_PADDING;
  const contentHeight = rows * CP_CIRCLE_SIZE + CP_PADDING;
  const width = contentWidth + CP_FRAME;
  const height = contentHeight + CP_FRAME;

  const areaWidth = viewportWidth * pageScale;
  const areaHeight = viewportHeight * pageScale;
  const pointX = point.x * pageScale;
  const pointY = point.y * pageScale;

  const distance = CIRCLE_RADIUS + CP_MARKER_GAP;
  const above = pointY - distance - height;
  const top = above >= 0 ? above : pointY + distance;

  return {
    columns,
    contentWidth,
    contentHeight,
    width,
    height,
    x: clamp(pointX - width / 2, 0, areaWidth - width) / areaWidth,
    y: clamp(top, 0, areaHeight - height) / areaHeight,
  };
};

export function ReadingOrderLayer({
  items,
  selectedIds,
  viewport,
  rotation,
  pageScale,
  colorScheme,
  onCircleClick,
  disabled,
  targetReadingPoint,
}: IReadingOrderLayerProps) {
  const [activeCluster, setActiveCluster] = useState<ICluster | null>(null);

  const markerLayerRef = useRef<SVGSVGElement>(null);
  const clusterPopupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activeCluster) {
      return;
    }

    const closeOnOutsideClick = (event: MouseEvent) => {
      const target = event.target;

      if (
        target instanceof Node &&
        (markerLayerRef.current?.contains(target) || clusterPopupRef.current?.contains(target))
      ) {
        return;
      }

      setActiveCluster(null);
    };

    document.addEventListener('click', closeOnOutsideClick, true);

    return () => document.removeEventListener('click', closeOnOutsideClick, true);
  }, [activeCluster]);

  const [viewportX0, viewportY0, viewportX1, viewportY1] = rotateViewport(rotation, viewport);
  const width = useMemo(() => viewportX1 - viewportX0, [viewportX1, viewportX0]);
  const height = useMemo(() => viewportY1 - viewportY0, [viewportY1, viewportY0]);
  const points = useMemo(
    () =>
      [...items]
        .sort((a, b) => a.order - b.order)
        .map((item) => {
          const [x, y, bboxWidth, bboxHeight] = item.bbox.location.map(Number);

          return {
            ...item,
            x: x + bboxWidth / 2,
            y: height - y - bboxHeight / 2,
            pageMaxOrder: items.length,
          };
        }),
    [items, height],
  );

  const clusters = useMemo(() => {
    const threshold = CLUSTER_THRESHOLD / pageScale;
    const list: ICluster[] = [];

    for (const point of points) {
      const target = list.find((c) => Math.hypot(point.x - c.x, point.y - c.y) <= threshold);

      if (target) {
        target.points.push(point);
        const length = target.points.length;
        target.x = (target.x * (length - 1) + point.x) / length;
        target.y = (target.y * (length - 1) + point.y) / length;
      } else {
        list.push({
          id: `cluster-${point.id}`,
          x: point.x,
          y: point.y,
          minOrder: point.order,
          points: [point],
        });
      }
    }

    return list;
  }, [points, pageScale]);

  const clusterPopupLayout = useMemo(
    () =>
      activeCluster && width > 0 && height > 0
        ? getClusterPopupLayout(activeCluster, activeCluster.points.length, width, height, pageScale)
        : null,
    [activeCluster, width, height, pageScale],
  );

  const colorStyle: IReadingOrderColorStyle = {
    '--reading-order-line': colorScheme?.readingOrderLine || '#6d6d6d',
    '--reading-order-border': colorScheme?.readingOrderBorder || READING_ORDER_BLUE_FALLBACK,
    '--reading-order-outline': colorScheme?.readingOrderOutLine || '#ffffff',
    '--reading-order-hover': colorScheme?.readingOrderHover || READING_ORDER_BLUE_FALLBACK,
    '--reading-order-selected': colorScheme?.readingOrderSelected || READING_ORDER_BLUE_FALLBACK,
    '--reading-order-target': colorScheme?.readingOrderTarget || READING_ORDER_BLUE_FALLBACK,
    '--reading-order-disabled': colorScheme?.readingOrderDisabled || '#4d4d4da0',
    '--reading-order-circle': colorScheme?.readingOrderCircle || '#6d6d6d',
    '--reading-order-circle-hover': colorScheme?.readingOrderCircleHover || '#434343',
    '--reading-order-text': colorScheme?.readingOrderText || '#ffffff',
    '--reading-order-popup-background': colorScheme?.readingOrderPopupBg || '#f8fafc',
    '--reading-order-popup-shadow':
      colorScheme?.readingOrderPopupShadow || '0 3px 10px rgba(16, 24, 40, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.9)',
  };

  const handlePointClick = (point: (typeof points)[number]) => onCircleClick(point);

  return (
    <>
      <svg
        ref={markerLayerRef}
        className="reading-order-layer"
        style={colorStyle}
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
        {clusters.map((cluster) => {
          const firstPoint = cluster.points[0];
          const hasMultiplePoints = cluster.points.length > 1;

          const selectedClusterPoint = cluster.points.find(({ id }) => selectedIds.has(id));
          const targetClusterPoint = cluster.points.find(({ id }) => targetReadingPoint?.id === id);

          const orderLabel = hasMultiplePoints
            ? `${targetClusterPoint?.order || selectedClusterPoint?.order || firstPoint.order}  +${cluster.points.length - 1}`
            : `${firstPoint.order}`;

          const circleHeight = (CIRCLE_RADIUS * 2) / pageScale;
          const circleWidth =
            Math.max(CC_MIN_WIDTH, CC_HORIZONTAL_PADDING + orderLabel.length * CC_CHARACTER_WIDTH) / pageScale;
          const stackOffset = CLUSTER_STACK_OFFSET / pageScale;

          return (
            <g
              key={`${cluster.id}-${cluster.minOrder}`}
              className={`reading-order-marker${hasMultiplePoints ? ' reading-order-marker_cluster' : ''}${selectedClusterPoint ? ' reading-order-marker_selected' : ''}${targetClusterPoint ? ' reading-order-marker_target' : ''}${disabled ? ' reading-order-marker_disabled' : ''}`}
              onClick={(event) => {
                event.stopPropagation();
                if (disabled) return;
                if (hasMultiplePoints) {
                  setActiveCluster((current) => (current?.id === cluster.id ? null : cluster));
                } else {
                  setActiveCluster(null);
                  handlePointClick(firstPoint);
                }
              }}
            >
              <g transform={`translate(${cluster.x}, ${cluster.y})`}>
                {hasMultiplePoints ? (
                  <>
                    <rect
                      className="reading-order-cluster-layer"
                      x={-circleWidth / 2 + stackOffset}
                      y={-circleHeight / 2 + stackOffset}
                      width={circleWidth}
                      height={circleHeight}
                      rx={circleHeight / 2}
                    />
                    <rect
                      className="reading-order-cluster-front"
                      x={-circleWidth / 2}
                      y={-circleHeight / 2}
                      width={circleWidth}
                      height={circleHeight}
                      rx={circleHeight / 2}
                    />
                  </>
                ) : (
                  <circle r={CIRCLE_RADIUS / pageScale} />
                )}
                <text textAnchor="middle" dominantBaseline="central" fontSize={CIRCLE_RADIUS / pageScale}>
                  {orderLabel}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
      {activeCluster && clusterPopupLayout && (
        <div
          ref={clusterPopupRef}
          className="reading-order-cluster-popup"
          style={{
            ...colorStyle,
            left: `${clusterPopupLayout.x * 100}%`,
            top: `${clusterPopupLayout.y * 100}%`,
          }}
          role="group"
          aria-label="Choose a reading order point"
          onClick={(event) => event.stopPropagation()}
        >
          <svg
            width={clusterPopupLayout.contentWidth}
            height={clusterPopupLayout.contentHeight}
            viewBox={`0 0 ${clusterPopupLayout.contentWidth} ${clusterPopupLayout.contentHeight}`}
          >
            {activeCluster.points.map((point, index) => {
              const cx = CP_PADDING / 2 + (index % clusterPopupLayout.columns) * CP_CIRCLE_SIZE + CP_CIRCLE_SIZE / 2;
              const cy =
                CP_PADDING / 2 + Math.floor(index / clusterPopupLayout.columns) * CP_CIRCLE_SIZE + CP_CIRCLE_SIZE / 2;
              const isSelected = selectedIds.has(point.id);
              const isTarget = targetReadingPoint?.id === point.id;

              return (
                <g
                  key={point.id}
                  className={`reading-order-cluster-option${isSelected ? ' reading-order-cluster-option_selected' : ''}${isTarget ? ' reading-order-cluster-option_target' : ''}`}
                  onClick={() => {
                    setActiveCluster(null);
                    handlePointClick(point);
                  }}
                >
                  <circle cx={cx} cy={cy} r={CP_CIRCLE_RADIUS} />
                  <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central" fontSize={CP_OPTION_FONT_SIZE}>
                    {point.order}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </>
  );
}

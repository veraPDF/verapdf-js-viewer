import { FC, memo, useContext, useMemo, MouseEvent } from 'react';
import styled from 'styled-components';
import { TreeBboxSelectionMode, ReadingOrderMode } from '../../enums/treeBboxSelectionMode';
import { ViewerContext } from '../viewerContext/ViewerContext';

import './bbox.scss';

const bboxBorder = 'grey';
const bboxRelatedBorder = 'rgba(255,176,0,0.5)';
const bboxStructuredBorder = 'rgba(255,255,255,0)';
const bboxSelectedStructuredBorder = 'rgba(255,122,0,1)';

const bboxReadingOrderBorder = 'rgba(57, 105, 226, 0.88)';
const bboxReadingOrderBg = 'rgba(57, 105, 226, 0.58)';

const bboxBorderHover = 'orangered';
const bboxStructuredBorderHover = 'rgba(255,122,0,1)';

const bboxBg = 'rgba(255,255,255,0)';
const bboxBgSelected = 'rgba(255,69,0,0.5)';
const bboxBgRelated = 'rgba(255,176,0,0.3)';
const bboxBgStructured = 'rgba(255,255,255,0)';
const bboxBgSelectedStructured = 'rgba(255,100,0,0.4)';

const bboxBorderWidth = 2;
const bboxLabelLineHeight = 14;
const bboxLabelVerticalPadding = 1;
const bboxLabelHeight = bboxLabelLineHeight + bboxLabelVerticalPadding * 2;

export interface IBbox {
  location: (number | string)[];
  id: string;
  readingOrder?: PageReadingOrderItem;
  isVisible?: boolean;
  isSelectable?: boolean;
  source?: string;
  index?: number;
  groupId?: string;
  bboxTitle?: string;
  mcidList?: number[];
  annotIndex?: number;
  operatorIndex?: number;
  contentItemPath?: number[];
  subOperatorIndex?: number | '*';
  area?: number;
}

export interface ReadingOrderItem {
  id: string;
  order: number;
  name: string;
}

export interface ReadingOrder {
  order: ReadingOrderItem[];
  mode: ReadingOrderMode[];
}

export type ReadingOrderById = ReadonlyMap<string, ReadingOrderItem>;

export interface PageReadingOrderItem extends ReadingOrderItem {
  bbox: IBbox;
  pageMaxOrder: number;
}

export interface ReadingOrderPageItem extends ReadingOrderItem {
  pageMaxOrder: number;
  page: number;
}

export type ReadingOrderByPage = Record<number, ReadingOrderPageItem[]>;

export interface IMcidItem {
  mcid: number;
  pageIndex: number;
}

export interface IAnnotItem {
  pageIndex: number;
  annotIndex: number;
  rect: number[];
}

export interface IColorScheme {
  border?: string;
  borderHovered?: string;
  borderSelected?: string;
  borderRelated?: string;
  borderStructured?: string;
  borderSelectedStructured?: string;
  background?: string;
  backgroundHovered?: string;
  backgroundSelected?: string;
  backgroundRelated?: string;
  backgroundStructured?: string;
  backgroundSelectedStructured?: string;
  backgroundReadingOrder?: string;
  borderReadingOrder?: string;
  readingOrderHover?: string;
  readingOrderSelected?: string;
  readingOrderTarget?: string;
  readingOrderDisabled?: string;
  readingOrderCircle?: string;
  readingOrderCircleHover?: string;
  readingOrderText?: string;
  readingOrderPopupBg?: string;
  readingOrderPopupShadow?: string;
  readingOrderLine?: string;
  readingOrderOutLine?: string;
  readingOrderBorder?: string;
}

interface IBboxProps {
  bbox: IBbox;
  disabled: boolean;
  selected?: boolean;
  related?: boolean;
  structured?: boolean;
  scale: number;
  colorScheme?: IColorScheme;
  selectionMode?: TreeBboxSelectionMode;
  onClick?(e: MouseEvent): void;
  pageBorders: { height?: number; width?: number };
  readingOrderMode?: ReadingOrderMode[];
}

export interface IRenderBboxProps {
  left: string;
  width: string;
  height: string;
  top: string;
  disabled: boolean;
  related?: boolean;
  selected?: boolean;
  structured?: boolean;
  scale: number;
  colorScheme?: IColorScheme;
  selectionMode?: TreeBboxSelectionMode;
  selectable?: boolean;
  onClick?(e: MouseEvent): void;
}

interface IBboxDivProps {
  left: string;
  bottom: string;
  width: string;
  height: string;
  top?: string;
  colorScheme?: IColorScheme;
}

export type TreeElementBbox = [Array<IMcidItem | undefined>, string];

const BboxDiv = styled.div<IBboxDivProps>`
  mix-blend-mode: normal;
  left: ${(props: IBboxDivProps) => props.left};
  bottom: ${(props: IBboxDivProps) => props.bottom};
  height: ${(props: IBboxDivProps) => props.height};
  width: ${(props: IBboxDivProps) => props.width};
  top: ${(props: IBboxDivProps) => props.top};
  border-color: ${(props: IBboxDivProps) => (props.colorScheme && props.colorScheme.border) || bboxBorder};
  background-color: ${(props: IBboxDivProps) => (props.colorScheme && props.colorScheme.background) || bboxBg};
  &:hover {
    border-color: ${(props: IBboxDivProps) =>
      (props.colorScheme && props.colorScheme.borderHovered) || bboxBorderHover};
    background-color: ${(props: IBboxDivProps) => (props.colorScheme && props.colorScheme.backgroundHovered) || bboxBg};
  }
  &.pdf-bbox_selected {
    border-color: ${(props: IBboxDivProps) =>
      (props.colorScheme && props.colorScheme.borderSelected) || bboxBorderHover};
    background-color: ${(props: IBboxDivProps) =>
      (props.colorScheme && props.colorScheme.backgroundSelected) || bboxBgSelected};
  }
  &.pdf-bbox_related {
    border-color: ${(props: IBboxDivProps) =>
      (props.colorScheme && props.colorScheme.borderRelated) || bboxRelatedBorder};
    background-color: ${(props: IBboxDivProps) =>
      (props.colorScheme && props.colorScheme.backgroundRelated) || bboxBgRelated};
  }
  &.pdf-bbox_structured {
    &:hover {
      border-color: ${bboxStructuredBorderHover};
    }
    border-color: ${(props: IBboxDivProps) =>
      (props.colorScheme && props.colorScheme.borderStructured) || bboxStructuredBorder};
    background-color: ${(props: IBboxDivProps) =>
      (props.colorScheme && props.colorScheme.backgroundStructured) || bboxBgStructured};
  }
  &.pdf-bbox_structured_selected {
    border-color: ${(props: IBboxDivProps) =>
      (props.colorScheme && props.colorScheme.borderSelectedStructured) || bboxSelectedStructuredBorder};
    background-color: ${(props: IBboxDivProps) =>
      (props.colorScheme && props.colorScheme.backgroundSelectedStructured) || bboxBgSelectedStructured};
  }
  &.pdf-bbox_structured_selected_multiple {
    background-color: ${(props: IBboxDivProps) => (props.colorScheme && props.colorScheme.background) || bboxBg};
  }
  &.pdf-box_reading-order {
    &:hover {
      background-color: ${(props: IBboxDivProps) =>
        (props.colorScheme && props.colorScheme.backgroundReadingOrder) || bboxReadingOrderBg};
    }
    border-color: ${(props: IBboxDivProps) =>
      (props.colorScheme && props.colorScheme.readingOrderBorder) || bboxReadingOrderBorder};
    &.pdf-bbox_selected {
      border-color: ${(props: IBboxDivProps) =>
        (props.colorScheme && props.colorScheme.borderSelected) || bboxBorderHover};
      background-color: ${(props: IBboxDivProps) =>
        (props.colorScheme && props.colorScheme.backgroundSelected) || bboxBgSelected};
    }
  }
  &.pdf-bbox_unselectable:not(.pdf-bbox_selected):hover {
    border-color: transparent;
    background-color: transparent;
    cursor: default;
    z-index: -1;
  }
`;

const BboxLabel = styled.span<{
  colorScheme?: IColorScheme;
  insideTop: boolean;
  left: number;
  maxWidth?: number;
  selectable: boolean;
}>`
  position: absolute;
  left: ${(props) => props.left}px;
  top: ${(props) => (props.insideTop ? '0' : 'auto')};
  bottom: ${(props) => (props.insideTop ? 'auto' : '100%')};
  box-sizing: border-box;
  max-width: ${(props) => (props.maxWidth === undefined ? 'none' : `${props.maxWidth}px`)};
  padding: ${bboxLabelVerticalPadding}px 4px;
  border-radius: 2px 2px 0 0;
  background-color: ${(props) => (props.colorScheme && props.colorScheme.borderReadingOrder) || bboxReadingOrderBorder};
  color: #fff;
  font-size: 10px;
  font-weight: 500;
  line-height: ${bboxLabelLineHeight}px;
  overflow-wrap: anywhere;
  pointer-events: auto;
  cursor: ${(props) => (props.selectable ? 'pointer' : 'default')};
  &:hover {
    filter: brightness(1.15);
  }
`;
const clamp = (
  value: string | number,
  scale: number,
  {
    max,
    min = 0,
    offset = 0,
  }: {
    max?: number;
    min?: number;
    offset?: number;
  } = {},
) => {
  if (max === undefined) return Math.max((offset + +value) * scale, min);
  return Math.min(Math.max((offset + +value) * scale, min), max);
};

const Bbox: FC<IBboxProps> = (props: IBboxProps) => {
  const {
    bbox,
    disabled,
    selected,
    related,
    structured,
    scale,
    colorScheme,
    selectionMode,
    pageBorders,
    onClick,
    readingOrderMode,
  } = props;
  const { renderBbox } = useContext(ViewerContext);

  const [left, bottom, width, height, top, bboxLeft, labelTop] = useMemo<
    [string, string, string, string, string, number, number]
  >(() => {
    const x0 = clamp(bbox.location[0], scale, { max: pageBorders.width });
    const y0 = clamp(bbox.location[1], scale, { max: pageBorders.height });
    const w = clamp(bbox.location[2], scale, { max: pageBorders.width, offset: +bbox.location[0] }) - x0;
    if (bbox.location[3] === 'bottom') {
      return [
        `${x0}px`,
        '0',
        `${w}px`,
        'auto',
        `calc(100% - ${y0}px)`,
        x0,
        pageBorders.height === undefined ? Number.POSITIVE_INFINITY : pageBorders.height - y0,
      ];
    }
    if (bbox.location[3] === 'top') return [`${x0}px`, `${y0}px`, `${w}px`, 'auto', '0', x0, y0];
    const h = clamp(bbox.location[3], scale, { max: pageBorders.height, offset: +bbox.location[1] }) - y0;
    return [
      `${x0}px`,
      `${y0}px`,
      `${w}px`,
      `${h}px`,
      'auto',
      x0,
      pageBorders.height === undefined ? Number.POSITIVE_INFINITY : pageBorders.height - y0 - h,
    ];
  }, [bbox.location, scale, pageBorders.width, pageBorders.height]);

  const isSelected = useMemo(() => (selected ? ' pdf-bbox_selected' : ''), [selected]);
  const isRelated = useMemo(() => (related ? ' pdf-bbox_related' : ''), [related]);
  const isDisabled = useMemo(() => (disabled ? ' pdf-bbox_disabled' : ''), [disabled]);
  const isSelectable = useMemo(() => bbox.isSelectable !== false, [bbox.isSelectable]);
  const isReadingOrderActive = useMemo(
    () => Boolean(bbox.readingOrder && readingOrderMode?.length),
    [bbox.readingOrder, readingOrderMode],
  );
  const isInteractive = useMemo(() => isSelectable || isReadingOrderActive, [isSelectable, isReadingOrderActive]);
  const isUnselectable = useMemo(() => (isInteractive ? '' : ' pdf-bbox_unselectable'), [isInteractive]);
  const isStructured = useMemo(() => (structured ? ' pdf-bbox_structured' : ''), [structured]);
  const isReadingOrder = useMemo(
    () =>
      readingOrderMode?.includes(ReadingOrderMode.SHOW_BBOXES) && bbox.readingOrder ? ' pdf-box_reading-order' : '',
    [readingOrderMode, bbox.readingOrder],
  );
  const isStructuredSelected = useMemo(
    () => (structured && selected ? ' pdf-bbox_structured_selected' : ''),
    [structured, selected],
  );
  const isStructuredSelectedMultiple = useMemo(() => {
    if (structured && selected && selectionMode === TreeBboxSelectionMode.SELECTED_WITH_KIDS)
      return ' pdf-bbox_structured_selected_multiple';
    else return '';
  }, [structured, selected, selectionMode]);
  const readingOrderLabel = useMemo(() => {
    if (readingOrderMode?.includes(ReadingOrderMode.SHOW_TAGS)) {
      return bbox.readingOrder?.name;
    }
    return undefined;
  }, [readingOrderMode, bbox.readingOrder]);
  const labelInsideTop = useMemo(
    () => labelTop < bboxLabelHeight + bboxBorderWidth,
    [labelTop, bboxLabelHeight, bboxBorderWidth],
  );
  const labelLeft = useMemo(() => Math.max(-bboxBorderWidth, -bboxLeft), [bboxBorderWidth, bboxLeft]);
  const labelMaxWidth = useMemo(() => {
    return pageBorders.width === undefined ? undefined : Math.max(0, pageBorders.width - bboxLeft - labelLeft);
  }, [pageBorders.width, bboxLeft, labelLeft]);
  const handleClick = useMemo(() => {
    return isInteractive ? onClick : (e: MouseEvent) => e.stopPropagation();
  }, [isInteractive, onClick]);

  if (renderBbox) {
    return renderBbox({
      left,
      width,
      height,
      top,
      colorScheme,
      disabled,
      related,
      selected,
      scale,
      selectionMode,
      structured,
      selectable: isInteractive,
      onClick: handleClick,
    });
  }

  return (
    <BboxDiv
      className={`pdf-bbox${isSelected}${isRelated}${isReadingOrder}${isStructured}${isStructuredSelected}${isStructuredSelectedMultiple}${isDisabled}${isUnselectable}`}
      left={left}
      bottom={bottom}
      width={width}
      height={height}
      top={top}
      colorScheme={colorScheme || {}}
      title={bbox.bboxTitle}
      aria-describedby={bbox.bboxTitle}
      onClick={handleClick}
    >
      {readingOrderLabel ? (
        <BboxLabel
          colorScheme={colorScheme}
          insideTop={labelInsideTop}
          left={labelLeft}
          maxWidth={labelMaxWidth}
          selectable={isInteractive}
        >
          {readingOrderLabel}
        </BboxLabel>
      ) : null}
    </BboxDiv>
  );
};

export default memo(Bbox);

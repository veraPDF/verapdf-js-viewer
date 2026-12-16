import { MouseEvent } from 'react';
import { TreeBboxSelectionMode, ReadingOrderMode } from '../../enums/treeBboxSelectionMode';
import './bbox.scss';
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
    pageBorders: {
        height?: number;
        width?: number;
    };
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
export type TreeElementBbox = [Array<IMcidItem | undefined>, string];
declare const _default: import("react").NamedExoticComponent<IBboxProps>;
export default _default;

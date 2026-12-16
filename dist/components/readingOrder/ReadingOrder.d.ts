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
export declare function ReadingOrderLayer({ items, selectedIds, viewport, rotation, pageScale, colorScheme, onCircleClick, disabled, targetReadingPoint, }: IReadingOrderLayerProps): import("react").JSX.Element;
export {};

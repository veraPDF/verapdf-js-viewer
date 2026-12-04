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
export declare function ReadingOrderLayer({ items, selectedIds, viewport, rotation, pageScale, colorScheme, }: IReadingOrderLayerProps): import("react").JSX.Element;
export {};

import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import { IDocumentProps } from './IDocumentProps';
import { IPageProps } from '../pdfPage/IPageProps';
import { TreeBboxSelectionMode } from '../../enums/treeBboxSelectionMode';
import { IBboxLocation } from '../../index';
import { CustomBBox } from '../../services/bboxService';
import { IColorScheme, ReadingOrder, ReadingOrderByPage, ReadingOrderItem, ReadingOrderPageItem } from '../bbox/Bbox';
import './pdfDocument.scss';
export interface IPdfDocumentProps extends IDocumentProps, IPageProps {
    showAllPages?: boolean;
    customBbox?: CustomBBox;
    customBboxes?: CustomBBox[];
    activeBboxIndex?: {
        index: number;
        zoom: boolean;
    };
    activeBboxId?: {
        id: string;
        zoom: boolean;
    };
    activeBboxIds?: {
        id: string;
        zoom: boolean;
    }[];
    bboxes: IBboxLocation[];
    isTreeBboxesVisible: boolean;
    treeBboxSelectionMode?: TreeBboxSelectionMode;
    colorScheme?: IColorScheme;
    defaultHeight?: number;
    defaultWidth?: number;
    setScale?(scale: string): void;
    onPageRenderSuccess: () => void;
    autoScaleOptions?: {
        label: string;
        value: string;
    }[];
    onBboxesParsed?(pages: number[]): void;
    onPageChange?(page: number): void;
    onWarning?(warningCode: string): void;
    onSelectBbox(index: number | undefined): void;
    hiddenTreeIds?: string[];
    readingOrder?: ReadingOrder;
    selectedReadingPoint?: ReadingOrderPageItem;
    targetReadingPoint?: ReadingOrderPageItem;
    onSelectReadingPoint?: (point: ReadingOrderItem | null) => void;
    onGetReadingOrder?: (readingOrderByPage: ReadingOrderByPage) => void;
}
declare const _default: import("react").NamedExoticComponent<IPdfDocumentProps>;
export default _default;

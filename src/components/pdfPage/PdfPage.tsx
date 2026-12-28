import _ from 'lodash';
import {
  FC,
  MouseEvent,
  memo,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Page } from 'react-pdf';
import { PageCallback } from 'react-pdf/dist/shared/types';
import { usePrevious } from 'react-use';
import styled from 'styled-components';
import { useIntersection } from 'use-intersection';

import { ReadingOrderMode, TreeBboxSelectionMode } from '../../enums/treeBboxSelectionMode';
import {
  CustomBBox,
  checkIsBboxOutOfThePage,
  cleanArray,
  createAllBboxes,
  getBboxForViewport,
  getFormattedAnnotations,
  getLocationByContentItemPath,
  getPageReadingOrder,
  parseMcidToBbox,
} from '../../services/bboxService';
import { WARNING_CODES } from '../../services/constants';
import { AnyObject } from '../../types/generics';
import Bbox, {
  IBbox,
  IColorScheme,
  PageReadingOrderItem,
  ReadingOrderById,
  ReadingOrderItem,
  ReadingOrderPageItem,
  TreeElementBbox,
} from '../bbox/Bbox';
import { ReadingOrderLayer } from '../readingOrder/ReadingOrder';
import { ViewerContext } from '../viewerContext/ViewerContext';
import { IPageProps } from './IPageProps';

import './pdfPage.scss';

interface IPdfPageProps extends Omit<IPageProps, 'onPageRenderSuccess'> {
  bboxList?: IBbox[];
  treeElementsBboxes?: TreeElementBbox[];
  readingOrderById?: ReadingOrderById;
  readingOrderMode?: ReadingOrderMode[];
  treeBboxSelectionMode?: TreeBboxSelectionMode;
  customBbox?: CustomBBox;
  customBboxes?: CustomBBox[];
  isTreeBboxesVisible: boolean;
  defaultHeight?: number;
  defaultWidth?: number;
  structure?: AnyObject;
  colorScheme?: IColorScheme;
  groupId?: string;
  onPageRenderSuccess: (ref: HTMLDivElement) => void;
  onPageInViewport?(page: number, data: { isIntersecting?: boolean; intersectionRatio?: number }): void;
  isPageSelected?: boolean;
  onWarning?(warningCode: string): void;
  selectedReadingPoint?: ReadingOrderPageItem;
  targetReadingPoint?: ReadingOrderPageItem;
  onGetPageReadingOrder?: (page: number, items: PageReadingOrderItem[]) => void;
  onSelectReadingPoint?: (point: ReadingOrderItem | null) => void;
  isBboxInSelection?: (bbox: IBbox, selectedIds: string[]) => boolean;
}

interface IStyledPdfPageProps {
  height?: number;
  width?: number;
  scale: number;
  colorScheme?: IColorScheme;
}

const bboxBorderHover = 'orangered';

const StyledPdfPage = styled.div<IStyledPdfPageProps>`
  margin-left: auto;
  margin-right: auto;
  height: ${(props: IStyledPdfPageProps) => (props.height ? props.height * props.scale + 'px' : 'fit-content')};
  width: ${(props: IStyledPdfPageProps) => (props.width ? props.width * props.scale + 'px' : 'fit-content')};
  &.pdf-page_selected {
    outline-color: ${(props: IStyledPdfPageProps) =>
      (props.colorScheme && props.colorScheme.borderSelected) || bboxBorderHover};
  }
`;

const PdfPage: FC<IPdfPageProps> = (props) => {
  const { scrollInto } = useContext(ViewerContext);
  const { treeElementsBboxes, customBbox, customBboxes, bboxList, scale = 1, readingOrderMode } = props;
  const [page, setPage] = useState<PageCallback | null>(null);
  const prevPageBboxes = usePrevious({ page, treeElementsBboxes, customBbox, customBboxes });
  const intersectionRef = useRef<HTMLDivElement | null>(null);
  const [bboxesAll, setBboxesAll] = useState<IBbox[]>([]);
  const [bboxesAllReady, setBboxesAllReady] = useState(false);
  const [bboxesErrors, setBboxesErrors] = useState<Array<IBbox | null>>([]);
  const [loaded, setLoaded] = useState(false);
  const [pageScale, setPageScale] = useState(scale);
  const [pageViewport, setPageViewport] = useState<number[]>([]);
  const [isRendered, setIsRendered] = useState(false);
  const [isIntersecting, setIsIntersecting] = useState(false);
  const [intersectionRatio, setIntersectionRatio] = useState(0);

  const [pageBorders, setPageBorders] = useState<{ height?: number; width?: number }>({});
  useLayoutEffect(() => {
    if (intersectionRef.current) {
      const observer = new ResizeObserver((entries) => {
        window.requestAnimationFrame(() => {
          const { width, height } = entries[0].contentRect;
          setPageBorders({ width, height });
        });
      });
      setPageBorders({
        width: intersectionRef.current.clientWidth,
        height: intersectionRef.current.clientHeight,
      });
      observer.observe(intersectionRef.current);
      return () => observer.disconnect();
    }
    return;
  }, []);

  useIntersection(
    intersectionRef as React.RefObject<Element>,
    {
      threshold: [0.2, 0.4, 0.5, 0.6, 0.8, 1],
    },
    (entry) => {
      if (isIntersecting !== entry.isIntersecting) {
        setIsIntersecting(entry.isIntersecting);
      }
      if (intersectionRatio !== entry.intersectionRatio) {
        setIntersectionRatio(entry.intersectionRatio);
      }
    },
  );

  const { activeBboxId, activeBboxIds, activeBboxIndex } = useMemo(() => {
    const { id: activeBboxId } = props.activeBboxId ?? {};
    const activeBboxIds = (props.activeBboxIds ?? []).map(({ id }) => id);
    const { index: activeBboxIndex } = props.activeBboxIndex ?? {};
    return { activeBboxId, activeBboxIds, activeBboxIndex };
  }, [props.activeBboxIndex?.index, props.activeBboxId?.id, props.activeBboxIds]);

  const onPageClick = useCallback(
    (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      props.onBboxClick?.(null);
      props.onSelectReadingPoint?.(null);
    },
    [props.onBboxClick],
  );
  const onBboxClick = useCallback(
    (index: number, id: string, source?: string) => (e: MouseEvent) => {
      e.stopPropagation();
      props.onSelectReadingPoint?.(null);
      props.onBboxClick?.({ index, id, source });
    },
    [props.onBboxClick],
  );
  const onPageRenderSuccess = useCallback(() => {
    setIsRendered(true);
    props.onPageRenderSuccess?.(intersectionRef.current!);
    document.querySelectorAll<HTMLImageElement>('.pdf-page_rendered img')?.forEach((img) => {
      if (img.alt.includes('Annotation')) {
        const index = img.src.lastIndexOf('/') + 1;
        const name = img.src.substr(index);
        // @ts-expect-error expected
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        img.src = require(`pdfjs-dist/web/images/${name}`) || img.src;
      }
    });
  }, [props.onPageRenderSuccess]);
  const onPageLoadSuccess = useCallback(
    (page: PageCallback) => {
      setPage(page);
      setIsRendered(true);
      setPageViewport(page.view);
      props.onPageLoadSuccess?.(page);
    },
    [props.onPageLoadSuccess],
  );

  useEffect(() => {
    const triggeredByBboxList =
      prevPageBboxes &&
      prevPageBboxes.page === page &&
      _.isEqual(prevPageBboxes.customBbox, customBbox) &&
      _.isEqual(prevPageBboxes.customBboxes, customBboxes) &&
      prevPageBboxes.treeElementsBboxes === treeElementsBboxes;
    if (page) {
      if (triggeredByBboxList && !bboxList?.length) setBboxesErrors([]);
      else {
        Promise.all([page.getOperatorList(), page.getAnnotations()]).then(([operatorList, annotations]) => {
          const annotBBoxesAndOpPos = operatorList.argsArray[operatorList.argsArray.length - 3];
          const operationData = operatorList.argsArray[operatorList.argsArray.length - 2];
          const [positionData, noMCIDData, refPositionData] = operatorList.argsArray[operatorList.argsArray.length - 1];
          const annotsFormatted = getFormattedAnnotations(annotations);
          const errorBboxes = (bboxList ?? []).flatMap((bbox) => {
            let opData = operationData,
              posData = positionData,
              nMcidData = noMCIDData;
            let left = 0,
              bottom = 0;
            const { annotIndex } = bbox;
            if (annotIndex != null) {
              left = annotations[annotIndex]?.rect[0] ?? 0;
              bottom = annotations[annotIndex]?.rect[1] ?? 0;
              opData = annotBBoxesAndOpPos[annotIndex]?.[0] ?? [];
              [posData, nMcidData] = annotBBoxesAndOpPos[annotIndex]?.[1] ?? [[], []];
            }

            if (bbox.mcidList) {
              bbox.location = parseMcidToBbox(
                bbox.mcidList,
                posData,
                refPositionData,
                annotsFormatted,
                page.view,
                page.rotate,
                left,
                bottom,
              );
              if (_.isEmpty(bbox.location)) {
                return null;
              }
            } else if (bbox.contentItemPath) {
              bbox.location = getLocationByContentItemPath(bbox.contentItemPath, nMcidData, left, bottom);
            }

            if (_.isFinite(bbox.operatorIndex) && bbox.subOperatorIndex != null) {
              const { operatorIndex, subOperatorIndex } = bbox;
              const operator = opData[operatorIndex!];
              if (!Array.isArray(operator)) {
                bbox.location = [];
              } else if (subOperatorIndex === '*') {
                return operator.map((coords) => ({
                  ...bbox,
                  location: getBboxForViewport(coords, page.view, page.rotate, left, bottom),
                }));
              } else {
                const coords = operator[subOperatorIndex];
                bbox.location = coords ? getBboxForViewport(coords, page.view, page.rotate, left, bottom) : [];
              }
            }

            return bbox;
          });
          if (!triggeredByBboxList) {
            const allBboxes = createAllBboxes(
              treeElementsBboxes,
              positionData,
              refPositionData,
              annotsFormatted,
              page.view,
              page.rotate,
            );
            if (customBbox) {
              allBboxes.push({
                isVisible: true,
                id: customBbox.id,
                location: customBbox.rect,
                area: customBbox.rect[2] * customBbox.rect[3],
                isSelectable: customBbox.isSelectable,
              });
            }
            if (customBboxes?.length) {
              customBboxes.forEach((bbox) => {
                allBboxes.push({
                  id: bbox.id,
                  location: bbox.rect,
                  area: bbox.rect[2] * bbox.rect[3],
                  source: bbox.source,
                  isSelectable: bbox.isSelectable,
                  isVisible: true,
                });
              });
            }
            setBboxesAll(allBboxes);
            setBboxesAllReady(true);
          }
          setBboxesErrors(errorBboxes);
        });
      }
    }
  }, [page, bboxList, treeElementsBboxes, customBbox, customBboxes]);
  useEffect(() => {
    if (!loaded && isIntersecting) {
      setLoaded(true);
    }
    props.onPageInViewport?.(props.page, { isIntersecting, intersectionRatio });
  }, [isIntersecting, intersectionRatio, loaded]);
  useEffect(() => {
    if (scrollInto.page === props.page) {
      (intersectionRef.current as unknown as HTMLElement)?.scrollIntoView();
    }
  }, [scrollInto]);
  useEffect(() => {
    const width = pageViewport[2] - pageViewport[0];
    const height = pageViewport[3] - pageViewport[1];
    if (props.width && width) {
      return setPageScale((props.width / width) * scale);
    } else if (props.height && height) {
      return setPageScale((props.height / height) * scale);
    }

    setPageScale(scale);
  }, [pageViewport, scale, props.width, props.height]);

  const selectedBboxIds = useMemo(
    () => [...(!_.isNil(activeBboxId) ? [activeBboxId] : []), ...activeBboxIds],
    [activeBboxId, activeBboxIds],
  );
  const isShowReadingOrderBbox = useMemo(
    () =>
      readingOrderMode?.includes(ReadingOrderMode.SHOW_BBOXES) ||
      readingOrderMode?.includes(ReadingOrderMode.SHOW_TAGS),
    [readingOrderMode],
  );
  const isBboxSelected = useCallback(
    (bbox: IBbox) => {
      if (!_.isNil(activeBboxIndex)) return bbox.index === activeBboxIndex;

      const isDirectlySelected = selectedBboxIds.includes(bbox.id);

      switch (props.treeBboxSelectionMode) {
        case TreeBboxSelectionMode.SELECTED_WITH_KIDS: {
          return (
            isDirectlySelected ||
            (props.isBboxInSelection
              ? props.isBboxInSelection(bbox, selectedBboxIds)
              : selectedBboxIds.some((id) => bbox.id === id || bbox.id?.startsWith(`${id}:`)))
          );
        }
        case TreeBboxSelectionMode.SELECTED:
        default:
          return isDirectlySelected;
      }
    },
    [activeBboxIndex, selectedBboxIds, props.treeBboxSelectionMode, props.isBboxInSelection],
  );
  const isBboxRelated = useCallback(
    (bbox: IBbox) => {
      const [, , activeId] = props?.groupId?.split('-') || [];
      const [, , bboxId] = bbox?.groupId?.split('-') || [];
      return props.groupId ? activeId === bboxId && !isBboxSelected(bbox) : false;
    },
    [props.groupId, isBboxSelected],
  );
  const isBboxStructured = useCallback((bbox: IBbox) => _.isNil(bbox.index), []);
  const isBboxDisabled = useCallback(
    (bbox: IBbox) => {
      if (_.isNil(bbox)) return true;
      if (bbox.hasOwnProperty('isVisible')) return !bbox.isVisible;
      if (props.isTreeBboxesVisible) return false;
      const isReadingOrderVisible = bbox.readingOrder && isShowReadingOrderBbox;
      return !isReadingOrderVisible;
    },
    [props.isTreeBboxesVisible, readingOrderMode, isShowReadingOrderBbox],
  );

  const pageReadingOrder = useMemo(
    () => getPageReadingOrder(props.readingOrderById ?? new Map(), bboxesAll, props.page),
    [props.readingOrderById, bboxesAll, props.page],
  );

  useEffect(() => {
    if (bboxesAllReady) {
      props.onGetPageReadingOrder?.(props.page, pageReadingOrder);
    }
  }, [bboxesAllReady, pageReadingOrder, props.page, props.onGetPageReadingOrder]);

  const bboxes = useMemo(() => {
    const readingOrderById = new Map<string, PageReadingOrderItem>(pageReadingOrder.map((item) => [item.id, item]));
    const treeBboxes = bboxesAll.map((bbox) => {
      const readingOrder = readingOrderById.get(bbox.id);
      return readingOrder ? { ...bbox, readingOrder } : bbox;
    });
    /*
      Sorting bboxes in descending order of area
      Note: if the area of error bbox equal to the area of structure bbox,
      then we assume that the structure bbox has a larger area
    */
    return [...treeBboxes, ...cleanArray(bboxesErrors)].sort(
      ({ location: locationAll }, { location: locationError }) => {
        const getArea = (arr: Array<number | string>): number => _.round(+arr[2], 4) * _.round(+arr[3], 4);
        const areaAll = locationAll ? getArea(locationAll) : 0;
        const areaError = locationError ? getArea(locationError) : 0;
        return areaAll < areaError ? 1 : areaAll > areaError ? -1 : 0;
      },
    ) as IBbox[];
  }, [bboxesErrors, bboxesAll, pageReadingOrder]);
  const activeBboxes = useMemo(
    () =>
      bboxes.filter((bbox) => {
        return isBboxSelected(bbox);
      }),
    [bboxes, isBboxSelected],
  );
  const selectedReadingOrderIds = useMemo(() => {
    const ids = activeBboxes.map(({ id }) => id);
    if (props.selectedReadingPoint) {
      ids.push(props.selectedReadingPoint.id);
    }
    return new Set(ids);
  }, [activeBboxes, props.selectedReadingPoint]);

  useEffect(
    useCallback(() => {
      if (
        activeBboxes &&
        activeBboxes.length &&
        activeBboxes.every((activeBbox) => checkIsBboxOutOfThePage(activeBbox, scale, props.page))
      ) {
        props.onWarning?.(WARNING_CODES.BBOX_OUT_OF_THE_PAGE_VIEWPORT);
      }
    }, [activeBboxes, scale, props.page]),
    [activeBboxes],
  );

  return (
    <div className="pdf-page-min-margin-wrapper" style={{ margin: '0 15px' }}>
      <StyledPdfPage
        className={`pdf-page pdf-page_rendered${props.isPageSelected ? ' pdf-page_selected' : ''}`}
        data-page={props.page}
        onClick={onPageClick}
        height={!isRendered ? props.height || props.defaultHeight : undefined}
        width={!isRendered ? props.width || props.defaultWidth : undefined}
        scale={pageScale}
        ref={intersectionRef}
        colorScheme={props.colorScheme || {}}
      >
        {loaded ? (
          <>
            <Page
              pageNumber={props.page}
              error={props.pageError}
              height={props.height}
              width={props.width}
              loading={props.pageLoading}
              inputRef={props.inputRef}
              renderAnnotationLayer={props.renderAnnotationLayer}
              renderForms={props.renderInteractiveForms}
              renderTextLayer={props.renderTextLayer}
              scale={props.scale}
              suspense={false}
              onLoadError={props.onPageLoadError}
              onLoadSuccess={onPageLoadSuccess}
              onRenderError={props.onPageRenderError}
              onRenderSuccess={onPageRenderSuccess}
              onGetAnnotationsSuccess={props.onGetAnnotationsSuccess}
              onGetAnnotationsError={props.onGetAnnotationsError}
              onGetTextSuccess={props.onGetTextSuccess}
              onGetTextError={props.onGetTextError}
              customTextRenderer={props.customTextRenderer}
            />
            {isRendered ? (
              <div className="bbox-wrapper">
                {bboxes.map((bbox: IBbox, index) => (
                  <Bbox
                    key={index}
                    bbox={bbox}
                    pageBorders={pageBorders}
                    onClick={onBboxClick(bbox.index!, bbox.id, bbox.source)}
                    disabled={isBboxDisabled(bbox)}
                    structured={isBboxStructured(bbox)}
                    selected={isBboxSelected(bbox)}
                    related={isBboxRelated(bbox)}
                    scale={pageScale}
                    selectionMode={props.treeBboxSelectionMode}
                    colorScheme={props.colorScheme}
                    readingOrderMode={readingOrderMode}
                  />
                ))}
              </div>
            ) : null}
            {isRendered &&
            readingOrderMode?.includes(ReadingOrderMode.SHOW_ORDER) &&
            pageReadingOrder.length > 0 &&
            pageViewport.length >= 4 &&
            pageScale > 0 ? (
              <ReadingOrderLayer
                disabled={!!props.selectedReadingPoint && props.selectedReadingPoint.page !== props.page}
                items={pageReadingOrder}
                selectedIds={selectedReadingOrderIds}
                targetReadingPoint={props.targetReadingPoint}
                viewport={pageViewport}
                rotation={page?.rotate ?? 0}
                pageScale={pageScale}
                colorScheme={props.colorScheme}
                onCircleClick={({ bbox, ...point }) => {
                  props.onBboxClick?.({ index: bbox.index!, id: bbox.id, source: bbox.source });
                  props.onSelectReadingPoint?.(point);
                }}
              />
            ) : null}
          </>
        ) : null}
      </StyledPdfPage>
    </div>
  );
};

export default memo(PdfPage);

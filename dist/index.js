Object.defineProperty(exports, '__esModule', { value: true });

var jsxRuntime = require('react/jsx-runtime');
var react = require('react');
var EventEmitter = require('eventemitter3');
var _ = require('lodash');
var reactPdf = require('react-pdf');
var reactUse = require('react-use');
require('react-pdf/dist/Page/AnnotationLayer.css');
require('react-pdf/dist/Page/TextLayer.css');
var styled = require('styled-components');
var useIntersection = require('use-intersection');
var pdfWorkerURL = require('pdfjs-dist/build/pdf.worker?url');

function _interopDefault (e) { return e && e.__esModule ? e : { 'default': e }; }

var EventEmitter__default = /*#__PURE__*/_interopDefault(EventEmitter);
var ___default = /*#__PURE__*/_interopDefault(_);
var styled__default = /*#__PURE__*/_interopDefault(styled);
var pdfWorkerURL__default = /*#__PURE__*/_interopDefault(pdfWorkerURL);

const groupChildren = (children) => {
    var _a, _b, _c;
    if (___default["default"].isNil(children))
        children = [];
    const group = ___default["default"].groupBy(cleanArray(children), (child) => {
        if (child.hasOwnProperty('name'))
            return 'nodeList';
        if (child.hasOwnProperty('mcid'))
            return 'mcidList';
        if (child.hasOwnProperty('rect'))
            return 'annotList';
        return null;
    });
    return [(_a = group.nodeList) !== null && _a !== void 0 ? _a : [], (_b = group.mcidList) !== null && _b !== void 0 ? _b : [], (_c = group.annotList) !== null && _c !== void 0 ? _c : []];
};
const getMultiBboxPagesObj = (mcidList) => {
    const mcidListPages = [];
    const multiBbox = {};
    mcidList.forEach((obj) => {
        if (!___default["default"].isNil(obj))
            mcidListPages.push(obj.pageIndex);
    });
    const mcidListPagesDict = Array.from(new Set(mcidListPages));
    for (const value of mcidListPagesDict) {
        multiBbox[value + 1] = [];
    }
    mcidListPages.forEach((page, index) => multiBbox[page + 1].push(mcidList[index]));
    return multiBbox;
};
const extractMcidFromNode = (children) => {
    if (___default["default"].isNil(children))
        return [];
    const mcidList = [];
    if (!(children instanceof Array)) {
        if (children.hasOwnProperty('mcid'))
            mcidList.push(children);
    }
    else {
        mcidList.push(...___default["default"].filter(children, (child) => child === null || child === void 0 ? void 0 : child.hasOwnProperty('mcid')));
    }
    return mcidList;
};
const updateMcidList = (oldMcidList, children) => {
    if (___default["default"].isNil(oldMcidList))
        oldMcidList = [];
    if (___default["default"].isNil(children))
        children = [];
    return [
        ...oldMcidList,
        ...___default["default"].flatMap(cleanArray(children), (child) => {
            if (child.hasOwnProperty('mcidList') && !___default["default"].isNil(child.mcidList)) {
                return child.mcidList;
            }
        }),
    ];
};
const cleanArray = (arr) => {
    if (___default["default"].isNil(arr))
        return [];
    return arr.filter((el) => !___default["default"].isNil(el));
};
const getFormattedAnnotations = (annots) => {
    const formattedAnnots = [];
    ___default["default"].forEach(annots, (annot) => {
        if (annot.hasOwnProperty('parentId') &&
            annot.hasOwnProperty('parentRect') &&
            annot.hasOwnProperty('parentType') &&
            annot.parentType === 'Highlight') {
            formattedAnnots.push({
                id: annot.parentId,
                rect: annot.parentRect,
            });
        }
        formattedAnnots.push(annot);
    });
    return formattedAnnots;
};
const annotIndexRegExp = /\/annots\[(?<annotIndex>\d+)\](\(.*\))?\//;
const buildBboxMap = (bboxes, structure) => {
    const bboxMap = {};
    bboxes.forEach((bbox, index) => {
        var _a;
        try {
            if (___default["default"].isNil(bbox.location))
                return;
            const match = bbox.location.match(annotIndexRegExp);
            // eslint-disable-next-line @typescript-eslint/no-non-null-asserted-optional-chain
            const annotIndex = parseInt((_a = match === null || match === void 0 ? void 0 : match.groups) === null || _a === void 0 ? void 0 : _a.annotIndex, 10);
            if (bbox.location.includes('contentStream') && bbox.location.includes('operators')) {
                const bboxPosition = calculateLocationInStreamOperator(bbox.location);
                if (!bboxPosition) {
                    return;
                }
                bboxMap[bboxPosition.pageIndex + 1] = [
                    ...(bboxMap[bboxPosition.pageIndex + 1] || []),
                    {
                        index,
                        annotIndex: Number.isNaN(annotIndex) ? undefined : annotIndex,
                        isVisible: bbox.hasOwnProperty('isVisible') ? bbox.isVisible : true,
                        operatorIndex: bboxPosition.operatorIndex,
                        subOperatorIndex: bboxPosition.subOperatorIndex,
                        bboxTitle: bbox.bboxTitle,
                    },
                ];
            }
            else if (bbox.location.includes('StructTreeRoot') ||
                bbox.location.includes('root/doc') ||
                bbox.location === 'root') {
                const mcidData = getTagsFromErrorPlace(bbox.location, structure);
                mcidData.forEach(([mcidList, pageIndex, contentItemPath]) => {
                    bboxMap[pageIndex + 1] = [
                        ...(bboxMap[pageIndex + 1] || []),
                        {
                            index,
                            annotIndex: Number.isNaN(annotIndex) ? undefined : annotIndex,
                            isVisible: bbox.hasOwnProperty('isVisible') ? bbox.isVisible : true,
                            mcidList,
                            contentItemPath,
                            groupId: bbox.groupId || undefined,
                            bboxTitle: bbox.bboxTitle,
                        },
                    ];
                });
            }
            else {
                const bboxesFromLocation = bbox.location.includes('pages[')
                    ? calculateLocation(bbox.location)
                    : calculateLocationJSON(bbox.location);
                bboxesFromLocation.forEach((bboxWithLocation) => {
                    bboxMap[bboxWithLocation.page] = [
                        ...(bboxMap[bboxWithLocation.page] || []),
                        {
                            index,
                            annotIndex: Number.isNaN(annotIndex) ? undefined : annotIndex,
                            isVisible: bbox.hasOwnProperty('isVisible') ? bbox.isVisible : true,
                            location: bboxWithLocation.location,
                            groupId: bbox.groupId || undefined,
                            bboxTitle: bbox.bboxTitle,
                        },
                    ];
                });
            }
        }
        catch {
            console.error(`Location not supported: ${bbox.location}`);
        }
    });
    return bboxMap;
};
const parseTree = (tree) => {
    if (tree instanceof Array && tree.length === 1) {
        return tree[0];
    }
    if (tree instanceof Array) {
        return { name: 'Document', children: tree };
    }
    return tree;
};
const structurizeTree = (node) => {
    if (___default["default"].isNil(node))
        return null;
    if (___default["default"].isNil(node.children)) {
        if (node.hasOwnProperty('name'))
            return node;
        return null;
    }
    if (!(node.children instanceof Array)) {
        if (node.children.hasOwnProperty('mcid')) {
            node.mcidListChildren = extractMcidFromNode(node.children);
            node.mcidList = [node.children];
            node.children = [];
        }
        else if (node.children.hasOwnProperty('rect')) {
            node.annotList = [node.children];
            node.children = [];
        }
        else {
            node.children = [structurizeTree(node.children)];
            node.mcidList = updateMcidList(node.mcidList, node.children);
        }
    }
    else {
        const mcidListChildren = [];
        const [nodeList, mcidList, annotList] = groupChildren(node.children);
        ___default["default"].forEach(node.children, (child) => mcidListChildren.push(...extractMcidFromNode(child)));
        node.mcidListChildren = mcidListChildren;
        node.children = ___default["default"].map(nodeList, (child) => structurizeTree(child));
        node.mcidList = updateMcidList(mcidList, node.children);
        if (annotList.length) {
            node.annotList = annotList;
        }
    }
    node.children = cleanArray(node.children);
    return node;
};
const setTreeIds = (node, id = '0', annotMap = {}, refToIdMap = new Map()) => {
    if (___default["default"].isNil(node))
        return [null, annotMap, refToIdMap];
    node.id = id;
    if (node.ref)
        refToIdMap.set(node.ref.num, id);
    if (node === null || node === void 0 ? void 0 : node.hasOwnProperty('annotList')) {
        node.annotList.forEach((annot) => {
            const index = `${annot.pageIndex}:${annot.annotIndex}`;
            annotMap[index] = id;
        });
    }
    if (___default["default"].isNil(node === null || node === void 0 ? void 0 : node.children))
        node.children = [];
    if (!(node === null || node === void 0 ? void 0 : node.children.length)) {
        node.final = true;
        return [node, annotMap, refToIdMap];
    }
    if (!(node.children instanceof Array))
        node.children = [setTreeIds(node.children, `${id}:0`, annotMap, refToIdMap)[0]];
    else
        node.children = ___default["default"].map(node.children, (child, index) => setTreeIds(child, `${id}:${index}`, annotMap, refToIdMap)[0]);
    return [node, annotMap, refToIdMap];
};
const getMcidList = (node, mcidList = []) => {
    if (___default["default"].isNil(node))
        return mcidList;
    if (!___default["default"].isNil(node.mcidList) && !___default["default"].isNil(node.id) && node.mcidList.length)
        mcidList.push([node.mcidList, node.id]);
    if (___default["default"].isNil(node.children))
        return mcidList;
    if (!(node.children instanceof Array))
        mcidList.push([node.children.mcidList, node.children.id]);
    else
        ___default["default"].map(node.children, (child) => (mcidList = getMcidList(child, mcidList)));
    return mcidList;
};
const createBboxMap = (mcidList) => {
    const mcidListPages = [];
    const bboxMap = {};
    const getPages = (list) => {
        const cleanedList = list.filter((obj) => !___default["default"].isNil(obj) && !___default["default"].isNil(obj.pageIndex));
        return Array.from(new Set(cleanedList.map((obj) => obj === null || obj === void 0 ? void 0 : obj.pageIndex)));
    };
    mcidList.forEach((arr) => {
        const list = arr[0];
        const pages = getPages(list);
        mcidListPages.push(pages.length === 1 ? pages[0] : pages);
    });
    const mcidListPagesDict = Array.from(new Set(mcidListPages.flat()));
    for (const value of mcidListPagesDict) {
        bboxMap[value + 1] = [];
    }
    mcidListPages.forEach((page, index) => {
        if (!(page instanceof Array))
            bboxMap[page + 1].push(mcidList[index]);
        else {
            const [mcid, id] = mcidList[index];
            const multiBboxPagesObj = getMultiBboxPagesObj(mcid);
            page.forEach((pageIndex) => bboxMap[pageIndex + 1].push([multiBboxPagesObj[pageIndex + 1], id]));
        }
    });
    return bboxMap;
};
const createAllBboxes = (bboxesAll, pageMap, refMap, annotations, viewport, rotateAngle) => {
    if (___default["default"].isNil(bboxesAll))
        return [];
    const unfilteredBboxes = bboxesAll === null || bboxesAll === void 0 ? void 0 : bboxesAll.map((bbox) => {
        const [mcid, id] = bbox;
        const listOfMcid = cleanArray(mcid).map((obj) => { var _a; return (obj === null || obj === void 0 ? void 0 : obj.stm) ? { mcid: obj === null || obj === void 0 ? void 0 : obj.mcid, ref: (_a = obj === null || obj === void 0 ? void 0 : obj.stm) === null || _a === void 0 ? void 0 : _a.num } : obj === null || obj === void 0 ? void 0 : obj.mcid; });
        const location = parseMcidToBbox(listOfMcid, pageMap, refMap, annotations, viewport, rotateAngle);
        if (___default["default"].isEmpty(location)) {
            return null;
        }
        const [, , width, height] = location;
        return {
            id,
            location: location,
            area: width * height,
        };
    });
    return cleanArray(unfilteredBboxes).sort(({ area: area1 }, { area: area2 }) => area1 < area2 ? 1 : area1 > area2 ? -1 : 0);
};
const stepRegExp = /(pages|operators|usedGlyphs|content|font)\[(\d+)\]/;
const calculateLocationInStreamOperator = (location) => {
    const path = location.split('/');
    let pageIndex, operatorIndex, subOperatorIndex;
    path.forEach((step) => {
        var _a;
        const [, stepName, index] = (_a = step.match(stepRegExp)) !== null && _a !== void 0 ? _a : [];
        switch (stepName) {
            case 'pages':
                pageIndex = parseInt(index);
                break;
            case 'operators':
                operatorIndex = parseInt(index);
                break;
            case 'content':
            case 'usedGlyphs':
                subOperatorIndex = parseInt(index);
                break;
            case 'font':
                subOperatorIndex = '*';
                break;
        }
    });
    if (pageIndex == null || operatorIndex == null || subOperatorIndex == null) {
        return null;
    }
    return {
        pageIndex,
        operatorIndex,
        subOperatorIndex,
    };
};
const getSelectedPageByLocation = (bboxLocation) => {
    const location = bboxLocation;
    const path = location.split('/');
    let pageNumber = -1;
    if ((location === null || location === void 0 ? void 0 : location.includes('pages')) && path[path.length - 1].startsWith('pages')) {
        location.split('/').forEach((nodeString) => {
            if (nodeString.includes('pages')) {
                pageNumber = parseInt(nodeString.split(/[[\]]/)[1], 10) + 1;
            }
        });
    }
    return pageNumber;
};
const getBboxPages = (bboxes, structure) => {
    return bboxes.map((bbox) => {
        try {
            if (bbox.location.includes('StructTreeRoot') || bbox.location.includes('root/doc') || bbox.location === 'root') {
                const mcidData = getTagsFromErrorPlace(bbox.location, structure);
                const pageIndex = mcidData[0][1];
                return pageIndex + 1;
            }
            else {
                const bboxesFromLocation = bbox.location.includes('pages[')
                    ? calculateLocation(bbox.location)
                    : calculateLocationJSON(bbox.location);
                return bboxesFromLocation.length ? bboxesFromLocation[0].page : 0;
            }
        }
        catch {
            console.error(`Location not supported: ${bbox.location}`);
        }
    });
};
const checkIsBboxOutOfThePage = (bbox, scale, page) => {
    const parent = document.querySelector('.react-pdf__Page[data-page-number="' + page + '"]');
    if (!parent)
        return;
    const parentHeight = parent.offsetHeight;
    const parentWidth = parent.offsetWidth;
    const left = parseFloat(bbox.location[0]) * scale;
    const top = parseFloat(bbox.location[1]) * scale;
    const width = parseFloat(bbox.location[2]) * scale;
    const height = parseFloat(bbox.location[3]) * scale;
    return ((top <= 0 && top + height <= 1) ||
        (left <= 0 && left + width <= 1) ||
        (parentHeight - top <= 1 && top + height >= parentHeight) ||
        (parentWidth - left <= 1 && left + width >= parentWidth));
};
const calculateLocation = (location) => {
    const bboxes = [];
    const [pages, boundingBox] = location.split('/');
    const [start, end] = pages.replace('pages[', '').replace(']', '').split('-');
    const [x, y, x1, y1] = boundingBox.replace('boundingBox[', '').replace(']', '').split(',');
    const width = parseFloat(x1) - parseFloat(x);
    if (end) {
        for (let i = parseInt(start) + 1; i <= parseInt(end) + 1; i++) {
            switch (i) {
                case parseInt(start) + 1:
                    bboxes.push({
                        page: i,
                        location: [parseFloat(x), parseFloat(y1), width, 'bottom'],
                    });
                    break;
                case parseInt(end) + 1:
                    bboxes.push({
                        page: i,
                        location: [parseFloat(x), parseFloat(y), width, 'top'],
                    });
                    break;
                default:
                    bboxes.push({
                        page: i,
                        location: [parseFloat(x), 0, width, 'top'],
                    });
                    break;
            }
        }
    }
    else {
        const height = parseFloat(y1) - parseFloat(y);
        bboxes.push({
            page: parseInt(start) + 1,
            location: [parseFloat(x), parseFloat(y), width, height],
        });
    }
    return bboxes;
};
const calculateLocationJSON = (location) => {
    const bboxes = [];
    const bboxMap = JSON.parse(location);
    bboxMap.bbox.forEach(({ p, rect }) => {
        const [x, y, x1, y1] = rect;
        const width = parseFloat(x1) - parseFloat(x);
        const height = parseFloat(y1) - parseFloat(y);
        bboxes.push({
            page: parseFloat(p) + 1,
            location: [parseFloat(x), parseFloat(y), width, height],
        });
    });
    return bboxes;
};
const getTagsFromErrorPlace = (context, structure) => {
    const defaultValue = [[[], -1, undefined]];
    const selectedTag = convertContextToPath(context);
    if (___default["default"].isEmpty(selectedTag)) {
        return defaultValue;
    }
    if (selectedTag instanceof Array) {
        let objectOfErrors = { ...structure };
        selectedTag.forEach((node, index) => {
            let nextStepObject;
            if (!objectOfErrors.children) {
                nextStepObject = objectOfErrors[node[0]];
            }
            else if (!(objectOfErrors.children instanceof Array)) {
                if (objectOfErrors.children.name === node[1]) {
                    nextStepObject = objectOfErrors.children;
                }
                else {
                    nextStepObject = objectOfErrors;
                }
            }
            else {
                if ((objectOfErrors === null || objectOfErrors === void 0 ? void 0 : objectOfErrors.name) === node[1] && index === 0) {
                    nextStepObject = objectOfErrors;
                }
                else {
                    const clearedChildrenArray = [...objectOfErrors.children].filter((tag) => {
                        return !(tag === null || tag === void 0 ? void 0 : tag.hasOwnProperty('mcid')) && !(tag === null || tag === void 0 ? void 0 : tag.hasOwnProperty('rect'));
                    });
                    nextStepObject = {
                        ...(clearedChildrenArray.length ? clearedChildrenArray : objectOfErrors.children)[node[0]],
                    };
                }
            }
            objectOfErrors = { ...nextStepObject };
        });
        return findAllMcid(objectOfErrors);
    }
    else if (selectedTag.hasOwnProperty('mcid') && selectedTag.hasOwnProperty('pageIndex')) {
        const mcid = selectedTag.stm ? { mcid: selectedTag.mcid, ref: selectedTag.stm.num } : selectedTag.mcid;
        return [[[mcid], selectedTag.pageIndex]];
    }
    else if (selectedTag.hasOwnProperty('annot') && selectedTag.hasOwnProperty('pageIndex')) {
        return [[{ annot: selectedTag.annot }, selectedTag.pageIndex]];
    }
    else if (selectedTag.hasOwnProperty('contentItems')) {
        return [
            [undefined, selectedTag.pageIndex, [selectedTag.contentStream, selectedTag.content, ...selectedTag.contentItems]],
        ];
    }
    return defaultValue;
};
/*
 *  Convert returning from veraPDF api path to error in array of nodes
 *
 *  @param errorContext {string} ugly path to error
 *
 *  @return arrayOfNodes {array} of nodes from Document to error Tag
 */
const convertContextToPath = (errorContext = '') => {
    let arrayOfNodes = [];
    if (!errorContext) {
        return arrayOfNodes;
    }
    let contextString = errorContext;
    try {
        if (contextString.includes('contentItem')) {
            const result = contextString.match(/pages\[(?<pages>\d+)\](\(.+\))?\/(annots\[(?<annots>\d+)\](\(.+\))?\/appearance\[\d\](\(.+\))?\/)?contentStream\[(?<contentStream>\d+)\](\(.+\))?\/content\[(?<content>\d+)\](\{mcid:\d+(?:,\s*\w+:[^,}]+)*\})?(?<contentItems>((\(.+\))?\/contentItem\[(\d+)\](\{mcid:\d+(?:,\s*\w+:[^,}]+)*\})?)+)/);
            if (result) {
                try {
                    const path = {};
                    path.pageIndex = parseInt(result.groups.pages, 10);
                    path.contentStream = parseInt(result.groups.contentStream, 10);
                    path.content = parseInt(result.groups.content, 10);
                    path.contentItems = result.groups.contentItems
                        .split('/')
                        .filter((ci) => ci.includes('contentItem'))
                        .map((ci) => {
                        var _a;
                        const contentItemIndex = ci.match(/\[(?<contentItem>\d+)\]/);
                        return parseInt(((_a = contentItemIndex === null || contentItemIndex === void 0 ? void 0 : contentItemIndex.groups) === null || _a === void 0 ? void 0 : _a.contentItem) || '-1', 10);
                    });
                    path.annotIndex = parseInt(result.groups.annots, 10) || undefined;
                    return path;
                }
                catch (err) {
                    console.log('NoMCIDContentItemPathParseError:', (err === null || err === void 0 ? void 0 : err.message) || err);
                }
            }
            const path = {};
            contextString.split('/').forEach((nodeString) => {
                var _a;
                if (nodeString.includes('page')) {
                    path.pageIndex = parseInt(nodeString.split(/[[\]]/)[1], 10);
                }
                else if (nodeString.includes('contentItem') && nodeString.includes('mcid')) {
                    const attributes = Object.fromEntries(((_a = nodeString.match(/(\w+):\s*([^,}]+)/g)) !== null && _a !== void 0 ? _a : []).map((item) => {
                        const [key, ...value] = item.split(':');
                        const trimmedValue = value.join(':').trim();
                        const parsedValue = parseInt(trimmedValue, 10);
                        return [key, key === 'mcid' || !Number.isNaN(parsedValue) ? parsedValue : trimmedValue];
                    }));
                    Object.assign(path, attributes);
                }
            });
            return path;
        }
        else if (contextString.includes('annots')) {
            const path = {};
            contextString.split('/').forEach((nodeString) => {
                if (nodeString.includes('page')) {
                    path.pageIndex = parseInt(nodeString.split(/[[\]]/)[1], 10);
                }
                else if (nodeString.includes('annots')) {
                    path.annot = parseInt(nodeString.split(/[[\]]/)[1], 10);
                }
            });
            return path;
        }
        contextString = contextString.split('PDStructTreeRoot)/')[1].split('/'); // cut path before start of Document
        contextString.forEach((nodeString) => {
            const nextIndex = parseInt(nodeString.split('](')[0].split('K[')[1], 10);
            let nextTag = nodeString.split('(')[1].split(')')[0].split(' ');
            nextTag = nextTag[nextTag.length - 1];
            arrayOfNodes = [...arrayOfNodes, [nextIndex, nextTag]];
        });
        return arrayOfNodes;
    }
    catch {
        return [];
    }
};
/*
 *  Going through object of tags from error placement and return array of its MCIDs
 *
 *  @param {Object} of tags
 *
 *  @return [[{Array}, {Number}]] - [[[array of mcids], page of error]]
 */
function findAllMcid(tagObject) {
    const mcidMap = {};
    function func(obj) {
        if (!obj)
            return;
        if (obj.mcid || obj.mcid === 0) {
            if (!mcidMap[obj.pageIndex])
                mcidMap[obj.pageIndex] = [];
            mcidMap[obj.pageIndex].push(obj.mcid);
        }
        if (!obj.children) {
            return;
        }
        if (!(obj.children instanceof Array)) {
            func(obj.children);
        }
        else {
            [...obj.children].forEach((child) => func(child));
        }
    }
    func(tagObject);
    return ___default["default"].map(mcidMap, (value, key) => [value, ___default["default"].toNumber(key)]);
}
const getBboxForViewport = (bbox, viewport, rotateAngle, leftOffset, bottomOffset) => {
    const coords = [...bbox];
    coords[0] += leftOffset;
    coords[1] += bottomOffset;
    const coordsArray = rotateCoordinates(coords, rotateAngle, viewport);
    const rotatedViewport = rotateViewport(rotateAngle, viewport);
    return [coordsArray[0] - rotatedViewport[0], coordsArray[1] - rotatedViewport[1], coordsArray[2], coordsArray[3]];
};
const parseMcidToBbox = (listOfMcid, pageMap, refMap, annotations, viewport, rotateAngle, left = 0, bottom = 0) => {
    var _a;
    let coords = {};
    let leftOffset = left;
    let bottomOffset = bottom;
    if (listOfMcid instanceof Array) {
        listOfMcid.forEach((mcid) => {
            var _a;
            let currentBbox;
            if (mcid instanceof Object) {
                currentBbox = ___default["default"].isNil(mcid.ref) ? pageMap[mcid.mcid] : (_a = refMap === null || refMap === void 0 ? void 0 : refMap[`${mcid.ref}R`]) === null || _a === void 0 ? void 0 : _a[mcid.mcid];
            }
            else {
                currentBbox = pageMap[mcid];
            }
            if (!___default["default"].isNil(currentBbox) &&
                !___default["default"].isNaN(currentBbox.x) &&
                !___default["default"].isNaN(currentBbox.y) &&
                !___default["default"].isNaN(currentBbox.width) &&
                !___default["default"].isNaN(currentBbox.height)) {
                coords = concatBoundingBoxes(currentBbox, coords.hasOwnProperty('x') ? coords : undefined);
            }
        });
    }
    else if (listOfMcid.hasOwnProperty('annot')) {
        const rect = (_a = annotations[listOfMcid.annot]) === null || _a === void 0 ? void 0 : _a.rect;
        if (rect) {
            coords = {
                x: rect[0],
                y: rect[1],
                width: Math.abs(rect[0] - rect[2]),
                height: Math.abs(rect[1] - rect[3]),
            };
            leftOffset = 0;
            bottomOffset = 0;
        }
    }
    if (!coords || ___default["default"].isEmpty(coords))
        return [];
    const coordsArray = rotateCoordinates([coords.x + leftOffset, coords.y + bottomOffset, coords.width, coords.height], rotateAngle, viewport);
    const rotatedViewport = rotateViewport(rotateAngle, viewport);
    return [coordsArray[0] - rotatedViewport[0], coordsArray[1] - rotatedViewport[1], coordsArray[2], coordsArray[3]];
};
const rotateViewport = (rotateAngle, viewport) => {
    if ([0, 180].includes(rotateAngle)) {
        return viewport;
    }
    return [viewport[1], viewport[0], viewport[3], viewport[2]];
};
const rotateCoordinates = (coords, rotateAngle, viewport) => {
    if (rotateAngle === 0)
        return coords;
    const [x1, y1] = rotatePoint(rotateAngle, [coords[0], coords[1]], viewport);
    const [x2, y2] = rotatePoint(rotateAngle, [coords[0] + coords[2], coords[1] + coords[3]], viewport);
    return [Math.min(x1, x2), Math.min(y1, y2), Math.abs(x1 - x2), Math.abs(y1 - y2)];
};
const rotatePoint = (rotateAngle, point, viewport) => {
    const rad = (rotateAngle * Math.PI) / 180;
    let x = point[0] * Math.cos(rad) + point[1] * Math.sin(rad);
    let y = -point[0] * Math.sin(rad) + point[1] * Math.cos(rad);
    switch (rotateAngle) {
        case 90:
            y += viewport[2] + viewport[0];
            break;
        case 180:
            x += viewport[2] + viewport[0];
            y += viewport[3] + viewport[1];
            break;
        case 270:
            x += viewport[3] + viewport[1];
            break;
    }
    return [x, y];
};
const activeBboxInViewport = () => {
    let isInView = false;
    const bboxes = document.querySelectorAll('.pdf-bbox_selected');
    for (let index = 0; index < bboxes.length; index++) {
        isInView = elementInViewport(bboxes[index]);
        if (isInView) {
            break;
        }
    }
    return isInView;
};
const scrollToActiveBbox = (force) => {
    setTimeout(() => {
        if (!force && activeBboxInViewport())
            return;
        const el = document.querySelector('.pdf-bbox_selected');
        if (el)
            el.scrollIntoView({ block: 'center', inline: 'center' });
    }, 100);
};
function elementInViewport(el) {
    let top = el.offsetTop;
    let left = el.offsetLeft;
    const width = el.offsetWidth;
    const height = el.offsetHeight;
    const elementArea = width * height;
    while (el.offsetParent && !el.offsetParent.className.includes('pdf-viewer')) {
        el = el.offsetParent;
        top += el.offsetTop;
        left += el.offsetLeft;
    }
    const parent = document.querySelector('.pdf-viewer');
    const parentArea = parent.clientWidth * parent.clientHeight;
    const parentScrollTop = parent.scrollTop;
    const parentScrollLeft = parent.scrollLeft;
    if (elementArea >= parentArea) {
        return true;
    }
    return (top >= parentScrollTop &&
        left >= parentScrollLeft &&
        top + height <= parentScrollTop + parent.clientHeight &&
        left + width <= parentScrollLeft + parent.clientWidth);
}
function concatBoundingBoxes(newBoundingBox, oldBoundingBox) {
    if (___default["default"].isNil(oldBoundingBox) && ___default["default"].isNil(newBoundingBox)) {
        return {};
    }
    if (___default["default"].isNil(newBoundingBox) || Object.values(newBoundingBox).some((el) => ___default["default"].isNil(el))) {
        return oldBoundingBox || {};
    }
    if (___default["default"].isNil(oldBoundingBox)) {
        return ___default["default"].cloneDeep(newBoundingBox);
    }
    return {
        x: Math.min(newBoundingBox.x, oldBoundingBox.x),
        y: Math.min(newBoundingBox.y, oldBoundingBox.y),
        width: Math.max(newBoundingBox.x + newBoundingBox.width, oldBoundingBox.x + oldBoundingBox.width) -
            Math.min(newBoundingBox.x, oldBoundingBox.x),
        height: Math.max(newBoundingBox.y + newBoundingBox.height, oldBoundingBox.y + oldBoundingBox.height) -
            Math.min(newBoundingBox.y, oldBoundingBox.y),
    };
}
const getLocationByContentItemPath = (contentItemPath, nMcidData, left, bottom) => {
    let contentItemsBBoxes = nMcidData[contentItemPath[1]];
    const contentItemsPath = contentItemPath.slice(2);
    try {
        contentItemsPath.forEach((ci, i) => {
            if (contentItemsPath.length > i + 1 || !contentItemsBBoxes.final) {
                contentItemsBBoxes = contentItemsBBoxes.contentItems[0];
            }
            contentItemsBBoxes = contentItemsBBoxes.contentItems[ci];
        });
        if (contentItemsBBoxes.contentItem) {
            return [
                contentItemsBBoxes.contentItem.x + left,
                contentItemsBBoxes.contentItem.y + bottom,
                contentItemsBBoxes.contentItem.w,
                contentItemsBBoxes.contentItem.h,
            ];
        }
        if (contentItemsBBoxes.contentItems.length) {
            const contentItems = [];
            const contentItemsBBoxesStack = [{ contentItems: contentItemsBBoxes.contentItems }];
            while ((contentItemsBBoxes = contentItemsBBoxesStack.shift())) {
                if (!contentItemsBBoxes.final) {
                    contentItemsBBoxes = contentItemsBBoxes.contentItems[0];
                }
                if (contentItemsBBoxes.final) {
                    contentItems.push(contentItemsBBoxes.contentItems[0].contentItem);
                }
                else {
                    contentItemsBBoxesStack.push(...contentItemsBBoxes.contentItems);
                }
            }
            if (contentItems.length) {
                let x0 = Number.POSITIVE_INFINITY, y0 = Number.POSITIVE_INFINITY, x1 = 0, y1 = 0;
                for (const { x, y, w, h } of contentItems) {
                    x0 = Math.min(x, x0);
                    y0 = Math.min(y, y0);
                    x1 = Math.max(x + w, x1);
                    y1 = Math.max(y + h, y1);
                }
                return [x0 + left, y0 + bottom, x1 - x0, y1 - y0];
            }
        }
        return [0, 0, 0, 0];
    }
    catch (err) {
        console.log('NoMCIDDataParseError:', err.message || err);
        return [0, 0, 0, 0];
    }
};
function getPageReadingOrder(readingOrderById, bboxes, page) {
    return bboxes
        .flatMap((bbox) => {
        const item = readingOrderById.get(bbox.id);
        return item ? [{ ...item, bbox }] : [];
    })
        .sort((a, b) => a.order - b.order)
        .map((item, index, array) => ({ ...item, order: index + 1, page, pageMaxOrder: array.length }));
}

var TreeBboxSelectionMode;
(function (TreeBboxSelectionMode) {
    TreeBboxSelectionMode["SELECTED"] = "SELECTED";
    TreeBboxSelectionMode["SELECTED_WITH_KIDS"] = "SELECTED_WITH_KIDS";
})(TreeBboxSelectionMode || (TreeBboxSelectionMode = {}));
var ReadingOrderMode;
(function (ReadingOrderMode) {
    ReadingOrderMode["SHOW_BBOXES"] = "SHOW_BBOXES";
    ReadingOrderMode["SHOW_TAGS"] = "SHOW_TAGS";
    ReadingOrderMode["SHOW_ORDER"] = "SHOW_ORDER";
    ReadingOrderMode["EDIT_ORDER"] = "EDIT_ORDER";
})(ReadingOrderMode || (ReadingOrderMode = {}));

const WARNING_CODES = {
    BBOX_OUT_OF_THE_PAGE_VIEWPORT: 'BBOX_OUT_OF_THE_PAGE_VIEWPORT',
};

const ViewerContext = react.createContext({});
const ViewerProvider = ({ renderBbox, children, }) => {
    const [page, setPage] = react.useState(1);
    const [maxPage, setMaxPage] = react.useState(0);
    const [scrollInto, setScrollInto] = react.useState({ page: 0 });
    const setScrollIntoPage = react.useCallback((page) => setScrollInto({ page }), [setScrollInto]);
    const context = {
        page,
        setPage,
        maxPage,
        setMaxPage,
        scrollInto,
        setScrollIntoPage,
        renderBbox,
    };
    return jsxRuntime.jsx(ViewerContext.Provider, { value: context, children: children });
};

function insertStyle(css) {
    if (!css || typeof window === 'undefined')
        return;
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
    return css;
}

insertStyle(".pdf-bbox {\n  position: absolute;\n  border: 2px solid grey;\n  box-sizing: border-box;\n  cursor: pointer;\n  z-index: 3;\n}\n.pdf-bbox:hover {\n  border-color: orangered;\n}\n.pdf-bbox_selected {\n  z-index: 1000;\n  background: rgba(255, 69, 0, 0.5);\n}\n.pdf-bbox_structured_selected {\n  pointer-events: none;\n  z-index: 4;\n}\n.pdf-bbox_disabled {\n  display: none;\n}\n.pdf-bbox_unselectable:not(.pdf-bbox_selected) {\n  cursor: default;\n  z-index: -1;\n}\n.pdf-bbox_unselectable:not(.pdf-bbox_selected):hover {\n  border-color: transparent;\n  background-color: transparent;\n}\n\nsection[data-annotation-id] {\n  z-index: 2 !important;\n}\nsection[data-annotation-id] * {\n  color: transparent !important;\n}");

const bboxBorder = 'grey';
const bboxRelatedBorder = 'rgba(255,176,0,0.5)';
const bboxStructuredBorder = 'rgba(255,255,255,0)';
const bboxSelectedStructuredBorder = 'rgba(255,122,0,1)';
const bboxReadingOrderBorder = 'rgba(57, 105, 226, 0.88)';
const bboxReadingOrderBg = 'rgba(57, 105, 226, 0.58)';
const bboxBorderHover$1 = 'orangered';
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
const BboxDiv = styled__default["default"].div.withConfig({ displayName: "BboxDiv", componentId: "-1jqx3qg" }) `
  mix-blend-mode: normal;
  left: ${(props) => props.left};
  bottom: ${(props) => props.bottom};
  height: ${(props) => props.height};
  width: ${(props) => props.width};
  top: ${(props) => props.top};
  border-color: ${(props) => (props.colorScheme && props.colorScheme.border) || bboxBorder};
  background-color: ${(props) => (props.colorScheme && props.colorScheme.background) || bboxBg};
  &:hover {
    border-color: ${(props) => (props.colorScheme && props.colorScheme.borderHovered) || bboxBorderHover$1};
    background-color: ${(props) => (props.colorScheme && props.colorScheme.backgroundHovered) || bboxBg};
  }
  &.pdf-bbox_selected {
    border-color: ${(props) => (props.colorScheme && props.colorScheme.borderSelected) || bboxBorderHover$1};
    background-color: ${(props) => (props.colorScheme && props.colorScheme.backgroundSelected) || bboxBgSelected};
  }
  &.pdf-bbox_related {
    border-color: ${(props) => (props.colorScheme && props.colorScheme.borderRelated) || bboxRelatedBorder};
    background-color: ${(props) => (props.colorScheme && props.colorScheme.backgroundRelated) || bboxBgRelated};
  }
  &.pdf-bbox_structured {
    &:hover {
      border-color: ${bboxStructuredBorderHover};
    }
    border-color: ${(props) => (props.colorScheme && props.colorScheme.borderStructured) || bboxStructuredBorder};
    background-color: ${(props) => (props.colorScheme && props.colorScheme.backgroundStructured) || bboxBgStructured};
  }
  &.pdf-bbox_structured_selected {
    border-color: ${(props) => (props.colorScheme && props.colorScheme.borderSelectedStructured) || bboxSelectedStructuredBorder};
    background-color: ${(props) => (props.colorScheme && props.colorScheme.backgroundSelectedStructured) || bboxBgSelectedStructured};
  }
  &.pdf-bbox_structured_selected_multiple {
    background-color: ${(props) => (props.colorScheme && props.colorScheme.background) || bboxBg};
  }
  &.pdf-box_reading-order {
    &:hover {
      background-color: ${(props) => (props.colorScheme && props.colorScheme.backgroundReadingOrder) || bboxReadingOrderBg};
    }
    border-color: ${(props) => (props.colorScheme && props.colorScheme.readingOrderBorder) || bboxReadingOrderBorder};
    &.pdf-bbox_selected {
      border-color: ${(props) => (props.colorScheme && props.colorScheme.borderSelected) || bboxBorderHover$1};
      background-color: ${(props) => (props.colorScheme && props.colorScheme.backgroundSelected) || bboxBgSelected};
    }
  }
  &.pdf-bbox_unselectable:not(.pdf-bbox_selected):hover {
    border-color: transparent;
    background-color: transparent;
    cursor: default;
    z-index: -1;
  }
`;
const BboxLabel = styled__default["default"].span.withConfig({ displayName: "BboxLabel", componentId: "-8ulw9z" }) `
  position: absolute;
  left: ${(props) => props.left}px;
  top: ${(props) => (props.insideTop ? '0' : 'auto')};
  bottom: ${(props) => (props.insideTop ? 'auto' : '100%')};
  box-sizing: border-box;
  max-width: ${(props) => (props.maxWidth === undefined ? 'none' : `${props.maxWidth}px`)};
  padding: ${bboxLabelVerticalPadding}px 4px;
  border-radius: 2px 2px 0 0;
  background-color: ${(props) => (props.colorScheme && props.colorScheme.readingOrderBorder) || bboxReadingOrderBorder};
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
const clamp$1 = (value, scale, { max, min = 0, offset = 0, } = {}) => {
    if (max === undefined)
        return Math.max((offset + +value) * scale, min);
    return Math.min(Math.max((offset + +value) * scale, min), max);
};
const Bbox = (props) => {
    const { bbox, disabled, selected, related, structured, scale, colorScheme, selectionMode, pageBorders, onClick, readingOrderMode, } = props;
    const { renderBbox } = react.useContext(ViewerContext);
    const [left, bottom, width, height, top, bboxLeft, labelTop] = react.useMemo(() => {
        const x0 = clamp$1(bbox.location[0], scale, { max: pageBorders.width });
        const y0 = clamp$1(bbox.location[1], scale, { max: pageBorders.height });
        const w = clamp$1(bbox.location[2], scale, { max: pageBorders.width, offset: +bbox.location[0] }) - x0;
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
        if (bbox.location[3] === 'top')
            return [`${x0}px`, `${y0}px`, `${w}px`, 'auto', '0', x0, y0];
        const h = clamp$1(bbox.location[3], scale, { max: pageBorders.height, offset: +bbox.location[1] }) - y0;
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
    const isSelected = react.useMemo(() => (selected ? ' pdf-bbox_selected' : ''), [selected]);
    const isRelated = react.useMemo(() => (related ? ' pdf-bbox_related' : ''), [related]);
    const isDisabled = react.useMemo(() => (disabled ? ' pdf-bbox_disabled' : ''), [disabled]);
    const isSelectable = react.useMemo(() => bbox.isSelectable !== false, [bbox.isSelectable]);
    const isReadingOrderActive = react.useMemo(() => Boolean(bbox.readingOrder && (readingOrderMode === null || readingOrderMode === void 0 ? void 0 : readingOrderMode.length)), [bbox.readingOrder, readingOrderMode]);
    const isInteractive = react.useMemo(() => isSelectable || isReadingOrderActive, [isSelectable, isReadingOrderActive]);
    const isUnselectable = react.useMemo(() => (isInteractive ? '' : ' pdf-bbox_unselectable'), [isInteractive]);
    const isStructured = react.useMemo(() => (structured ? ' pdf-bbox_structured' : ''), [structured]);
    const isReadingOrder = react.useMemo(() => (readingOrderMode === null || readingOrderMode === void 0 ? void 0 : readingOrderMode.includes(ReadingOrderMode.SHOW_BBOXES)) && bbox.readingOrder ? ' pdf-box_reading-order' : '', [readingOrderMode, bbox.readingOrder]);
    const isStructuredSelected = react.useMemo(() => (structured && selected ? ' pdf-bbox_structured_selected' : ''), [structured, selected]);
    const isStructuredSelectedMultiple = react.useMemo(() => {
        if (structured && selected && selectionMode === TreeBboxSelectionMode.SELECTED_WITH_KIDS)
            return ' pdf-bbox_structured_selected_multiple';
        else
            return '';
    }, [structured, selected, selectionMode]);
    const readingOrderLabel = react.useMemo(() => {
        var _a;
        if (readingOrderMode === null || readingOrderMode === void 0 ? void 0 : readingOrderMode.includes(ReadingOrderMode.SHOW_TAGS)) {
            return (_a = bbox.readingOrder) === null || _a === void 0 ? void 0 : _a.name;
        }
        return undefined;
    }, [readingOrderMode, bbox.readingOrder]);
    const labelInsideTop = react.useMemo(() => labelTop < bboxLabelHeight + bboxBorderWidth, [labelTop, bboxLabelHeight, bboxBorderWidth]);
    const labelLeft = react.useMemo(() => Math.max(-bboxBorderWidth, -bboxLeft), [bboxBorderWidth, bboxLeft]);
    const labelMaxWidth = react.useMemo(() => {
        return pageBorders.width === undefined ? undefined : Math.max(0, pageBorders.width - bboxLeft - labelLeft);
    }, [pageBorders.width, bboxLeft, labelLeft]);
    const handleClick = react.useMemo(() => {
        return isInteractive ? onClick : (e) => e.stopPropagation();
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
    return (jsxRuntime.jsx(BboxDiv, { className: `pdf-bbox${isSelected}${isRelated}${isReadingOrder}${isStructured}${isStructuredSelected}${isStructuredSelectedMultiple}${isDisabled}${isUnselectable}`, left: left, bottom: bottom, width: width, height: height, top: top, colorScheme: colorScheme || {}, title: bbox.bboxTitle, "aria-describedby": bbox.bboxTitle, onClick: handleClick, children: readingOrderLabel ? (jsxRuntime.jsx(BboxLabel, { colorScheme: colorScheme, insideTop: labelInsideTop, left: labelLeft, maxWidth: labelMaxWidth, selectable: isInteractive, children: readingOrderLabel })) : null }));
};
var Bbox$1 = react.memo(Bbox);

insertStyle(".reading-order-layer {\n  position: absolute;\n  inset: 0;\n  width: 100%;\n  height: 100%;\n  overflow: visible;\n  pointer-events: none;\n}\n\n.reading-order-line {\n  stroke: var(--reading-order-line);\n  stroke-width: 1;\n  fill: none;\n}\n\n.reading-order-marker {\n  pointer-events: all;\n  cursor: pointer;\n}\n.reading-order-marker circle {\n  fill: var(--reading-order-circle);\n  stroke: var(--reading-order-text);\n}\n.reading-order-marker text {\n  fill: var(--reading-order-text);\n  font-weight: 500;\n}\n.reading-order-marker:hover circle {\n  fill: var(--reading-order-circle-hover);\n}\n.reading-order-marker_selected circle {\n  fill: var(--reading-order-selected);\n  stroke: var(--reading-order-outline);\n  stroke-width: 1.5px;\n}\n.reading-order-marker_target circle {\n  fill: var(--reading-order-target);\n  stroke: var(--reading-order-outline);\n  stroke-width: 1.5px;\n}\n.reading-order-marker_disabled {\n  pointer-events: none;\n}\n.reading-order-marker_disabled circle {\n  fill: var(--reading-order-disabled);\n}\n.reading-order-marker_cluster .reading-order-cluster-layer {\n  fill: var(--reading-order-circle);\n  stroke: var(--reading-order-text);\n}\n.reading-order-marker_cluster .reading-order-cluster-front {\n  fill: var(--reading-order-circle);\n  stroke: var(--reading-order-text);\n}\n.reading-order-marker_cluster text {\n  fill: var(--reading-order-text);\n}\n.reading-order-marker_cluster:hover .reading-order-cluster-layer, .reading-order-marker_cluster:hover .reading-order-cluster-front {\n  fill: var(--reading-order-circle-hover);\n}\n.reading-order-marker_cluster.reading-order-marker_selected .reading-order-cluster-layer {\n  fill: var(--reading-order-selected);\n}\n.reading-order-marker_cluster.reading-order-marker_selected .reading-order-cluster-front {\n  fill: var(--reading-order-selected);\n  stroke: var(--reading-order-outline);\n  stroke-width: 1.5px;\n}\n.reading-order-marker_cluster.reading-order-marker_selected text {\n  fill: var(--reading-order-text);\n}\n.reading-order-marker_cluster.reading-order-marker_target .reading-order-cluster-layer {\n  fill: var(--reading-order-target);\n}\n.reading-order-marker_cluster.reading-order-marker_target .reading-order-cluster-front {\n  fill: var(--reading-order-target);\n  stroke: var(--reading-order-outline);\n  stroke-width: 1.5px;\n}\n.reading-order-marker_cluster.reading-order-marker_target text {\n  fill: var(--reading-order-text);\n}\n\n.reading-order-cluster-popup {\n  position: absolute;\n  z-index: 6;\n  padding: 4px;\n  border: 1px solid var(--reading-order-border);\n  border-radius: 6px;\n  background: var(--reading-order-popup-background);\n  box-shadow: var(--reading-order-popup-shadow);\n  pointer-events: auto;\n}\n.reading-order-cluster-popup svg {\n  display: block;\n}\n\n.reading-order-cluster-option {\n  cursor: pointer;\n}\n.reading-order-cluster-option circle {\n  fill: var(--reading-order-circle);\n  stroke: var(--reading-order-outline);\n  stroke-width: 1px;\n}\n.reading-order-cluster-option text {\n  fill: var(--reading-order-text);\n  pointer-events: none;\n}\n.reading-order-cluster-option:hover circle {\n  fill: var(--reading-order-hover);\n}\n.reading-order-cluster-option_selected circle {\n  fill: var(--reading-order-selected);\n  stroke-width: 2px;\n}\n.reading-order-cluster-option_target circle {\n  fill: var(--reading-order-target);\n  stroke-width: 2px;\n}\n\n.reading-order-cluster-layer,\n.reading-order-cluster-front {\n  stroke-width: 1;\n  vector-effect: non-scaling-stroke;\n}");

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
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const getClusterPopupLayout = (point, pointCount, viewportWidth, viewportHeight, pageScale) => {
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
function ReadingOrderLayer({ items, selectedIds, viewport, rotation, pageScale, colorScheme, onCircleClick, disabled, targetReadingPoint, }) {
    const [activeCluster, setActiveCluster] = react.useState(null);
    const markerLayerRef = react.useRef(null);
    const clusterPopupRef = react.useRef(null);
    react.useEffect(() => {
        if (!activeCluster) {
            return;
        }
        const closeOnOutsideClick = (event) => {
            var _a, _b;
            const target = event.target;
            if (target instanceof Node &&
                (((_a = markerLayerRef.current) === null || _a === void 0 ? void 0 : _a.contains(target)) || ((_b = clusterPopupRef.current) === null || _b === void 0 ? void 0 : _b.contains(target)))) {
                return;
            }
            setActiveCluster(null);
        };
        document.addEventListener('click', closeOnOutsideClick, true);
        return () => document.removeEventListener('click', closeOnOutsideClick, true);
    }, [activeCluster]);
    const [viewportX0, viewportY0, viewportX1, viewportY1] = rotateViewport(rotation, viewport);
    const width = react.useMemo(() => viewportX1 - viewportX0, [viewportX1, viewportX0]);
    const height = react.useMemo(() => viewportY1 - viewportY0, [viewportY1, viewportY0]);
    const points = react.useMemo(() => [...items]
        .sort((a, b) => a.order - b.order)
        .map((item) => {
        const [x, y, bboxWidth, bboxHeight] = item.bbox.location.map(Number);
        return {
            ...item,
            x: x + bboxWidth / 2,
            y: height - y - bboxHeight / 2,
            pageMaxOrder: items.length,
        };
    }), [items, height]);
    const clusters = react.useMemo(() => {
        const threshold = CLUSTER_THRESHOLD / pageScale;
        const list = [];
        for (const point of points) {
            const target = list.find((c) => Math.hypot(point.x - c.x, point.y - c.y) <= threshold);
            if (target) {
                target.points.push(point);
                const length = target.points.length;
                target.x = (target.x * (length - 1) + point.x) / length;
                target.y = (target.y * (length - 1) + point.y) / length;
            }
            else {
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
    const clusterPopupLayout = react.useMemo(() => activeCluster && width > 0 && height > 0
        ? getClusterPopupLayout(activeCluster, activeCluster.points.length, width, height, pageScale)
        : null, [activeCluster, width, height, pageScale]);
    const colorStyle = {
        '--reading-order-line': (colorScheme === null || colorScheme === void 0 ? void 0 : colorScheme.readingOrderLine) || '#6d6d6d',
        '--reading-order-border': (colorScheme === null || colorScheme === void 0 ? void 0 : colorScheme.readingOrderBorder) || READING_ORDER_BLUE_FALLBACK,
        '--reading-order-outline': (colorScheme === null || colorScheme === void 0 ? void 0 : colorScheme.readingOrderOutLine) || '#ffffff',
        '--reading-order-hover': (colorScheme === null || colorScheme === void 0 ? void 0 : colorScheme.readingOrderHover) || READING_ORDER_BLUE_FALLBACK,
        '--reading-order-selected': (colorScheme === null || colorScheme === void 0 ? void 0 : colorScheme.readingOrderSelected) || READING_ORDER_BLUE_FALLBACK,
        '--reading-order-target': (colorScheme === null || colorScheme === void 0 ? void 0 : colorScheme.readingOrderTarget) || READING_ORDER_BLUE_FALLBACK,
        '--reading-order-disabled': (colorScheme === null || colorScheme === void 0 ? void 0 : colorScheme.readingOrderDisabled) || '#4d4d4da0',
        '--reading-order-circle': (colorScheme === null || colorScheme === void 0 ? void 0 : colorScheme.readingOrderCircle) || '#6d6d6d',
        '--reading-order-circle-hover': (colorScheme === null || colorScheme === void 0 ? void 0 : colorScheme.readingOrderCircleHover) || '#434343',
        '--reading-order-text': (colorScheme === null || colorScheme === void 0 ? void 0 : colorScheme.readingOrderText) || '#ffffff',
        '--reading-order-popup-background': (colorScheme === null || colorScheme === void 0 ? void 0 : colorScheme.readingOrderPopupBg) || '#f8fafc',
        '--reading-order-popup-shadow': (colorScheme === null || colorScheme === void 0 ? void 0 : colorScheme.readingOrderPopupShadow) || '0 3px 10px rgba(16, 24, 40, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.9)',
    };
    const handlePointClick = (point) => onCircleClick(point);
    return (jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [jsxRuntime.jsxs("svg", { ref: markerLayerRef, className: "reading-order-layer", style: colorStyle, viewBox: `0 0 ${width} ${height}`, preserveAspectRatio: "none", "aria-hidden": "true", children: [points.slice(0, -1).map((point, index) => {
                        const nextPoint = points[index + 1];
                        return (jsxRuntime.jsx("line", { x1: point.x, y1: point.y, x2: nextPoint.x, y2: nextPoint.y, className: "reading-order-line" }, `${point.id}-${nextPoint.id}`));
                    }), clusters.map((cluster) => {
                        const firstPoint = cluster.points[0];
                        const hasMultiplePoints = cluster.points.length > 1;
                        const selectedClusterPoint = cluster.points.find(({ id }) => selectedIds.has(id));
                        const targetClusterPoint = cluster.points.find(({ id }) => (targetReadingPoint === null || targetReadingPoint === void 0 ? void 0 : targetReadingPoint.id) === id);
                        const orderLabel = hasMultiplePoints
                            ? `${(targetClusterPoint === null || targetClusterPoint === void 0 ? void 0 : targetClusterPoint.order) || (selectedClusterPoint === null || selectedClusterPoint === void 0 ? void 0 : selectedClusterPoint.order) || firstPoint.order}  +${cluster.points.length - 1}`
                            : `${firstPoint.order}`;
                        const circleHeight = (CIRCLE_RADIUS * 2) / pageScale;
                        const circleWidth = Math.max(CC_MIN_WIDTH, CC_HORIZONTAL_PADDING + orderLabel.length * CC_CHARACTER_WIDTH) / pageScale;
                        const stackOffset = CLUSTER_STACK_OFFSET / pageScale;
                        return (jsxRuntime.jsx("g", { className: `reading-order-marker${hasMultiplePoints ? ' reading-order-marker_cluster' : ''}${selectedClusterPoint ? ' reading-order-marker_selected' : ''}${targetClusterPoint ? ' reading-order-marker_target' : ''}${disabled ? ' reading-order-marker_disabled' : ''}`, onClick: (event) => {
                                event.stopPropagation();
                                if (disabled)
                                    return;
                                if (hasMultiplePoints) {
                                    setActiveCluster((current) => ((current === null || current === void 0 ? void 0 : current.id) === cluster.id ? null : cluster));
                                }
                                else {
                                    setActiveCluster(null);
                                    handlePointClick(firstPoint);
                                }
                            }, children: jsxRuntime.jsxs("g", { transform: `translate(${cluster.x}, ${cluster.y})`, children: [hasMultiplePoints ? (jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [jsxRuntime.jsx("rect", { className: "reading-order-cluster-layer", x: -circleWidth / 2 + stackOffset, y: -circleHeight / 2 + stackOffset, width: circleWidth, height: circleHeight, rx: circleHeight / 2 }), jsxRuntime.jsx("rect", { className: "reading-order-cluster-front", x: -circleWidth / 2, y: -circleHeight / 2, width: circleWidth, height: circleHeight, rx: circleHeight / 2 })] })) : (jsxRuntime.jsx("circle", { r: CIRCLE_RADIUS / pageScale })), jsxRuntime.jsx("text", { textAnchor: "middle", dominantBaseline: "central", fontSize: CIRCLE_RADIUS / pageScale, children: orderLabel })] }) }, `${cluster.id}-${cluster.minOrder}`));
                    })] }), activeCluster && clusterPopupLayout && (jsxRuntime.jsx("div", { ref: clusterPopupRef, className: "reading-order-cluster-popup", style: {
                    ...colorStyle,
                    left: `${clusterPopupLayout.x * 100}%`,
                    top: `${clusterPopupLayout.y * 100}%`,
                }, role: "group", "aria-label": "Choose a reading order point", onClick: (event) => event.stopPropagation(), children: jsxRuntime.jsx("svg", { width: clusterPopupLayout.contentWidth, height: clusterPopupLayout.contentHeight, viewBox: `0 0 ${clusterPopupLayout.contentWidth} ${clusterPopupLayout.contentHeight}`, children: activeCluster.points.map((point, index) => {
                        const cx = CP_PADDING / 2 + (index % clusterPopupLayout.columns) * CP_CIRCLE_SIZE + CP_CIRCLE_SIZE / 2;
                        const cy = CP_PADDING / 2 + Math.floor(index / clusterPopupLayout.columns) * CP_CIRCLE_SIZE + CP_CIRCLE_SIZE / 2;
                        const isSelected = selectedIds.has(point.id);
                        const isTarget = (targetReadingPoint === null || targetReadingPoint === void 0 ? void 0 : targetReadingPoint.id) === point.id;
                        return (jsxRuntime.jsxs("g", { className: `reading-order-cluster-option${isSelected ? ' reading-order-cluster-option_selected' : ''}${isTarget ? ' reading-order-cluster-option_target' : ''}`, onClick: () => {
                                setActiveCluster(null);
                                handlePointClick(point);
                            }, children: [jsxRuntime.jsx("circle", { cx: cx, cy: cy, r: CP_CIRCLE_RADIUS }), jsxRuntime.jsx("text", { x: cx, y: cy, textAnchor: "middle", dominantBaseline: "central", fontSize: CP_OPTION_FONT_SIZE, children: point.order })] }, point.id));
                    }) }) }))] }));
}

insertStyle(".pdf-page .bbox-wrapper {\n  opacity: 0.75;\n  isolation: isolate;\n}\n.pdf-page {\n  position: relative;\n  background: #fff;\n  margin-top: 8px;\n  overflow: hidden;\n  -moz-box-shadow: 0 0 4px 2px #cccccc;\n  -webkit-box-shadow: 0 0 4px 2px #cccccc;\n  box-shadow: 0 0 4px 2px #cccccc;\n}\n.pdf-page_selected {\n  outline: orangered solid 2px;\n}");

const bboxBorderHover = 'orangered';
const StyledPdfPage = styled__default["default"].div.withConfig({ displayName: "StyledPdfPage", componentId: "-1r5bcob" }) `
  margin-left: auto;
  margin-right: auto;
  height: ${(props) => (props.height ? props.height * props.scale + 'px' : 'fit-content')};
  width: ${(props) => (props.width ? props.width * props.scale + 'px' : 'fit-content')};
  &.pdf-page_selected {
    outline-color: ${(props) => (props.colorScheme && props.colorScheme.borderSelected) || bboxBorderHover};
  }
`;
const PdfPage = (props) => {
    var _a, _b, _c;
    const { scrollInto } = react.useContext(ViewerContext);
    const { treeElementsBboxes, customBbox, customBboxes, bboxList, scale = 1, readingOrderMode } = props;
    const [page, setPage] = react.useState(null);
    const prevPageBboxes = reactUse.usePrevious({ page, treeElementsBboxes, customBbox, customBboxes });
    const intersectionRef = react.useRef(null);
    const [bboxesAll, setBboxesAll] = react.useState([]);
    const [bboxesAllReady, setBboxesAllReady] = react.useState(false);
    const [bboxesErrors, setBboxesErrors] = react.useState([]);
    const [loaded, setLoaded] = react.useState(false);
    const [pageScale, setPageScale] = react.useState(scale);
    const [pageViewport, setPageViewport] = react.useState([]);
    const [isRendered, setIsRendered] = react.useState(false);
    const [isIntersecting, setIsIntersecting] = react.useState(false);
    const [intersectionRatio, setIntersectionRatio] = react.useState(0);
    const [pageBorders, setPageBorders] = react.useState({});
    react.useLayoutEffect(() => {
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
    useIntersection.useIntersection(intersectionRef, {
        threshold: [0.2, 0.4, 0.5, 0.6, 0.8, 1],
    }, (entry) => {
        if (isIntersecting !== entry.isIntersecting) {
            setIsIntersecting(entry.isIntersecting);
        }
        if (intersectionRatio !== entry.intersectionRatio) {
            setIntersectionRatio(entry.intersectionRatio);
        }
    });
    const { activeBboxId, activeBboxIds, activeBboxIndex } = react.useMemo(() => {
        var _a, _b, _c;
        const { id: activeBboxId } = (_a = props.activeBboxId) !== null && _a !== void 0 ? _a : {};
        const activeBboxIds = ((_b = props.activeBboxIds) !== null && _b !== void 0 ? _b : []).map(({ id }) => id);
        const { index: activeBboxIndex } = (_c = props.activeBboxIndex) !== null && _c !== void 0 ? _c : {};
        return { activeBboxId, activeBboxIds, activeBboxIndex };
    }, [(_a = props.activeBboxIndex) === null || _a === void 0 ? void 0 : _a.index, (_b = props.activeBboxId) === null || _b === void 0 ? void 0 : _b.id, props.activeBboxIds]);
    const onPageClick = react.useCallback((e) => {
        var _a, _b;
        e.stopPropagation();
        (_a = props.onBboxClick) === null || _a === void 0 ? void 0 : _a.call(props, null);
        (_b = props.onSelectReadingPoint) === null || _b === void 0 ? void 0 : _b.call(props, null);
    }, [props.onBboxClick]);
    const onBboxClick = react.useCallback((index, id, source) => (e) => {
        var _a, _b;
        e.stopPropagation();
        (_a = props.onSelectReadingPoint) === null || _a === void 0 ? void 0 : _a.call(props, null);
        (_b = props.onBboxClick) === null || _b === void 0 ? void 0 : _b.call(props, { index, id, source });
    }, [props.onBboxClick]);
    const onPageRenderSuccess = react.useCallback(() => {
        var _a, _b;
        setIsRendered(true);
        (_a = props.onPageRenderSuccess) === null || _a === void 0 ? void 0 : _a.call(props, intersectionRef.current);
        (_b = document.querySelectorAll('.pdf-page_rendered img')) === null || _b === void 0 ? void 0 : _b.forEach((img) => {
            if (img.alt.includes('Annotation')) {
                const index = img.src.lastIndexOf('/') + 1;
                const name = img.src.substr(index);
                // @ts-expect-error expected
                // eslint-disable-next-line @typescript-eslint/no-require-imports
                img.src = require(`pdfjs-dist/web/images/${name}`) || img.src;
            }
        });
    }, [props.onPageRenderSuccess]);
    const onPageLoadSuccess = react.useCallback((page) => {
        var _a;
        setPage(page);
        setIsRendered(true);
        setPageViewport(page.view);
        (_a = props.onPageLoadSuccess) === null || _a === void 0 ? void 0 : _a.call(props, page);
    }, [props.onPageLoadSuccess]);
    react.useEffect(() => {
        const triggeredByBboxList = prevPageBboxes &&
            prevPageBboxes.page === page &&
            ___default["default"].isEqual(prevPageBboxes.customBbox, customBbox) &&
            ___default["default"].isEqual(prevPageBboxes.customBboxes, customBboxes) &&
            prevPageBboxes.treeElementsBboxes === treeElementsBboxes;
        if (page) {
            if (triggeredByBboxList && !(bboxList === null || bboxList === void 0 ? void 0 : bboxList.length))
                setBboxesErrors([]);
            else {
                Promise.all([page.getOperatorList(), page.getAnnotations()]).then(([operatorList, annotations]) => {
                    const annotBBoxesAndOpPos = operatorList.argsArray[operatorList.argsArray.length - 3];
                    const operationData = operatorList.argsArray[operatorList.argsArray.length - 2];
                    const [positionData, noMCIDData, refPositionData] = operatorList.argsArray[operatorList.argsArray.length - 1];
                    const annotsFormatted = getFormattedAnnotations(annotations);
                    const errorBboxes = (bboxList !== null && bboxList !== void 0 ? bboxList : []).flatMap((bbox) => {
                        var _a, _b, _c, _d, _e, _f, _g, _h;
                        let opData = operationData, posData = positionData, nMcidData = noMCIDData;
                        let left = 0, bottom = 0;
                        const { annotIndex } = bbox;
                        if (annotIndex != null) {
                            left = (_b = (_a = annotations[annotIndex]) === null || _a === void 0 ? void 0 : _a.rect[0]) !== null && _b !== void 0 ? _b : 0;
                            bottom = (_d = (_c = annotations[annotIndex]) === null || _c === void 0 ? void 0 : _c.rect[1]) !== null && _d !== void 0 ? _d : 0;
                            opData = (_f = (_e = annotBBoxesAndOpPos[annotIndex]) === null || _e === void 0 ? void 0 : _e[0]) !== null && _f !== void 0 ? _f : [];
                            [posData, nMcidData] = (_h = (_g = annotBBoxesAndOpPos[annotIndex]) === null || _g === void 0 ? void 0 : _g[1]) !== null && _h !== void 0 ? _h : [[], []];
                        }
                        if (bbox.mcidList) {
                            bbox.location = parseMcidToBbox(bbox.mcidList, posData, refPositionData, annotsFormatted, page.view, page.rotate, left, bottom);
                            if (___default["default"].isEmpty(bbox.location)) {
                                return null;
                            }
                        }
                        else if (bbox.contentItemPath) {
                            bbox.location = getLocationByContentItemPath(bbox.contentItemPath, nMcidData, left, bottom);
                        }
                        if (___default["default"].isFinite(bbox.operatorIndex) && bbox.subOperatorIndex != null) {
                            const { operatorIndex, subOperatorIndex } = bbox;
                            const operator = opData[operatorIndex];
                            if (!Array.isArray(operator)) {
                                bbox.location = [];
                            }
                            else if (subOperatorIndex === '*') {
                                return operator.map((coords) => ({
                                    ...bbox,
                                    location: getBboxForViewport(coords, page.view, page.rotate, left, bottom),
                                }));
                            }
                            else {
                                const coords = operator[subOperatorIndex];
                                bbox.location = coords ? getBboxForViewport(coords, page.view, page.rotate, left, bottom) : [];
                            }
                        }
                        return bbox;
                    });
                    if (!triggeredByBboxList) {
                        const allBboxes = createAllBboxes(treeElementsBboxes, positionData, refPositionData, annotsFormatted, page.view, page.rotate);
                        if (customBbox) {
                            allBboxes.push({
                                isVisible: true,
                                id: customBbox.id,
                                location: customBbox.rect,
                                area: customBbox.rect[2] * customBbox.rect[3],
                                isSelectable: customBbox.isSelectable,
                            });
                        }
                        if (customBboxes === null || customBboxes === void 0 ? void 0 : customBboxes.length) {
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
    react.useEffect(() => {
        var _a;
        if (!loaded && isIntersecting) {
            setLoaded(true);
        }
        (_a = props.onPageInViewport) === null || _a === void 0 ? void 0 : _a.call(props, props.page, { isIntersecting, intersectionRatio });
    }, [isIntersecting, intersectionRatio, loaded]);
    react.useEffect(() => {
        var _a;
        if (scrollInto.page === props.page) {
            (_a = intersectionRef.current) === null || _a === void 0 ? void 0 : _a.scrollIntoView();
        }
    }, [scrollInto]);
    react.useEffect(() => {
        const width = pageViewport[2] - pageViewport[0];
        const height = pageViewport[3] - pageViewport[1];
        if (props.width && width) {
            return setPageScale((props.width / width) * scale);
        }
        else if (props.height && height) {
            return setPageScale((props.height / height) * scale);
        }
        setPageScale(scale);
    }, [pageViewport, scale, props.width, props.height]);
    const selectedBboxIds = react.useMemo(() => [...(!___default["default"].isNil(activeBboxId) ? [activeBboxId] : []), ...activeBboxIds], [activeBboxId, activeBboxIds]);
    const isShowReadingOrderBbox = react.useMemo(() => (readingOrderMode === null || readingOrderMode === void 0 ? void 0 : readingOrderMode.includes(ReadingOrderMode.SHOW_BBOXES)) ||
        (readingOrderMode === null || readingOrderMode === void 0 ? void 0 : readingOrderMode.includes(ReadingOrderMode.SHOW_TAGS)), [readingOrderMode]);
    const isBboxSelected = react.useCallback((bbox) => {
        if (!___default["default"].isNil(activeBboxIndex))
            return bbox.index === activeBboxIndex;
        const isDirectlySelected = selectedBboxIds.includes(bbox.id);
        switch (props.treeBboxSelectionMode) {
            case TreeBboxSelectionMode.SELECTED_WITH_KIDS: {
                return (isDirectlySelected ||
                    (props.isBboxInSelection
                        ? props.isBboxInSelection(bbox, selectedBboxIds)
                        : selectedBboxIds.some((id) => { var _a; return bbox.id === id || ((_a = bbox.id) === null || _a === void 0 ? void 0 : _a.startsWith(`${id}:`)); })));
            }
            case TreeBboxSelectionMode.SELECTED:
            default:
                return isDirectlySelected;
        }
    }, [activeBboxIndex, selectedBboxIds, props.treeBboxSelectionMode, props.isBboxInSelection]);
    const isBboxRelated = react.useCallback((bbox) => {
        var _a, _b;
        const [, , activeId] = ((_a = props === null || props === void 0 ? void 0 : props.groupId) === null || _a === void 0 ? void 0 : _a.split('-')) || [];
        const [, , bboxId] = ((_b = bbox === null || bbox === void 0 ? void 0 : bbox.groupId) === null || _b === void 0 ? void 0 : _b.split('-')) || [];
        return props.groupId ? activeId === bboxId && !isBboxSelected(bbox) : false;
    }, [props.groupId, isBboxSelected]);
    const isBboxStructured = react.useCallback((bbox) => ___default["default"].isNil(bbox.index), []);
    const isBboxDisabled = react.useCallback((bbox) => {
        if (___default["default"].isNil(bbox))
            return true;
        if (bbox.hasOwnProperty('isVisible'))
            return !bbox.isVisible;
        if (props.isTreeBboxesVisible)
            return false;
        const isReadingOrderVisible = bbox.readingOrder && isShowReadingOrderBbox;
        return !isReadingOrderVisible;
    }, [props.isTreeBboxesVisible, readingOrderMode, isShowReadingOrderBbox]);
    const pageReadingOrder = react.useMemo(() => { var _a; return getPageReadingOrder((_a = props.readingOrderById) !== null && _a !== void 0 ? _a : new Map(), bboxesAll, props.page); }, [props.readingOrderById, bboxesAll, props.page]);
    react.useEffect(() => {
        var _a;
        if (bboxesAllReady) {
            (_a = props.onGetPageReadingOrder) === null || _a === void 0 ? void 0 : _a.call(props, props.page, pageReadingOrder);
        }
    }, [bboxesAllReady, pageReadingOrder, props.page, props.onGetPageReadingOrder]);
    const bboxes = react.useMemo(() => {
        const readingOrderById = new Map(pageReadingOrder.map((item) => [item.id, item]));
        const treeBboxes = bboxesAll.map((bbox) => {
            const readingOrder = readingOrderById.get(bbox.id);
            return readingOrder ? { ...bbox, readingOrder } : bbox;
        });
        /*
          Sorting bboxes in descending order of area
          Note: if the area of error bbox equal to the area of structure bbox,
          then we assume that the structure bbox has a larger area
        */
        return [...treeBboxes, ...cleanArray(bboxesErrors)].sort(({ location: locationAll }, { location: locationError }) => {
            const getArea = (arr) => ___default["default"].round(+arr[2], 4) * ___default["default"].round(+arr[3], 4);
            const areaAll = locationAll ? getArea(locationAll) : 0;
            const areaError = locationError ? getArea(locationError) : 0;
            return areaAll < areaError ? 1 : areaAll > areaError ? -1 : 0;
        });
    }, [bboxesErrors, bboxesAll, pageReadingOrder]);
    const activeBboxes = react.useMemo(() => bboxes.filter((bbox) => {
        return isBboxSelected(bbox);
    }), [bboxes, isBboxSelected]);
    const selectedReadingOrderIds = react.useMemo(() => {
        const ids = activeBboxes.map(({ id }) => id);
        if (props.selectedReadingPoint) {
            ids.push(props.selectedReadingPoint.id);
        }
        return new Set(ids);
    }, [activeBboxes, props.selectedReadingPoint]);
    react.useEffect(react.useCallback(() => {
        var _a;
        if (activeBboxes &&
            activeBboxes.length &&
            activeBboxes.every((activeBbox) => checkIsBboxOutOfThePage(activeBbox, scale, props.page))) {
            (_a = props.onWarning) === null || _a === void 0 ? void 0 : _a.call(props, WARNING_CODES.BBOX_OUT_OF_THE_PAGE_VIEWPORT);
        }
    }, [activeBboxes, scale, props.page]), [activeBboxes]);
    return (jsxRuntime.jsx("div", { className: "pdf-page-min-margin-wrapper", style: { margin: '0 15px' }, children: jsxRuntime.jsx(StyledPdfPage, { className: `pdf-page pdf-page_rendered${props.isPageSelected ? ' pdf-page_selected' : ''}`, "data-page": props.page, onClick: onPageClick, height: !isRendered ? props.height || props.defaultHeight : undefined, width: !isRendered ? props.width || props.defaultWidth : undefined, scale: pageScale, ref: intersectionRef, colorScheme: props.colorScheme || {}, children: loaded ? (jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [jsxRuntime.jsx(reactPdf.Page, { pageNumber: props.page, error: props.pageError, height: props.height, width: props.width, loading: props.pageLoading, inputRef: props.inputRef, renderAnnotationLayer: props.renderAnnotationLayer, renderForms: props.renderInteractiveForms, renderTextLayer: props.renderTextLayer, scale: props.scale, suspense: false, onLoadError: props.onPageLoadError, onLoadSuccess: onPageLoadSuccess, onRenderError: props.onPageRenderError, onRenderSuccess: onPageRenderSuccess, onGetAnnotationsSuccess: props.onGetAnnotationsSuccess, onGetAnnotationsError: props.onGetAnnotationsError, onGetTextSuccess: props.onGetTextSuccess, onGetTextError: props.onGetTextError, customTextRenderer: props.customTextRenderer }), isRendered ? (jsxRuntime.jsx("div", { className: "bbox-wrapper", children: bboxes.map((bbox, index) => (jsxRuntime.jsx(Bbox$1, { bbox: bbox, pageBorders: pageBorders, onClick: onBboxClick(bbox.index, bbox.id, bbox.source), disabled: isBboxDisabled(bbox), structured: isBboxStructured(bbox), selected: isBboxSelected(bbox), related: isBboxRelated(bbox), scale: pageScale, selectionMode: props.treeBboxSelectionMode, colorScheme: props.colorScheme, readingOrderMode: readingOrderMode }, index))) })) : null, isRendered &&
                        (readingOrderMode === null || readingOrderMode === void 0 ? void 0 : readingOrderMode.includes(ReadingOrderMode.SHOW_ORDER)) &&
                        pageReadingOrder.length > 0 &&
                        pageViewport.length >= 4 &&
                        pageScale > 0 ? (jsxRuntime.jsx(ReadingOrderLayer, { disabled: !!props.selectedReadingPoint && props.selectedReadingPoint.page !== props.page, items: pageReadingOrder, selectedIds: selectedReadingOrderIds, targetReadingPoint: props.targetReadingPoint, viewport: pageViewport, rotation: (_c = page === null || page === void 0 ? void 0 : page.rotate) !== null && _c !== void 0 ? _c : 0, pageScale: pageScale, colorScheme: props.colorScheme, onCircleClick: ({ bbox, ...point }) => {
                            var _a, _b;
                            (_a = props.onBboxClick) === null || _a === void 0 ? void 0 : _a.call(props, { index: bbox.index, id: bbox.id, source: bbox.source });
                            (_b = props.onSelectReadingPoint) === null || _b === void 0 ? void 0 : _b.call(props, point);
                        } })) : null] })) : null }) }));
};
var PdfPage$1 = react.memo(PdfPage);

insertStyle(".pdf-document {\n  display: flex;\n  flex-direction: column;\n  min-width: fit-content;\n  width: 100%;\n}");

reactPdf.pdfjs.GlobalWorkerOptions.workerSrc = new URL(pdfWorkerURL__default["default"], (typeof document === 'undefined' ? new (require('u' + 'rl').URL)('file:' + __filename).href : (document.currentScript && document.currentScript.tagName.toUpperCase() === 'SCRIPT' && document.currentScript.src || new URL('index.js', document.baseURI).href))).toString();
class MapWithEvents extends Map {
    constructor() {
        super(...arguments);
        this.emitter = new EventEmitter__default["default"]();
    }
    addEventListener(type, callback, once) {
        if (once) {
            this.emitter.once(type, callback);
        }
        else {
            this.emitter.on(type, callback);
        }
    }
    removeEventListener(type, callback) {
        this.emitter.off(type, callback);
    }
    set(key, value) {
        super.set(key, value);
        this.emitter.emit('add', key, value);
        return this;
    }
}
const zoomInScaleRatioThreshold = 0.4;
const zoomOutScaleRatioThreshold = 0.7;
const PdfDocument = (props) => {
    var _a, _b;
    const renderedPages = react.useRef(new MapWithEvents());
    const onGetReadingOrderRef = react.useRef(props.onGetReadingOrder);
    react.useEffect(() => {
        onGetReadingOrderRef.current = props.onGetReadingOrder;
    }, [props.onGetReadingOrder]);
    const { page, setPage, maxPage, setMaxPage, scrollInto, setScrollIntoPage } = react.useContext(ViewerContext);
    const { bboxes = [], customBbox, customBboxes } = props;
    const [loaded, setLoaded] = react.useState(false);
    const [structureTree, setStructureTree] = react.useState({});
    const [parsedTree, setParsedTree] = react.useState({});
    const [bboxMap, setBboxMap] = react.useState({});
    const [readingOrderByPage, setReadingOrderByPage] = react.useState({});
    const [pagesByViewport, setPagesByViewport] = react.useState([]);
    const [ratioArray, setRatioArray] = react.useState([]);
    const [defaultHeight, setDefaultHeight] = react.useState(props.defaultHeight);
    const [defaultWidth, setDefaultWidth] = react.useState(props.defaultWidth);
    const [selectedPage, setSelectedPage] = react.useState(undefined);
    const treeElementsBboxes = react.useMemo(() => createBboxMap(getMcidList(parsedTree !== null && parsedTree !== void 0 ? parsedTree : {})), [parsedTree]);
    const readingOrderById = react.useMemo(() => {
        var _a, _b;
        return new Map(((_b = (_a = props.readingOrder) === null || _a === void 0 ? void 0 : _a.order) !== null && _b !== void 0 ? _b : []).map((item) => [item.id, item]));
    }, [props.readingOrder]);
    const documentOptions = react.useMemo(() => {
        if (___default["default"].isEmpty(props.wasmUrl)) {
            return {};
        }
        return {
            wasmUrl: props.wasmUrl || '',
        };
    }, [props.wasmUrl]);
    const hiddenTreeIds = react.useMemo(() => { var _a; return Array.from(new Set((_a = props.hiddenTreeIds) !== null && _a !== void 0 ? _a : [])).map((id) => id + ':'); }, [props.hiddenTreeIds]);
    const { activeBboxId, activeBboxIndex } = react.useMemo(() => {
        var _a, _b;
        const { id: activeBboxId } = (_a = props.activeBboxId) !== null && _a !== void 0 ? _a : {};
        const { index: activeBboxIndex } = (_b = props.activeBboxIndex) !== null && _b !== void 0 ? _b : {};
        return { activeBboxId, activeBboxIndex };
    }, [(_a = props.activeBboxIndex) === null || _a === void 0 ? void 0 : _a.index, (_b = props.activeBboxId) === null || _b === void 0 ? void 0 : _b.id]);
    const autoScaleRatio = react.useMemo(() => {
        if (!props.autoScaleOptions)
            return [];
        const scales = props.autoScaleOptions.map(({ value }) => +value).sort((a, b) => b - a);
        const ratioScales = [];
        for (const s of scales) {
            if (s > 1) {
                ratioScales.push({ ratio: zoomInScaleRatioThreshold / s, scale: s });
            }
            else if (s === 1) {
                ratioScales.push({ ratio: zoomOutScaleRatioThreshold, scale: 1 });
            }
            else if (zoomOutScaleRatioThreshold / s <= 1) {
                ratioScales.push({ ratio: zoomOutScaleRatioThreshold / s, scale: s });
            }
            else {
                break;
            }
        }
        return ratioScales;
    }, [props.autoScaleOptions]);
    const activeBbox = react.useMemo(() => {
        return activeBboxIndex != null ? bboxes[activeBboxIndex] : null;
    }, [activeBboxIndex, bboxes]);
    const activeCustomBbox = react.useMemo(() => {
        if (activeBboxIndex != null || ___default["default"].isNil(activeBboxId))
            return undefined;
        if ((customBbox === null || customBbox === void 0 ? void 0 : customBbox.id) === activeBboxId)
            return customBbox;
        return customBboxes === null || customBboxes === void 0 ? void 0 : customBboxes.find((bbox) => bbox.id === activeBboxId);
    }, [activeBboxIndex, activeBboxId, customBbox, customBboxes]);
    const visibleBboxIndexes = react.useMemo(() => bboxes.reduce((visibleIndexes, bbox, index) => {
        if (bbox.isVisible !== false) {
            visibleIndexes.push(index);
        }
        return visibleIndexes;
    }, []), [bboxes]);
    const shownPages = react.useMemo(() => {
        if (props.showAllPages) {
            return Array.from(new Array(maxPage), (_el, index) => index + 1);
        }
        return [props.page || 1];
    }, [maxPage, props.showAllPages, props.page]);
    react.useEffect(() => {
        var _a;
        setBboxMap(buildBboxMap(bboxes, structureTree));
        (_a = props.onBboxesParsed) === null || _a === void 0 ? void 0 : _a.call(props, getBboxPages(bboxes, structureTree));
    }, [bboxes, structureTree]);
    const visibleTreeElementsBboxes = react.useMemo(() => {
        const visibleByPage = {};
        Object.entries(treeElementsBboxes).forEach(([page, entries]) => {
            visibleByPage[Number(page)] = entries.filter(([, id]) => !hiddenTreeIds.some((prefix) => (id + ':').startsWith(prefix)));
        });
        return visibleByPage;
    }, [treeElementsBboxes, hiddenTreeIds]);
    react.useEffect(() => {
        var _a;
        if (Object.keys(readingOrderByPage).length > 0) {
            (_a = onGetReadingOrderRef.current) === null || _a === void 0 ? void 0 : _a.call(onGetReadingOrderRef, readingOrderByPage);
        }
    }, [readingOrderByPage]);
    const handleZoomOnActive = react.useCallback(async (page, controller) => {
        var _a, _b, _c, _d, _e;
        const { setScale } = props;
        if (!setScale || !autoScaleRatio.length) {
            return;
        }
        if (!renderedPages.current.has(page)) {
            await new Promise((resolve, reject) => {
                const callback = (v) => {
                    if (v === page) {
                        renderedPages.current.removeEventListener('add', callback);
                        resolve();
                    }
                };
                renderedPages.current.addEventListener('add', callback);
                controller.signal.onabort = () => {
                    renderedPages.current.removeEventListener('add', callback);
                    reject(new Error('Aborted'));
                };
            });
        }
        const pageEl = renderedPages.current.get(page);
        if (!pageEl)
            return;
        const { clientWidth: pageWidth, clientHeight: pageHeight } = pageEl;
        const selectedBboxes = document.querySelectorAll('.pdf-bbox_selected');
        let [x0, y0, x1, y1] = [
            Number.POSITIVE_INFINITY,
            Number.POSITIVE_INFINITY,
            Number.NEGATIVE_INFINITY,
            Number.NEGATIVE_INFINITY,
        ];
        selectedBboxes.forEach((b) => {
            const { x, y, width, height } = b.getBoundingClientRect();
            x0 = Math.min(x0, x);
            y0 = Math.min(y0, y);
            x1 = Math.max(x1, x + width);
            y1 = Math.max(y1, y + height);
        });
        let newScale = 1;
        const w = x1 - x0, h = y1 - y0;
        if (Number.isFinite(w)) {
            const wRatio = w / pageWidth;
            newScale = (_b = (_a = autoScaleRatio.find(({ ratio }, i, { length }) => wRatio < ratio || i + 1 === length)) === null || _a === void 0 ? void 0 : _a.scale) !== null && _b !== void 0 ? _b : 1;
        }
        if (Number.isFinite(h)) {
            const hRatio = h / pageHeight;
            const tempScale = (_d = (_c = autoScaleRatio.find(({ ratio }, i, { length }) => hRatio < ratio || i + 1 === length)) === null || _c === void 0 ? void 0 : _c.scale) !== null && _d !== void 0 ? _d : 1;
            newScale = Math.min(newScale, tempScale);
        }
        if (newScale !== ((_e = props.scale) !== null && _e !== void 0 ? _e : 1)) {
            renderedPages.current.clear();
            setScale(newScale.toString());
        }
    }, [props.setScale, props.scale, autoScaleRatio]);
    react.useEffect(() => {
        const isBboxMode = !___default["default"].isNil(activeBboxIndex);
        const id = isBboxMode ? activeBboxIndex : activeBboxId;
        if ((id !== null && id !== void 0 ? id : false) === false) {
            return;
        }
        let bboxPage = 0;
        const autoZoom = isBboxMode ? props.activeBboxIndex.zoom : props.activeBboxId.zoom;
        if (!isBboxMode && activeCustomBbox)
            bboxPage = activeCustomBbox.page;
        else {
            const entries = Object.entries(isBboxMode ? bboxMap : treeElementsBboxes);
            const finder = isBboxMode
                ? (value) => ___default["default"].find(value, { index: activeBboxIndex })
                : (value) => ___default["default"].find(value, (arr) => arr[1] === activeBboxId);
            for (const [key, value] of entries) {
                if (finder(value)) {
                    bboxPage = parseInt(key);
                    break;
                }
            }
        }
        if (bboxPage > 0) {
            if (autoZoom) {
                const controller = new AbortController();
                const forceScrollToActiveBbox = (p) => {
                    if (bboxPage === p) {
                        renderedPages.current.removeEventListener('add', forceScrollToActiveBbox);
                        scrollToActiveBbox(true);
                    }
                };
                handleZoomOnActive(bboxPage, controller)
                    .then(() => {
                    if (renderedPages.current.has(bboxPage))
                        scrollToActiveBbox();
                    else {
                        setScrollIntoPage(bboxPage);
                        renderedPages.current.addEventListener('add', forceScrollToActiveBbox);
                    }
                })
                    .catch(() => { });
                return () => {
                    controller.abort();
                    renderedPages.current.removeEventListener('add', forceScrollToActiveBbox);
                };
            }
            else {
                if (renderedPages.current.has(bboxPage))
                    scrollToActiveBbox();
                else {
                    setScrollIntoPage(bboxPage);
                    const scrollOnRender = (p) => {
                        if (bboxPage === p) {
                            renderedPages.current.removeEventListener('add', scrollOnRender);
                            scrollToActiveBbox();
                        }
                    };
                    renderedPages.current.addEventListener('add', scrollOnRender);
                    return () => {
                        renderedPages.current.removeEventListener('add', scrollOnRender);
                    };
                }
            }
        }
        return;
    }, [props.activeBboxIndex, props.activeBboxId, bboxMap, treeElementsBboxes, activeCustomBbox]);
    react.useEffect(() => {
        if (activeBbox) {
            const selectedPage = getSelectedPageByLocation(activeBbox.location);
            if (selectedPage > -1) {
                setPage(selectedPage);
            }
            setSelectedPage(selectedPage);
        }
        else if (activeCustomBbox) {
            setPage(activeCustomBbox.page);
        }
        else {
            setSelectedPage(undefined);
        }
    }, [activeBbox, activeCustomBbox]);
    const onDocumentLoadSuccess = react.useCallback(async (data) => {
        var _a;
        setStructureTree(data._pdfInfo.structureTree);
        const parsedTree = parseTree(___default["default"].cloneDeep(data._pdfInfo.structureTree));
        const treeWithData = structurizeTree(parsedTree);
        const [treeWithIds, annotMap, refToIdMap] = setTreeIds(treeWithData !== null && treeWithData !== void 0 ? treeWithData : {});
        if (!___default["default"].isNil(treeWithIds)) {
            treeWithIds.annotMap = annotMap;
            treeWithIds.refToIdMap = refToIdMap;
        }
        setParsedTree(treeWithIds !== null && treeWithIds !== void 0 ? treeWithIds : {});
        data.parsedTree = treeWithIds !== null && treeWithIds !== void 0 ? treeWithIds : {};
        const pageData = await data.getPage(1);
        const width = Math.min(pageData.view[2], props.defaultWidth || pageData.view[2]);
        const scale = width / pageData.view[2];
        setDefaultWidth(width);
        setDefaultHeight(pageData.view[3] * scale);
        setMaxPage(data.numPages);
        setLoaded(true);
        (_a = props.onLoadSuccess) === null || _a === void 0 ? void 0 : _a.call(props, data);
    }, [props.onLoadSuccess, bboxes, props.defaultHeight, props.defaultWidth]);
    const onPageLoadSuccess = react.useCallback((data) => {
        var _a;
        (_a = props.onPageLoadSuccess) === null || _a === void 0 ? void 0 : _a.call(props, data);
    }, [props.onPageLoadSuccess]);
    const onPageInViewport = react.useCallback((page, intersection) => {
        if (props.showAllPages) {
            setPageByViewport(page, intersection);
        }
        else {
            setPage(page);
        }
    }, [maxPage, props.showAllPages]);
    const onBboxClick = react.useCallback((data) => {
        var _a;
        (_a = props.onBboxClick) === null || _a === void 0 ? void 0 : _a.call(props, data);
    }, [props.onBboxClick]);
    const onPageReadingOrder = react.useCallback((page, items) => {
        const readingOrderPageItems = items.map(({ bbox, ...item }) => ({
            ...item,
            page,
        }));
        setReadingOrderByPage((current) => ___default["default"].isEqual(current[page], readingOrderPageItems) ? current : { ...current, [page]: readingOrderPageItems });
    }, []);
    const setPageByViewport = react.useMemo(() => (newPage, intersection) => {
        const { isIntersecting, intersectionRatio } = intersection;
        if (isIntersecting) {
            if (!pagesByViewport.includes(newPage)) {
                pagesByViewport.push(newPage);
                ratioArray.push(intersectionRatio);
                setPagesByViewport(pagesByViewport);
                setRatioArray(ratioArray);
            }
            else {
                ratioArray[pagesByViewport.indexOf(newPage)] = intersectionRatio;
                setRatioArray(ratioArray);
            }
        }
        else {
            if (pagesByViewport.includes(newPage)) {
                const prevPageIndex = pagesByViewport.indexOf(newPage);
                pagesByViewport.splice(prevPageIndex, 1);
                setPagesByViewport(pagesByViewport);
                ratioArray.splice(prevPageIndex, 1);
                setRatioArray(ratioArray);
            }
        }
        let newPageIndex = -1;
        pagesByViewport.forEach((_pageFromViewport, index) => {
            if (newPageIndex === -1) {
                newPageIndex = index;
            }
            if (ratioArray[newPageIndex] < ratioArray[index]) {
                newPageIndex = index;
            }
        });
        if (newPageIndex !== -1 && pagesByViewport[newPageIndex]) {
            setPage(pagesByViewport[newPageIndex]);
            if (scrollInto.page) {
                setScrollIntoPage(0);
            }
        }
    }, [pagesByViewport, page, ratioArray, scrollInto]);
    reactUse.useDebounce(() => {
        var _a;
        if (props.page !== page)
            (_a = props.onPageChange) === null || _a === void 0 ? void 0 : _a.call(props, page);
    }, 30, [page]);
    react.useEffect(() => {
        if (page !== props.page) {
            setPage(props.page || 1);
            if (props.showAllPages) {
                setScrollIntoPage(props.page);
            }
        }
    }, [props.page, props.showAllPages]);
    react.useEffect(() => {
        renderedPages.current.clear();
        setLoaded(false);
        setReadingOrderByPage({});
        setPagesByViewport([]);
        setRatioArray([]);
        setDefaultHeight(0);
        setDefaultWidth(0);
        setMaxPage(0);
        setPage(1);
    }, [props.file]);
    react.useEffect(() => {
        function handlekeydownEvent(event) {
            var _a, _b;
            const getVisibleBboxIndex = (direction) => {
                if (!visibleBboxIndexes.length) {
                    return undefined;
                }
                if (___default["default"].isNil(activeBboxIndex) || activeBboxIndex === -1) {
                    return visibleBboxIndexes[0];
                }
                const currentPosition = visibleBboxIndexes.indexOf(activeBboxIndex);
                if (currentPosition === -1) {
                    return visibleBboxIndexes[0];
                }
                if (direction === 'up') {
                    return currentPosition > 0 ? visibleBboxIndexes[currentPosition - 1] : activeBboxIndex;
                }
                return currentPosition < visibleBboxIndexes.length - 1
                    ? visibleBboxIndexes[currentPosition + 1]
                    : activeBboxIndex;
            };
            if ((event.ctrlKey || event.metaKey) && event.key === 'ArrowUp') {
                props.onSelectBbox(getVisibleBboxIndex('up'));
            }
            else if ((event.ctrlKey || event.metaKey) && event.key === 'ArrowDown') {
                props.onSelectBbox(getVisibleBboxIndex('down'));
            }
            else if (event.key === 'ArrowLeft' && props.page - 1 > 0) {
                (_a = props.onPageChange) === null || _a === void 0 ? void 0 : _a.call(props, props.page - 1);
            }
            else if (event.key === 'ArrowRight' && props.page !== maxPage) {
                (_b = props.onPageChange) === null || _b === void 0 ? void 0 : _b.call(props, props.page + 1);
            }
        }
        document.addEventListener('keydown', handlekeydownEvent);
        return () => {
            document.removeEventListener('keydown', handlekeydownEvent);
        };
    }, [activeBboxIndex, props.page, maxPage, visibleBboxIndexes]);
    return (jsxRuntime.jsx(reactPdf.Document, { className: "pdf-document", file: props.file, onLoadSuccess: onDocumentLoadSuccess, onLoadError: props.onLoadError, externalLinkTarget: props.externalLinkTarget, error: props.error, loading: props.loading, noData: props.noData, onItemClick: props.onItemClick, rotate: props.rotate, options: documentOptions, suspense: false, children: react.useMemo(() => loaded
            ? shownPages.map((page) => {
                var _a;
                return (jsxRuntime.jsx(PdfPage$1, { defaultHeight: defaultHeight, defaultWidth: defaultWidth, page: page, pageError: props.pageError, inputRef: props.inputRef, height: props.height, width: props.width, pageLoading: props.pageLoading, renderAnnotationLayer: props.renderAnnotationLayer, renderInteractiveForms: props.renderInteractiveForms, renderTextLayer: props.renderTextLayer, scale: props.scale, onPageLoadError: props.onPageLoadError, onPageLoadSuccess: onPageLoadSuccess, onPageRenderError: props.onPageRenderError, onPageRenderSuccess: (ref) => {
                        var _a;
                        renderedPages.current.set(page, ref);
                        (_a = props.onPageRenderSuccess) === null || _a === void 0 ? void 0 : _a.call(props);
                    }, onGetAnnotationsSuccess: props.onGetAnnotationsSuccess, onGetAnnotationsError: props.onGetAnnotationsError, onGetTextSuccess: props.onGetTextSuccess, onGetTextError: props.onGetTextError, onPageInViewport: onPageInViewport, bboxList: bboxMap[page], treeElementsBboxes: visibleTreeElementsBboxes[page], readingOrderById: readingOrderById, onGetPageReadingOrder: onPageReadingOrder, readingOrderMode: (_a = props.readingOrder) === null || _a === void 0 ? void 0 : _a.mode, treeBboxSelectionMode: props.treeBboxSelectionMode, isBboxInSelection: props.isBboxInSelection, groupId: activeBbox === null || activeBbox === void 0 ? void 0 : activeBbox.groupId, customBbox: (customBbox === null || customBbox === void 0 ? void 0 : customBbox.page) === page ? customBbox : undefined, customBboxes: customBboxes === null || customBboxes === void 0 ? void 0 : customBboxes.filter((bbox) => bbox.page === page), activeBboxIndex: props.activeBboxIndex, activeBboxId: props.activeBboxId, activeBboxIds: props.activeBboxIds, isTreeBboxesVisible: props.isTreeBboxesVisible, onBboxClick: onBboxClick, colorScheme: props.colorScheme, isPageSelected: selectedPage === page, onWarning: props.onWarning, selectedReadingPoint: props.selectedReadingPoint, targetReadingPoint: props.targetReadingPoint, onSelectReadingPoint: props.onSelectReadingPoint }, page));
            })
            : null, [
            loaded,
            shownPages,
            defaultHeight,
            defaultWidth,
            bboxMap,
            visibleTreeElementsBboxes,
            readingOrderById,
            props,
            selectedPage,
        ]) }));
};
var PdfDocument$1 = react.memo(PdfDocument);

insertStyle(".pdf-viewer .annotationLayer section {\n  pointer-events: none;\n}\n.pdf-viewer {\n  width: 100%;\n  height: 100%;\n  display: flex;\n  position: relative;\n  flex-direction: column;\n  justify-content: flex-start;\n  overflow: auto;\n  outline: none;\n}");

const App = (props) => {
    const { className = '', bboxes = [], renderBbox, ...pdfProps } = props;
    const onViewerClick = react.useCallback((e) => {
        var _a;
        e.stopPropagation();
        (_a = props.onBboxClick) === null || _a === void 0 ? void 0 : _a.call(props, null);
    }, [props.onBboxClick]);
    return (jsxRuntime.jsx(ViewerProvider, { renderBbox: renderBbox, children: jsxRuntime.jsx("div", { className: `pdf-viewer ${className}`, role: "button", tabIndex: 0, onClick: onViewerClick, children: jsxRuntime.jsx(PdfDocument$1, { ...pdfProps, bboxes: bboxes }) }) }));
};

exports["default"] = App;
exports.scrollToActiveBbox = scrollToActiveBbox;
//# sourceMappingURL=index.js.map

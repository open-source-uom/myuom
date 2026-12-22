import { useEffect, useRef, useState } from "react";
import { Button, Flex, Spinner, Text, useColorModeValue } from "@chakra-ui/react";
import workerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import i18n from "../../i18n";

// pdf.js is big, it's only loaded once someone opens a schedule
let pdfjs = null;
const loadPdfjs = async () => {
  if (!pdfjs) {
    pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  }
  return pdfjs;
};

const ZOOMS = [1, 1.5, 2, 3];

// Phones, Safari above all, only give canvases so much memory and draw blank
// pages past it. The pages share a budget, so at the highest zooms they come
// out a bit less sharp instead
const MAX_PAGE_PIXELS = 8e6;
const ALL_PAGES_PIXELS = 32e6;

// Safari keeps a canvas' memory until it's resized, even after it's gone
const free = (canvas) => {
  canvas.width = 0;
  canvas.height = 0;
};

// The closest element that scrolls up & down, the page itself if none
const scrollParent = (el) => {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if (/auto|scroll/.test(overflowY) && node.scrollHeight > node.clientHeight) return node;
  }
  return document.scrollingElement;
};

// Draws every page of the PDF into the page itself, phones won't show
// a PDF inside an iframe and opening it elsewhere takes the student out of the app
export default function PdfViewer({ url }) {
  const wrapper = useRef(null);
  const pages = useRef(null);
  const [zoom, setZoom] = useState(0);
  const [state, setState] = useState("loading");
  const border = useColorModeValue("#0050e0", "#f3f3f3");

  // A finger already moves the pages around, a mouse drags them the same way,
  // sideways inside the viewer & up and down with the page
  const drag = useRef(null);
  const [dragging, setDragging] = useState(false);
  const onPointerDown = (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY, page: scrollParent(wrapper.current) };
    wrapper.current.setPointerCapture(e.pointerId);
    setDragging(true);
  };
  const onPointerMove = (e) => {
    if (!drag.current) return;
    wrapper.current.scrollLeft -= e.clientX - drag.current.x;
    drag.current.page.scrollTop -= e.clientY - drag.current.y;
    drag.current.x = e.clientX;
    drag.current.y = e.clientY;
  };
  const onPointerUp = () => {
    drag.current = null;
    setDragging(false);
  };

  // Pages are drawn for the width the viewer has now and then sized in %,
  // so a scrollbar coming & going doesn't draw them all over again
  useEffect(() => {
    const width = wrapper.current.clientWidth - 16;
    let cancelled = false;
    let task = null;
    const canvases = [];
    setState("loading");

    (async () => {
      try {
        const { getDocument } = await loadPdfjs();
        if (cancelled) return;
        task = getDocument(url);
        const doc = await task.promise;
        const perPage = Math.min(MAX_PAGE_PIXELS, ALL_PAGES_PIXELS / doc.numPages);
        for (let n = 1; n <= doc.numPages; n++) {
          const page = await doc.getPage(n);
          const cssWidth = width * ZOOMS[zoom];
          const viewport = page.getViewport({ scale: cssWidth / page.getViewport({ scale: 1 }).width });
          const ratio = Math.min(window.devicePixelRatio || 1, Math.sqrt(perPage / (viewport.width * viewport.height)));
          const canvas = document.createElement("canvas");
          canvas.width = Math.floor(viewport.width * ratio);
          canvas.height = Math.floor(viewport.height * ratio);
          canvas.style.width = `${ZOOMS[zoom] * 100}%`;
          canvas.style.maxWidth = "none";
          canvas.style.display = "block";
          canvas.style.background = "white";
          canvas.style.marginBottom = "8px";
          canvases.push(canvas);
          await page.render({
            canvasContext: canvas.getContext("2d"),
            viewport,
            transform: ratio === 1 ? null : [ratio, 0, 0, ratio, 0, 0],
          }).promise;
          if (cancelled) return;
        }
        [...pages.current.children].forEach(free);
        pages.current.replaceChildren(...canvases);
        setState("ready");
      } catch (err) {
        if (!cancelled) {
          console.error(err);
          setState("failed");
        }
      }
    })();

    // Another file or zoom: stop this one and drop what it drew but never showed
    return () => {
      cancelled = true;
      task?.destroy();
      canvases.filter((canvas) => !canvas.isConnected).forEach(free);
    };
  }, [url, zoom]);

  return (
    <Flex direction="column" w="100%" gap={3}>
      <Flex justifyContent="space-between" alignItems="center" fontFamily="Syne">
        <Flex gap={2}>
          <Button size="sm" variant="outline" borderColor={border} isDisabled={zoom === 0} onClick={() => setZoom(zoom - 1)} aria-label="zoom out">
            −
          </Button>
          <Button size="sm" variant="outline" borderColor={border} isDisabled={zoom === ZOOMS.length - 1} onClick={() => setZoom(zoom + 1)} aria-label="zoom in">
            +
          </Button>
        </Flex>
        {/* The PDFs are on GitHub Pages, another site than the app's, where browsers
            ignore `download` and would open the file in place of the app */}
        <Button as="a" size="sm" variant="outline" borderColor={border} href={url} download target="_blank" rel="noreferrer">
          {i18n.t("download_pdf")}
        </Button>
      </Flex>
      <Flex
        ref={wrapper}
        w="100%"
        direction="column"
        overflowX="auto"
        border="2px"
        borderColor={border}
        borderRadius="16px"
        p={2}
        cursor={dragging ? "grabbing" : "grab"}
        userSelect="none"
        sx={{ scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {state === "loading" && !pages.current?.childElementCount && <Spinner alignSelf="center" my={8} />}
        {state === "failed" && (
          <Text fontFamily="Syne" textAlign="center" my={8}>
            {i18n.t("pdf_failed")}
          </Text>
        )}
        <div ref={pages} style={{ display: state === "failed" ? "none" : "block", opacity: state === "loading" ? 0.5 : 1 }} />
      </Flex>
    </Flex>
  );
}

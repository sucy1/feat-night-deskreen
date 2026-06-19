import {
  useRef,
  useEffect,
  useCallback,
  useImperativeHandle,
  forwardRef,
  useState,
} from 'react';
import type {
  Annotation,
  AnnotationPoint,
  AnnotationToolType,
} from '../../types/annotation.types';
import {
  renderAllAnnotations,
  renderTempShape,
  renderTempPath,
  generateId,
} from '../../utils/annotation/renderUtils';
import { HistoryManager } from '../../utils/annotation/HistoryManager';

export interface AnnotationCanvasHandle {
  undo: () => void;
  redo: () => void;
  clearAll: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
}

interface AnnotationCanvasProps {
  isAnnotationMode: boolean;
  activeTool: AnnotationToolType;
  selectedColor: string;
  selectedLineWidth: number;
  selectedFontSize: number;
  onHistoryChange?: (canUndo: boolean, canRedo: boolean) => void;
  annotationsChanged?: (count: number) => void;
}

const AnnotationCanvas = forwardRef<
  AnnotationCanvasHandle,
  AnnotationCanvasProps
>(function AnnotationCanvas(
  {
    isAnnotationMode,
    activeTool,
    selectedColor,
    selectedLineWidth,
    selectedFontSize,
    onHistoryChange,
    annotationsChanged,
  },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const historyManagerRef = useRef<HistoryManager>(new HistoryManager());
  const isDrawingRef = useRef(false);
  const startPointRef = useRef<AnnotationPoint | null>(null);
  const currentPathRef = useRef<AnnotationPoint[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const [textInputVisible, setTextInputVisible] = useState(false);
  const [textInputPosition, setTextInputPosition] =
    useState<AnnotationPoint | null>(null);
  const textInputRef = useRef<HTMLInputElement>(null);

  const getCanvasCoordinates = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement> | MouseEvent): AnnotationPoint => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };

      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;

      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY,
      };
    },
    []
  );

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const annotations = historyManagerRef.current.getAnnotations();

    const dpr = window.devicePixelRatio || 1;
    canvas.width = container.clientWidth * dpr;
    canvas.height = container.clientHeight * dpr;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      renderAllAnnotations(ctx, annotations);
    }
  }, []);

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const annotations = historyManagerRef.current.getAnnotations();
    renderAllAnnotations(ctx, annotations);
  }, []);

  const notifyHistoryChange = useCallback(() => {
    if (onHistoryChange) {
      onHistoryChange(
        historyManagerRef.current.canUndo(),
        historyManagerRef.current.canRedo()
      );
    }
    if (annotationsChanged) {
      annotationsChanged(historyManagerRef.current.getAnnotations().length);
    }
  }, [onHistoryChange, annotationsChanged]);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!isAnnotationMode) return;
      e.preventDefault();

      const canvas = canvasRef.current;
      if (!canvas) return;

      const point = getCanvasCoordinates(e);

      if (activeTool === 'text') {
        setTextInputPosition(point);
        setTextInputVisible(true);
        return;
      }

      isDrawingRef.current = true;
      startPointRef.current = point;

      if (activeTool === 'pen' || activeTool === 'eraser') {
        currentPathRef.current = [point];
      }
    },
    [isAnnotationMode, activeTool, getCanvasCoordinates]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!isAnnotationMode || !isDrawingRef.current) return;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const point = getCanvasCoordinates(e);

      redrawCanvas();

      if (
        activeTool === 'arrow' ||
        activeTool === 'rectangle' ||
        activeTool === 'ellipse'
      ) {
        if (startPointRef.current) {
          renderTempShape(
            ctx,
            activeTool,
            startPointRef.current,
            point,
            selectedColor,
            selectedLineWidth
          );
        }
      } else if (activeTool === 'pen' || activeTool === 'eraser') {
        currentPathRef.current.push(point);
        renderTempPath(
          ctx,
          activeTool,
          currentPathRef.current,
          selectedColor,
          selectedLineWidth
        );
      }
    },
    [
      isAnnotationMode,
      activeTool,
      getCanvasCoordinates,
      redrawCanvas,
      selectedColor,
      selectedLineWidth,
    ]
  );

  const handleMouseUp = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!isAnnotationMode || !isDrawingRef.current) return;

      isDrawingRef.current = false;
      const endPoint = getCanvasCoordinates(e);

      let annotation: Annotation | null = null;

      if (
        activeTool === 'arrow' ||
        activeTool === 'rectangle' ||
        activeTool === 'ellipse'
      ) {
        if (startPointRef.current) {
          const dx = Math.abs(endPoint.x - startPointRef.current.x);
          const dy = Math.abs(endPoint.y - startPointRef.current.y);
          if (dx > 2 || dy > 2) {
            annotation = {
              id: generateId(),
              tool: activeTool,
              color: selectedColor,
              lineWidth: selectedLineWidth,
              startPoint: startPointRef.current,
              endPoint,
              createdAt: Date.now(),
            };
          }
        }
      } else if (activeTool === 'pen' || activeTool === 'eraser') {
        if (currentPathRef.current.length > 1) {
          annotation = {
            id: generateId(),
            tool: activeTool,
            color: selectedColor,
            lineWidth: selectedLineWidth,
            points: [...currentPathRef.current],
            createdAt: Date.now(),
          };
        }
      }

      if (annotation) {
        historyManagerRef.current.pushAction({
          type: 'add',
          annotations: [annotation],
        });
        notifyHistoryChange();
      }

      startPointRef.current = null;
      currentPathRef.current = [];
      redrawCanvas();
    },
    [
      isAnnotationMode,
      activeTool,
      getCanvasCoordinates,
      selectedColor,
      selectedLineWidth,
      redrawCanvas,
      notifyHistoryChange,
    ]
  );

  const handleMouseLeave = useCallback(() => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    startPointRef.current = null;
    currentPathRef.current = [];
    redrawCanvas();
  }, [redrawCanvas]);

  const handleTextSubmit = useCallback(
    (text: string) => {
      if (!text.trim() || !textInputPosition) {
        setTextInputVisible(false);
        setTextInputPosition(null);
        return;
      }

      const annotation: Annotation = {
        id: generateId(),
        tool: 'text',
        color: selectedColor,
        lineWidth: selectedLineWidth,
        position: textInputPosition,
        text: text.trim(),
        fontSize: selectedFontSize,
        createdAt: Date.now(),
      };

      historyManagerRef.current.pushAction({
        type: 'add',
        annotations: [annotation],
      });
      notifyHistoryChange();
      redrawCanvas();

      setTextInputVisible(false);
      setTextInputPosition(null);
    },
    [
      textInputPosition,
      selectedColor,
      selectedLineWidth,
      selectedFontSize,
      notifyHistoryChange,
      redrawCanvas,
    ]
  );

  useImperativeHandle(
    ref,
    () => ({
      undo: () => {
        const result = historyManagerRef.current.undo();
        if (result !== null) {
          redrawCanvas();
          notifyHistoryChange();
        }
      },
      redo: () => {
        const result = historyManagerRef.current.redo();
        if (result !== null) {
          redrawCanvas();
          notifyHistoryChange();
        }
      },
      clearAll: () => {
        const currentAnnotations = historyManagerRef.current.getAnnotations();
        if (currentAnnotations.length === 0) return;
        historyManagerRef.current.pushAction({
          type: 'clear',
          annotations: currentAnnotations,
        });
        redrawCanvas();
        notifyHistoryChange();
      },
      canUndo: () => historyManagerRef.current.canUndo(),
      canRedo: () => historyManagerRef.current.canRedo(),
    }),
    [redrawCanvas, notifyHistoryChange]
  );

  useEffect(() => {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => {
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [resizeCanvas]);

  useEffect(() => {
    if (textInputVisible && textInputRef.current) {
      textInputRef.current.focus();
    }
  }, [textInputVisible]);

  const canvasStyle: React.CSSProperties = isAnnotationMode
    ? {
        cursor:
          activeTool === 'text' ? 'text' : 'crosshair',
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        zIndex: 100,
        pointerEvents: 'auto',
      }
    : {
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        zIndex: 100,
        pointerEvents: 'none',
      };

  return (
    <div
      ref={containerRef}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: isAnnotationMode ? 'auto' : 'none',
      }}
    >
      <canvas
        ref={canvasRef}
        style={canvasStyle}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
      />
      {textInputVisible && textInputPosition && (
        <input
          ref={textInputRef}
          type="text"
          placeholder="输入文字..."
          onBlur={(e) => handleTextSubmit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              handleTextSubmit(e.currentTarget.value);
            } else if (e.key === 'Escape') {
              setTextInputVisible(false);
              setTextInputPosition(null);
            }
          }}
          style={{
            position: 'absolute',
            left: textInputPosition.x,
            top: textInputPosition.y,
            zIndex: 101,
            border: `2px solid ${selectedColor}`,
            borderRadius: '4px',
            padding: '4px 8px',
            fontSize: `${selectedFontSize}px`,
            color: selectedColor,
            background: 'rgba(255, 255, 255, 0.95)',
            outline: 'none',
            minWidth: '120px',
            fontWeight: 600,
            pointerEvents: 'auto',
            boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
          }}
        />
      )}
    </div>
  );
});

export default AnnotationCanvas;

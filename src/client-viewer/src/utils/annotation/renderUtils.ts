import type {
  Annotation,
  AnnotationPoint,
  PathAnnotation,
  ShapeAnnotation,
  TextAnnotation,
} from '../../types/annotation.types';

export function renderAnnotation(
  ctx: CanvasRenderingContext2D,
  annotation: Annotation
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (annotation.tool) {
    case 'pen':
      renderPath(ctx, annotation as PathAnnotation);
      break;
    case 'eraser':
      renderEraser(ctx, annotation as PathAnnotation);
      break;
    case 'arrow':
      renderArrow(ctx, annotation as ShapeAnnotation);
      break;
    case 'rectangle':
      renderRectangle(ctx, annotation as ShapeAnnotation);
      break;
    case 'ellipse':
      renderEllipse(ctx, annotation as ShapeAnnotation);
      break;
    case 'text':
      renderText(ctx, annotation as TextAnnotation);
      break;
    default:
      break;
  }

  ctx.restore();
}

export function renderAllAnnotations(
  ctx: CanvasRenderingContext2D,
  annotations: Annotation[]
): void {
  annotations.forEach((annotation) => renderAnnotation(ctx, annotation));
}

function renderPath(
  ctx: CanvasRenderingContext2D,
  annotation: PathAnnotation
): void {
  if (annotation.points.length < 2) return;

  ctx.strokeStyle = annotation.color;
  ctx.lineWidth = annotation.lineWidth;

  ctx.beginPath();
  const [first, ...rest] = annotation.points;
  ctx.moveTo(first.x, first.y);

  for (const point of rest) {
    ctx.lineTo(point.x, point.y);
  }
  ctx.stroke();
}

function renderEraser(
  ctx: CanvasRenderingContext2D,
  annotation: PathAnnotation
): void {
  if (annotation.points.length < 2) return;

  ctx.strokeStyle = '#000000';
  ctx.globalCompositeOperation = 'destination-out';
  ctx.lineWidth = annotation.lineWidth * 2;

  ctx.beginPath();
  const [first, ...rest] = annotation.points;
  ctx.moveTo(first.x, first.y);

  for (const point of rest) {
    ctx.lineTo(point.x, point.y);
  }
  ctx.stroke();
  ctx.globalCompositeOperation = 'source-over';
}

function renderArrow(
  ctx: CanvasRenderingContext2D,
  annotation: ShapeAnnotation
): void {
  const { startPoint, endPoint, color, lineWidth } = annotation;

  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;

  const angle = Math.atan2(
    endPoint.y - startPoint.y,
    endPoint.x - startPoint.x
  );
  const headLength = Math.max(lineWidth * 3, 12);

  ctx.beginPath();
  ctx.moveTo(startPoint.x, startPoint.y);
  ctx.lineTo(endPoint.x, endPoint.y);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(endPoint.x, endPoint.y);
  ctx.lineTo(
    endPoint.x - headLength * Math.cos(angle - Math.PI / 6),
    endPoint.y - headLength * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(
    endPoint.x - headLength * Math.cos(angle + Math.PI / 6),
    endPoint.y - headLength * Math.sin(angle + Math.PI / 6)
  );
  ctx.closePath();
  ctx.fill();
}

function renderRectangle(
  ctx: CanvasRenderingContext2D,
  annotation: ShapeAnnotation
): void {
  const { startPoint, endPoint, color, lineWidth } = annotation;

  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;

  const x = Math.min(startPoint.x, endPoint.x);
  const y = Math.min(startPoint.y, endPoint.y);
  const width = Math.abs(endPoint.x - startPoint.x);
  const height = Math.abs(endPoint.y - startPoint.y);

  ctx.strokeRect(x, y, width, height);
}

function renderEllipse(
  ctx: CanvasRenderingContext2D,
  annotation: ShapeAnnotation
): void {
  const { startPoint, endPoint, color, lineWidth } = annotation;

  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;

  const centerX = (startPoint.x + endPoint.x) / 2;
  const centerY = (startPoint.y + endPoint.y) / 2;
  const radiusX = Math.abs(endPoint.x - startPoint.x) / 2;
  const radiusY = Math.abs(endPoint.y - startPoint.y) / 2;

  ctx.beginPath();
  ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function renderText(
  ctx: CanvasRenderingContext2D,
  annotation: TextAnnotation
): void {
  const { position, text, color, fontSize } = annotation;

  ctx.fillStyle = color;
  ctx.font = `600 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, sans-serif`;
  ctx.textBaseline = 'top';

  ctx.fillText(text, position.x, position.y);
}

export function renderTempShape(
  ctx: CanvasRenderingContext2D,
  tool: 'arrow' | 'rectangle' | 'ellipse',
  startPoint: AnnotationPoint,
  endPoint: AnnotationPoint,
  color: string,
  lineWidth: number
): void {
  const shapeAnnotation: ShapeAnnotation = {
    id: 'temp',
    tool,
    color,
    lineWidth,
    startPoint,
    endPoint,
    createdAt: Date.now(),
  };
  ctx.save();
  ctx.globalAlpha = 0.7;
  switch (tool) {
    case 'arrow':
      renderArrow(ctx, shapeAnnotation);
      break;
    case 'rectangle':
      renderRectangle(ctx, shapeAnnotation);
      break;
    case 'ellipse':
      renderEllipse(ctx, shapeAnnotation);
      break;
  }
  ctx.restore();
}

export function renderTempPath(
  ctx: CanvasRenderingContext2D,
  tool: 'pen' | 'eraser',
  points: AnnotationPoint[],
  color: string,
  lineWidth: number
): void {
  const pathAnnotation: PathAnnotation = {
    id: 'temp',
    tool,
    color,
    lineWidth,
    points,
    createdAt: Date.now(),
  };
  ctx.save();
  ctx.globalAlpha = 0.85;
  if (tool === 'pen') {
    renderPath(ctx, pathAnnotation);
  } else {
    renderEraser(ctx, pathAnnotation);
  }
  ctx.restore();
}

export function generateId(): string {
  return `anno_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
}

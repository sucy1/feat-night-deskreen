export type AnnotationToolType = 'arrow' | 'rectangle' | 'ellipse' | 'text' | 'pen' | 'eraser';

export interface AnnotationPoint {
  x: number;
  y: number;
}

export interface BaseAnnotation {
  id: string;
  tool: AnnotationToolType;
  color: string;
  lineWidth: number;
  createdAt: number;
}

export interface PathAnnotation extends BaseAnnotation {
  tool: 'pen' | 'eraser';
  points: AnnotationPoint[];
}

export interface ShapeAnnotation extends BaseAnnotation {
  tool: 'arrow' | 'rectangle' | 'ellipse';
  startPoint: AnnotationPoint;
  endPoint: AnnotationPoint;
}

export interface TextAnnotation extends BaseAnnotation {
  tool: 'text';
  position: AnnotationPoint;
  text: string;
  fontSize: number;
}

export type Annotation = PathAnnotation | ShapeAnnotation | TextAnnotation;

export interface AnnotationToolState {
  isAnnotationMode: boolean;
  activeTool: AnnotationToolType;
  selectedColor: string;
  selectedLineWidth: number;
  selectedFontSize: number;
}

export type HistoryActionType = 'add' | 'delete' | 'clear';

export interface HistoryEntry {
  type: HistoryActionType;
  annotations: Annotation[];
  snapshot: Annotation[];
}

export const ANNOTATION_COLORS: string[] = [
  '#FF0000',
  '#FF6B00',
  '#FFD600',
  '#00C853',
  '#00B0FF',
  '#2979FF',
  '#AA00FF',
  '#FF4081',
  '#FFFFFF',
  '#000000',
];

export const ANNOTATION_LINE_WIDTHS: number[] = [2, 4, 6, 8, 12];

export const ANNOTATION_FONT_SIZES: number[] = [14, 18, 24, 32, 48];

export const ANNOTATION_CANVAS_ID = 'annotation-canvas-id';

import { useCallback, useMemo } from 'react';
import {
  Button,
  ButtonGroup,
  Tooltip,
  Position,
  Popover,
  Divider,
  H5,
  Classes,
} from '@blueprintjs/core';
import { useTranslation } from 'react-i18next';
import { Col, Row } from 'react-flexbox-grid';
import {
  type AnnotationToolType,
  ANNOTATION_COLORS,
  ANNOTATION_LINE_WIDTHS,
  ANNOTATION_FONT_SIZES,
} from '../../types/annotation.types';

interface ToolButtonConfig {
  tool: AnnotationToolType;
  icon: string;
  labelKey: string;
}

const TOOL_BUTTONS: ToolButtonConfig[] = [
  { tool: 'pen', icon: 'draw', labelKey: 'Pen' },
  { tool: 'arrow', icon: 'chevron-right', labelKey: 'Arrow' },
  { tool: 'rectangle', icon: 'square', labelKey: 'Rectangle' },
  { tool: 'ellipse', icon: 'full-circle', labelKey: 'Ellipse' },
  { tool: 'text', icon: 'text-highlight', labelKey: 'Text' },
  { tool: 'eraser', icon: 'eraser', labelKey: 'Eraser' },
];

interface AnnotationToolbarProps {
  isAnnotationMode: boolean;
  setIsAnnotationMode: (enabled: boolean) => void;
  activeTool: AnnotationToolType;
  setActiveTool: (tool: AnnotationToolType) => void;
  selectedColor: string;
  setSelectedColor: (color: string) => void;
  selectedLineWidth: number;
  setSelectedLineWidth: (width: number) => void;
  selectedFontSize: number;
  setSelectedFontSize: (size: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  onClearAll: () => void;
  canUndo: boolean;
  canRedo: boolean;
  annotationCount: number;
}

function AnnotationToolbar(props: AnnotationToolbarProps) {
  const { t } = useTranslation();
  const {
    isAnnotationMode,
    setIsAnnotationMode,
    activeTool,
    setActiveTool,
    selectedColor,
    setSelectedColor,
    selectedLineWidth,
    setSelectedLineWidth,
    selectedFontSize,
    setSelectedFontSize,
    onUndo,
    onRedo,
    onClearAll,
    canUndo,
    canRedo,
    annotationCount,
  } = props;

  const handleToggleAnnotationMode = useCallback(() => {
    setIsAnnotationMode(!isAnnotationMode);
  }, [isAnnotationMode, setIsAnnotationMode]);

  const handleToolSelect = useCallback(
    (tool: AnnotationToolType) => {
      setActiveTool(tool);
    },
    [setActiveTool]
  );

  const colorPickerContent = useMemo(
    () => (
      <div style={{ padding: '12px', minWidth: '220px' }}>
        <H5 style={{ margin: '0 0 8px 0' }}>{t('Annotation Color')}</H5>
        <Divider />
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, 1fr)',
            gap: '8px',
            padding: '12px 0',
          }}
        >
          {ANNOTATION_COLORS.map((color) => (
            <Tooltip
              key={color}
              content={color}
              position={Position.TOP}
            >
              <button
                onClick={() => setSelectedColor(color)}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  border:
                    selectedColor === color
                      ? '3px solid #137CBD'
                      : '2px solid rgba(16, 22, 26, 0.2)',
                  background: color,
                  cursor: 'pointer',
                  padding: 0,
                  transition: 'all 0.15s ease',
                  boxShadow:
                    selectedColor === color
                      ? '0 0 0 2px rgba(19, 124, 189, 0.3)'
                      : 'none',
                }}
              />
            </Tooltip>
          ))}
        </div>
      </div>
    ),
    [t, selectedColor, setSelectedColor]
  );

  const lineWidthPickerContent = useMemo(
    () => (
      <div style={{ padding: '12px', minWidth: '200px' }}>
        <H5 style={{ margin: '0 0 8px 0' }}>{t('Line Width')}</H5>
        <Divider />
        <div style={{ padding: '12px 0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {ANNOTATION_LINE_WIDTHS.map((width) => (
            <button
              key={width}
              onClick={() => setSelectedLineWidth(width)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                borderRadius: '6px',
                border:
                  selectedLineWidth === width
                    ? '2px solid #137CBD'
                    : '2px solid transparent',
                background:
                  selectedLineWidth === width
                    ? 'rgba(19, 124, 189, 0.1)'
                    : 'transparent',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <span
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ fontWeight: 500 }}>{width}px</span>
                <div
                  style={{
                    width: '60px',
                    height: `${width}px`,
                    background: selectedColor,
                    borderRadius: `${width / 2}px`,
                  }}
                />
              </span>
            </button>
          ))}
        </div>
      </div>
    ),
    [t, selectedLineWidth, setSelectedLineWidth, selectedColor]
  );

  const fontSizePickerContent = useMemo(
    () => (
      <div style={{ padding: '12px', minWidth: '180px' }}>
        <H5 style={{ margin: '0 0 8px 0' }}>{t('Font Size')}</H5>
        <Divider />
        <div
          style={{
            padding: '12px 0',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          {ANNOTATION_FONT_SIZES.map((size) => (
            <button
              key={size}
              onClick={() => setSelectedFontSize(size)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                borderRadius: '6px',
                border:
                  selectedFontSize === size
                    ? '2px solid #137CBD'
                    : '2px solid transparent',
                background:
                  selectedFontSize === size
                    ? 'rgba(19, 124, 189, 0.1)'
                    : 'transparent',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                color: selectedColor,
              }}
            >
              <span style={{ fontSize: `${size}px`, fontWeight: 600 }}>
                Aa {size}px
              </span>
            </button>
          ))}
        </div>
      </div>
    ),
    [t, selectedFontSize, setSelectedFontSize, selectedColor]
  );

  if (!isAnnotationMode) {
    return (
      <Row center="xs" style={{ marginTop: '12px' }}>
        <Col xs={12}>
          <Tooltip
            content={t('Click to Enable Annotation Mode')}
            position={Position.BOTTOM}
          >
            <Button
              intent="success"
              icon="highlight"
              onClick={handleToggleAnnotationMode}
              style={{
                borderRadius: '20px',
                height: '36px',
                fontWeight: 600,
              }}
            >
              {t('Enable Annotations')}
              {/* {t('Enable Annotations')} */}
            </Button>
          </Tooltip>
        </Col>
      </Row>
    );
  }

  return (
    <Row center="xs" style={{ marginTop: '12px' }}>
      <Col xs={12}>
        <div
          style={{
            display: 'inline-flex',
            flexDirection: 'row',
            alignItems: 'center',
            gap: '4px',
            padding: '6px 10px',
            background: 'linear-gradient(135deg, #1E3A5F 0%, #137CBD 100%)',
            borderRadius: '28px',
            boxShadow:
              '0 4px 16px rgba(19, 124, 189, 0.4)',
          }}
        >
          <ButtonGroup>
            <Tooltip
              content={t('Annotation Mode Active')}
              position={Position.BOTTOM}
            >
              <Button
                intent="success"
                icon="highlight"
                onClick={handleToggleAnnotationMode}
                minimal
                style={{ color: 'white', fontWeight: 600 }}
              >
                {t('Annotating')}
              </Button>
            </Tooltip>
          </ButtonGroup>

          <div
            style={{
              width: '1px',
              height: '24px',
              background: 'rgba(255, 255, 255, 0.3)',
              margin: '0 4px',
            }}
          />

          <ButtonGroup style={{ borderRadius: '20px' }}>
            {TOOL_BUTTONS.map(({ tool, icon, labelKey }) => (
              <Tooltip
                key={tool}
                content={t(labelKey)}
                position={Position.BOTTOM}
              >
                <Button
                    minimal
                    icon={icon as any}
                    active={activeTool === tool}
                    onClick={() => handleToolSelect(tool)}
                    style={{
                      color: 'white',
                      background:
                        activeTool === tool
                          ? 'rgba(255, 255, 255, 0.25)'
                          : 'transparent',
                      borderRadius: '12px',
                      minWidth: '40px',
                    }}
                  />
              </Tooltip>
            ))}
          </ButtonGroup>

          <div
            style={{
              width: '1px',
              height: '24px',
              background: 'rgba(255, 255, 255, 0.3)',
              margin: '0 4px',
            }}
          />

          <Popover
            content={colorPickerContent}
            position={Position.BOTTOM}
            popoverClassName={Classes.POPOVER_CONTENT_SIZING}
          >
            <Tooltip
              content={t('Select Annotation Color')}
              position={Position.BOTTOM}
            >
              <Button
                minimal
                style={{
                  borderRadius: '20px',
                  minWidth: '44px',
                  padding: '0 10px',
                }}
              >
                <div
                  style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    background: selectedColor,
                    border: '2px solid rgba(255, 255, 255, 0.9)',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
                  }}
                />
              </Button>
            </Tooltip>
          </Popover>

          <Popover
            content={lineWidthPickerContent}
            position={Position.BOTTOM}
            popoverClassName={Classes.POPOVER_CONTENT_SIZING}
          >
            <Tooltip
              content={t('Select Line Width')}
              position={Position.BOTTOM}
            >
              <Button
                minimal
                icon="minus"
                text={`${selectedLineWidth}px`}
                style={{
                  color: 'white',
                  borderRadius: '20px',
                  fontWeight: 600,
                }}
              />
            </Tooltip>
          </Popover>

          {activeTool === 'text' && (
            <Popover
              content={fontSizePickerContent}
              position={Position.BOTTOM}
              popoverClassName={Classes.POPOVER_CONTENT_SIZING}
            >
              <Tooltip
                content={t('Select Font Size')}
                position={Position.BOTTOM}
              >
                <Button
                  minimal
                  icon="text-highlight"
                  text={`${selectedFontSize}px`}
                  style={{
                    color: 'white',
                    borderRadius: '20px',
                    fontWeight: 600,
                  }}
                />
              </Tooltip>
            </Popover>
          )}

          <div
            style={{
              width: '1px',
              height: '24px',
              background: 'rgba(255, 255, 255, 0.3)',
              margin: '0 4px',
            }}
          />

          <ButtonGroup style={{ borderRadius: '20px' }}>
            <Tooltip
              content={t('Undo (Ctrl+Z)')}
              position={Position.BOTTOM}
            >
              <Button
                minimal
                icon="undo"
                onClick={onUndo}
                disabled={!canUndo}
                style={{
                  color: 'white',
                  borderRadius: '12px',
                }}
              />
            </Tooltip>

            <Tooltip
              content={t('Redo (Ctrl+Y)')}
              position={Position.BOTTOM}
            >
              <Button
                minimal
                icon="redo"
                onClick={onRedo}
                disabled={!canRedo}
                style={{
                  color: 'white',
                  borderRadius: '12px',
                }}
              />
            </Tooltip>
          </ButtonGroup>

          <Tooltip
            content={t('Clear All Annotations')}
            position={Position.BOTTOM}
          >
            <Button
              minimal
              icon="trash"
              onClick={onClearAll}
              disabled={annotationCount === 0}
              intent={annotationCount > 0 ? 'danger' : 'none'}
              style={{
                color: annotationCount > 0 ? '#FF6B6B' : 'rgba(255,255,255,0.6)',
                borderRadius: '20px',
              }}
            />
          </Tooltip>

          {annotationCount > 0 && (
            <span
              style={{
                color: 'white',
                fontSize: '12px',
                padding: '2px 8px',
                background: 'rgba(255,255,255,0.2)',
                borderRadius: '10px',
                fontWeight: 600,
              }}
            >
              {annotationCount}
            </span>
          )}
        </div>
      </Col>
    </Row>
  );
}

export default AnnotationToolbar;

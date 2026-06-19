import React, { useEffect, useState, useCallback } from 'react';
import {
	Alignment,
	Button,
	ButtonGroup,
	Card,
	H5,
	Switch,
	Divider,
	Text,
	Icon,
	Tooltip,
	Position,
	Popover,
	Classes,
	H3,
} from '@blueprintjs/core';
import screenfull from 'screenfull';
import { useTranslation } from 'react-i18next';
import FullScreenEnter from '../../images/fullscreen_24px.svg';
import FullScreenExit from '../../images/fullscreen_exit-24px.svg';
import { Col, Row } from 'react-flexbox-grid';
import {
	VideoQuality,
	type VideoQualityType,
} from '../../features/VideoAutoQualityOptimizer/VideoQualityEnum';
import { handlePlayerToggleFullscreen } from './handlePlayerToggleFullscreen';
import initScreenfullOnChange from './initScreenfullOnChange';
import { ScreenSharingSource } from '../../features/PeerConnection/ScreenSharingSourceEnum';
import {
	trackAnalyticsEvent,
	setConsentStatus,
	updateAnalyticsConsent,
} from '../../utils/analytics';
import PrivacyControlDialog from '../PrivacyControlDialog';
import {
	ANNOTATION_COLORS,
	ANNOTATION_LINE_WIDTHS,
	type AnnotationToolType,
} from '../../types/annotation.types';
import './index.css';

const videoQualityButtonStyle: React.CSSProperties = {
	width: '100%',
	display: 'flex',
	justifyContent: 'center',
	alignItems: 'center',
	textAlign: 'center',
};

interface PlayerControlPanelProps {
	onSwitchChangedCallback: (isEnabled: boolean) => void;
	isPlaying: boolean;
	isDefaultPlayerTurnedOn: boolean;
	handleClickFullscreen: () => 'entered' | 'exited' | 'failed';
	handleClickPlayPause: () => void;
	setVideoQuality: (q: VideoQualityType) => void;
	selectedVideoQuality: VideoQualityType;
	screenSharingSourceType: ScreenSharingSourceType;
	isAnnotationMode: boolean;
	setIsAnnotationMode: (enabled: boolean) => void;
	activeAnnotationTool: AnnotationToolType;
	setActiveAnnotationTool: (tool: AnnotationToolType) => void;
	annotationColor: string;
	setAnnotationColor: (color: string) => void;
	annotationLineWidth: number;
	setAnnotationLineWidth: (width: number) => void;
	annotationFontSize: number;
	setAnnotationFontSize: (size: number) => void;
	handleUndo: () => void;
	handleRedo: () => void;
	handleClearAnnotations: () => void;
	canUndo: boolean;
	canRedo: boolean;
	annotationCount: number;
	// toaster: undefined | HTMLDivElement;
}

function PlayerControlPanel(props: PlayerControlPanelProps) {
	const { t } = useTranslation();
	const {
		onSwitchChangedCallback,
		isPlaying,
		isDefaultPlayerTurnedOn,
		handleClickPlayPause,
		handleClickFullscreen,
		selectedVideoQuality,
		setVideoQuality,
		screenSharingSourceType,
		isAnnotationMode,
		setIsAnnotationMode,
		activeAnnotationTool,
		setActiveAnnotationTool,
		annotationColor,
		setAnnotationColor,
		annotationLineWidth,
		setAnnotationLineWidth,
		annotationFontSize,
		setAnnotationFontSize,
		handleUndo,
		handleRedo,
		handleClearAnnotations,
		canUndo,
		canRedo,
		annotationCount,
	} = props;

	const isFullScreenAPIAvailable = screenfull.isEnabled;

	const [isFullScreenOn, setIsFullScreenOn] = useState(false);
	const [isPrivacyDialogOpen, setIsPrivacyDialogOpen] = useState(false);

	useEffect(() => {
		const cleanup = initScreenfullOnChange(setIsFullScreenOn);
		return cleanup;
	}, []);

	const handleClickFullscreenWhenDefaultPlayerIsOn = useCallback(() => {
		const result = handlePlayerToggleFullscreen();
		if (result === 'failed') {
			console.warn('Unable to toggle fullscreen');
			return result;
		}
		setIsFullScreenOn(result === 'entered');
		return result;
	}, [setIsFullScreenOn]);

	const handleLogoClick = useCallback(() => {
		trackAnalyticsEvent('logo_clicked', {
			destination: 'https://deskreen.com',
		});
		window.open('https://deskreen.com', '_blank');
	}, []);

	const handleContributeClick = useCallback(() => {
		trackAnalyticsEvent('contribute_clicked', {
			destination: 'https://deskreen.com/download',
		});
		window.open('https://deskreen.com/download', '_blank');
	}, []);

	const handlePlayPauseClick = useCallback(() => {
		const nextAction = isPlaying ? 'pause' : 'play';
		trackAnalyticsEvent(
			nextAction === 'play' ? 'play_button_clicked' : 'pause_button_clicked',
			{
				target_state: nextAction === 'play' ? 'playing' : 'paused',
			},
		);
		handleClickPlayPause();
	}, [handleClickPlayPause, isPlaying]);

	const handleVideoQualitySelect = useCallback(
		(quality: VideoQualityType) => {
			if (selectedVideoQuality !== quality) {
				trackAnalyticsEvent('video_quality_selected', {
					quality,
				});
			}
			setVideoQuality(quality);
		},
		[selectedVideoQuality, setVideoQuality],
	);

	const handleDefaultPlayerToggle = useCallback(() => {
		const nextState = !isDefaultPlayerTurnedOn;
		trackAnalyticsEvent('default_player_toggled', {
			state: nextState ? 'on' : 'off',
		});
		onSwitchChangedCallback(nextState);
	}, [isDefaultPlayerTurnedOn, onSwitchChangedCallback]);

	const handleFullscreenClick = useCallback(() => {
		const result = isDefaultPlayerTurnedOn
			? handleClickFullscreenWhenDefaultPlayerIsOn()
			: handleClickFullscreen();
		if (result === 'failed') {
			trackAnalyticsEvent('fullscreen_toggle_failed', {
				player_mode: isDefaultPlayerTurnedOn ? 'default' : 'custom',
			});
			return;
		}
		trackAnalyticsEvent('fullscreen_toggled', {
			state: result === 'entered' ? 'on' : 'off',
			player_mode: isDefaultPlayerTurnedOn ? 'default' : 'custom',
		});
	}, [
		handleClickFullscreen,
		handleClickFullscreenWhenDefaultPlayerIsOn,
		isDefaultPlayerTurnedOn,
	]);

	const handlePrivacyControlClick = useCallback(() => {
		setIsPrivacyDialogOpen(true);
	}, []);

	const handlePrivacyDialogClose = useCallback(() => {
		setIsPrivacyDialogOpen(false);
	}, []);

	const handlePrivacyAccept = useCallback(() => {
		setConsentStatus('accepted');
		updateAnalyticsConsent('accepted');
		setIsPrivacyDialogOpen(false);
	}, []);

	const handlePrivacyOptOut = useCallback(() => {
		setConsentStatus('opted-out');
		updateAnalyticsConsent('opted-out');
		setIsPrivacyDialogOpen(false);
	}, []);

	const handleAnnotationModeToggle = useCallback(() => {
		const nextState = !isAnnotationMode;
		trackAnalyticsEvent('annotation_mode_toggled', {
			state: nextState ? 'on' : 'off',
		});
		setIsAnnotationMode(nextState);
	}, [isAnnotationMode, setIsAnnotationMode]);

	const handleAnnotationColorSelect = useCallback(
		(color: string) => {
			if (annotationColor !== color) {
				trackAnalyticsEvent('annotation_color_selected', {
					color,
				});
			}
			setAnnotationColor(color);
		},
		[annotationColor, setAnnotationColor]
	);

	const handleAnnotationLineWidthSelect = useCallback(
		(width: number) => {
			if (annotationLineWidth !== width) {
				trackAnalyticsEvent('annotation_line_width_selected', {
					width,
				});
			}
			setAnnotationLineWidth(width);
		},
		[annotationLineWidth, setAnnotationLineWidth]
	);

	const handleUndoClick = useCallback(() => {
		trackAnalyticsEvent('annotation_undo_clicked');
		handleUndo();
	}, [handleUndo]);

	const handleRedoClick = useCallback(() => {
		trackAnalyticsEvent('annotation_redo_clicked');
		handleRedo();
	}, [handleRedo]);

	const handleClearAnnotationsClick = useCallback(() => {
		trackAnalyticsEvent('annotation_clear_all_clicked');
		handleClearAnnotations();
	}, [handleClearAnnotations]);

	const handleAnnotationToolSelect = useCallback(
		(tool: AnnotationToolType) => {
			if (activeAnnotationTool !== tool) {
				trackAnalyticsEvent('annotation_tool_selected', {
					tool,
				});
			}
			setActiveAnnotationTool(tool);
		},
		[activeAnnotationTool, setActiveAnnotationTool]
	);

	const ANNOTATION_TOOLS: { tool: AnnotationToolType; icon: string; label: string }[] = [
		{ tool: 'pen', icon: 'draw', label: 'Pen' },
		{ tool: 'arrow', icon: 'chevron-right', label: 'Arrow' },
		{ tool: 'rectangle', icon: 'square', label: 'Rectangle' },
		{ tool: 'ellipse', icon: 'full-circle', label: 'Ellipse' },
		{ tool: 'text', icon: 'text-highlight', label: 'Text' },
		{ tool: 'eraser', icon: 'eraser', label: 'Eraser' },
	];

	return (
		<>
			<PrivacyControlDialog
				isOpen={isPrivacyDialogOpen}
				onClose={handlePrivacyDialogClose}
				onAccept={handlePrivacyAccept}
				onOptOut={handlePrivacyOptOut}
			/>
			<Card elevation={4}>
				<Row between="xs" middle="xs">
					<Col xs={12} md={3}>
						<Row middle="xs" start="xs">
							<Col xs>
								<Tooltip
									content={t('Click to visit our website')}
									position={Position.BOTTOM}
								>
									<Button minimal onClick={handleLogoClick}>
										<Row middle="xs">
											<img
												src="/img/logo512.png"
												alt="logo"
												style={{ height: '72px', marginRight: '12px' }}
											/>
											<H3 style={{ margin: 0 }}>Deskreen CE Viewer</H3>
										</Row>
									</Button>
								</Tooltip>
							</Col>
							<Col xs>
								<Tooltip
									content={t('get-deskreen-pro-tooltip')}
									position={Position.BOTTOM}
								>
									<Button
										style={{
											borderRadius: '100px',
											marginLeft: '8px',
											padding: '8px 18px',
											minHeight: '36px',
											background:
												'linear-gradient(135deg, hsl(258, 90%, 66%) 0%, hsl(210, 96%, 62%) 30%, hsl(192, 94%, 44%) 70%, hsl(28, 96%, 58%) 100%)',
											border: 'none',
											boxShadow:
												'0 4px 12px rgba(102, 51, 204, 0.4), 0 2px 4px rgba(102, 51, 204, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
											transition: 'all 0.2s ease',
										}}
										onClick={handleContributeClick}
										onMouseEnter={(e) => {
											e.currentTarget.style.transform = 'translateY(-1px)';
											e.currentTarget.style.boxShadow =
												'0 6px 16px rgba(102, 51, 204, 0.5), 0 3px 6px rgba(102, 51, 204, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.3)';
										}}
										onMouseLeave={(e) => {
											e.currentTarget.style.transform = 'translateY(0)';
											e.currentTarget.style.boxShadow =
												'0 4px 12px rgba(102, 51, 204, 0.4), 0 2px 4px rgba(102, 51, 204, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.2)';
										}}
									>
										<div
											style={{
												display: 'flex',
												alignItems: 'center',
												gap: '8px',
											}}
										>
											<Icon
												icon="clean"
												size={20}
												color="#D4AF37"
												style={{
													flexShrink: 0,
													filter:
														'brightness(1.1) drop-shadow(0 1px 2px rgba(0, 0, 0, 0.2))',
												}}
											/>
											<Text
												style={{
													lineHeight: '1',
													whiteSpace: 'nowrap',
													fontSize: '14px',
													fontWeight: '600',
													color: '#ffffff',
													textShadow: '0 1px 2px rgba(0, 0, 0, 0.2)',
												}}
											>
												{t('get-deskreen-pro')}
											</Text>
										</div>
									</Button>
								</Tooltip>
							</Col>
						</Row>
					</Col>
					<Col xs={12} md={5}>
						<Row center="xs" style={{ height: '42px' }}>
							<ButtonGroup
								style={{
									borderRadius: '20px',
									backgroundColor: '#137CBD',
									height: '42px',
								}}
							>
								<Tooltip content={isPlaying ? t('Click to Pause Video') : t('Click to Play Video')} position={Position.BOTTOM}>
									<Button
										minimal
										onClick={handlePlayPauseClick}
										style={{
											color: 'white',
											backgroundColor: !isPlaying ? 'rgba(255, 255, 255, 0.2)' : 'transparent',
											boxShadow: !isPlaying ? '0 0 20px rgba(19, 124, 189, 0.8), 0 0 40px rgba(19, 124, 189, 0.6)' : 'none',
											transition: 'all 0.3s ease-in-out',
											border: 'none',
											outline: 'none',
											boxSizing: 'border-box',
											padding: '0 20px',
											borderRadius: '20px 0 0 20px',
											width: '120px',
											minWidth: '120px',
											maxWidth: '120px',
										}}
										className={!isPlaying ? 'play-pause-button play-pause-button-glow' : 'play-pause-button'}
									>
										<span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
											<Icon icon={isPlaying ? 'pause' : 'play'} color="white" />
											<Text className="bp3-text-large play-pause-text" style={{ color: 'white' }}>
												{isPlaying ? t('Pause') : t('Play')}
											</Text>
										</span>
									</Button>
								</Tooltip>
								<Popover
									content={
										<>
											<H5>{`${t('Video Settings')}:`}</H5>
											<Divider />
											<Row
												style={{
													justifyContent: 'center',
												}}
											>
												<Tooltip
													content={t('flip-the-screen-is-pro-version-only')}
													position={Position.TOP}
												>
													<span
														style={{
															display: 'block',
															width: '100%',
															textAlign: 'center',
														}}
													>
														<Button
															icon="key-tab"
															minimal
															style={videoQualityButtonStyle}
															disabled={true}
														>
															{t('Flip')}
														</Button>
													</span>
												</Tooltip>
											</Row>
											<Divider />
											{Object.values(VideoQuality).map(
												(q: VideoQualityType) => {
													return (
														<Row key={q}>
															<Button
																minimal
																active={selectedVideoQuality === q}
																style={videoQualityButtonStyle}
																disabled={
																	screenSharingSourceType ===
																	ScreenSharingSource.WINDOW
																}
																onClick={() => {
																	handleVideoQualitySelect(q);
																	// toaster?.show({
																	//   icon: 'clean',
																	//   intent: Intent.PRIMARY,
																	//   message: `${t(
																	//     'Video quality has been changed to'
																	//   )} ${q}`,
																	// });
																}}
															>
																{q}
															</Button>
														</Row>
													);
												},
											)}
										</>
									}
									position={Position.BOTTOM}
									popoverClassName={Classes.POPOVER_CONTENT_SIZING}
								>
									<Tooltip
										content={t('Click to Open Video Settings')}
										position={Position.BOTTOM}
									>
										<Button
											minimal
											style={{
												color: 'white',
												outline: 'none',
												boxShadow: 'none',
												borderRadius: '0',
												padding: '0 20px',
											}}
											className="settings-button-separator"
										>
											<Icon icon="cog" color="white" />
										</Button>
									</Tooltip>
								</Popover>
								<Tooltip
									content={t('Click to Enter Full Screen Mode')}
									position={Position.BOTTOM}
								>
									<Button
										minimal
										onClick={handleFullscreenClick}
										style={{
											color: 'white',
											border: 'none',
											outline: 'none',
											boxShadow: 'none',
											borderRadius: '0 20px 20px 0',
											padding: '0 20px',
										}}
									>
										<img
											src={isFullScreenOn ? FullScreenExit : FullScreenEnter}
											width={16}
											height={16}
											style={{
												transform: 'scale(1.5) translateY(1px)',
												filter:
													'invert(100%) sepia(100%) saturate(0%) hue-rotate(127deg) brightness(107%) contrast(102%)',
											}}
											alt="fullscreen-toggle"
										/>
									</Button>
								</Tooltip>
							</ButtonGroup>
						</Row>
						{isAnnotationMode && (
							<Row center="xs" style={{ marginTop: '8px' }}>
								<div
									style={{
										display: 'flex',
										flexDirection: 'column',
										alignItems: 'center',
										gap: '8px',
									}}
								>
									<ButtonGroup
										style={{
											borderRadius: '18px',
											backgroundColor: '#2D8F4A',
											height: '36px',
										}}
									>
										<Tooltip content={t('Toggle Annotation Mode')} position={Position.BOTTOM}>
											<Button
												minimal
												active={isAnnotationMode}
												onClick={handleAnnotationModeToggle}
												style={{
													color: 'white',
													borderRadius: '18px 0 0 18px',
													padding: '0 14px',
													fontWeight: 600,
												}}
											>
												<Icon icon="highlight" color="white" />
												&nbsp;{t('Annotate')}
											</Button>
										</Tooltip>
										<div
											style={{
												width: '1px',
												height: '24px',
												alignSelf: 'center',
												background: 'rgba(255, 255, 255, 0.3)',
												margin: '0 2px',
											}}
										/>
										{ANNOTATION_TOOLS.map(({ tool, icon, label }) => (
											<Tooltip key={tool} content={t(label)} position={Position.BOTTOM}>
												<Button
													minimal
													icon={icon as any}
													active={activeAnnotationTool === tool}
													onClick={() => handleAnnotationToolSelect(tool)}
													style={{
														color: 'white',
														borderRadius: '8px',
														minWidth: '40px',
														margin: '0 2px',
														background:
															activeAnnotationTool === tool
																? 'rgba(255, 255, 255, 0.25)'
																: 'transparent',
													}}
												/>
											</Tooltip>
										))}
										<div
											style={{
												width: '1px',
												height: '24px',
												alignSelf: 'center',
												background: 'rgba(255, 255, 255, 0.3)',
												margin: '0 2px',
											}}
										/>
										<Tooltip content={t('Undo')} position={Position.BOTTOM}>
											<Button
												minimal
												icon="undo"
												onClick={handleUndoClick}
												disabled={!canUndo}
												style={{
													color: 'white',
													borderRadius: '8px',
													margin: '0 2px',
												}}
											/>
										</Tooltip>
										<Tooltip content={t('Redo')} position={Position.BOTTOM}>
											<Button
												minimal
												icon="redo"
												onClick={handleRedoClick}
												disabled={!canRedo}
												style={{
													color: 'white',
													borderRadius: '8px',
													margin: '0 2px',
												}}
											/>
										</Tooltip>
										<Popover
											content={
												<div style={{ padding: '12px', minWidth: '200px' }}>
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
															<Tooltip key={color} content={color} position={Position.TOP}>
																<button
																	onClick={() => handleAnnotationColorSelect(color)}
																	style={{
																		width: '28px',
																		height: '28px',
																		borderRadius: '50%',
																		border:
																			annotationColor === color
																				? '3px solid #137CBD'
																				: '2px solid rgba(16, 22, 26, 0.2)',
																		background: color,
																		cursor: 'pointer',
																		padding: 0,
																		transition: 'all 0.15s ease',
																		boxShadow:
																			annotationColor === color
																				? '0 0 0 2px rgba(19, 124, 189, 0.3)'
																				: 'none',
																	}}
																/>
															</Tooltip>
														))}
													</div>
												</div>
											}
											position={Position.BOTTOM}
											popoverClassName={Classes.POPOVER_CONTENT_SIZING}
										>
											<Tooltip content={t('Annotation Color')} position={Position.BOTTOM}>
												<Button
													minimal
													style={{
														color: 'white',
														borderRadius: '8px',
														margin: '0 2px',
														minWidth: '44px',
													}}
												>
													<div
														style={{
															width: '18px',
															height: '18px',
															borderRadius: '50%',
															background: annotationColor,
															border: '2px solid rgba(255, 255, 255, 0.9)',
															boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
														}}
													/>
												</Button>
											</Tooltip>
										</Popover>
										<Popover
											content={
												<div style={{ padding: '12px', minWidth: '180px' }}>
													<H5 style={{ margin: '0 0 8px 0' }}>{t('Line Width')}</H5>
													<Divider />
													<div
														style={{
															padding: '12px 0',
															display: 'flex',
															flexDirection: 'column',
															gap: '6px',
														}}
													>
														{ANNOTATION_LINE_WIDTHS.map((width) => (
															<button
																key={width}
																onClick={() => handleAnnotationLineWidthSelect(width)}
																style={{
																	display: 'flex',
																	alignItems: 'center',
																	justifyContent: 'space-between',
																	padding: '6px 12px',
																	borderRadius: '6px',
																	border:
																		annotationLineWidth === width
																			? '2px solid #137CBD'
																			: '2px solid transparent',
																	background:
																		annotationLineWidth === width
																			? 'rgba(19, 124, 189, 0.1)'
																			: 'transparent',
																	cursor: 'pointer',
																	transition: 'all 0.15s ease',
																}}
															>
																<span style={{ fontWeight: 500 }}>{width}px</span>
																<div
																	style={{
																		width: '50px',
																		height: `${width}px`,
																		background: annotationColor,
																		borderRadius: `${width / 2}px`,
																	}}
																/>
															</button>
														))}
													</div>
												</div>
											}
											position={Position.BOTTOM}
											popoverClassName={Classes.POPOVER_CONTENT_SIZING}
										>
											<Tooltip content={t('Line Width')} position={Position.BOTTOM}>
												<Button
													minimal
													icon="minus"
													text={`${annotationLineWidth}px`}
													style={{
														color: 'white',
														borderRadius: '8px',
														margin: '0 2px',
														fontWeight: 600,
													}}
												/>
											</Tooltip>
										</Popover>
										{activeAnnotationTool === 'text' && (
											<Popover
												content={
													<div style={{ padding: '12px', minWidth: '160px' }}>
														<H5 style={{ margin: '0 0 8px 0' }}>{t('Font Size')}</H5>
														<Divider />
														<div
															style={{
																padding: '12px 0',
																display: 'flex',
																flexDirection: 'column',
																gap: '6px',
															}}
														>
															{[14, 18, 24, 32, 48].map((size) => (
																<button
																	key={size}
																	onClick={() => setAnnotationFontSize(size)}
																	style={{
																		display: 'flex',
																		alignItems: 'center',
																		justifyContent: 'space-between',
																		padding: '6px 12px',
																		borderRadius: '6px',
																		border:
																			annotationFontSize === size
																				? '2px solid #137CBD'
																				: '2px solid transparent',
																		background:
																			annotationFontSize === size
																				? 'rgba(19, 124, 189, 0.1)'
																				: 'transparent',
																		cursor: 'pointer',
																		transition: 'all 0.15s ease',
																		color: annotationColor,
																	}}
																>
																	<span style={{ fontSize: `${size}px`, fontWeight: 600 }}>
																		Aa {size}px
																	</span>
																</button>
															))}
														</div>
													</div>
												}
												position={Position.BOTTOM}
												popoverClassName={Classes.POPOVER_CONTENT_SIZING}
											>
												<Tooltip content={t('Font Size')} position={Position.BOTTOM}>
													<Button
														minimal
														icon="text-highlight"
														text={`${annotationFontSize}px`}
														style={{
															color: 'white',
															borderRadius: '8px',
															margin: '0 2px',
															fontWeight: 600,
														}}
													/>
												</Tooltip>
											</Popover>
										)}
										<Tooltip content={t('Clear All Annotations')} position={Position.BOTTOM}>
											<Button
												minimal
												icon="trash"
												onClick={handleClearAnnotationsClick}
												disabled={annotationCount === 0}
												style={{
													color: annotationCount > 0 ? '#FF6B6B' : 'rgba(255,255,255,0.6)',
													borderRadius: '0 18px 18px 0',
													margin: '0 2px',
												}}
											/>
										</Tooltip>
										{annotationCount > 0 && (
											<span
												style={{
													position: 'absolute',
													top: '-6px',
													right: '-6px',
													background: '#FF6B6B',
													color: 'white',
													fontSize: '11px',
													fontWeight: 700,
													padding: '2px 6px',
													borderRadius: '10px',
													minWidth: '18px',
													textAlign: 'center',
												}}
											>
												{annotationCount}
											</span>
										)}
									</ButtonGroup>
								</div>
							</Row>
						)}
						{!isAnnotationMode && (
							<Row center="xs" style={{ marginTop: '8px', height: '36px' }}>
								<Tooltip content={t('Enable Annotation Mode')} position={Position.BOTTOM}>
									<Button
										intent="success"
										icon="highlight"
										onClick={handleAnnotationModeToggle}
										style={{
											borderRadius: '18px',
											height: '36px',
											fontWeight: 600,
										}}
									>
										{t('Enable Annotations')}
									</Button>
								</Tooltip>
							</Row>
						)}
					</Col>
					<Col xs={12} md={3}>
						<Row end="xs">
							<Col xs={12}>
								<Switch
									onChange={handleDefaultPlayerToggle}
									innerLabel={isDefaultPlayerTurnedOn ? t('ON') : t('OFF')}
									inline
									label={t('Default Video Player')}
									alignIndicator={Alignment.RIGHT}
									checked={isDefaultPlayerTurnedOn}
									disabled={!isFullScreenAPIAvailable}
									style={{
										marginBottom: '12px',
									}}
								/>
								<Button
									minimal
									icon="shield"
									onClick={handlePrivacyControlClick}
									style={{
										width: 'fit-content',
										marginLeft: 'auto',
										color: '#5C7080',
									}}
								>
									{t('Privacy Settings')}
								</Button>
							</Col>
						</Row>
					</Col>
				</Row>
			</Card>
		</>
	);
}

export default PlayerControlPanel;

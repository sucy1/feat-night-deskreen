import { useEffect, useRef, useCallback, useState } from 'react';
import { OverlayToaster, Position } from '@blueprintjs/core';
import { useTranslation } from 'react-i18next';
import VideoJSPlayer from '../../components/VideoJSPlayer';
import PlayerControlPanel from '../../components/PlayerControlPanel';
import AnnotationCanvas, {
  type AnnotationCanvasHandle,
} from '../../components/AnnotationCanvas';
import AnnotationToolbar from '../../components/AnnotationToolbar';
import {
  COMPARISON_CANVAS_ID,
  PLAYER_WRAPPER_ID,
} from '../../constants/appConstants';
import { type VideoQualityType } from '../../features/VideoAutoQualityOptimizer/VideoQualityEnum';
import { togglePlayerFullscreen } from '../../utils/playerFullscreen';
import {
  type AnnotationToolType,
  ANNOTATION_COLORS,
  ANNOTATION_LINE_WIDTHS,
  ANNOTATION_FONT_SIZES,
} from '../../types/annotation.types';

interface PlayerViewProps {
	isWithControls: boolean;
	setIsWithControls: (_: boolean) => void;
	handlePlayPause: () => void;
	isPlaying: boolean;
	setPlaying: (playing: boolean) => void;
	setVideoQuality: (_: VideoQualityType) => void;
	videoQuality: VideoQualityType;
	screenSharingSourceType: ScreenSharingSourceType;
	streamUrl: MediaStream | null;
}

type IOSVideoElement = HTMLVideoElement & {
	webkitEnterFullscreen?: () => void;
	webkitExitFullscreen?: () => void;
	webkitSupportsFullscreen?: boolean;
	webkitDisplayingFullscreen?: boolean;
};

function PlayerView(props: PlayerViewProps) {
	const { t } = useTranslation();
	const {
		screenSharingSourceType,
		setIsWithControls,
		isWithControls,
		handlePlayPause,
		isPlaying,
		setPlaying,
		setVideoQuality,
		videoQuality,
		streamUrl,
	} = props;

	// const player = useRef(null);

	const videoRef = useRef<HTMLVideoElement>(null);
	const toasterRef = useRef<Awaited<ReturnType<typeof OverlayToaster.create>> | null>(null);
	const annotationCanvasRef = useRef<AnnotationCanvasHandle>(null);
	// no external player ref needed for video.js variant

	const [isAnnotationMode, setIsAnnotationMode] = useState(false);
	const [activeTool, setActiveTool] = useState<AnnotationToolType>('pen');
	const [selectedColor, setSelectedColor] = useState(ANNOTATION_COLORS[0]);
	const [selectedLineWidth, setSelectedLineWidth] = useState(
		ANNOTATION_LINE_WIDTHS[1]
	);
	const [selectedFontSize, setSelectedFontSize] = useState(
		ANNOTATION_FONT_SIZES[1]
	);
	const [canUndo, setCanUndo] = useState(false);
	const [canRedo, setCanRedo] = useState(false);
	const [annotationCount, setAnnotationCount] = useState(0);

	useEffect(() => {
		if (!streamUrl) return;

		// html5 video mode
		if (isWithControls && videoRef.current) {
			if (streamUrl instanceof MediaStream) {
				videoRef.current.srcObject = streamUrl;
			} else {
				videoRef.current.src = streamUrl;
			}
			videoRef.current.play().catch((error) => {
				console.error('Error playing video:', error);
			});
			return;
		}

		// video.js mode (default) doesn't need imperative src assignment here
	}, [streamUrl, isWithControls]);

	useEffect(() => {
		if (isWithControls) {
			if (!videoRef.current) return;
			if (isPlaying) {
				videoRef.current.play().catch((error) => {
					console.error('Error playing video:', error);
				});
			} else {
				videoRef.current.pause();
			}
		}
		// react-player play/pause is handled via its `playing` prop
	}, [isPlaying, isWithControls]);

	// initialize toaster
	useEffect(() => {
		const initToaster = async () => {
			if (!toasterRef.current) {
				toasterRef.current = await OverlayToaster.create({
					position: Position.BOTTOM,
				});
			}
		};
		initToaster();
	}, []);

	// wrap handlePlayPause to show toaster notifications
	const handlePlayPauseWithNotification = useCallback(() => {
		const nextPlaying = !isPlaying;
		handlePlayPause();
		
		// show notification after a small delay to ensure state is updated
		setTimeout(() => {
			if (toasterRef.current) {
				toasterRef.current.show({
					message: nextPlaying ? t('Video stream is playing') : t('Video stream is paused'),
					intent: nextPlaying ? 'success' : 'warning',
					timeout: 2000,
				});
			}
		}, 50);
	}, [handlePlayPause, isPlaying, t]);

	// handle iPhone fullscreen exit - detect when video stops and auto-resume
	useEffect(() => {
		if (!streamUrl) return;

		const getVideoElement = (): IOSVideoElement | null => {
			if (isWithControls && videoRef.current) {
				return videoRef.current as IOSVideoElement;
			}
			const container = document.getElementById(PLAYER_WRAPPER_ID);
			if (!container) return null;
			const maybeVideo = container.querySelector('video');
			if (!(maybeVideo instanceof HTMLVideoElement)) return null;
			return maybeVideo as IOSVideoElement;
		};

		const handleFullscreenEnd = () => {
			// small delay to ensure video state is updated after fullscreen exit
			setTimeout(() => {
				const video = getVideoElement();
				if (!video) return;

				// check if video is paused after exiting fullscreen
				if (video.paused) {
					// sync play state - ensure button shows "Play" instead of "Pause"
					setPlaying(false);

					// show warning notification that video stopped and user needs to click play
					if (toasterRef.current) {
						toasterRef.current.show({
							message: t('Video stream paused after exiting fullscreen. Please click Play to continue.'),
							intent: 'warning',
							timeout: 5000,
						});
					}
				} else {
					// video is playing, but state might be wrong - sync it
					if (!isPlaying) {
						setPlaying(true);
					}
				}
			}, 150);
		};

		const attachListener = (video: IOSVideoElement | null) => {
			if (video) {
				video.addEventListener('webkitendfullscreen', handleFullscreenEnd);
			}
		};

		const detachListener = (video: IOSVideoElement | null) => {
			if (video) {
				video.removeEventListener('webkitendfullscreen', handleFullscreenEnd);
			}
		};

		let currentVideo: IOSVideoElement | null = getVideoElement();
		attachListener(currentVideo);

		// watch for video element changes (especially for VideoJSPlayer)
		const container = document.getElementById(PLAYER_WRAPPER_ID);
		let observer: MutationObserver | null = null;

		if (container) {
			observer = new MutationObserver(() => {
				const newVideo = getVideoElement();
				if (newVideo !== currentVideo) {
					detachListener(currentVideo);
					currentVideo = newVideo;
					attachListener(currentVideo);
				}
			});
			observer.observe(container, { childList: true, subtree: true });
		}

		return () => {
			detachListener(currentVideo);
			if (observer) {
				observer.disconnect();
			}
		};
	}, [streamUrl, isWithControls, isPlaying, setPlaying, t]);

	const handleHistoryChange = useCallback((undo: boolean, redo: boolean) => {
		setCanUndo(undo);
		setCanRedo(redo);
	}, []);

	const handleAnnotationsChanged = useCallback((count: number) => {
		setAnnotationCount(count);
	}, []);

	const handleUndo = useCallback(() => {
		annotationCanvasRef.current?.undo();
	}, []);

	const handleRedo = useCallback(() => {
		annotationCanvasRef.current?.redo();
	}, []);

	const handleClearAll = useCallback(() => {
		if (toasterRef.current && annotationCount > 0) {
			toasterRef.current.show({
				message: t('All annotations cleared'),
				intent: 'warning',
				timeout: 2000,
			});
		}
		annotationCanvasRef.current?.clearAll();
	}, [annotationCount, t]);

	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			const isModifierPressed = e.ctrlKey || e.metaKey;
			if (!isModifierPressed) return;

			if (e.key === 'z' && !e.shiftKey) {
				e.preventDefault();
				handleUndo();
			} else if ((e.key === 'y') || (e.key === 'z' && e.shiftKey)) {
				e.preventDefault();
				handleRedo();
			} else if (e.key === 'e') {
				e.preventDefault();
				setIsAnnotationMode((prev) => !prev);
			}
		};

		window.addEventListener('keydown', handleKeyDown);
		return () => {
			window.removeEventListener('keydown', handleKeyDown);
		};
	}, [handleUndo, handleRedo]);

	// @ts-ignore
	return (
		<div
			style={{
				position: 'absolute',
				zIndex: 1,
				top: 0,
				left: 0,
				width: '100%',
				height: '100vh',
				display: 'flex',
				flexDirection: 'column',
				overflow: 'hidden',
			}}
		>
			<PlayerControlPanel
				onSwitchChangedCallback={(isEnabled) => setIsWithControls(isEnabled)}
				isDefaultPlayerTurnedOn={isWithControls}
				handleClickFullscreen={() => {
					const result = togglePlayerFullscreen();
					if (result === 'failed') {
						console.warn('Unable to toggle fullscreen');
					}
					return result;
				}}
				handleClickPlayPause={handlePlayPauseWithNotification}
				isPlaying={isPlaying}
				setVideoQuality={setVideoQuality}
				selectedVideoQuality={videoQuality}
				screenSharingSourceType={screenSharingSourceType}
			/>
			<AnnotationToolbar
				isAnnotationMode={isAnnotationMode}
				setIsAnnotationMode={setIsAnnotationMode}
				activeTool={activeTool}
				setActiveTool={setActiveTool}
				selectedColor={selectedColor}
				setSelectedColor={setSelectedColor}
				selectedLineWidth={selectedLineWidth}
				setSelectedLineWidth={setSelectedLineWidth}
				selectedFontSize={selectedFontSize}
				setSelectedFontSize={setSelectedFontSize}
				onUndo={handleUndo}
				onRedo={handleRedo}
				onClearAll={handleClearAll}
				canUndo={canUndo}
				canRedo={canRedo}
				annotationCount={annotationCount}
			/>
			<div
				id="video-container"
				style={{
					margin: '0 auto',
					position: 'relative',
					flex: 1,
					width: '100%',
					height: '100%',
					minHeight: 0,
					backgroundColor: 'black',
				}}
			>
				<div
					id={PLAYER_WRAPPER_ID}
					className="player-wrapper"
					style={{
						position: 'relative',
						width: '100%',
						height: '100%',
						backgroundColor: 'black',
					}}
				>
					{isWithControls ? (
						<video
							ref={videoRef}
							autoPlay
							playsInline
							muted
							className="absolute top-0 left-0 w-full h-full"
							style={{
								width: '100%',
								height: '100%',
								objectFit: 'contain',
								backgroundColor: 'black',
							}}
						/>
					) : (
						<VideoJSPlayer
							stream={streamUrl}
							playing={isPlaying}
							containerEl={document.getElementById(PLAYER_WRAPPER_ID)}
						/>
					)}
					<AnnotationCanvas
						ref={annotationCanvasRef}
						isAnnotationMode={isAnnotationMode}
						activeTool={activeTool}
						selectedColor={selectedColor}
						selectedLineWidth={selectedLineWidth}
						selectedFontSize={selectedFontSize}
						onHistoryChange={handleHistoryChange}
						annotationsChanged={handleAnnotationsChanged}
					/>
				</div>
				<canvas id={COMPARISON_CANVAS_ID} style={{ display: 'none' }}></canvas>
			</div>
		</div>
	);
}

export default PlayerView;

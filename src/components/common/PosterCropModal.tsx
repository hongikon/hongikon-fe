import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Image,
  LayoutChangeEvent,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { FONTS } from '../../constants/typography'

export interface CroppedPosterResult {
  uri: string;
  width: number;
  height: number;
  wasEdited: boolean;
}

interface PosterCropModalProps {
  visible: boolean;
  imageUri: string | null;
  initialWidth?: number;
  initialHeight?: number;
  onCancel: () => void;
  onConfirm: (result: CroppedPosterResult) => void;
}

interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface ImageSize {
  width: number;
  height: number;
}

type DragMode = "move" | "nw" | "ne" | "sw" | "se";
type Rotation = 0 | 90 | 180 | 270;

const HANDLE_HIT = 44;
const MIN_CROP = 0.08;
const MAX_OCR_SIDE = 1600;
const DEFAULT_RECT: CropRect = { x: 0.05, y: 0.05, w: 0.9, h: 0.9 };
const FULL_RECT: CropRect = { x: 0, y: 0, w: 1, h: 1 };

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const isFullRect = (r: CropRect) =>
  r.x <= 0.005 && r.y <= 0.005 && r.w >= 0.99 && r.h >= 0.99;

const webDragStyle = (cursor: string): ViewStyle =>
  Platform.OS === "web"
    ? ({
        touchAction: "none",
        userSelect: "none",
        cursor,
      } as unknown as ViewStyle)
    : {};

const loadImageSize = (uri: string): Promise<ImageSize> =>
  new Promise((resolve, reject) => {
    Image.getSize(
      uri,
      (width, height) => resolve({ width, height }),
      (err) => reject(err),
    );
  });

export function PosterCropModal({
  visible,
  imageUri,
  initialWidth,
  initialHeight,
  onCancel,
  onConfirm,
}: PosterCropModalProps) {
  const [rotation, setRotation] = useState<Rotation>(0);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [imgSize, setImgSize] = useState<ImageSize | null>(null);
  const [stageSize, setStageSize] = useState<ImageSize>({
    width: 0,
    height: 0,
  });
  const [rect, setRect] = useState<CropRect>(DEFAULT_RECT);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const requestIdRef = useRef(0);
  const rectRef = useRef<CropRect>(DEFAULT_RECT);
  const startRectRef = useRef<CropRect>(DEFAULT_RECT);
  const busyRef = useRef(false);
  const displaySizeRef = useRef<ImageSize>({ width: 0, height: 0 });

  const insets = useSafeAreaInsets()

  rectRef.current = rect;
  busyRef.current = busy;

  // 모달 열릴 때마다 상태 초기화 + 표시 해상도 확보
  useEffect(() => {
    if (!visible || !imageUri) return;

    const reqId = ++requestIdRef.current;
    setRotation(0);
    setPreviewUri(imageUri);
    setRect(DEFAULT_RECT);
    setErrorMsg(null);
    setBusy(false);

    if (initialWidth && initialHeight) {
      setImgSize({ width: initialWidth, height: initialHeight });
    } else {
      setImgSize(null);
    }

    loadImageSize(imageUri)
      .then((size) => {
        if (
          requestIdRef.current === reqId &&
          size.width > 0 &&
          size.height > 0
        ) {
          setImgSize(size);
        }
      })
      .catch(() => {
        if (
          requestIdRef.current === reqId &&
          !(initialWidth && initialHeight)
        ) {
          setErrorMsg(
            "이미지 크기를 읽지 못했어요. 원본으로 바로 시도할 수 있어요.",
          );
        }
      });
  }, [visible, imageUri, initialWidth, initialHeight]);

  // 이미지가 stage 안에 contain으로 들어갈 실제 좌표 계산
  const frame = useMemo(() => {
    if (
      !imgSize ||
      stageSize.width <= HANDLE_HIT ||
      stageSize.height <= HANDLE_HIT
    ) {
      return null;
    }
    const availW = stageSize.width - HANDLE_HIT;
    const availH = stageSize.height - HANDLE_HIT;
    const scale = Math.min(availW / imgSize.width, availH / imgSize.height);
    const width = imgSize.width * scale;
    const height = imgSize.height * scale;
    return {
      offsetX: (stageSize.width - width) / 2,
      offsetY: (stageSize.height - height) / 2,
      width,
      height,
    };
  }, [imgSize, stageSize]);

  displaySizeRef.current = frame
    ? { width: frame.width, height: frame.height }
    : { width: 0, height: 0 };

  const applyDrag = useCallback((mode: DragMode, dx: number, dy: number) => {
    const { width: dispW, height: dispH } = displaySizeRef.current;
    if (dispW <= 0 || dispH <= 0) return;

    const start = startRectRef.current;
    const ndx = dx / dispW;
    const ndy = dy / dispH;
    const left = start.x;
    const top = start.y;
    const right = start.x + start.w;
    const bottom = start.y + start.h;

    if (mode === "move") {
      setRect({
        x: clamp(left + ndx, 0, 1 - start.w),
        y: clamp(top + ndy, 0, 1 - start.h),
        w: start.w,
        h: start.h,
      });
      return;
    }

    let nextLeft = left;
    let nextTop = top;
    let nextRight = right;
    let nextBottom = bottom;

    if (mode === "nw" || mode === "sw") {
      nextLeft = clamp(left + ndx, 0, right - MIN_CROP);
    }
    if (mode === "ne" || mode === "se") {
      nextRight = clamp(right + ndx, left + MIN_CROP, 1);
    }
    if (mode === "nw" || mode === "ne") {
      nextTop = clamp(top + ndy, 0, bottom - MIN_CROP);
    }
    if (mode === "sw" || mode === "se") {
      nextBottom = clamp(bottom + ndy, top + MIN_CROP, 1);
    }

    setRect({
      x: nextLeft,
      y: nextTop,
      w: nextRight - nextLeft,
      h: nextBottom - nextTop,
    });
  }, []);

  const responders = useMemo(() => {
    const make = (mode: DragMode) =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !busyRef.current,
        onMoveShouldSetPanResponder: () => !busyRef.current,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          startRectRef.current = rectRef.current;
        },
        onPanResponderMove: (_, gesture) => {
          applyDrag(mode, gesture.dx, gesture.dy);
        },
      });
    return {
      move: make("move"),
      nw: make("nw"),
      ne: make("ne"),
      sw: make("sw"),
      se: make("se"),
    };
  }, [applyDrag]);

  const handleStageLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setStageSize({ width, height });
  }, []);

  const handleRotate = useCallback(async () => {
    if (!imageUri || busy) return;

    const nextRotation = ((rotation + 90) % 360) as Rotation;
    const reqId = ++requestIdRef.current;
    setErrorMsg(null);

    if (nextRotation === 0) {
      setRotation(0);
      setPreviewUri(imageUri);
      setRect(DEFAULT_RECT);
      try {
        const size = await loadImageSize(imageUri);
        if (requestIdRef.current === reqId) setImgSize(size);
      } catch {
        if (requestIdRef.current === reqId && initialWidth && initialHeight) {
          setImgSize({ width: initialWidth, height: initialHeight });
        }
      }
      return;
    }

    setBusy(true);
    try {
      const ref = await ImageManipulator.manipulate(imageUri)
        .rotate(nextRotation)
        .renderAsync();
      const saved = await ref.saveAsync({
        format: SaveFormat.JPEG,
        compress: 0.95,
      });
      if (requestIdRef.current === reqId) {
        setRotation(nextRotation);
        setPreviewUri(saved.uri);
        setImgSize({ width: saved.width, height: saved.height });
        setRect(DEFAULT_RECT);
      }
    } catch {
      if (requestIdRef.current === reqId) {
        setErrorMsg(
          "이미지 회전에 실패했어요. 다시 시도하거나 원본으로 진행해 주세요.",
        );
      }
    } finally {
      if (requestIdRef.current === reqId) {
        setBusy(false);
      }
    }
  }, [imageUri, busy, rotation, initialWidth, initialHeight]);

  const handleConfirm = useCallback(async () => {
    if (!previewUri || !imageUri || busy) return;

    const full = isFullRect(rect);
    if (full && rotation === 0) {
      onConfirm({
        uri: imageUri,
        width: imgSize?.width ?? initialWidth ?? 0,
        height: imgSize?.height ?? initialHeight ?? 0,
        wasEdited: false,
      });
      return;
    }

    if (!imgSize) {
      onConfirm({
        uri: previewUri,
        width: 0,
        height: 0,
        wasEdited: rotation !== 0,
      });
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    try {
      const ctx = ImageManipulator.manipulate(previewUri);

      let outW = imgSize.width;
      let outH = imgSize.height;

      if (!full) {
        const originX = clamp(
          Math.floor(rect.x * imgSize.width),
          0,
          imgSize.width - 1,
        );
        const originY = clamp(
          Math.floor(rect.y * imgSize.height),
          0,
          imgSize.height - 1,
        );
        const width = clamp(
          Math.round(rect.w * imgSize.width),
          1,
          imgSize.width - originX,
        );
        const height = clamp(
          Math.round(rect.h * imgSize.height),
          1,
          imgSize.height - originY,
        );
        ctx.crop({ originX, originY, width, height });
        outW = width;
        outH = height;
      }

      // 긴 변이 1600px보다 클 때만 축소 (작은 크롭 영역은 확대하지 않음)
      if (Math.max(outW, outH) > MAX_OCR_SIDE) {
        if (outW >= outH) {
          ctx.resize({ width: MAX_OCR_SIDE });
        } else {
          ctx.resize({ height: MAX_OCR_SIDE });
        }
      }

      const ref = await ctx.renderAsync();
      const saved = await ref.saveAsync({
        format: SaveFormat.JPEG,
        compress: 0.92,
      });
      onConfirm({
        uri: saved.uri,
        width: saved.width,
        height: saved.height,
        wasEdited: true,
      });
    } catch {
      setErrorMsg(
        "자르기에 실패했어요. 원본으로 보내려면 전체 선택 후 다시 눌러 주세요.",
      );
    } finally {
      setBusy(false);
    }
  }, [
    previewUri,
    imageUri,
    busy,
    rect,
    rotation,
    imgSize,
    initialWidth,
    initialHeight,
    onConfirm,
  ]);

  const leftPx = frame ? rect.x * frame.width : 0;
  const topPx = frame ? rect.y * frame.height : 0;
  const widthPx = frame ? rect.w * frame.width : 0;
  const heightPx = frame ? rect.h * frame.height : 0;

  if (!visible) return null

  return (
    <View style={[styles.root, styles.overlay]}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 14) }]}>
        <Pressable onPress={onCancel} hitSlop={10} disabled={busy} accessibilityRole="button" accessibilityLabel="자르기 취소">
          <Text style={styles.headerAction}>취소</Text>
        </Pressable>
        <Text style={styles.headerTitle}>포스터 영역 맞추기</Text>
        <Pressable onPress={handleConfirm} hitSlop={10} disabled={busy || !previewUri} accessibilityRole="button" accessibilityLabel="OCR 실행">
          <Text style={[styles.headerAction, styles.confirmText]}>
            {busy ? '처리 중' : 'OCR 실행'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.stage} onLayout={handleStageLayout}>
        {previewUri && frame && (
          <>
            <Image
              source={{ uri: previewUri }}
              style={{
                position: "absolute",
                left: frame.offsetX,
                top: frame.offsetY,
                width: frame.width,
                height: frame.height,
              }}
              resizeMode="stretch"
            />

            {/* 선택 영역 바깥 딤 처리 */}
            <View
              pointerEvents="none"
              style={[
                styles.dim,
                {
                  left: frame.offsetX,
                  top: frame.offsetY,
                  width: frame.width,
                  height: topPx,
                },
              ]}
            />
            <View
              pointerEvents="none"
              style={[
                styles.dim,
                {
                  left: frame.offsetX,
                  top: frame.offsetY + topPx + heightPx,
                  width: frame.width,
                  height: Math.max(0, frame.height - (topPx + heightPx)),
                },
              ]}
            />
            <View
              pointerEvents="none"
              style={[
                styles.dim,
                {
                  left: frame.offsetX,
                  top: frame.offsetY + topPx,
                  width: leftPx,
                  height: heightPx,
                },
              ]}
            />
            <View
              pointerEvents="none"
              style={[
                styles.dim,
                {
                  left: frame.offsetX + leftPx + widthPx,
                  top: frame.offsetY + topPx,
                  width: Math.max(0, frame.width - (leftPx + widthPx)),
                  height: heightPx,
                },
              ]}
            />

            {/* 선택 영역 이동 박스 */}
            <View
              {...responders.move.panHandlers}
              style={[
                styles.cropBox,
                webDragStyle("move"),
                {
                  left: frame.offsetX + leftPx,
                  top: frame.offsetY + topPx,
                  width: widthPx,
                  height: heightPx,
                },
              ]}
            >
              <View
                pointerEvents="none"
                style={[styles.gridV, { left: "33.33%" }]}
              />
              <View
                pointerEvents="none"
                style={[styles.gridV, { left: "66.66%" }]}
              />
              <View
                pointerEvents="none"
                style={[styles.gridH, { top: "33.33%" }]}
              />
              <View
                pointerEvents="none"
                style={[styles.gridH, { top: "66.66%" }]}
              />
            </View>

            {/* Android 터치 클리핑 방지: 4개 모서리 핸들을 stage 직계 자식으로 배치 */}
            <View
              {...responders.nw.panHandlers}
              style={[
                styles.handleHit,
                webDragStyle("nwse-resize"),
                {
                  left: frame.offsetX + leftPx - HANDLE_HIT / 2,
                  top: frame.offsetY + topPx - HANDLE_HIT / 2,
                },
              ]}
            >
              <View style={[styles.corner, styles.cornerNW]} />
            </View>
            <View
              {...responders.ne.panHandlers}
              style={[
                styles.handleHit,
                webDragStyle("nesw-resize"),
                {
                  left: frame.offsetX + leftPx + widthPx - HANDLE_HIT / 2,
                  top: frame.offsetY + topPx - HANDLE_HIT / 2,
                },
              ]}
            >
              <View style={[styles.corner, styles.cornerNE]} />
            </View>
            <View
              {...responders.sw.panHandlers}
              style={[
                styles.handleHit,
                webDragStyle("nesw-resize"),
                {
                  left: frame.offsetX + leftPx - HANDLE_HIT / 2,
                  top: frame.offsetY + topPx + heightPx - HANDLE_HIT / 2,
                },
              ]}
            >
              <View style={[styles.corner, styles.cornerSW]} />
            </View>
            <View
              {...responders.se.panHandlers}
              style={[
                styles.handleHit,
                webDragStyle("nwse-resize"),
                {
                  left: frame.offsetX + leftPx + widthPx - HANDLE_HIT / 2,
                  top: frame.offsetY + topPx + heightPx - HANDLE_HIT / 2,
                },
              ]}
            >
              <View style={[styles.corner, styles.cornerSE]} />
            </View>
          </>
        )}

        {busy && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#FFFFFF" />
          </View>
        )}
      </View>

      {errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}

      <Text style={styles.hint}>
        배경을 잘라내고 포스터 글씨가 똑바로 보이게 90°씩 돌려 주세요.
      </Text>

      <View style={[styles.toolbar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Pressable
          style={styles.toolBtn}
          onPress={handleRotate}
          disabled={busy}
        >
          <Text style={styles.toolBtnText}>90° 회전 ({rotation}°)</Text>
        </Pressable>
        <Pressable
          style={styles.toolBtn}
          onPress={() => setRect(FULL_RECT)}
          disabled={busy}
        >
          <Text style={styles.toolBtnText}>전체 선택</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#0F1115",
  },
  overlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 20,
    elevation: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#2A2E37',
  },
  headerTitle: { color: '#F3F4F6', fontSize: 15, fontFamily: FONTS.semibold },
  headerAction: { color: '#D1D5DB', fontSize: 15, fontFamily: FONTS.regular },
  confirmText: { color: '#60A5FA', fontFamily: FONTS.bold },
  errorText: { color: '#F87171', fontSize: 12, fontFamily: FONTS.regular, textAlign: 'center', paddingHorizontal: 16, paddingTop: 8 },
  hint: { color: '#9CA3AF', fontSize: 12, fontFamily: FONTS.regular, textAlign: 'center', paddingVertical: 10 },
  toolbar: { flexDirection: 'row', gap: 12, paddingHorizontal: 20 },
  toolBtnText: { color: '#F9FAFB', fontSize: 14, fontFamily: FONTS.semibold },
  stage: {
    flex: 1,
    position: "relative",
    overflow: "hidden",
  },
  dim: {
    position: "absolute",
    backgroundColor: "rgba(0, 0, 0, 0.58)",
  },
  cropBox: {
    position: "absolute",
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
  },
  gridV: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(255, 255, 255, 0.35)",
  },
  gridH: {
    position: "absolute",
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(255, 255, 255, 0.35)",
  },
  handleHit: {
    position: "absolute",
    width: HANDLE_HIT,
    height: HANDLE_HIT,
    alignItems: "center",
    justifyContent: "center",
  },
  corner: {
    width: 20,
    height: 20,
    borderColor: "#FFFFFF",
  },
  cornerNW: {
    borderTopWidth: 3.5,
    borderLeftWidth: 3.5,
    transform: [{ translateX: 8 }, { translateY: 8 }],
  },
  cornerNE: {
    borderTopWidth: 3.5,
    borderRightWidth: 3.5,
    transform: [{ translateX: -8 }, { translateY: 8 }],
  },
  cornerSW: {
    borderBottomWidth: 3.5,
    borderLeftWidth: 3.5,
    transform: [{ translateX: 8 }, { translateY: -8 }],
  },
  cornerSE: {
    borderBottomWidth: 3.5,
    borderRightWidth: 3.5,
    transform: [{ translateX: -8 }, { translateY: -8 }],
  },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(15, 17, 21, 0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  toolBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: "#1E222B",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#374151",
    alignItems: "center",
  },
});

/** Xử lý ảnh trên trình duyệt: thu nhỏ, cắt vùng, chụp màn hình. */

const MAX_UPLOAD_SIDE = 1600;
const JPEG_QUALITY = 0.85;

function drawToCanvas(
  source: CanvasImageSource,
  from: { x: number; y: number; width: number; height: number },
  scale: number,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(from.width * scale));
  canvas.height = Math.max(1, Math.round(from.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Trình duyệt không xử lý được ảnh.");
  // Nền trắng để ảnh trong suốt không thành đen khi đổi sang JPEG.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, from.x, from.y, from.width, from.height, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Thu nhỏ ảnh và đổi sang data URL JPEG để gửi lên máy chủ. */
export async function toUploadDataUrl(file: Blob): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_UPLOAD_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = drawToCanvas(bitmap, { x: 0, y: 0, width: bitmap.width, height: bitmap.height }, scale);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
}

function toBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Không tạo được ảnh."))), "image/png");
  });
}

export function cropImage(
  image: HTMLImageElement,
  region: { x: number; y: number; width: number; height: number },
): Promise<Blob> {
  return toBlob(drawToCanvas(image, region, 1));
}

export function canCaptureScreen(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.mediaDevices?.getDisplayMedia === "function";
}

/** Đợi vài khung hình để hộp thoại xin phép hoặc cửa sổ kết quả biến mất khỏi ảnh chụp. */
const SETTLE_MS = 350;
/** Chờ khung hình mới tối đa chừng này; trang đứng yên thì trình duyệt có thể không gửi khung mới. */
const FRESH_FRAME_TIMEOUT_MS = 400;

/**
 * Đợi luồng chia sẻ đưa ra một khung hình mới, để ảnh chụp không phải khung cũ còn cửa sổ kết quả
 * hay khung chụp lần trước. Trình duyệt không hỗ trợ thì bỏ qua.
 */
function nextVideoFrame(video: HTMLVideoElement): Promise<void> {
  if (typeof video.requestVideoFrameCallback !== "function") return Promise.resolve();
  return new Promise((resolve) => {
    const timer = window.setTimeout(resolve, FRESH_FRAME_TIMEOUT_MS);
    video.requestVideoFrameCallback(() => {
      window.clearTimeout(timer);
      resolve();
    });
  });
}

/** Chỉ cần ảnh tĩnh, nên quay ít khung hình cho nhẹ máy. */
const FRAME_RATE = 5;

/** Luồng chia sẻ đang mở, giữ lại để chỉ phải xin phép một lần cho mỗi lần mở trang. */
let sharing: { stream: MediaStream; video: HTMLVideoElement } | null = null;
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((listener) => listener());
}

export function isSharingScreen(): boolean {
  return sharing !== null;
}

/** Báo khi bắt đầu hoặc dừng chia sẻ; trả về hàm huỷ đăng ký. */
export function subscribeSharing(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function stopSharingScreen(): void {
  if (!sharing) return;
  sharing.stream.getTracks().forEach((track) => track.stop());
  sharing = null;
  notify();
}

async function startSharing(): Promise<HTMLVideoElement> {
  const stream = await navigator.mediaDevices.getDisplayMedia({
    video: { displaySurface: "browser", frameRate: { ideal: FRAME_RATE } },
    audio: false,
    // Gợi ý chọn sẵn thẻ đang mở (trình duyệt không hỗ trợ thì bỏ qua).
    preferCurrentTab: true,
  } as DisplayMediaStreamOptions);
  try {
    const video = document.createElement("video");
    video.muted = true;
    video.srcObject = stream;
    await video.play();
    sharing = { stream, video };
    // Người dùng bấm "Dừng chia sẻ" của trình duyệt thì lần sau xin phép lại.
    stream.getTracks().forEach((track) =>
      track.addEventListener("ended", () => {
        if (sharing?.stream === stream) stopSharingScreen();
      }),
    );
    notify();
    return video;
  } catch (err) {
    stream.getTracks().forEach((track) => track.stop());
    throw err;
  }
}

/**
 * Lấy một khung hình từ màn hình được chia sẻ; chưa chia sẻ thì xin phép trước.
 * Ảnh chỉ được lấy khi hàm này được gọi và không gửi đi đâu ở bước này.
 * Ném lỗi nếu người dùng từ chối. Lần đầu phải gọi trực tiếp từ thao tác bấm phím hoặc chuột.
 */
export async function captureScreenFrame(): Promise<string> {
  const video = sharing?.video ?? (await startSharing());
  await new Promise((resolve) => window.setTimeout(resolve, SETTLE_MS));
  await nextVideoFrame(video);
  const size = { x: 0, y: 0, width: video.videoWidth, height: video.videoHeight };
  return drawToCanvas(video, size, 1).toDataURL("image/png");
}

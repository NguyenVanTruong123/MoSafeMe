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

/** Đợi vài khung hình để hộp thoại xin phép biến mất khỏi ảnh chụp. */
const SETTLE_MS = 350;

/**
 * Xin phép chia sẻ màn hình, lấy đúng một khung hình rồi dừng chia sẻ ngay.
 * Ném lỗi nếu người dùng từ chối. Phải gọi trực tiếp từ thao tác bấm phím hoặc chuột.
 */
export async function captureScreenFrame(): Promise<string> {
  const stream = await navigator.mediaDevices.getDisplayMedia({
    video: { displaySurface: "browser" },
    audio: false,
    // Gợi ý chọn sẵn thẻ đang mở (trình duyệt không hỗ trợ thì bỏ qua).
    preferCurrentTab: true,
  } as DisplayMediaStreamOptions);
  try {
    const video = document.createElement("video");
    video.muted = true;
    video.srcObject = stream;
    await video.play();
    await new Promise((resolve) => window.setTimeout(resolve, SETTLE_MS));
    const size = { x: 0, y: 0, width: video.videoWidth, height: video.videoHeight };
    return drawToCanvas(video, size, 1).toDataURL("image/png");
  } finally {
    stream.getTracks().forEach((track) => track.stop());
  }
}

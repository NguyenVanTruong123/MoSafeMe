/**
 * Đọc mã QR ngay trong trình duyệt, ảnh không rời máy người dùng.
 * zxing-wasm làm chính; lỗi hoặc không đọc được thì thử jsQR.
 */
const MAX_SIDE = 2000;

async function decodeWithZxing(file: Blob): Promise<string | null> {
  const { prepareZXingModule, readBarcodes } = await import("zxing-wasm/reader");
  // Tự phục vụ tệp wasm cùng trang, không tải từ CDN bên ngoài.
  const wasmUrl = new URL("zxing-wasm/reader/zxing_reader.wasm", import.meta.url).toString();
  prepareZXingModule({
    overrides: { locateFile: (path: string, prefix: string) => (path.endsWith(".wasm") ? wasmUrl : prefix + path) },
  });
  const [first] = await readBarcodes(file, { formats: ["QRCode"], tryHarder: true, maxNumberOfSymbols: 1 });
  return first?.text || null;
}

async function decodeWithJsQr(file: Blob): Promise<string | null> {
  const { default: jsQR } = await import("jsqr");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
  return jsQR(data, width, height)?.data || null;
}

/** Trả về nội dung mã QR đầu tiên, hoặc null nếu ảnh không có mã đọc được. */
export async function decodeQrImage(file: Blob): Promise<string | null> {
  try {
    const text = await decodeWithZxing(file);
    if (text) return text;
  } catch (err) {
    console.warn("[qr] zxing lỗi:", err instanceof Error ? err.name : "unknown");
  }
  return decodeWithJsQr(file).catch(() => null);
}

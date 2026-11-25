/**
 * Giải mã câu trả lời protobuf của Google Safe Browsing v5 `urls.search`
 * (phương thức này không trả JSON). Chỉ đọc đúng các trường cần dùng:
 *
 *   SearchUrlsResponse { repeated ThreatUrl threats = 1; Duration cache_duration = 2; }
 *   ThreatUrl          { string url = 1; repeated ThreatType threat_types = 2; }
 */

export type ThreatUrl = { url: string; threatTypes: string[] };

const THREAT_TYPES = [
  "THREAT_TYPE_UNSPECIFIED",
  "MALWARE",
  "SOCIAL_ENGINEERING",
  "UNWANTED_SOFTWARE",
  "POTENTIALLY_HARMFUL_APPLICATION",
];

type Field =
  | { number: number; kind: "varint"; value: number }
  | { number: number; kind: "bytes"; value: Uint8Array };

function readVarint(data: Uint8Array, start: number): { value: number; next: number } {
  let value = 0;
  let scale = 1;
  for (let i = start; i < data.length && i < start + 10; i++) {
    const byte = data[i] ?? 0;
    value += (byte & 0x7f) * scale;
    if (byte < 0x80) return { value, next: i + 1 };
    scale *= 128;
  }
  throw new SyntaxError("protobuf: số nguyên bị cắt.");
}

/** Tách một thông điệp thành các trường; ném lỗi nếu dữ liệu không đúng định dạng. */
function readFields(data: Uint8Array): Field[] {
  const fields: Field[] = [];
  let offset = 0;
  while (offset < data.length) {
    const tag = readVarint(data, offset);
    const number = Math.floor(tag.value / 8);
    const wireType = tag.value % 8;
    if (number === 0) throw new SyntaxError("protobuf: số trường không hợp lệ.");

    if (wireType === 0) {
      const v = readVarint(data, tag.next);
      fields.push({ number, kind: "varint", value: v.value });
      offset = v.next;
    } else if (wireType === 2) {
      const length = readVarint(data, tag.next);
      const end = length.next + length.value;
      if (end > data.length) throw new SyntaxError("protobuf: trường bị cắt.");
      fields.push({ number, kind: "bytes", value: data.subarray(length.next, end) });
      offset = end;
    } else {
      throw new SyntaxError("protobuf: kiểu trường không hỗ trợ.");
    }
  }
  return fields;
}

/** Danh sách enum có thể ở dạng gộp (packed) hoặc từng phần tử. */
function readEnumValues(field: Field): number[] {
  if (field.kind === "varint") return [field.value];
  const values: number[] = [];
  let offset = 0;
  while (offset < field.value.length) {
    const v = readVarint(field.value, offset);
    values.push(v.value);
    offset = v.next;
  }
  return values;
}

function decodeThreatUrl(data: Uint8Array): ThreatUrl {
  let url = "";
  const threatTypes: string[] = [];
  for (const field of readFields(data)) {
    if (field.number === 1 && field.kind === "bytes") {
      url = new TextDecoder("utf-8", { fatal: true }).decode(field.value);
    } else if (field.number === 2) {
      threatTypes.push(...readEnumValues(field).map((v) => THREAT_TYPES[v] ?? `THREAT_TYPE_${v}`));
    }
  }
  if (url === "") throw new SyntaxError("protobuf: thiếu địa chỉ.");
  return { url, threatTypes };
}

export function decodeSearchUrlsResponse(data: Uint8Array): ThreatUrl[] {
  const threats: ThreatUrl[] = [];
  for (const field of readFields(data)) {
    if (field.number === 1 && field.kind === "bytes") threats.push(decodeThreatUrl(field.value));
  }
  return threats;
}

// Ghép các cảnh thành một video không lời: cảnh demo có mờ vào, mờ ra và dòng chú thích ở góc dưới.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const FONT = "C\\:/Windows/Fonts/segoeuib.ttf";
const ORDER = [
  { file: "intro" },
  { file: "brand" },
  { file: "3-cap-cuu", caption: "Tin nhắn giả giáo viên báo con cấp cứu" },
  { file: "5-link-gia", caption: "Bôi đen bài đăng có link lạ" },
  { file: "6-chup-vung", caption: "Chụp vùng tin rao kèm mã QR · Alt + A" },
  { file: "7-khong-bao-oan", caption: "Bài bình thường không bị báo oan" },
  { file: "8-tien-ich", caption: "Tiện ích trên một trang web bất kỳ" },
  { file: "how" },
  { file: "stats" },
  { file: "outro" },
];

const duration = (f) =>
  Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString());

mkdirSync("tmp/ghep", { recursive: true });
const parts = [];
for (const [i, s] of ORDER.entries()) {
  const src = resolve("out", `${s.file}.mp4`);
  if (!s.caption) {
    parts.push(src);
    continue;
  }
  const d = duration(src);
  const textFile = resolve("tmp/ghep", `${s.file}.txt`).replaceAll("\\", "/").replace(":", "\\:");
  writeFileSync(resolve("tmp/ghep", `${s.file}.txt`), s.caption);
  const alpha = "if(lt(t,0.7),0,if(lt(t,1.1),(t-0.7)/0.4,if(lt(t,5.5),1,if(lt(t,5.9),(5.9-t)/0.4,0))))";
  const vf = [
    `drawtext=fontfile='${FONT}':textfile='${textFile}':fontsize=44:fontcolor=white:box=1:boxcolor=0xa50064@0.94:boxborderw=26:x=70:y=h-170:alpha='${alpha}'`,
    `fade=t=in:st=0:d=0.5`,
    `fade=t=out:st=${(d - 1.0).toFixed(2)}:d=0.6`,
  ].join(",");
  const out = resolve("tmp/ghep", `${String(i).padStart(2, "0")}-${s.file}.mp4`);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", "0.4", "-i", src, "-vf", vf, "-c:v", "libx264", "-preset", "slow", "-crf", "17",
    "-pix_fmt", "yuv420p", "-r", "30", out]);
  parts.push(out);
  console.log("xong", s.file);
}

const list = resolve("tmp/ghep/list.txt");
writeFileSync(list, parts.map((p) => `file '${p.replaceAll("\\", "/")}'`).join("\n"));
const final = resolve("out", "MoSafeMe_demo_khong_loi.mp4");
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-c:v", "libx264", "-preset", "slow",
  "-crf", "18", "-pix_fmt", "yuv420p", "-r", "30", "-movflags", "+faststart", final]);
console.log("Video ghép:", final, duration(final).toFixed(1) + "s");

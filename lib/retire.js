// Magpie 自 v0.1.6258（2026-12-12，aa38dade）起自己读 agy-sessions。
// 2026-12-17 再核对：v0.1.6649 仍有这段读取，Orca v1.4.312 没有改槽路径。
export const RETIRED_MESSAGE = [
  "本插件已停用，不再上报用量。",
  "Magpie 自 v0.1.6258（2026-12-12，提交 aa38dade）起读取 agy-sessions。",
  "2026-12-17 核对：Magpie v0.1.6649 仍有该读取，Orca v1.4.312 未改槽路径。",
  "已写入的 reported 行不会自动删除，也不会在这里改 usage.jsonl。",
  "退出 Magpie 后运行 node --experimental-sqlite index.js --purge，否则这些行可能和官方文件扫描各计一次。",
].join("");

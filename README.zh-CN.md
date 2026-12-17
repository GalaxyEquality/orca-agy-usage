# 把 Orca 调度的 agy 用量补进 Magpie

[English](README.md)

**已停用。** Magpie 自 **v0.1.6258**（2026-12-12，提交 `aa38dade`）起官方读取 Orca 的 `agy-sessions`。2026-12-17 再核对：Magpie v0.1.6649 仍有这段读取，Orca v1.4.312 没有改槽路径。本插件不再上报用量。默认运行和 `--once` 都不会 POST。只有你亲自执行 `--purge` 时才会改 `usage.jsonl`。

已经上报过的行还留在日志里。Magpie 不会把它们和现在从同一批 transcript 读出的文件行合并，所以在你退出 Magpie 并运行 `--purge` 之前，合计可能各计一次。

## 安装和运行

需要 Node 22 或 Bun。Magpie 的插件宿主是 Bun。

```bash
git clone https://github.com/GalaxyEquality/orca-agy-usage.git
cd orca-agy-usage
node --experimental-sqlite index.js          # 不再上报，然后退出
node --experimental-sqlite index.js --once   # 同样不扫描、不 POST
node --experimental-sqlite index.js --purge  # 先退出 Magpie；删除本插件的 reported 行
bun index.js
magpie plugin add github:GalaxyEquality/orca-agy-usage
magpie plugin add /插件目录的绝对路径
```

作为插件加载时不会起轮询，也不会 POST。停用原因写到 stderr，以及 `~/.config/orca-agy-usage/orca-agy-usage.log`（设置了 `$XDG_CONFIG_HOME` 时在其下的 `orca-agy-usage/`）。不要写 stdout，宿主用 stdout 做协议。

网关地址默认 `http://127.0.0.1:3425`，或 `~/.config/magpie/settings.json`（`$XDG_CONFIG_HOME/magpie/settings.json`）里的端口。`MAGPIE_ADDR` 优先。主机是 `0.0.0.0` 时改打 `127.0.0.1`。整段基址用 `ORCA_AGY_USAGE_URL`。

## 补哪些步骤

新目录里、conversation id **不在** Magpie 今天会读的目录中的全部模型步骤。包括插件安装前已经写完的 transcript。没有「只从启动时刻起算」的水位。同一步骤再发使用稳定的 `rid`，Magpie 会回 `skipped`。

一步是 transcript 里 `source` 为 `MODEL`、带整数 `input_tokens` 和 `output_tokens`、且 token 不全为 0 的行。`status` 有值且不是 `DONE` 时先等。模型名来自该槽的 `conversations/<id>.db`（`gen_metadata` / `steps`），和 Magpie 读的是同一处。没有模型就不报。存在 `conversations/<id>.db.migrating` 时跳过这个对话，直到该文件消失。

`usage.jsonl` 里，文件扫描行和 `source: "reported"` 行分开存。去重只看 reported 的 `rid`，不和会话文件行合并。

## 路径发现

`Orca` 和 `orca` 两种 userData 都会 `stat`。区分大小写的盘上它们是两个目录；不区分大小写时是同一个目录，只报一次。

| 系统 | 候选 |
| --- | --- |
| macOS | `~/Library/Application Support/Orca` 和 `.../orca` |
| Windows | `%APPDATA%\Orca` 和 `%APPDATA%\orca` |
| Linux | `$XDG_CONFIG_HOME/Orca` 或 `~/.config/Orca`，以及同样的 `orca` |

槽是 `<userData>/agy-sessions/` 下名字匹配 `^[0-9a-f]{32}$`、并且含有 `brain/` 或 `conversation_summaries.db` 的子目录。哈希是 Orca 算的，本插件不重算。

跨盘时还有 `<geminiDir>/sessions/<同样的 32 位 hex>/`，布局相同。`geminiDir` 默认 `~/.gemini`，也会扫 `GEMINI_HOME`。Linux 上，正在跑的 `agy` / `antigravity` 进程的 `--gemini-dir` 会加进来。从未出现在这些地方的自定义目录扫不到，把那个目录设成 `GEMINI_HOME`。

## 不报的 conversation id

这些目录 Magpie 已经会从本地会话文件记账。插件按 conversation id 比较，不再 POST：

- `~/.gemini/antigravity-cli`
- `~/.gemini/antigravity-acp`
- Cindy：`<用户配置>/Cindy/owners/<owner>/plugin-engine-accounts/_root__cindy-antigravity-acp/agy/<account>/.gemini/antigravity-cli`，`CindyGlobal` 下同样。用户配置在 macOS 是 `~/Library/Application Support`，Windows 是 `%APPDATA%`，Linux 是 `$XDG_CONFIG_HOME` 或 `~/.config`。
- T3 Code：`$T3CODE_HOME` 或 `~/.t3`，其下 `userdata` 和 `dev` / `providers/antigravity/<实例>/antigravity-acp`

id 来自 `brain/<id>/` 目录和 `conversations/<id>.db`。

## 请求 id

每一行都带固定前缀，方便以后认出来：

```text
orca-agy:<conversation id 和步骤号的 sha256 hex>:<步骤号>
```

整段匹配 `^orca-agy:[0-9a-f]{64}:[0-9]+$`。去重键是 conversation id 加步骤号。`Orca` 和 `orca`，以及 `agy-sessions/<32 hex>` 和 `<geminiDir>/sessions/<32 hex>`，是同一次聊天的两个目录，共用一个 id。同一个 id 再 POST 得到 `skipped`。这次改动之前的行把目录路径也算进了哈希，所以是另一批 id；在 Magpie 自己从文件计之前，用 `--purge` 删掉所有 `orca-agy:` 行。

`agent` 是 `agy`。`provider` 是 `session-unknown`，和 Magpie 给会话文件行用的 `UnknownProvider`（`internal/usage/ledger.go`）相同，不是某个厂商账号。`status` 是 `200`：`gateway-sessions.md` 把 `status` 写成可选，但 `internal/gateway/usage_ingest.go` 的 `parseReported` 要求 100 到 599 的 HTTP 状态。插件以代码为准。

用量请求表的「请求模型」和「实际模型」分别是 `req` 和 `served`，不会从 `model` 抄过去。agy 只在会话库里留下一个模型名，所以这两列都填这个 id。

插件宿主的 `magpie.usage()` 记的是插件自己打给厂商的请求，不能当成 agy 会话，所以这里不用它。

## 官方已经支持

Magpie **>= v0.1.6258**（2026-12-12，提交 `aa38dade`）会读 `agy-sessions`。2026-12-17 的 v0.1.6649 仍有这段读取。Orca v1.4.312 没有改槽路径。因此本插件不再上报，也不会自己改 `usage.jsonl`。

旧的 reported 行在删掉之前可能和文件扫描各计一次：

1. 退出 Magpie，避免它还在往日志里追加。
2. 删掉本插件的行：

```bash
node --experimental-sqlite index.js --purge
```

3. 再启动 Magpie，让它自己从文件计。

`--purge` 重写 `usage.jsonl` 时，只删除能解析成 JSON 对象、且 `source` 为 `"reported"`、**并且** `rid` 匹配上面那个正则的行。其余行按原始字节照抄，包括文件扫描行、别人的 reported 行，以及末尾还没写完、又不是我们这一行的半截内容。命令执行过程中文件大小变了就中止，不覆盖原文件。默认路径是 `~/.config/magpie/usage.jsonl` 或 `$XDG_CONFIG_HOME/magpie/usage.jsonl`。便携版 Magpie 放在可执行文件旁边的 `data`（或 `.portable` 标记旁边）。文件在别处时设置 `ORCA_AGY_USAGE_LOG`。`magpie` 不在 `PATH` 上时设置 `MAGPIE_BIN`。

命令接着写下 `~/.config/orca-agy-usage/stopped`。没有这个文件也不会再上报。Magpie 还在运行时不要手改用量日志。

## 环境变量

| 变量 | 作用 |
| --- | --- |
| `MAGPIE_ADDR` | 网关 `host:port`。主机是 `0.0.0.0` 时改为本机回环。 |
| `ORCA_AGY_USAGE_URL` | 网关基址，不含路径。 |
| `MAGPIE_BIN` | Magpie 可执行文件，用来判断修复和找便携版 `usage.jsonl`。 |
| `ORCA_AGY_USAGE_LOG` | `--purge` 要改的 `usage.jsonl`。 |
| `ORCA_AGY_USAGE_INTERVAL_MS` | 轮询间隔，默认 5000。 |
| `GEMINI_HOME` | 额外的 `geminiDir`，用来找 `sessions/<32 hex>`。 |
| `T3CODE_HOME` | 只用来找出要跳过的 T3 conversation id。 |

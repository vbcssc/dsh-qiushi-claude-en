# dsh-qiushi-claude-en

求是模式的**纯英文版**：求是的工具面，提示词全部是英文。

## 它是什么

一个 DSH 智能体预设，`id` 为 `qiushi-claude-en`，预设列表里显示为「Qiushi · Claude (EN)」，排在两个中文预设之后。

和三个来源的关系：

| 成分 | 来源 | 语言 |
|---|---|---|
| 工具行、crew 逻辑、压缩引擎 | `dsh-qiushi/cordis.patch.yml` | — |
| persona | 本包 `text/persona.md` | 英文 |
| 方法论 | 本包 `text/methodology.md` | 英文 |
| `crew` 流程与消息 | 本包 `crew.js` + `text/crew-flow.md` | 英文 |
| plan-mode 章节 | 本包 `text/plan-mode.md` | 英文 |
| 12 个工具描述 + 消隐引擎 | `dsh-claude-preset` | 英文 |

## 英文原文的来历

求是的文案原本都是英文，是后来才全部译成中文的。所以这里的英文不是重译，而是从 git 历史里取回的原文：

| 文件 | 来源提交 |
|---|---|
| `persona.md` | `dsh-zcode` `ef4dbd5^`（persona 中文化之前的最后一版） |
| `methodology.md` | `dsh-qiushi-ptc-team` `77bd3b3` |
| `crew.js` | `dsh-qiushi` `da2986d:src/crew.js` |
| `plan-mode.md` | `dsh-qiushi` `e9ea7ac^` |

`crew-flow.md` 是例外：它自 `da2986d` 起就是中文，从没有过英文版，所以这份是翻译的。

## 补齐缺失的章节

英文 persona 取自中文化之前，因此比当前中文版少一节。中文版后来新增的 **`# Establishing intent before starting`**（含 `## Recognizing ambiguity` 与 `## How to ask`）已按中文原文译成英文补入，风格与原文一致。补齐后两版结构对齐：

| | 中文版 | 英文版 |
|---|---|---|
| 节数 | 14 | 14 |
| 一级标题 | 8 | 8 |
| 二级标题 | 6 | 6 |

其余 11 节一一对应（`# Harness` ↔ `# 运行环境`、`# Editing files` ↔ `# 编辑文件`、…、`# Context management` ↔ `# 上下文管理`）。

方法论本来就是 7 节对 7 节，无需补。

## 相对求是预设的增量

1. **预设身份**换成 `qiushi-claude-en`，`order: 9`。
2. **persona 行**：求是把约 9 KB 中文正文内联在 patch 里，本包把整块换成一行 `dsh-qiushi-claude-en/persona`，由本包在同一个提示词槽位注册英文文本。
3. **methodology / crew 行**改指本包：上游那两个模块在导入时就读中文 `.md`，仅改名字不够。
4. **plan-mode 章节**换成英文正文。
5. **摘掉 `zcode-shell-hint`**：它在 assemble 阶段把 `tool:bash` 章节改写成固定英文常量，会盖掉消隐后的空章节。它修正的那句话（只有非零退出才产生 `[exit code: N]`）已折进 `bash` 工具描述。
6. **沿用 `tool-fs-search` 的 `disabled`**（`glob` / `grep`）：多两个搜索工具会让搜索决定多叉一次路，把 `code_search` 的触发率往下拽。按文件名找文件用 `find -name` / `ls`，查单个已知文件里的一行用 shell 的 `grep`。

压缩仍用求是的累积式引擎。

## 为什么工具描述要引用 `dsh-claude-preset`

`dsh-claude-preset` 自带英文的 12 个工具描述与消隐引擎。为让中英两条依赖链各自自洽，我也在那边把引擎抽成了 `shadow.js`（与 `dsh-claude` 的 `shadow.js` 内容相同，只有模块注释语言不同）。本包引用它，不复制文案。

`code_search` 的描述里保留了四个中文字符 `省略第 a-b 行`：那是该工具截断代码块时真实输出的标记，英文描述必须原样引用，否则模型认不出自己在输出里看到的东西。单元测试对这一点有专门豁免。

## 用法

装进 profile：`dependencies` 加 `"dsh-qiushi-claude-en": "link:<本目录>"`，`dsh.profile.bundles` 加 `dsh-qiushi-claude-en`，在 `node_modules` 建同名链接。之后新建会话时在预设列表里选「Qiushi · Claude (EN)」。

## 开发

```sh
npm run preset    # 从 ../dsh-qiushi/cordis.patch.yml 重新生成
npm run check     # 校验产物约定（身份、六处增量、行数）
npm run unit      # 假上下文验证 12 个英文描述注册、7 段章节置空
npm run verify    # 三步一起跑
```

`cordis.patch.yml` 是生成物，不要手改。要改行为就改 `scripts/make-preset.mjs`，要改文案就改 `text/*.md`。

生成器对每处替换都做折回校验；`check-patch.mjs` 补产物侧判据。两者都过才说明改动只落在预期位置、产物本身也合规。

## 三个预设的关系

| | 求是模式 | 求是 · Claude 版 | Qiushi · Claude (EN) |
|---|---|---|---|
| id | `qiushi` | `qiushi-claude` | `qiushi-claude-en` |
| 提示词语言 | 中文 | 中文 | 英文 |
| 工具描述 | 上游原文 | Claude 风格中文 | Claude 风格英文 |
| persona / 方法论 | 中文 | 中文 | 英文 |
| 压缩 | 累积式 | 累积式 | 累积式 |
| `glob` / `grep` | 关 | 关 | 关 |

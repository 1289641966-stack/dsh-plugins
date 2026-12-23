# DSH 插件合集

这是 [1289641966-stack](https://github.com/1289641966-stack) 自研 DeepSeek Harness（DSH）插件的安装索引，**本仓库本身不是可安装的插件包**。每个插件都在独立仓库中，仓库根目录就是完整 bundle，且已在 DSH `0.3.0-rc.4` 上验证：把下表里的仓库地址粘贴到 **插件 → 添加插件**，即可由 DSH 完成下载、启用和热加载，不需要克隆、构建、填写本地路径或修改 profile。

## 一键安装地址

| 插件 | 直接粘贴这个地址 | 版本 | 功能 |
|---|---|---|---|
| 代码全貌解读（Code atlas） | <https://github.com/1289641966-stack/dsh-code-atlas> | 1.0.0 | 把项目 ZIP、文件夹或粘贴的代码变成中文代码地图、调用路径和逐行解释；AI 深度解读默认开启，也可切换为纯本机规则模式 |
| 资料空间（Data space） | <https://github.com/1289641966-stack/dsh-data-space> | 1.0.0 | 集中收录 DSH 生成文件、上传个人资料，并在聊天输入框的 `+` 菜单中直接选取资料 |
| GitHub Workbench | <https://github.com/1289641966-stack/dsh-github-workbench> | 0.1.0 | 在侧栏浏览 GitHub 账号、仓库和文件，发布或更新文件，并在「添加工作区」中克隆 Git 仓库 |
| 项目记忆边界 | <https://github.com/1289641966-stack/dsh-project-memory> | 1.0.0 | 控制官方请求的会话日志上传、项目独立/共享记忆池、对话记忆读取授权 |
| 同济大学邮箱 | <https://github.com/1289641966-stack/dsh-school-mail> | 1.0.0 | 在 DSH 里浏览、搜索、阅读同济学校邮箱，保存草稿并下载附件 |
| 侧边聊天 | <https://github.com/1289641966-stack/dsh-side-chat> | 1.0.0 | 在右侧边栏打开基于当前对话的侧聊，共享上下文但不在正文显示主对话记录 |
| 翻译与 Excel 词汇本 | <https://github.com/1289641966-stack/dsh-translate-excel> | 1.1.0 | 中英互译、流式输出、可选 AI 校对、模型选择，并自动把重点词汇写入 Excel 词汇本 |
| 视频转文字 | <https://github.com/1289641966-stack/dsh-video-to-text> | 1.4.1 | 抖音/B站/YouTube 字幕与本地 ASR 兜底、说话人区分、OCR、术语清洗、AI 校对和多格式导出 |

纯文本地址列表（按字母顺序，便于复制）：

```text
https://github.com/1289641966-stack/dsh-code-atlas
https://github.com/1289641966-stack/dsh-data-space
https://github.com/1289641966-stack/dsh-github-workbench
https://github.com/1289641966-stack/dsh-project-memory
https://github.com/1289641966-stack/dsh-school-mail
https://github.com/1289641966-stack/dsh-side-chat
https://github.com/1289641966-stack/dsh-translate-excel
https://github.com/1289641966-stack/dsh-video-to-text
```

## 安装步骤

1. 在 DSH 左侧栏打开 **插件**，点击 **添加插件**。
2. 粘贴一个上面的仓库地址，确认安装并等待插件管理器完成。
3. 安装结果会显示是否已启用；要使用其他插件，重复以上步骤。

插件管理器会通过 `git` 拉取 GitHub 仓库，因此系统需要能访问 GitHub，且 `git` 命令在 DSH 进程的 PATH 中。插件运行不需要 TypeScript 构建，也没有需要另行安装的 npm 依赖。

## 首次使用与可选前置条件

- **翻译与 Excel 词汇本**：零配置。首次使用会在 `%DSH_HOME%\translate-excel\英语词汇表.xlsx` 自动创建带表头的空白词汇表（或沿用已有文件）。要用自己的旧词汇表，可把文件放到此默认位置，或在 profile 里可选地设置 `workbook` 路径。
- **视频转文字**：零配置。需要 Python 3.10+ 与 pip；首次打开页面会自动把 Python 依赖装到插件的 `pydeps/`，页面会显示安装进度。模型缓存也由插件自动下载。
- **同济大学邮箱**：安装后需要在插件的连接页面填写邮箱地址和网页邮箱生成的客户端专用密码。这是账号授权，不是安装配置。
- **GitHub Workbench**：安装后需要在侧栏粘贴 GitHub Personal Access Token 连接账号。Token 只保存在 DSH 本机凭据库。
- **项目记忆边界**：它是 `dsh-ai-for-memory@0.8.9` 的策略层。完整记忆功能要求同一 profile 已安装并启用该引擎；没有引擎时本插件仍可安装和运行上传闸门，但记忆范围开关会显示不可用。
- **代码全貌解读 / 侧边聊天**：没有额外前置条件；代码全貌解读的 AI 解读使用 DSH 当前已配置的模型。

## 验证

上述八个仓库已在 DSH `0.3.0-rc.4` 的桌面 profile 中逐一通过 GitHub 地址安装，插件行均为 `active`；另在全新 profile 中用同样的 GitHub 地址完成批量安装和配置合成检查。每个仓库的自动测试在发布前均为通过状态。

各插件的详细功能、边界、隐私说明和可选配置见对应仓库的 README。

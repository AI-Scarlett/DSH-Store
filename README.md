# DSH STORE | DeepSeek Harness Plugin Marketplace

> DSH Store 0.9.50 fixes the removed Host request rejection API and now requires the official Host Connection peer `@deepseek-ai/dsh-client-connection@0.3.0-rc.2`. The exact-tree DSH upgrade matrix passed on the merged source Commit `cd3cc83514412bd30fa7ce21086f38cb2a0431a2`: official CLI 0.3.0-rc.2 on macOS, Ubuntu and Windows with pnpm 10, 11, 12, and the previous 0.3.0-rc.1 and 0.3.0-alpha.1 releases (run 49453908223). Real Profile and Desktop UI acceptance remain unverified.
<img width="900" height="383" alt="cover_dsh_plugin_market_900x383" src="https://github.com/user-attachments/assets/2b03ff48-a39b-427d-87c1-62190560a496" />

DSH STORE is a third-party DeepSeek Harness (DSH) plugin marketplace and guarded lifecycle manager. It is the canonical project behind [dsh.store](https://dsh.store/), where users discover plugins, inspect pinned sources and permissions, and follow a recoverable access path.

DSH STORE 是一个运行在 DeepSeek Harness（DSH）设置页中的第三方
插件商城与安全生命周期管理器。它使用标准 DSH Bundle + Host Plugin + Client Bundle
结构，不开发独立桌面端，不修改 DSH 源码，也不替换任何 `@deepseek-ai/*` 官方包。

> **想把插件上架到 DSH-Store？** [提交一个公开 GitHub 项目地址](https://github.com/AI-Scarlett/DSH-Store/issues/new?template=plugin-submission.yml) 即可。机器人会自动读取必要文件，不再要求手填整份 Catalog。开发或提交前，建议先用 [`build-dsh-plugin`](https://github.com/AI-Scarlett/build-dsh-plugin) 制作或执行只读商城预检。

[打开在线插件商城](https://dsh.store/) ·
[阅读项目 Wiki](https://github.com/AI-Scarlett/DSH-Store/wiki) ·
[提交项目上架](https://github.com/AI-Scarlett/DSH-Store/issues/new?template=plugin-submission.yml) ·
[使用 build-dsh-plugin](https://github.com/AI-Scarlett/build-dsh-plugin) ·
[查看机器目录](registry/catalog.json) ·
[目录准入规则](registry/README.md) ·
[安全说明](SECURITY.md)

### 管理后台凭据

管理后台不再提供内置默认口令。部署脚本通过权限为 `0600` 的
`/etc/dsh-store/model-service.env` 读取 `DSH_ADMIN_PASSWORD`；用 `sudoedit` 配置，
不要把口令放进命令行、仓库、日志或 issue。升级旧配置时，旧配置中的管理员密码哈希与旧版会话都会失效；若未配置环境口令，首次部署和旧配置迁移会保持锁定。已带 `adminCredentialVersion: 1` 的配置保留当前管理员密码；旧版本尚未带此标记，因此升级前请在环境文件中设置 `DSH_ADMIN_PASSWORD`。

> **旧版更新安全修复：** 如果商城或其他插件更新出现
> `ERR_PNPM_GIT_DEP_PREPARE_NOT_ALLOWED`，不要放开整个 Profile 的 `prepare` 权限，也不要手改
> Profile。请通过[国内站](https://dsh-store.cn/repair/)或
> [GitHub Pages](https://ai-scarlett.github.io/DSH-Store/marketplace/repair/)
> 查看官方修复/升级方案；修复页只有在 Catalog 固定到包含修复器的完整 Commit 后才会生成命令。

> **DSH Store 0.9.50：**完整目录（公开发现索引）的数据源改为 GitHub 项目 `AI-Scarlett/DSH-Store`，运行时从 `raw.githubusercontent.com` 读取 `registry/discovery-index.json`；不再把 dsh.so 网站标为数据来源，也移除了每条记录的「官网详情」外链。上游快照的 CC BY 4.0 署名仍保留在许可字段。0.9.49 已验证的 DSH 0.2.2-rc.3–rc.5 兼容窗口与 Node.js `>=24.9.0` 声明不变。

> **DSH Store 0.9.49：**适配 DSH 0.2.2-rc.3 至 rc.5 并声明 Node.js `>=24.9.0`；官方 UI peer 包版本已核对。一次性 Web Profile 矩阵已在 DSH 0.2.2-rc.3 / rc.4 / rc.5 全部通过（3 平台 × 3 pnpm 的 runtime 任务与两个 previous-latest-three 任务均为 success），对应逐版 `install/start/uninstall` = passed、`rollback` = unknown。真实 Desktop UI 未验收。

> **DSH Store 0.9.45 源码候选：**修复 Desktop「推荐榜」和「必装榜」读取失败（报 DESKTOP_RANKING_UNAVAILABLE_DESKTOP_RANKING_ENTRY_0_INVALID）的问题。此前榜单数据模型在 0.9.42 增加了 packageName 属性用于后台管理，但客户端校验白名单未同步收纳该字段，导致榜单首条条目即被拒绝。现已扩展桌面端白名单并接入 packageName 校验与展示。Catalog 固定版本仍为 0.9.44；真实 Desktop Profile 更新和 UI 验收尚未完成。

> **DSH Store 0.9.44：**修复 Desktop「官网完整目录」在慢速网络下读不出来的问题。官网发现索引约 10.4 MB（gzip 后约 2.5 MB），旧实现每次刷新都绕过浏览器 HTTP 缓存重新下载，并在加载期间渲染空列表；现在目录文档走 HTTP 缓存、发现索引由宿主落盘缓存后经本地接口提供，目录在读取期间先显示 Catalog 记录并报告已等待秒数。远端文档读取改为按体积设定上限并区分超时与停滞，目录中止不再退化成通用错误码。Catalog 固定在 Commit `7496798b1e05f758a9f4d6287d7186d09570014d`；真实 Desktop Profile 更新和 UI 验收尚未完成。

> **DSH Store 0.9.42 兼容记录：**已用官方 DSH 0.2.2-rc.1 和一次性 Profile 完成 CLI 安装、配置检查、启动/API 冒烟与卸载还原；安装/启动/卸载通过，回滚未验证。DSH Desktop 实际 UI 仍未实机验收。`0.9.42` 把客户端静态依赖从已停止发布的 `@deepseek-ai/dsh-client-runtime` 改为官方实际提供 `remote` / `remote.pluginManager` 的 `@deepseek-ai/dsh-api-remotes`；这是依赖声明纠正，不是崩溃修复，旧声明曾被加载器跳过而不影响加载。

## 在 DSH 原生「发现」中添加商城

DSH `0.2.1-alpha.4` 新增实验性「自定义插件市场」。在 **插件 → 实验性插件 → 更多** 中打开它，再进入 **发现 → 添加索引源**，填入：

- 国际站：`https://dsh.store/plugin-market.json`
- 国内站：`https://dsh-store.cn/plugin-market.json`
- GitHub Pages：`https://ai-scarlett.github.io/DSH-Store/marketplace/plugin-market.json`

原生索引按官方 `format: 1` 生成，只发布已批准、固定到完整 Git Commit 且结构完整的条目。Store 会用标签展示兼容性证据和待复核建议，但不再用这些记录替 DSH 隐藏安装入口或限定 DSH 版本范围。点击安装后，DSH 官方流程读取插件自己的 `engines.dsh` 或 DSH peer 要求、展示来源确认，并返回实际检查与安装结果；明确不兼容或包结构错误时由 DSH 给出原因。发布时间取固定 Commit 的公开时间。索引会随正式站点每三小时刷新；添加索引源属于当前 Profile。关闭实验性市场或删除索引源可撤销接入。

DSH 从此版本优先读取插件的 `engines.dsh`，缺少它时才检查所有 DSH peer。Store 仍保留逐版本声明与隔离运行证据，并给出建议；这些证据不会冒充 Desktop 对当前版本的实际安装判定。真实 Desktop 验收仍单独记录。

## 安装插件商城

### 前置条件

- 已有对应版本的安装、启动和卸载证据；只有版本范围或 Peer 声明时仍视为待验证。卸载后的 Profile 还原与版本降级回滚分别验收，`unknown` 不等于通过。Web Profile 的包操作需要官方 `dsh` CLI；
- Node.js `^22.19.0` 或 `>=24.0.0`；
- 一个启用了 Web 客户端的目标 Profile。下面以 `web` 为例，如果你的 Profile 名称不同，
  请替换命令中的 `web`。

首次安装发生在本管理器尚未运行之前，因此还没有计划确认、自动备份、健康检查和失败
回滚保护。运行命令前，请先备份目标 Profile 的 `package.json`、`pnpm-lock.yaml`、
`pnpm-workspace.yaml` 和 `cordis.patch.yml`（文件存在时）。

### 使用固定 GitHub Commit 安装

优先使用上方的原生索引，或从[当前修复入口](https://dsh.store/repair/)核对受审的固定源码。
0.9.49 固定源码通过官方 DSH 0.2.2-rc.3、0.2.2-rc.4、0.2.2-rc.5 三个版本的一次性 Web Profile 安装、配置检查、启动/API 冒烟及卸载还原（[run 44714105224](https://github.com/AI-Scarlett/DSH-Store/actions/runs/44714105224)）；对应逐版 `install/start/uninstall` 为 passed、`rollback` 为 unknown。实际 Catalog pin 仍需待本次固定源码 PR 合并后独立更新，真实 Desktop UI 尚未验收。
- 源码 `0.9.31` 修复推荐榜和必装榜切换时两个标签共用当前榜单数量的问题；榜单计数分别绑定各自榜单，商城主内容增加响应式左右留白并略微扩大卡片间距。
- 源码 `0.9.32` 已由 PR [#1727](https://github.com/AI-Scarlett/DSH-Store/pull/1727) 合并，修复完整目录搜索误命中审核原因和其他内部说明的问题：两字及更短的查询只匹配插件标识、GitHub 仓库和搜索词；较长查询再匹配用途描述；结果按名称、包名、仓库和关键词相关度排序。该修复包含在本次固定到 Catalog 的 `0.9.35` 中。
- 源码 `0.9.33` 已由 PR [#1728](https://github.com/AI-Scarlett/DSH-Store/pull/1728) 合并：响应式铺开商城导航，提供 DSH 官方组件与已安装插件只读视图；审核建议改为白话说明、技术原因可展开查看，最终安装结果仍以 DSH Desktop 官方管理器为准；必装榜补位项显示类别、可核对星标顺序和未知星标提示。源码 `0.9.34` 将官方插件与已安装插件收纳到“本机插件”下的两个子 Tab，并进一步拉开主导航间距。源码 `0.9.34` 已由 PR [#1729](https://github.com/AI-Scarlett/DSH-Store/pull/1729) 合并并于此前固定到 Catalog；源码 `0.9.35` 已由 PR [#1731](https://github.com/AI-Scarlett/DSH-Store/pull/1731) 合并，本次 Catalog 固定该版本。真实 Desktop 的新界面仍需加载后单独验收。
- 源码 `0.9.35` 修正 `0.9.34` 导航在宽屏被等分拉伸、入口散开的布局；标签改为固定间距并按屏幕宽度换行。“本机插件”中的官方插件与已安装插件使用单独的二级 Tab。完整目录、推荐榜与必装榜恢复 DSH Desktop 适配声明筛选，明确区分“已声明适配”与“未声明”，未声明不表示不兼容。该版本已固定到 Catalog；真实 Desktop 中的筛选和导航仍需回归验收。
源码 `0.9.28` 修复旧版商城无法提交自身更新的问题：只要 DSH 清单确认安装的是同一 Store 仓库且当前版本低于 Catalog 固定版本，更新入口就会把目标固定 Commit 直接交给 DSH `installBundle()`，不要求旧安装来源可解析为完整 Commit，也不调用 `removeBundle()`。DSH 明确拒绝时保留其错误；不确定结果只核对一次，不会重试。该修复包含在源码 `0.9.29` 中，并已通过独立 Catalog 发布；截至本次发布，Catalog 固定至 `0.9.44`。
通过 DSH 官方 CLI 安装 Catalog 当前固定的 `0.9.50` Commit：

```bash
dsh plugin --profile web add --ignore-scripts --config.auto-install-peers=false 'git+https://github.com/AI-Scarlett/DSH-Store.git#cd3cc83514412bd30fa7ce21086f38cb2a0431a2'
```

这条命令会修改目标 Profile 的依赖、锁文件、工作区文件、`node_modules` 和 Bundle 列表。
不要把 Commit 换成 `main` 等浮动分支，也不要绕过 DSH CLI 直接运行 pnpm 或手工编辑
Profile。命令失败时请保留完整错误和安装前备份，不要连续重复执行。

历史引导固定点 `git+https://github.com/AI-Scarlett/DSH-Store.git#0bc733064bfc8ff16f6e8144188a7ac563092e12`
对应 `0.8.5`，仅供历史审计；它不是当前安装入口，不能用于 RC.1 / RC.2。

### 重启与验收

1. 运行 `dsh --profile web --dump-config`，确认配置可以成功合成；
2. 在商城中用独立计划安装随包提供的 DSH Guardian；它由 macOS launchd 在 DSH 进程外运行，
   不是另一个普通 DSH 插件。安装器会先验证新 Guardian 的独立心跳，再在 HTTP 响应返回后交接旧
   Host；验证失败会恢复 Guardian 文件且不关闭当前 Host；
3. 包操作完成后，商城会明确标记“待重启”。只有 Guardian 心跳正常时才允许生成一次性的
   `RESTART DSH <profile>` 计划；
4. Guardian 是 DSH web Profile 的唯一启动所有者。启用后不要再手工运行 `pnpm dsh web` 或
   `dsh web`，否则第二个实例会因争抢 `127.0.0.1:3080` 而以 `EADDRINUSE` 退出；
5. Guardian 同时验证首页 HTTP、商城 runtime API、Profile 和 Boot ID；只有身份一致并持续稳定
   30 秒才判定健康。连续探测失败才执行有界重启，5 分钟内最多失败 3 次；
6. 页面检测到新的 Boot ID 后重新读取插件清单与健康报告，只有通过才显示“已重启并生效”；
7. 如果安装、重启或页面显示异常，请在
   [GitHub Issues](https://github.com/AI-Scarlett/DSH-Store/issues) 提交原始错误，
   不要提交凭据、完整 Profile 文件或环境变量。

安装完成后，从商城发起的安装、更新、迁移、停用、启用和卸载才会进入一次性计划、
精确确认、Profile 前置哈希、备份、健康检查和失败回滚流程。

### 官方 Desktop

官方 Desktop 使用独立的 `desktop` Profile 与应用自身的插件管理器。源码 `0.9.27` 将 DSH Store 注册为 root `main` 面板，并在首页左侧 `sidebar.panellist` 添加“插件商城”入口；原设置分区继续保留。页面标题为 `插件商城（DSH-Store）`，保留内部包 ID `dsh-safe-plugin-manager`。商城以官网同源的完整目录展示公开发现索引、Catalog 主索引和候选记录，并通过官方 `pluginManager` Remote 读取 Desktop 已安装清单和当前 DSH 版本。源码 `0.9.29` 将目录数据与 DSH 安装清单独立加载；即使安装清单读取失败，完整目录仍可浏览和搜索，但状态依赖的安装管理动作会明确禁用。搜索预建全量索引；`0.9.32` 排除审核原因等内部说明，并优先显示名称、包名、仓库和关键词命中。搜索和筛选固定在单一可滚动面板顶部，避免嵌套滚动。源码 `0.9.30` 为公开 DSH 插件目录记录提供 GitHub 默认分支直装入口，覆盖未收录与候选记录；每次提交前展示来源并要求确认，Store 审核状态和 DSH `inspect` 只作提示，最终接受或拒绝由 `installBundle()` 返回决定。Catalog 审核条目仍保留固定 Commit 安装/更新流程。源码 `0.9.31` 将推荐榜与必装榜计数分别绑定各自列表，并为商城内容增加响应式左右留白。源码 `0.9.33` 将主视图 Tab 按可用宽度铺开，并把 Desktop 报告的官方组件和用户已安装插件分成只读视图；`0.9.34` 将两者收纳到“本机插件”下的子 Tab。`0.9.35` 修正宽屏导航标签被拉开、换行混乱的问题，并在完整目录与两类榜单中恢复 Desktop 适配声明筛选。商城审核提示提供通俗解释和可展开的技术原文，未知星标数会明确标出，不会拦截已确认的 DSH 安装请求。普通第三方 GitHub 插件更新时，用户逐次确认后由 DSH 官方管理器执行 `removeBundle()`，再提交新的固定 Commit 给 `installBundle()`；若 DSH 返回 `stop-profile`，按官方更新流程继续提交安装。源码 `0.9.28` 修复商城自身更新门禁：仅限精确的 Store 包名和规范仓库，按已安装版本判断是否存在更高 Catalog 版本；旧来源没有完整 Commit 时仍将目标固定 Commit 交给 DSH `installBundle()`，不调用 `removeBundle()`，并以 DSH 返回和一次安装清单回读判断结果。普通第三方更新的旧 Commit 校验、移除、恢复及不重试规则保持不变。Web 管理操作继续执行原准入策略。Catalog 当前固定 `0.9.42` / `8e51ce905767338a1e7606926ad09b749fc308db`；0.9.42 修正 Client Remote 依赖并增加推荐榜后台手动管理。真实 Desktop UI 尚未验收，Catalog 仍只声明 `web` Profile。源码 `0.9.36` 将统一左侧“插件商城”标签与 DSH Desktop 插件列表中的品牌图标；Catalog 更新后仍需在真实 Desktop 安装并确认显示。源码 `0.9.37` 优化 Desktop 插件商城与安装确认弹窗界面视觉协调度；源码 `0.9.38` 进一步修复多维筛选下拉框（分类、Desktop 适配、审核状态）文字被下半部裁剪截断的问题，规范 `styles.select` 的垂直内边距与基线高度，消除文字露出一半的缺陷，保持与 DSH 官方安装器及 Desktop Profile 校验语义完全一致。
`0.9.21` 中，客户端适配标识和 Catalog 的 DSH 兼容记录只作参考，不决定第三方插件能否安装；商城自身和 DSH 官方组件仍受保护。可管理的第三方条目交由 DSH Desktop 官方管理器处理；Git 源的 `inspect` 结果作为预检提示，实际包的 DSH 版本/peer 兼容性由 `installBundle` 作最终判断。官方拒绝码和兼容要求会显示在商城中。安装、更新、卸载和
Bundle 启停通过 DSH 官方 `inspect`、`installBundle`、`removeBundle`、`setBundleEnabled` 执行；每次操作
都显示 Catalog 包名与完整固定 Commit 并要求确认。卸载还要求 DSH 标记该 Bundle 可移除，且本机已安装
来源与 Catalog 仓库一致。启停只使用官方 Bundle Profile Patch 管理接口，不调用 Loader/Fiber API。
超时或结果不确定时商城刷新清单且不会自动重试。所有操作仅针对 DSH 自己的 Desktop Profile，不会误写
`web` Profile，也不会让固定 `3080` 端口的 Guardian 接管 Desktop。候选发现和健康报告仍由标准 DSH Web 管理器提供；Desktop 的安装、启动状态以官方插件管理器返回值为准。真实 Desktop 上已核验 `0.9.31` 的旧界面；本次 Catalog 更新包含 `0.9.32`–`0.9.35` 的商城改进。真实 Desktop 尚未载入 `0.9.35`，新搜索筛选与导航的安装和界面验收尚未完成，因此 Catalog 仍只声明 `web` Profile。

## 当前概况

| 项目 | 当前状态 |
| --- | --- |
| Catalog 固定版本 | `0.9.50`（完整目录数据源改为 GitHub 项目，去掉网站来源与官网外链；DSH 0.2.2-rc.3–rc.5 与 Node.js `>=24.9.0` 不变，真实 Desktop UI 与回滚未验收） |
| 收录条目 | 以 GitHub `registry/catalog-index.json` 的实时 `entries.length` 为准 |
| Catalog 审核通过 | 以实时 Catalog 中 `status: approved` 的条目数为准 |
| Desktop 可交由 DSH 检查 | Catalog 项使用固定 Commit；公开 DSH 插件目录项使用规范 GitHub 仓库；每次操作经明确确认，Store 审核状态与兼容建议不决定 DSH 的最终结果 |
| Store 未准入 / 下架 | 以实时 Catalog 的 `blocked` / `unlisted` 状态及 `statusReason` 为准；这不是 DSH 安装结果 |
| 分类 | Catalog 22 个；官网发现页当前快照 19 个（随官网索引变化） |
| 推荐 | 商城“只看推荐”与官网推荐榜共享公开作者互动名单，完整分页；推荐不改变审核或安装资格 |
| 目录来源 | GitHub 仓库 + 不可变 Commit |

桌面端目录中的“客户端适配”标识独立展示插件是否声明支持 DSH Desktop；收录不强制要求该声明。标识为已适配不代表当前 DSH 版本兼容，也不代表真实 Desktop Profile 安装已验收。

`0.9.15` 延续官方 DSH 最新三版 `0.2.1-rc.4`、`0.2.1-rc.5`、`0.2.2-alpha.2` 的精确兼容记录。`0.2.1-rc.5` 于 2026-10-29 发布到 npm 的 `next` 和 `latest` 标签，官方 `dsh-v0.2.1-rc.5` GitHub Release 于 2026-10-30 发布。三个注入 UI 客户端包均发布了 `0.2.1-rc.5`，而独立 `@deepseek-ai/dsh-client-runtime` 仍停在 `0.1.1-rc.2`，因此只更新确有发布的三个 UI peer。`0.2.2-alpha.2` 仍是语义版本最高项并要求 Node `>=24.9.0`。隔离 CLI/CI 对已覆盖版本完成安装、启动、卸载和 Profile 还原；降级回滚保持 `unknown`。

`0.9.36` 将 DSH Store 图标加入插件包，并补齐官方 DSH `0.2.2-alpha.3` 的精确安装兼容声明。此次首轮发布矩阵发现新官方版本被 `engines.dsh` 范围拒绝；确认五个注入 UI peer 均已发布 alpha.3 后，更新精确 peer 范围。alpha.3 在一次性 Profile 中已通过安装、启动、认证 API、卸载和 Profile 精确还原；跨平台/pnpm 矩阵由本次源码 PR CI 验收，降级回滚仍为 `unknown`。独立 `@deepseek-ai/dsh-client-runtime` 没有 alpha.3 发行版，因此不增加不存在的 Peer 版本。

`0.9.42` 纠正客户端静态依赖声明。经官方 `0.2.2-rc.1` 依赖树与本机 DSH Desktop `0.2.2-rc.1` 应用包核对：`@deepseek-ai/dsh-client-runtime` 在 `0.1.1-rc.2` 之后停止发布，且在 CLI/Web 运行时与 Desktop 应用包中都不存在；而真正提供 `remote` 服务并挂载 `pluginManager` Remote 命名空间的 `@deepseek-ai/dsh-api-remotes` 两个宿主都存在，官方 `@deepseek-ai/dsh-client-ui-plugin-manager@0.2.2-rc.1` 也正是声明它。商城原声明的 `dsh-client-runtime` 只留下一条无法解析的依赖边，加载器会跳过它，因此这是依赖声明纠正而非崩溃修复；真实 Desktop 界面验收仍单独进行。官方 `pluginManager` Remote 的 `listBundles`、`inspect`、`installBundle`、`waitForInstall`、`removeBundle`、`setBundleEnabled` 在 `0.2.2-rc.1` 全部保持原样，`settings.section`、`sidebar.panellist`、`main` 三个槽位契约也未变。

`0.9.44` 修复 Desktop Catalog 请求中止时将浏览器 `AbortError.code` 数值误当字符串错误码、最终退化为 `DESKTOP_OPERATION_FAILED` 的问题。目录先请求 GitHub Raw；网络失败、HTTP 错误或超时时再尝试 GitHub Pages 镜像，并对镜像响应执行相同的大小、URL 和 Catalog 结构校验。界面会标明当前使用 Pages 镜像。Catalog 固定在 Commit `7496798b1e05f758a9f4d6287d7186d09570014d`；真实 Desktop Profile 尚未更新，UI 仍未验收。

`0.9.44` 修复 Desktop「官网完整目录」在慢速网络下始终读不出来的问题。官网发现索引 `registry/discovery-index.json` 约 10.4 MB（gzip 后约 2.5 MB、24,171 条），旧实现有三处缺陷：其一，目录文档用 `cache: 'no-store'` 读取，绕过了 CDN 提供的 `max-age=300` 与 `ETag`，每次刷新都从零下载；其二，目录、Catalog 主索引与候选记录同时下载，分抢同一条链路，把体积最大的发现索引拖到全部下载结束才到达；其三，读取期间面板渲染空列表，看起来像加载失败而不是加载中。Catalog 与目录请求的固定预算（12 秒 / 45 秒）也小于这两份文档在慢速链路上的实际耗时。现在发现索引与候选记录走 HTTP 缓存，发现索引由宿主按 6 小时 TTL 落盘缓存后经 `/api2/dsh-safe-plugin-manager/directory` 提供，客户端优先读宿主缓存并保留直连回退；目录在读取期间先显示 Catalog 记录并显示已等待秒数；远端文档读取改为按体积设定上限，区分超时与停滞并停止把浏览器数值 `code` 当作错误码。Catalog 主索引与榜单文档仍不缓存：它们分别被新鲜 Catalog 的 `registry.indexSha256` 和榜单摘要互相钉死，缓存副本可能与被校验对象不一致。真实 Desktop Profile 更新与 UI 验收仍单独进行。

`0.9.45` 修复 Desktop 推荐榜与必装榜因榜单条目携带 `packageName` 字段而校验失败（DESKTOP_RANKING_ENTRY_0_INVALID）的问题。该字段在后台榜单管理增强时被加入数据模型，桌面端校验白名单未同步收纳导致报错；现已同步支持可选 `packageName` 及其安全格式校验，并在榜单行构建中优先复用。

`0.9.37` 优化 Desktop 插件商城与安装确认弹窗界面视觉协调感；
- `0.9.38` 修复多维筛选下拉选择框（分类、客户端适配、审核状态）在固定高度下文字垂直基线被下半部截断只露出一半的视觉缺陷，规范 `styles.select` 上下 padding 为 0 并保证充足右侧下拉图标安全间距。

官方 DSH `0.2.2-alpha.2` 提供供 Client 使用的 `settings.section`、`pluginManager.listBundles`、`inspect`、`installBundle` 和 `waitForInstall` Remote 契约。Store `0.9.13` 使用独立设置分区、精确版本门控和 DSH 官方安装器；商城仍不接管 Desktop 生命周期，也不把 Web Profile 操作送入桌面环境。真实 DSH `0.2.1-rc.5` 只读验收已确认左侧 `DSH-Store` 独立入口可见；`0.9.14` 未声明 `remote.pluginManager` 模块依赖，导致目录显示 `DESKTOP_PLUGIN_MANAGER_UNAVAILABLE`。`0.9.15` 已补上该依赖声明并通过隔离 Desktop 契约测试，但真实桌面端更新与重启验收仍待完成。Catalog 当前仅声明 `web` Profile。

`0.9.3` 将官方 Desktop 绑定到其实际 Profile，并在服务端拒绝不受支持的商城写入、Guardian 与重启操作；商城界面明确展示只读模式。版本面板从 Desktop 内置的官方 DSH 包读取当前版本，不提供修改桌面应用运行时的 npm 命令。`0.2.0-rc.2`、`0.2.1-alpha.1`、`0.2.1-alpha.2` 已在 PR 的一次性 Web Profile 中完成安装、启动、卸载和精确回滚验证。`@deepseek-ai/dsh-client-runtime` 的 0.2.x 尚无独立 npm 包，但其精确 Peer 版本声明是官方 Host 安装前检查的契约；移除后一次性 Profile 安装在最新三版均失败。源码、Catalog、生产站点和真实 Desktop 界面各自需要独立验收。

`0.8.14` 修复“开发者提交了新代码但没有提升插件版本号”时新用户无法安装新代码的问题：自动任务会把同版本的新 Commit 纳入与正常版本更新相同的固定源、身份、许可证、Bundle、权限和最新三个 DSH 版本兼容审查；通过后移动 Catalog 的完整 Commit 固定点，因此未安装用户会直接安装审核后的新 Commit。已经安装相同版本的用户不会在商城里收到覆盖式更新，商城只展示 Catalog 固定 Commit 与 GitHub 手动命令，并明确说明该操作不受商城备份、健康检查和失败回滚保护。真正提升 SemVer 的版本仍使用商城事务更新。

`0.8.13` 适配官方 DSH `0.1.2` 预发布系列的浏览器令牌认证：Guardian 现在把未认证根路径的预期 `401` 视为 Web 端口存活，但仍必须通过商城运行时接口核对 Profile 与 Boot ID，不能把未知占用者误认成 DSH。当前官方最新预发布版是 `0.1.2-rc.1`，商城按 `0.1.2-alpha.4`、`0.1.2-alpha.5`、`0.1.2-rc.1` 维护动态三版本窗口；没有精确证据的字段保持 `unknown`，不会由版本范围猜测成已验证。无生命周期脚本插件更新保护和独立 launchd Guardian 交接器保持不变。

`0.8.11` 修正分表发布的历史客户端回归：`registry/catalog.json` 继续作为低于 2 MiB 的 schemaVersion 1 兼容桥，但现在为每个索引条目保留旧版验证器、搜索、权限展示和固定来源操作所必需的有界字段；因此尚未升级的 0.8.5–0.8.7 客户端也能看到完整目录，而不是只看到商城自身。长证据摘要、逐版本操作记录和其他详情仍只存放在独立详情文件中。公共 watchdog 同时从详情文件水合商城 Commit，避免把三个正常修复入口误报为失败。

兼容桥会省略旧版验证器可准确还原的空 `unknown` 证据记录；仅当完整目录逼近 2 MiB 上限时，按固定级数减少旧客户端的搜索别名。每条插件的身份、状态、原因、兼容性、权限和固定 Commit 仍保留，v2 索引与详情继续保存完整搜索词及证据。超出上限且无法安全压缩时自动化仍会停止，不发布截断目录。

`0.8.9` 把 Catalog 分成三层：`registry/catalog.json` 是旧版兼容桥，并用 `indexPath`、SHA-256、字节数和条目数固定下一层；`registry/catalog-index.json` 是完整轻量主索引，只承载插件编号、中英文名称、版本、推荐标记、顺序、GitHub 地址及有界分页辅助字段；`registry/catalog/details/<插件编号>.json` 保存权限、兼容性、完整证据和安装信息。新商城验证桥接摘要后读取索引，并且每页只懒加载 20 个详情；桥、索引或详情身份不一致时失败关闭，不会混用远程索引与本地详情。兼容桥和主索引上限均为 2 MiB，单详情上限为 512 KiB。`0.8.8` 先把旧的单体 Catalog 读取上限有界提高到 4 MiB，作为迁移过渡。

`0.8.10` 为历史安装增加 Catalog 固定的官方安全修复器和双站 `/repair/` 页面。修复器只接受
完整 Git Commit 和交互式确认，备份 Profile 后通过官方 DSH CLI 使用
`--ignore-scripts` 更新，不执行任何第三方生命周期脚本；配置合成失败会恢复 Profile 和依赖。
Guardian 可用时，修复器会写入可回滚冷启动记录、请求重启并等待新的 Boot ID 稳定；没有
Guardian 时明确停在“等待安全重启”，不把包更新误称为运行验收。修复页只有在 Catalog Pin
完成后才显示命令，避免源码 PR 与目录固定之间出现可执行的浮动窗口。

### 历史用户保留与更新路径

- 已安装 `0.8.5`、`0.8.6` 或 `0.8.7` 的用户仍可读取低于 2 MiB 的 `registry/catalog.json` 完整兼容目录，正常看到全部条目，并从商城自身条目发现固定 Commit 的最新修复版本；三个历史版本的原始 Catalog 验证器、搜索和更新卡片逻辑均有回归测试覆盖。
- 更新到 `0.8.8` 后，商城仍可读取兼容目录；更新到 `0.8.9` 及之后版本后，则验证并使用轻量主索引和按页详情懒加载。无论从哪个历史版本升级，都不依赖浮动分支或未知生命周期脚本。
- `0.8.9` 验证 `indexPath` 与 SHA-256 后读取完整索引，后续 Catalog 增长不会再次堵住商城自身的更新入口。
- 所有真实 Profile 更新仍使用商城已有的一次性计划、精确确认、官方 DSH CLI 固定参数、前置哈希、备份、健康检查和失败回滚；GitHub 发布不会自动修改任何已安装 Profile，也不要求执行未知修复脚本。
- `0.8.12` 起，Catalog 声明为无生命周期脚本的所有插件在安装、更新和迁移时都会加 `--ignore-scripts`；只有 Catalog 明确列出的目标插件脚本才使用仅限该包的 `--allow-build=<package>`。因此历史用户修复商城后，更新其他插件也不会再被 Profile 中无关 Git 依赖的 `prepare` 阻断。
- `0.8.14` 起，同版本新 Commit 审核通过后只改变新安装的固定来源；已有安装不会出现商城“更新”按钮，用户如确实需要覆盖，只能复制界面显示的 GitHub 完整 Commit 命令自行操作，并自行承担备份、重启和回滚。

`0.8.7` 把自动更新、商城兼容展示和 Catalog 门禁统一到官方 npm `latest`/`alpha`/`beta`/`rc` 最高有效通道，排除 `next` 独占和 deprecated 版本，并动态要求最新三个 DSH 版本的精确兼容证据；旧版本独占或全为 unknown 的已上架插件会被可逆地下架并进入不可安装复核候选。商城自身的自动审查允许单个运行文件最多 4 MiB、总运行文件最多 8 MiB，其他插件继续使用更严格的通用上限；Owner Report 的各明细表最多展开 20 条，完整记录保留在 Run Artifact。`0.8.6` 增加稳定版与官方预发布标签的联合检查。`0.8.5` 增加旧版商城自举更新桥：Catalog 仍保留 `partial` 的真实语义，但可以用 `status: unknown` 加 `evidenceStatus: partial` 的 schemaVersion 1 兼容编码发布。0.8.2 会保守地把这些记录显示为“未知”，不会再因为不认识 `partial` 而拒绝整个目录；当前版本则继续显示“部分验证”。这样已安装用户可以直接在商城里看到固定 Commit 的管理器更新，经过一次性计划、确认、备份和健康检查后更新，再由 Guardian 引导重启，不需要手动运行 CLI。

`0.8.4` 是 `AI-Scarlett/DSH-Store` 的规范仓库迁移版本：运行时 Catalog、候选库、Bundle 默认配置、静态商城、提交入口、自动化策略、部署脚本和 Pages 监测均使用新地址。npm 包名和 DSH Bundle 入口仍为 `dsh-safe-plugin-manager`。

`0.8.3` 修复远端 Catalog 使用“部分验证”（`partial`）证据时被旧枚举误判为 `CATALOG_INVALID`、进而回退内置快照的问题。运行时仍然先验证 GitHub Raw Catalog；未知或畸形内容仍会失败关闭并清楚标记为内置快照。此兼容修复以新的 SemVer 发布，避免同版本源提交无法被商城更新流程识别。

`0.8.2` 延续每页 24 条的有界加载和来源排序，并新增动态 DSH 兼容矩阵：最新版本从官方 npm Registry 读取，失败时退回目录版本且不阻塞插件列表；只有精确目录证据显示“兼容”，仅命中声明范围的新版本显示“范围支持·待验证”，生命周期证据继续保持未知。该版本还新增所有标签页常驻的 Boot Guard：插件更新或 Guardian 重启后先校验新 Boot ID、Guardian `healthy` 状态和首页资源，连续稳定后再用带 Boot 参数的新 URL 恢复；`BroadcastChannel` 同步多标签页，轮询作为降级，同一 Boot 只导航一次；推荐条目在默认排序中置顶，可信安装支持“只看推荐”筛选，同版本源仓库提交不再误报为插件升级阻断。

商城已经在真实 DSH `web` Profile 中完成只读扫描、GitHub 在线目录刷新、配置合成、
Host API 和设置页显示验证。单元、契约和事务测试已通过；真实生产 Profile 的完整
“安装—重启—停用—启用—更新—卸载—回滚”闭环仍是独立验收项，不能由测试结果替代。
<img width="1200" height="1103" alt="01_DSH插件商城总览" src="https://github.com/user-attachments/assets/2070b56a-fa3a-4fc1-b7fd-5926015887e4" />
<img width="1200" height="1323" alt="02_DSH插件权限详情" src="https://github.com/user-attachments/assets/dff94448-5dcd-4542-b5d5-39b040b8cd41" />
<img width="1200" height="1098" alt="03_DSH操作预览与确认" src="https://github.com/user-attachments/assets/5eb4f589-21c5-4ced-8133-a22bc6baeb49" />

## 功能介绍

### 插件发现与分类

- 将 `registry/candidates.json` 候选发现库与 `registry/catalog.json` 可信安装库物理隔离；候选条目没有包名、安装路径、入口 ID、权限或安装动作，必须经过固定 Commit 审核后才能晋级；
- 从 GitHub 在线目录读取插件，网络失败时只回退到随包发布的已知快照；
- schemaVersion 1 兼容桥和 v2 主索引都保持在 2 MiB 内，单个详情文件保持 512 KiB 上限；迁移期单体 v1 Catalog 仍可在 4 MiB 内读取；超限、网络失败或完整性不一致时失败关闭并标记回退原因；
- 按名称、包名、分类或 GitHub 仓库搜索；
- DSH 内嵌商城由 Host 每次最多返回 20 个条目，搜索、分类和翻页都使用有界响应；候选发现库只在打开候选视图后读取；
- 公共商城使用 20 条一页的上一页、页码、下一页导航；完整目录不再内嵌到 HTML，避免首屏解析兆字节级脚本数据；主索引与详情文件可分别缓存和读取；
- 支持 22 个分类筛选、推荐置顶、可信安装中的“只看推荐”筛选，以及 Catalog 审核状态筛选；Desktop 的 DSH 委托安装资格另按固定来源和保护边界判断；
- 默认按照 approved、推荐、官方最新 DSH 的精确兼容证据、范围支持待验证、GitHub 固定来源更新时间和安装量依次排序；范围不支持、证据未知或长期未更新的条目依次排在后面；
- 目录中的安装目标固定到 40 位 Git Commit，不接受 npm-only、任意下载地址或浮动分支；
- 商城页面和 DSH 内置界面共享同一组 `catalog.json` 兼容桥、`catalog-index.json` 主索引和独立详情文件。

### 四级可信证据

- **Discovered**：只证明项目已被发现或进入可信目录，不代表能够安装；
- **Installable**：必须有固定 Commit、标准 Bundle、明确入口和可复现的静态安装证据；
- **Runtime Verified**：必须绑定具体 DSH 版本、系统、Profile、时间和公开证据，单元测试不能替代；
- **Security Reviewed**：只表示指定方法和证据范围内完成了代码风险审查，不承诺代码绝对安全；
- 任何缺少公开证据的状态都保持 `unknown`，`approved`、作者声明、Stars、推荐或推广位都不会自动提高证据等级；
- `promotionIndependentOfVerification` 是目录的强制信任策略：推广只能改变曝光，不能改变审核结论、兼容性或安全状态。

### 安装与生命周期管理

- 安装 GitHub 目录中的标准 DSH Bundle；
- 不依赖商城服务端巡检全部仓库：仅在用户本机按需检查已安装插件或用户主动选择的插件；
- 从插件 GitHub 默认分支解析最新完整 Commit，绝不直接安装浮动 `main`；
- 安装前在该 Commit 上核对版本、许可证、Bundle Patch、入口 ID、生命周期脚本和变更中的权限信号；
- 更新差异展示旧/新 Commit、提交跨度、文件新增/删除/修改、增删行、网络主机、文件/命令/凭据风险信号和 DSH 官方目录触碰；页面不返回源码 Patch 正文；
- 低风险候选可以生成固定 SHA 更新计划；高风险候选在本机展示权限、脚本、依赖和代码变化，由用户逐次确认是否更新；
- 修改 DSH 原生代码、冒用 `@deepseek-ai/*`、停用/覆盖受保护组件或来源与安装契约不可验证的候选，商城禁止安装/更新，只显示不受商城保护的 GitHub 外部入口；
- 停用、启用和卸载第三方插件；
- 识别 `link:`、`file:`、`workspace:` 等本地开发来源，并单独提供“迁移到商城版”；
- 识别并标记不是通过本商城安装、来源漂移或与目录 Commit 不一致的插件；
- 商城自身仅允许更新，禁止停用和卸载。

### DSH 版本检测

- 商城标题右侧显示当前运行中的 `@deepseek-ai/dsh` 版本，并按需读取 npm 官方 Registry 的最新版本；
- 检测使用 10 分钟缓存、请求超时、响应大小与包身份校验，失败不会阻断插件目录；
- 发现旧版本时提供官方 Release 和固定目标版本的 `npm install --global @deepseek-ai/dsh@<version>` 复制入口；
- 官方 DSH CLI 尚无自升级子命令，因此商城不会静默执行全局 npm/pnpm，也不会对源码工作区运行 `git pull` 或修改 DSH 源码。

### 安全事务与失败回滚

- 所有页面加载、搜索、目录刷新、健康检查和计划生成均为只读操作；
- 每次写操作都先生成一次性计划，展示目标 Profile、固定 Commit、生命周期脚本、
  影响文件和精确确认语；
- 执行前检查 Profile 文件哈希并获取文件锁，防止并发修改；
- 通过官方 DSH CLI 使用固定参数数组执行包操作，不拼接 Shell 命令；
- 写入前创建备份，完成后执行配置健康检查，失败时自动回滚；
- 永久保护 DSH 源码、官方包、官方插件清单、用户 Patch 区块、会话、设置和凭据。

### 商城内置 DSH Guardian

- Guardian 随商城发布，但复制到商城自己的持久状态目录并由 launchd 独立运行；DSH
  启动失败时不依赖 Host Plugin 或设置页存活；
- 安装 Guardian 仍需一次性计划、精确确认和文件哈希预条件，并明确展示将替换的启动任务；先验证
  新 Guardian 的 launchd 注册、随包文件哈希和新鲜心跳，HTTP 响应成功后才延迟交接旧 Host；
  验证失败会恢复原 Guardian 文件且不关闭当前 Host；
- 使用固定参数数组启动 DSH，不使用 `bash -c`，记录心跳、启动状态、失败次数和熔断状态；
- 将管理器验证过的命令 PATH 固化到 Guardian 配置；即使 launchd 与 Node 运行时 PATH 中没有
  Homebrew，启动与离线依赖恢复仍能从全局 DSH CLI 安装位置找到可执行的 `pnpm`；
- Guardian 是 DSH web Profile 的唯一启动所有者；商城不再提供会启动第二个实例的复制命令；
- 健康判定要求首页 HTTP 和 `/api2/dsh-safe-plugin-manager/runtime` 同时成功，并核对 Profile 与
  Boot ID。单纯能连接 3080 端口不再代表 DSH 健康；
- 端口若由外部 DSH 或未知进程占用，Guardian 会明确报告未持有所有权并停止启动，不会杀死、
  冒充接管或再启动一个 DSH；
- 重启前扫描 Profile Patch 与所有已安装 Bundle Patch 的入口 ID；发现重复入口时将包操作
  判为不健康并立即恢复事务备份，不关闭当前 Host；
- Guardian 连续失败会打开熔断并保留脱敏故障摘要，不会把“端口暂时出现”误报成插件已健康。
- Guardian 将端口、首页 HTTP、runtime 身份、耗时、响应字节数和重启判断写入商城自己的
  `probe-log.jsonl`。失败探测逐次记录，健康探测每分钟采样；不保存响应正文、Profile 内容或
  凭据。日志仅保留 24 小时，并额外限制为 4 MiB，清理失败不会中断 Host 监督。
- 商城会比较随包 Guardian 与已部署守护文件的 SHA-256；版本漂移时禁用一键重启，并要求
  用户通过新的单次计划和精确确认升级 Guardian。

### 健康检查与来源识别

- 检查 Profile 清单、依赖、管理器托管 Patch、DSH 配置合成与冷启动入口 ID 冲突；
- 合并 Bundle 和依赖信息，显示已安装版本、声明来源和官方/第三方属性；
- 区分“已验证”“部分验证”“商城不可安装”和“尚未验证”，不把声明态当成运行态；
- 运行态 Loader/Fiber 状态继续以 DSH 官方清单为权威，商城不直接控制官方运行时。

### 插件详情与权限画像

- DSH rc.7–`0.1.1-rc.2` 中使用同一套官方 `ModuleLoader`、`settings.plugins.tab`、Slots 和 Modal 契约；历史 rc.7/rc.8 使用别名，新版本使用完整版本键避免歧义；
- 使用紧凑的响应式卡片、状态圆点、清晰的操作区、无障碍列表语义和每页 20 条的分页导航；
- 每张商城卡片可打开详情弹窗，集中显示插件类型、安装来源和许可证；
- 列表与详情均显示由 GitHub 仓库链接可靠派生的发布者账号；组织仓库显示组织账号，
  不把它误写成具体个人开发者；
- 展示权限等级，以及文件、网络、命令和凭据访问范围；
- 展示外部依赖、审核状态、DSH/Node.js 版本、系统和 Profile 兼容性；
- 公开矩阵只保留仍有公开发行物的 rc.7、rc.8 历史别名，后续发布使用完整 SemVer；卡片实时展示最近三个完整版本，详情展示目录已知版本及安装、启动、卸载、回滚证据；缺少精确真实验收时显示未知；
- 字段来自 GitHub 目录固定 Commit 的 manifest、README 与代码信号；无法确认时显示
  “未知”或“未声明”，不会用本地猜测覆盖目录数据；
- 自动扫描、人工检查和作者认证只表示元数据核验层级，均不等于安全审计。

### 上下架、推荐与安装计数

`0.9.6` 的作者互动推荐由 `registry/community-recommendations.json` 提供公开提交/回复链接、不变用户 ID 和时间，覆盖全部互动插件；商城每页 20 项，官网推荐榜每页 30 项。已退出、停止展示或不是插件的项目排除。待审、blocked、unlisted 和 rejected 项目可按各自审核状态展示，不授予安装资格。官网另保留星标推荐和明确标注的工具展示位。

- `approved`：正常上架并允许生成安装计划；
- `blocked`：Catalog 不视为已审核；在 DSH Desktop 中显示 Store 建议，用户明确确认后可交给 DSH 官方管理器检查固定来源并决定是否安装。Web/CLI 受保护安装仍不放宽。
- `unlisted`：公共商城隐藏，已安装用户仍可停用或卸载；
- `featured: true`：在全部视图和所属分类中优先显示；旧展示标记不会提高任何可信证据；“只看推荐”现在使用上面的作者互动名单；当前推荐 DSH-Store、
  Build DSH Plugin、Agent Workflow 和 Settings Hub；
- 可选安装回执只发送插件 ID 和版本，不发送设备、Profile 或用户标识；默认关闭；
- GitHub Pages 不能直接写回 `catalog.json`，真实计数需要独立匿名聚合服务。
- `0.4.7` 内置幂等安装回执与 Cloudflare Worker + D1 聚合器；只在商城安装、健康检查通过后提交插件 ID、版本和随机事务 ID，不提交账号、设备或 Profile。计数服务未部署或未配置时保持关闭，不显示虚假安装量。

## 使用方式

安装并启动管理器后，在 DSH 中打开：

```text
设置 → 插件 → 插件商城
```

界面包含三个视图：

1. **插件市场**：搜索、分类筛选、查看推荐、安装、更新或迁移；
2. **已安装**：查看来源、版本、商城托管状态，并停用、启用或卸载；
3. **健康检查**：检查 Profile、依赖、托管 Patch 和配置合成状态。

健康检查不会自动替用户批准权限。有待选项时，顶部操作会定位到逐插件权限列表；只有
所有声明权限均明确选择“允许”或“拒绝”后，底部重新检查按钮才会启用，并显示检查中、
完成时间或失败原因。审核选择只保存在当前浏览器，并绑定包名、已安装版本、固定来源、
目录身份和权限声明；版本、固定 Commit 或权限声明变化后会自动失效并要求重新确认。

刷新按钮会重新读取 GitHub `main` 分支上的在线目录。以本地开发链接安装的管理器或
插件不会被普通“更新”静默覆盖；需要先生成并确认“迁移到商城版”计划。迁移只切换
目标 Profile 的依赖来源，不删除或修改原本地项目。

## 开发历程

| 阶段 | 关键提交 | 完成内容 |
| --- | --- | --- |
| 只读原型 | [`5df2f80`](https://github.com/AI-Scarlett/DSH-Store/commit/5df2f80) | 建立标准 DSH Bundle、Profile 只读扫描、Host API 和设置页入口。 |
| 客户端接入修复 | [`e579c18`](https://github.com/AI-Scarlett/DSH-Store/commit/e579c18) | 修复 Client ModuleLoader 初始化并完成真实 DSH 页面验收。 |
| 受控生命周期 | [`ba168e3`](https://github.com/AI-Scarlett/DSH-Store/commit/ba168e3) | 加入安装、更新、启停、卸载的计划/确认/备份/健康检查/回滚事务。 |
| GitHub 目录发布 | [`60f97d8`](https://github.com/AI-Scarlett/DSH-Store/commit/60f97d8) | 建立 GitHub-only 注册表、固定 Commit 来源校验和 GitHub Pages 商城。 |
| 分类商城 `0.3.0` | [`64949b8`](https://github.com/AI-Scarlett/DSH-Store/commit/64949b8) | 加入分类筛选、推荐排序、上下架、安装来源标记和自研四件套。 |
| 推荐规则完善 | [`3c2b9f2`](https://github.com/AI-Scarlett/DSH-Store/commit/3c2b9f2) | 将推荐严格限制为 `AI-Scarlett` 自研的四个插件。 |
| 本地来源迁移 `0.3.1` | [`80fefec`](https://github.com/AI-Scarlett/DSH-Store/commit/80fefec) | 将本地开发安装从普通更新中隔离，新增显式“迁移到商城版”流程。 |
| 热门插件扩充 | [`7aaba17`](https://github.com/AI-Scarlett/DSH-Store/commit/7aaba17) | 按推荐清单扩充到 31 个条目和 22 个分类，并为不兼容项目保留展示型阻止。 |
| 插件详情与更新修复 `0.4.0` | [`f3a93c2`](https://github.com/AI-Scarlett/DSH-Store/commit/f3a93c2) | 补齐 31 个插件的权限、许可证、审核与兼容性详情；为商城不可安装项目提供 GitHub 手动入口，并修复 DSH 运行环境中的 pnpm PATH。 |
| 内置 Guardian `0.4.4` | [`ca297cc`](https://github.com/AI-Scarlett/DSH-Store/commit/ca297cc6f68cbe007b07b30815a9811d09f9ffcc) | 将重启切换为商城自带的进程外 launchd Guardian，加入冷启动入口冲突检查、有界重启、熔断和事务回滚隔离。 |
| Guardian 心跳修复 `0.4.5` | [`3f0d117`](https://github.com/AI-Scarlett/DSH-Store/commit/3f0d1177f024bf159532370fa2a3861dc1b4ba83) | 稳定期只执行一次；进入健康状态后持续刷新心跳与稳定时长，避免商城误报守护进程离线。 |
| 健康权限交互修复 `0.4.6` | [`e645ede`](https://github.com/AI-Scarlett/DSH-Store/commit/e645edefe8ece8972d3fd723875b0f49ffeb272b) | 将权限定位与重新检查拆分，补充未选择数量、按钮禁用、检查中和完成/失败反馈。 |
| Guardian 单一所有者 `0.4.8` | [`ed8722b`](https://github.com/AI-Scarlett/DSH-Store/commit/ed8722b20073cb61c7041e3e8eab6e5e10ed6d6d) | 以首页 HTTP 与 runtime Profile/Boot ID 共同判定健康；拒绝接管外部或未知端口进程，连续失败才有界重启，并移除会启动第二实例的 UI 命令。 |
| DSH-Store 与目录扩充 `0.4.9` | [`8a76190`](https://github.com/AI-Scarlett/DSH-Store/commit/8a76190b516258e37ba0604891058c87d979295e) | 英文品牌统一为 DSH-Store，技术支持入口切换到 dsh.store，并将目录扩充到 42 个条目。 |
| rc.7 卡片与提交门禁 `0.5.0` | [`3ca90bf`](https://github.com/AI-Scarlett/DSH-Store/commit/3ca90bf245fe54a097c787c216ad7353d7769ebb) | 修复 Guardian/全局 DSH CLI 的 pnpm PATH，升级响应式插件卡片与发布者展示，并将上架表单简化为 GitHub 地址驱动的自动静态预检。 |
| 本机按需源更新 `0.5.1` | [`9a6e41f`](https://github.com/AI-Scarlett/DSH-Store/commit/9a6e41f7875726f7124d2cfde618df284342e5f3) | 用户本机按需读取插件源 GitHub，解析完整 Commit 并在安装前审核；低风险候选可固定 SHA 更新，高风险或契约漂移返回 Registry 复审。 |
| 本机高风险自主决策 `0.5.2` | [`5e6c2b9`](https://github.com/AI-Scarlett/DSH-Store/commit/5e6c2b9cde9c3992d55a88aa7223da76a5746b78) | 进入已安装页后由用户本机有限并发检查源 GitHub；低风险生成固定 SHA 计划，高风险展示变化并逐次确认，触碰 DSH 原生代码或受保护组件则仅保留不受商城保护的外部入口。 |
| DSH 版本与升级提示 `0.5.3` | [`2655055`](https://github.com/AI-Scarlett/DSH-Store/commit/2655055671fa2dc23a178cc251402bc5748c7e2a) | 在商城标题右侧显示当前 DSH 版本并按需检查 npm 官方最新版；提供固定版本升级命令与官方 Release，同时折叠长说明并保持 DSH 源码不可修改。 |
| 安装诊断与构建许可 `0.5.4` | [`74ca4d4`](https://github.com/AI-Scarlett/DSH-Store/commit/74ca4d4c07a21ae1ac1a5e8372e98097e75565b9) | 将源更新超时映射为稳定错误码，显示脱敏 pnpm 诊断，并仅为已审核且声明安装生命周期脚本的插件传入精确包名构建许可。 |
| Guardian 探针留存 `0.5.5` | [`96590c8`](https://github.com/AI-Scarlett/DSH-Store/commit/96590c863d9c074c8f31c4fed4173f4634354d08) | 记录端口、首页、runtime 身份与耗时的脱敏探针；健康状态采样、故障逐次记录，24 小时/4 MiB 自动清理；部署 Guardian 与商城源码漂移时禁止安全重启，要求走新的确认升级流程。 |
| Guardian 安全交接与健康审核持久化 `0.5.6` | [`8bb4b17`](https://github.com/AI-Scarlett/DSH-Store/commit/8bb4b17836b593ebc29c77882503bc70f759bbc6) | 新 Guardian 先验证独立心跳再交接旧 Host；浏览器本地健康审核按版本、固定 Commit 和权限声明失效；补齐 19 个商城展示名。 |
| 分页和跨 RC 兼容 `0.7.0` | [`7cff780`](https://github.com/AI-Scarlett/DSH-Store/commit/7cff780c00c923b1ca45ceff1d7e26c3e263c969) | DSH Host 目录改为每页 24 条的有界响应，候选库按需读取；公共商城移除 HTML 内嵌完整目录，并将官方客户端契约兼容范围扩展到 rc.5–rc.8。 |
| DSH 0.1.1-rc.1 兼容 `0.8.0` | [`b9be979`](https://github.com/AI-Scarlett/DSH-Store/commit/b9be979ff42deacff5e344e2e5d36c13638c95b9) | 新增无歧义 `0.1.1-rc.1` 矩阵、最新版本排序、旧目录缺键降级和 400 条目录的保守兼容状态迁移。 |
| 动态 DSH 兼容与启动恢复 `0.8.1` | [`9ba80c2`](https://github.com/AI-Scarlett/DSH-Store/commit/9ba80c2cd2456193f2805aacb08d8bb87716e92f) | 从官方 npm Registry 获取最新 DSH 版本且不阻塞目录加载；范围匹配保持待验证，补齐 rc.2 临时 Profile 证据，并让所有标签页在 Guardian 稳定后只恢复一次。 |
| 远端 Catalog 证据兼容 `0.8.3` | [`60579b9`](https://github.com/AI-Scarlett/DSH-Store/commit/60579b9d6b935ca3a207c58e8f3a107b56a3f931) | 接受受契约约束的 `partial` 证据状态，避免可验证的远端目录被旧客户端误判为无效后只能使用内置快照。 |
| Canonical DSH-Store 仓库迁移 `0.8.4` | [`b2b8e01`](https://github.com/AI-Scarlett/DSH-Store/commit/b2b8e01f57cf0bbb3378e46905757e036eec10f6) | 运行时、Catalog、Pages、文档和自动化已统一使用 `AI-Scarlett/DSH-Store`，包名和 Bundle 入口保持兼容。 |
| Agent Reach 适配接入 | [`d37fb46`](https://github.com/AI-Scarlett/dsh-agent-reach/commit/d37fb46edf783446b430d324c68ac911b84a14b0) | 将原生 Python/MCP/Skill 项目封装为无安装脚本的 DSH Skill 适配插件，并明确外部运行时与高权限边界。 |

完整的验证边界与发布证据见 [验证记录](docs/VERIFICATION.md)，产品与架构决策见
[产品需求](docs/PRODUCT_REQUIREMENTS.md) 和 [技术架构](docs/ARCHITECTURE.md)。

## 精选插件与目录说明

`★` 表示当前推荐。推荐不会绕过固定 Commit、来源和风险校验。下表仅为重点条目与
不可安装示例；完整目录、动态 DSH 兼容性和来源更新时间排序以
`registry/catalog.json` 兼容桥、`registry/catalog-index.json` 主索引与 `registry/catalog/details/<插件编号>.json` 详情文件共同构成权威目录；兼容桥保留历史用户的自更新入口，主索引负责定位和稳定分页，详情文件负责完整条目数据。

| 插件 | 分类 | 状态 | 介绍 |
| --- | --- | --- | --- |
| ★ [DSH-Store](https://github.com/AI-Scarlett/DSH-Store) | 插件市场、管理工具 | 可安装 | 本插件商城与安全生命周期管理器；自身仅允许更新，禁止停用和卸载。 |
| ★ [Build DSH Plugin](https://github.com/AI-Scarlett/build-dsh-plugin) | 开发与运行时、工作流、工具能力 | 可安装 | 把插件需求转化为标准 DSH Bundle、审计、发布和商城候选。 |
| ★ [Agent Workflow](https://github.com/xuanyuanzhifeng/dsh-plugin-agent-workflow) | 工作流、会话、可视化 | 可安装 | 按轮次展示模型请求、工具调用、耗时与 Token 统计。 |
| [DSH Codex Shell](https://github.com/Ephemeral-AI-Lab/dsh-plugins/tree/0ff29d7bb4c26e62c8bce9b867965fd2211fa670/codex-shell) | 工具能力、开发与运行时 | 可安装 | 为编码 Agent 提供 Codex 风格的持续终端工具；可执行任意 Shell，安装前必须确认高权限和精确 allowBuilds。 |
| [DSH Chat Import](https://github.com/AI-Scarlett/dsh-chat-import) | 会话与消息、导入迁移 | 可安装 | 将 Claude Code、Codex、ChatGPT、Cursor 等会话导入 DeepSeek Harness。 |
| [DSH CLIAPI](https://github.com/AI-Scarlett/DSH_CLIAPI) | 模型与账号、模型路由 | 可安装 | DSH 的授权中心与自动本地模型路由器。 |
| [DSHLLM API](https://github.com/AI-Scarlett/DSHLLM_API) | 模型与账号、模型路由 | 可安装 | 面向 DSH 的多模态感知模型路由器，需要 DSH CLIAPI。 |
| [Agent Reach for DSH](https://github.com/AI-Scarlett/dsh-agent-reach) | 搜索与网络、工具能力、工作流与自动化 | 可安装 | 为 DSH 挂载 Agent Reach 联网路由 Skill；Python CLI 和渠道依赖需另行安装授权。 |
| [DSH Market](https://github.com/dsh-market/dsh-market) | 插件市场、管理工具 | 可安装 | DSH 内的社区插件市场界面，支持浏览、搜索和插件管理。 |
| [DSH WebUI Market Plugin](https://github.com/Sanqi-normal/dsh-webui-market-plugin) | 插件市场、管理工具 | 可安装 | 在 DSH Web 界面浏览 awesome-dsh-plugin.com 并管理社区插件。 |
| [DSH Better Sidebar](https://github.com/omdsh-dev/DSH-better-sidebar) | 界面增强、工具能力 | 可安装 | 提供文件预览编辑、终端、Git 与子代理工作台侧栏。 |
| [Deep Whale Day Night Theme](https://github.com/GGBond2424648901/deep-whale-day-night-theme) | 主题外观、界面增强 | 可安装 | 提供可切换的日间与夜间主题外观。 |
| [DSH Turn Rewind](https://github.com/Anionex/dsh-turn-rewind) | 会话与消息 | 可安装 | 为 DSH 会话提供回合回退能力。 |
| [DSH Mnemon](https://github.com/omdsh-dev/dsh-mnemon) | 记忆 | 可安装 | 为 DSH 提供持久化记忆能力。 |
| [DSH Vision Toolkit](https://github.com/Anionex/dsh-vision-toolkit) | 工具能力 | 可安装 | 为 DSH 增加图像与视觉处理工具。 |
| [DSH Agent Teams](https://github.com/NanmiCoder/dsh-agent-teams) | 工作流与自动化 | 可安装 | 自然语言驱动的多代理团队协作、依赖任务与消息通信。 |
| [DSH Notification](https://github.com/omdsh-dev/dsh-notification) | 通知与集成 | 可安装 | DSH 回合完成后发送可配置的浏览器桌面通知。 |
| [DSH Command Code Provider](https://github.com/Mars-Sea/dsh-commandcode-provider) | 模型与账号 | 可安装 | 为 DSH 注册 Command Code 模型提供商与模型目录。 |
| [DSH Ads](https://github.com/Nagi-ovo/dsh-ads) | 娱乐 | 可安装 | 添加中文门户广告与英文诈骗广告的恶搞体验。 |
| [DSH At File](https://github.com/omdsh-dev/dsh-at-file) | 文件与输入、界面增强、工具能力 | 可安装 | 在 Web 输入框中提供 Codex 风格的 `@path` 工作区文件引用与搜索。 |
| [DSH GenUI](https://github.com/omdsh-dev/dsh-genui) | 可视化、界面增强、工具能力 | 可安装 | 在助手回复中渲染图表、表单、测验、Mermaid 和 3D 场景等交互式界面。 |
| [DSH Visualize](https://github.com/Nagi-ovo/dsh-visualize) | 可视化、界面增强、工具能力 | 可安装 | 通过工具与内置技能渲染沙箱化的交互式 HTML 可视化卡片。 |
| [DSH OpenPencil](https://github.com/ZSeven-W/dsh-openpencil) | 设计与原型、界面增强、工具能力 | 可安装 | 集成 OpenPencil 多画板预览、交互画布与托管编辑工作台。 |
| [AnySearch for DSH](https://github.com/anysearch-team/anysearch-dsh) | 搜索与网络、工具能力 | 可安装 | 注册 AnySearch 网络搜索提供商与增强搜索工具，需要配置 API Key。 |
| [DSH Gomoku](https://github.com/omdsh-dev/dsh-gomoku) | 娱乐、界面增强 | 可安装 | 在对话界面加入五子棋棋盘、AI 落子路由与模型目录。 |
| [DSH Web UI All](https://github.com/zhu1090093659/dsh-web-ui) | 综合套件、界面增强、工具能力 | 可安装 | 聚合任务板、Git 图、宠物、远程界面、实时统计、SSH、视觉工具与多款皮肤。 |
| [DSH Shortcuts](https://github.com/Ricketts-Guo/dsh-shortcuts) | 界面增强、工具能力、新锐实验 | 可安装 | 提供可录制、可配置的键盘快捷键与权限切换反馈。 |
| [DSH Diagram](https://github.com/hanzhangzzz/dsh-diagram) | 可视化、设计与原型、新锐实验 | 可安装 | 将文章转换为可编辑的 Excalidraw 画布并在会话中持续管理。 |
| [DSH Egress Guard](https://github.com/tancheng33/dsh-egress-guard) | 安全与隐私、工具能力、新锐实验 | 可安装 | 提供出站域名策略、工具结果密钥脱敏和追加式审计日志，默认监控模式。 |
| [DSH Achievements](https://github.com/WJNCT55555/dsh-achievements) | 娱乐、界面增强、新锐实验 | 可安装 | 添加成就引擎、图鉴、提示、奖杯与进度持久化。 |
| [DSH Plugin Outline](https://github.com/iluluyu/dsh-plugin-outline) | 会话与消息、界面增强、可视化 | 可安装 | 提供右侧会话轮次大纲、当前位置高亮和点击跳转。 |
| [DSH IP Calculator](https://github.com/TYEclipse/dsh-ipcalc) | 工具能力、开发与运行时 | 可安装 | 提供 IPv4 子网计算、CIDR 汇总以及 IPv4/IPv6 解析和规范化工具。 |
| [DSH Stats Board](https://github.com/PastSheep/dsh-stats-board) | 会话与消息、界面增强、可视化 | 可安装 | 增加会话与工具调用统计视图，并按轮次展示 Token 使用情况。 |
| [DSH Ventus Whale](https://github.com/mmzm0808/dsh-ventus-whale) | 界面增强、主题外观 | 可安装 | 添加可拖动和配置的 3D 虎鲸桌宠、快捷交互与设置面板。 |
| [DSH Memory Evolve](https://github.com/csyangwen/dsh-memory-evolve) | 记忆、工作流与自动化、工具能力 | 商城不可安装（GitHub 手动） | 分层长期记忆、自我进化、技能与待办管理，以及外部 CLI Agent 调度。 |
| [DSH TUI](https://github.com/ccch1mneyyy/dsh-TUI) | 客户端与生态、开发与运行时 | 商城不可安装（GitHub 手动） | Claude Code 风格的独立 DSH 终端客户端。 |
| [DSH Explorer](https://github.com/No-PRM/dsh-explorer) | 文件与输入、界面增强、工具能力 | 商城不可安装（GitHub 手动） | Host 与浏览器双 Bundle 文件树侧栏，支持 Git 标记、媒体预览与拖拽引用。 |
| [DSH Web Plugin Manager](https://github.com/LX2000WASD/dsh-web-plugin-manager) | 插件市场、管理工具 | 商城不可安装（GitHub 手动） | 第三方综合插件管理器，当前 Bundle 会遮蔽 DSH 官方插件清单。 |
| [DSH Plugin Hub](https://github.com/Noob-stupid/dsh-plugin-hub) | 插件市场、管理工具 | 商城不可安装（GitHub 手动） | 社区插件控制台，当前使用受保护的 `@deepseek-ai` 官方命名空间。 |

### 官网榜单与精选插件编排（`registry/storefront-curation.json`）

首页「精选插件」和榜单页四个榜单（热门 / 收录 / 推荐 / 必装）的展示名单与顺序由
`registry/storefront-curation.json` 统一维护。该文件是人工编排的唯一来源，构建时校验、
裁剪失效条目后再发布为 `marketplace/rankings/curation.json`，同时生成
`marketplace/rankings/choices.json` 供插件雷达与管理端读取自动顺序和可选池。

```json
{
  "schemaVersion": 1,
  "revision": 3,
  "updatedAt": "2026-11-22T12:00:00.000Z",
  "home": { "featured": ["dsh-safe-plugin-manager", "build-dsh-plugin"] },
  "boards": {
    "popular": { "mode": "manual", "ids": ["dsh-safe-plugin-manager"] },
    "listed": { "mode": "auto", "ids": [] },
    "recommended": { "mode": "auto", "ids": [] },
    "essential": { "mode": "auto", "ids": [] }
  },
  "extras": []
}
```

- `home.featured`：最多 4 个已收录条目；构建把它写入首页 `dsh-featured-ids`，静态精选卡片与前端渲染都以此为准。为空即不展示精选。
- `boards.<type>`：`auto` 保留原有算法；`manual` 按 `ids` 顺序展示，热门榜最多 100 项，其余榜单最多 30 项。推荐榜与必装榜的两个官方工具展示位仍由算法保留。
- `extras`：手动加入的 GitHub 项目，最多 100 个；只在热门、推荐、必装榜单中可用，收录榜拒绝手动条目。手动条目固定标记「未收录」，仅链接 GitHub，不授予安装资格。
- 失效的条目 id（已下架、被阻止、超出该榜单资格）在构建时被丢弃并打印 `STOREFRONT_CURATION_DROPPED`；整榜为空时自动回退为 `auto`。
- 浏览器先读取同源 `marketplace/rankings/curation.json`，再选择性叠加 `/api/rankings/curation` 的管理后台覆盖；后台覆盖仅对 `manual` 榜单生效，不会擦除已提交的编排。

**维护方式**：在「插件雷达」插件的「官网榜单」页编辑并同步；同步会创建
`plugin-scout/storefront-*` 分支和 PR，只提交这个文件（GitHub 验证 Commit），
由 `storefront-pr-automerge.yml` 在 CodeQL 和编排校验通过后 squash 合并，随后 Pages
工作流重新构建。`main` 有代码扫描规则，不能直接推送。手工修改同样走 PR 和
`npm run check`。榜单编排不改变 Catalog 收录、安全结论、兼容性或安装资格。

### 固定边界条目说明

- **DSH Memory Evolve**：固定 Commit 的 manifest 未声明 `dsh.bundle.patch`；
- **DSH TUI**：属于独立终端入口，Bundle Patch 会覆盖或停用多项基础 Profile 行；
- **DSH Explorer**：完整功能需要两个独立 Bundle，当前目录尚不支持多包原子安装和回滚；
- **DSH Web Plugin Manager**：会禁用官方 `ui-settings-plugin-inventory`；
- **DSH Plugin Hub**：第三方仓库声明受保护的 `@deepseek-ai` 官方命名空间。

上列项目因缺少单包 Bundle、缺少可检查的入口或触及受保护的官方组件，当前不会由商城提交安装请求。其他 `blocked` 条目仍显示 Catalog 审核建议；通过固定 GitHub Commit、入口 ID 和路径等基础校验后，用户可在 DSH Desktop 明确确认并交给官方插件管理器检查。DSH 可能接受或拒绝，商城展示 DSH 返回的结果；这不会把 Catalog 提升为 `approved`，也不代表安全审计通过。第三方插件会以 DSH 进程权限运行，安装前仍应核对仓库、固定 Commit、许可证、生命周期脚本和影响范围。

## 详细健康检查与权限选择

健康检查覆盖当前 Profile 中的全部声明项，包括商城安装、外部安装、目录外插件和官方
组件，并分别显示本地 manifest、Bundle 注册、来源与固定 Commit、版本漂移、安装脚本、
配置合成以及运行时证据。报告不会用单一 `pass` 代替未知事实；没有独立业务探针时会明确
显示“未验证”。

第三方插件的文件、网络、命令和凭据权限默认处于“待选择”。用户可逐项选择允许或拒绝，
目录外插件则需决定是否接受未知权限边界。选择只保存在当前浏览器，并绑定包名、版本、
固定来源、目录身份和权限声明；清除浏览器站点数据，或这些事实变化后，必须重新选择。
它仅用于形成个人健康审核结论，不会修改 Profile，也不会限制插件进程的真实能力；真正的
权限隔离仍由 DSH 宿主和沙箱负责。

## 架构

```text
GitHub catalog.json ──> 搜索 / 分类 / 推荐 / 固定 Commit 来源复核
                              │
DSH Web Settings ──> 只读查看与操作计划 ──> 精确确认语
                                              │
                                              ▼
                        Profile 锁 → 备份 → 官方 dsh plugin
                                              │
                                  健康检查 → 成功 / 自动回滚
```

Host 端使用 `ctx.inject(['webServer'], ...)` 等待可选 Web 服务。Client 端通过 DSH
官方 `ModuleLoader` 与 Settings Slot 注册“插件商城”页签，不导入 Host 模块。

## 目录维护

- 机器目录：[`registry/catalog.json`](registry/catalog.json)；
- GitHub Pages 页面：[`marketplace/index.html`](marketplace/index.html)；
- 新增或更新插件必须通过 Pull Request；
- 每个可安装条目必须固定 GitHub Commit，并通过 manifest、版本、Bundle Patch、
  DSH 入口 ID 和生命周期脚本复核；
- 同一个 DSH `packageName` 只允许出现一次，避免安装和更新身份冲突；
- 收录不代表安全审计，商城不可安装和未验证状态必须保留真实原因。

### 提交插件上架申请

如果你开发或发现了值得收录的 DSH 插件，只需打开
[项目上架入口](https://github.com/AI-Scarlett/DSH-Store/issues/new?template=plugin-submission.yml)
并填写公开 GitHub 地址。仓库只有一个 DSH 插件时无需填写其他技术字段；若机器人发现多个
插件，会列出候选目录，此时编辑 Issue 补一个 `Plugin path` 即可。

开发新插件或准备提交前，建议安装并使用
[`build-dsh-plugin`](https://github.com/AI-Scarlett/build-dsh-plugin)。它可以从 Brief 生成标准
Host Plugin + Client Bundle，判断 R0–R3 风险，生成 Catalog 候选并做只读预检；它不会
静默修改 DSH-Store 或真实 Profile。可以直接告诉支持该 Skill 的 Agent：

```text
使用 $build-dsh-plugin，只读检查这个 DSH 插件是否满足 DSH-Store 上架条件：
https://github.com/owner/repository
不要安装到真实 Profile，不要执行第三方生命周期脚本。
```

#### 上架必要条件

1. 仓库必须公开托管在 GitHub；最终安装源固定到完整 40 位 Commit，不接受浮动分支、
   npm-only、本地路径或任意下载 URL；
2. 目标目录包含有效 `package.json`，声明语义化包版本和可解析的 `dsh.bundle.patch`；
3. Bundle Patch 至少声明一个唯一 DSH 入口 ID，且不禁用、替换、遮蔽或冒充
   `@deepseek-ai/*` 官方组件与官方插件清单；
4. 包名、版本、许可证、`preinstall/install/postinstall/prepare` 生命周期脚本必须与固定
   Commit 的实际文件一致；第三方包不得使用 `@deepseek-ai` 命名空间；
5. README 至少说明插件用途、安装或启用方式、外部依赖和主要风险；monorepo 必须能唯一定位
   插件目录；
6. 上架前必须明确 DSH/Node.js、系统和 Profile 兼容范围，以及文件、网络、命令、凭据权限。
   无法确认时必须写“未知”，不得把“没有搜到”推断成“不访问”；
7. 插件应具备清晰用途，并在“热门、有用、有趣”至少一个维度具有收录价值。已知文件、网络、
   命令或凭据能力及配置覆盖可在完整固定源码上申请专项审阅，通过后按 `user-reviewed` 处理；
   运行依赖须另做供应链审阅；安装脚本、未界定动态加载、缺失产物或受保护 DSH 操作
   不能靠权限确认绕过，继续保持 `blocked`；
8. 自动预检、人工检查和作者认证都不等于完整安全审计；可安装插件仍需在一次性 Profile 中
   完成适配版本的安装、配置合成、页面或工具可见性与卸载/回滚验收。

当前公开规则、扫描预算、配置覆盖与误报复核方式见[官网最新收录规则](https://dsh.store/standards/#policy-updates)。

#### GitHub 自动检查

Issue 创建、编辑或重新打开后，GitHub Actions 会自动取得默认分支当前 HEAD 的 40 位 Commit，
读取仓库树、目标 `package.json`、README 和 Bundle Patch，并检查：公开/归档状态、包名和版本、
许可证、Bundle 声明、入口 ID、生命周期脚本、受保护命名空间、现有 Catalog 冲突，以及 manifest
中明确声明的 Node.js、系统和 Profile 兼容信息。结果会更新到同一条机器人评论，并设置
`submission-passed` 或 `submission-failed` 标签。

工作流不检出申请仓库，不执行第三方 `install`、`prepare`、`build` 或 `test`。静态证据不能
可靠证明的权限、凭据和外部依赖保持“未知”。八小时定时策略只对已收录 Catalog 条目检查固定源码更新，
不扫描新发现或候选仓库。完整有界运行时源码可读取、无生命周期脚本和运行依赖、许可证/仓库/Bundle/入口一致，
且没有文件、网络、命令、凭据、原生制品或受保护 DSH 信号的固定 Commit 才能通过自动准入门槛；
其他结果保持失败关闭。

#### 自动策略与自检清单

- 对照固定 Commit 复核 README、许可证、生命周期脚本、权限、外部依赖和供应链来源；
- 确认入口 ID 与现有插件不冲突，且没有修改 DSH 核心、官方包或官方清单；
- 判断直接安装、monorepo 子目录、需要 Adapter 或应阻止上架，并给出真实原因；
- 分别在一次性 DSH `0.1.0-rc.7`、`0.1.0-rc.8`、`0.1.1-rc.1`、`0.1.1-rc.2` Profile 中使用官方 CLI 验证安装、配置合成和功能可见性；
- 高权限或原生构建依赖需要额外核对 `allowBuilds`、平台支持、失败清理和回滚；
- 最终目录字段、推荐状态和公开页面必须从 GitHub `registry/catalog.json` 读回后才算完成。

每八小时的定时任务只复检 Catalog 已收录插件：核对 canonical GitHub 固定源码、上游版本和官方 DSH 兼容窗口。它不搜索新仓库、不抓取候选仓库源码，也不新增或清理 Candidate Registry、Community Registry 记录。需要全量发现或候选源码复扫时，必须由独立人工计划明确列出仓库和固定 Commit；本次 26,870 条人工复扫不会自动重跑。

Catalog 在 UTC 00:05、08:05、16:05 扫描；发生 Catalog 变更并合并后会立即触发且等待绑定该
merge Commit 的 Pages 发布，国际站和国内站仍按三小时错峰刷新。看门狗每半小时唤醒一次，距上次
完整成功巡查满 150 分钟才执行；成功的三小时 Pages 定时发布也会触发同一到期检查，补上独立
GitHub 定时事件漏跑的空档。公开面失配时看门狗等待精确关联的 Pages 部署完成，再重新核验。
看门狗会核验上一轮工作流、GitHub Raw、Pages 和两个生产域名；Catalog 超过九小时或公开面失败
时自动重派任务；未恢复状态留作下一轮继续处理。生产域名的慢响应有 30 秒单次读取上限并按
既有次数重试，不能及时回读仍会报告失败。
看门狗还会把每轮的新增收录数、历史版本更新数、中文名（英文名）清单、暂缓原因和四个公开面
结果写入 `DSH STORE 自动更新报告（每 3 小时）` 跟踪 Issue。

Catalog 复检成功后，独立的 `author-notifications.yml` 会为 `blocked` 条目、暂缓更新的条目和已有候选记录
维护 GitHub 修复单，并在新建或原因变化时 `@维护者`；候选通知只使用注册表中已有的固定 Commit 与
状态，不读取候选源码。个人仓库提及所有者，组织仓库优先提及最近的人类提交者。同一 canonical 仓库
只有一个修复单；原因不变不重复提醒，阻断清除后自动
关闭。定时 Catalog 路径不搜索或复核候选仓库源码。403/404/429、超时、默认分支移动等临时故障不通知；每轮最多新建 3 个修复单。每次写入都绑定当前 `main` Commit、Catalog、
候选表、扫描报告和现有修复单哈希。这条链路只使用 GitHub Actions 的短期仓库令牌，不依赖 Codex、
外部 PAT 或 SMTP 密码。每封修复单都会建议维护者使用
[build-dsh-plugin](https://github.com/AI-Scarlett/build-dsh-plugin) 检查并修改项目，并提供
[DSH STORE 官网](https://dsh.store/) 状态入口。

每次三小时报告会列出本轮向多少个不符合条件项目发送了 GitHub 整改消息、触发了多少个项目的
GitHub 通知邮件，以及上游源码处于“已修改但仍未通过、已修改且阻断清除、未检测到新提交、首次
建立基线或暂无法判断”的数量。这里的“邮件触发”表示仓库已通过 `@维护者` 提交给 GitHub 通知
系统；实际是否送达收件箱仍取决于接收者自己的 GitHub 通知和邮箱设置，仓库不会虚报为已送达。

## 本地验证

```bash
npm run check
npm run verify:registry-sources
```

测试使用临时目录，不会修改真实 `~/.dsh`。更完整的开发和验收资料：

GitHub 默认 CodeQL 已启用，对 Actions 与 JavaScript/TypeScript 变更执行代码扫描。

- [产品需求](docs/PRODUCT_REQUIREMENTS.md)
- [技术架构](docs/ARCHITECTURE.md)
- [开发路线](docs/DEVELOPMENT_PLAN.md)
- [验收方案](docs/ACCEPTANCE.md)
- [验证记录](docs/VERIFICATION.md)
- [研究与来源](docs/RESEARCH.md)
- [安全约束](SECURITY.md)

## 下一步

在一次性 Profile 中补齐 GitHub 安装、更新、启停、卸载和故障回滚的真实闭环，覆盖
headless、损坏 manifest、缺失依赖、坏链接和无 Web Server Profile 等异常矩阵；
生产 Profile 的每次写操作仍必须由用户查看计划并输入精确确认语。

## 许可证

本项目采用 [MIT License](./LICENSE) 开源。Copyright (c) 2026 AI-Scarlett。

### 作者整改后的正式判定

`0.9.8` 为官方 `0.2.1-rc.1` / `0.2.1-rc.2` 补齐精确的宿主与四个注入客户端 peer 范围，避免新版官方 CLI 在安装前拒绝商城。新版本的真实安装、启动、鉴权 API、卸载及 Profile 还原由一次性环境独立验收；不扩展为未来 RC 或正式版兼容承诺。

`0.9.7` 将作者的明确复检请求与固定源码、正式准入判定及 Catalog 状态绑定。通过的项目更新 Catalog 并验证公网；未通过的项目一次列清文件、位置、修改方式和验收条件。商城自身误报和审阅通道缺口由商城修复，读取源码或发送回执不算完成。Tool-view 归属与完整运行依赖闭包可按固定证据专项审阅；停止联系、中央预留和禁止重复发送规则继续有效。详见 [正式判定](docs/reviews/author-admission-decisions-20261016.md)。

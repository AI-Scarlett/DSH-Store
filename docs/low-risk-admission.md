# 低风险插件的独立准入计划

雷达交接或普通轮转 → 隔离配置组合 → 固定源码复核 → 提案 → 独立审核 PR → 自动重新探测和复核 → 受检目录 PR。没有提案或没有独立审核时不授予安装资格。整个通道不启动第三方插件，不索取作者凭据，也不自动联系作者。

1. 在 `Candidate compatibility probe (dry run)` 的摘要查看分类。`specialist-review` 留给权限、依赖或其他专项审核；`missing-exact-lifecycle-evidence` 需要固定清单在当前官方三个版本中至少对一版声明 `dsh.compatibility.dshReleases[版本] = compatible` 和 `dshOperations[版本]` 的 `install/start/uninstall = passed`，并满足声明范围。自报结果不是独立证明，审核人必须另行核对可信、可追溯的该提交测试记录。配置组合和范围不能补足这些声明，不能把 unknown 改写为通过。修改源码须以新 SHA 重新走候选流程。
2. 只有 `awaiting-independent-review` 才有 `low-risk-proposal-运行号` 产物。候选进入 reviewing 后，工作流用短期令牌创建仅新增 `registry/low-risk/<planId>.json` 的独立 PR，附上固定源码、测试记录链接和核对项，并显式派发 Registry 检查。不会自动批准或合并该提案。由维护者核对最终提交、固定源码、三版配置组合、具体版本安装/启动/卸载证明、同名冲突及权限。无证据不要批准。合并采用 squash，必须保留计划历史。发生中断时先查 `scout/plan-<planId>` 和历史 PR；存在分支或已关闭的请求不会自动重发。若主线漂移导致尚未建分支，核验当前候选后可用留存产物按原样单文件提案，不能改字段或拼装多个计划。
3. 主线收到单个新增计划后自动触发相同 SHA 的新探测。核对主线、独立批准、候选唯一性、当前三版、源码摘要和策略绑定。只有全部一致才允许原有自动化生成目录 PR；原有 CI、CodeQL 和合并前主线检查继续生效。已晋级会退出候选表，重放不会重复添加。版本或证据改变需新计划；偶发基础设施失败可在主线手动以原仓库、提交、plan_id 重跑，versions 留空。最终以合并和线上目录回读为准。
4. 停止使用时撤销工作流发布 PR，保留审核历史；已合并目录条目的回退需单独受检 PR。不得批量改写 reviewing 或旧的审核结论。

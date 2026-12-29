# 更新记录


## 0.1.12 (2026-12-29)

- 补齐插件目录展示资产：`assets/icon.png`、`screenshots.json`、`screenshots/01-dsh-model-price.png`，并提供版本名与稳定名发布 tarball 供 dsh-market 更新检查。
- README 增补目录权限扫描说明。

## 0.1.11 (2026-12-17)

- 合并原 `dsh-price-badge` 的输入框价格徽标到本包：`client.js` 注册到 `conversation.input.right`，并随包发布；旧包在 npm 标记 deprecated。
- 模型侧峰谷规则与节假日表（2026 官方通知 + 2027 已发布安排）继续生效；文案仍只在时段切换时变化。
- 仓库迁移到新 GitHub：`https://github.com/Haoming0311/dsh-model-price`。
- 修正 README 中「法定节假日不做日历判断」的过时说明：现在模型侧与徽标都会识别节假日。

## 0.1.6 (2026-11-25)

- README 顶部改为中英双语门牌行：英文读者能直接找到文末英文版与 README.en.md。
- 源码与 npm 0.1.5 对齐（该版本的代码此前只发了 npm、没推到 GitHub）。

## 0.1.4 (2026-11-24)

- README.md 改为中英双语：英文整段并入默认 README（npm 页面、GitHub 首页、插件目录都能直接读到英文），README.en.md 保留为独立单语文件。

## 0.1.3 (2026-11-24)

- README 增加「你可能正卡在这几件事上 / 装上之后」两节（中英文）。

## 0.1.2 (2026-11-24)

- 新增英文 README（README.en.md），随包一起发布。

## 0.1.1 (2026-11-24)

修复：

- README 宣称「法定节假日走谷价」，但代码只判周末，国庆 / 春节被报成高峰 2 倍。补上法定节假日判定。
- 重写「下一个窗口」预测：跳过假日，标签改为 今天 / 明天 / 周X / M月D日。

更早版本的记录见仓库 git 历史。

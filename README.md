# dsh-model-price — 峰谷时间杆 + 输入框价格徽标

[![npm version](https://img.shields.io/npm/v/dsh-model-price)](https://www.npmjs.com/package/dsh-model-price)
[![npm downloads](https://img.shields.io/npm/dm/dsh-model-price)](https://www.npmjs.com/package/dsh-model-price)
[![license](https://img.shields.io/npm/l/dsh-model-price)](https://github.com/Haoming0311/dsh-model-price/blob/main/LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/Haoming0311/dsh-model-price)](https://github.com/Haoming0311/dsh-model-price)
[![dsh plugin](https://img.shields.io/badge/dsh-plugin-4B32C3)](https://github.com/topics/dsh-plugin)

> 0.1.11 起，原 `dsh-price-badge` 已合并进本包：**一处安装，模型和你看的是同一根峰谷时钟**。
> English version: [README.en.md](README.en.md)（also at the end of this file）。

一边是模型：给它一根很短的「时间杆」，让它知道现在 DeepSeek API 是**高峰价**还是**谷价**、下一次几点切换，于是能把无关紧要的任务自己挪到谷价时段——不打断正在跑的任务，不反复问你要不要省钱，不起定时器。

一边是你：输入框底部工具行里一个小圆点 + 两个小字，绿色「低谷」= 半价，琥珀色「高峰」= 全价，悬停出倒计时和切换时刻。**模型负责错峰，你负责一眼看明白。**

## Catalog permission scan explained

Catalog static scan: "No filesystem, shell, network, or credential patterns detected". It only computes DeepSeek peak/off-peak pricing in Beijing time and renders a countdown badge; no file I/O, no network requests, no telemetry.

## 目录权限扫描说明

目录静态扫描结果为「未发现文件、命令、网络或凭据模式」：仅按北京时间计算峰谷价并在输入区显示倒计时徽标，无文件读写、无网络请求、无遥测。


## 你可能正卡在这几件事上

- 半夜想跑个长任务，先得打开定价页确认现在是不是半价——还要把 UTC 窗口换算成北京时间、再查今天是不是节假日，算完已经不想做了。
- 模型不知道现在贵不贵：高峰期照样把一堆不紧急的整理、调研、批量活跑掉，等于用 2 倍价干明天半价就能干的事。
- 现成的价格提醒要么每轮都讲一遍占了 token，要么为了省几块钱打断正在跑的长任务。

## 装上之后

- **给你看**：输入框底部多一个小圆点。绿色 `低谷` = 半价，琥珀色 `高峰` = 全价，灰色 `过期` = 节假日表该更新了；悬停有距离下次切换的倒计时、切换时刻、数据核对日期和完整规则。
- **给模型用**：模型手里多了一根很短的「时间杆」——当前高峰/谷价、下一次切换时刻、法定节假日判断，以及行为边界：非紧急的可以错峰，但不要为省钱打断任务、也不要反复找你确认价格。
- **只在 DeepSeek 路由下出现/生效**：切到别家模型时徽标自动隐藏，不误导；提示文案也不含倒计时，不会每一步都变。
- **省 token、保缓存**：模型侧文案只在计费时段切换（每天最多 4 个边界）时改变，同一时段内逐字一致，不破坏上下文前缀缓存。

## 预期收益（估算，实际以你的用量为准）

- 查价、换算北京时间、查节假日这套机械动作，原本每次要 1–2 分钟；现在看一眼输入框徽标（不到 1 秒），这部分时间预期省下 **80% 以上**。
- 不紧急的任务被模型自动挪到谷价时段：官方规则下谷价是高峰的 **5 折**，同等 token 用量在这段时段成本可低约 **50%**。
- 模型提示只在每天 4 个时段边界变化，不把倒计时塞进 system prompt；相对「每轮都提醒价格」的写法，平时几乎不增加会变化的前缀文本，缓存更稳。

## 模型侧做了什么

注册一条很短的 system prompt section（`pricing:deepseek-peak-valley`，order 9500，靠后放置）：

- **计费规则**：工作日北京时间 09:00–12:00、14:00–18:00 为高峰（2 倍价）；其余时间、周末和中国法定节假日为谷价（半价）。腾讯 TokenHub 原厂直供转售沿用同规则。
- **当前状态**：高峰 / 谷价（含周末、法定节假日判断）+ 下一个切换时刻。
- **行为边界**：非紧急任务可错峰，但不必为省钱打断任务，也不用反复向用户确认价格。

## 输入框徽标做了什么

注册在 `conversation.input.right`（输入框卡片底部工具行，模型选择器与发送按钮的左边）：

- 只在当前会话模型是 DeepSeek 路由（provider id 或 model id 带 `deepseek`）时显示；读不到模型信息时退回显示，不因宿主改版把徽标弄没。
- 只读本地常量表，**不联网**；规则与节假日表核对日期写在 tooltip 里。
- 节假日表覆盖到 2027 年；当前北京年份超过表范围时圆点变灰、文字显示 `过期`，并在 tooltip 明确说明可能判错，**不会静默给你一个错答案**。工作日高峰窗口不依赖节假日表，过期后仍可用。
- 模型正在回复时工具行会切到活动态，徽标同其它 `input.right` 条目一样暂时隐藏，回复结束自动回来。

## 装法

```sh
dsh plugin --profile web add dsh-model-price
```

（npm 直装即本插件，预构建；从 GitHub 装用 `github:Haoming0311/dsh-model-price`。）

装完重启一次 `dsh web`，新会话生效。原 `dsh-price-badge` 已合并进本包并标记为 deprecated：如果之前两个都装过，可以移除 `dsh-price-badge`，只留 `dsh-model-price`，否则可能看到两个徽标。

## 客观限制

- 峰谷规则与节假日表是本地静态常量，不联网自动更新；官方调价或次年放假安排发布后需要更新插件版本。过期时徽标会变灰提示。
- 模型侧提示是「被动告知」：它帮助模型自主错峰，不强制阻止在高峰时段执行任务——是否错峰仍由模型根据你的任务紧急程度判断。
- 徽标通过读取输入框模型按钮的 DOM 判断路由，宿主若改动 `data-model-id` 等属性会退回「始终显示」；这是已知限制。
- 提示随系统提示在会话每一步组装，安装/重启后对新会话生效。

## 反馈与 Star

节假日或调价规则有误，或徽标在某个模型路由下没显示，欢迎到 [Issues](https://github.com/Haoming0311/dsh-model-price/issues) 附上日期和路由反馈；如果它帮你少查了几次定价页，点个 [⭐ Star](https://github.com/Haoming0311/dsh-model-price) 让更多人看到它。

## License

MIT

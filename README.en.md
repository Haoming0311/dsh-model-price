# dsh-model-price — peak / off-peak price clock + composer badge

[![npm version](https://img.shields.io/npm/v/dsh-model-price)](https://www.npmjs.com/package/dsh-model-price)
[![npm downloads](https://img.shields.io/npm/dm/dsh-model-price)](https://www.npmjs.com/package/dsh-model-price)
[![license](https://img.shields.io/npm/l/dsh-model-price)](https://github.com/Haoming0311/dsh-model-price/blob/main/LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/Haoming0311/dsh-model-price)](https://github.com/Haoming0311/dsh-model-price)
[![dsh plugin](https://img.shields.io/badge/dsh-plugin-4B32C3)](https://awesome-dsh-plugin.com/p/Haoming0311/dsh-model-price/)

> Since 0.1.11 the former `dsh-price-badge` package is merged into this one: one install, one price clock for both the model and you. 中文版见 [README.md](README.md)。

For the model: a very short "clock" in the system prompt that tells it whether the DeepSeek API is currently in **peak (2x price)** or **off-peak (half price)** hours and when the next switch happens, so it can move unimportant work into the cheaper window — without interrupting a running task, asking you about pricing, or setting timers.

For you: a small dot with a two-character label in the composer's bottom tool row. Green `低谷` = off-peak (half price), amber `高峰` = peak (full price); hover for a countdown and the next switch time. **The model schedules around price; you see the window at a glance.**

## The friction this removes

- At midnight you want to launch a long job, but first you open the pricing page, convert UTC windows into Beijing time, and check whether today is a holiday — by then the mood is gone.
- The model does not know which window is expensive: it happily runs non-urgent research or batch work at peak price that could have run at half price tomorrow.
- Existing price reminders either repeat themselves every turn (burning tokens) or interrupt a long job to save a few cents.

## After installing

- **For you**: a small dot beside the composer. Green `低谷` = off-peak, amber `高峰` = peak, grey `过期` = the holiday table needs updating. Hover shows the countdown to the next switch, the switch time, the rule-checked date and the full rule.
- **For the model**: one short price clock — current peak/off-peak state, next switch time, statutory-holiday handling, and a behaviour boundary: defer non-urgent work, but never interrupt a running task to save money and never ask the user about pricing repeatedly.
- **Only on DeepSeek routes**: the badge hides automatically when the session model is not a DeepSeek route; the prompt text contains no countdown so it does not change on every step.
- **Token / cache friendly**: the model-facing text changes only at the billing boundaries (at most four per day); inside one window it is byte-identical, so the prompt prefix cache survives.

## Expected savings (estimate; measure on your own usage)

- Looking up prices, converting UTC to Beijing time and checking holidays takes 1–2 minutes each time. One glance at the composer badge (under a second) removes **80%+** of that mechanical time.
- Non-urgent work gets moved into off-peak windows: official rules put off-peak at **50% of the peak price**, so the same token spend in those hours costs about **half**.
- The prompt changes only at the four daily boundaries and contains no countdown; compared with telling the model the price every turn, it keeps the changing prefix minimal and the cache stable.

## What the model-side does

Registers one short system-prompt section (`pricing:deepseek-peak-valley`, order 9500, placed late):

- **Billing rule** — peak is 09:00–12:00 and 14:00–18:00 Beijing time on weekdays (2× price); all other times, weekends and Chinese statutory holidays are off-peak (half price). Tencent TokenHub's resold DeepSeek API follows the same rule.
- **Current state** — peak or off-peak (weekend- and holiday-aware) plus the next switch time.
- **Behaviour boundary** — non-urgent work may be deferred, but the agent should not interrupt a running task to save money, and should not repeatedly confirm pricing with the user.

## What the composer badge does

Registered at `conversation.input.right` (the composer card's bottom tool row, just before the model selector and submit button):

- Visible only when the session model is a DeepSeek route (provider id or model id contains `deepseek`); if the model cannot be detected it falls back to showing the badge.
- Reads local constant tables only — **no network**. The rule-checked date is in the tooltip.
- Holiday coverage runs through 2027; once the current Beijing year is past the table, the dot turns grey, the label becomes `过期`, and the tooltip plainly says the result may be wrong — it never silently gives a wrong answer. Weekday peak windows do not depend on the holiday table and keep working.
- While the model is streaming, the tool row switches to its activity state and the badge hides like other `input.right` items; it returns when the reply ends.

## Install

```sh
dsh plugin --profile web add dsh-model-price
```

(The npm package is this plugin, prebuilt; install from GitHub with `github:Haoming0311/dsh-model-price` rather than the scoped form.)

Restart `dsh web` once after installing; new sessions pick it up. The former `dsh-price-badge` is merged into this package and marked deprecated on npm: if you had both installed, remove `dsh-price-badge` and keep only `dsh-model-price`, otherwise two badges may show.

## Honest limits

- The window and holiday tables are static local constants; they do not self-update over the network. A plugin release is needed after official pricing changes or the next year's holiday schedule. Expired coverage turns the badge grey and says so.
- The model-side prompt is a passive hint: it helps the model schedule around price, but it does not block work at peak hours — urgency remains the model's call.
- Badge routing detection reads DOM attributes of the composer's model button. If a host update removes `data-model-id`, detection falls back to always showing the badge.
- The prompt is assembled with the session system prompt; a restart / new session is required for it to appear.

## License

MIT

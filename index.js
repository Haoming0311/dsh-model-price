/**
 * dsh-model-price — 让模型自己知道现在 DeepSeek API 是高峰还是谷价（"时间杆"）。
 *
 * 用户诉求：
 *   - 给模型一根时间杆，知道现在贵不贵；
 *   - 无关紧要的任务可以考虑挪到谷价时段再做；
 *   - "大致了解就行，不要太敏感" —— 所以这里只注册一条很短的、被动的系统提示，
 *     不打断任务、不催促、不起定时器、不反复提醒用户。
 *
 * 计费规则（2026-08-17 起 DeepSeek 官方；腾讯 TokenHub 原厂直供转售沿用）：
 *   高峰 = 工作日（周一至周五）北京时间 09:00–12:00、14:00–18:00，价格是空闲价 2 倍；
 *   谷价 = 其余时段（含 12:00–14:00 午休、18:00 后、凌晨）、周末、中国法定节假日，5 折。
 *   注：法定节假日这里不做日历判断（"大致了解"即可），文案里如实说明按工作日/周末判断。
 *
 * 成本友好：
 *   文案只在"计费时段切换"时改变（每段固定，不含倒计时/分钟数），
 *   其余时间每次组装出来的文本完全一致，不会破坏 DeepSeek 的上下文缓存。
 */

const SECTION_NAME = 'pricing:deepseek-peak-valley';
/** 放在系统提示靠后的位置（工具说明之后、结构化输出之前）：内容变化时只影响尾部前缀，缓存损失最小。 */
const SECTION_ORDER = 9500;

const RULE =
  'DeepSeek API 峰谷计价（北京时间，官方与腾讯 TokenHub 转售同规则）：工作日 09:00–12:00、14:00–18:00 为高峰（2 倍价）；' +
  '其余时间、周末和中国法定节假日为谷价（半价）。';

const PEAK_WINDOWS = [
  [9 * 60, 12 * 60],
  [14 * 60, 18 * 60],
];

/**
 * 中国法定节假日（北京时间，含调休放假段）。
 * 与 dsh-price-badge 共用同一份表：2026 段据国办发明电〔2025〕7号，2027 段据国办发明电〔2026〕10号（2026-11-05 发布）。
 * 2026-11-23 修：文案一直声称「法定节假日为谷价」，但代码只判周末 → 国庆/春节这类
 * 工作日报出「高峰 2 倍」，与文案和真实计费都相反。
 */
const HOLIDAY_RANGES = [
  // 2026 — 国办发明电〔2025〕7号, published 2025-11-04.
  ['2026-01-01', '2026-01-03'], // 元旦
  ['2026-02-15', '2026-02-23'], // 春节
  ['2026-04-04', '2026-04-06'], // 清明
  ['2026-05-01', '2026-05-05'], // 劳动节
  ['2026-06-19', '2026-06-21'], // 端午
  ['2026-09-25', '2026-09-27'], // 中秋
  ['2026-10-01', '2026-10-07'], // 国庆
  // 2027 — 国办发明电〔2026〕10号 (published 2026-11-05), official.
  ['2027-01-01', '2027-01-03'],
  ['2027-02-05', '2027-02-13'],
  ['2027-04-03', '2027-04-05'],
  ['2027-05-01', '2027-05-05'],
  ['2027-06-09', '2027-06-09'],
  ['2027-09-15', '2027-09-15'],
  ['2027-10-01', '2027-10-07'],
];

const LAST_HOLIDAY_YEAR = 2027;
/** 假期表最后一天；超过这一天的日期无法判断是否放假，文案要如实提示。 */
const HOLIDAY_TABLE_UNTIL = '2027-10-07';
const DAY_MS = 86400000;

/** 假期表展开成 'YYYY-MM-DD' 集合（一次展开，查表 O(1)）。 */
const HOLIDAYS = (() => {
  const set = new Set();
  for (const [from, to] of HOLIDAY_RANGES) {
    for (let t = Date.parse(`${from}T00:00:00Z`); t <= Date.parse(`${to}T00:00:00Z`); t += DAY_MS) {
      set.add(new Date(t).toISOString().slice(0, 10));
    }
  }
  return set;
})();

/** 北京时间（固定 UTC+8）的日期与分钟数：不读宿主时区，避免夏令时/时区干扰。 */
function beijingParts(nowMs) {
  const d = new Date(nowMs + 8 * 3600 * 1000);
  return {
    day: d.getUTCDay(),
    minutes: d.getUTCHours() * 60 + d.getUTCMinutes(),
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    date: d.getUTCDate(),
    ymd: d.toISOString().slice(0, 10),
  };
}

function fmt(minutes) {
  return String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
}

function isHoliday(ymd) {
  return HOLIDAYS.has(ymd);
}

/** 工作日（周一至周五）且不在法定节假日里，才可能有高峰窗口。 */
function isPeak(info) {
  if (info.day === 0 || info.day === 6) return false; // 周末全天谷价
  if (isHoliday(info.ymd)) return false; // 法定节假日全天谷价
  return PEAK_WINDOWS.some(([start, end]) => info.minutes >= start && info.minutes < end);
}

/** 各天的日期信息（以北京日为基准，offset=0 是今天）。 */
function dayInfo(info, offset) {
  const d = new Date(Date.UTC(info.year, info.month - 1, info.date) + offset * DAY_MS);
  return { day: d.getUTCDay(), year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, date: d.getUTCDate(), ymd: d.toISOString().slice(0, 10) };
}

/**
 * 下一个切换点的人话描述。
 * 2026-11-23 修：原实现靠「明天」「周一」两个特例分支推断，遇到节假日（国庆、春节）
 * 或周五之后接节假日就会说错。现在统一「往后找第一个工作日+非假日的窗口起点」，
 * 标签再按距离决定（今天 / 明天 / 周一 / 具体月日）。
 */
function nextLabel(info, peakNow) {
  if (peakNow) {
    for (const [start, end] of PEAK_WINDOWS) {
      if (info.minutes >= start && info.minutes < end) return fmt(end) + ' 起转谷价（半价）';
    }
  }
  for (let offset = 0; offset < 15; offset += 1) {
    const day = dayInfo(info, offset);
    if (day.day === 0 || day.day === 6 || isHoliday(day.ymd)) continue;
    for (const [start] of PEAK_WINDOWS) {
      if (offset === 0 && info.minutes >= start) continue;
      if (offset === 0) return fmt(start) + ' 起转高峰';
      if (offset === 1) return '明天 ' + fmt(start) + ' 起转高峰';
      // 中间只隔着周末（周五 → 周一）时仍说「周一」，读者更顺。
      let weekendOnly = true;
      for (let i = 1; i < offset; i += 1) {
        if (isHoliday(dayInfo(info, i).ymd)) weekendOnly = false;
      }
      if (day.day === 1 && weekendOnly) return '周一 ' + fmt(start) + ' 起转高峰';
      return `${day.month}月${day.date}日 ${fmt(start)} 起转高峰`;
    }
  }
  return '下周首个工作日 09:00 起转高峰';
}

/** 生成当前时段提示；同一计费时段内返回值逐字相同。 */
function sectionText(nowMs = Date.now()) {
  const info = beijingParts(nowMs);
  const peak = isPeak(info);
  const weekend = info.day === 0 || info.day === 6;
  const holiday = !weekend && isHoliday(info.ymd);
  const status = peak
    ? '当前为高峰时段（2 倍价）'
    : holiday
      ? '当前为谷价时段（法定假日半价）'
      : weekend
        ? '当前为谷价时段（周末全天半价）'
        : '当前为谷价时段（半价）';
  const tail =
    info.ymd > HOLIDAY_TABLE_UNTIL
      ? `（假期表只覆盖到 ${LAST_HOLIDAY_YEAR} 年国庆，之后的节假日请按官方公告核对。）`
      : '';
  return (
    RULE +
    status +
    '，' +
    nextLabel(info, peak) +
    '。' +
    tail +
    '非紧急任务可以安排到谷价时段再做，但不必为了省钱打断正在进行的任务，也不用反复向用户确认价格。'
  );
}

/**
 * @param {import('@cordisjs/core').Context} ctx
 */
export function apply(ctx) {
  ctx.systemPrompt.section({
    name: SECTION_NAME,
    order: SECTION_ORDER,
    interpolate: false,
    text: () => sectionText(),
  });
}

export const name = 'model-price';
export const inject = ['systemPrompt'];
export { sectionText };




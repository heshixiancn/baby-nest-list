"use client";

import { useEffect, useRef, useState } from "react";
import type { SleepRange } from "@/components/SleepChart";

type FeedingItem = {
  happenedAt: string;
  endedAt: string | null;
  feedingType: string;
  amountMl: number | null;
  durationMinutes: number | null;
};
type Bucket = {
  key: string;
  label: string;
  breast: number;
  bottle: number;
  formula: number;
};

const dayMs = 86400000;
const beijingOffsetMs = 8 * 60 * 60 * 1000;

export function DashboardFeedingCard({
  items,
  range
}: {
  items: FeedingItem[];
  range: SleepRange;
}) {
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const { records, buckets } = groupFeeding(items, range);
  const today = dateKey(Date.now());
  const activeDay =
    range === "日"
      ? today
      : selectedDay && buckets.some((bucket) => bucket.key === selectedDay)
        ? selectedDay
        : today;
  const activeRecords = items
    .filter(
      (item) => dateKey(new Date(item.happenedAt).getTime()) === activeDay
    )
    .sort(
      (a, b) =>
        new Date(a.happenedAt).getTime() - new Date(b.happenedAt).getTime()
    );
  const breast = records.filter((item) => item.feedingType === "母乳");
  const bottle = records.filter((item) => item.feedingType === "瓶喂");
  const formula = records.filter((item) => item.feedingType === "配方奶");
  const breastMinutes = breast.reduce(
    (sum, item) => sum + (item.durationMinutes ?? 0),
    0
  );
  const bottleMl = bottle.reduce((sum, item) => sum + (item.amountMl ?? 0), 0);
  const formulaMl = formula.reduce(
    (sum, item) => sum + (item.amountMl ?? 0),
    0
  );
  const max = Math.max(
    1,
    ...buckets.map((bucket) => bucket.breast + bucket.bottle + bucket.formula)
  );
  return (
    <article className="mb-4 h-full min-w-0 rounded-[2rem] border border-white/80 bg-white/60 p-4 shadow-xl shadow-indigo-200/25 backdrop-blur-2xl">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="apple-hello-text text-2xl text-slate-700">喂养节律</h2>
        </div>
        <span className="rounded-full bg-white/75 px-3 py-1 text-sm font-semibold text-slate-600">
          {records.length} 次
        </span>
      </div>
      {records.length ? (
        <>
          {range !== "日" ? (
            <FeedingBars
              buckets={buckets}
              range={range}
              activeDay={activeDay}
              max={max}
              onSelect={setSelectedDay}
            />
          ) : null}
          <div className="mt-2 flex min-h-4 flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600">
            <span>
              <i className="mr-1 inline-block h-2 w-2 rounded-full bg-violet-400" />
              亲喂 {breast.length}次 · {formatMinutes(breastMinutes)}
            </span>
            <span>
              <i className="mr-1 inline-block h-2 w-2 rounded-full bg-cyan-300" />
              瓶喂母乳 {bottle.length}次 · {Math.round(bottleMl)}ml
            </span>
            <span>
              <i className="mr-1 inline-block h-2 w-2 rounded-full bg-amber-300" />
              配方奶 {formula.length}次 · {Math.round(formulaMl)}ml
            </span>
          </div>
          {range !== "年" ? (
            <FeedingDayDetail day={activeDay} items={activeRecords} />
          ) : null}
        </>
      ) : (
        <p className="mt-3 rounded-2xl bg-white/40 py-7 text-center text-sm text-slate-400">
          该时段暂无喂养记录
        </p>
      )}
    </article>
  );
}

function FeedingBars({
  buckets,
  range,
  activeDay,
  max,
  onSelect
}: {
  buckets: Bucket[];
  range: SleepRange;
  activeDay: string;
  max: number;
  onSelect: (day: string) => void;
}) {
  const isMonth = range === "月";
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (isMonth && scroller.current)
      scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, [isMonth]);
  return (
    <div
      ref={scroller}
      className={`mt-5 gap-1 sm:gap-2 ${isMonth ? "flex snap-x snap-mandatory overflow-x-auto pb-2" : `grid ${range === "周" ? "grid-cols-7" : "grid-cols-12"}`}`}
      aria-label={`喂养${range}视图，可选择日期查看当天喂养时刻`}
    >
      {buckets.map((bucket) => {
        const total = bucket.breast + bucket.bottle + bucket.formula;
        return (
          <button
            key={bucket.key}
            type="button"
            disabled={range === "年"}
            onClick={() => onSelect(bucket.key)}
            aria-pressed={range !== "年" && activeDay === bucket.key}
            aria-label={`${bucket.label}：共${total}次，亲喂${bucket.breast}次，瓶喂母乳${bucket.bottle}次，配方奶${bucket.formula}次`}
            className={`rounded-xl px-0.5 py-2 text-center transition ${isMonth ? "min-w-[3.25rem] snap-start" : "min-w-0"} ${range !== "年" && activeDay === bucket.key ? "bg-indigo-100 ring-1 ring-indigo-300" : "bg-white/45 hover:bg-white/80"}`}
          >
            <span className="block h-6 text-[10px] font-semibold text-slate-600 sm:text-xs">
              {total ? `${total}次` : "—"}
            </span>
            <span
              className={`mx-auto flex w-3 flex-col-reverse justify-start overflow-hidden rounded-full bg-indigo-100/50 sm:w-5 ${range === "月" ? "h-14" : "h-20"}`}
            >
              <span
                className="w-full bg-violet-400"
                style={{
                  height: `${total ? (bucket.breast / max) * 100 : 0}%`
                }}
              />
              <span
                className="w-full bg-cyan-300"
                style={{
                  height: `${total ? (bucket.bottle / max) * 100 : 0}%`
                }}
              />
              <span
                className="w-full bg-amber-300"
                style={{
                  height: `${total ? (bucket.formula / max) * 100 : 0}%`
                }}
              />
            </span>
            <span className="mt-2 block truncate text-[9px] text-slate-500 sm:text-[10px]">
              {bucket.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function FeedingDayDetail({
  day,
  items
}: {
  day: string;
  items: FeedingItem[];
}) {
  return (
    <div className="mt-3 rounded-2xl bg-white/55 p-3 ring-1 ring-white/75">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-medium text-slate-600">
          {day.slice(5).replace("-", "月")}日喂养时刻
        </h3>
        <span className="text-sm font-semibold text-slate-700">
          共 {items.length} 次
        </span>
      </div>
      {items.length ? (
        <>
          <div className="relative mt-4 h-16 border-b border-indigo-100">
            {items.map((item, index) => {
              const time = new Date(item.happenedAt);
              const left = (minutesOfDay(time) / 1440) * 100;
              const tone =
                item.feedingType === "母乳"
                  ? "bg-violet-400"
                  : item.feedingType === "配方奶"
                    ? "bg-amber-300"
                    : "bg-cyan-300";
              const label = `${clock(time)} · ${item.feedingType === "母乳" ? "母乳亲喂" : item.feedingType === "瓶喂" ? "瓶喂母乳" : "配方奶"}`;
              return (
                <span
                  key={`${item.happenedAt}-${index}`}
                  className={`absolute top-4 h-7 min-w-2 rounded-full shadow-sm ${tone}`}
                  style={{ left: `${left}%`, width: "1.8%" }}
                  title={label}
                  aria-label={label}
                />
              );
            })}
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-slate-400">
            <span>00:00</span>
            <span>06:00</span>
            <span>12:00</span>
            <span>18:00</span>
            <span>24:00</span>
          </div>
        </>
      ) : (
        <p className="py-5 text-center text-sm text-slate-400">
          当天无喂养记录
        </p>
      )}
    </div>
  );
}

function groupFeeding(items: FeedingItem[], range: SleepRange) {
  const now = Date.now();
  const today = dateKey(now);
  const todayStart = new Date(`${today}T00:00:00+08:00`).getTime();
  const days = range === "周" ? 7 : 30;
  const yearStart = startOfMonthMonthsAgo(today, 11);
  const start =
    range === "日"
      ? todayStart
      : range === "年"
        ? yearStart
        : todayStart - (days - 1) * dayMs;
  const records = items.filter((item) => {
    const time = new Date(item.happenedAt).getTime();
    return Number.isFinite(time) && time >= start && time <= now + 60000;
  });
  const buckets: Bucket[] = [];
  const empty = (key: string, label: string) => ({
    key,
    label,
    breast: 0,
    bottle: 0,
    formula: 0
  });
  if (range === "日") {
    for (let index = 0; index < 12; index++)
      buckets.push(
        empty(
          `${today}T${String(index * 2).padStart(2, "0")}`,
          `${String(index * 2).padStart(2, "0")}:00`
        )
      );
  } else if (range === "年") {
    let month = dateKey(yearStart).slice(0, 7);
    while (month <= today.slice(0, 7)) {
      buckets.push(empty(month, month.replace("-", "/")));
      const [year, number] = month.split("-").map(Number);
      month = `${year + (number === 12 ? 1 : 0)}-${String(number === 12 ? 1 : number + 1).padStart(2, "0")}`;
    }
  } else {
    for (let index = 0; index < days; index++) {
      const key = dateKey(start + index * dayMs);
      buckets.push(empty(key, key.slice(5).replace("-", "/")));
    }
  }
  const map = new Map(buckets.map((bucket) => [bucket.key, bucket]));
  for (const record of records) {
    const time = new Date(record.happenedAt).getTime();
    const date = dateKey(time);
    const hour = new Date(time + beijingOffsetMs).getUTCHours();
    const key =
      range === "日"
        ? `${date}T${String(Math.floor(hour / 2) * 2).padStart(2, "0")}`
        : range === "年"
          ? date.slice(0, 7)
          : date;
    const bucket = map.get(key);
    if (!bucket) continue;
    if (record.feedingType === "母乳") bucket.breast++;
    else if (record.feedingType === "瓶喂") bucket.bottle++;
    else if (record.feedingType === "配方奶") bucket.formula++;
  }
  return { records, buckets };
}

function startOfMonthMonthsAgo(today: string, monthsAgo: number) {
  const [year, month] = today.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 - monthsAgo, 1));
  return new Date(
    `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-01T00:00:00+08:00`
  ).getTime();
}

function dateKey(time: number) {
  return new Date(time + beijingOffsetMs).toISOString().slice(0, 10);
}
function formatMinutes(value: number) {
  const minutes = Math.round(value);
  return minutes >= 60
    ? `${Math.floor(minutes / 60)}小时${minutes % 60 ? `${minutes % 60}分` : ""}`
    : `${minutes}分钟`;
}
const clockFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Shanghai",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23"
});
function clock(date: Date) {
  return clockFormatter.format(date);
}
function minutesOfDay(date: Date) {
  return ((date.getUTCHours() + 8) % 24) * 60 + date.getUTCMinutes();
}

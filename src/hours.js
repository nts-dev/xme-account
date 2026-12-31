import { parseOpeningHours } from "./openingHours.js";

// The editor works on Monday-first days; the parser's weeks are Sunday-first (index 0).
export const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const PARSER_INDEX = [1, 2, 3, 4, 5, 6, 0];

/** "HH:MM" (24-hour, as <input type="time"> uses) ↔ minutes past midnight. */
export const toClock = (minutes) => {
    const m = ((minutes % 1440) + 1440) % 1440;
    return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
export const fromClock = (value) => {
    const [h, m] = String(value).split(":").map(Number);
    return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
};

/** Minutes → "8:30 AM", the style used in the scene data. */
export function toAmPm(minutes) {
    const m = ((minutes % 1440) + 1440) % 1440;
    const h = Math.floor(m / 60);
    const suffix = h < 12 ? "AM" : "PM";
    return `${h % 12 === 0 ? 12 : h % 12}:${String(m % 60).padStart(2, "0")} ${suffix}`;
}

/**
 * Opening hours text → editor rows: one per day (Monday first), each { closed, ranges:
 * [{ open, close }] } with "HH:MM" times. Returns null when the text cannot be read.
 */
export function textToWeek(text) {
    if (!String(text ?? "").trim()) {
        return DAY_NAMES.map((_, i) => ({ closed: i >= 5, ranges: [{ open: "09:00", close: "18:00" }] }));
    }
    const week = parseOpeningHours(text);
    if (!week) return null;
    return PARSER_INDEX.map((index) => {
        const ranges = week[index];
        if (!ranges.length) return { closed: true, ranges: [{ open: "09:00", close: "18:00" }] };
        return { closed: false, ranges: ranges.map(([start, end]) => ({ open: toClock(start), close: end >= 1440 && end - start >= 1440 ? "24:00" : toClock(end) })) };
    });
}

const rangeText = ({ open, close }) => {
    if (open === "00:00" && (close === "24:00" || close === "00:00")) return "Open 24 hours";
    return `${toAmPm(fromClock(open))} – ${toAmPm(fromClock(close === "24:00" ? "00:00" : close))}`;
};

/** Editor rows → "Monday: 8:30 AM – 5:30 PM; …; Sunday: Closed". */
export function weekToText(days) {
    return days
        .map((day, i) => `${DAY_NAMES[i]}: ${day.closed ? "Closed" : day.ranges.map(rangeText).join(", ")}`)
        .join("; ");
}

/** Problems in the editor rows, by day index: { 0: "…" }. */
export function weekProblems(days) {
    const problems = {};
    days.forEach((day, i) => {
        if (day.closed) return;
        for (const range of day.ranges) {
            const open = fromClock(range.open);
            const close = fromClock(range.close === "24:00" ? "00:00" : range.close);
            if (open === null || close === null) problems[i] = "Enter both times.";
            else if (close === open && !(range.open === "00:00")) problems[i] = "Opening and closing time are the same.";
            else if (close < open && close >= 3 * 60 && open >= 5 * 60) {
                problems[i] = `Closes at ${toAmPm(close)} the next morning. Did you mean ${toAmPm(close + 720)}?`;
            } else if (close < open) problems[i] = "Closes after midnight.";
        }
    });
    return problems;
}

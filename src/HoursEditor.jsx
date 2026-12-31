import { useEffect, useMemo, useState } from "react";
import { DAY_NAMES, textToWeek, weekProblems, weekToText } from "./hours.js";
import Icon from "./icons.jsx";
import { Notice, ToolButton, Toolbar } from "./ui.jsx";

/**
 * A weekly opening hours editor. It reads the current text and writes it back in the scene's
 * own format, which the map's window lights also read.
 */
export default function HoursEditor({ value, onSave, saving }) {
    const parsed = useMemo(() => textToWeek(value), [value]);
    const [days, setDays] = useState(parsed);
    const [rawMode, setRawMode] = useState(!parsed);
    const [raw, setRaw] = useState(value);

    useEffect(() => {
        setDays(parsed);
        setRaw(value);
        setRawMode(!parsed);
    }, [parsed, value]);

    const text = days ? weekToText(days) : raw;
    const problems = days ? weekProblems(days) : {};
    const changed = (rawMode ? raw : text).trim() !== String(value ?? "").trim();

    const update = (index, change) => setDays(days.map((day, i) => (i === index ? { ...day, ...change } : day)));
    const updateRange = (index, r, change) =>
        update(index, { ranges: days[index].ranges.map((range, j) => (j === r ? { ...range, ...change } : range)) });

    function copyMondayToWeekdays() {
        setDays(days.map((day, i) => (i > 0 && i < 5 ? structuredClone(days[0]) : day)));
    }

    if (rawMode) {
        return (
            <div className="hours">
                {!parsed && value && (
                    <Notice kind="warning">
                        These hours cannot be read, so the building's lights ignore them. Correct the text, or start again with the weekly editor.
                    </Notice>
                )}
                <textarea className="hours-raw" rows={4} value={raw} onChange={(e) => setRaw(e.target.value)} aria-label="Opening hours text" />
                <div className="form-actions">
                    <button type="button" className="btn" onClick={() => { setDays(textToWeek("")); setRawMode(false); }}>
                        Use the weekly editor
                    </button>
                    <button type="button" className="btn btn-primary" disabled={!changed || saving} onClick={() => onSave(raw.trim())}>
                        {saving ? "Saving…" : "Save hours"}
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="hours">
            <Toolbar>
                <ToolButton icon="copy" onClick={copyMondayToWeekdays}>Copy Monday to Tue–Fri</ToolButton>
                <ToolButton icon="clock" onClick={() => setDays(days.map(() => ({ closed: false, ranges: [{ open: "00:00", close: "24:00" }] })))}>
                    Open 24 hours
                </ToolButton>
                <ToolButton icon="edit" onClick={() => { setRaw(text); setRawMode(true); }}>Edit as text</ToolButton>
            </Toolbar>
            <table className="hours-table">
                <tbody>
                    {days.map((day, i) => (
                        <tr key={DAY_NAMES[i]} className={problems[i] ? "has-problem" : ""}>
                            <th scope="row">{DAY_NAMES[i]}</th>
                            <td className="hours-open-toggle">
                                <label className="switch">
                                    <input type="checkbox" checked={!day.closed} onChange={(e) => update(i, { closed: !e.target.checked })} />
                                    <span>{day.closed ? "Closed" : "Open"}</span>
                                </label>
                            </td>
                            <td>
                                {!day.closed &&
                                    day.ranges.map((range, r) => (
                                        <span key={r} className="hours-range">
                                            <input type="time" aria-label={`${DAY_NAMES[i]} opens`} value={range.open} onChange={(e) => updateRange(i, r, { open: e.target.value })} />
                                            <span>–</span>
                                            <input
                                                type="time"
                                                aria-label={`${DAY_NAMES[i]} closes`}
                                                value={range.close === "24:00" ? "00:00" : range.close}
                                                onChange={(e) => updateRange(i, r, { close: e.target.value })}
                                            />
                                            {day.ranges.length > 1 && (
                                                <button type="button" className="icon-btn" aria-label="Remove this period" onClick={() => update(i, { ranges: day.ranges.filter((_, j) => j !== r) })}>
                                                    <Icon name="close" size={14} />
                                                </button>
                                            )}
                                        </span>
                                    ))}
                                {!day.closed && day.ranges.length < 2 && (
                                    <button type="button" className="link-btn" onClick={() => update(i, { ranges: [...day.ranges, { open: "14:00", close: "18:00" }] })}>
                                        + Lunch break
                                    </button>
                                )}
                                {problems[i] && <p className="field-message">{problems[i]}</p>}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <div className="hours-preview">
                <span className="label">Saved as</span>
                <code>{text}</code>
            </div>
            <div className="form-actions">
                <button type="button" className="btn" disabled={!changed} onClick={() => setDays(parsed ?? textToWeek(""))}>
                    Undo changes
                </button>
                <button type="button" className="btn btn-primary" disabled={!changed || saving} onClick={() => onSave(text)}>
                    {saving ? "Saving…" : "Save hours"}
                </button>
            </div>
        </div>
    );
}

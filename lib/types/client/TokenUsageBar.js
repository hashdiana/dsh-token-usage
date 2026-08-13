import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * The token-usage dock bar: a click-to-open details panel plus a compact
 * chip row under the composer card showing context occupancy, billed
 * input/output tokens, cache-hit share, decode throughput, and first-token
 * latency. Registered into `conversation.composer.dock`, shadowing the
 * shipped plain-text stats line (cell id "stats", priority -1).
 *
 * All figures ride the durable whole-log projections (`sessionStats`,
 * `tokenUsage`, `contextPressure`, `contextBreakdown`); the window fold
 * serves only as the no-projection fallback.
 * @module dsh-token-usage/client/TokenUsageBar
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { billedInputTokens, cacheHitPercent, contextOccupancy, deriveStats, formatDuration, formatTokens, formatTokensPerSecond, tokensPerSecondOf, ttftAverageOf, } from "./derive.js";
import css from './TokenUsageBar.module.css';
/** Occupancy tone by percentage: ok / warn / danger. */
function occupancyTone(percent) {
    if (percent < 50)
        return 'ok';
    if (percent < 80)
        return 'warn';
    return 'danger';
}
/** Width percent for a stacked segment; clamps to keep every bucket visible. */
function segmentWidth(part, total) {
    if (total <= 0)
        return '0%';
    return `${Math.max(2, Math.round((part / total) * 100))}%`;
}
/**
 * Render the token-usage bar and its details panel.
 * @param props - framework props subset (see {@link TokenUsageBarProps}).
 * @returns the dock entry content, or null until any usage datum exists.
 */
export function TokenUsageBar({ session, useProjection, t }) {
    const usage = useProjection('tokenUsage');
    const pressure = useProjection('contextPressure');
    const breakdown = useProjection('contextBreakdown');
    const projected = useProjection('sessionStats');
    const stats = useMemo(() => projected ?? deriveStats(session.chat.legacy.nodes), [projected, session.chat.legacy.nodes]);
    const occupancy = useMemo(() => contextOccupancy(pressure), [pressure]);
    const inputTotal = usage === undefined ? 0 : billedInputTokens(usage);
    const hasUsage = usage !== undefined && (inputTotal > 0 || usage.outputTokens > 0);
    const hasStats = stats.steps > 0;
    const tps = tokensPerSecondOf(stats);
    const ttft = ttftAverageOf(stats);
    const cacheHit = usage === undefined ? null : cacheHitPercent(usage);
    const [open, setOpen] = useState(false);
    const rootRef = useRef(null);
    const scrollRef = useRef(null);
    const [fadeTop, setFadeTop] = useState(false);
    const [fadeBottom, setFadeBottom] = useState(false);
    // Edge fades: show a top/bottom gradient only while the panel can scroll in
    // that direction. Runs after each render (content size may have changed) and
    // on every scroll; setting an unchanged boolean bails out of re-rendering.
    useLayoutEffect(() => {
        const el = scrollRef.current;
        if (el === null)
            return;
        const update = () => {
            setFadeTop(el.scrollTop > 1);
            setFadeBottom(el.scrollTop + el.clientHeight < el.scrollHeight - 1);
        };
        update();
        el.addEventListener('scroll', update, { passive: true });
        return () => { el.removeEventListener('scroll', update); };
    });
    // Close on outside pointer-down or Escape while the panel is open; the
    // listeners ride the fiber's React tree and are removed on unmount.
    useEffect(() => {
        if (!open)
            return;
        const onPointerDown = (event) => {
            if (rootRef.current !== null && !rootRef.current.contains(event.target)) {
                setOpen(false);
            }
        };
        const onKeyDown = (event) => {
            if (event.key === 'Escape')
                setOpen(false);
        };
        document.addEventListener('pointerdown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [open]);
    const chips = [];
    if (occupancy !== null) {
        chips.push(_jsxs("span", { className: css.chip, title: `${t('panel.context')}: ${formatTokens(occupancy.usedTokens)} / ${formatTokens(occupancy.contextWindow)}`, children: [_jsx("span", { className: css.label, children: t('bar.context') }), _jsx("span", { className: css.contextBar, "aria-hidden": "true", children: _jsx("span", { className: css.contextFill, "data-tone": occupancyTone(occupancy.percent), style: { width: `${occupancy.percent}%` } }) }), _jsxs("span", { className: css.value, children: [occupancy.percent, "%"] })] }, "context"));
    }
    if (hasUsage && inputTotal > 0) {
        const parts = [];
        if (usage.cacheReadTokens > 0)
            parts.push(`${t('panel.cacheRead')} ${formatTokens(usage.cacheReadTokens)}`);
        if (usage.cacheWriteTokens > 0)
            parts.push(`${t('panel.cacheWrite')} ${formatTokens(usage.cacheWriteTokens)}`);
        if (usage.uncachedInputTokens > 0)
            parts.push(`${t('panel.uncached')} ${formatTokens(usage.uncachedInputTokens)}`);
        chips.push(_jsxs("span", { className: css.chip, title: parts.join(' · '), children: [_jsx("span", { className: `${css.swatch} ${css.swatchInput}`, "aria-hidden": "true" }), _jsx("span", { className: css.label, children: t('bar.input') }), _jsx("span", { className: css.value, children: formatTokens(inputTotal) })] }, "input"));
    }
    if (hasUsage && usage.outputTokens > 0) {
        chips.push(_jsxs("span", { className: css.chip, children: [_jsx("span", { className: `${css.swatch} ${css.swatchOutput}`, "aria-hidden": "true" }), _jsx("span", { className: css.label, children: t('bar.output') }), _jsx("span", { className: css.value, children: formatTokens(usage.outputTokens) })] }, "output"));
    }
    if (cacheHit !== null && usage !== undefined) {
        chips.push(_jsxs("span", { className: css.chip, title: `${t('panel.cacheRead')}: ${formatTokens(usage.cacheReadTokens)}`, children: [_jsx("span", { className: `${css.swatch} ${css.swatchCache}`, "aria-hidden": "true" }), _jsx("span", { className: css.value, children: t('bar.cacheHit', { percent: cacheHit }) })] }, "cache"));
    }
    if (tps !== null) {
        chips.push(_jsx("span", { className: css.chip, children: _jsx("span", { className: css.value, children: t('bar.throughput', { tps: formatTokensPerSecond(tps) }) }) }, "tps"));
    }
    if (ttft !== null) {
        chips.push(_jsx("span", { className: css.chip, children: _jsx("span", { className: css.value, children: t('bar.ttft', { duration: formatDuration(ttft) }) }) }, "ttft"));
    }
    if (chips.length === 0)
        return null;
    const tone = occupancy === null ? 'ok' : occupancyTone(occupancy.percent);
    return (_jsxs("div", { className: css.root, ref: rootRef, children: [_jsx("button", { type: "button", className: css.bar, "aria-expanded": open, "aria-label": t('aria.toggle'), onClick: () => { setOpen(!open); }, children: chips }), open && (_jsxs("div", { className: css.panel, role: "region", "aria-label": t('panel.title'), children: [_jsxs("div", { className: css.panelScroll, ref: scrollRef, children: [_jsxs("div", { className: css.panelTitle, children: [_jsx("span", { children: t('panel.title') }), occupancy !== null && _jsxs("span", { className: css.panelPercent, children: [occupancy.percent, "%"] })] }), occupancy !== null && (_jsxs("div", { className: css.section, children: [_jsx("div", { className: css.sectionTitle, children: t('panel.context') }), _jsx("div", { className: css.panelBar, "aria-hidden": "true", children: _jsx("span", { className: css.panelBarFill, "data-tone": tone, style: { width: `${occupancy.percent}%` } }) }), _jsx("dl", { children: _jsxs("div", { className: css.row, children: [_jsx("dt", { children: t('panel.contextUsed', { used: formatTokens(occupancy.usedTokens), window: formatTokens(occupancy.contextWindow) }) }), _jsxs("dd", { children: [occupancy.percent, "%"] })] }) })] })), breakdown !== undefined && (breakdown.systemTokens + breakdown.toolsTokens + breakdown.messageTokens) > 0 && (_jsx(ContextBreakdownRows, { breakdown: breakdown, t: t })), hasUsage && (_jsxs("div", { className: css.section, children: [_jsx("div", { className: css.sectionTitle, children: t('panel.inputSplit') }), inputTotal > 0 && (_jsxs("div", { className: css.stack, "aria-hidden": "true", children: [_jsx("span", { className: `${css.stackSegment} ${css.stackCacheRead}`, style: { width: segmentWidth(usage.cacheReadTokens, inputTotal) } }), _jsx("span", { className: `${css.stackSegment} ${css.stackCacheWrite}`, style: { width: segmentWidth(usage.cacheWriteTokens, inputTotal) } }), _jsx("span", { className: `${css.stackSegment} ${css.stackUncached}`, style: { width: segmentWidth(usage.uncachedInputTokens, inputTotal) } })] })), _jsxs("dl", { children: [usage.cacheReadTokens > 0 && (_jsxs("div", { className: css.row, children: [_jsxs("dt", { children: [_jsx("span", { className: `${css.legendDot} ${css.dotCacheRead}`, "aria-hidden": "true" }), t('panel.cacheRead')] }), _jsx("dd", { children: formatTokens(usage.cacheReadTokens) })] })), usage.cacheWriteTokens > 0 && (_jsxs("div", { className: css.row, children: [_jsxs("dt", { children: [_jsx("span", { className: `${css.legendDot} ${css.dotCacheWrite}`, "aria-hidden": "true" }), t('panel.cacheWrite')] }), _jsx("dd", { children: formatTokens(usage.cacheWriteTokens) })] })), usage.uncachedInputTokens > 0 && (_jsxs("div", { className: css.row, children: [_jsxs("dt", { children: [_jsx("span", { className: `${css.legendDot} ${css.dotUncached}`, "aria-hidden": "true" }), t('panel.uncached')] }), _jsx("dd", { children: formatTokens(usage.uncachedInputTokens) })] })), inputTotal > 0 && (_jsxs("div", { className: css.row, children: [_jsx("dt", { children: t('panel.inputTotal') }), _jsx("dd", { children: formatTokens(inputTotal) })] })), _jsxs("div", { className: css.row, children: [_jsx("dt", { children: t('panel.output') }), _jsx("dd", { children: formatTokens(usage.outputTokens) })] }), cacheHit !== null && (_jsxs("div", { className: css.row, children: [_jsx("dt", { children: t('panel.cacheHit') }), _jsxs("dd", { children: [cacheHit, "%"] })] }))] })] })), (tps !== null || ttft !== null) && (_jsxs("div", { className: css.section, children: [_jsx("div", { className: css.sectionTitle, children: t('panel.speed') }), _jsxs("dl", { children: [tps !== null && (_jsxs("div", { className: css.row, children: [_jsx("dt", { children: t('panel.throughput') }), _jsx("dd", { children: t('bar.throughput', { tps: formatTokensPerSecond(tps) }) })] })), ttft !== null && (_jsxs("div", { className: css.row, children: [_jsx("dt", { children: t('panel.ttft') }), _jsx("dd", { children: formatDuration(ttft) })] }))] })] })), hasStats && (_jsxs("div", { className: css.section, children: [_jsx("div", { className: css.sectionTitle, children: t('panel.session') }), _jsxs("dl", { children: [_jsxs("div", { className: css.row, children: [_jsx("dt", { children: t('panel.turns', { turns: stats.turns }) }), _jsx("dd", { children: t('panel.steps', { steps: stats.steps }) })] }), stats.llmMs > 0 && (_jsxs("div", { className: css.row, children: [_jsx("dt", { children: t('panel.llmTime', { duration: formatDuration(stats.llmMs) }) }), _jsx("dd", {})] })), stats.toolMs > 0 && (_jsxs("div", { className: css.row, children: [_jsx("dt", { children: t('panel.toolTime', { duration: formatDuration(stats.toolMs) }) }), _jsx("dd", {})] }))] })] }))] }), _jsx("div", { className: css.fadeTop, "data-visible": fadeTop || undefined, "aria-hidden": "true" }), _jsx("div", { className: css.fadeBottom, "data-visible": fadeBottom || undefined, "aria-hidden": "true" })] }))] }));
}
/**
 * Heuristic context-composition rows (system prompt / tools / messages).
 * The figures are the meter's fixed density estimates — approximations of
 * composition, never a total (see the token-meter projection docs).
 */
function ContextBreakdownRows({ breakdown, t }) {
    const total = breakdown.systemTokens + breakdown.toolsTokens + breakdown.messageTokens;
    return (_jsxs("div", { className: css.section, children: [_jsx("div", { className: css.sectionTitle, children: t('panel.composition') }), _jsxs("div", { className: css.stack, "aria-hidden": "true", children: [_jsx("span", { className: `${css.stackSegment} ${css.stackSystem}`, style: { width: segmentWidth(breakdown.systemTokens, total) } }), _jsx("span", { className: `${css.stackSegment} ${css.stackTools}`, style: { width: segmentWidth(breakdown.toolsTokens, total) } }), _jsx("span", { className: `${css.stackSegment} ${css.stackMessages}`, style: { width: segmentWidth(breakdown.messageTokens, total) } })] }), _jsxs("dl", { children: [_jsxs("div", { className: css.row, children: [_jsxs("dt", { children: [_jsx("span", { className: `${css.legendDot} ${css.dotSystem}`, "aria-hidden": "true" }), t('panel.system')] }), _jsx("dd", { children: formatTokens(breakdown.systemTokens) })] }), _jsxs("div", { className: css.row, children: [_jsxs("dt", { children: [_jsx("span", { className: `${css.legendDot} ${css.dotTools}`, "aria-hidden": "true" }), t('panel.tools')] }), _jsx("dd", { children: formatTokens(breakdown.toolsTokens) })] }), _jsxs("div", { className: css.row, children: [_jsxs("dt", { children: [_jsx("span", { className: `${css.legendDot} ${css.dotMessages}`, "aria-hidden": "true" }), t('panel.messages')] }), _jsx("dd", { children: formatTokens(breakdown.messageTokens) })] })] })] }));
}
//# sourceMappingURL=TokenUsageBar.js.map
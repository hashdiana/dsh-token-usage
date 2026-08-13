/**
 * Pure display derivation for the token-usage bar. All figures ride the
 * durable whole-log projections (`sessionStats`, `tokenUsage`,
 * `contextPressure`) because the conversation window is paged and compaction
 * rewrites it; the node fold below answers "what is on screen" only when no
 * projection value is served — its field names deliberately mirror the
 * official window fold (dsh-client-ui-conversation `deriveStats`) so the two
 * swap wholesale.
 * @module dsh-token-usage/client/derive
 */
/** Provider completion tokens when the usage sample carries them (mirrors the official reader). */
function usageOutputTokens(usage) {
    if (typeof usage !== 'object' || usage === null)
        return null;
    const value = usage.outputTokens;
    return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}
/** Read one assistant node's TTFT, decode wall time, and output tokens. */
function assistantStepReading(node) {
    if (node.kind !== 'assistant')
        return { ttftMs: null, decodeMs: null, outputTokens: null };
    const timing = node.timing;
    return {
        ttftMs: timing !== undefined && timing.stepStartTime !== null && timing.firstTokenTime !== null
            ? Math.max(0, timing.firstTokenTime - timing.stepStartTime)
            : null,
        decodeMs: timing !== undefined && timing.firstTokenTime !== null
            ? Math.max(0, timing.completedTime - timing.firstTokenTime)
            : null,
        outputTokens: usageOutputTokens(node.usage),
    };
}
/**
 * Fold assistant and tool-result nodes into window-scoped display totals —
 * the FALLBACK for assemblies without the `sessionStats` projection.
 * @param nodes - snapshot nodes.
 * @returns fallback counts and summed wall times.
 */
export function deriveStats(nodes) {
    const turns = new Set();
    let steps = 0;
    let llmMs = 0;
    let toolMs = 0;
    let ttftMs = 0;
    let ttftSteps = 0;
    let decodeMs = 0;
    let decodeTokens = 0;
    for (const node of nodes) {
        if (node.kind === 'tool-result') {
            if (node.callTime !== null)
                toolMs += Math.max(0, node.time - node.callTime);
            continue;
        }
        if (node.kind !== 'assistant')
            continue;
        turns.add(node.turn);
        steps += 1;
        if (node.timing !== undefined && node.timing.stepStartTime !== null) {
            llmMs += Math.max(0, node.timing.completedTime - node.timing.stepStartTime);
        }
        const reading = assistantStepReading(node);
        if (reading.ttftMs !== null) {
            ttftMs += reading.ttftMs;
            ttftSteps += 1;
        }
        if (reading.decodeMs !== null && reading.outputTokens !== null) {
            decodeMs += reading.decodeMs;
            decodeTokens += reading.outputTokens;
        }
    }
    return { turns: turns.size, steps, llmMs, toolMs, ttftMs, ttftSteps, decodeMs, decodeTokens };
}
/** Compact token count: 517 / 12.2K / 517K / 1.2M (one decimal under three digits). */
export function formatTokens(n) {
    const scaled = (v) => (v >= 100 ? String(Math.round(v)) : String(Math.round(v * 10) / 10));
    if (n < 1e3)
        return String(n);
    if (n < 1e6)
        return `${scaled(n / 1e3)}K`;
    return `${scaled(n / 1e6)}M`;
}
/** Compact duration: 45.2s under a minute, 2m42s from there on. */
export function formatDuration(ms) {
    const s = ms / 1e3;
    if (s < 60)
        return `${Math.round(s * 10) / 10}s`;
    const whole = Math.round(s);
    return `${Math.floor(whole / 60)}m${whole % 60}s`;
}
/** Compact decode throughput: one decimal under 10, integer from there on. */
export function formatTokensPerSecond(tps) {
    const clamped = Math.max(0, tps);
    return clamped >= 10 ? String(Math.round(clamped)) : String(Math.round(clamped * 10) / 10);
}
/** Sum the three disjoint prompt-side billing buckets. */
export function billedInputTokens(usage) {
    return usage.uncachedInputTokens + usage.cacheReadTokens + usage.cacheWriteTokens;
}
/** Cache-hit share of prompt-side input over the whole durable log. */
export function cacheHitPercent(usage) {
    const denominator = billedInputTokens(usage);
    return denominator === 0 ? null : Math.round((usage.cacheReadTokens / denominator) * 100);
}
/**
 * Approximate context occupancy, using the same integer rounding and upper
 * clamp as the official display. The numerator is `projectedTokens` — the
 * provider sample carried forward over the surface's movement since — so
 * compaction shows immediately instead of waiting for the next request to
 * report usage; it falls back to the bare sample only for a log whose
 * projection predates that field.
 */
export function contextOccupancy(pressure) {
    const usedTokens = pressure?.projectedTokens ?? pressure?.pressureTokens;
    if (usedTokens === undefined || pressure?.contextWindow === undefined)
        return null;
    return {
        percent: Math.min(100, Math.round((usedTokens / pressure.contextWindow) * 100)),
        usedTokens,
        contextWindow: pressure.contextWindow,
    };
}
/** Decode throughput over usage-reporting steps; null when no sampled step exists. */
export function tokensPerSecondOf(stats) {
    return stats.decodeMs > 0 ? stats.decodeTokens / (stats.decodeMs / 1e3) : null;
}
/** Mean first-token latency over steps that recorded one; null when none did. */
export function ttftAverageOf(stats) {
    return stats.ttftSteps > 0 ? stats.ttftMs / stats.ttftSteps : null;
}
//# sourceMappingURL=derive.js.map
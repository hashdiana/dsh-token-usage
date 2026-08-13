window.__ModuleLoader__.load({
	id: "dsh-token-usage",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		let react = require("react");
		let react_jsx_runtime = require("react/jsx-runtime");
		//#region src/client/locales.ts
		/**
		* `tokenUsage` namespace dictionaries. The zh dictionary is the key-set
		* source of truth; `en` is checked complete against it at compile time.
		* @module dsh-token-usage/client/locales
		*/
		/** The dictionary namespace owned by this plugin. */
		const NS = "tokenUsage";
		/** Simplified Chinese dictionary (the key-set source of truth). */
		const zh = {
			"bar.context": "上下文",
			"bar.input": "输入",
			"bar.output": "输出",
			"bar.cacheHit": "命中率 {percent}%",
			"bar.throughput": "{tps} tok/s",
			"bar.ttft": "TTFT {duration}",
			"panel.title": "Token 用量明细",
			"panel.context": "上下文占用",
			"panel.contextUsed": "{used} / {window}",
			"panel.inputSplit": "输入构成",
			"panel.composition": "上下文构成",
			"panel.cacheRead": "缓存读取",
			"panel.cacheWrite": "缓存写入",
			"panel.uncached": "未命中输入",
			"panel.system": "系统提示",
			"panel.tools": "工具",
			"panel.messages": "对话",
			"panel.inputTotal": "输入总计",
			"panel.output": "输出",
			"panel.cacheHit": "缓存命中",
			"panel.throughput": "吞吐",
			"panel.ttft": "首字延迟",
			"panel.speed": "速度",
			"panel.session": "会话",
			"panel.turns": "{turns} 轮",
			"panel.steps": "{steps} 步",
			"panel.llmTime": "模型耗时 {duration}",
			"panel.toolTime": "工具耗时 {duration}",
			"aria.toggle": "展开或收起 Token 用量明细"
		};
		/** English dictionary, checked complete against the zh key set. */
		const en = {
			"bar.context": "context",
			"bar.input": "input",
			"bar.output": "output",
			"bar.cacheHit": "hit rate {percent}%",
			"bar.throughput": "{tps} tok/s",
			"bar.ttft": "TTFT {duration}",
			"panel.title": "Token usage",
			"panel.context": "Context",
			"panel.contextUsed": "{used} / {window}",
			"panel.inputSplit": "Input split",
			"panel.composition": "Context composition",
			"panel.cacheRead": "Cache read",
			"panel.cacheWrite": "Cache write",
			"panel.uncached": "Uncached input",
			"panel.system": "System",
			"panel.tools": "Tools",
			"panel.messages": "Messages",
			"panel.inputTotal": "Input total",
			"panel.output": "Output",
			"panel.cacheHit": "Cache hit",
			"panel.throughput": "Throughput",
			"panel.ttft": "First token",
			"panel.speed": "Speed",
			"panel.session": "Session",
			"panel.turns": "{turns} turns",
			"panel.steps": "{steps} steps",
			"panel.llmTime": "Model {duration}",
			"panel.toolTime": "Tools {duration}",
			"aria.toggle": "Toggle token usage details"
		};
		//#endregion
		//#region src/client/derive.ts
		/** Provider completion tokens when the usage sample carries them (mirrors the official reader). */
		function usageOutputTokens(usage) {
			if (typeof usage !== "object" || usage === null) return null;
			const value = usage.outputTokens;
			return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
		}
		/** Read one assistant node's TTFT, decode wall time, and output tokens. */
		function assistantStepReading(node) {
			if (node.kind !== "assistant") return {
				ttftMs: null,
				decodeMs: null,
				outputTokens: null
			};
			const timing = node.timing;
			return {
				ttftMs: timing !== void 0 && timing.stepStartTime !== null && timing.firstTokenTime !== null ? Math.max(0, timing.firstTokenTime - timing.stepStartTime) : null,
				decodeMs: timing !== void 0 && timing.firstTokenTime !== null ? Math.max(0, timing.completedTime - timing.firstTokenTime) : null,
				outputTokens: usageOutputTokens(node.usage)
			};
		}
		/**
		* Fold assistant and tool-result nodes into window-scoped display totals —
		* the FALLBACK for assemblies without the `sessionStats` projection.
		* @param nodes - snapshot nodes.
		* @returns fallback counts and summed wall times.
		*/
		function deriveStats(nodes) {
			const turns = /* @__PURE__ */ new Set();
			let steps = 0;
			let llmMs = 0;
			let toolMs = 0;
			let ttftMs = 0;
			let ttftSteps = 0;
			let decodeMs = 0;
			let decodeTokens = 0;
			for (const node of nodes) {
				if (node.kind === "tool-result") {
					if (node.callTime !== null) toolMs += Math.max(0, node.time - node.callTime);
					continue;
				}
				if (node.kind !== "assistant") continue;
				turns.add(node.turn);
				steps += 1;
				if (node.timing !== void 0 && node.timing.stepStartTime !== null) llmMs += Math.max(0, node.timing.completedTime - node.timing.stepStartTime);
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
			return {
				turns: turns.size,
				steps,
				llmMs,
				toolMs,
				ttftMs,
				ttftSteps,
				decodeMs,
				decodeTokens
			};
		}
		/** Compact token count: 517 / 12.2K / 517K / 1.2M (one decimal under three digits). */
		function formatTokens(n) {
			const scaled = (v) => v >= 100 ? String(Math.round(v)) : String(Math.round(v * 10) / 10);
			if (n < 1e3) return String(n);
			if (n < 1e6) return `${scaled(n / 1e3)}K`;
			return `${scaled(n / 1e6)}M`;
		}
		/** Compact duration: 45.2s under a minute, 2m42s from there on. */
		function formatDuration(ms) {
			const s = ms / 1e3;
			if (s < 60) return `${Math.round(s * 10) / 10}s`;
			const whole = Math.round(s);
			return `${Math.floor(whole / 60)}m${whole % 60}s`;
		}
		/** Compact decode throughput: one decimal under 10, integer from there on. */
		function formatTokensPerSecond(tps) {
			const clamped = Math.max(0, tps);
			return clamped >= 10 ? String(Math.round(clamped)) : String(Math.round(clamped * 10) / 10);
		}
		/** Sum the three disjoint prompt-side billing buckets. */
		function billedInputTokens(usage) {
			return usage.uncachedInputTokens + usage.cacheReadTokens + usage.cacheWriteTokens;
		}
		/** Cache-hit share of prompt-side input over the whole durable log. */
		function cacheHitPercent(usage) {
			const denominator = billedInputTokens(usage);
			return denominator === 0 ? null : Math.round(usage.cacheReadTokens / denominator * 100);
		}
		/**
		* Approximate context occupancy, using the same integer rounding and upper
		* clamp as the official display. The numerator is `projectedTokens` — the
		* provider sample carried forward over the surface's movement since — so
		* compaction shows immediately instead of waiting for the next request to
		* report usage; it falls back to the bare sample only for a log whose
		* projection predates that field.
		*/
		function contextOccupancy(pressure) {
			const usedTokens = pressure?.projectedTokens ?? pressure?.pressureTokens;
			if (usedTokens === void 0 || pressure?.contextWindow === void 0) return null;
			return {
				percent: Math.min(100, Math.round(usedTokens / pressure.contextWindow * 100)),
				usedTokens,
				contextWindow: pressure.contextWindow
			};
		}
		/** Decode throughput over usage-reporting steps; null when no sampled step exists. */
		function tokensPerSecondOf(stats) {
			return stats.decodeMs > 0 ? stats.decodeTokens / (stats.decodeMs / 1e3) : null;
		}
		/** Mean first-token latency over steps that recorded one; null when none did. */
		function ttftAverageOf(stats) {
			return stats.ttftSteps > 0 ? stats.ttftMs / stats.ttftSteps : null;
		}
		//#endregion
		//#region \0dsh-css:E:\ds\dsh-token-usage\src\client\TokenUsageBar.module.css.mjs
		const css = ".vmspOW_root{box-sizing:border-box;width:100%;max-width:var(--dsh-chat-content-width,748px);margin:0 auto;position:relative}.vmspOW_bar{box-sizing:border-box;width:100%;color:var(--dsw-alias-label-secondary);cursor:pointer;background:0 0;border:none;border-radius:8px;flex-wrap:wrap;justify-content:center;align-items:center;gap:4px 6px;padding:8px 0 0;font-size:12px;line-height:20px;display:flex}.vmspOW_bar:hover .vmspOW_chip{background:var(--dsw-alias-interactive-bg-hover)}.vmspOW_bar:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}.vmspOW_chip{box-sizing:border-box;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);white-space:nowrap;border-radius:999px;align-items:center;gap:5px;padding:1px 8px;display:inline-flex}.vmspOW_swatch{background:var(--dsw-alias-label-tertiary);border-radius:2px;flex:none;width:7px;height:7px;display:inline-block}.vmspOW_swatchInput{background:var(--dsw-static-blue-450)}.vmspOW_swatchOutput{background:var(--dsw-alias-state-success-primary)}.vmspOW_swatchCache{background:var(--dsw-static-amber-500)}.vmspOW_label{color:var(--dsw-alias-label-tertiary)}.vmspOW_value{font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-primary)}.vmspOW_contextBar{background:var(--dsw-alias-interactive-bg-hover);vertical-align:middle;border-radius:999px;flex:none;width:44px;height:4px;display:inline-block;overflow:hidden}.vmspOW_contextFill{background:var(--dsw-alias-state-success-primary);border-radius:999px;height:100%;display:block}.vmspOW_contextFill[data-tone=warn]{background:var(--dsw-alias-state-warn-primary)}.vmspOW_contextFill[data-tone=danger]{background:var(--dsw-alias-state-error-primary)}.vmspOW_panel{z-index:100;box-sizing:border-box;border:1px solid var(--dsw-alias-border-inverted);background:var(--dsw-specific-menu);width:min(380px,100vw - 32px);box-shadow:var(--dsw-shadow-lv3);color:var(--dsw-alias-label-secondary);text-align:left;cursor:default;border-radius:12px;font-size:12px;line-height:20px;position:absolute;bottom:calc(100% + 8px);left:50%;overflow:hidden;transform:translate(-50%)}.vmspOW_panelScroll{box-sizing:border-box;overscroll-behavior:contain;max-height:min(60vh,480px);padding:12px;overflow-y:auto}.vmspOW_fadeTop,.vmspOW_fadeBottom{pointer-events:none;opacity:0;height:32px;transition:opacity .16s;position:absolute;left:0;right:0}.vmspOW_fadeTop{background:linear-gradient(to bottom, var(--dsw-specific-menu) 0%, var(--dsw-specific-menu) 30%, transparent 100%);top:0}.vmspOW_fadeBottom{background:linear-gradient(to top, var(--dsw-specific-menu) 0%, var(--dsw-specific-menu) 30%, transparent 100%);bottom:0}.vmspOW_fadeTop[data-visible],.vmspOW_fadeBottom[data-visible]{opacity:1}@media (prefers-reduced-motion:reduce){.vmspOW_fadeTop,.vmspOW_fadeBottom{transition:none}}.vmspOW_panelTitle{color:var(--dsw-alias-label-primary);justify-content:space-between;align-items:baseline;gap:8px;font-weight:500;display:flex}.vmspOW_panelPercent{font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary)}.vmspOW_section{border-top:1px solid var(--dsw-alias-border-l1);margin-top:8px;padding-top:8px}.vmspOW_section:first-of-type{border-top:none;margin-top:0;padding-top:0}.vmspOW_sectionTitle{color:var(--dsw-alias-label-tertiary);margin-bottom:4px;font-size:11px;line-height:16px}.vmspOW_panelBar{box-sizing:border-box;background:var(--dsw-alias-interactive-bg-hover);border-radius:999px;height:6px;overflow:hidden}.vmspOW_panelBarFill{background:var(--dsw-alias-state-success-primary);border-radius:999px;height:100%;display:block}.vmspOW_panelBarFill[data-tone=warn]{background:var(--dsw-alias-state-warn-primary)}.vmspOW_panelBarFill[data-tone=danger]{background:var(--dsw-alias-state-error-primary)}.vmspOW_stack{background:var(--dsw-alias-interactive-bg-hover);border-radius:999px;gap:1px;height:6px;display:flex;overflow:hidden}.vmspOW_stackSegment{border-radius:1px;flex:none;min-width:2px}.vmspOW_stackCacheRead{background:var(--dsw-static-blue-450)}.vmspOW_stackCacheWrite{background:var(--dsw-static-amber-500)}.vmspOW_stackUncached,.vmspOW_stackSystem{background:var(--dsw-static-neutral-bluish-400)}.vmspOW_stackTools{background:#a78bfa}.vmspOW_stackMessages{background:var(--dsw-static-blue-450)}.vmspOW_row{justify-content:space-between;align-items:center;gap:12px;padding:1px 0;display:flex}.vmspOW_row dt{color:var(--dsw-alias-label-secondary);align-items:center;gap:6px;display:inline-flex}.vmspOW_row dd{font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-primary);margin:0}.vmspOW_legendDot{vertical-align:baseline;border-radius:2px;flex:none;width:8px;height:8px;display:inline-block}.vmspOW_dotCacheRead{background:var(--dsw-static-blue-450)}.vmspOW_dotCacheWrite{background:var(--dsw-static-amber-500)}.vmspOW_dotUncached,.vmspOW_dotSystem{background:var(--dsw-static-neutral-bluish-400)}.vmspOW_dotTools{background:#a78bfa}.vmspOW_dotMessages{background:var(--dsw-static-blue-450)}";
		const tagId = "dsh-token-usage/TokenUsageBar.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-token-usage";
			tag.dataset.pluginCss = tagId;
			tag.textContent = css;
			document.head.appendChild(tag);
		}
		var TokenUsageBar_module_css_default = {
			"contextBar": "vmspOW_contextBar",
			"stack": "vmspOW_stack",
			"swatchCache": "vmspOW_swatchCache",
			"root": "vmspOW_root",
			"swatch": "vmspOW_swatch",
			"stackCacheRead": "vmspOW_stackCacheRead",
			"stackSegment": "vmspOW_stackSegment",
			"dotTools": "vmspOW_dotTools",
			"stackUncached": "vmspOW_stackUncached",
			"panelTitle": "vmspOW_panelTitle",
			"stackMessages": "vmspOW_stackMessages",
			"panelBarFill": "vmspOW_panelBarFill",
			"swatchOutput": "vmspOW_swatchOutput",
			"dotCacheRead": "vmspOW_dotCacheRead",
			"dotMessages": "vmspOW_dotMessages",
			"bar": "vmspOW_bar",
			"dotCacheWrite": "vmspOW_dotCacheWrite",
			"panelScroll": "vmspOW_panelScroll",
			"dotSystem": "vmspOW_dotSystem",
			"chip": "vmspOW_chip",
			"label": "vmspOW_label",
			"legendDot": "vmspOW_legendDot",
			"value": "vmspOW_value",
			"dotUncached": "vmspOW_dotUncached",
			"fadeTop": "vmspOW_fadeTop",
			"section": "vmspOW_section",
			"sectionTitle": "vmspOW_sectionTitle",
			"stackSystem": "vmspOW_stackSystem",
			"stackCacheWrite": "vmspOW_stackCacheWrite",
			"row": "vmspOW_row",
			"fadeBottom": "vmspOW_fadeBottom",
			"stackTools": "vmspOW_stackTools",
			"panel": "vmspOW_panel",
			"panelPercent": "vmspOW_panelPercent",
			"panelBar": "vmspOW_panelBar",
			"swatchInput": "vmspOW_swatchInput",
			"contextFill": "vmspOW_contextFill"
		};
		//#endregion
		//#region src/client/TokenUsageBar.tsx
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
		/** Occupancy tone by percentage: ok / warn / danger. */
		function occupancyTone(percent) {
			if (percent < 50) return "ok";
			if (percent < 80) return "warn";
			return "danger";
		}
		/** Width percent for a stacked segment; clamps to keep every bucket visible. */
		function segmentWidth(part, total) {
			if (total <= 0) return "0%";
			return `${Math.max(2, Math.round(part / total * 100))}%`;
		}
		/**
		* Render the token-usage bar and its details panel.
		* @param props - framework props subset (see {@link TokenUsageBarProps}).
		* @returns the dock entry content, or null until any usage datum exists.
		*/
		function TokenUsageBar({ session, useProjection, t }) {
			const usage = useProjection("tokenUsage");
			const pressure = useProjection("contextPressure");
			const breakdown = useProjection("contextBreakdown");
			const projected = useProjection("sessionStats");
			const stats = (0, react.useMemo)(() => projected ?? deriveStats(session.chat.legacy.nodes), [projected, session.chat.legacy.nodes]);
			const occupancy = (0, react.useMemo)(() => contextOccupancy(pressure), [pressure]);
			const inputTotal = usage === void 0 ? 0 : billedInputTokens(usage);
			const hasUsage = usage !== void 0 && (inputTotal > 0 || usage.outputTokens > 0);
			const hasStats = stats.steps > 0;
			const tps = tokensPerSecondOf(stats);
			const ttft = ttftAverageOf(stats);
			const cacheHit = usage === void 0 ? null : cacheHitPercent(usage);
			const [open, setOpen] = (0, react.useState)(false);
			const rootRef = (0, react.useRef)(null);
			const scrollRef = (0, react.useRef)(null);
			const [fadeTop, setFadeTop] = (0, react.useState)(false);
			const [fadeBottom, setFadeBottom] = (0, react.useState)(false);
			(0, react.useLayoutEffect)(() => {
				const el = scrollRef.current;
				if (el === null) return;
				const update = () => {
					setFadeTop(el.scrollTop > 1);
					setFadeBottom(el.scrollTop + el.clientHeight < el.scrollHeight - 1);
				};
				update();
				el.addEventListener("scroll", update, { passive: true });
				return () => {
					el.removeEventListener("scroll", update);
				};
			});
			(0, react.useEffect)(() => {
				if (!open) return;
				const onPointerDown = (event) => {
					if (rootRef.current !== null && !rootRef.current.contains(event.target)) setOpen(false);
				};
				const onKeyDown = (event) => {
					if (event.key === "Escape") setOpen(false);
				};
				document.addEventListener("pointerdown", onPointerDown);
				document.addEventListener("keydown", onKeyDown);
				return () => {
					document.removeEventListener("pointerdown", onPointerDown);
					document.removeEventListener("keydown", onKeyDown);
				};
			}, [open]);
			const chips = [];
			if (occupancy !== null) chips.push(/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
				className: TokenUsageBar_module_css_default.chip,
				title: `${t("panel.context")}: ${formatTokens(occupancy.usedTokens)} / ${formatTokens(occupancy.contextWindow)}`,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: TokenUsageBar_module_css_default.label,
						children: t("bar.context")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: TokenUsageBar_module_css_default.contextBar,
						"aria-hidden": "true",
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: TokenUsageBar_module_css_default.contextFill,
							"data-tone": occupancyTone(occupancy.percent),
							style: { width: `${occupancy.percent}%` }
						})
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
						className: TokenUsageBar_module_css_default.value,
						children: [occupancy.percent, "%"]
					})
				]
			}, "context"));
			if (hasUsage && inputTotal > 0) {
				const parts = [];
				if (usage.cacheReadTokens > 0) parts.push(`${t("panel.cacheRead")} ${formatTokens(usage.cacheReadTokens)}`);
				if (usage.cacheWriteTokens > 0) parts.push(`${t("panel.cacheWrite")} ${formatTokens(usage.cacheWriteTokens)}`);
				if (usage.uncachedInputTokens > 0) parts.push(`${t("panel.uncached")} ${formatTokens(usage.uncachedInputTokens)}`);
				chips.push(/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
					className: TokenUsageBar_module_css_default.chip,
					title: parts.join(" · "),
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: `${TokenUsageBar_module_css_default.swatch} ${TokenUsageBar_module_css_default.swatchInput}`,
							"aria-hidden": "true"
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: TokenUsageBar_module_css_default.label,
							children: t("bar.input")
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: TokenUsageBar_module_css_default.value,
							children: formatTokens(inputTotal)
						})
					]
				}, "input"));
			}
			if (hasUsage && usage.outputTokens > 0) chips.push(/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
				className: TokenUsageBar_module_css_default.chip,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: `${TokenUsageBar_module_css_default.swatch} ${TokenUsageBar_module_css_default.swatchOutput}`,
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: TokenUsageBar_module_css_default.label,
						children: t("bar.output")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: TokenUsageBar_module_css_default.value,
						children: formatTokens(usage.outputTokens)
					})
				]
			}, "output"));
			if (cacheHit !== null && usage !== void 0) chips.push(/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
				className: TokenUsageBar_module_css_default.chip,
				title: `${t("panel.cacheRead")}: ${formatTokens(usage.cacheReadTokens)}`,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: `${TokenUsageBar_module_css_default.swatch} ${TokenUsageBar_module_css_default.swatchCache}`,
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: TokenUsageBar_module_css_default.value,
					children: t("bar.cacheHit", { percent: cacheHit })
				})]
			}, "cache"));
			if (tps !== null) chips.push(/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
				className: TokenUsageBar_module_css_default.chip,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: TokenUsageBar_module_css_default.value,
					children: t("bar.throughput", { tps: formatTokensPerSecond(tps) })
				})
			}, "tps"));
			if (ttft !== null) chips.push(/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
				className: TokenUsageBar_module_css_default.chip,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: TokenUsageBar_module_css_default.value,
					children: t("bar.ttft", { duration: formatDuration(ttft) })
				})
			}, "ttft"));
			if (chips.length === 0) return null;
			const tone = occupancy === null ? "ok" : occupancyTone(occupancy.percent);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: TokenUsageBar_module_css_default.root,
				ref: rootRef,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					type: "button",
					className: TokenUsageBar_module_css_default.bar,
					"aria-expanded": open,
					"aria-label": t("aria.toggle"),
					onClick: () => {
						setOpen(!open);
					},
					children: chips
				}), open && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: TokenUsageBar_module_css_default.panel,
					role: "region",
					"aria-label": t("panel.title"),
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: TokenUsageBar_module_css_default.panelScroll,
							ref: scrollRef,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: TokenUsageBar_module_css_default.panelTitle,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t("panel.title") }), occupancy !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
										className: TokenUsageBar_module_css_default.panelPercent,
										children: [occupancy.percent, "%"]
									})]
								}),
								occupancy !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: TokenUsageBar_module_css_default.section,
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
											className: TokenUsageBar_module_css_default.sectionTitle,
											children: t("panel.context")
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
											className: TokenUsageBar_module_css_default.panelBar,
											"aria-hidden": "true",
											children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: TokenUsageBar_module_css_default.panelBarFill,
												"data-tone": tone,
												style: { width: `${occupancy.percent}%` }
											})
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("dl", { children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
											className: TokenUsageBar_module_css_default.row,
											children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("dt", { children: t("panel.contextUsed", {
												used: formatTokens(occupancy.usedTokens),
												window: formatTokens(occupancy.contextWindow)
											}) }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("dd", { children: [occupancy.percent, "%"] })]
										}) })
									]
								}),
								breakdown !== void 0 && breakdown.systemTokens + breakdown.toolsTokens + breakdown.messageTokens > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ContextBreakdownRows, {
									breakdown,
									t
								}),
								hasUsage && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: TokenUsageBar_module_css_default.section,
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
											className: TokenUsageBar_module_css_default.sectionTitle,
											children: t("panel.inputSplit")
										}),
										inputTotal > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
											className: TokenUsageBar_module_css_default.stack,
											"aria-hidden": "true",
											children: [
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
													className: `${TokenUsageBar_module_css_default.stackSegment} ${TokenUsageBar_module_css_default.stackCacheRead}`,
													style: { width: segmentWidth(usage.cacheReadTokens, inputTotal) }
												}),
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
													className: `${TokenUsageBar_module_css_default.stackSegment} ${TokenUsageBar_module_css_default.stackCacheWrite}`,
													style: { width: segmentWidth(usage.cacheWriteTokens, inputTotal) }
												}),
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
													className: `${TokenUsageBar_module_css_default.stackSegment} ${TokenUsageBar_module_css_default.stackUncached}`,
													style: { width: segmentWidth(usage.uncachedInputTokens, inputTotal) }
												})
											]
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("dl", { children: [
											usage.cacheReadTokens > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
												className: TokenUsageBar_module_css_default.row,
												children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("dt", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
													className: `${TokenUsageBar_module_css_default.legendDot} ${TokenUsageBar_module_css_default.dotCacheRead}`,
													"aria-hidden": "true"
												}), t("panel.cacheRead")] }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("dd", { children: formatTokens(usage.cacheReadTokens) })]
											}),
											usage.cacheWriteTokens > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
												className: TokenUsageBar_module_css_default.row,
												children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("dt", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
													className: `${TokenUsageBar_module_css_default.legendDot} ${TokenUsageBar_module_css_default.dotCacheWrite}`,
													"aria-hidden": "true"
												}), t("panel.cacheWrite")] }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("dd", { children: formatTokens(usage.cacheWriteTokens) })]
											}),
											usage.uncachedInputTokens > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
												className: TokenUsageBar_module_css_default.row,
												children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("dt", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
													className: `${TokenUsageBar_module_css_default.legendDot} ${TokenUsageBar_module_css_default.dotUncached}`,
													"aria-hidden": "true"
												}), t("panel.uncached")] }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("dd", { children: formatTokens(usage.uncachedInputTokens) })]
											}),
											inputTotal > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
												className: TokenUsageBar_module_css_default.row,
												children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("dt", { children: t("panel.inputTotal") }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("dd", { children: formatTokens(inputTotal) })]
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
												className: TokenUsageBar_module_css_default.row,
												children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("dt", { children: t("panel.output") }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("dd", { children: formatTokens(usage.outputTokens) })]
											}),
											cacheHit !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
												className: TokenUsageBar_module_css_default.row,
												children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("dt", { children: t("panel.cacheHit") }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("dd", { children: [cacheHit, "%"] })]
											})
										] })
									]
								}),
								(tps !== null || ttft !== null) && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: TokenUsageBar_module_css_default.section,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
										className: TokenUsageBar_module_css_default.sectionTitle,
										children: t("panel.speed")
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("dl", { children: [tps !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: TokenUsageBar_module_css_default.row,
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("dt", { children: t("panel.throughput") }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("dd", { children: t("bar.throughput", { tps: formatTokensPerSecond(tps) }) })]
									}), ttft !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: TokenUsageBar_module_css_default.row,
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("dt", { children: t("panel.ttft") }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("dd", { children: formatDuration(ttft) })]
									})] })]
								}),
								hasStats && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: TokenUsageBar_module_css_default.section,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
										className: TokenUsageBar_module_css_default.sectionTitle,
										children: t("panel.session")
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("dl", { children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
											className: TokenUsageBar_module_css_default.row,
											children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("dt", { children: t("panel.turns", { turns: stats.turns }) }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("dd", { children: t("panel.steps", { steps: stats.steps }) })]
										}),
										stats.llmMs > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
											className: TokenUsageBar_module_css_default.row,
											children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("dt", { children: t("panel.llmTime", { duration: formatDuration(stats.llmMs) }) }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("dd", {})]
										}),
										stats.toolMs > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
											className: TokenUsageBar_module_css_default.row,
											children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("dt", { children: t("panel.toolTime", { duration: formatDuration(stats.toolMs) }) }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("dd", {})]
										})
									] })]
								})
							]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: TokenUsageBar_module_css_default.fadeTop,
							"data-visible": fadeTop || void 0,
							"aria-hidden": "true"
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: TokenUsageBar_module_css_default.fadeBottom,
							"data-visible": fadeBottom || void 0,
							"aria-hidden": "true"
						})
					]
				})]
			});
		}
		/**
		* Heuristic context-composition rows (system prompt / tools / messages).
		* The figures are the meter's fixed density estimates — approximations of
		* composition, never a total (see the token-meter projection docs).
		*/
		function ContextBreakdownRows({ breakdown, t }) {
			const total = breakdown.systemTokens + breakdown.toolsTokens + breakdown.messageTokens;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: TokenUsageBar_module_css_default.section,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: TokenUsageBar_module_css_default.sectionTitle,
						children: t("panel.composition")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: TokenUsageBar_module_css_default.stack,
						"aria-hidden": "true",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: `${TokenUsageBar_module_css_default.stackSegment} ${TokenUsageBar_module_css_default.stackSystem}`,
								style: { width: segmentWidth(breakdown.systemTokens, total) }
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: `${TokenUsageBar_module_css_default.stackSegment} ${TokenUsageBar_module_css_default.stackTools}`,
								style: { width: segmentWidth(breakdown.toolsTokens, total) }
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: `${TokenUsageBar_module_css_default.stackSegment} ${TokenUsageBar_module_css_default.stackMessages}`,
								style: { width: segmentWidth(breakdown.messageTokens, total) }
							})
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("dl", { children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: TokenUsageBar_module_css_default.row,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("dt", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: `${TokenUsageBar_module_css_default.legendDot} ${TokenUsageBar_module_css_default.dotSystem}`,
								"aria-hidden": "true"
							}), t("panel.system")] }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("dd", { children: formatTokens(breakdown.systemTokens) })]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: TokenUsageBar_module_css_default.row,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("dt", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: `${TokenUsageBar_module_css_default.legendDot} ${TokenUsageBar_module_css_default.dotTools}`,
								"aria-hidden": "true"
							}), t("panel.tools")] }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("dd", { children: formatTokens(breakdown.toolsTokens) })]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: TokenUsageBar_module_css_default.row,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("dt", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: `${TokenUsageBar_module_css_default.legendDot} ${TokenUsageBar_module_css_default.dotMessages}`,
								"aria-hidden": "true"
							}), t("panel.messages")] }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("dd", { children: formatTokens(breakdown.messageTokens) })]
						})
					] })
				]
			});
		}
		//#endregion
		//#region src/client/index.ts
		/** Required services: the slot registry and the copy. */
		const inject = ["slots", "locale"];
		/**
		* Client plugin body: register the token-usage dock entry once the dock slot
		* is declared.
		* @param ctx - client root context.
		*/
		function apply(ctx) {
			ctx.effect(() => ctx.locale.register(NS, {
				zh,
				en
			}), "dsh-token-usage: dictionaries");
			ctx.slots.inject("conversation.composer.dock", () => ctx.slots.register({
				name: "conversation.composer.dock",
				id: "stats",
				priority: -1,
				locale: NS
			}, TokenUsageBar));
		}
		//#endregion
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});

//# sourceMappingURL=client.js.map
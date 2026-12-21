import { app } from "../../scripts/app.js";

const I18N = {
    ja: {
        menuTitle: "📝 ツールチップ(メモ)を編集...",
        modalTitle: "ツールチップ編集",
        secInputs: "📥 入力スロット（左側の接続ピン）",
        secWidgets: "🎛️ ウィジェット（入力欄・パラメータ）",
        secOutputs: "📤 出力スロット（右側の接続ピン）",
        placeholder: "ホバー時に表示するメモを入力...",
        emptyMsg: "編集可能な項目が見つかりません。",
        exportBtn: "📤 エクスポート",
        importBtn: "📥 インポート",
        importSuccess: "ツールチップデータをインポートし、現在のグラフに適用しました。",
        importError: "JSONファイルの読み込みに失敗しました。正しい形式か確認してください。",
        cancel: "キャンセル",
        save: "保存して適用"
    },
    en: {
        menuTitle: "📝 Edit Tooltips (Memo)...",
        modalTitle: "Edit Tooltips",
        secInputs: "📥 Input Slots",
        secWidgets: "🎛️ Widgets (Parameters)",
        secOutputs: "📤 Output Slots",
        placeholder: "Enter tooltip memo shown on hover...",
        emptyMsg: "No editable items found.",
        exportBtn: "📤 Export JSON",
        importBtn: "📥 Import JSON",
        importSuccess: "Tooltip data imported and applied to the current graph.",
        importError: "Failed to load JSON file. Please check the file format.",
        cancel: "Cancel",
        save: "Save & Apply"
    }
};

function t(key) {
    const locale = app.ui?.settings?.getSettingValue?.("Comfy.Locale") || navigator.language || "en";
    const lang = locale.startsWith("ja") ? "ja" : "en";
    return I18N[lang][key] || I18N.en[key];
}

const STORAGE_KEY = "ComfyUI_User_SubgraphTooltips_v2";

function loadAllTooltips() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); }
    catch { return {}; }
}

function saveAllTooltips(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function getSubgraphKey(node) {
    return node.subgraph?.name || node.title || node.type;
}

function getRecordForNode(node) {
    if (!node) return null;
    const allData = loadAllTooltips();
    const candidates = [node.title, node.subgraph?.name, node.type].filter(Boolean);
    for (const c of candidates) {
        if (allData[c]) return allData[c];
    }
    return node.properties?.custom_tooltips || null;
}

function applyTooltipsToNode(node) {
    const record = getRecordForNode(node);
    if (!record) return;
    const wMap = record.widgets || record;
    const iMap = record.inputs || {};
    const oMap = record.outputs || {};

    node.widgets?.forEach(w => {
        const text = wMap[w.label || w.name] ?? wMap[w.name];
        if (text) {
            w.tooltip = text;
            w.options = { ...(w.options || {}), tooltip: text };
        }
    });
    node.inputs?.forEach(inp => {
        const text = iMap[inp.label || inp.name] ?? iMap[inp.name];
        if (text) inp.tooltip = text;
    });
    node.outputs?.forEach(out => {
        const text = oMap[out.label || out.name] ?? oMap[out.name];
        if (text) out.tooltip = text;
    });
    node.setDirtyCanvas?.(true, true);
}

function findLegacyCanvasHoverTooltip(clientX, clientY) {
    const canvas = app.canvas;
    const graph = app.graph;
    if (!canvas || !graph || !canvas.canvas) return null;

    const rect = canvas.canvas.getBoundingClientRect();
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
        return null;
    }

    let gx, gy;
    if (typeof canvas.convertEventToCanvasOffset === "function") {
        const pos = canvas.convertEventToCanvasOffset({ clientX, clientY });
        gx = pos[0];
        gy = pos[1];
    } else if (canvas.ds) {
        const scale = canvas.ds.scale || 1;
        const offset = canvas.ds.offset || [0, 0];
        gx = (clientX - rect.left) / scale - offset[0];
        gy = (clientY - rect.top) / scale - offset[1];
    } else {
        return null;
    }

    const node = graph.getNodeOnPos?.(gx, gy, canvas.visible_nodes);
    if (!node) return null;

    const record = getRecordForNode(node);
    if (!record) return null;

    const iMap = record.inputs || {};
    const oMap = record.outputs || {};
    const wMap = record.widgets || (record.inputs || record.outputs ? {} : record);

    const slotRadius = (window.LiteGraph?.NODE_SLOT_HEIGHT || 20) * 0.65;
    const posBuf = [0, 0];

    if (node.inputs?.length) {
        for (let i = 0; i < node.inputs.length; i++) {
            const inp = node.inputs[i];
            const text = iMap[inp.label || inp.name] ?? iMap[inp.name];
            if (!text) continue;
            const slotPos = node.getConnectionPos?.(true, i, posBuf);
            if (slotPos) {
                const dx = gx - slotPos[0];
                const dy = gy - slotPos[1];
                if ((dx >= -slotRadius && dx <= slotRadius + 75 && Math.abs(dy) <= slotRadius)) {
                    return text;
                }
            }
        }
    }

    if (node.outputs?.length) {
        for (let i = 0; i < node.outputs.length; i++) {
            const out = node.outputs[i];
            const text = oMap[out.label || out.name] ?? oMap[out.name];
            if (!text) continue;
            const slotPos = node.getConnectionPos?.(false, i, posBuf);
            if (slotPos) {
                const dx = gx - slotPos[0];
                const dy = gy - slotPos[1];
                if ((dx >= -(slotRadius + 75) && dx <= slotRadius && Math.abs(dy) <= slotRadius)) {
                    return text;
                }
            }
        }
    }

    if (node.widgets?.length) {
        const wHeight = window.LiteGraph?.NODE_WIDGET_HEIGHT || 20;
        for (const w of node.widgets) {
            if (w.type === "button" || w.hidden) continue;
            const text = wMap[w.label || w.name] ?? wMap[w.name];
            if (!text || w.last_y == null) continue;
            const wy = node.pos[1] + w.last_y;
            const wh = w.computedHeight || wHeight;
            if (gx >= node.pos[0] && gx <= node.pos[0] + node.size[0] && gy >= wy && gy <= wy + wh) {
                return text;
            }
        }
    }

    return null;
}

function setupHoverTooltip() {
    if (document.getElementById("user-nodes2-tooltip")) return;
    const tipEl = document.createElement("div");
    tipEl.id = "user-nodes2-tooltip";
    Object.assign(tipEl.style, {
        position: "fixed", display: "none", maxWidth: "340px", padding: "8px 11px",
        background: "rgba(20,22,26,0.95)", color: "#f4f4f5", border: "1px solid #4a5568",
        borderRadius: "6px", fontSize: "12.5px", lineHeight: "1.45", whiteSpace: "pre-wrap",
        zIndex: "99999", pointerEvents: "none", boxShadow: "0 6px 16px rgba(0,0,0,0.45)"
    });
    document.body.appendChild(tipEl);

    let mx = 0, my = 0;
    const moveTip = () => {
        tipEl.style.left = `${Math.min(mx + 14, window.innerWidth - tipEl.offsetWidth - 12)}px`;
        tipEl.style.top = `${Math.min(my + 14, window.innerHeight - tipEl.offsetHeight - 12)}px`;
    };

    const showTip = (text) => {
        if (text) {
            tipEl.textContent = text;
            tipEl.style.display = "block";
            moveTip();
        } else {
            tipEl.style.display = "none";
        }
    };

    document.addEventListener("mousemove", e => {
        mx = e.clientX; my = e.clientY;
        const target = e.target;

        // 従来のLiteGraph Canvas（Nodes 2.0 オフ）へのホバー判定
        if (target instanceof HTMLCanvasElement && target === app.canvas?.canvas) {
            const legacyText = findLegacyCanvasHoverTooltip(mx, my);
            showTip(legacyText);
            return;
        }

        if (tipEl.style.display === "block") moveTip();
    }, { passive: true });

    document.addEventListener("mouseover", e => {
        const target = e.target;
        if (!(target instanceof Element)) return;

        // Canvas上の場合はmousemove側で処理する
        if (target instanceof HTMLCanvasElement && target === app.canvas?.canvas) return;

        const nodeEl = target.closest("[data-node-id], .lg-node, .comfy-vue-node");
        if (!nodeEl) { tipEl.style.display = "none"; return; }

        const rawId = nodeEl.getAttribute("data-node-id") || nodeEl.dataset?.nodeId;
        const node = rawId != null ? app.graph?.getNodeById(Number(rawId)) : null;
        const record = getRecordForNode(node);
        if (!record) { tipEl.style.display = "none"; return; }

        const merged = {
            ...(record.inputs || {}),
            ...(record.outputs || {}),
            ...(record.widgets || (record.inputs || record.outputs ? {} : record))
        };
        if (!Object.keys(merged).length) { tipEl.style.display = "none"; return; }

        let found = null;
        let cur = target;
        for (let depth = 0; depth < 6 && cur && cur !== nodeEl; depth++) {
            const attrs = [
                cur.getAttribute?.("data-widget-name"),
                cur.getAttribute?.("data-slot-name"),
                cur.getAttribute?.("aria-label"),
                cur.getAttribute?.("title"),
                cur.getAttribute?.("placeholder")
            ].filter(Boolean);

            for (const attr of attrs) {
                if (merged[attr]) { found = merged[attr]; break; }
            }
            if (found) break;

            if (cur.querySelectorAll("input, select, textarea, [data-widget-name], [data-slot-name]").length > 1) {
                break;
            }

            const text = (cur instanceof HTMLElement ? cur.innerText : cur.textContent || "").trim();
            if (text) {
                const lines = text.split("\n").map(s => s.trim()).filter(Boolean);
                if (lines.length > 2) break;

                for (const line of lines) {
                    if (merged[line]) { found = merged[line]; break; }
                }
            }
            if (found) break;
            cur = cur.parentElement;
        }

        showTip(found);
    }, { passive: true });
}

function openTooltipEditor(node) {
    const key = getSubgraphKey(node);
    const saved = getRecordForNode(node) || {};
    const curW = saved.widgets || (saved.inputs || saved.outputs ? {} : saved);
    const curI = saved.inputs || {};
    const curO = saved.outputs || {};

    document.getElementById("subgraph-tooltip-modal")?.remove();
    const overlay = document.createElement("div");
    overlay.id = "subgraph-tooltip-modal";
    Object.assign(overlay.style, {
        position: "fixed", inset: "0", background: "rgba(0,0,0,0.65)",
        display: "flex", alignItems: "center", justifyContent: "center", zIndex: "10000"
    });

    const dialog = document.createElement("div");
    Object.assign(dialog.style, {
        background: "#222", color: "#eee", padding: "20px", borderRadius: "8px",
        width: "540px", maxWidth: "92vw", maxHeight: "82vh", overflowY: "auto",
        boxShadow: "0 8px 24px rgba(0,0,0,0.5)", fontFamily: "sans-serif", fontSize: "13px"
    });

    const title = document.createElement("h3");
    title.textContent = `${t("modalTitle")}: ${key}`;
    title.style.margin = "0 0 14px 0";
    dialog.appendChild(title);

    const wInputs = {}, iInputs = {}, oInputs = {};
    const renderSec = (secTitle, color, items, map, store) => {
        if (!items?.length) return;
        const h = document.createElement("div");
        h.textContent = secTitle;
        Object.assign(h.style, {
            fontSize: "12px", fontWeight: "bold", color, borderBottom: "1px solid #3a3a3a",
            paddingBottom: "4px", marginTop: "14px", marginBottom: "10px"
        });
        dialog.appendChild(h);

        items.forEach(item => {
            const k = item.label || item.name;
            const row = document.createElement("div");
            row.style.marginBottom = "10px";
            const lbl = document.createElement("label");
            lbl.textContent = `${k}${item.type ? ` (${item.type})` : ""}`;
            Object.assign(lbl.style, { display: "block", fontWeight: "bold", marginBottom: "4px", color: "#e0e0e0" });

            const ta = document.createElement("textarea");
            ta.rows = 2;
            ta.value = map[k] || item.tooltip || "";
            ta.placeholder = t("placeholder");
            Object.assign(ta.style, {
                width: "100%", boxSizing: "border-box", background: "#181818",
                color: "#fff", border: "1px solid #444", borderRadius: "4px", padding: "6px"
            });
            store[k] = ta;
            row.append(lbl, ta);
            dialog.appendChild(row);
        });
    };

    const widgets = (node.widgets || []).filter(w => w.type !== "button");
    const inputs = node.inputs || [];
    const outputs = node.outputs || [];

    if (!widgets.length && !inputs.length && !outputs.length) {
        const empty = document.createElement("p");
        empty.textContent = t("emptyMsg");
        dialog.appendChild(empty);
    } else {
        renderSec(t("secInputs"), "#81c784", inputs, curI, iInputs);
        renderSec(t("secWidgets"), "#64b5f6", widgets, curW, wInputs);
        renderSec(t("secOutputs"), "#ffb74d", outputs, curO, oInputs);
    }

    const btnBar = document.createElement("div");
    Object.assign(btnBar.style, {
        display: "flex", justifyContent: "space-between", alignItems: "center",
        flexWrap: "wrap", gap: "8px", marginTop: "18px"
    });

    const leftBtns = document.createElement("div");
    Object.assign(leftBtns.style, { display: "flex", gap: "8px" });

    const exportBtn = document.createElement("button");
    exportBtn.textContent = t("exportBtn");
    Object.assign(exportBtn.style, { padding: "6px 12px", background: "#2e7d32", color: "#fff", border: "none", borderRadius: "4px", cursor: "pointer" });
    exportBtn.onclick = () => {
        const data = JSON.stringify(loadAllTooltips(), null, 2);
        const blob = new Blob([data], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "comfyui_custom_tooltips.json";
        a.click();
        URL.revokeObjectURL(url);
    };

    const importBtn = document.createElement("button");
    importBtn.textContent = t("importBtn");
    Object.assign(importBtn.style, { padding: "6px 12px", background: "#00838f", color: "#fff", border: "none", borderRadius: "4px", cursor: "pointer" });
    importBtn.onclick = () => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = ".json,application/json";
        input.onchange = e => {
            const file = e.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = ev => {
                try {
                    const imported = JSON.parse(ev.target.result);
                    if (typeof imported !== "object" || imported === null || Array.isArray(imported)) {
                        throw new Error("Invalid format");
                    }
                    const mergedAll = { ...loadAllTooltips(), ...imported };
                    saveAllTooltips(mergedAll);
                    app.graph?._nodes?.forEach(n => applyTooltipsToNode(n));
                    alert(t("importSuccess"));
                    overlay.remove();
                } catch {
                    alert(t("importError"));
                }
            };
            reader.readAsText(file);
        };
        input.click();
    };
    leftBtns.append(exportBtn, importBtn);

    const rightBtns = document.createElement("div");
    Object.assign(rightBtns.style, { display: "flex", gap: "8px" });

    const cancelBtn = document.createElement("button");
    cancelBtn.textContent = t("cancel");
    Object.assign(cancelBtn.style, { padding: "6px 14px", background: "#444", color: "#fff", border: "none", borderRadius: "4px", cursor: "pointer" });
    cancelBtn.onclick = () => overlay.remove();

    const saveBtn = document.createElement("button");
    saveBtn.textContent = t("save");
    Object.assign(saveBtn.style, { padding: "6px 14px", background: "#2b7de9", color: "#fff", border: "none", borderRadius: "4px", cursor: "pointer", fontWeight: "bold" });
    saveBtn.onclick = () => {
        const collect = obj => Object.fromEntries(Object.entries(obj).map(([k, el]) => [k, el.value.trim()]).filter(([, v]) => v));
        const rec = { inputs: collect(iInputs), widgets: collect(wInputs), outputs: collect(oInputs) };

        const all = loadAllTooltips();
        all[key] = rec;
        saveAllTooltips(all);

        node.properties = node.properties || {};
        node.properties.custom_tooltips = rec;

        app.graph?._nodes?.forEach(n => { if (getSubgraphKey(n) === key) applyTooltipsToNode(n); });
        overlay.remove();
    };
    rightBtns.append(cancelBtn, saveBtn);

    btnBar.append(leftBtns, rightBtns);
    dialog.appendChild(btnBar);
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);
}

app.registerExtension({
    name: "User.SubgraphTooltipsGUI",
    setup() { setupHoverTooltip(); },
    getNodeMenuItems(node) {
        const count = (node.widgets?.length || 0) + (node.inputs?.length || 0) + (node.outputs?.length || 0);
        if (!count) return [];
        return [null, { content: t("menuTitle"), callback: () => openTooltipEditor(node) }];
    },
    nodeCreated(node) { setTimeout(() => applyTooltipsToNode(node), 150); },
    afterConfigureGraph() { setTimeout(() => app.graph?._nodes?.forEach(applyTooltipsToNode), 150); }
});

// ============================================================
// not-dice | module.js
// Intercepta tiradas de ataque y daño, aplicando interfaz 
// moderna y resolución automática de maestrias/efectos.
// Compatible dinámicamente con Modo Claro y Modo Oscuro.
// ============================================================

// Helpers --------------------------------------------------------------
/**
 * Recupera la última posición guardada de la ventana de diálogo de ataque.
 * Valida contra el viewport actual para asegurar que la ventana sea siempre visible.
 * @returns {{ top: number, left: number } | null}
 */
const notDiceGetSavedAttackDialogPosition = () => {
    let pos = null;
    try {
        const raw = localStorage.getItem("not-dice.attackDialogPosition");
        if (raw) pos = JSON.parse(raw);
    } catch (e) {
        // ignore
    }
    if (!pos && globalThis._notDiceSavedAttackDialogPosition) {
        pos = globalThis._notDiceSavedAttackDialogPosition;
    }
    if (!pos || typeof pos !== "object") return null;

    const top = Number(pos.top);
    const left = Number(pos.left);
    if (!Number.isFinite(top) || !Number.isFinite(left)) return null;

    const winWidth = window.innerWidth || document.documentElement?.clientWidth || 1920;
    const winHeight = window.innerHeight || document.documentElement?.clientHeight || 1080;

    // Asegurar que la ventana quede dentro del área visible
    const clampedLeft = Math.max(10, Math.min(winWidth - 250, left));
    const clampedTop = Math.max(10, Math.min(winHeight - 100, top));

    return { top: Math.round(clampedTop), left: Math.round(clampedLeft) };
};
globalThis.notDiceGetSavedAttackDialogPosition = notDiceGetSavedAttackDialogPosition;

/**
 * Guarda la posición actual de la ventana de diálogo de ataque en memoria y localStorage.
 * @param {Application|ApplicationV2|HTMLElement} app - Instancia de la aplicación o elemento del DOM.
 */
const notDiceSaveAttackDialogPosition = (app) => {
    if (!app) return;
    try {
        let el = null;
        if (app instanceof HTMLElement) {
            el = app;
        } else if (app.element instanceof HTMLElement) {
            el = app.element;
        } else if (app.element?.[0] instanceof HTMLElement) {
            el = app.element[0];
        }

        let top = null;
        let left = null;

        if (el && typeof el.getBoundingClientRect === "function") {
            const rect = el.getBoundingClientRect();
            if (rect && (rect.width > 0 || rect.height > 0)) {
                top = rect.top;
                left = rect.left;
            }
        }

        if (!Number.isFinite(top) && Number.isFinite(app.position?.top)) {
            top = app.position.top;
        }
        if (!Number.isFinite(left) && Number.isFinite(app.position?.left)) {
            left = app.position.left;
        }

        if (!Number.isFinite(top) || !Number.isFinite(left)) return;

        const winWidth = window.innerWidth || document.documentElement?.clientWidth || 1920;
        const winHeight = window.innerHeight || document.documentElement?.clientHeight || 1080;

        const clampedLeft = Math.max(10, Math.min(winWidth - 250, left));
        const clampedTop = Math.max(10, Math.min(winHeight - 100, top));

        const pos = { top: Math.round(clampedTop), left: Math.round(clampedLeft) };
        globalThis._notDiceSavedAttackDialogPosition = pos;

        try {
            localStorage.setItem("not-dice.attackDialogPosition", JSON.stringify(pos));
        } catch (e) {
            // LocalStorage puede estar restringido
        }
    } catch (err) {
        console.warn("Not Dice | Error guardando posición de ventana de ataque:", err);
    }
};
globalThis.notDiceSaveAttackDialogPosition = notDiceSaveAttackDialogPosition;

globalThis.notDiceGetActorEffects = (act) => {
    if (!act) return [];
    let effs = [];
    if (act.appliedEffects) {
        effs = Array.from(act.appliedEffects);
    } else if (act.effects) {
        if (act.effects.contents) {
            effs = Array.from(act.effects.contents);
        } else if (typeof act.effects.values === "function") {
            effs = Array.from(act.effects.values());
        } else {
            effs = Array.from(act.effects);
        }
    }
    return effs.map(e => Array.isArray(e) ? e[1] : e).filter(Boolean);
};

const notDiceIsSlowEffect = (e) => {
    if (!e || e.transfer === true) return false;
    const flags = e.flags?.["not-dice"] || (typeof e.getFlag === "function" ? e.getFlag("not-dice") : null) || {};
    if (flags.isSlowEffect) return true;
    const name = (e.name || e.label || "").toLowerCase().trim();
    return /^(?:maestr[ií]a:\s*)?(?:slow|ralentizar|ralentizaci[oó]n|frenar|freno|lentitud)\b/i.test(name);
};
const _unusedSlowOld = (e) => {
    if (!e) return false;
    const name = (e.name || e.label || "").toLowerCase();
    const flags = e.flags?.["not-dice"] || (typeof e.getFlag === "function" ? e.getFlag("not-dice") : null) || {};
    return name.includes("slow") ||
        name.includes("ralentizar") ||
        name.includes("ralentizacion") ||
        name.includes("ralentización") ||
        name.includes("frenar") ||
        name.includes("freno") ||
        name.includes("lentitud") ||
        !!flags.isSlowEffect;
};

const notDiceIsSapEffect = (e) => {
    if (!e || e.transfer === true) return false;
    const flags = e.flags?.["not-dice"] || (typeof e.getFlag === "function" ? e.getFlag("not-dice") : null) || {};
    if (flags.isSapEffect) return true;
    const name = (e.name || e.label || "").toLowerCase().trim();
    return /^(?:maestr[ií]a:\s*)?(?:sap|debilitar|minar)\b/i.test(name);
};
const _unusedSapOld = (e) => {
    if (!e) return false;
    const name = (e.name || e.label || "").toLowerCase();
    const flags = e.flags?.["not-dice"] || (typeof e.getFlag === "function" ? e.getFlag("not-dice") : null) || {};
    return name.includes("sap") ||
        name.includes("debilitar") ||
        name.includes("minar") ||
        !!flags.isSapEffect;
};

const notDiceIsVexEffect = (e) => {
    if (!e || e.transfer === true) return false;
    const flags = e.flags?.["not-dice"] || (typeof e.getFlag === "function" ? e.getFlag("not-dice") : null) || {};
    if (flags.isVexEffect) return true;
    const name = (e.name || e.label || "").toLowerCase().trim();
    return /^(?:maestr[ií]a:\s*)?(?:vex|molestar|irritar)\b/i.test(name);
};
const _unusedVexOld = (e) => {
    if (!e) return false;
    const name = (e.name || e.label || "").toLowerCase();
    const flags = e.flags?.["not-dice"] || (typeof e.getFlag === "function" ? e.getFlag("not-dice") : null) || {};
    return name.includes("vex") ||
        name.includes("molestar") ||
        name.includes("irritar") ||
        !!flags.isVexEffect;
};

const notDiceIsAttack = (subject) => {
    return subject && (subject.type === "attack" || subject.constructor?.name === "AttackActivity");
};

/**
 * Extrae los efectos activos y estados (statuses/conditions) configurados en una actividad de ataque o en su ítem.
 * @param {Activity} activity - La actividad de ataque (AttackActivity).
 * @param {Item} item - El ítem de origen (arma, rasgo, etc.).
 * @returns {Array<{id: string, name: string, img: string, statuses: string[], data: object}>}
 */
const notDiceGetActivityEffects = (activity, item) => {
    try {
        if (typeof game !== "undefined" && game.settings?.settings?.has?.("not-dice.enableAttackEffects")) {
            if (!game.settings.get("not-dice", "enableAttackEffects")) {
                return [];
            }
        }
    } catch (_) {}
    const results = [];
    const addedIds = new Set();
    const actualItem = item || activity?.item || (activity?.documentName === "Item" ? activity : null);

    if (!activity && !actualItem) return results;

    const processEffect = (eff) => {
        if (!eff) return;
        const id = eff.id || eff._id;
        if (id && addedIds.has(id)) return;
        if (id) addedIds.add(id);

        let statuses = [];
        if (eff.statuses instanceof Set) {
            statuses = Array.from(eff.statuses);
        } else if (Array.isArray(eff.statuses)) {
            statuses = Array.from(eff.statuses);
        }

        // Rider statuses en system de dnd5e
        const riderStatuses = eff.system?.rider?.statuses;
        if (Array.isArray(riderStatuses)) {
            for (const s of riderStatuses) {
                if (s && !statuses.includes(s)) statuses.push(s);
            }
        }

        // Si no tiene statuses explícitos, verificar si el nombre coincide con alguna condición conocida
        const statusMap = globalThis.notDiceConstants?.statusES || {};
        if (statuses.length === 0) {
            const effNameLower = (eff.name || eff.label || "").toLowerCase();
            for (const [key, label] of Object.entries(statusMap)) {
                if (effNameLower.includes(key.toLowerCase()) || effNameLower.includes(label.toLowerCase())) {
                    statuses.push(key);
                    break;
                }
            }
        }

        const effData = typeof eff.toObject === "function" ? eff.toObject() : foundry.utils.duplicate(eff);
        results.push({
            id: id || foundry.utils.randomID(),
            name: eff.name || eff.label || "Efecto",
            img: eff.img || eff.icon || actualItem?.img || "icons/svg/aura.svg",
            statuses: statuses,
            data: effData
        });
    };

    // 1. Efectos asociados a la actividad de ataque (activity.effects)
    const actEffects = activity?.effects;
    if (actEffects) {
        const effectsList = Array.isArray(actEffects)
            ? actEffects
            : (typeof actEffects.values === "function" ? Array.from(actEffects.values()) : Array.from(actEffects));

        for (const applied of effectsList) {
            const effId = applied._id || applied.id;
            let eff = applied.effect;
            if (!eff && actualItem?.effects) {
                eff = actualItem.effects.get?.(effId) || actualItem.effects.find?.(e => (e.id === effId || e._id === effId));
            }
            if (!eff && actualItem?.actor?.effects) {
                eff = actualItem.actor.effects.get?.(effId);
            }
            if (!eff && applied.uuid && typeof fromUuidSync === "function") {
                try { eff = fromUuidSync(applied.uuid, { strict: false }); } catch (_) {}
            }
            if (eff) {
                processEffect(eff);
            }
        }
    }

    // 2. Efectos no transferibles del ítem (que no sean auras/pasivas de transferencia)
    if (actualItem?.effects) {
        const itemEffectsList = Array.isArray(actualItem.effects)
            ? actualItem.effects
            : (actualItem.effects.contents || (typeof actualItem.effects.values === "function" ? Array.from(actualItem.effects.values()) : []));

        for (const eff of itemEffectsList) {
            if (!eff.transfer) {
                processEffect(eff);
            }
        }
    }

    // 3. Fallback: detectar condiciones en la descripción si no se encontró ningún ActiveEffect
    if (results.length === 0) {
        const descText = (actualItem?.system?.description?.value || activity?.description?.value || "").toLowerCase();
        if (descText) {
            const statusMap = globalThis.notDiceConstants?.statusES || {};
            for (const [key, label] of Object.entries(statusMap)) {
                const regex = new RegExp(`(?:&reference\\[${key}|\b${key}\b|\b${label.toLowerCase()}\b)`, "i");
                if (regex.test(descText)) {
                    const statusObj = CONFIG.statusEffects?.find?.(s => s.id === key);
                    const effName = label;
                    results.push({
                        id: `synth-${key}`,
                        name: effName,
                        img: statusObj?.img || statusObj?.icon || actualItem?.img || "icons/svg/aura.svg",
                        statuses: [key],
                        data: {
                            name: effName,
                            img: statusObj?.img || statusObj?.icon || actualItem?.img || "icons/svg/aura.svg",
                            statuses: [key],
                            duration: {}
                        }
                    });
                    break;
                }
            }
        }
    }

    return results;
};
globalThis.notDiceGetActivityEffects = notDiceGetActivityEffects;


const notDiceFirstActiveGmId = () => {
    return game.users.find(u => u.isGM && u.active)?.id || null;
};

const notDiceMockEvent = (extra = {}) => {
    return {
        target: { closest: () => null },
        currentTarget: { closest: () => null },
        preventDefault: () => { },
        stopPropagation: () => { },
        ...extra
    };
};

/**
 * Extrae solo la parte de dados (NdX) de un arma o fórmula.
 * Para Mellar (Nick) y Hender (Cleave): solo se aplica el dado, sin modificador de característica.
 * Si el modifier es negativo, se conserva (regla de D&D5e).
 * @param {Item} item  - El item de arma (puede ser null).
 * @param {string} formula - La fórmula resuelta del roll (fallback).
 * @param {number} negativeMod - Si el mod es negativo, se añade al resultado.
 * @returns {string} Fórmula con solo los dados (y mod negativo si aplica).
 */
const notDiceExtractDiceOnly = (item, formula, negativeMod = 0) => {
    // Intento 1: leer el dado directamente de las damage parts del item
    if (item) {
        try {
            const activities = item.system?.activities;
            if (activities) {
                for (const activity of activities.values()) {
                    const parts = activity?.damage?.parts || [];
                    if (parts.length > 0) {
                        const part = parts[0];
                        let diceFormula = "";
                        if (part?.number && part?.denomination) {
                            diceFormula = `${part.number}d${part.denomination}`;
                        } else if (typeof part?.formula === "string" && part.formula) {
                            // Extraer solo la parte NdX de la formula del part
                            const diceMatch = part.formula.match(/(\d+)d(\d+)/i);
                            if (diceMatch) diceFormula = `${diceMatch[1]}d${diceMatch[2]}`;
                        }
                        if (diceFormula) {
                            return negativeMod < 0 ? `${diceFormula} - ${Math.abs(negativeMod)}` : diceFormula;
                        }
                    }
                }
            }
            // Fallback a system.damage.parts (formato legado)
            const legacyParts = item.system?.damage?.parts;
            if (Array.isArray(legacyParts) && legacyParts.length > 0) {
                const rawFormula = Array.isArray(legacyParts[0]) ? legacyParts[0][0] : legacyParts[0]?.formula;
                if (rawFormula) {
                    const diceMatch = String(rawFormula).match(/(\d+)d(\d+)/i);
                    if (diceMatch) {
                        const diceFormula = `${diceMatch[1]}d${diceMatch[2]}`;
                        return negativeMod < 0 ? `${diceFormula} - ${Math.abs(negativeMod)}` : diceFormula;
                    }
                }
            }
        } catch (e) {
            (globalThis.notDiceLogger || console).warn("notDiceExtractDiceOnly: error reading item parts", e);
        }
    }
    // Intento 2: extraer todos los NdX de la fórmula resuelta y concatenarlos
    if (formula) {
        const matches = [...String(formula).matchAll(/(\d+)d(\d+)/gi)];
        if (matches.length > 0) {
            const diceFormula = matches.map(m => `${m[1]}d${m[2]}`).join(" + ");
            return negativeMod < 0 ? `${diceFormula} - ${Math.abs(negativeMod)}` : diceFormula;
        }
    }
    // Ultimo fallback: devolver la formula original sin tocar
    return formula || "";
};

/**
 * Construye el payload de datos del ataque/hechizo para ser enviado a través de sockets
 * desde el cliente del jugador al del GM para su resolución en el panel central.
 * @param {object} rollConfig - Objeto de configuración de tirada de dnd5e.
 * @param {boolean} isDamage - Indica si es un flujo de daño directo en vez de ataque.
 * @returns {object|null} El payload estructurado o null si ocurre un error.
 */
const notDiceBuildAttackPayload = (rollConfig, isDamage = false) => {
    try {
        const subject = rollConfig?.subject;
        const item = subject?.item || (subject?.documentName === "Item" ? subject : null);
        return {
            type: "not-dice.show-attack-dialog",
            itemUuid: item?.uuid || null,
            activityId: (subject && subject !== item) ? subject.id : null,
            targetIds: Array.from(game.user.targets ?? []).map(t => t.id),
            isNickAttack: rollConfig?.isNickAttack || rollConfig?.options?.isNickAttack || rollConfig?.event?.isNickAttack || false,
            isCleaveAttack: rollConfig?.isCleaveAttack || rollConfig?.options?.isCleaveAttack || rollConfig?.event?.isCleaveAttack || false,
            notDiceVersatile: rollConfig?.options?.notDiceVersatile || rollConfig?.notDiceVersatile || null,
            senderName: game.user?.name || "Jugador",
            senderUserId: game.user?.id || null,
            targetUserId: notDiceFirstActiveGmId(),
            notDiceAutoTriggered: !isDamage
        };
    } catch (err) {
        (globalThis.notDiceLogger || console).error("Error building payload", err);
        return null;
    }
};

const notDiceGetDamageTypeOptionsHtml = (selectedType = "", availableTypes = null) => {
    const damageTypes = CONFIG.DND5E?.damageTypes ?? {};
    const sourceEntries = Array.isArray(availableTypes) && availableTypes.length > 0
        ? availableTypes.map(typeKey => [typeKey, damageTypes[typeKey] || { label: typeKey }])
        : Object.entries(damageTypes);

    return sourceEntries.map(([typeKey, typeData]) => {
        const label = typeData?.label || typeKey;
        const selected = typeKey === selectedType ? "selected" : "";
        return `<option value="${typeKey}" ${selected} style="color:#1f2937; background:#f3f4f6;">${label}</option>`;
    }).join("");
};

/**
 * Extrae las filas de daño (fórmula, tipos de daño, etc.) de un Item o Actividad de dnd5e
 * resolviendo variables de atributo nativas (como @mod) en valores numéricos.
 * @param {Item|Activity} actualItem - El Item o Actividad de origen.
 * @returns {object[]} Lista de filas de daño formateadas.
 */
const notDiceExtractDamageRows = (actualItem) => {
    const rows = [];
    const rollData = typeof actualItem?.getRollData === "function"
        ? actualItem.getRollData()
        : (typeof actualItem?.actor?.getRollData === "function" ? actualItem.actor.getRollData() : {});

    const resolveFormula = (formula = "") => {
        let resolved = String(formula || "").trim();
        if (!resolved) return "";

        try {
            if (typeof Roll?.replaceFormulaData === "function") {
                resolved = Roll.replaceFormulaData(resolved, rollData, { missing: 0, warn: false });
            }
        } catch (err) {
            (globalThis.notDiceLogger || console).warn("No se pudo resolver la fórmula de daño", err);
        }

        // Normaliza casos como "d8 + 4" a "1d8 + 4" para que se vea claro y sea evaluable.
        resolved = resolved.replace(/(^|[+\-*/(]\s*)d(\d+)/gi, "$11d$2");
        return resolved.replace(/\s+/g, " ").trim();
    };

    const pushPart = (formula = "", type = "", availableTypes = []) => {
        const cleanFormula = resolveFormula(formula);
        if (!cleanFormula) return;
        rows.push({
            formula: cleanFormula,
            type: String(type || "").trim().toLowerCase(),
            availableTypes: Array.isArray(availableTypes) ? availableTypes.map(t => String(t || "").trim().toLowerCase()).filter(Boolean) : [],
            weaponDamage: true
        });
    };

    if (actualItem?.system?.activities) {
        for (const activity of actualItem.system.activities.values()) {
            const parts = activity?.damage?.parts || [];
            for (const part of parts) {
                if (Array.isArray(part)) {
                    pushPart(part[0], part[1], part[1] ? [part[1]] : []);
                } else {
                    const formula = part?.formula || (part?.number && part?.denomination ? `${part.number}d${part.denomination}${part.bonus ? `+${part.bonus}` : ""}` : part?.custom?.formula) || "";
                    let typeList = [];
                    if (part?.types instanceof Set) typeList = Array.from(part.types);
                    else if (Array.isArray(part?.types)) typeList = part.types;
                    else if (typeof part?.types === "string") typeList = part.types.split(" ");

                    const type = typeList.length > 0 ? typeList[0] : "";
                    pushPart(formula, type, typeList);
                }
            }
        }
    } else if (actualItem?.system?.damage?.parts?.length > 0) {
        for (const part of actualItem.system.damage.parts) {
            if (Array.isArray(part)) {
                pushPart(part[0], part[1], part[1] ? [part[1]] : []);
            }
        }
    }

    if (!rows.length && actualItem?.labels?.damage) {
        pushPart(actualItem.labels.damage, "", []);
    }

    if (!rows.length) {
        const hasActivities = actualItem?.system?.activities && (
            (typeof actualItem.system.activities.size === "number" && actualItem.system.activities.size > 0) ||
            (typeof actualItem.system.activities.values === "function" && Array.from(actualItem.system.activities.values()).length > 0)
        );
        const hasBaseDamage = !!(actualItem?.system?.damage?.base?.number && actualItem?.system?.damage?.base?.denomination);
        if (hasActivities && !hasBaseDamage) {
            return [];
        }
    }

    return rows.length > 0 ? rows : [{ formula: "1d8", type: "", availableTypes: [] }];
};

globalThis.notDiceCreateExtraDamagePopup = async (btnElement, item, actor, appendCallback) => {
    const existingPopup = document.querySelector(".not-dice-gm-damage-popup");
    if (existingPopup) {
        existingPopup.remove();
        return;
    }
    let skillsHtml = "";
    if (actor && typeof globalThis.notDiceGetGMDamageSkillsHtml === "function") {
        skillsHtml = globalThis.notDiceGetGMDamageSkillsHtml(actor, item?.id);
    }

    const popupHtml = `
        <div class="not-dice-gm-damage-popup" style="position:fixed; width: 200px; background:var(--color-bg-1, rgba(30,30,30,0.95)); color:var(--color-text-light-1, #f0f0f0); border:1px solid var(--color-border-light-1, #555); border-radius:6px; box-shadow:0 4px 12px rgba(0,0,0,0.5); z-index:99999; padding:8px; backdrop-filter: blur(4px);">
            <div class="not-dice-gm-damage-step1">
                <div style="font-weight:bold; font-size:0.9em; margin-bottom:6px; text-align:center; color:inherit;">Seleccionar Dado</div>
                <div style="display:flex; justify-content:space-between; gap:2px;">
                    ${["d4", "d6", "d8", "d10", "d12", "d20"].map(d => `<button class="not-dice-gm-damage-die-btn" data-die="${d}" style="flex:1; padding:2px 0; font-weight:bold; font-size:0.75em; border-radius:4px; border:1px solid var(--color-border-light-2, #777); background:rgba(128,128,128,0.1); color:inherit; cursor:pointer;">${d}</button>`).join('')}
                </div>
                ${skillsHtml}
            </div>
            <div class="not-dice-gm-damage-step2" style="display:none;">
                <div style="font-weight:bold; font-size:0.9em; margin-bottom:6px; text-align:center; color:inherit;">
                    <div style="display:flex; justify-content:center; align-items:center; gap:8px; margin-bottom:8px;">
                        <button class="not-dice-gm-damage-qty-minus" style="width:24px; height:24px; padding:0; border:1px solid var(--color-border-light-2, #777); background:rgba(128,128,128,0.1); border-radius:4px; cursor:pointer; color:inherit; font-weight:bold;">-</button>
                        <span class="not-dice-gm-damage-qty" style="font-size:1.2em;">1</span>
                        <button class="not-dice-gm-damage-qty-plus" style="width:24px; height:24px; padding:0; border:1px solid var(--color-border-light-2, #777); background:rgba(128,128,128,0.1); border-radius:4px; cursor:pointer; color:inherit; font-weight:bold;">+</button>
                    </div>
                    Seleccionar Tipo
                </div>
                <div style="display:flex; flex-direction:column; gap:2px; max-height:150px; overflow-y:auto; padding-right:4px;">
                    <!-- Types will be injected here -->
                </div>
            </div>
        </div>
    `;
    const wrapper = document.createElement("div");
    wrapper.innerHTML = popupHtml;
    const popupNode = wrapper.firstElementChild;

    document.body.appendChild(popupNode);
    const rect = btnElement.getBoundingClientRect();
    popupNode.style.top = (rect.bottom + 4) + "px";
    let leftPos = rect.right - 200;
    if (leftPos < 0) leftPos = 4;
    popupNode.style.left = leftPos + "px";

    const closePopup = (e) => {
        if (!popupNode.contains(e.target) && e.target !== btnElement && !btnElement.contains(e.target)) {
            popupNode.remove();
            document.removeEventListener("click", closePopup);
        }
    };
    setTimeout(() => document.addEventListener("click", closePopup), 50);

    let selectedDie = "";
    let selectedQty = 1;

    const qtySpan = popupNode.querySelector(".not-dice-gm-damage-qty");
    popupNode.querySelector(".not-dice-gm-damage-qty-minus").addEventListener("click", (e) => {
        e.preventDefault();
        if (selectedQty > 1) {
            selectedQty--;
            qtySpan.textContent = selectedQty;
        }
    });
    popupNode.querySelector(".not-dice-gm-damage-qty-plus").addEventListener("click", (e) => {
        e.preventDefault();
        selectedQty++;
        qtySpan.textContent = selectedQty;
    });

    popupNode.querySelectorAll(".not-dice-gm-damage-skill-btn").forEach(btn => {
        btn.addEventListener("click", async (e) => {
            e.preventDefault();
            const formula = e.currentTarget.dataset.formula;
            let type = e.currentTarget.dataset.type;
            const availableTypesStr = e.currentTarget.dataset.availableTypes || "";
            const availableTypesArr = availableTypesStr ? availableTypesStr.split(",") : [];

            const weaponType = "bludgeoning";
            const hasManyTypes = availableTypesArr.length > 5;

            if (!type || type === "undefined" || type === "null" || hasManyTypes) {
                type = weaponType;
            }
            if (availableTypesArr.length > 0 && !availableTypesArr.includes(type)) {
                type = availableTypesArr[0];
            }
            const name = e.currentTarget.dataset.name;
            const uuid = e.currentTarget.dataset.itemUuid;

            const isSpell = e.currentTarget.dataset.isSpell === "true";
            const spellLevel = parseInt(e.currentTarget.dataset.spellLevel) || 1;
            const scalingMode = e.currentTarget.dataset.scalingMode;
            const scalingNumber = parseInt(e.currentTarget.dataset.scalingNumber) || 0;

            popupNode.remove();
            document.removeEventListener("click", closePopup);

            if (isSpell && actor) {
                const actorSpells = actor.system?.spells || {};
                const availableSlots = [];
                if (actorSpells.pact && actorSpells.pact.max > 0 && actorSpells.pact.level >= spellLevel) {
                    availableSlots.push({ id: "pact", level: actorSpells.pact.level, name: "Pact Magic", value: actorSpells.pact.value, max: actorSpells.pact.max });
                }
                for (let i = spellLevel; i <= 9; i++) {
                    const sp = actorSpells[`spell${i}`];
                    if (sp && sp.max > 0) {
                        availableSlots.push({ id: `spell${i}`, level: i, name: `Nivel ${i}`, value: sp.value, max: sp.max });
                    }
                }
                if (availableSlots.length === 0) {
                    availableSlots.push({ id: "innate", level: spellLevel, name: `Nivel ${spellLevel} (Innato / Sin ranuras)`, value: 0, max: 0 });
                }

                const recalculateFormula = (baseFormula, chosenLevel) => {
                    if (chosenLevel <= spellLevel) return baseFormula;
                    
                    const spellNameLower = (name || "").toLowerCase().trim();
                    if (spellNameLower === "false life" || spellNameLower === "falsa vida") {
                        const extraHp = (chosenLevel - spellLevel) * 5;
                        return `${baseFormula} + ${extraHp}`;
                    }

                    if (scalingMode !== "whole" || scalingNumber <= 0) return baseFormula;
                    const delta = (chosenLevel - spellLevel) * scalingNumber;
                    return baseFormula.replace(/(\d+)d(\d+)/i, (match, n, d) => {
                        return `${parseInt(n) + delta}d${d}`;
                    });
                };

                let slotOptionsHtml = availableSlots.map(s => {
                    const disabled = s.value <= 0 && s.max > 0 ? " (Agotado)" : "";
                    return `<option value="${s.id}" data-level="${s.level}">${s.name} - ${s.value}/${s.max}${disabled}</option>`;
                }).join("");

                const content = `
                    <div style="font-family: inherit; padding: 4px;">
                        <div style="margin-bottom: 12px;">
                            <label style="font-weight: bold; font-size: 0.9em; opacity: 0.9; display: block; margin-bottom: 4px;">Nivel de Conjuro a Gastar</label>
                            <select id="not-dice-spell-level-select" style="width: 100%; height: 32px; border: 1px solid var(--color-border-light-2, #ccc); background: rgba(128, 128, 128, 0.1); border-radius: 4px; font-size: 0.95em; cursor: pointer;">
                                ${slotOptionsHtml}
                            </select>
                        </div>
                        <div style="margin-bottom: 12px; padding: 10px; border: 1px solid rgba(26,115,232,0.4); border-radius: 6px; background: rgba(26,115,232,0.05); text-align: center;">
                            <div style="font-size: 0.85em; opacity: 0.8; font-weight: bold; margin-bottom: 4px;">Daño Resultante</div>
                            <div style="font-size: 1.5em; font-family: monospace; font-weight: 800; color: #ff5252;" id="not-dice-spell-damage-preview">${recalculateFormula(formula, availableSlots[0].level)}</div>
                        </div>
                        <div style="margin-top: 12px; padding-top: 8px; border-top: 1px dashed var(--color-border-light-2, #ddd);">
                            <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; font-size: 0.9em; font-weight: bold;">
                                <input type="checkbox" id="not-dice-spell-consume" checked style="width: 16px; height: 16px; cursor: pointer;" />
                                <span style="opacity: 0.9;">Consumir ranura automáticamente</span>
                            </label>
                        </div>
                    </div>
                `;

                new Dialog({
                    title: `Configurar ${name}`,
                    content: content,
                    render: (html) => {
                        html.find("#not-dice-spell-level-select").on("change", (ev) => {
                            const selectedOpt = ev.currentTarget.options[ev.currentTarget.selectedIndex];
                            const selectedLevel = parseInt(selectedOpt.dataset.level);
                            html.find("#not-dice-spell-damage-preview").text(recalculateFormula(formula, selectedLevel));
                        });
                    },
                    buttons: {
                        cast: {
                            label: "Aplicar",
                            callback: async (html) => {
                                const selectedOpt = html.find("#not-dice-spell-level-select")[0].options[html.find("#not-dice-spell-level-select")[0].selectedIndex];
                                const selectedId = selectedOpt.value;
                                const selectedLevel = parseInt(selectedOpt.dataset.level);
                                const consume = html.find("#not-dice-spell-consume").is(":checked");
                                const finalFormula = recalculateFormula(formula, selectedLevel);

                                const consumeCallback = async () => {
                                    if (consume && selectedId !== "innate" && actor) {
                                        const slotData = actor.system.spells[selectedId];
                                        if (slotData && slotData.value > 0) {
                                            await actor.update({ [`system.spells.${selectedId}.value`]: slotData.value - 1 });
                                        } else {
                                            ui.notifications.warn(`No quedan espacios de ${selectedOpt.text}, pero se aplicó el daño de todos modos.`);
                                        }
                                    }
                                };

                                await appendCallback(finalFormula, type, name, availableTypesStr, consumeCallback);

                                if (uuid) {
                                    const sourceItem = await fromUuid(uuid);
                                    if (sourceItem) {
                                        const desc = sourceItem.system?.description?.value || "";
                                        if (desc) {
                                            ChatMessage.create({
                                                speaker: ChatMessage.getSpeaker({ actor: sourceItem.actor }),
                                                content: `<div class="dnd5e chat-card item-card"><header class="card-header flexrow" style="align-items:center; gap:8px; padding-bottom:8px; border-bottom:1px solid var(--color-border-light-2); margin-bottom:8px;"><img src="${sourceItem.img}" title="${sourceItem.name}" width="36" height="36" style="flex:0 0 36px; object-fit:cover; border:none; border-radius:4px;"/><h3 class="item-name" style="margin:0; border:none;">${sourceItem.name}</h3></header><div class="card-content">${desc}</div></div>`,
                                                flavor: `Aplicando Daño Extra (Slot Nivel ${selectedLevel})`
                                            });
                                        }
                                    }
                                }
                            }
                        },
                        cancel: { label: "Cancelar" }
                    },
                    default: "cast"
                }, {
                    classes: ["dnd5e2", "dialog"]
                }).render(true);

            } else {
                await appendCallback(formula, type, name, availableTypesStr, null);

                if (uuid) {
                    const sourceItem = await fromUuid(uuid);
                    if (sourceItem) {
                        const desc = sourceItem.system?.description?.value || "";
                        if (desc) {
                            ChatMessage.create({
                                speaker: ChatMessage.getSpeaker({ actor: sourceItem.actor }),
                                content: `<div class="dnd5e chat-card item-card"><header class="card-header flexrow" style="align-items:center; gap:8px; padding-bottom:8px; border-bottom:1px solid var(--color-border-light-2); margin-bottom:8px;"><img src="${sourceItem.img}" title="${sourceItem.name}" width="36" height="36" style="flex:0 0 36px; object-fit:cover; border:none; border-radius:4px;"/><h3 class="item-name" style="margin:0; border:none;">${sourceItem.name}</h3></header><div class="card-content">${desc}</div></div>`,
                                flavor: `Aplicando Daño Extra`
                            });
                        }
                    }
                }
            }
        });
    });

    popupNode.querySelectorAll(".not-dice-gm-damage-die-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
            e.preventDefault();
            selectedDie = e.currentTarget.dataset.die;
            popupNode.querySelector(".not-dice-gm-damage-step1").style.display = "none";
            const step2 = popupNode.querySelector(".not-dice-gm-damage-step2");
            step2.style.display = "block";

            const damageStyle = globalThis.notDiceConstants?.damageStyle || {};
            const types = Object.entries(CONFIG.DND5E.damageTypes).map(([k, v]) => ({ id: k, label: v.label || v })).sort((a, b) => a.label.localeCompare(b.label));
            const typesContainer = step2.querySelector("div:nth-child(2)");
            typesContainer.innerHTML = types.map(t => {
                const st = damageStyle[t.id] || { color: "inherit" };
                return `<button class="not-dice-gm-damage-type-btn" data-type="${t.id}" style="padding:4px; font-size:0.85em; font-weight:bold; border-radius:4px; border:1px solid var(--color-border-light-2, #555); background:transparent; cursor:pointer; color:${st.color}; text-align:left;">${t.label}</button>`;
            }).join("");

            typesContainer.querySelectorAll(".not-dice-gm-damage-type-btn").forEach(typeBtn => {
                typeBtn.addEventListener("click", async (e2) => {
                    e2.preventDefault();
                    const selectedType = e2.currentTarget.dataset.type;
                    const selectedFormula = `${selectedQty}${selectedDie}`;
                    popupNode.remove();
                    document.removeEventListener("click", closePopup);
                    await appendCallback(selectedFormula, selectedType, "Extra GM", "", null);
                });
            });
        });
    });
};

const notDiceGetDamageFormulaBreakdown = (formula, isOffhandWithoutStyle, item, actor) => {
    if (!formula) return "";
    let lines = [];

    // 1. Identificar dados base
    const diceMatches = formula.match(/\b\d+d\d+/g) || [];
    if (diceMatches.length > 0) {
        lines.push(`Dado base: ${diceMatches.join(" + ")}`);
    }

    // 2. Modificador de característica
    let abilityModVal = 0;
    let abilityLabel = "";
    if (actor && item && !isOffhandWithoutStyle) {
        const abilityId = item.abilityMod || item.system?.ability || (item.system?.properties?.has("fin") ? (actor.system?.abilities?.dex?.mod > actor.system?.abilities?.str?.mod ? "dex" : "str") : "str");
        abilityModVal = actor.system?.abilities?.[abilityId]?.mod ?? 0;
        abilityLabel = CONFIG.DND5E?.abilities?.[abilityId]?.label || abilityId.toUpperCase();
    }

    // Evaluar la parte constante restante
    let totalConstant = 0;
    let cleanFormula = formula.replace(/\b\d+d\d+/g, "").trim();
    try {
        if (cleanFormula) {
            const safeExpression = cleanFormula.replace(/[^0-9+\-*/().\s]/g, "");
            if (safeExpression.trim()) {
                totalConstant = Function("return (" + safeExpression + ")")() || 0;
            }
        }
    } catch (e) {
        (globalThis.notDiceLogger || console).warn("Error parseando parte constante de la formula de daño", e);
    }

    if (abilityModVal !== 0) {
        lines.push(`Modificador de ${abilityLabel}: ${abilityModVal >= 0 ? "+" : ""}${abilityModVal}`);
    }

    const otherBonus = totalConstant - abilityModVal;
    if (otherBonus !== 0) {
        lines.push(`Otros Bonos: ${otherBonus >= 0 ? "+" : ""}${otherBonus}`);
    }

    lines.push(`Fórmula Completa: ${formula}`);
    return lines.join("\n");
};

const notDiceGetMasteryDescription = (masteryId) => {
    if (!masteryId) return "";
    const id = String(masteryId).toLowerCase();
    const descriptions = globalThis.notDiceConstants?.masteryDescriptions || {};
    return descriptions[id] || "";
};

globalThis.notDiceOpenDamageDialog = async ({
    uuid,
    itemName,
    targetIds = [],
    notDiceMultipliers = {},
    targetUserId = null,
    senderName = game.user.name,
    requestedDamageParts = null,
    isCleaveAttack = false,
    isNickAttack = false,
    masteryAlreadyUsed = false
} = {}) => {
    const item = uuid ? await fromUuid(uuid) : null;
    const actualItem = item?.item || item || null;

    if (!actualItem && (!Array.isArray(requestedDamageParts) || requestedDamageParts.length === 0)) {
        ui.notifications?.warn("Not Dice | No se pudo encontrar el objeto ni fórmula para el daño.");
        return false;
    }

    const speaker = actualItem?.actor ? ChatMessage.getSpeaker({ actor: actualItem.actor }) : ChatMessage.implementation.getSpeaker();
    const activeMastery = actualItem ? (globalThis.notDiceMasteries?.getActiveMastery(actualItem, actualItem.actor) || null) : null;
    const isMasteryDisabled = !!(isCleaveAttack || isNickAttack || masteryAlreadyUsed);
    const damageTypeLabels = CONFIG.DND5E?.damageTypes ?? {};
    const rowFaces = [4, 6, 8, 10, 12, 20];
    const dialogId = `not-dice-damage-${Math.random().toString(36).slice(2, 10)}`;
    let isCritical = false;

    const actor = actualItem?.actor || null;
    const hasSavageAttacker = actor && actualItem && globalThis.notDiceEspeciales
        ? globalThis.notDiceEspeciales.hasSavageAttacker(actor, actualItem)
        : false;
    const isSavageUsed = hasSavageAttacker
        ? (globalThis.notDiceEspeciales?.isSavageAttackerUsed(actor) || false)
        : false;
    const hasGreatWeaponFighting = actor && actualItem && globalThis.notDiceEspeciales
        ? globalThis.notDiceEspeciales.hasGreatWeaponFighting(actor, actualItem)
        : false;
    const hasPiercer = actor?.items?.some(i => {
        const n = (i.name || "").toLowerCase();
        return i.type === "feat" && (n.includes("piercer") || n.includes("perforador"));
    }) || false;

    const normalizedRequestedParts = Array.isArray(requestedDamageParts)
        ? requestedDamageParts.map((part, index) => ({
            formula: String(part?.formula || "").trim(),
            type: String(part?.type || "").trim().toLowerCase(),
            availableTypes: Array.isArray(part?.availableTypes)
                ? part.availableTypes.map(t => String(t || "").trim().toLowerCase()).filter(Boolean)
                : [],
            weaponDamage: part?.weaponDamage !== undefined ? part.weaponDamage : true
        })).filter(part => part.formula.length > 0)
        : [];

    const sourceRows = normalizedRequestedParts.length > 0
        ? normalizedRequestedParts
        : notDiceExtractDamageRows(actualItem);

    let isHealing = sourceRows.length > 0 && sourceRows.every(r => r.type === "healing" || r.type === "temphp");
    
    // Si no se pasaron partes explícitas y no se extrajeron filas de daño, verificar si el item es estrictamente de curación
    if (!isHealing && normalizedRequestedParts.length === 0 && sourceRows.length === 0) {
        if (actualItem?.system?.activities) {
            let hasDamageActivity = false;
            let hasHealActivity = false;
            for (const act of actualItem.system.activities.values()) {
                if (act.type === "damage" || act.damage?.parts?.length > 0) hasDamageActivity = true;
                if (act.type === "heal" || (act.healing && (act.healing.type === "healing" || act.healing.type === "temphp"))) {
                    hasHealActivity = true;
                }
            }
            if (hasHealActivity && !hasDamageActivity) {
                isHealing = true;
            }
        }
        
        if (!isHealing && actualItem?.system?.actionType === "heal") {
            isHealing = true;
        }
    }

    if (isHealing) {
        if (typeof globalThis.notDiceOpenHealingDialog === "function") {
            return globalThis.notDiceOpenHealingDialog({
                uuid, itemName, targetIds, notDiceMultipliers, targetUserId, senderName, requestedDamageParts, isCleaveAttack, isNickAttack, masteryAlreadyUsed
            });
        }
    }

    let rows = sourceRows.map((row, index) => ({
        id: `${dialogId}-${index}`,
        formula: row.formula,
        type: row.type,
        availableTypes: Array.isArray(row.availableTypes) ? row.availableTypes : [],
        weaponDamage: row.weaponDamage !== undefined ? row.weaponDamage : true
    }));

    const doubleDice = (formula) => formula.replace(/(\d+)d(\d+)/g, (match, quantity, faces) => `${parseInt(quantity, 10) * 2}d${faces}`);

    const buildRowHtml = (row, index) => {
        const typeOptions = notDiceGetDamageTypeOptionsHtml(row.type, row.availableTypes);
        return `
            <div class="not-dice-damage-row" data-row-id="${row.id}" style="display:flex; gap:10px; align-items:flex-start; padding:10px; border:1px solid var(--color-border-light-2, #ddd); border-radius:6px; background: rgba(128,128,128,0.08); margin-bottom:8px;">
                <div style="flex:1; min-width:0;">
                    <label style="display:block; font-size:0.75em; color:inherit; opacity:0.7; margin-bottom:3px;">Fórmula</label>
                    <input type="text" class="not-dice-damage-formula" value="${row.formula}" style="width:100%; padding:5px 7px; border:1px solid var(--color-border-light-2, #ccc); border-radius:4px; background:rgba(128,128,128,0.1); color:inherit; font-family:monospace; font-size:0.98em;" />
                </div>
                <div style="width:150px; flex-shrink:0;">
                    <label style="display:block; font-size:0.75em; color:inherit; opacity:0.7; margin-bottom:3px;">Tipo de Daño</label>
                    <select class="not-dice-damage-type" style="width:100%; padding:5px 7px; border:1px solid #9ca3af; border-radius:4px; background:#f3f4f6; color:#111827; font-size:0.9em; font-weight:600;">
                        ${typeOptions}
                    </select>
                </div>
                <button type="button" class="not-dice-damage-remove-row" title="Eliminar fila" style="margin-top:22px; width:32px; height:32px; border:1px solid rgba(197,34,31,0.3); border-radius:4px; background:rgba(197,34,31,0.08); color:#ff5252; cursor:pointer; flex-shrink:0;">×</button>
            </div>
        `;
    };

    const buildContent = () => `
        <div style="font-family:inherit; padding:4px 2px;">
            <div style="display:flex; align-items:center; gap:12px; margin-bottom:12px; padding:10px; border:1px solid var(--color-border-light-2, #ddd); border-radius:6px; background:rgba(127,127,127,0.1); box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                <img src="${actualItem?.img || "icons/svg/falling.svg" || "icons/svg/sword.svg"}" style="width:44px; height:44px; border:1px solid var(--color-border-light-2, #aaa); border-radius:6px; object-fit:cover; flex-shrink:0;">
                <div style="flex:1; min-width:0;">
                    <div style="font-size:1.03em; font-weight:bold; color:inherit; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">Tirada de Daño</div>
                    <div style="font-size:0.82em; color:inherit; opacity:0.8; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${itemName || actualItem?.name || "Daño"} • ${senderName || game.user.name}</div>
                </div>
            </div>

            <div id="${dialogId}-rows" style="display:flex; flex-direction:column; gap:8px; max-height:320px; overflow-y:auto; padding-right:4px;">
                ${rows.map((row, index) => buildRowHtml(row, index)).join("")}
            </div>

            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-top:8px; padding:8px 10px; border:1px solid var(--color-border-light-2, #ddd); border-radius:6px; background:rgba(128,128,128,0.08);">
                <span style="font-size:0.8em; font-weight:bold; opacity:0.85; margin-right:4px;">Agregar daño:</span>
                ${rowFaces.map(faces => `<button type="button" class="not-dice-damage-add-row" data-faces="${faces}" style="padding:4px 8px; border:1px solid var(--color-border-light-2, #bbb); border-radius:4px; background:rgba(127,127,127,0.1); color:inherit; cursor:pointer; font-size:0.8em;">d${faces}</button>`).join("")}
                <button type="button" class="not-dice-player-add-gm-damage-btn" style="margin-left:auto; padding:4px 8px; border:1px solid var(--color-border-light-2, #bbb); border-radius:4px; background:rgba(127,127,127,0.1); color:inherit; cursor:pointer; font-size:0.8em;" title="Agregar Daño Extra"><i class="fas fa-plus"></i></button>
            </div>

            ${activeMastery ? `
             <div style="display:flex; align-items:center; gap:8px; margin-top:8px; padding:8px 10px; border:1px solid var(--color-border-light-2, #ddd); border-radius:6px; background:rgba(106,27,154,0.08); ${isMasteryDisabled ? 'opacity:0.65;' : ''}; cursor:help;" title="${notDiceGetMasteryDescription(activeMastery.id)}">
                 <input type="checkbox" id="${dialogId}-mastery-cb" class="not-dice-mastery-cb" style="margin:0; cursor:pointer;" ${isMasteryDisabled ? 'disabled' : 'checked'} />
                 <label for="${dialogId}-mastery-cb" style="font-size:0.85em; font-weight:bold; color:#ba68c8; cursor:pointer; margin:0; display:flex; align-items:center; gap:4px;">
                     <i class="fas fa-crown"></i> Aplicar Maestría: ${activeMastery.label}${isMasteryDisabled ? " (Ya Usada)" : ""}
                 </label>
             </div>
             ` : ""}

            ${hasSavageAttacker ? `
            <div style="display:flex; align-items:center; gap:8px; margin-top:8px; padding:8px 10px; border:1px solid var(--color-border-light-2, #ddd); border-radius:6px; background:rgba(197,34,31,0.08); ${isSavageUsed ? 'opacity:0.65;' : ''}">
                <span style="font-size:0.85em; font-weight:bold; color:#ff5252; margin:0; display:flex; align-items:center; gap:4px;">
                    <i class="fas fa-paw"></i> Atacante Salvaje${isSavageUsed ? " (Ya Usado)" : " (Disponible)"}
                </span>
            </div>
            ` : ""}

            ${hasGreatWeaponFighting ? `
            <div style="display:flex; align-items:center; gap:8px; margin-top:8px; padding:8px 10px; border:1px solid var(--color-border-light-2, #ddd); border-radius:6px; background:rgba(26,115,232,0.08); opacity:0.85;">
                <input type="checkbox" id="${dialogId}-gwf-cb" class="not-dice-gwf-cb" style="display:none;" checked />
                <span style="font-size:0.85em; font-weight:bold; color:#1a73e8; margin:0; display:flex; align-items:center; gap:4px;">
                    <i class="fas fa-gavel"></i> Armas a Dos Manos (Activo)
                </span>
            </div>
            ` : ""}

            <div style="margin-top:10px; display:flex; justify-content:flex-end; gap:8px; font-size:0.78em; opacity:0.8;">
                <span>Selecciona un botón de dado para añadir una nueva fila.</span>
            </div>
        </div>
    `;

    const syncRowsFromDom = (root) => {
        rows = rows.map(row => {
            const rowNode = root.querySelector(`[data-row-id="${row.id}"]`);
            if (!rowNode) return row;
            return {
                ...row,
                formula: rowNode.querySelector(".not-dice-damage-formula")?.value?.trim() || "",
                type: rowNode.querySelector(".not-dice-damage-type")?.value || ""
            };
        });
    };

    const renderRows = (root) => {
        const rowsContainer = root.querySelector(`#${dialogId}-rows`);
        if (!rowsContainer) return;
        rowsContainer.innerHTML = rows.map((row, index) => buildRowHtml(row, index)).join("");
    };

    const collectDamageRows = (root) => {
        syncRowsFromDom(root);
        return rows
            .map((row, index) => ({
                formula: String(row.formula || "").trim(),
                type: String(row.type || "").trim(),
                weaponDamage: !!row.weaponDamage,
                consumeSpellCallback: row.consumeSpellCallback
            }))
            .filter(row => row.formula.length > 0);
    };

    const executeDamageRoll = async (baseFormula, damageType, root, dmgIdx = 0) => {
        let formula = baseFormula;
        if (isCritical) formula = doubleDice(formula);

        const rootEl = root instanceof HTMLElement ? root : (root?.[0] || root);
        const isGwf = rootEl?.querySelector?.(".not-dice-gwf-cb")?.checked ?? false;

        if (isGwf && globalThis.notDiceEspeciales) {
            formula = globalThis.notDiceEspeciales.applyGreatWeaponFightingFormula(formula);
        }

        const flavorBase = isCritical ? "Daño Crítico" : "Daño Base";
        const damageLabel = damageType ? (damageTypeLabels[damageType]?.label || damageType) : "Sin tipo";

        let extraMods = [];
        if (isGwf) extraMods.push("Armas a Dos Manos");
        if (hasPiercer && damageType === "piercing") extraMods.push("Perforador");

        const modsString = extraMods.length > 0 ? ` (${extraMods.join(" | ")})` : "";

        const buildPiercerButtons = (r, dmgIdx) => {
            if (!hasPiercer || damageType !== "piercing" || !actualItem) return "";
            let buttonsHtml = '<div style="display: flex; gap: 4px; flex-wrap: wrap; margin-top: 8px;">';
            buttonsHtml += '<div style="width: 100%; font-size: 0.9em; font-weight: bold; margin-bottom: 4px; color: inherit;">Perforador:</div>';
            r.dice.forEach(die => {
                die.results.forEach(res => {
                    buttonsHtml += `<button type="button" class="not-dice-piercer-reroll" data-uuid="${actualItem.uuid}" data-idx="${dmgIdx}" data-faces="${die.faces}" data-original="${res.result}" data-damage-type="${damageType}" style="width: 28px; height: 28px; padding: 0; font-weight: bold; border: 1px solid var(--color-border-light-2, #ccc); border-radius: 4px; background: rgba(127,127,127,0.1); color: inherit; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 1.1em;" title="d${die.faces}">${res.result}</button>`;
                });
            });
            buttonsHtml += '</div>';
            return buttonsHtml;
        };

        const buildSavageButton = (r, dmgIdx) => {
            const firstWeaponPartIdx = rows.findIndex(row => row.weaponDamage !== false);
            if (!hasSavageAttacker || isSavageUsed || rows[dmgIdx]?.weaponDamage === false || (firstWeaponPartIdx !== -1 && firstWeaponPartIdx != dmgIdx) || !actualItem) return "";
            return `<div style="margin-top:8px;"><button type="button" class="not-dice-savage-reroll" data-uuid="${actualItem.uuid}" data-idx="${dmgIdx}" data-formula="${btoa(formula)}" data-flavor="${btoa(flavorBase)}" data-damagelabel="${btoa(damageLabel)}" data-mods="${btoa(modsString)}" data-original="${r.total}" data-damage-type="${damageType}" style="width:100%; font-weight:bold; padding:4px; border:1px solid rgba(197,34,31,0.5); border-radius:4px; background:rgba(197,34,31,0.1); color:#ff5252; cursor:pointer;"><i class="fas fa-paw"></i> Atacante Salvaje (relanza el daño)</button></div>`;
        };

        const rollData = typeof actualItem?.getRollData === "function" ? actualItem.getRollData() : {};
        const rollObj = new Roll(formula, rollData);
        if (globalThis.notDiceApplyColorset) globalThis.notDiceApplyColorset(rollObj, damageType);
        const roll = await rollObj.evaluate();
        await roll.toMessage({
            speaker,
            flavor: `<strong>${flavorBase}</strong> • ${actualItem?.name || itemName || "Daño"} <span style="opacity:0.75;">(${damageLabel})</span>${modsString}${buildPiercerButtons(roll, dmgIdx)}${buildSavageButton(roll, dmgIdx)}`
        });

        return roll.total;
    };

    const sendDamageToGM = async (root) => {
        const damageRows = collectDamageRows(root);
        if (damageRows.length === 0) {
            ui.notifications?.warn("Not Dice | Agrega al menos una fila de daño.");
            return false;
        }

        const gmUserId = targetUserId || game.users.find(u => u.isGM && u.active)?.id;
        if (!gmUserId || !game.socket) {
            ui.notifications?.warn("Not Dice | No hay un GM activo para recibir el daño.");
            return false;
        }

        const totals = [];
        let dmgIdx = 0;
        for (const row of damageRows) {
            if (typeof row.consumeSpellCallback === "function") {
                await row.consumeSpellCallback();
            }
            const total = await executeDamageRoll(row.formula, row.type, root, dmgIdx++);
            totals.push(total);
        }

        const rootEl = root instanceof HTMLElement ? root : (root?.[0] || root);
        const applyMastery = rootEl?.querySelector?.(".not-dice-mastery-cb")?.checked ?? false;
        const applySavage = rootEl?.querySelector?.(".not-dice-savage-cb")?.checked ?? false;
        const applyGwf = rootEl?.querySelector?.(".not-dice-gwf-cb")?.checked ?? false;

        const payload = {
            type: "not-dice.show-spell-damage",
            itemUuid: uuid,
            targetIds,
            notDiceMultipliers,
            senderName: game.user.name,
            targetUserId: gmUserId,
            preCalculatedTotals: totals,
            preCalculatedParts: damageRows,
            applyMastery: applyMastery,
            applySavage: applySavage,
            applyGwf: applyGwf,
            isCleaveAttack: isCleaveAttack,
            isNickAttack: isNickAttack,
            isCritical: isCritical
        };

        if (gmUserId === game.user.id) {
            notDiceHandleAttackSocket(payload);
        } else {
            game.socket.emit("module.not-dice", payload);
        }

        ui.notifications?.info("Not Dice | Resultado de daño enviado al GM.");
        return true;
    };

    const openDialog = () => new Promise(resolve => {
        const dialogTitle = `Tirada de Daño - ${itemName || actualItem?.name || "Daño"}`;
        const DialogV2 = foundry?.applications?.api?.DialogV2;
        const savedPos = notDiceGetSavedAttackDialogPosition();
        let cleanedUp = false;
        let positionListener = null;

        const cleanupPositionListener = () => {
            if (cleanedUp) return;
            cleanedUp = true;
            if (positionListener) {
                window.removeEventListener("pointerup", positionListener);
                positionListener = null;
            }
        };

        if (DialogV2) {
            const posConfig = { width: 520 };
            if (savedPos) {
                posConfig.top = savedPos.top;
                posConfig.left = savedPos.left;
            }
            const app = new DialogV2({
                window: { title: dialogTitle },
                content: buildContent(),
                position: posConfig,
                buttons: [
                    { action: "send", icon: "fa-solid fa-dice-d20", label: "Daño Base", default: true },
                    { action: "critical", icon: "fa-solid fa-skull", label: "Daño Crítico" }
                ],
                submit: async (result) => {
                    notDiceSaveAttackDialogPosition(app);
                    cleanupPositionListener();
                    if (result === "send") {
                        isCritical = false;
                        const sent = await sendDamageToGM(app.element);
                        resolve(sent);
                        return;
                    }
                    if (result === "critical") {
                        isCritical = true;
                        const sent = await sendDamageToGM(app.element);
                        resolve(sent);
                        return;
                    }
                    resolve(false);
                },
                close: () => {
                    notDiceSaveAttackDialogPosition(app);
                    cleanupPositionListener();
                    resolve(false);
                }
            });

            positionListener = () => notDiceSaveAttackDialogPosition(app);
            window.addEventListener("pointerup", positionListener);

            app.render(true).then(() => {
                if (savedPos && typeof app.setPosition === "function") {
                    try { app.setPosition(savedPos); } catch (e) {}
                }
                const root = app.element;
                const bindEvents = () => {
                    root.addEventListener("click", async (ev) => {
                        const addExtraBtn = ev.target.closest(".not-dice-player-add-gm-damage-btn");
                        if (addExtraBtn) {
                            ev.preventDefault();
                            const appendPlayerDamageRowWrapper = async (selectedFormula, selectedType, flavorText, availableTypesStr, consumeSpellCallback) => {
                                syncRowsFromDom(root);
                                const newRow = {
                                    id: `${dialogId}-${Math.random().toString(36).slice(2, 8)}`,
                                    formula: selectedFormula,
                                    type: selectedType,
                                    availableTypes: availableTypesStr ? availableTypesStr.split(",") : [],
                                    consumeSpellCallback: consumeSpellCallback
                                };
                                rows.push(newRow);
                                renderRows(root);
                            };
                            globalThis.notDiceCreateExtraDamagePopup(addExtraBtn, actualItem, actor, appendPlayerDamageRowWrapper);
                            return;
                        }

                        const addBtn = ev.target.closest(".not-dice-damage-add-row");
                        if (addBtn) {
                            ev.preventDefault();
                            syncRowsFromDom(root);
                            const faces = addBtn.dataset.faces || "8";
                            const newRow = {
                                id: `${dialogId}-${Math.random().toString(36).slice(2, 8)}`,
                                formula: `1d${faces}`,
                                type: rows[0]?.type || "",
                                availableTypes: []
                            };
                            rows.push(newRow);
                            renderRows(root);
                            return;
                        }

                        const removeBtn = ev.target.closest(".not-dice-damage-remove-row");
                        if (removeBtn) {
                            ev.preventDefault();
                            if (rows.length <= 1) return;
                            syncRowsFromDom(root);
                            const rowNode = removeBtn.closest(".not-dice-damage-row");
                            const rowId = rowNode?.dataset?.rowId;
                            rows = rows.filter(row => row.id !== rowId);
                            renderRows(root);
                        }
                    });
                };

                bindEvents();
                renderRows(root);
            });
            return;
        }

        const legacyOptions = { width: 520 };
        if (savedPos) {
            legacyOptions.top = savedPos.top;
            legacyOptions.left = savedPos.left;
        }
        let legacyDialog = null;
        legacyDialog = new Dialog({
            title: dialogTitle,
            content: buildContent(),
            buttons: {
                send: {
                    label: "Daño Base",
                    callback: async html => {
                        notDiceSaveAttackDialogPosition(legacyDialog);
                        cleanupPositionListener();
                        isCritical = false;
                        resolve(await sendDamageToGM(html[0] || html));
                    }
                },
                critical: {
                    label: "Daño Crítico",
                    callback: async html => {
                        notDiceSaveAttackDialogPosition(legacyDialog);
                        cleanupPositionListener();
                        isCritical = true;
                        resolve(await sendDamageToGM(html[0] || html));
                    }
                }
            },
            default: "send",
            render: html => {
                if (savedPos && legacyDialog && typeof legacyDialog.setPosition === "function") {
                    try { legacyDialog.setPosition(savedPos); } catch (e) {}
                }
                const root = html[0] || html;
                root.addEventListener("click", async (ev) => {
                    const addExtraBtn = ev.target.closest(".not-dice-player-add-gm-damage-btn");
                    if (addExtraBtn) {
                        ev.preventDefault();
                        const appendPlayerDamageRowWrapper = async (selectedFormula, selectedType, flavorText, availableTypesStr, consumeSpellCallback) => {
                            syncRowsFromDom(root);
                            const newRow = {
                                id: `${dialogId}-${Math.random().toString(36).slice(2, 8)}`,
                                formula: selectedFormula,
                                type: selectedType,
                                availableTypes: availableTypesStr ? availableTypesStr.split(",") : [],
                                consumeSpellCallback: consumeSpellCallback
                            };
                            rows.push(newRow);
                            renderRows(root);
                        };
                        globalThis.notDiceCreateExtraDamagePopup(addExtraBtn, actualItem, actor, appendPlayerDamageRowWrapper);
                        return;
                    }

                    const addBtn = ev.target.closest(".not-dice-damage-add-row");
                    if (addBtn) {
                        ev.preventDefault();
                        syncRowsFromDom(root);
                        const faces = addBtn.dataset.faces || "8";
                        const newRow = {
                            id: `${dialogId}-${Math.random().toString(36).slice(2, 8)}`,
                            formula: `1d${faces}`,
                            type: rows[0]?.type || "",
                            availableTypes: []
                        };
                        rows.push(newRow);
                        renderRows(root);
                    }

                    const removeBtn = ev.target.closest(".not-dice-damage-remove-row");
                    if (removeBtn) {
                        ev.preventDefault();
                        if (rows.length <= 1) return;
                        syncRowsFromDom(root);
                        const rowNode = removeBtn.closest(".not-dice-damage-row");
                        const rowId = rowNode?.dataset?.rowId;
                        rows = rows.filter(row => row.id !== rowId);
                        renderRows(root);
                    }
                });
                renderRows(root);
            },
            close: () => {
                notDiceSaveAttackDialogPosition(legacyDialog);
                cleanupPositionListener();
                resolve(false);
            }
        }, legacyOptions);

        positionListener = () => notDiceSaveAttackDialogPosition(legacyDialog);
        window.addEventListener("pointerup", positionListener);

        legacyDialog.render(true);
        resolve(true);
    });

    return openDialog();
};

/**
 * Intercepta y detiene la tirada de daño en el cliente del jugador y la redirige
 * al GM a través de un mensaje de socket (`not-dice.show-attack-dialog`).
 * @param {Roll[]} rolls - Colección de rolls de dnd5e.
 * @param {object} rollConfig - Configuración de la tirada.
 * @returns {Promise<Roll[]>} Retorna un array vacío para evitar que se resuelva en el cliente local del jugador.
 */
const notDiceHandlePlayerAttack = async (rolls, rollConfig) => {
    const payload = notDiceBuildAttackPayload(rollConfig);
    if (!payload.targetUserId || !game.socket) {
        ui.notifications?.warn("Not Dice | No hay GM activo para recibir el daño.");
        return [];
    }
    game.socket.emit("module.not-dice", payload);
    ui.notifications?.info("Not Dice | Ataque enviado al GM para resolución.");
    return [];
};

const notDiceExecuteGrazeDamage = async (attackerId, targetIds, abilityMod, damageType, weaponName) => {
    const attacker = game.actors.get(attackerId) || canvas.tokens.placeables.find(t => t.actor?.id === attackerId)?.actor;
    const attackerName = attacker ? attacker.name : "Atacante";

    const damageSummaryLines = [];

    for (const tId of targetIds) {
        const targetToken = canvas.tokens.placeables.find(t => t.id === tId);
        const targetActor = targetToken?.actor || game.actors.get(tId);
        if (!targetActor) continue;

        // Aplicar daño
        const finalValues = [{ value: abilityMod, type: damageType }];
        await targetActor.applyDamage(finalValues, { ignore: true });

        damageSummaryLines.push(`<li><strong>${targetActor.name}</strong> recibe <span style="font-weight:bold; color:#ba68c8;">${abilityMod}</span> de daño (${damageType}) por Rozar.</li>`);
    }

    if (damageSummaryLines.length > 0) {
        const whisperUsers = game.users.filter(u => u.isGM || (attacker && attacker.testUserPermission(u, "OWNER"))).map(u => u.id);
        await ChatMessage.create({
            whisper: whisperUsers,
            speaker: { alias: "Not Dice" },
            content: `
                <div style="font-family:inherit; padding:8px;">
                    <h4 style="margin:0 0 6px 0; color:#ba68c8;"><i class="fas fa-bullseye"></i> Maestría: Rozar Aplicado</h4>
                    <p style="font-size:0.9em; margin:0 0 6px 0;"><strong>${attackerName}</strong> aplicó Rozar con <strong>${weaponName}</strong>:</p>
                    <ul style="font-size:0.85em; margin:0; padding-left:16px;">
                        ${damageSummaryLines.join("")}
                    </ul>
                </div>
            `
        });
    }
};

/**
 * Manejador principal de los eventos socket entrantes del módulo.
 * Permite al GM recibir y procesar solicitudes de ataque de los jugadores en tiempo real.
 * @param {object} data - Datos enviados a través del socket.
 * @returns {Promise<void>}
 */
const notDiceHandleAttackSocket = async (data) => {
    if (!data || !game.user.isGM) return;

    // Respeta destinatario específico si viene indicado
    if (data.targetUserId && data.targetUserId !== game.user.id) return;

    if (data.type === "not-dice.apply-healing") {
        try {
            for (let target of data.targets) {
                const actor = game.actors.get(target.actorId) || canvas.tokens.get(target.tokenId)?.actor;
                if (!actor) continue;
                if (data.isTempHp) {
                    const currentTemp = actor.system?.attributes?.hp?.temp || 0;
                    if (data.total > currentTemp) {
                        await actor.update({ "system.attributes.hp.temp": data.total });
                    }
                } else {
                    if (typeof actor.applyDamage === "function") {
                        await actor.applyDamage([{ value: data.total, type: "healing" }]);
                    } else {
                        const hp = actor.system?.attributes?.hp;
                        if (hp) {
                            const newHp = Math.min(hp.max, (hp.value || 0) + data.total);
                            await actor.update({ "system.attributes.hp.value": newHp });
                        }
                    }
                }
            }
        } catch (e) {
            (globalThis.notDiceLogger || console).error("Error en apply-healing socket", e);
        }
        return;
    }

    if (data.type === "not-dice.apply-graze") {
        try {
            const item = data.weaponUuid ? await fromUuid(data.weaponUuid) : null;
            const activity = item?.system?.activities?.find(a => a.type === "save" || a.type === "damage" || a.type === "attack")
                || (item?.system?.activities?.size > 0 ? item.system.activities.first() : null)
                || item;

            if (!item || !activity) return ui.notifications?.warn("Not Dice | No se pudo recuperar el arma/actividad para Rozar.");

            await activity.rollDamage({
                event: notDiceMockEvent({ targetIds: data.targetIds }),
                options: {
                    notDiceAutoTriggered: true,
                    notDicePreCalculatedTotals: [data.abilityMod],
                    notDicePreCalculatedParts: [{ formula: data.abilityMod.toString(), type: data.damageType }],
                    notDiceMultipliers: {},
                    notDiceApplyMastery: false
                }
            });
            ui.notifications?.info(`Not Dice | Abriendo caja de resolución de Rozar para el GM.`);
        } catch (e) {
            (globalThis.notDiceLogger || console).error("Error en apply-graze socket handler", e);
        }
        return;
    }

    if (data.type === "not-dice.show-spell-save-result") {
        Hooks.callAll("notDiceSaveResult", data);
        return;
    }

    // Solo log sencillo cuando un jugador inicia ataque
    if (data.type === "not-dice.attack-log") {
        (globalThis.notDiceLogger || console).info(`Ataque de ${data.userName || "Jugador"}: ${data.attacker} con ${data.itemName} -> Objetivos: ${data.targets}`);
        return;
    }

    if (data.type === "not-dice.chat-attack-mode") {
        try {
            const handlers = globalThis._notDiceAttackModeHandlers || {};
            const messageHandler = data.messageId ? handlers[`msg:${data.messageId}`] : null;
            const itemHandler = data.itemUuid ? handlers[data.itemUuid] : null;
            const handler = messageHandler || itemHandler;

            if (!handler) {
                const sender = data.senderName || "Un jugador";
                ui.notifications?.warn(`Not Dice | ${sender} intentó aplicar ventaja/desventaja, pero la caja de ataque ya no está activa.`);
                return;
            }

            await handler(data.mode === "disadvantage" ? "disadvantage" : "advantage");
        } catch (err) {
            (globalThis.notDiceLogger || console).error("Error aplicando modo de ataque desde chat", err);
        }
        return;
    }

    if (data.type === "not-dice.update-savage-total") {
        const { uuid, idx, total } = data;
        if (globalThis._notDiceUpdateSavageTotal && globalThis._notDiceUpdateSavageTotal[uuid]) {
            globalThis._notDiceUpdateSavageTotal[uuid](idx, total);
            ui.notifications?.info(`Not Dice | Atacante Salvaje: daño actualizado por jugador.`);
        }
        return;
    }

    if (data.type === "not-dice.update-piercer-total") {
        const { uuid, idx, original, newDieResult } = data;
        if (globalThis._notDiceUpdatePiercerTotal && globalThis._notDiceUpdatePiercerTotal[uuid]) {
            globalThis._notDiceUpdatePiercerTotal[uuid](idx, original, newDieResult);
            ui.notifications?.info(`Not Dice | Perforador: daño actualizado por jugador.`);
        }
        return;
    }

    if (data.type === "not-dice.show-spell-damage") {
        try {
            if (data.itemUuid && globalThis._notDiceActiveAttackDialogs && globalThis._notDiceActiveAttackDialogs[data.itemUuid]) {
                const wasUpdated = globalThis._notDiceActiveAttackDialogs[data.itemUuid](
                    data.preCalculatedTotals,
                    data.preCalculatedParts,
                    data.applyMastery,
                    data.applySavage,
                    data.applyGwf,
                    data.isCritical
                );
                if (wasUpdated) {
                    ui.notifications?.info(`Not Dice | Daño actualizado por ${data.senderName || "jugador"}.`);
                    return;
                }
            }

            const item = data.itemUuid ? await fromUuid(data.itemUuid) : null;
            if (!item) {
                // Daño sin ítem (ej. caída, daño ambiental)
                if (data.targetIds?.length && data.preCalculatedTotals?.length) {
                    const damageValues = (data.preCalculatedParts || []).map((part, idx) => ({
                        value: data.preCalculatedTotals[idx] ?? data.preCalculatedTotals[0] ?? 0,
                        type: part.type || "bludgeoning"
                    }));
                    if (damageValues.length === 0 && data.preCalculatedTotals.length > 0) {
                        damageValues.push({
                            value: data.preCalculatedTotals[0] || 0,
                            type: "bludgeoning"
                        });
                    }
                    for (const tid of data.targetIds) {
                        const tok = canvas.tokens?.get(tid) || game.scenes?.current?.tokens?.get(tid) || (canvas.tokens?.placeables ? canvas.tokens.placeables.find(t => t.id === tid || t.actor?.id === tid) : null);
                        const actor = tok?.actor || (game.actors ? game.actors.get(tid) : null);
                        if (actor && typeof actor.applyDamage === "function") {
                            await actor.applyDamage(damageValues);
                        }
                    }
                    ui.notifications?.info(`Not Dice | Daño aplicado a los objetivos.`);
                }
                return;
            }

            const activity = item?.system?.activities?.find(a => a.type === "save" || a.type === "damage" || a.type === "attack") || (item?.type === "save" || item?.type === "spell" ? item : null);

            if (!activity) return ui.notifications?.warn("Not Dice | No se pudo recuperar la actividad para el daño del hechizo.");

            await activity.rollDamage({
                event: notDiceMockEvent({ targetIds: data.targetIds }),
                options: {
                    notDicePreCalculatedTotals: data.preCalculatedTotals,
                    notDicePreCalculatedParts: data.preCalculatedParts,
                    notDiceMultipliers: data.notDiceMultipliers,
                    notDiceApplyMastery: data.applyMastery,
                    notDiceApplySavage: data.applySavage,
                    notDiceApplyGwf: data.applyGwf,
                    isCleaveAttack: data.isCleaveAttack,
                    isCritical: data.isCritical
                },
                isNickAttack: data.isNickAttack
            });
            ui.notifications?.info(`Not Dice | Daño de hechizo enviado por ${data.senderName || "jugador"}.`);
        } catch (e) {
            (globalThis.notDiceLogger || console).error("Error en show-spell-damage", e);
        }
        return;
    }

    if (data.type !== "not-dice.show-attack-dialog") return;

    if (!data.targetIds || data.targetIds.length === 0) {
        ui.notifications?.warn(`Not Dice | ${data.senderName} intentó atacar sin seleccionar un objetivo.`);
        return;
    }

    try {
        const item = data.itemUuid ? await fromUuid(data.itemUuid) : null;
        const activity = data.activityId ? item?.system?.activities?.get(data.activityId) : item?.system?.activities?.find(a => a.type === "damage" || a.type === "attack");
        if (!item || !activity) return ui.notifications?.warn("Not Dice | No se pudo recuperar la actividad del ataque.");

        const actDamageParts = activity?.damage?.parts || [];
        const baseTypes = item?.system?.damage?.base?.types || [];
        const hasDamageFormula = actDamageParts.length > 0 || (baseTypes.length > 0 && !!item?.system?.damage?.base?.number);

        if (hasDamageFormula && typeof activity.rollDamage === "function") {
            await activity.rollDamage({
                event: notDiceMockEvent({ targetIds: data.targetIds, senderUserId: data.senderUserId }),
                options: {
                    notDiceAutoTriggered: data.notDiceAutoTriggered !== false,
                    isCleaveAttack: data.isCleaveAttack,
                    notDiceVersatile: data.notDiceVersatile
                },
                isNickAttack: data.isNickAttack
            });
            ui.notifications?.info(`Not Dice | Resolviendo daño enviado por ${data.senderName || "jugador"}.`);
        } else if (typeof globalThis.notDiceEvaluateDamageRoll === "function") {
            (globalThis.notDiceLogger || console).debug("Ataque enviado por jugador sin daño directo. Abriendo resolución en GM.");
            await globalThis.notDiceEvaluateDamageRoll([], {
                subject: activity,
                options: {
                    notDiceAutoTriggered: data.notDiceAutoTriggered !== false,
                    isCleaveAttack: data.isCleaveAttack,
                    notDiceVersatile: data.notDiceVersatile
                },
                isNickAttack: data.isNickAttack,
                event: notDiceMockEvent({ targetIds: data.targetIds, senderUserId: data.senderUserId })
            }, {});
            ui.notifications?.info(`Not Dice | Resolviendo ataque y efectos enviados por ${data.senderName || "jugador"}.`);
        }
    } catch (err) {
        (globalThis.notDiceLogger || console).error("Error inyectando popup directo", err);
    }
};

globalThis.notDiceHandleAttackSocket = notDiceHandleAttackSocket;

Hooks.once("ready", () => {
    if (!globalThis._notDiceSocketReady) {
        globalThis._notDiceSocketReady = true;
        game.socket.on("module.not-dice", notDiceHandleAttackSocket);
    }
    (globalThis.notDiceLogger || console).info("Module Ready");

    let notDiceEvaluateDamageRoll;

    // --- D20Roll (Attack) Patching ---
    const D20Roll = CONFIG.Dice.D20Roll;
    if (D20Roll) {
        const originalBuildConfigure = D20Roll.buildConfigure;
        const originalBuildEvaluate = D20Roll.buildEvaluate;

        D20Roll.buildConfigure = async function (config, dialog, message) {
            (globalThis.notDiceLogger || console).debug("D20 buildConfigure intercepted", config);

            if (config.isNickAttack) {
                (globalThis.notDiceLogger || console).debug(">>> ATAQUE MELLAR DETECTADO <<<");
                const actor = config.subject?.actor;
                const hasTwoWeaponStyle = actor?.items?.some(i =>
                    i.system?.identifier === "two-weapon-fighting" ||
                    i.name === "Two-Weapon Fighting" ||
                    (i.name.toLowerCase().includes("combate con dos armas") && i.type === "feat")
                );

                if (hasTwoWeaponStyle) {
                    (globalThis.notDiceLogger || console).debug("Estilo de Combate Two-Weapon Fighting: DETECTADO");
                } else {
                    (globalThis.notDiceLogger || console).debug("Estilo de Combate Two-Weapon Fighting: NO DETECTADO");
                }
            }

            const isAttack = config.subject &&
                (config.subject.type === "attack" ||
                    config.subject.constructor.name === "AttackActivity");

            if (isAttack) {
                (globalThis.notDiceLogger || console).debug("Skipping system dialog and chat message for Attack.");
                dialog = foundry.utils.mergeObject(dialog ?? {}, { configure: false });
                if (message) message.create = false;
            }
            return originalBuildConfigure.call(this, config, dialog, message);
        };

        const notDicePromptVersatile = (item, activity = null) => {
            return new Promise(resolve => {
                if (!item || !item.system?.properties?.has?.("ver")) {
                    resolve("1h");
                    return;
                }

                // Resolver la actividad por defecto si no es provista
                const act = activity || item.system.activities?.find(a => a.type === "attack" || a.type === "damage") || item.system.activities?.first();
                const firstPart = act?.damage?.parts?.[0];

                const baseFormula = firstPart?.formula ||
                    (firstPart?.number && firstPart?.denomination ? `${firstPart.number}d${firstPart.denomination}` : "") ||
                    item.system.damage?.parts?.[0]?.[0] ||
                    "1d8";
                const baseDie = baseFormula.match(/\d+d\d+/)?.[0] || "1d8";

                // Buscar el dado versátil nativo del item, si no, aplicar la escala de dados clásica
                let versatileDie = null;
                const itemVersatile = item.system.damage?.versatile;
                if (typeof itemVersatile === "string" && itemVersatile.trim()) {
                    const match = itemVersatile.match(/\d+d\d+/);
                    if (match) versatileDie = match[0];
                }
                if (!versatileDie) {
                    versatileDie = (baseDie.includes("d6") ? baseDie.replace("d6", "d8") :
                        (baseDie.includes("d8") ? baseDie.replace("d8", "d10") :
                            (baseDie.includes("d10") ? baseDie.replace("d10", "d12") : baseDie)));
                }

                const DialogV2 = foundry?.applications?.api?.DialogV2;
                const dialogContent = `
                    <div style="text-align:center; padding:10px 5px; font-family:inherit;">
                        <h3 style="margin: 0 0 15px 0; font-size:1.15em; border-bottom:1px solid rgba(128,128,128,0.2); padding-bottom:8px; color:inherit; font-weight:bold; letter-spacing:0.5px;">Elige Empuñadura para ${item.name}</h3>
                        <div style="display:flex; justify-content:center; gap:20px; padding: 5px 0;">
                            <button class="not-dice-versatile-select-btn" data-hands="1h" style="width:130px; height:150px; border:2px solid var(--color-border-light-2, #aaa); border-radius:10px; cursor:pointer; background-image: url('/modules/not-dice/icons/1mano.png'); background-size:cover; background-position:center; position:relative; overflow:hidden; transition: transform 0.2s, border-color 0.2s, box-shadow 0.2s; box-shadow: 0 4px 8px rgba(0,0,0,0.2); padding:0; outline: none;">
                                <div style="position:absolute; bottom:0; left:0; right:0; background:rgba(0,0,0,0.75); color:#fff; padding:8px 4px; font-weight:bold; font-size:0.95em; line-height:1.2; text-shadow:1px 1px 2px #000; border-top:1px solid rgba(255,255,255,0.15);">
                                    1 Mano<br/><span style="font-size:0.85em; font-weight:bold; color:#ffca28;">(${baseDie})</span>
                                </div>
                            </button>
                            <button class="not-dice-versatile-select-btn" data-hands="2h" style="width:130px; height:150px; border:2px solid var(--color-border-light-2, #aaa); border-radius:10px; cursor:pointer; background-image: url('/modules/not-dice/icons/2manos.png'); background-size:cover; background-position:center; position:relative; overflow:hidden; transition: transform 0.2s, border-color 0.2s, box-shadow 0.2s; box-shadow: 0 4px 8px rgba(0,0,0,0.2); padding:0; outline: none;">
                                <div style="position:absolute; bottom:0; left:0; right:0; background:rgba(0,0,0,0.75); color:#fff; padding:8px 4px; font-weight:bold; font-size:0.95em; line-height:1.2; text-shadow:1px 1px 2px #000; border-top:1px solid rgba(255,255,255,0.15);">
                                    2 Manos<br/><span style="font-size:0.85em; font-weight:bold; color:#ffca28;">(${versatileDie})</span>
                                </div>
                            </button>
                        </div>
                    </div>
                    <style>
                        .not-dice-versatile-select-btn:hover {
                            transform: scale(1.05);
                            border-color: #ffca28 !important;
                            box-shadow: 0 6px 12px rgba(255, 202, 40, 0.35) !important;
                        }
                        /* Ocultar botones de footer de DialogV2 */
                        .dialog-buttons, nav.dialog-buttons, footer.dialog-buttons {
                            display: none !important;
                        }
                    </style>
                `;

                let dialogApp;
                let choiceMade = false;
                const bindEvents = (htmlElement) => {
                    htmlElement.querySelectorAll(".not-dice-versatile-select-btn").forEach(btn => {
                        btn.addEventListener("click", (ev) => {
                            ev.preventDefault();
                            const choice = btn.dataset.hands;
                            choiceMade = true;
                            resolve(choice);
                            if (dialogApp && typeof dialogApp.close === "function") {
                                dialogApp.close();
                            }
                        });
                    });
                };

                if (DialogV2) {
                    dialogApp = new DialogV2({
                        window: { title: "Arma Versátil" },
                        content: dialogContent,
                        position: { width: 340 },
                        buttons: [
                            { action: "cancel", label: "Cancelar" }
                        ]
                    });
                    dialogApp.addEventListener("close", () => {
                        if (!choiceMade) resolve(null);
                    }, { once: true });
                    dialogApp.render(true).then(() => {
                        bindEvents(dialogApp.element);
                    });
                } else {
                    dialogApp = new Dialog({
                        title: "Arma Versátil",
                        content: dialogContent,
                        buttons: {},
                        render: (html) => {
                            const root = html[0] || html;
                            bindEvents(root);
                        },
                        close: () => {
                            if (!choiceMade) resolve(null);
                        }
                    }, { width: 340 });
                    dialogApp.render(true);
                }
            });
        };

        /**
         * Detecta todos los tokens activos que comparten celda o se solapan con un token dado.
         */
        const notDiceGetOverlappingTokens = (targetToken) => {
            if (!targetToken || !canvas?.tokens?.placeables) return [];

            const tDoc = targetToken.document;
            const tX = tDoc.x;
            const tY = tDoc.y;
            const gridSize = canvas.grid?.size || 100;
            const tW = targetToken.w || (tDoc.width * gridSize);
            const tH = targetToken.h || (tDoc.height * gridSize);
            const tCenter = targetToken.center || { x: tX + tW / 2, y: tY + tH / 2 };

            const overlapping = canvas.tokens.placeables.filter(other => {
                if (!other?.actor || other.id === targetToken.id) return false;
                if (other.document?.hidden) return false;

                const oDoc = other.document;
                const oX = oDoc.x;
                const oY = oDoc.y;
                const oW = other.w || (oDoc.width * gridSize);
                const oH = other.h || (oDoc.height * gridSize);
                const oCenter = other.center || { x: oX + oW / 2, y: oY + oH / 2 };

                // 1. Mismas coordenadas directas
                if (oX === tX && oY === tY) return true;

                // 2. Misma celda de rejilla
                if (canvas.grid) {
                    try {
                        const [tRow, tCol] = canvas.grid.grid?.getGridPositionFromPixels ? canvas.grid.grid.getGridPositionFromPixels(tCenter.x, tCenter.y) : [null, null];
                        const [oRow, oCol] = canvas.grid.grid?.getGridPositionFromPixels ? canvas.grid.grid.getGridPositionFromPixels(oCenter.x, oCenter.y) : [null, null];
                        if (tRow !== null && tRow === oRow && tCol === oCol) return true;
                    } catch (_) {}
                }

                // 3. Superposición de cajas delimitadoras
                const intersects = (tX < oX + oW) && (tX + tW > oX) && (tY < oY + oH) && (tY + tH > oY);
                return intersects;
            });

            if (overlapping.length > 0) {
                return [targetToken, ...overlapping];
            }
            return [];
        };

        /**
         * Muestra un diálogo interactivo para elegir a cuál de los tokens superpuestos en la misma celda se desea atacar.
         */
        const notDicePromptSelectSharedCellTarget = (targetTokens, itemName = "Ataque") => {
            return new Promise((resolve) => {
                const DialogV2 = foundry?.applications?.api?.DialogV2;
                
                const tokenCardsHtml = targetTokens.map((tok) => {
                    const disp = tok.document?.disposition;
                    let dispLabel = "Amistoso (Aliado)";
                    let dispColor = "#22c55e";
                    let dispBg = "rgba(34, 197, 94, 0.12)";
                    let dispBorder = "rgba(34, 197, 94, 0.4)";

                    if (disp === (CONST.TOKEN_DISPOSITIONS?.NEUTRAL ?? 0)) {
                        dispLabel = "Neutral";
                        dispColor = "#f59e0b";
                        dispBg = "rgba(245, 158, 11, 0.12)";
                        dispBorder = "rgba(245, 158, 11, 0.4)";
                    } else if (disp === (CONST.TOKEN_DISPOSITIONS?.HOSTILE ?? -1)) {
                        dispLabel = "Hostil (Enemigo)";
                        dispColor = "#ef4444";
                        dispBg = "rgba(239, 68, 68, 0.12)";
                        dispBorder = "rgba(239, 68, 68, 0.4)";
                    }

                    const img = tok.document?.texture?.src || tok.actor?.img || "icons/svg/mystery-man.svg";
                    const name = tok.name || tok.actor?.name || "Objetivo";

                    return `
                        <div class="not-dice-shared-cell-card" data-token-id="${tok.id}" style="cursor:pointer; border:2px solid ${dispBorder}; background:${dispBg}; border-radius:10px; padding:10px 8px; display:flex; flex-direction:column; align-items:center; gap:6px; transition: all 0.2s ease; box-shadow: 0 3px 8px rgba(0,0,0,0.15);">
                            <img src="${img}" style="width:58px; height:58px; border-radius:50%; border:2px solid ${dispColor}; object-fit:cover; box-shadow: 0 0 8px ${dispBorder};">
                            <span style="font-weight:800; font-size:0.95em; color:${dispColor}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%;" title="${name}">${name}</span>
                            <span style="font-size:0.75em; background:${dispBg}; color:${dispColor}; font-weight:bold; padding:2px 8px; border-radius:10px; border:1px solid ${dispBorder};">${dispLabel}</span>
                            <button type="button" class="not-dice-btn-select-target" data-token-id="${tok.id}" style="margin-top:4px; background:${dispColor}; color:#fff; border:none; border-radius:6px; padding:6px 8px; font-weight:bold; font-size:0.82em; width:100%; cursor:pointer;">
                                <i class="fas fa-crosshairs"></i> Atacar a ${name}
                            </button>
                        </div>
                    `;
                }).join("");

                const dialogContent = `
                    <div style="font-family:inherit; padding:4px; display:flex; flex-direction:column; gap:12px; text-align:center;">
                        <div style="background: rgba(245, 158, 11, 0.15); border: 1px solid rgba(245, 158, 11, 0.45); color: #f59e0b; padding: 8px 12px; border-radius: 8px; font-weight: bold; font-size: 0.92em; display: flex; align-items: center; justify-content: center; gap: 8px;">
                            <i class="fas fa-layer-group" style="font-size:1.2em;"></i>
                            <span>¡Varios personajes comparten la misma posición!</span>
                        </div>
                        <p style="margin:0; font-size:0.9em; opacity:0.9; line-height:1.35;">
                            Elige a cuál de ellos deseas atacar con <strong>${itemName}</strong>:
                        </p>
                        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap:10px; margin-top:2px;">
                            ${tokenCardsHtml}
                        </div>
                    </div>
                `;

                let choiceMade = false;
                let app = null;

                const bindEvents = (element) => {
                    const cards = element.querySelectorAll(".not-dice-shared-cell-card");
                    const buttons = element.querySelectorAll(".not-dice-btn-select-target");

                    const pickToken = (tokenId) => {
                        if (choiceMade) return;
                        choiceMade = true;
                        const selectedToken = targetTokens.find(t => t.id === tokenId) || null;
                        resolve(selectedToken);
                        if (app && typeof app.close === "function") app.close();
                    };

                    cards.forEach(c => {
                        c.addEventListener("click", () => pickToken(c.dataset.tokenId));
                    });
                    buttons.forEach(b => {
                        b.addEventListener("click", (e) => {
                            e.stopPropagation();
                            pickToken(b.dataset.tokenId);
                        });
                    });
                };

                if (DialogV2) {
                    app = new DialogV2({
                        window: { title: "Seleccionar Objetivo de Ataque" },
                        content: dialogContent,
                        position: { width: Math.min(520, Math.max(340, targetTokens.length * 150)) },
                        buttons: [
                            { action: "cancel", icon: "fa-solid fa-xmark", label: "Cancelar Ataque" }
                        ],
                        submit: (result) => {
                            if (!choiceMade) resolve(null);
                        }
                    });
                    app.addEventListener("close", () => {
                        if (!choiceMade) resolve(null);
                    }, { once: true });
                    app.render(true).then(() => bindEvents(app.element));
                } else {
                    app = new Dialog({
                        title: "Seleccionar Objetivo de Ataque",
                        content: dialogContent,
                        render: (html) => bindEvents(html[0] || html),
                        buttons: {
                            cancel: {
                                icon: '<i class="fas fa-times"></i>',
                                label: "Cancelar Ataque",
                                callback: () => { if (!choiceMade) resolve(null); }
                            }
                        },
                        close: () => { if (!choiceMade) resolve(null); }
                    }, { width: Math.min(520, Math.max(340, targetTokens.length * 150)) });
                    app.render(true);
                }
            });
        };

        D20Roll.buildEvaluate = async function (rolls, rollConfig, messageConfig) {
            (globalThis.notDiceLogger || console).debug("D20 buildEvaluate intercepted", rolls);
            const isAttack = notDiceIsAttack(rollConfig.subject);

            if (isAttack) {
                // Cooldown logic
                let skipCooldown = false;
                if (game.user.isGM) {
                    try {
                        if (game.settings?.settings?.has?.("not-dice.ignoreAttackDelayForGM")) {
                            skipCooldown = !!game.settings.get("not-dice", "ignoreAttackDelayForGM");
                        } else {
                            skipCooldown = true;
                        }
                    } catch (_) {
                        skipCooldown = true;
                    }
                }

                if (!skipCooldown) {
                    const now = Date.now();
                    globalThis._notDiceAttackCooldown = globalThis._notDiceAttackCooldown || { lastAttackTime: 0, attackCount: 0, timeoutId: null };
                    const cd = globalThis._notDiceAttackCooldown;

                    if (now - cd.lastAttackTime > 10000) {
                        cd.attackCount = 0;
                    }

                    let requiredWait = 0;
                    if (cd.attackCount === 1) requiredWait = 3000;
                    else if (cd.attackCount === 2) requiredWait = 5000;
                    else if (cd.attackCount >= 3) requiredWait = 10000;

                    if (cd.attackCount > 0 && now - cd.lastAttackTime < requiredWait) {
                        const remaining = Math.ceil((requiredWait - (now - cd.lastAttackTime)) / 1000);
                        ui.notifications.warn(`Not Dice | ¡Demasiado rápido! Debes esperar ${remaining} segundo(s) antes de volver a atacar.`);
                        return [];
                    }

                    cd.lastAttackTime = now;
                    cd.attackCount++;

                    if (cd.timeoutId) clearTimeout(cd.timeoutId);
                    cd.timeoutId = setTimeout(() => {
                        cd.attackCount = 0;
                    }, 10000);
                }

                const targets = game.user.targets;
                if (!targets || targets.size === 0) {
                    ui.notifications?.warn("Not Dice | Debes seleccionar al menos un objetivo para atacar.");
                    return [];
                }

                // Si ataca a un solo objetivo, verificar si comparte celda con otros actores
                let enableSharedPrompt = true;
                try {
                    if (typeof game !== "undefined" && game.settings?.settings?.has?.("not-dice.enableSharedCellTargetPrompt")) {
                        enableSharedPrompt = !!game.settings.get("not-dice", "enableSharedCellTargetPrompt");
                    }
                } catch (_) {}

                if (enableSharedPrompt && targets.size === 1) {
                    const primaryTarget = Array.from(targets)[0];
                    const overlapping = notDiceGetOverlappingTokens(primaryTarget);
                    if (overlapping.length > 1) {
                        const item = rollConfig.subject?.item || rollConfig.subject;
                        const chosenToken = await notDicePromptSelectSharedCellTarget(overlapping, item?.name || "Ataque");
                        if (!chosenToken) {
                            (globalThis.notDiceLogger || console).info("Ataque cancelado durante la selección de objetivo en celda compartida.");
                            return [];
                        }
                        if (chosenToken.id !== primaryTarget.id) {
                            if (game.user.targets && typeof game.user.targets.clear === "function") {
                                game.user.targets.clear();
                                if (typeof chosenToken.setTarget === "function") {
                                    chosenToken.setTarget(true, { releaseOthers: true });
                                }
                            }
                            (globalThis.notDiceLogger || console).info(`Objetivo de ataque cambiado a: ${chosenToken.name}`);
                        }
                    }
                }
            }

            // Player branch: solo empaqueta y envía al GM
            if (isAttack && !game.user.isGM) {
                const item = rollConfig.subject?.item || rollConfig.subject;
                if (item?.system?.properties?.has?.("ver")) {
                    const choice = await notDicePromptVersatile(item, rollConfig.subject);
                    if (!choice) {
                        (globalThis.notDiceLogger || console).info("Versatile weapon dialog cancelled. Aborting player attack.");
                        return [];
                    }
                    rollConfig.options = rollConfig.options || {};
                    rollConfig.options.notDiceVersatile = choice;
                }
                return notDiceHandlePlayerAttack(rolls, rollConfig);
            }

            if (isAttack) {
                (globalThis.notDiceLogger || console).debug("Auto-resolving Attack Roll (Silent).");
                const item = rollConfig.subject?.item || rollConfig.subject;
                let versatileChoice = null;
                if (item?.system?.properties?.has?.("ver")) {
                    versatileChoice = await notDicePromptVersatile(item, rollConfig.subject);
                    if (!versatileChoice) {
                        (globalThis.notDiceLogger || console).info("Versatile weapon dialog cancelled. Aborting GM attack.");
                        return [];
                    }
                    rollConfig.options = rollConfig.options || {};
                    rollConfig.options.notDiceVersatile = versatileChoice;
                }

                for (const roll of rolls) {
                    let d20 = roll.terms?.find(t => (t instanceof foundry.dice.terms.Die) && (t.faces === 20));
                    if (!d20) {
                        d20 = new foundry.dice.terms.Die({ faces: 20, number: 1 });
                        d20.results = [{ result: 20, active: true, isCriticalSuccess: false, isFumble: false }];
                        d20._evaluated = true;
                        roll.terms = [d20];
                    } else {
                        d20._evaluated = true;
                        if (!Array.isArray(d20.results) || d20.results.length === 0) {
                            d20.results = [{ result: 20, active: true, isCriticalSuccess: false, isFumble: false }];
                        } else {
                            d20.results.forEach(r => {
                                if (r) {
                                    r.active = true;
                                    if (r.isCriticalSuccess === undefined) r.isCriticalSuccess = false;
                                    if (r.isFumble === undefined) r.isFumble = false;
                                }
                            });
                        }
                    }
                    roll._total = roll._total || 20;
                    roll._evaluated = true;

                    // Solo el GM debe disparar el daño automático y mostrar popup.
                    if (game.user.isGM) {
                        setTimeout(() => {
                            if (rollConfig.subject) {
                                const activity = rollConfig.subject;
                                const actItem = activity?.item || (activity?.documentName === "Item" ? activity : null);
                                const actDamageParts = activity?.damage?.parts || [];
                                const baseTypes = actItem?.system?.damage?.base?.types || [];
                                const hasDamageFormula = actDamageParts.length > 0 || (baseTypes.length > 0 && !!actItem?.system?.damage?.base?.number);
                                const isCleave = rollConfig.isCleaveAttack || rollConfig.options?.isCleaveAttack || rollConfig.event?.isCleaveAttack || false;

                                if (hasDamageFormula && typeof activity.rollDamage === "function") {
                                    (globalThis.notDiceLogger || console).debug("Triggering Auto-Damage Roll (GM)");
                                    activity.rollDamage({
                                        event: rollConfig.event,
                                        options: {
                                            notDiceAutoTriggered: true,
                                            isCleaveAttack: isCleave,
                                            notDiceVersatile: versatileChoice,
                                            consume: false
                                        },
                                        isNickAttack: rollConfig.isNickAttack || rollConfig.options?.isNickAttack || rollConfig.event?.isNickAttack || false,
                                        isCleaveAttack: isCleave,
                                        consume: false
                                    });
                                } else if (typeof notDiceEvaluateDamageRoll === "function") {
                                    (globalThis.notDiceLogger || console).debug("Ataque sin daño directo (solo efectos o sin fórmula). Abriendo resolución directamente.");
                                    notDiceEvaluateDamageRoll([], {
                                        subject: activity,
                                        options: {
                                            notDiceAutoTriggered: true,
                                            isCleaveAttack: isCleave,
                                            notDiceVersatile: versatileChoice,
                                            consume: false
                                        },
                                        isNickAttack: rollConfig.isNickAttack || rollConfig.options?.isNickAttack || rollConfig.event?.isNickAttack || false,
                                        isCleaveAttack: isCleave,
                                        event: rollConfig.event
                                    }, {});
                                }
                            }
                        }, 250);
                    }
                }
                return rolls;
            }
            return originalBuildEvaluate.apply(this, arguments);
        };
    }

    // --- DamageRoll Patching ---
    const DamageRoll = CONFIG.Dice.DamageRoll;
    if (DamageRoll) {
        const originalDamageBuildConfigure = DamageRoll.buildConfigure;
        const originalDamageBuildEvaluate = DamageRoll.buildEvaluate;

        /**
         * Intercepta la evaluación y resolución del daño de dnd5e (DamageRoll.buildEvaluate)
         * para inyectar y pintar el panel unificado de resolución de daño en el cliente del GM,
         * evaluando ventajas, aplicando modificadores, maestracías, dotes y reduciendo daño.
         * @param {DamageRoll[]} rolls - Las instancias de Roll de daño creadas por dnd5e.
         * @param {object} rollConfig - Configuración del lanzamiento.
         * @param {object} messageConfig - Configuración del mensaje de chat final.
         * @returns {Promise<DamageRoll[]>} Las tiradas modificadas y evaluadas de forma final.
         */
        notDiceEvaluateDamageRoll = async (rolls, rollConfig, messageConfig) => {
            (globalThis.notDiceLogger || console).debug("Damage buildEvaluate intercepted", rolls);
            if (rollConfig) {
                rollConfig.consume = false;
                if (rollConfig.options) rollConfig.options.consume = false;
            }

            const doubleDice = (formula) => {
                return formula.replace(/(\d+)d(\d+)/g, (match, num, sides) => {
                    return `${parseInt(num) * 2}d${sides}`;
                });
            };

            const isSpellCrit = !!(rollConfig.isCritical || rollConfig.options?.isCritical || rollConfig.event?.isCritical);
            let isAttackCrit = false;

            const passedMultipliers = rollConfig?.notDiceMultipliers || rollConfig?.options?.notDiceMultipliers || rollConfig?.event?.notDiceMultipliers || {};
            const forcedParts = Array.isArray(rollConfig?.options?.notDicePreCalculatedParts) ? rollConfig.options.notDicePreCalculatedParts : [];
            const hasForcedParts = forcedParts.length > 0;

            if (hasForcedParts) {
                const rebuiltRolls = [];
                for (const part of forcedParts) {
                    const partFormula = String(part?.formula || "0").trim() || "0";
                    const partType = String(part?.type || "").trim().toLowerCase();
                    const rebuilt = new DamageRoll(partFormula);
                    rebuilt.options = rebuilt.options || {};
                    if (partType) rebuilt.options.type = partType;
                    rebuiltRolls.push(rebuilt);
                }
                rolls = rebuiltRolls;
            }

            // --- Nick Attack Logic ---
            const isNickAttack = rollConfig.isNickAttack || rollConfig.options?.isNickAttack || rollConfig.event?.isNickAttack || false;
            const actor = rollConfig.subject?.actor || rollConfig.subject?.item?.actor;
            const hasTwoWeaponStyle = actor?.items?.some(i =>
                i.system?.identifier === "two-weapon-fighting" ||
                i.name === "Two-Weapon Fighting" ||
                (i.name.toLowerCase().includes("combate con dos armas") && i.type === "feat")
            );
            const isOffhandWithoutStyle = isNickAttack && !hasTwoWeaponStyle;
            if (isOffhandWithoutStyle) (globalThis.notDiceLogger || console).debug("Offhand Attack without Style - Removing Ability Mod from formula.");

            const isCleaveAttack = rollConfig.isCleaveAttack || rollConfig.options?.isCleaveAttack || rollConfig.event?.isCleaveAttack || false;
            if (isCleaveAttack) (globalThis.notDiceLogger || console).debug("Cleave Attack - Removing positive Ability Mod from formula.");

            const hasDivineFavor = !hasForcedParts && actor?.effects?.some(e => {
                const name = (e.name || "").toLowerCase();
                return name.includes("divine favor") || name.includes("favor divino");
            });

            if (hasDivineFavor) {
                const divineFavorRoll = new DamageRoll("1d4", {}, { type: "radiant" });
                divineFavorRoll.options = divineFavorRoll.options || {};
                divineFavorRoll.options.type = "radiant";
                divineFavorRoll.options.notDiceLabel = "Favor Divino";
                rolls.push(divineFavorRoll);
            }

            // --- Detect Hunter's Mark / Marca del Cazador on targets ---
            const attackerUuid = actor?.uuid;
            const injectedTargetIds = rollConfig?.event?.targetIds;
            const huntersMarkTargets = Array.isArray(injectedTargetIds) && injectedTargetIds.length > 0
                ? injectedTargetIds.map(id => canvas.tokens.get(id)).filter(Boolean)
                : Array.from(game.user.targets ?? []);
            
            const getTargetEffects = (tok) => {
                const act = tok?.actor || tok;
                if (!act) return [];
                return typeof globalThis.notDiceGetActorEffects === "function"
                    ? globalThis.notDiceGetActorEffects(act)
                    : Array.from(act.effects || []);
            };

            const hasHuntersMark = !hasForcedParts && attackerUuid && huntersMarkTargets.some(t =>
                getTargetEffects(t).some(e => {
                    const eName = (e.name || "").toLowerCase();
                    return (eName.includes("hunter's mark") || eName.includes("marca del cazador"))
                        && (e.origin || "").includes(attackerUuid);
                })
            );

            if (hasHuntersMark) {
                (globalThis.notDiceLogger || console).debug("Hunter's Mark detectada en objetivo — añadiendo 1d6 force");
                const huntersMarkRoll = new DamageRoll("1d6", {}, { type: "force" });
                huntersMarkRoll.options = huntersMarkRoll.options || {};
                huntersMarkRoll.options.type = "force";
                huntersMarkRoll.options.notDiceLabel = "Marca del Cazador";
                rolls.push(huntersMarkRoll);
            }

            // --- Detect Hex / Maleficio on targets ---
            const hasHex = !hasForcedParts && attackerUuid && huntersMarkTargets.some(t =>
                getTargetEffects(t).some(e => {
                    const eName = (e.name || "").toLowerCase();
                    return (eName.includes("hex") || eName.includes("maleficio") || eName.includes("maldición") || eName.includes("maldicion"))
                        && (e.origin || "").includes(attackerUuid);
                })
            );

            if (hasHex) {
                (globalThis.notDiceLogger || console).debug("Hex detectado en objetivo — añadiendo 1d6 necrotic");
                const hexRoll = new DamageRoll("1d6", {}, { type: "necrotic" });
                hexRoll.options = hexRoll.options || {};
                hexRoll.options.type = "necrotic";
                hexRoll.options.notDiceLabel = "Hex";
                rolls.push(hexRoll);
            }

            const subject = rollConfig.subject;
            const item = subject?.item || (subject?.documentName === "Item" ? subject : null) || rollConfig.item || null;
            const activity = (subject && subject !== item) ? subject : (item?.system?.activities?.find(a => a.type === "attack" || a.type === "damage") || null);
            const enableAttackEffects = (!game.settings?.settings?.has?.("not-dice.enableAttackEffects") || game.settings.get("not-dice", "enableAttackEffects"));
            const attackEffects = (enableAttackEffects && typeof notDiceGetActivityEffects === "function") ? notDiceGetActivityEffects(activity, item) : [];

            // --- Habilidades Especiales (Maestro en Armas Pesadas, etc.) ---
            if (globalThis.notDiceEspeciales) {
                globalThis.notDiceEspeciales.applyGreatWeaponMaster(rolls, actor, item, rollConfig, hasForcedParts);
            }

            // --- Detect Mastery ---
            const activeMastery = globalThis.notDiceMasteries?.getActiveMastery(item, item?.actor || actor) || null;

            // --- Detect Guiding Bolt / Saeta Guía ---
            let isGuidingBolt = false;
            if (item) {
                const spellName = (item.name || "").toLowerCase();
                if (spellName.includes("guiding bolt") || spellName.includes("saeta guía") || spellName.includes("saeta guia")) {
                    isGuidingBolt = true;
                }
            }

            // Function to calculate versatile damage scaling
            const scaleVersatile = (formula) => {
                const itemVersatile = item?.system?.damage?.versatile;
                if (typeof itemVersatile === "string" && itemVersatile.trim()) {
                    const vDie = itemVersatile.match(/\d+d\d+/)?.[0];
                    if (vDie) {
                        const baseDie = formula.match(/\d+d\d+/)?.[0];
                        if (baseDie) {
                            return formula.replace(baseDie, vDie);
                        }
                    }
                }
                if (formula.includes("d6")) return formula.replace("d6", "d8");
                if (formula.includes("d8")) return formula.replace("d8", "d10");
                if (formula.includes("d10")) return formula.replace("d10", "d12");
                return null;
            };

            // --- Process All Rolls ---
            const damageParts = [];
            const allDamageTypes = new Set();
            const activityDamageParts = rollConfig?.subject?.damage?.parts || [];
            const baseWeaponPartsCount = item ? notDiceExtractDamageRows(item).length : 1;

            for (let i = 0; i < rolls.length; i++) {
                const roll = rolls[i];
                const forcedPart = hasForcedParts ? forcedParts[i] : null;
                let originalFormula = forcedPart?.formula ? String(forcedPart.formula) : roll.formula;

                if (isOffhandWithoutStyle || isCleaveAttack) {
                    const abilityId = item?.abilityMod || item?.system?.ability || (item?.system?.properties?.has("fin") ? (actor?.system?.abilities?.dex?.mod > actor?.system?.abilities?.str?.mod ? "dex" : "str") : "str");
                    const mod = actor?.system?.abilities?.[abilityId]?.mod ?? 0;
                    const negativeMod = mod < 0 ? mod : 0;
                    originalFormula = notDiceExtractDiceOnly(item, originalFormula, negativeMod);
                    (globalThis.notDiceLogger || console).debug("Formula limpiada para Nick/Cleave:", originalFormula);
                }

                let versatileFormula = null;
                if (item?.system?.properties?.has("ver")) {
                    versatileFormula = scaleVersatile(originalFormula);
                }

                if (i === 0 && item?.system?.properties?.has("ver") && (rollConfig.options?.notDiceVersatile === "2h" || rollConfig.notDiceVersatile === "2h")) {
                    if (versatileFormula) {
                        originalFormula = versatileFormula;
                    }
                }

                const damageTypeKey = forcedPart?.type || roll.options.type;
                const partConfig = activityDamageParts[i];
                let availableTypes = [];
                if (Array.isArray(forcedPart?.availableTypes) && forcedPart.availableTypes.length > 0) {
                    availableTypes = Array.from(new Set(forcedPart.availableTypes.map(t => String(t || "").trim().toLowerCase()).filter(Boolean)));
                } else {
                    availableTypes = partConfig?.types ? Array.from(partConfig.types) : [];
                }

                if (damageTypeKey) {
                    if (!availableTypes.includes(damageTypeKey)) availableTypes.push(damageTypeKey);
                    allDamageTypes.add(damageTypeKey);
                }
                if (availableTypes.length > 0) {
                    availableTypes.forEach(t => allDamageTypes.add(t));
                }

                const damageConfig = damageTypeKey ? CONFIG.DND5E.damageTypes[damageTypeKey] : null;
                let damageTypeLabel = damageConfig?.label || damageTypeKey || "None";
                const customLabel = roll.options?.notDiceLabel;
                if (customLabel) damageTypeLabel = `${customLabel} (${damageTypeLabel})`;

                if (damageConfig?.icon) {
                    damageTypeLabel = `<img src="${damageConfig.icon}" style="width: 16px; height: 16px; vertical-align: text-bottom; margin-right: 4px; border: none; filter: drop-shadow(0px 1px 1px rgba(0,0,0,0.3));" /> ${damageTypeLabel}`;
                }

                damageParts.push({
                    index: i,
                    roll: roll,
                    formula: originalFormula,
                    versatileFormula: versatileFormula,
                    label: damageTypeLabel,
                    type: damageTypeKey,
                    availableTypes: availableTypes,
                    isOffhandWithoutStyle: isOffhandWithoutStyle,
                    isCritical: isSpellCrit || isAttackCrit,
                    weaponDamage: hasForcedParts && forcedPart?.weaponDamage !== undefined ? forcedPart.weaponDamage : (i < baseWeaponPartsCount)
                });
            }

            const multiplierOptions = globalThis.notDiceConstants.multiplierOptions;

            // Helper to resolve targets
            const resolveTargets = () => {
                const inyectedIds = rollConfig?.event?.targetIds;
                if (inyectedIds && Array.isArray(inyectedIds) && inyectedIds.length > 0) {
                    const mappedTokens = inyectedIds.map(id => canvas.tokens.get(id)).filter(Boolean);
                    if (mappedTokens.length > 0) return mappedTokens;
                }
                return Array.from(game.user.targets ?? []);
            };

            const targets = resolveTargets();
            const isAttackRollContext = rollConfig.subject?.type === "attack";
            const isSimultaneousRollDisabled = !game.settings.get("not-dice", "enableSimultaneousRoll");
            let attackBonusForMinDie = null;
            if (isAttackRollContext && isSimultaneousRollDisabled) {
                const rawToHit = String(item?.labels?.toHit ?? "").replace(/\s+/g, "");
                const parsedToHit = Number.parseInt(rawToHit, 10);
                if (!Number.isNaN(parsedToHit)) {
                    attackBonusForMinDie = parsedToHit;
                }
            }
            const attackerActor = item?.actor || actor;
            const attackerName = attackerActor?.name || "";
            const attackerToken = canvas?.tokens?.controlled?.find(t => t.actor?.id === attackerActor?.id)
                || canvas?.tokens?.placeables?.find(t => t.actor?.id === attackerActor?.id)
                || (attackerActor?.token ? attackerActor.token.object : null)
                || null;
            const targetEffectiveAcMap = new Map();
            let targetHtml = "";

            if (targets.length > 0) {
                targetHtml += `<h3 style="border-bottom: 1px solid var(--color-border-light-2, #ccc); padding-bottom: 4px; margin-bottom: 10px; font-size: 1.1em; color: inherit; opacity: 0.9;">Objetivos (${targets.length}):</h3>`;
                targetHtml += `<div style="display: flex; flex-direction: column; gap: 8px;">`;
                for (const t of targets) {
                    const traits = t.actor?.system?.traits;
                    if (!traits) continue;

                    let isResistant = false;
                    let isImmune = false;
                    let isVulnerable = false;

                    for (const dt of allDamageTypes) {
                        if (traits.dr?.value?.has(dt)) isResistant = true;
                        if (traits.di?.value?.has(dt)) isImmune = true;
                        if (traits.dv?.value?.has(dt)) isVulnerable = true;
                    }

                    const getLabels = (set) => {
                        if (!set) return "";
                        return Array.from(set).map(k => CONFIG.DND5E.damageTypes[k]?.label || k).join(", ");
                    };

                    const dr = getLabels(traits.dr?.value);
                    const di = getLabels(traits.di?.value);
                    const dv = getLabels(traits.dv?.value);
                    const rawAc = t.actor?.system?.attributes?.ac?.value;
                    const baseAc = typeof rawAc === "number" ? rawAc : (Number(rawAc) || undefined);
                    const coverInfo = (isAttackRollContext && typeof notDiceGetLevelsAutoCoverBonus === "function")
                        ? notDiceGetLevelsAutoCoverBonus(attackerToken, t)
                        : null;
                    const acBonusFromCover = (coverInfo && !coverInfo.alreadyApplied) ? (coverInfo.acBonus || 0) : 0;
                    const ac = baseAc !== undefined ? baseAc + acBonusFromCover : undefined;
                    if (ac !== undefined) targetEffectiveAcMap.set(t.id, ac);
                    const acTitle = (coverInfo && coverInfo.acBonus > 0)
                        ? (coverInfo.alreadyApplied
                            ? `Clase de Armadura (incluye +${coverInfo.acBonus} por ${coverInfo.shortLabel})`
                            : `Clase de Armadura: ${baseAc} base + ${coverInfo.acBonus} (${coverInfo.shortLabel})`)
                        : "Clase de Armadura";
                    let minDieBadgeHtml = "";
                    if (ac !== undefined && Number.isFinite(ac) && attackBonusForMinDie !== null) {
                        const rawMinDie = ac - attackBonusForMinDie + 1;
                        const clampedMinDie = Math.min(20, Math.max(2, rawMinDie));
                        const minDieLabel = rawMinDie > 20 ? "20 (Crít.)" : `${clampedMinDie}`;
                        const bonusSign = attackBonusForMinDie >= 0 ? "+" : "";
                        minDieBadgeHtml = `<span style="font-size:0.9em; font-weight:bold; background:rgba(26,115,232,0.15); color:#4fc3f7; padding:2px 6px; border-radius:4px; border:1px solid rgba(26,115,232,0.35); box-shadow:0 1px 1px rgba(0,0,0,0.1);" title="Dado mínimo necesario para superar la CA (${ac}) con ataque ${bonusSign}${attackBonusForMinDie}"><i class="fas fa-dice-d20"></i> Dado mín: ${minDieLabel}</span>`;
                    }
                    const tokenImg = t.document?.texture?.src || t.actor?.img || "";

                    let borderStyle = "border: 1px solid var(--color-border-light-2, #ddd);";
                    let bgStyle = "background: rgba(127,127,127,0.1);";

                    if (isImmune) { borderStyle = "border: 1px solid rgba(197,34,31,0.4);"; bgStyle = "background: rgba(197,34,31,0.1);"; }
                    else if (isVulnerable) { borderStyle = "border: 1px solid rgba(11,87,208,0.4);"; bgStyle = "background: rgba(11,87,208,0.1);"; }
                    else if (isResistant) { borderStyle = "border: 1px solid rgba(176,96,0,0.4);"; bgStyle = "background: rgba(176,96,0,0.1);"; }

                    const tokenImgHtml = tokenImg ? `<img src="${tokenImg}" style="width:38px; height:38px; border-radius:50%; border:1px solid var(--color-border-light-2, #aaa); object-fit:cover; flex-shrink:0; box-shadow: 0 1px 3px rgba(0,0,0,0.3);" />` : "";

                    const badges = [];
                    if (dr) badges.push(`<span style="display:inline-block; font-size:0.75em; background:rgba(176,96,0,0.15); color:#ffb300; padding:2px 6px; border-radius:8px; border:1px solid rgba(176,96,0,0.3); font-weight:bold;"><i class="fas fa-shield-alt"></i> Res: ${dr}</span>`);
                    if (di) badges.push(`<span style="display:inline-block; font-size:0.75em; background:rgba(197,34,31,0.15); color:#ff5252; padding:2px 6px; border-radius:8px; border:1px solid rgba(197,34,31,0.3); font-weight:bold;"><i class="fas fa-ban"></i> Inm: ${di}</span>`);
                    if (dv) badges.push(`<span style="display:inline-block; font-size:0.75em; background:rgba(11,87,208,0.15); color:#4fc3f7; padding:2px 6px; border-radius:8px; border:1px solid rgba(11,87,208,0.3); font-weight:bold;"><i class="fas fa-heart-broken"></i> Vul: ${dv}</span>`);

                    const hasHAM = t.actor.items?.some(i => {
                        const n = (i.name || "").toLowerCase();
                        return i.type === "feat" && (n.includes("heavy armor master") || n.includes("maestro en armadura pesada") || n.includes("maestro de armadura pesada"));
                    });
                    if (hasHAM) badges.push(`<span style="display:inline-block; font-size:0.75em; background:rgba(106,27,154,0.15); color:#ba68c8; padding:2px 6px; border-radius:8px; border:1px solid rgba(106,27,154,0.3); font-weight:bold;"><i class="fas fa-chess-rook"></i> Armadura Pesada (-Prof)</span>`);
                    if (coverInfo) {
                        const coverColor = coverInfo.isTotalCover ? "#ff5252" : "#ffb300";
                        const coverBg = coverInfo.isTotalCover ? "rgba(197,34,31,0.15)" : "rgba(255,179,0,0.15)";
                        const coverBorder = coverInfo.isTotalCover ? "rgba(197,34,31,0.35)" : "rgba(255,179,0,0.35)";
                        badges.push(`<span style="display:inline-block; font-size:0.75em; background:${coverBg}; color:${coverColor}; padding:2px 6px; border-radius:8px; border:1px solid ${coverBorder}; font-weight:bold;"><i class="fas fa-shield-halved"></i> ${coverInfo.badgeLabel}</span>`);
                    }

                    const notDiceStatusES = globalThis.notDiceConstants.statusES;
                    const activeStatuses = t.actor?.statuses ?? new Set();
                    const conditionLabels = [];
                    for (const statusId of activeStatuses) { conditionLabels.push(notDiceStatusES[statusId] || statusId); }
                    if (conditionLabels.length > 0) {
                        badges.push(`<span style="display:inline-block; font-size:0.75em; background:rgba(255,82,82,0.15); color:#ff5252; padding:2px 6px; border-radius:8px; border:1px solid rgba(255,82,82,0.3); font-weight:bold;"><i class="fas fa-exclamation-circle"></i> ${conditionLabels.join(", ")}</span>`);
                    }

                    targetHtml += `
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; padding: 8px; border-radius: 6px; ${borderStyle} ${bgStyle}">
                        <div style="display:flex; align-items:center; gap:10px; flex:1; min-width:0;">
                            ${tokenImgHtml}
                            <div style="display:flex; flex-direction:column; gap:4px; min-width:0; flex:1;">
                                <span style="font-weight:bold; font-size:1.1em; color:inherit; line-height:1.1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${t.name}">${t.name}</span>
                                ${ac !== undefined ? `<div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;"><span style="font-size:1em; font-weight:bold; background:rgba(128,128,128,0.2); color:inherit; padding:2px 6px; border-radius:4px; border:1px solid var(--color-border-light-2, #ccc); box-shadow:0 1px 1px rgba(0,0,0,0.1);" title="${acTitle}">CA ${ac}</span>${minDieBadgeHtml}</div>` : ""}
                            </div>
                        </div>
                        ${badges.length > 0 ? `
                        <div style="display:flex; flex-direction:column; align-items:flex-end; gap:4px; flex-shrink:0;">
                            ${badges.join("")}
                        </div>` : ""}
                    </div>`;
                }
                targetHtml += "</div>";
            } else {
                targetHtml = "<div style='margin-bottom: 10px; font-style: italic; color: inherit; opacity:0.6; text-align:center; padding:10px; border:1px dashed var(--color-border-light-2, #ccc); border-radius:6px;'>No hay objetivo seleccionado</div>";
            }

            // --- Gather Attack Info ---
            let attackHtml = "";
            let attackRollState = null;
            let attackRollMessageId = null;

            const getActorEffects = globalThis.notDiceGetActorEffects;
            const primaryTargetToken = targets[0] || null;
            const primaryTargetActor = primaryTargetToken?.actor || null;

            const enableAdvantageSuggestions = (!game.settings?.settings?.has?.("not-dice.enableAdvantageSuggestions") || game.settings.get("not-dice", "enableAdvantageSuggestions"));
            const attackAdvantageEval = (enableAdvantageSuggestions && typeof globalThis.notDiceEvaluateAttackRollMode === "function")
                ? globalThis.notDiceEvaluateAttackRollMode({
                    attackerToken,
                    attackerActor,
                    targetToken: primaryTargetToken,
                    targetActor: primaryTargetActor,
                    item,
                    activity: rollConfig.subject?.type === "attack" ? rollConfig.subject : null
                })
                : { mode: "normal", advantages: [], disadvantages: [], isCancelled: false };

            (globalThis.notDiceLogger || console).debug("Debug Attack Advantage/Disadvantage:", {
                attackerName: attackerActor?.name,
                targetName: primaryTargetActor?.name,
                eval: attackAdvantageEval
            });

            const getAttackRollVisualState = (selectedD20, total) => {
                const rawTargetAC = targets.length > 0 ? (targets[0].actor?.system?.attributes?.ac?.value ?? null) : null;
                const parsedBaseAC = typeof rawTargetAC === "number" ? rawTargetAC : (Number(rawTargetAC) || null);
                const targetAC = (targets.length > 0 && targetEffectiveAcMap.has(targets[0].id))
                    ? targetEffectiveAcMap.get(targets[0].id)
                    : parsedBaseAC;
                if (selectedD20 === 1) return { bg: "rgba(197,34,31,0.1)", border: "rgba(197,34,31,0.4)", text: "#ff5252" };
                if (selectedD20 === 20) return { bg: "rgba(19,115,51,0.1)", border: "rgba(19,115,51,0.4)", text: "#4caf50" };
                if (targetAC !== null && total >= targetAC) return { bg: "rgba(19,115,51,0.1)", border: "rgba(19,115,51,0.4)", text: "#4caf50" };
                if (targetAC !== null && total < targetAC) return { bg: "rgba(197,34,31,0.1)", border: "rgba(197,34,31,0.4)", text: "#ff5252" };
                return { bg: "rgba(127,127,127,0.1)", border: "var(--color-border-light-2, #ddd)", text: "inherit" };
            };

            const buildAttackRollDisplay = (state) => {
                if (!state) return { contentHtml: "", boxStyle: "" };

                const selectedD20 = state.mode === "advantage"
                    ? Math.max(state.originalD20, state.extraD20 ?? state.originalD20)
                    : state.mode === "disadvantage"
                        ? Math.min(state.originalD20, state.extraD20 ?? state.originalD20)
                        : state.originalD20;
                const total = selectedD20 + state.bonus;
                const visual = getAttackRollVisualState(selectedD20, total);

                let modeBadge = "";
                if (state.mode === "advantage") modeBadge = "<span style='color:#4fc3f7; font-size:0.85em; font-weight:bold; margin-right:6px;'><i class='fas fa-arrow-up'></i> Ventaja</span>";
                else if (state.mode === "disadvantage") modeBadge = "<span style='color:#ff5252; font-size:0.85em; font-weight:bold; margin-right:6px;'><i class='fas fa-arrow-down'></i> Desventaja</span>";

                const modSign = state.bonus >= 0 ? "+" : "-";
                const modifierHtml = ` ${modSign} ${Math.abs(state.bonus)}`;

                let diceHtml = `<span style="font-weight:bold;">${state.originalD20}</span>`;
                if (state.mode !== "normal" && state.extraD20 != null) {
                    const originalStyle = selectedD20 === state.originalD20 ? "font-weight:900; text-decoration:underline;" : "opacity:0.65;";
                    const extraStyle = selectedD20 === state.extraD20 ? "font-weight:900; text-decoration:underline;" : "opacity:0.65;";
                    diceHtml = `<span style="${originalStyle}">${state.originalD20}</span> / <span style="${extraStyle}">${state.extraD20}</span>`;
                }

                let notices = [];
                if (attackAdvantageEval.isCancelled) {
                    notices.push(`<div style="font-size:0.78em; color:#ffb300; font-weight:bold; margin-top:2px; display:flex; align-items:center; justify-content:center; gap:4px;"><i class="fas fa-balance-scale"></i> Ventaja y Desventaja se cancelan (${attackAdvantageEval.advantages.join(", ")} vs ${attackAdvantageEval.disadvantages.join(", ")})</div>`);
                } else {
                    if (attackAdvantageEval.advantages.length > 0) {
                        notices.push(`<div style="font-size:0.78em; color:#4caf50; font-weight:bold; margin-top:2px; display:flex; align-items:center; justify-content:center; gap:4px;"><i class="fas fa-arrow-up"></i> Ventaja: ${attackAdvantageEval.advantages.join(", ")}</div>`);
                    }
                    if (attackAdvantageEval.disadvantages.length > 0) {
                        notices.push(`<div style="font-size:0.78em; color:#ff5252; font-weight:bold; margin-top:2px; display:flex; align-items:center; justify-content:center; gap:4px;"><i class="fas fa-arrow-down"></i> Desventaja: ${attackAdvantageEval.disadvantages.join(", ")}</div>`);
                    }
                }
                const noticeHtml = notices.join("");

                const isAdvActive = state.mode === "advantage";
                const isDisadvActive = state.mode === "disadvantage";

                const advBtnStyle = isAdvActive
                    ? "width:34px; height:34px; border:2px solid #4caf50; border-radius:6px; background:rgba(19,115,51,0.35); color:#4caf50; cursor:pointer; flex-shrink:0; box-shadow: 0 0 8px rgba(76,175,80,0.6); transform: scale(1.08);"
                    : (attackAdvantageEval.mode === "advantage"
                        ? "width:34px; height:34px; border:2px solid #4caf50; border-radius:6px; background:rgba(19,115,51,0.2); color:#4caf50; cursor:pointer; flex-shrink:0;"
                        : "width:34px; height:34px; border:1px solid rgba(19,115,51,0.4); border-radius:6px; background:rgba(19,115,51,0.1); color:#4caf50; cursor:pointer; flex-shrink:0;");

                const disadvBtnStyle = isDisadvActive
                    ? "width:34px; height:34px; border:2px solid #ff5252; border-radius:6px; background:rgba(197,34,31,0.35); color:#ff5252; cursor:pointer; flex-shrink:0; box-shadow: 0 0 8px rgba(255,82,82,0.6); transform: scale(1.08);"
                    : (attackAdvantageEval.mode === "disadvantage"
                        ? "width:34px; height:34px; border:2px solid #ff5252; border-radius:6px; background:rgba(197,34,31,0.2); color:#ff5252; cursor:pointer; flex-shrink:0;"
                        : "width:34px; height:34px; border:1px solid rgba(197,34,31,0.4); border-radius:6px; background:rgba(197,34,31,0.1); color:#ff5252; cursor:pointer; flex-shrink:0;");

                const contentHtml = `<div style="display:flex; flex-direction:column; gap:4px; align-items:stretch; justify-content:center; width:100%;">
                    <div style="display:flex; align-items:center; justify-content:center; gap:8px;">
                        <button type="button" class="not-dice-attack-disadvantage-btn" title="Convertir a Desventaja" style="${disadvBtnStyle}"><i class="fas fa-arrow-down"></i></button>
                        <div class="not-dice-attack-roll-result" style="flex:1; min-width:0; font-size: 1.3em; line-height:1.2;">
                            ${modeBadge}<span style="color:inherit; opacity:0.7;">d20:</span> ${diceHtml}${modifierHtml} = <span style="font-size: 1.6em; font-weight:900;">${total}</span>
                        </div>
                        <button type="button" class="not-dice-attack-advantage-btn" title="Convertir a Ventaja" style="${advBtnStyle}"><i class="fas fa-arrow-up"></i></button>
                    </div>
                    ${noticeHtml}
                </div>`;
                const boxStyle = `margin-bottom: 12px; color: ${visual.text}; text-align: center; border: 1px solid ${visual.border}; background: ${visual.bg}; border-radius: 6px; padding: 8px; box-shadow: inset 0 1px 3px rgba(0,0,0,0.05);`;

                return { contentHtml, boxStyle, selectedD20, total };
            };

            const isAttackAct = rollConfig.subject?.type === "attack";
            const isSaveAct = rollConfig.subject?.type === "save";
            const isDamageAct = rollConfig.subject?.type === "damage";

            if (isAttackAct || isSaveAct || isDamageAct) {
                const attackImg = item.img || "icons/svg/sword.svg";
                let headerLabel = "Ataque";
                let headerValue = "";
                const headerBadges = [];

                if (isAttackAct) {
                    const toHit = item.labels?.toHit || "";
                    let isProficient = false;
                    if (item?.system?.proficient) {
                        isProficient = true;
                    } else if (actor) {
                        if (actor.type === "npc") {
                            isProficient = true;
                        } else if (item) {
                            const weaponType = item.system?.type?.value;
                            const baseItem = item.system?.type?.baseItem || item.system?.baseItem;
                            const weaponProfs = actor.system?.traits?.weaponProf?.value;
                            if (weaponProfs) {
                                const profsArray = Array.isArray(weaponProfs)
                                    ? weaponProfs
                                    : (weaponProfs instanceof Set ? Array.from(weaponProfs) : Object.values(weaponProfs || {}));
                                if (weaponType === "simpleM" || weaponType === "simpleR") {
                                    if (profsArray.includes("sim")) isProficient = true;
                                } else if (weaponType === "martialM" || weaponType === "martialR") {
                                    if (profsArray.includes("mar")) isProficient = true;
                                }
                                if (!isProficient && baseItem && profsArray.includes(baseItem)) {
                                    isProficient = true;
                                }
                            }
                        }
                    }
                    const profBadge = isProficient ? `<span style="display:inline-block; font-size:0.75em; background:rgba(19,115,51,0.15); color:#4caf50; padding:3px 8px; border-radius:12px; border:1px solid rgba(19,115,51,0.3); font-weight:bold;"><i class="fas fa-check-circle"></i> Competencia</span>` : `<span style="display:inline-block; font-size:0.75em; background:rgba(127,127,127,0.15); color:inherit; opacity:0.8; padding:3px 8px; border-radius:12px; border:1px solid rgba(127,127,127,0.3);">Sin Competencia</span>`;
                    headerBadges.push(profBadge);

                    if (activeMastery) {
                        headerBadges.push(`<span style="display:inline-block; font-size:0.75em; background:rgba(106,27,154,0.15); color:#ba68c8; padding:3px 8px; border-radius:12px; border:1px solid rgba(106,27,154,0.3); font-weight:bold;"><i class="fas fa-crown"></i> Maestría: ${activeMastery.label}</span>`);
                    }

                    if (attackAdvantageEval.isCancelled) {
                        headerBadges.push(`<span style="display:inline-block; font-size:0.75em; background:rgba(255,193,7,0.15); color:#ffb300; padding:3px 8px; border-radius:12px; border:1px solid rgba(255,193,7,0.3); font-weight:bold;" title="Ventaja y Desventaja se cancelan (${attackAdvantageEval.advantages.join(', ')} vs ${attackAdvantageEval.disadvantages.join(', ')})"><i class="fas fa-balance-scale"></i> Ventaja/Desv. Canceladas</span>`);
                    } else if (attackAdvantageEval.mode === "advantage") {
                        const advTitle = attackAdvantageEval.advantages.join(", ");
                        headerBadges.push(`<span style="display:inline-block; font-size:0.75em; background:rgba(19,115,51,0.25); color:#4caf50; padding:3px 8px; border-radius:12px; border:1px solid rgba(76,175,80,0.5); font-weight:bold;" title="${advTitle}"><i class="fas fa-arrow-up"></i> Sugiere Ventaja</span>`);
                    } else if (attackAdvantageEval.mode === "disadvantage") {
                        const disadvTitle = attackAdvantageEval.disadvantages.join(", ");
                        headerBadges.push(`<span style="display:inline-block; font-size:0.75em; background:rgba(197,34,31,0.25); color:#ff5252; padding:3px 8px; border-radius:12px; border:1px solid rgba(255,82,82,0.5); font-weight:bold;" title="${disadvTitle}"><i class="fas fa-arrow-down"></i> Sugiere Desventaja</span>`);
                    }

                    if (attackEffects.length > 0) {
                        for (const eff of attackEffects) {
                            const statusLabel = eff.statuses.map(s => globalThis.notDiceConstants?.statusES?.[s] || s).join(", ");
                            headerBadges.push(`<span style="display:inline-block; font-size:0.75em; background:rgba(233,30,99,0.15); color:#e91e63; padding:3px 8px; border-radius:12px; border:1px solid rgba(233,30,99,0.3); font-weight:bold;"><i class="fas fa-bolt"></i> Estado: ${statusLabel || eff.name}</span>`);
                        }
                    }

                    headerLabel = "Ataque";
                    headerValue = toHit;
                } else {
                    const saveAct = rollConfig.subject?.type === "save" ? rollConfig.subject : (item.system?.activities?.contents?.find(a => a.type === "save") || null);
                    if (saveAct) {
                        headerLabel = "Salvación";
                        headerValue = saveAct.labels?.save || "";
                        if (!headerValue && saveAct.save?.ability) {
                            const abilityLabel = CONFIG.DND5E?.abilities?.[saveAct.save.ability]?.label || saveAct.save.ability.toUpperCase();
                            const dcVal = saveAct.save.dc?.value || item.actor?.system?.attributes?.spelldc || "";
                            headerValue = `CD ${dcVal} ${abilityLabel}`;
                        }
                        headerBadges.push(`<span style="display:inline-block; font-size:0.75em; background:rgba(26,115,232,0.15); color:#1a73e8; padding:3px 8px; border-radius:12px; border:1px solid rgba(26,115,232,0.3); font-weight:bold;"><i class="fas fa-shield-alt"></i> Salvación</span>`);
                    } else {
                        headerLabel = isDamageAct ? "Daño" : "Conjuro";
                        headerValue = item.name || "";
                        headerBadges.push(`<span style="display:inline-block; font-size:0.75em; background:rgba(230,124,115,0.15); color:#d50000; padding:3px 8px; border-radius:12px; border:1px solid rgba(230,124,115,0.3); font-weight:bold;"><i class="fas fa-bolt"></i> Hechizo</span>`);
                    }
                }

                // --- Simultaneous Attack Roll ---
                let attackRollHtml = "";
                let attackRollBoxStyle = "";
                const isAutoTriggered = rollConfig?.notDiceAutoTriggered ||
                    rollConfig?.options?.notDiceAutoTriggered ||
                    rollConfig?.event?.notDiceAutoTriggered ||
                    rollConfig?.options?.event?.notDiceAutoTriggered ||
                    false;
                if (isAttackAct && game.settings.get("not-dice", "enableSimultaneousRoll") && isAutoTriggered) {
                    try {
                        const d20Term = "1d20";
                        const rollMode = "normal";

                        let formula = `${d20Term}`;
                        let parts = [];
                        if (headerValue) {
                            let cleanToHit = headerValue.trim();
                            if (cleanToHit && !cleanToHit.startsWith("+") && !cleanToHit.startsWith("-")) {
                                cleanToHit = "+ " + cleanToHit;
                            }
                            parts.push(cleanToHit);
                        }

                        if (parts.length > 0) {
                            formula += ` ${parts.join(" + ")}`;
                        }

                        const rollData = item.getRollData();
                        const r = await new Roll(formula, rollData).evaluate();

                        // Publicar la tirada de ataque en el chat para vista de todos (esto reproduce automáticamente la animación 3D y el sonido nativo)
                        const actorSpeaker = ChatMessage.getSpeaker({ actor: item?.actor });
                        const attackChatMessage = await r.toMessage({
                            speaker: actorSpeaker,
                            flavor: `<strong>Tirada de Ataque: ${item?.name || "Ataque"}</strong>`,
                            flags: {
                                "not-dice": {
                                    attackRoll: true,
                                    itemUuid: item?.uuid || null
                                }
                            }
                        });
                        attackRollMessageId = attackChatMessage?.id || null;

                        const activeDie = r.terms?.[0];
                        const dieResults = activeDie?.results ?? [];
                        const originalD20 = dieResults[0]?.result ?? 0;
                        const extraD20 = null;
                        const selectedD20 = originalD20;

                        if (selectedD20 === 20) {
                            isAttackCrit = true;
                            for (const p of damageParts) {
                                p.isCritical = true;
                            }
                        }

                        attackRollState = {
                            mode: "normal",
                            originalD20: originalD20,
                            extraD20: null,
                            bonus: r.total - originalD20
                        };

                        const display = buildAttackRollDisplay(attackRollState);
                        attackRollHtml = display.contentHtml;
                        attackRollBoxStyle = display.boxStyle;
                    } catch (err) {
                        (globalThis.notDiceLogger || console).error("Failed simultaneous roll", err);
                    }
                }

                // Estilo visual de la caja de diálogo de ataque: verde para ventaja, rojo para desventaja
                let attackBoxBg = "rgba(127,127,127,0.1)";
                let attackBoxBorder = "var(--color-border-light-2, #ddd)";
                if (isAttackAct) {
                    if (attackAdvantageEval.mode === "advantage") {
                        attackBoxBg = "rgba(19, 115, 51, 0.2)";
                        attackBoxBorder = "rgba(76, 175, 80, 0.5)";
                    } else if (attackAdvantageEval.mode === "disadvantage") {
                        attackBoxBg = "rgba(197, 34, 31, 0.2)";
                        attackBoxBorder = "rgba(255, 82, 82, 0.5)";
                    }
                }

                const attackerImg = item?.actor?.img || "icons/svg/mystery-man.svg";
                const attackDescId = `hover-desc-${Math.random().toString(36).substring(2, 9)}`;
                attackHtml = `
                <div class="not-dice-attack-header-box" style="display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:12px; padding:10px; border:1px solid ${attackBoxBorder}; border-radius:6px; background:${attackBoxBg}; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                    <!-- Left: Attacker -->
                    <div style="display:flex; flex-direction:column; align-items:center; gap:4px; width:64px; flex-shrink:0; border-right:1px solid var(--color-border-light-2, #ccc); padding-right:12px;">
                        <img src="${attackerImg}" style="width:48px; height:48px; border:1px solid var(--color-border-light-2, #aaa); border-radius:50%; object-fit:cover; box-shadow:0 1px 2px rgba(0,0,0,0.2);">
                        <span style="font-size:0.7em; font-weight:bold; color:inherit; opacity:0.8; text-align:center; line-height:1; max-width:100%; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${attackerName}">${attackerName}</span>
                    </div>
                    
                    <!-- Middle: Weapon & Attack Info -->
                    <div style="display:flex; align-items:center; gap:12px; flex:1; min-width:0; position:relative;">
                        <img src="${attackImg}" class="not-dice-attack-img-hover" data-desc-id="${attackDescId}" style="width:48px; height:48px; border:1px solid var(--color-border-light-2, #aaa); border-radius:6px; object-fit:cover; flex-shrink:0; cursor:pointer;" title="Haz clic para ver la descripción traducida">
                        <div id="${attackDescId}" class="not-dice-attack-hover-box" style="display:none; position:absolute; top:55px; left:0; width:320px; background:rgba(20, 20, 20, 0.96); border:1px solid #ffca28; border-radius:8px; padding:10px; box-shadow:0 6px 16px rgba(0,0,0,0.5); z-index:100; font-size:0.9em; color:#f0f0f0; max-height:220px; overflow-y:auto; line-height:1.4; text-shadow:1px 1px 1px rgba(0,0,0,0.8);">
                            <span style="color: #bbb;"><em>Traduciendo descripción... <i class="fas fa-spinner fa-spin"></i></em></span>
                        </div>
                        <div style="flex:1; min-width:0;">
                            <div style="font-size:1em; color:inherit; opacity:0.8; line-height:1.2;">${headerLabel}</div>
                            <div style="font-weight:900; font-size:1.4em; color:inherit; line-height:1.2;">${headerValue}</div>
                        </div>
                    </div>

                    <!-- Right: Badges in rows -->
                    ${headerBadges.length > 0 ? `
                    <div style="display:flex; flex-direction:column; align-items:flex-end; gap:4px; flex-shrink:0;">
                        ${headerBadges.join("")}
                    </div>` : ""}
                </div>`;

                if (attackRollHtml) {
                    attackHtml += `<div class="not-dice-attack-roll-box" style="${attackRollBoxStyle}">${attackRollHtml}</div>`;
                }
            }



            // --- Build Logic For Multiple Damage Parts ---

            const damageStyle = {
                acid: { color: "#aeea00", icon: "🧪" },
                bludgeoning: { color: "inherit", icon: "🔨" },
                cold: { color: "#4fc3f7", icon: "❄️" },
                fire: { color: "#ff5252", icon: "🔥" },
                force: { color: "#e040fb", icon: "✨" },
                lightning: { color: "#ffd600", icon: "⚡" },
                necrotic: { color: "#b0bec5", icon: "💀" },
                piercing: { color: "inherit", icon: "🏹" },
                poison: { color: "#69f0ae", icon: "🤢" },
                psychic: { color: "#ff4081", icon: "🧠" },
                radiant: { color: "#ffca28", icon: "☀️" },
                slashing: { color: "inherit", icon: "⚔️" },
                thunder: { color: "#7c4dff", icon: "🔊" },
                healing: { color: "#69f0ae", icon: "💚" },
                temphp: { color: "inherit", icon: "🛡️" }
            };

            const hasSavageAttacker = globalThis.notDiceEspeciales?.hasSavageAttacker(actor, item) || false;
            const isSavageUsed = hasSavageAttacker && (globalThis.notDiceEspeciales?.isSavageAttackerUsed(actor) || false);
            const hasGreatWeaponFighting = globalThis.notDiceEspeciales?.hasGreatWeaponFighting(actor, item) || false;

            const hasPiercer = actor?.items?.some(i => {
                const n = (i.name || "").toLowerCase();
                return i.type === "feat" && (n.includes("piercer") || n.includes("perforador"));
            }) || false;


            let masteryAlreadyUsed = false;
            if (activeMastery && actor) {
                let flagKey = "";
                if (activeMastery.id === "cleave") flagKey = `lastCleave-${actor.id}`;
                else if (activeMastery.id === "nick") flagKey = `lastNick-${actor.id}`;

                if (flagKey) {
                    const lastTurn = actor.getFlag("not-dice", flagKey);
                    const currentTurn = game.combat
                        ? `${game.combat.id}-${game.combat.round ?? 0}-${game.combat.turn ?? 0}`
                        : Date.now();

                    masteryAlreadyUsed = game.combat
                        ? lastTurn === currentTurn
                        : (typeof lastTurn === "number" && (Date.now() - lastTurn) < 6000);
                }
            }

            let damageInputsHtml = "";
            for (const part of damageParts) {
                let specialModsHtml = "";
                if (part.index === 0 && activeMastery) {
                    const initialApplyMastery = rollConfig.options?.hasOwnProperty("notDiceApplyMastery")
                        ? rollConfig.options.notDiceApplyMastery
                        : true;
                    const isMasteryDisabled = !!(isCleaveAttack || isNickAttack || masteryAlreadyUsed);
                    const disabledAttr = isMasteryDisabled ? "disabled" : "";
                    const checkedAttr = (initialApplyMastery && !isMasteryDisabled) ? "checked" : "";
                    specialModsHtml += `
                    <div style="display:flex; justify-content:center; align-items:center; gap:6px; margin-bottom: 4px; padding: 2px 6px; background: rgba(106,27,154,0.08); border: 1px solid rgba(106,27,154,0.3); border-radius: 4px; width: 100%; ${isMasteryDisabled ? 'opacity:0.65;' : ''}; cursor:help;" title="${notDiceGetMasteryDescription(activeMastery.id)}">
                        <input type="checkbox" id="mastery-cb" class="mastery-cb" style="margin:0; transform:scale(0.85); cursor:pointer;" ${checkedAttr} ${disabledAttr}>
                        <label for="mastery-cb" style="font-size:0.8em; color:#ba68c8; cursor:pointer; font-weight:bold; letter-spacing: 0.5px; margin:0;"><i class="fas fa-crown"></i> ${activeMastery.label}${isMasteryDisabled ? " (Usada)" : ""}</label>
                    </div>`;
                }
                if (hasSavageAttacker && part.weaponDamage !== false) {
                    specialModsHtml += `
                    <div style="display:flex; justify-content:center; align-items:center; gap:4px; margin-bottom: 4px; padding: 2px 6px; background: rgba(197,34,31,0.08); border: 1px solid rgba(197,34,31,0.3); border-radius: 4px; width: 100%; ${isSavageUsed ? 'opacity:0.65;' : ''}" title="ATACANTE SALVAJE">
                        <span style="font-size:0.8em; color:#ff5252; font-weight:bold; letter-spacing: 0.5px; margin:0; display:flex; align-items:center; gap:4px;"><i class="fas fa-paw"></i> Atacante Salvaje${isSavageUsed ? " (Usado)" : ""}</span>
                    </div>`;
                }
                if (hasGreatWeaponFighting) {
                    specialModsHtml += `
                    <div style="display:flex; justify-content:center; align-items:center; gap:4px; margin-bottom: 4px; padding: 2px 6px; background: rgba(26,115,232,0.08); border: 1px solid rgba(26,115,232,0.3); border-radius: 4px; width: 100%; opacity:0.85;" title="ESTILO: COMBATE CON ARMAS A DOS MANOS">
                        <input type="checkbox" id="gwf-${part.index}" class="gwf-cb" data-index="${part.index}" style="display:none;" checked>
                        <span style="font-size:0.8em; color:#1a73e8; font-weight:bold; letter-spacing: 0.5px; margin:0; display:flex; align-items:center; gap:4px;"><i class="fas fa-gavel"></i> Armas a Dos Manos (Activo)</span>
                    </div>`;
                }

                if (specialModsHtml) specialModsHtml = `<div style="margin-bottom:6px; display:grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap:4px;">${specialModsHtml}</div>`;
                let labelHtml = "";
                let currentDamageType = part.type;

                if (part.availableTypes && part.availableTypes.length > 1) {
                    let optionsHtml = part.availableTypes.map(t => {
                        const c = CONFIG.DND5E.damageTypes[t];
                        const l = c ? (c.label || t) : t;
                        const selected = t === part.type ? "selected" : "";
                        const style = damageStyle[t] || { color: "inherit", icon: "" };
                        return `<option value="${t}" style="color: ${style.color}; font-weight: bold;" ${selected}>${style.icon} ${l}</option>`;
                    }).join("");

                    const initialStyle = damageStyle[currentDamageType] || { color: "inherit" };
                    labelHtml = `<select name="type-${part.index}" class="not-dice-gm-type-select" style="max-width: 140px; border: 1px solid var(--color-border-light-2, #ccc); font-weight: bold; background: transparent; color: ${initialStyle.color}; font-size:1.05em; cursor:pointer; border-radius:3px; padding:0 2px;">${optionsHtml}</select>`;
                } else {
                    if (part.type) {
                        const style = damageStyle[part.type] || { color: "inherit", icon: "" };
                        const hiddenInput = `<input type="hidden" name="type-${part.index}" value="${part.type}">`;
                        const c = CONFIG.DND5E.damageTypes[part.type];
                        const typeName = c ? (c.label || part.type) : part.type;
                        let iconHtml = style.icon ? `${style.icon} ` : "";
                        labelHtml = `<span style="color: ${style.color}; font-weight: bold; font-size:1.05em;">${iconHtml}${typeName}</span>${hiddenInput}`;
                    } else {
                        labelHtml = `<span style="font-weight: bold; font-size:1.05em;">-</span><input type="hidden" name="type-${part.index}" value="">`;
                    }
                }

                const cleanLabel = (part.label || "").replace(/<img[^>]*>/g, '').trim();
                damageInputsHtml += `
                <div class="damage-part-container" data-index="${part.index}" style="margin-bottom: 8px; padding: 6px 8px; border: 1px solid var(--color-border-light-2, #ddd); border-radius: 6px; background: rgba(127,127,127,0.05); box-shadow: 0 1px 2px rgba(0,0,0,0.1);">
                    <div style="display:flex; align-items:center; gap:6px; margin-bottom: 6px; border-bottom: 1px dashed var(--color-border-light-2, #ddd); padding-bottom: 4px;">
                        <div style="font-size:1.25em; font-weight:800; opacity:0.95; font-family:monospace; background:rgba(128,128,128,0.12); padding:4px 12px; border-radius:4px; border:1px solid var(--color-border-light-1, #888); text-align:right; cursor:help;" title="${notDiceGetDamageFormulaBreakdown(part.formula, part.isOffhandWithoutStyle, item, actor)}">
                            ${part.formula} ${part.isOffhandWithoutStyle ? '<span style="color:#ff5252;" title="Sin mod. de característica">*</span>' : ''}
                        </div>
                    </div>
                    
                    ${specialModsHtml}
                    
                    <div style="display:flex; align-items:center; gap:6px; width:100%;">
                        <!-- 1. Input de daño -->
                        <input type="number" name="total-${part.index}" value="${rollConfig.options?.notDicePreCalculatedTotals?.[part.index] !== undefined ? rollConfig.options.notDicePreCalculatedTotals[part.index] : '0'}" style="width:110px; flex-shrink:0; height:32px; font-size:1.3em; font-weight:bold; text-align:center; padding:2px; border:1px solid var(--color-border-light-2, #aaa); border-radius:4px; color:#ff5252; background:rgba(128,128,128,0.1); box-sizing:border-box; margin:0;" title="Total de daño base" data-index="${part.index}"/>
                        
                        <!-- 2. Multiplicador(es) -->
                        ${(() => {
                        let partTargetMultipliersHtml = "";
                        if (targets.length > 0) {
                            if (targets.length === 1) {
                                const t = targets[0];
                                const traits = t.actor?.system?.traits;
                                let detectedMultiplier = 1;
                                if (traits) {
                                    if (traits.di?.value?.has(currentDamageType)) detectedMultiplier = 0;
                                    else if (traits.dv?.value?.has(currentDamageType)) detectedMultiplier = 2;
                                    else if (traits.dr?.value?.has(currentDamageType)) detectedMultiplier = 0.5;
                                }
                                const baseMult = passedMultipliers[t.id] !== undefined ? passedMultipliers[t.id] : 1;
                                detectedMultiplier = detectedMultiplier * baseMult;

                                const selectName = `target-multiplier-${t.id}-part-${part.index}`;
                                partTargetMultipliersHtml = `
                                    <select name="${selectName}" style="width:65px; height:32px; border:1px solid var(--color-border-light-2, #ccc); background:rgba(128,128,128,0.1); color:inherit; border-radius:4px; cursor:pointer; font-weight:bold; font-size:1.05em; flex-shrink:0; text-align:center; box-sizing:border-box; margin:0; padding:0;" title="Multiplicador para ${t.name}">
                                        ${multiplierOptions.map(o => `<option value="${o.val}" ${o.val === detectedMultiplier ? "selected" : ""}>${o.label}</option>`).join("")}
                                    </select>`;
                            } else {
                                partTargetMultipliersHtml += `<div style="display:flex; flex-direction:column; gap:2px; flex-shrink:0; max-width: 140px;">`;
                                for (const t of targets) {
                                    const traits = t.actor?.system?.traits;
                                    let detectedMultiplier = 1;
                                    if (traits) {
                                        if (traits.di?.value?.has(currentDamageType)) detectedMultiplier = 0;
                                        else if (traits.dv?.value?.has(currentDamageType)) detectedMultiplier = 2;
                                        else if (traits.dr?.value?.has(currentDamageType)) detectedMultiplier = 0.5;
                                    }
                                    const baseMult = passedMultipliers[t.id] !== undefined ? passedMultipliers[t.id] : 1;
                                    detectedMultiplier = detectedMultiplier * baseMult;

                                    const selectName = `target-multiplier-${t.id}-part-${part.index}`;
                                    partTargetMultipliersHtml += `
                                        <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.8em; background: rgba(128,128,128,0.08); padding: 1px 4px; border-radius: 4px; border:1px solid var(--color-border-light-2, #eee); min-height:30px; gap:4px; box-sizing:border-box;">
                                            <span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis; flex:1;" title="${t.name}">${t.name}</span>
                                            <select name="${selectName}" style="width:55px; height:24px; padding:0; border:1px solid var(--color-border-light-2, #ccc); background:transparent; color:inherit; border-radius:3px; cursor:pointer; font-weight:bold; font-size:0.95em; flex-shrink:0; text-align:center; box-sizing:border-box; margin:0;">
                                                ${multiplierOptions.map(o => `<option value="${o.val}" ${o.val === detectedMultiplier ? "selected" : ""}>${o.label}</option>`).join("")}
                                            </select>
                                        </div>`;
                                }
                                partTargetMultipliersHtml += `</div>`;
                            }
                        }
                        return partTargetMultipliersHtml;
                    })()}

                        <!-- 3. Tipo de Daño -->
                        <div style="flex:1; display:flex; justify-content:flex-end; align-items:center;">
                            ${labelHtml}
                        </div>
                    </div>
                </div>`;
            }

            let requestDamageBtnHtml = "";
            const senderUserId = rollConfig?.event?.senderUserId;
            const canRequestPlayerDamage = senderUserId && senderUserId !== game.user.id && damageParts.length > 0;
            if (canRequestPlayerDamage) {
                requestDamageBtnHtml = `
                    <div style="text-align: center; margin-top: 10px; margin-bottom: 5px;">
                        <button type="button" id="not-dice-btn-request-damage-attack" data-user="${senderUserId}" data-uuid="${item.uuid}" style="background: rgba(26,115,232,0.1); border: 1px solid rgba(26,115,232,0.4); color: #1a73e8; font-weight: bold; border-radius: 4px; padding: 6px 12px; cursor: pointer; transition: all 0.2s;">
                            <i class="fas fa-dice"></i> Solicitar Tirada de Daño al Jugador
                        </button>
                    </div>
                `;
            }

            let dialogWrapperBg = "transparent";
            let dialogWrapperBorder = "transparent";
            if (isAttackAct) {
                if (attackAdvantageEval.mode === "advantage") {
                    dialogWrapperBg = "rgba(19, 115, 51, 0.08)";
                    dialogWrapperBorder = "rgba(76, 175, 80, 0.4)";
                } else if (attackAdvantageEval.mode === "disadvantage") {
                    dialogWrapperBg = "rgba(197, 34, 31, 0.08)";
                    dialogWrapperBorder = "rgba(255, 82, 82, 0.4)";
                }
            }

            const getHitTargetIds = () => {
                if (!attackRollState || targets.length === 0) return [];

                const selectedD20 = attackRollState.mode === "advantage"
                    ? Math.max(attackRollState.originalD20, attackRollState.extraD20 ?? attackRollState.originalD20)
                    : attackRollState.mode === "disadvantage"
                        ? Math.min(attackRollState.originalD20, attackRollState.extraD20 ?? attackRollState.originalD20)
                        : attackRollState.originalD20;
                const total = selectedD20 + attackRollState.bonus;

                const hitIds = [];
                for (const target of targets) {
                    const rawTargetAC = target.actor?.system?.attributes?.ac?.value;
                    const parsedBaseAC = typeof rawTargetAC === "number" ? rawTargetAC : (Number(rawTargetAC) || null);
                    const targetAC = targetEffectiveAcMap.has(target.id) ? targetEffectiveAcMap.get(target.id) : parsedBaseAC;

                    if (selectedD20 === 1) continue;
                    if (selectedD20 === 20) {
                        hitIds.push(target.id);
                        continue;
                    }

                    if (typeof targetAC === "number" && total >= targetAC) {
                        hitIds.push(target.id);
                    }
                }

                return hitIds;
            };

            let attackEffectsHtml = "";
            if (attackEffects.length > 0) {
                const initialHitIds = getHitTargetIds();
                const isInitialHit = targets.length === 0 || initialHitIds.length > 0;

                const effectCards = attackEffects.map(eff => {
                    const statusLabels = eff.statuses.map(s => globalThis.notDiceConstants?.statusES?.[s] || s).join(", ");
                    const statusBadge = statusLabels
                        ? `<span style="font-size:0.75em; background:rgba(233,30,99,0.15); color:#e91e63; padding:2px 6px; border-radius:6px; border:1px solid rgba(233,30,99,0.3); font-weight:bold;"><i class="fas fa-link"></i> ${statusLabels}</span>`
                        : "";

                    const targetHasEffect = (tok) => {
                        const act = tok?.actor;
                        if (!act) return false;
                        const effs = typeof globalThis.notDiceGetActorEffects === "function" ? globalThis.notDiceGetActorEffects(act) : Array.from(act.effects || []);
                        return effs.some(e => {
                            if (e.name === eff.name) return true;
                            if (eff.statuses?.length > 0) {
                                const eStatuses = e.statuses instanceof Set ? Array.from(e.statuses) : (Array.isArray(e.statuses) ? e.statuses : []);
                                if (eff.statuses.some(s => eStatuses.includes(s))) return true;
                                if (act.statuses instanceof Set && eff.statuses.some(s => act.statuses.has(s))) return true;
                            }
                            return false;
                        });
                    };

                    const targetsWithStatus = targets.filter(t => targetHasEffect(t));
                    const alreadyActiveNotice = targetsWithStatus.length > 0
                        ? `<span style="font-size:0.75em; color:#ffb300; font-weight:bold; margin-left:6px;"><i class="fas fa-exclamation-triangle"></i> (Activo en: ${targetsWithStatus.map(t => t.name).join(", ")})</span>`
                        : "";

                    const shouldBeChecked = isInitialHit && targetsWithStatus.length < targets.length;

                    return `
                        <div class="not-dice-attack-effect-card" data-effect-id="${eff.id}" style="display:flex; align-items:center; justify-content:space-between; gap:10px; padding:8px 10px; border-radius:6px; border:1px solid ${shouldBeChecked ? 'rgba(233,30,99,0.45)' : 'var(--color-border-light-2, #ccc)'}; background:${shouldBeChecked ? 'rgba(233,30,99,0.08)' : 'rgba(127,127,127,0.06)'}; margin-bottom:6px; transition: all 0.2s ease;">
                            <div style="display:flex; align-items:center; gap:10px; flex:1; min-width:0;">
                                <input type="checkbox" class="not-dice-effect-checkbox" id="effect-cb-${eff.id}" data-effect-id="${eff.id}" ${shouldBeChecked ? 'checked' : ''} style="margin:0; width:16px; height:16px; cursor:pointer; flex-shrink:0;">
                                <img src="${eff.img}" style="width:32px; height:32px; border-radius:5px; object-fit:cover; border:1px solid var(--color-border-light-2, #aaa); flex-shrink:0;">
                                <div style="display:flex; flex-direction:column; gap:2px; min-width:0; flex:1;">
                                    <label for="effect-cb-${eff.id}" style="margin:0; cursor:pointer; font-weight:bold; font-size:0.95em; color:inherit; line-height:1.2; display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                                        <span>${eff.name}</span>
                                        ${statusBadge}
                                    </label>
                                    <div style="font-size:0.75em; opacity:0.8; line-height:1.2;">
                                        Aplicar al acertar a: <strong>${targets.map(t => t.name).join(", ") || "Objetivo"}</strong>
                                        ${alreadyActiveNotice}
                                    </div>
                                </div>
                            </div>
                        </div>
                    `;
                }).join("");

                const hitBadgeText = isInitialHit
                    ? `<i class="fas fa-check-circle" style="color:#4caf50;"></i> Acertado: Se aplicará al confirmar`
                    : `<i class="fas fa-times-circle" style="color:#ff5252;"></i> Fallado: Desactivado`;

                const hitBadgeStyle = isInitialHit
                    ? `background:rgba(19,115,51,0.15); color:#4caf50; border:1px solid rgba(19,115,51,0.3);`
                    : `background:rgba(197,34,31,0.15); color:#ff5252; border:1px solid rgba(197,34,31,0.3);`;

                attackEffectsHtml = `
                    <div class="not-dice-attack-effects-section" style="margin-top:12px; margin-bottom:12px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom: 1px solid var(--color-border-light-2, #ccc); padding-bottom: 4px; margin-bottom: 8px;">
                            <h3 style="margin:0; font-size:1.05em; color:inherit; opacity:0.9; display:flex; align-items:center; gap:6px;">
                                <i class="fas fa-bolt" style="color:#e91e63;"></i> Estado / Efecto de Ataque (${attackEffects.length})
                            </h3>
                            <span class="not-dice-effects-hit-badge" style="font-size:0.75em; font-weight:bold; padding:2px 8px; border-radius:10px; ${hitBadgeStyle}">
                                ${hitBadgeText}
                            </span>
                        </div>
                        <div style="display:flex; flex-direction:column; gap:4px;">
                            ${effectCards}
                        </div>
                    </div>
                `;
            }

            const dialogContent = `
                <div class="not-dice-dialog-content-wrapper" style="font-family:inherit; padding:6px 4px; border-radius:8px; border:1px solid ${dialogWrapperBorder}; background:${dialogWrapperBg}; transition: background 0.3s ease, border-color 0.3s ease;">
                    ${attackHtml}
                    ${targetHtml}
                    ${attackEffectsHtml}
                    ${damageParts.length > 0 ? `
                    <div style="display:flex; justify-content:space-between; align-items:center; border-bottom: 1px solid var(--color-border-light-2, #ccc); padding-bottom: 6px; margin-bottom: 10px; margin-top: 16px;">
                        <h3 style="margin:0; font-size:1.15em; color:inherit; opacity:0.9;">Desglose de Daño</h3>
                        <div style="position:relative;">
                            <button type="button" class="not-dice-add-gm-damage-btn" style="width:28px; height:28px; padding:0; line-height:28px; font-size:1.1em; border-radius:4px; border:1px solid var(--color-border-light-2, #aaa); background:rgba(0,0,0,0.05); cursor:pointer; display:flex; align-items:center; justify-content:center;" title="Agregar daño extra"><i class="fas fa-plus"></i></button>
                        </div>
                    </div>
                    <div id="not-dice-damage-list" style="max-height: ${damageParts.length > 2 ? '220px' : '380px'}; overflow-y: auto; padding-right: 6px;">
                        ${damageInputsHtml}
                    </div>
                    <div style="display:flex; gap:6px; margin-top:8px;">
                        <button type="button" id="not-dice-btn-roll-all-normal" style="flex:1; height:36px; padding:0 8px; border:1px solid var(--color-border-light-2, #bbb); border-radius:4px; background:var(--color-bg-option, rgba(127,127,127,0.1)); color:inherit; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:6px; font-weight:bold; font-size:0.9em; box-sizing:border-box;" title="Tirar Todo Base"><i class="fas fa-dice" style="color:inherit; opacity:0.8; font-size:1.2em;"></i>Tirar Todo Base</button>
                        <button type="button" id="not-dice-btn-roll-all-crit" style="flex:1; height:36px; padding:0 8px; border:1px solid #d32f2f; border-radius:4px; background:rgba(197,34,31,0.1); color:#ff5252; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:6px; font-weight:bold; font-size:0.9em; box-sizing:border-box;" title="Tirar Todo Crítico"><i class="fas fa-dice-d20" style="font-size:1.2em;"></i>Tirar Todo Crítico</button>
                    </div>
                    ${requestDamageBtnHtml}
                    ` : `
                    <div style="text-align:center; padding:12px 10px; font-style:italic; opacity:0.85; font-size:0.9em; border: 1px dashed var(--color-border-light-2, #ccc); border-radius:6px; margin: 12px 0 6px 0; background: rgba(127,127,127,0.05);">
                        <i class="fas fa-hand-holding-magic" style="margin-right:4px;"></i> Este ataque no inflige daño directo. Aplica los efectos seleccionados al acertar.
                    </div>
                    `}
                </div>
            `;

            const applyAndResolve = async (container, isDamage = false) => {
                const root = container instanceof HTMLElement ? container : container[0];

                // --- Consume All Sap Mastery Effects ---
                const sapEffects = getActorEffects(item.actor).filter(e => {
                    const eName = (e.name || e.label || "").toLowerCase();
                    const flags = e.flags?.["not-dice"] || e.getFlag?.("not-dice") || {};
                    return notDiceIsSapEffect(e);
                });
                if (sapEffects.length > 0) {
                    const idsToDelete = sapEffects.map(e => e.id);
                    await item.actor.deleteEmbeddedDocuments("ActiveEffect", idsToDelete);
                    ui.notifications.info(`Not Dice | Desventajas de Debilitar Consumidas (${sapEffects.length})`);
                }

                const currentTargets = resolveTargets();
                if (currentTargets.length > 0) {
                    const attackerName = item.actor.name;
                    for (const t of currentTargets) {
                        if (!t.actor) continue;
                        const vexEffect = getActorEffects(t.actor).find(e => {
                            const eName = (e.name || e.label || "").toLowerCase();
                            const flags = e.flags?.["not-dice"] || e.getFlag?.("not-dice") || {};
                            const isVex = notDiceIsVexEffect(e);
                            const isFromAttacker = eName.includes(`(${attackerName.toLowerCase()})`) || (flags.appliedActorId && flags.appliedActorId === item.actor.id);
                            return isVex && isFromAttacker;
                        });
                        if (vexEffect) {
                            await t.actor.deleteEmbeddedDocuments("ActiveEffect", [vexEffect.id]);
                            ui.notifications.info(`Not Dice | Ventaja Consumida: ${vexEffect.name}`);
                        }

                        const guidingBoltEffect = t.actor.effects?.find(e => {
                            const eName = (e.name || "").toLowerCase();
                            return eName.includes("saeta guía") || eName.includes("saeta guia") || eName.includes("guiding bolt");
                        });
                        if (guidingBoltEffect) {
                            await t.actor.deleteEmbeddedDocuments("ActiveEffect", [guidingBoltEffect.id]);
                            ui.notifications.info(`Not Dice | Ventaja Consumida: ${guidingBoltEffect.name}`);
                        }
                    }
                }



                // Gather values and update rolls
                const totalValues = [];
                for (const part of damageParts) {
                    const inputEl = root.querySelector(`[name='total-${part.index}']`);
                    const inputVal = inputEl?.value || "0";
                    let val = parseInt(inputVal);
                    if (isNaN(val)) val = 0;

                    let selectedType = root.querySelector(`[name='type-${part.index}']`)?.value;
                    if (!selectedType) selectedType = part.type;

                    const roll = part.roll;
                    if (roll && roll.terms) {
                        roll._total = val;
                        roll._evaluated = true;
                        if (roll.options) roll.options.type = selectedType;

                        const options = roll.terms[0]?.options ?? {};
                        const newTerm = new foundry.dice.terms.NumericTerm({ number: val, options: options });
                        newTerm._evaluated = true;
                        roll.terms = [newTerm];
                    }

                    totalValues.push({ value: val, type: selectedType, index: part.index });
                }

                // Apply Damage
                if (isDamage) {
                    for (const part of damageParts) {
                        if (typeof part.consumeSpellCallback === "function") {
                            await part.consumeSpellCallback();
                            part.consumeSpellCallback = null;
                        }
                    }

                    const targetsLocal = resolveTargets();
                    const damageSummaryLines = [];

                    // Aplicar Efectos Activos de la actividad de ataque seleccionados
                    const checkedEffectElements = root.querySelectorAll(".not-dice-effect-checkbox:checked");
                    const appliedEffectNames = [];
                    if (checkedEffectElements.length > 0 && attackEffects.length > 0) {
                        for (const cb of checkedEffectElements) {
                            const effId = cb.dataset.effectId;
                            const eff = attackEffects.find(e => e.id === effId);
                            if (!eff) continue;

                            appliedEffectNames.push(eff.name);

                            for (const t of targetsLocal) {
                                const targetActor = t.actor || (t.document ? t.document.actor : null);
                                if (!targetActor) continue;

                                const effectData = foundry.utils.duplicate(eff.data);
                                delete effectData._id;
                                effectData.origin = item?.uuid || rollConfig?.subject?.uuid || null;
                                effectData.disabled = false;

                                if (eff.statuses?.length && (!effectData.statuses || effectData.statuses.length === 0)) {
                                    effectData.statuses = [...eff.statuses];
                                }

                                try {
                                    await targetActor.createEmbeddedDocuments("ActiveEffect", [effectData]);
                                    ui.notifications.info(`Not Dice | Estado aplicado: ${eff.name} en ${t.name}`);

                                    const statusNames = eff.statuses.map(s => globalThis.notDiceConstants?.statusES?.[s] || s).join(", ");
                                    const effectBadge = statusNames ? `${eff.name} (${statusNames})` : eff.name;
                                    damageSummaryLines.push(`
                                        <div style="display:flex; align-items:center; justify-content:space-between; padding:4px 8px; margin-bottom:4px; border:1px solid rgba(233,30,99,0.35); border-radius:6px; background:rgba(233,30,99,0.1); font-size:0.84em;">
                                            <span style="font-weight:700; color:#e91e63;"><i class="fas fa-bolt"></i> ${t.name}</span>
                                            <span style="color:inherit; font-weight:bold;">${effectBadge} aplicado</span>
                                        </div>
                                    `);
                                } catch (err) {
                                    (globalThis.notDiceLogger || console).error("Error aplicando efecto de ataque al objetivo", err);
                                }
                            }
                        }
                    }

                    if (damageParts.length === 0 && appliedEffectNames.length > 0) {
                        const actorSpeaker = ChatMessage.getSpeaker({ actor: item?.actor });
                        const targetNames = targetsLocal.map(t => t.name).join(", ");
                        ChatMessage.create({
                            speaker: actorSpeaker,
                            content: `
                                <div style="font-family:inherit; padding:8px 10px; border:1px solid rgba(233,30,99,0.35); border-radius:6px; background:rgba(233,30,99,0.08); text-align:center;">
                                    <h4 style="margin:0 0 6px 0; color:#e91e63;"><i class="fas fa-bolt"></i> ${item?.name || "Ataque"}: Efecto Aplicado</h4>
                                    <p style="margin:0; font-size:0.92em;"><strong>${targetNames}</strong> recibe el estado: <strong>${appliedEffectNames.join(", ")}</strong>.</p>
                                </div>
                            `
                        });
                    }

                    const applyMasteryChecked = root.querySelector("#mastery-cb")?.checked ?? false;
                    if (applyMasteryChecked && activeMastery) {
                        if (activeMastery.id === "sap") {
                            for (const t of targetsLocal) {
                                if (t.actor) {
                                    await globalThis.notDiceMasteries.applySapEffect(t.actor, item.actor, item);
                                }
                            }
                        } else if (activeMastery.id === "topple" || activeMastery.label.toLowerCase().includes("topple") || activeMastery.label.toLowerCase().includes("derribar")) {
                            for (const t of targetsLocal) {
                                if (t.actor) {
                                    await globalThis.notDiceMasteries.runToppleSave(t.actor, item.actor, item);
                                }
                            }
                        } else if (activeMastery.id === "push" || activeMastery.label.toLowerCase().includes("push") || activeMastery.label.toLowerCase().includes("empujar")) {
                            for (const t of targetsLocal) {
                                if (t.actor) {
                                    await globalThis.notDiceMasteries.runPushEffect(t.actor, item.actor, item);
                                }
                            }
                        } else if (activeMastery.id === "cleave" || activeMastery.label.toLowerCase().includes("cleave") || activeMastery.label.toLowerCase().includes("hender")) {
                            const masteryFlagKey = `lastCleave-${item.actor.id}`;
                            const lastTurn = item.actor.getFlag("not-dice", masteryFlagKey);
                            const currentTurn = game.combat
                                ? `${game.combat.id}-${game.combat.round ?? 0}-${game.combat.turn ?? 0}`
                                : Date.now();

                            const alreadyUsed = game.combat
                                ? lastTurn === currentTurn
                                : (typeof lastTurn === "number" && (Date.now() - lastTurn) < 6000);

                            if (alreadyUsed) {
                                ui.notifications.warn(`Not Dice | Ya activaste Hender (Cleave) este turno.`);
                            } else {
                                await item.actor.setFlag("not-dice", masteryFlagKey, currentTurn);
                                for (const t of targetsLocal) {
                                    if (t.actor) {
                                        await globalThis.notDiceMasteries.runCleaveEffect(t, item.actor, item);
                                    }
                                }
                            }
                        } else if (activeMastery.id === "nick" || activeMastery.label.toLowerCase().includes("nick") || activeMastery.label.toLowerCase().includes("mellar")) {
                            const masteryFlagKey = `lastNick-${item.actor.id}`;
                            const lastTurn = item.actor.getFlag("not-dice", masteryFlagKey);
                            const currentTurn = game.combat
                                ? `${game.combat.id}-${game.combat.round ?? 0}-${game.combat.turn ?? 0}`
                                : Date.now();

                            const alreadyUsed = game.combat
                                ? lastTurn === currentTurn
                                : (typeof lastTurn === "number" && (Date.now() - lastTurn) < 6000);

                            if (alreadyUsed) {
                                ui.notifications.warn(`Not Dice | Ya activaste Mellar (Nick) este turno.`);
                            } else {
                                const hasDualWielder = item.actor?.items?.some(i =>
                                    i.system?.identifier === "dual-wielder" ||
                                    i.name?.toLowerCase().includes("dual wielder") ||
                                    i.name?.toLowerCase().includes("combatiente a dos armas") ||
                                    i.name?.toLowerCase().includes("combatiente con dos armas")
                                ) || false;

                                const nickWeaponItem = item.actor?.itemTypes?.weapon?.find(w =>
                                    w.id !== item.id &&
                                    w.system.equipped &&
                                    (w.system.properties?.has("lgt") || (hasDualWielder && !w.system.properties?.has("2h")))
                                );

                                if (nickWeaponItem) {
                                    await item.actor.setFlag("not-dice", masteryFlagKey, currentTurn);
                                    const firstTarget = targetsLocal.find(t => t.actor);
                                    if (firstTarget) {
                                        await globalThis.notDiceMasteries.runNickEffect(firstTarget, item.actor, nickWeaponItem);
                                    }
                                } else {
                                    ui.notifications.warn(`Not Dice | No tienes un arma secundaria válida equipada para Mellar.`);
                                }
                            }
                        } else if (activeMastery.id !== "nick" && activeMastery.id !== "graze" && !activeMastery.label.toLowerCase().includes("rozar") && !activeMastery.label.toLowerCase().includes("graze")) {
                            for (const t of targetsLocal) {
                                if (t.actor) {
                                    let effectName = `Maestría: ${activeMastery.label} (${item.actor.name})`;
                                    if (activeMastery.id === "vex" || activeMastery.label.toLowerCase().includes("molestar")) {
                                        effectName = `Maestría: Molestar (${item.actor.name})`;
                                    }

                                    const existingEffects = globalThis.notDiceGetActorEffects(t.actor);
                                    const hasExisting = existingEffects.some(e => e.name === effectName || e.name === `Maestría: Vex (${item.actor.name})`);
                                    if (hasExisting) {
                                        (globalThis.notDiceLogger || console).debug(`${t.name} ya tiene el efecto ${effectName}.`);
                                        continue;
                                    }

                                    const isVex = (activeMastery.id === "vex" || activeMastery.label.toLowerCase().includes("molestar"));
                                    const isSlow = (activeMastery.id === "slow" ||
                                        activeMastery.label.toLowerCase().includes("ralentizar") ||
                                        activeMastery.label.toLowerCase().includes("frenar") ||
                                        activeMastery.label.toLowerCase().includes("lentitud"));

                                    const effectData = {
                                        name: effectName,
                                        img: item.img || "icons/svg/aura.svg",
                                        icon: item.img || "icons/svg/aura.svg",
                                        origin: item.uuid,
                                        duration: {},
                                        flags: {
                                            "not-dice": {
                                                isVexEffect: isVex,
                                                isSlowEffect: isSlow,
                                                appliedRound: game.combat?.round ?? 0,
                                                appliedTurn: game.combat?.turn ?? 0,
                                                appliedActorId: item.actor.id
                                            }
                                        }
                                    };

                                    if (isVex || isSlow) {
                                        effectData.duration.rounds = 99; // Evitar expiración prematura por el turno del objetivo
                                        if (activeMastery.id === "slow" ||
                                            activeMastery.label.toLowerCase().includes("ralentizar") ||
                                            activeMastery.label.toLowerCase().includes("frenar") ||
                                            activeMastery.label.toLowerCase().includes("lentitud")) {

                                            const hasExistingSlowWithChanges = existingEffects.some(e => {
                                                return notDiceIsSlowEffect(e) && e.changes && e.changes.length > 0;
                                            });

                                            if (!hasExistingSlowWithChanges) {
                                                effectData.changes = [
                                                    { key: "system.attributes.movement.walk", mode: 2, value: "-10" },
                                                    { key: "system.attributes.movement.fly", mode: 2, value: "-10" },
                                                    { key: "system.attributes.movement.swim", mode: 2, value: "-10" },
                                                    { key: "system.attributes.movement.climb", mode: 2, value: "-10" },
                                                    { key: "system.attributes.movement.burrow", mode: 2, value: "-10" }
                                                ];
                                            } else {
                                                effectData.changes = [];
                                            }
                                        }
                                    } else {
                                        effectData.duration.rounds = 1;
                                    }

                                    if (game.combat) {
                                        effectData.duration.startRound = game.combat.round;
                                        effectData.duration.startTurn = game.combat.turn;
                                    } else {
                                        effectData.duration.startTime = game.time.worldTime;
                                        effectData.duration.seconds = 6;
                                    }

                                    await t.actor.createEmbeddedDocuments("ActiveEffect", [effectData]);
                                    ui.notifications.info(`Not Dice | Maestría Aplicada: ${activeMastery.label} -> ${t.name}`);

                                    let masteryDesc = `Efecto de maestría aplicado sobre <strong>${t.name}</strong>.`;
                                    let iconClass = "fa-hand-fist";
                                    if (isVex) {
                                        masteryDesc = `El atacante obtiene ventaja en su próxima tirada de ataque contra este objetivo antes del final de su próximo turno.`;
                                        iconClass = "fa-crosshairs";
                                    } else if (isSlow) {
                                        masteryDesc = `La velocidad de movimiento del objetivo se reduce en 10 pies hasta el inicio del próximo turno del atacante.`;
                                        iconClass = "fa-person-running";
                                    }

                                    await globalThis.notDiceMasteries?.postMasteryChat?.({
                                        attacker: item.actor,
                                        target: t,
                                        masteryName: activeMastery.label,
                                        description: masteryDesc,
                                        icon: iconClass,
                                        weaponName: item.name
                                    });
                                }
                            }
                        }
                    }

                    if (isGuidingBolt) {
                        for (const t of targetsLocal) {
                            if (t.actor) {
                                const gbEffectData = {
                                    name: `Saeta Guía (${item.actor.name})`,
                                    img: item.img || "icons/svg/sun.svg",
                                    icon: item.img || "icons/svg/sun.svg",
                                    origin: item.uuid,
                                    duration: { rounds: 1 }
                                };
                                if (game.combat) {
                                    gbEffectData.duration.startRound = game.combat.round;
                                    gbEffectData.duration.startTurn = game.combat.turn;
                                } else {
                                    gbEffectData.duration.startTime = game.time.worldTime;
                                }
                                await t.actor.createEmbeddedDocuments("ActiveEffect", [gbEffectData]);
                            }
                        }
                    }

                    for (const t of targetsLocal) {
                        if (t.actor) {
                            const hpBefore = Number(t.actor.system?.attributes?.hp?.value ?? 0);
                            const hasHeavyArmorMaster = t.actor.items?.some(i => {
                                const n = (i.name || "").toLowerCase();
                                return i.type === "feat" && (n.includes("heavy armor master") || n.includes("maestro en armadura pesada") || n.includes("maestro de armadura pesada"));
                            });

                            let finalValues = [];
                            if (isDamage) {
                                for (const tv of totalValues) {
                                    const partMultRaw = root.querySelector(`[name='target-multiplier-${t.id}-part-${tv.index}']`)?.value || "1";
                                    let partMult = parseFloat(partMultRaw);
                                    if (isNaN(partMult)) partMult = 1;
                                    finalValues.push({ ...tv, value: Math.floor(tv.value * partMult) });
                                }
                            } else {
                                finalValues = totalValues;
                            }

                            if (hasHeavyArmorMaster) {
                                const targetProf = Number(t.actor.system?.attributes?.prof) || 2;
                                const physicalTypes = new Set(["bludgeoning", "piercing", "slashing"]);
                                finalValues = finalValues.map(tv => {
                                    if (physicalTypes.has(tv.type) && tv.value > 0) {
                                        const reduced = Math.max(0, tv.value - targetProf);
                                        ui.notifications.info(`Not Dice | Armadura Pesada: -${targetProf} daño (${tv.type}) en ${t.name}`);
                                        return { ...tv, value: reduced };
                                    }
                                    return tv;
                                });
                            }

                            // Group damages by type to prevent Foundry from ignoring duplicate types
                            const groupedValuesMap = new Map();
                            for (const fv of finalValues) {
                                const tKey = fv.type || "none";
                                if (groupedValuesMap.has(tKey)) {
                                    groupedValuesMap.get(tKey).value += (Number(fv.value) || 0);
                                } else {
                                    groupedValuesMap.set(tKey, { value: Number(fv.value) || 0, type: fv.type });
                                }
                            }
                            const groupedFinalValues = Array.from(groupedValuesMap.values());

                            if (groupedFinalValues.length > 0) {
                                await t.actor.applyDamage(groupedFinalValues, { ignore: true });
                            }

                            const hpAfter = Number(t.actor.system?.attributes?.hp?.value ?? 0);
                            const totalApplied = groupedFinalValues.reduce((acc, entry) => acc + (Number(entry?.value) || 0), 0);
                            const hasHealingType = finalValues.some(entry => String(entry?.type || "").toLowerCase() === "healing");
                            const operator = hasHealingType ? "+" : "-";
                            const amount = Math.abs(totalApplied);
                            const palette = hasHealingType
                                ? { fg: "#166534", accent: "#16a34a", bg: "rgba(22,101,52,0.12)", border: "rgba(22,101,52,0.35)" }
                                : { fg: "#991b1b", accent: "#dc2626", bg: "rgba(153,27,27,0.12)", border: "rgba(153,27,27,0.35)" };

                            let masteryBadge = "";
                            if (activeMastery && applyMasteryChecked) {
                                const badgeColor = activeMastery.id === "sap" ? "#ff5252" : "#ba68c8";
                                const badgeBg = activeMastery.id === "sap" ? "rgba(197,34,31,0.15)" : "rgba(106,27,154,0.15)";
                                const badgeBorder = activeMastery.id === "sap" ? "rgba(197,34,31,0.3)" : "rgba(106,27,154,0.3)";
                                masteryBadge = ` <span style="font-size:0.75em; background:${badgeBg}; color:${badgeColor}; padding:2px 6px; border-radius:8px; border:1px solid ${badgeBorder}; font-weight:bold; margin-left:4px;">${activeMastery.label}</span>`;
                            }

                            damageSummaryLines.push(`
                                <div style="display:flex; flex-direction:column; padding:6px 8px; margin-bottom:4px; border:1px solid ${palette.border}; border-radius:6px; background:${palette.bg}; font-size:0.84em; line-height:1.2;">
                                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                                        <span style="font-weight:700; color:${palette.fg}; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${t.name}${masteryBadge}</span>
                                        <span style="color:inherit; opacity:0.9; white-space:nowrap;">${hpBefore} pv</span>
                                        <span style="color:${palette.accent}; font-weight:800; white-space:nowrap;">${operator} ${amount} pv</span>
                                        <span style="color:inherit; opacity:0.9; white-space:nowrap;">${hpAfter} pv</span>
                                    </div>
                                </div>
                            `);
                        }
                    }

                    if (damageSummaryLines.length > 0) {
                        if (isAttackAct && typeof notDicePlayAnimaterOnDamage === "function") {
                            await notDicePlayAnimaterOnDamage({
                                item,
                                attackerToken,
                                attackerActor,
                                targets: targetsLocal,
                                attackRollMessageId
                            });
                        }
                        const gmWhisper = game.users.filter(u => u.isGM).map(u => u.id);
                        ChatMessage.create({
                            style: CONST.CHAT_MESSAGE_STYLES.OTHER,
                            whisper: gmWhisper,
                            speaker: { alias: " " },
                            flags: { "not-dice": { hideHeader: true } },
                            content: `<div style="font-size:0.88em; line-height:1.2; padding:2px 2px;">${damageSummaryLines.join("")}</div>`
                        });
                    }

                    // --- Mensaje resumen público: barra de daño total ---
                    if (damageParts.length > 0) {
                        try {
                            const grandTotal = totalValues.reduce((acc, tv) => acc + (Number(tv.value) || 0), 0);
                        // Calcular max y min combinados de todas las fórmulas de daño
                        let combinedMax = 0;
                        let combinedMin = 0;
                        for (const part of damageParts) {
                            let formula = part.formula;
                            if (part.isCritical || isAttackCrit || isSpellCrit) {
                                formula = doubleDice(formula);
                            }
                            const tempRoll = new Roll(formula);
                            // Parsear los términos de la fórmula sin evaluar
                            let sign = 1;
                            for (const term of tempRoll.terms) {
                                if (term.operator) {
                                    sign = term.operator === "-" ? -1 : 1;
                                } else if (term.faces && term.number) {
                                    combinedMax += sign * term.number * term.faces;
                                    combinedMin += sign * term.number;
                                } else if (typeof term.number === "number") {
                                    combinedMax += sign * term.number;
                                    combinedMin += sign * term.number;
                                }
                            }
                        }

                        const range = combinedMax - combinedMin;
                        const pct = range > 0 ? Math.round(((grandTotal - combinedMin) / range) * 100) : 100;
                        const pctClamped = Math.max(0, Math.min(100, pct));

                        let barColor;
                        let containerStyle = "position:relative; overflow:hidden; border-radius:6px; border:1px solid rgba(128,128,128,0.3); font-family:inherit;";
                        if (pctClamped >= 100) {
                            barColor = "linear-gradient(180deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0) 50%, rgba(0,0,0,0.1) 100%), linear-gradient(90deg, #bf953f 0%, #fcf6ba 25%, #b38728 50%, #fbf5b7 75%, #aa771c 100%)";
                            containerStyle = "position:relative; overflow:hidden; border-radius:6px; border:1px solid #d4af37; box-shadow: 0 0 12px rgba(212, 175, 55, 0.45); font-family:inherit; background: rgba(30, 25, 10, 0.35);";
                        } else if (pctClamped >= 86) {
                            barColor = "linear-gradient(180deg, rgba(255,255,255,0.25) 0%, rgba(255,255,255,0) 50%, rgba(0,0,0,0.1) 100%), linear-gradient(90deg, #8a8a8a 0%, #e0e0e0 25%, #8a8a8a 50%, #f0f0f0 75%, #7e7e7e 100%)";
                            containerStyle = "position:relative; overflow:hidden; border-radius:6px; border:1px solid #a0a0a0; box-shadow: 0 0 12px rgba(192, 192, 192, 0.45); font-family:inherit; background: rgba(30, 30, 30, 0.25);";
                        } else if (pctClamped >= 51) {
                            barColor = "rgba(76, 175, 80, 0.45)";
                        } else if (pctClamped >= 26) {
                            barColor = "rgba(255, 193, 7, 0.45)";
                        } else {
                            barColor = "rgba(244, 67, 54, 0.4)";
                        }

                        const barContent = `
                            <style>
                                @keyframes notDiceShimmer {
                                    0% { background-position: -150% 0; }
                                    100% { background-position: 150% 0; }
                                }
                                .not-dice-shimmer-effect {
                                    background: linear-gradient(120deg, rgba(255,255,255,0) 35%, rgba(255,255,255,0.45) 50%, rgba(255,255,255,0) 65%);
                                    background-size: 250% 100%;
                                    animation: notDiceShimmer 4s infinite linear;
                                }
                            </style>
                            <div style="${containerStyle}">
                                <div style="position:absolute; top:0; left:0; height:100%; width:${pctClamped}%; background:${barColor}; transition:width 0.3s;">
                                    ${(pctClamped >= 86) ? '<div class="not-dice-shimmer-effect" style="position:absolute; top:0; left:0; width:100%; height:100%; mix-blend-mode:overlay; pointer-events:none;"></div>' : ''}
                                </div>
                                <div style="position:relative; display:flex; align-items:center; justify-content:center; padding:8px 14px; gap:8px; text-shadow: ${(pctClamped >= 86) ? '0 1px 2px rgba(0,0,0,0.9), 0 2px 4px rgba(0,0,0,0.9), 0 0 8px rgba(0,0,0,0.8)' : 'none'}; color: ${(pctClamped >= 86) ? '#fff' : 'inherit'};">
                                    <i class="fas fa-burst" style="font-size:1.1em; opacity:0.85;"></i>
                                    <span style="font-size:1.6em; font-weight:900;">${grandTotal}</span>
                                    <span style="font-size:0.85em; opacity:0.9; font-weight:700;">/ (${combinedMin} - ${combinedMax})</span>
                                </div>
                            </div>
                        `;

                        const hasDice = damageParts.some(part => /\b\d*d\d+/i.test(part.formula));
                        if (hasDice) {
                            const actorSpeaker = ChatMessage.getSpeaker({ actor: actor });
                            await ChatMessage.create({
                                style: CONST.CHAT_MESSAGE_STYLES.OTHER,
                                speaker: actorSpeaker,
                                    flags: { "not-dice": { hideHeader: true, damageSummaryBar: true } },
                                    content: barContent
                                });
                            }
                        } catch (barErr) {
                            (globalThis.notDiceLogger || console).error("Error creating total damage bar", barErr);
                        }
                    }

                    // Topple Dialog moved to runToppleSave in masteries.js
                } else {
                    // Cuando es Falla (isDamage === false)
                    const applyMasteryChecked = root.querySelector("#mastery-cb")?.checked ?? false;
                    if (applyMasteryChecked && activeMastery && (activeMastery.id === "graze" || activeMastery.label.toLowerCase().includes("rozar") || activeMastery.label.toLowerCase().includes("graze"))) {
                        const targetsLocal = resolveTargets();
                        const missedTargets = targetsLocal;
                        if (missedTargets.length > 0) {
                            const getAbilityUsed = (itm) => {
                                if (!itm || !itm.actor) return "str";
                                const act = itm.actor;
                                if (itm.system.ability) return itm.system.ability;
                                const actionType = itm.system.actionType;
                                const properties = itm.system.properties;

                                if (properties?.has?.("fin")) {
                                    const str = act.system.abilities?.str?.mod ?? 0;
                                    const dex = act.system.abilities?.dex?.mod ?? 0;
                                    return dex > str ? "dex" : "str";
                                }

                                if (actionType === "rwg" || actionType === "rsb") {
                                    return "dex";
                                }
                                return "str";
                            };

                            const ability = getAbilityUsed(item);
                            const abilityMod = Math.max(0, item.actor.system?.abilities?.[ability]?.mod ?? 0);
                            const damageType = damageParts[0]?.type || item.system.damage?.parts?.[0]?.[1] || "slashing";

                            const targetIds = missedTargets.map(t => t.id).join(",");
                            const targetNames = missedTargets.map(t => t.name).join(", ");

                            const whisperUsers = game.users.filter(u => u.isGM || item.actor.testUserPermission(u, "OWNER")).map(u => u.id);

                            await ChatMessage.create({
                                whisper: whisperUsers,
                                content: `
                                    <div class="not-dice-graze-card" style="text-align:center; padding:10px; font-family:inherit;">
                                        <h3 style="margin-bottom:5px; color:#ba68c8;"><i class="fas fa-bullseye"></i> Maestría: Rozar (Graze)</h3>
                                        <p style="font-size:0.9em; margin-bottom:10px;">El ataque falló contra <strong>${targetNames}</strong>. ¿Deseas aplicar Rozar?</p>
                                        <button class="not-dice-graze-apply-btn" 
                                                data-attacker-id="${item.actor.id}" 
                                                data-target-ids="${targetIds}" 
                                                data-ability-mod="${abilityMod}" 
                                                data-damage-type="${damageType}" 
                                                data-weapon-name="${item.name}" 
                                                data-weapon-uuid="${item.uuid}" 
                                                style="background: rgba(106,27,154,0.1); border: 1px solid #ba68c8; color: #ba68c8; font-weight: bold; padding: 6px; border-radius:4px; cursor:pointer; width:100%; transition: all 0.2s;">
                                            <i class="fas fa-gavel"></i> Aplicar Rozar (Daño: ${abilityMod} ${damageType})
                                        </button>
                                    </div>
                                `
                            });
                        }
                    }
                }
                return { total: totalValues.reduce((acc, curr) => acc + curr.value, 0) };
            };

            const getDamageRequestTargets = (root, forcedTargetIds = null) => {
                const targetIds = [];
                const targetMultipliers = {};
                const forcedSet = forcedTargetIds ? new Set(forcedTargetIds) : null;

                root.querySelectorAll("select[name^='target-multiplier-']").forEach(select => {
                    const match = select.name.match(/target-multiplier-([^-]+)-part/);
                    if (!match) return;
                    const tId = match[1];
                    if (forcedSet && !forcedSet.has(tId)) return;

                    const mult = parseFloat(select.value);
                    if (mult > 0 || mult === -1) {
                        if (!targetIds.includes(tId)) targetIds.push(tId);
                        if (targetMultipliers[tId] === undefined) targetMultipliers[tId] = mult;
                    }
                });

                if (targetIds.length === 0) return null;
                return { targetIds, targetMultipliers };
            };

            const sendDamageRequestToPlayer = async (root, forcedTargetIds = null) => {
                if (!canRequestPlayerDamage) return false;

                const reqBtn = root.querySelector("#not-dice-btn-request-damage-attack");
                if (!reqBtn || reqBtn.dataset.sent === "true") return false;

                const reqUserId = reqBtn.dataset.user;
                const reqUuid = reqBtn.dataset.uuid;
                const formulas = damageParts.map(p => p.formula).join("||");
                const damagePartsPayload = damageParts.map(p => ({
                    formula: p.formula,
                    type: p.type || "",
                    availableTypes: Array.isArray(p.availableTypes) ? p.availableTypes : []
                }));

                const requestTargets = getDamageRequestTargets(root, forcedTargetIds);
                if (!requestTargets) return false;

                const targetIdsStr = requestTargets.targetIds.join(",");
                const multipliersStr = JSON.stringify(requestTargets.targetMultipliers).replace(/"/g, '&quot;');
                const damagePartsStr = JSON.stringify(damagePartsPayload).replace(/"/g, '&quot;');

                await ChatMessage.create({
                    whisper: [reqUserId],
                    content: `
                        <div class="not-dice-damage-request" style="text-align:center; padding:10px;">
                            <h3 style="margin-bottom:5px;">Daño de ${item.name}</h3>
                            <p style="font-size:0.9em; margin-bottom:10px;">El GM solicita tu tirada de daño.</p>
                            <button class="not-dice-roll-spell-damage" data-uuid="${reqUuid}" data-formulas="${formulas}" data-damage-parts="${damagePartsStr}" data-targets="${targetIdsStr}" data-multipliers="${multipliersStr}" data-is-nick-attack="${isNickAttack}" data-is-cleave-attack="${isCleaveAttack}" style="background: rgba(197,34,31,0.1); border: 1px solid #d32f2f; color: #ff5252; font-weight: bold; padding: 6px; border-radius:4px; cursor:pointer; width:100%;">
                                <i class="fas fa-dice-d20"></i> Lanzar Daño
                            </button>
                        </div>
                    `
                });

                reqBtn.innerHTML = "<i class='fas fa-check'></i> Solicitud Enviada";
                reqBtn.disabled = true;
                reqBtn.dataset.sent = "true";
                reqBtn.style.opacity = "0.6";
                reqBtn.style.cursor = "not-allowed";

                return true;
            };

            const notDiceVersion = game.modules.get("not-dice")?.version || "";

            // --- Handlers for interactive UI ---
            const onRenderComplete = (element) => {
                const root = element instanceof HTMLElement ? element : element[0];

                // --- Auto-roll dados o valor fijo si es curación pura ---
                if (isHealingOnly) {
                    setTimeout(async () => {
                        const rollData = typeof item?.getRollData === "function" ? item.getRollData() : {};
                        for (const part of damageParts) {
                            const hasDice = /(\d*)d(\d+)/i.test(part.formula);
                            if (hasDice) {
                                // Si tiene tirada de dados, lanzamos los dados haciendo clic en el botón de tirar daño
                                const btn = root.querySelector(`.roll-damage-btn[data-index='${part.index}']`);
                                if (btn) btn.click();
                            } else {
                                // Si no tiene dados, evaluamos el valor fijo y lo ponemos directamente en el resultado (sin toMessage)
                                try {
                                    const r = await new Roll(part.formula, rollData).evaluate();
                                    const total = r.total;
                                    const inputTotal = root.querySelector(`[name='total-${part.index}']`);
                                    if (inputTotal) {
                                        inputTotal.value = total;
                                    }
                                } catch (err) {
                                    (globalThis.notDiceLogger || console).error("Error evaluando valor fijo de curación:", err);
                                    const parsed = parseInt(part.formula);
                                    if (!isNaN(parsed)) {
                                        const inputTotal = root.querySelector(`[name='total-${part.index}']`);
                                        if (inputTotal) inputTotal.value = parsed;
                                    }
                                }
                            }
                        }
                    }, 150);
                }


                const attackRollBoxNode = root.querySelector(".not-dice-attack-roll-box");

                // Aplica el color temático (verde para ventaja, rojo para desventaja, neutro si normal) a TODA la ventana de diálogo
                const applyFullDialogTheme = (mode) => {
                    const winEl = root.closest?.(".window-app, .application, .dialog") || root;
                    const winContent = winEl.querySelector?.(".window-content") || root;
                    const wrapperEl = root.querySelector?.(".not-dice-dialog-content-wrapper");

                    let bg = "";
                    let border = "";
                    let glow = "";
                    if (mode === "advantage") {
                        bg = "rgba(19, 115, 51, 0.18)";
                        border = "rgba(76, 175, 80, 0.55)";
                        glow = "0 0 16px rgba(76, 175, 80, 0.35)";
                    } else if (mode === "disadvantage") {
                        bg = "rgba(197, 34, 31, 0.18)";
                        border = "rgba(255, 82, 82, 0.55)";
                        glow = "0 0 16px rgba(255, 82, 82, 0.35)";
                    }

                    if (winContent) {
                        winContent.style.backgroundColor = bg || "";
                        winContent.style.transition = "background-color 0.3s ease, border-color 0.3s ease";
                    }
                    if (winEl && winEl !== winContent) {
                        if (border) {
                            winEl.style.borderColor = border;
                            winEl.style.boxShadow = glow;
                        } else {
                            winEl.style.borderColor = "";
                            winEl.style.boxShadow = "";
                        }
                    }
                    if (wrapperEl) {
                        wrapperEl.style.backgroundColor = bg ? "rgba(255, 255, 255, 0.03)" : "transparent";
                        wrapperEl.style.borderColor = border || "transparent";
                    }
                };

                // Inicializar el tema de toda la ventana al renderizar
                if (isAttackAct) {
                    applyFullDialogTheme(attackAdvantageEval.mode);
                }

                const setAttackButtonsDisabled = (isDisabled) => {
                    const buttons = root.querySelectorAll(".not-dice-attack-disadvantage-btn, .not-dice-attack-advantage-btn");
                    buttons.forEach(btn => {
                        btn.disabled = isDisabled;
                        btn.style.opacity = isDisabled ? "0.6" : "1";
                        btn.style.cursor = isDisabled ? "not-allowed" : "pointer";
                    });
                };

                const rerenderAttackRollState = () => {
                    if (!attackRollBoxNode || !attackRollState) return;
                    const display = buildAttackRollDisplay(attackRollState);
                    attackRollBoxNode.innerHTML = display.contentHtml;
                    attackRollBoxNode.setAttribute("style", display.boxStyle);

                    const headerBox = root.querySelector(".not-dice-attack-header-box");
                    if (headerBox) {
                        if (attackRollState.mode === "advantage") {
                            headerBox.style.background = "rgba(19, 115, 51, 0.2)";
                            headerBox.style.borderColor = "rgba(76, 175, 80, 0.5)";
                        } else if (attackRollState.mode === "disadvantage") {
                            headerBox.style.background = "rgba(197, 34, 31, 0.2)";
                            headerBox.style.borderColor = "rgba(255, 82, 82, 0.5)";
                        } else {
                            headerBox.style.background = attackBoxBg;
                            headerBox.style.borderColor = attackBoxBorder;
                        }
                    }

                    // Sincronizar checkboxes de efectos de ataque con el resultado de impacto/fallo
                    const currentHitTargetIds = getHitTargetIds();
                    const isNowHit = targets.length === 0 || currentHitTargetIds.length > 0;
                    const hitBadge = root.querySelector(".not-dice-effects-hit-badge");
                    if (hitBadge) {
                        hitBadge.innerHTML = isNowHit
                            ? `<i class="fas fa-check-circle" style="color:#4caf50;"></i> Acertado: Se aplicará al confirmar`
                            : `<i class="fas fa-times-circle" style="color:#ff5252;"></i> Fallado: Desactivado`;
                        hitBadge.style.background = isNowHit ? "rgba(19,115,51,0.15)" : "rgba(197,34,31,0.15)";
                        hitBadge.style.color = isNowHit ? "#4caf50" : "#ff5252";
                        hitBadge.style.borderColor = isNowHit ? "rgba(19,115,51,0.3)" : "rgba(197,34,31,0.3)";
                    }

                    root.querySelectorAll(".not-dice-effect-checkbox").forEach(cb => {
                        if (cb.dataset.userModified !== "true") {
                            cb.checked = isNowHit;
                            const card = cb.closest(".not-dice-attack-effect-card");
                            if (card) {
                                card.style.borderColor = isNowHit ? "rgba(233,30,99,0.45)" : "var(--color-border-light-2, #ccc)";
                                card.style.background = isNowHit ? "rgba(233,30,99,0.08)" : "rgba(127,127,127,0.06)";
                            }
                        }
                    });

                    // Sincronizar el tema de toda la ventana del diálogo cuando el usuario cambia manualmente el modo
                    applyFullDialogTheme(attackRollState.mode !== "normal" ? attackRollState.mode : attackAdvantageEval.mode);
                };

                let isApplyingManualAttackMode = false;
                const applyManualAttackMode = async (mode) => {
                    if (isApplyingManualAttackMode) return;
                    if (!attackRollState || !attackRollBoxNode) return;
                    setAttackButtonsDisabled(true);
                    try {
                        isApplyingManualAttackMode = true;
                        const targetMode = (attackRollState.mode === mode) ? "normal" : mode;
                        let extraD20 = attackRollState.extraD20;
                        if (targetMode !== "normal" && extraD20 == null) {
                            const sign = attackRollState.bonus >= 0 ? "+" : "-";
                            const bonusFormula = `1d20 ${sign} ${Math.abs(attackRollState.bonus)}`;
                            const extraRoll = await new Roll(bonusFormula).evaluate();
                            extraD20 = extraRoll.total - attackRollState.bonus;
                            const actorSpeaker = ChatMessage.getSpeaker({ actor: item?.actor });
                            const modeLabel = targetMode === "advantage" ? "Ventaja" : "Desventaja";
                            const tempSelected = targetMode === "advantage"
                                ? Math.max(attackRollState.originalD20, extraD20)
                                : Math.min(attackRollState.originalD20, extraD20);
                            const tempTotal = tempSelected + attackRollState.bonus;
                            await extraRoll.toMessage({
                                speaker: actorSpeaker,
                                flavor: `<strong>Tirada de Ataque: ${item?.name || "Ataque"}</strong> (${modeLabel})<br>Original: ${attackRollState.originalD20} | Segundo dado: ${extraD20} | Elegido: <strong>${tempSelected}</strong> | Total: <strong>${tempTotal}</strong>`
                            });
                        }

                        const selectedD20 = targetMode === "advantage"
                            ? Math.max(attackRollState.originalD20, extraD20 ?? attackRollState.originalD20)
                            : targetMode === "disadvantage"
                                ? Math.min(attackRollState.originalD20, extraD20 ?? attackRollState.originalD20)
                                : attackRollState.originalD20;
                        const total = selectedD20 + attackRollState.bonus;
                        const isCrit = selectedD20 === 20;
                        isAttackCrit = isCrit;
                        for (const p of damageParts) {
                            p.isCritical = isCrit;
                        }

                        attackRollState = {
                            ...attackRollState,
                            mode: targetMode,
                            extraD20
                        };
                        rerenderAttackRollState();

                        // Enviar solicitud automática de daño al chat si corresponde y el ataque ahora impacta
                        const autoRequestOnHit = game.settings.get("not-dice", "enableAutoDamageRequestOnHit");
                        const reqBtn = root.querySelector("#not-dice-btn-request-damage-attack");
                        if (autoRequestOnHit && canRequestPlayerDamage && reqBtn) {
                            const hitTargetIds = getHitTargetIds();
                            if (hitTargetIds.length > 0) {
                                const sent = await sendDamageRequestToPlayer(root, hitTargetIds);
                                if (sent) {
                                    ui.notifications.info("Not Dice | Solicitud de daño enviada automáticamente al jugador (ataque acertado por ventaja/desventaja).");
                                }
                            }
                        }
                    } catch (err) {
                        (globalThis.notDiceLogger || console).error("Error applying manual advantage/disadvantage", err);
                    } finally {
                        isApplyingManualAttackMode = false;
                        setAttackButtonsDisabled(false);
                    }
                };

                const registerChatAttackModeHandler = () => {
                    globalThis._notDiceAttackModeHandlers = globalThis._notDiceAttackModeHandlers || {};
                    if (item?.uuid) globalThis._notDiceAttackModeHandlers[item.uuid] = applyManualAttackMode;
                    if (attackRollMessageId) globalThis._notDiceAttackModeHandlers[`msg:${attackRollMessageId}`] = applyManualAttackMode;
                };

                if (attackRollState && attackRollBoxNode) {
                    root.addEventListener("click", async (ev) => {
                        const disBtn = ev.target.closest(".not-dice-attack-disadvantage-btn");
                        const advBtn = ev.target.closest(".not-dice-attack-advantage-btn");
                        if (disBtn) {
                            ev.preventDefault();
                            await applyManualAttackMode("disadvantage");
                        } else if (advBtn) {
                            ev.preventDefault();
                            await applyManualAttackMode("advantage");
                        }
                    });
                    registerChatAttackModeHandler();
                }

                // Listeners manuales para los checkboxes de efectos de ataque
                root.querySelectorAll(".not-dice-effect-checkbox").forEach(cb => {
                    cb.addEventListener("change", () => {
                        cb.dataset.userModified = "true";
                        const card = cb.closest(".not-dice-attack-effect-card");
                        if (card) {
                            if (cb.checked) {
                                card.style.borderColor = "rgba(233,30,99,0.45)";
                                card.style.background = "rgba(233,30,99,0.08)";
                            } else {
                                card.style.borderColor = "var(--color-border-light-2, #ccc)";
                                card.style.background = "rgba(127,127,127,0.06)";
                            }
                        }
                    });
                });

                // --- HOVER PARA LA DESCRIPCION DEL ATAQUE ---
                const attackImgHover = root.querySelector(".not-dice-attack-img-hover");
                if (attackImgHover) {
                    attackImgHover.addEventListener("click", async (ev) => {
                        ev.preventDefault();
                        ev.stopPropagation();
                        const descId = attackImgHover.dataset.descId;
                        const hoverBox = root.querySelector(`#${descId}`);
                        if (!hoverBox) return;

                        if (hoverBox.style.display === "none") {
                            hoverBox.style.display = "block";
                            if (!hoverBox.dataset.translated) {
                                hoverBox.dataset.translated = "true";
                                let description = "";
                                if (item) {
                                    if (globalThis.notDiceEnrichDescription) {
                                        description = await globalThis.notDiceEnrichDescription(item);
                                    } else {
                                        description = item?.system?.description?.value || "<p>Sin descripción.</p>";
                                    }
                                } else {
                                    description = "<p>Sin descripción.</p>";
                                }
                                hoverBox.innerHTML = description;
                                if (globalThis.notDiceTranslateAndUpdate) {
                                    globalThis.notDiceTranslateAndUpdate(description, descId);
                                }
                            }
                        } else {
                            hoverBox.style.display = "none";
                        }
                    });

                    const middleSection = attackImgHover.parentElement;
                    if (middleSection) {
                        middleSection.addEventListener("mouseleave", () => {
                            const descId = attackImgHover.dataset.descId;
                            const hoverBox = root.querySelector(`#${descId}`);
                            if (hoverBox && hoverBox.style.display === "block") {
                                hoverBox.style.display = "none";
                            }
                        });
                    }
                }
                // ---------------------------------------------

                root.querySelectorAll("select[name^='type-']").forEach(select => {
                    select.addEventListener("change", (ev) => {
                        const newType = ev.currentTarget.value;
                        const partIndexMatch = ev.currentTarget.name.match(/type-(\d+)/);
                        const partIndex = partIndexMatch ? partIndexMatch[1] : null;

                        if (partIndex !== null) {
                            targets.forEach(t => {
                                let baseMult = passedMultipliers[t.id] !== undefined ? passedMultipliers[t.id] : 1;
                                let detectedMultiplier = 1;
                                const traits = t.actor?.system?.traits;
                                if (traits) {
                                    if (traits.di?.value?.has(newType)) detectedMultiplier = 0;
                                    else if (traits.dv?.value?.has(newType)) detectedMultiplier = 2;
                                    else if (traits.dr?.value?.has(newType)) detectedMultiplier = 0.5;
                                }
                                detectedMultiplier = detectedMultiplier * baseMult;
                                const targetSelect = root.querySelector(`select[name='target-multiplier-${t.id}-part-${partIndex}']`);
                                if (targetSelect) targetSelect.value = detectedMultiplier;
                            });
                        }

                        const style = damageStyle[newType] || { color: "inherit" };
                        ev.currentTarget.style.color = style.color;
                    });
                });

                const doubleDice = (formula) => {
                    return formula.replace(/(\d+)d(\d+)/g, (match, num, sides) => {
                        return `${parseInt(num) * 2}d${sides}`;
                    });
                };

                const executeDamageRoll = async (baseFormula, isCrit, idx) => {
                    let formula = baseFormula;
                    if (isCrit) formula = doubleDice(formula);

                    const isGwf = root.querySelector(`#gwf-${idx}`)?.checked;
                    const selectedType = root.querySelector(`[name='type-${idx}']`)?.value || damageParts.find(p => p.index == idx)?.type;

                    if (isGwf && globalThis.notDiceEspeciales) {
                        formula = globalThis.notDiceEspeciales.applyGreatWeaponFightingFormula(formula);
                    }

                    const flavorBase = isCrit ? "Daño Crítico" : "Daño Base";
                    const itemName = item?.name || "Ataque";
                    const damageLabelConfig = CONFIG.DND5E.damageTypes[selectedType];
                    const damageLabel = damageLabelConfig ? (damageLabelConfig.label || selectedType) : (selectedType || "Sin tipo");

                    const actorSpeaker = ChatMessage.getSpeaker({ actor: actor });

                    let extraMods = [];
                    if (isGwf) extraMods.push("Armas a Dos Manos");
                    if (hasPiercer && selectedType === "piercing") extraMods.push("Perforador");

                    const modsString = extraMods.length > 0 ? ` (${extraMods.join(" | ")})` : "";
                    
                    const itemFlavor = itemName ? ` - ${itemName}` : "";
                    const finalFlavor = `<strong>${flavorBase}${itemFlavor}</strong><br><span style="font-size: 0.9em; opacity: 0.8;">Tipo: ${damageLabel}${modsString}</span>`;

                    const buildPiercerButtons = (r, dmgIdx) => {
                        if (!hasPiercer || selectedType !== "piercing") return "";
                        let buttonsHtml = '<div style="display: flex; gap: 4px; flex-wrap: wrap; margin-top: 8px;">';
                        buttonsHtml += '<div style="width: 100%; font-size: 0.9em; font-weight: bold; margin-bottom: 4px; color: inherit;">Perforador:</div>';
                        r.dice.forEach(die => {
                            die.results.forEach(res => {
                                buttonsHtml += `<button type="button" class="not-dice-piercer-reroll" data-uuid="${item.uuid}" data-idx="${dmgIdx}" data-faces="${die.faces}" data-original="${res.result}" data-damage-type="${selectedType}" style="width: 28px; height: 28px; padding: 0; font-weight: bold; border: 1px solid var(--color-border-light-2, #ccc); border-radius: 4px; background: rgba(127,127,127,0.1); color: inherit; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 1.1em;" title="d${die.faces}">${res.result}</button>`;
                            });
                        });
                        buttonsHtml += '</div>';
                        return buttonsHtml;
                    };

                    const buildSavageButton = (r, dmgIdx) => {
                        const part = damageParts.find(p => p.index == dmgIdx);
                        const isWeaponDmg = part ? part.weaponDamage !== false : true;
                        const firstWeaponPart = damageParts.find(p => p.weaponDamage !== false);
                        if (!hasSavageAttacker || isSavageUsed || !isWeaponDmg || (firstWeaponPart && firstWeaponPart.index != dmgIdx)) return "";
                        return `<div style="margin-top:8px;"><button type="button" class="not-dice-savage-reroll" data-uuid="${item.uuid}" data-idx="${dmgIdx}" data-formula="${btoa(formula)}" data-flavor="${btoa(flavorBase)}" data-damagelabel="${btoa(damageLabel)}" data-mods="${btoa(modsString)}" data-original="${r.total}" data-damage-type="${selectedType}" style="width:100%; font-weight:bold; padding:4px; border:1px solid rgba(197,34,31,0.5); border-radius:4px; background:rgba(197,34,31,0.1); color:#ff5252; cursor:pointer;"><i class="fas fa-paw"></i> A (relanza el daño)</button></div>`;
                    };

                    const rollObj = new Roll(formula);
                    if (globalThis.notDiceApplyColorset) globalThis.notDiceApplyColorset(rollObj, selectedType);
                    const r = await rollObj.evaluate();
                    await r.toMessage({ flavor: `${finalFlavor}${buildPiercerButtons(r, idx)}${buildSavageButton(r, idx)}`, speaker: actorSpeaker });

                    return r.total;
                };

                const btnRollAllNormal = root.querySelector("#not-dice-btn-roll-all-normal");
                if (btnRollAllNormal) {
                    btnRollAllNormal.addEventListener("click", async (ev) => {
                        ev.preventDefault();
                        for (const part of damageParts) {
                            if (part.formula) {
                                try {
                                    const total = await executeDamageRoll(part.formula, false, part.index);
                                    const inputTotal = root.querySelector(`[name='total-${part.index}']`);
                                    if (inputTotal) inputTotal.value = total;
                                    part.isCritical = false;
                                } catch (err) { (globalThis.notDiceLogger || console).error("Error rolling normal damage", err); }
                            }
                        }
                    });
                }

                const btnRollAllCrit = root.querySelector("#not-dice-btn-roll-all-crit");
                if (btnRollAllCrit) {
                    btnRollAllCrit.addEventListener("click", async (ev) => {
                        ev.preventDefault();
                        for (const part of damageParts) {
                            if (part.formula) {
                                try {
                                    const total = await executeDamageRoll(part.formula, true, part.index);
                                    const inputTotal = root.querySelector(`[name='total-${part.index}']`);
                                    if (inputTotal) inputTotal.value = total;
                                    part.isCritical = true;
                                } catch (err) { (globalThis.notDiceLogger || console).error("Error rolling crit damage", err); }
                            }
                        }
                    });
                }

                // Add GM Extra Damage Popup Logic
                const addGmDamageBtn = root.querySelector(".not-dice-add-gm-damage-btn");
                if (addGmDamageBtn) {
                    addGmDamageBtn.addEventListener("click", (ev) => {
                        ev.preventDefault();
                        const appendGmDamageRowWrapper = async (selectedFormula, selectedType, flavorText, availableTypesStr, consumeSpellCallback) => {
                            // Extract this wrapper inside to capture damageParts context
                            const dmgIdx = damageParts.reduce((max, part) => Math.max(max, Number(part.index) || 0), -1) + 1;
                            let rollTotal = 0;

                            const stl = damageStyle[selectedType] || { color: "inherit" };

                            const targetList = typeof resolveTargets === "function" ? resolveTargets() : [];
                            let partTargetMultipliersHtml = "";
                            if (targetList.length > 0) {
                                const multiplierOptions = globalThis.notDiceConstants?.multiplierOptions || [
                                    { val: 0, label: "0" },
                                    { val: 0.5, label: "1/2" },
                                    { val: 1, label: "1" },
                                    { val: 2, label: "2" },
                                ];
                                if (targetList.length === 1) {
                                    const t = targetList[0];
                                    const traits = t.actor?.system?.traits;
                                    let detectedMultiplier = 1;
                                    if (traits) {
                                        if (traits.di?.value?.has(selectedType)) detectedMultiplier = 0;
                                        else if (traits.dv?.value?.has(selectedType)) detectedMultiplier = 2;
                                        else if (traits.dr?.value?.has(selectedType)) detectedMultiplier = 0.5;
                                    }
                                    const selectName = `target-multiplier-${t.id}-part-${dmgIdx}`;
                                    partTargetMultipliersHtml = `
                                        <select name="${selectName}" style="flex:1; height:32px; border:1px solid var(--color-border-light-2, #ccc); background:rgba(128,128,128,0.1); color:inherit; border-radius:4px; cursor:pointer; font-weight:bold; font-size:1.05em; text-align:center; box-sizing:border-box; margin:0; padding:0;" title="Multiplicador para ${t.name}">
                                            ${multiplierOptions.map(o => `<option value="${o.val}" ${o.val === detectedMultiplier ? "selected" : ""}>${o.label}</option>`).join("")}
                                        </select>`;
                                } else {
                                    partTargetMultipliersHtml += `<div style="display:flex; flex-direction:column; gap:2px; flex:1;">`;
                                    for (const t of targetList) {
                                        const traits = t.actor?.system?.traits;
                                        let detectedMultiplier = 1;
                                        if (traits) {
                                            if (traits.di?.value?.has(selectedType)) detectedMultiplier = 0;
                                            else if (traits.dv?.value?.has(selectedType)) detectedMultiplier = 2;
                                            else if (traits.dr?.value?.has(selectedType)) detectedMultiplier = 0.5;
                                        }
                                        const selectName = `target-multiplier-${t.id}-part-${dmgIdx}`;
                                        partTargetMultipliersHtml += `
                                            <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.8em; background: rgba(128,128,128,0.08); padding: 1px 4px; border-radius: 4px; border:1px solid var(--color-border-light-2, #eee); min-height:30px; gap:4px; box-sizing:border-box; width:100%;">
                                                <span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis; flex:1;" title="${t.name}">${t.name}</span>
                                                <select name="${selectName}" style="width:55px; height:24px; padding:0; border:1px solid var(--color-border-light-2, #ccc); background:transparent; color:inherit; border-radius:3px; cursor:pointer; font-weight:bold; font-size:0.95em; flex-shrink:0; text-align:center; box-sizing:border-box; margin:0;">
                                                    ${multiplierOptions.map(o => `<option value="${o.val}" ${o.val === detectedMultiplier ? "selected" : ""}>${o.label}</option>`).join("")}
                                                </select>
                                            </div>`;
                                    }
                                    partTargetMultipliersHtml += `</div>`;
                                }
                            }

                            const availableTypesArr = availableTypesStr ? availableTypesStr.split(",") : null;
                            const typesDropdownHtml = typeof notDiceGetDamageTypeOptionsHtml === "function"
                                ? notDiceGetDamageTypeOptionsHtml(selectedType, availableTypesArr)
                                : `<option value="${selectedType}" selected>${selectedType}</option>`;

                            const nRow = document.createElement("div");
                            nRow.className = "damage-part-container not-dice-added-gm-row";
                            nRow.dataset.index = dmgIdx;
                            nRow.style.cssText = "margin-bottom: 8px; padding: 6px 8px; border: 1px solid rgba(26,115,232,0.4); border-radius: 6px; background: rgba(26,115,232,0.05); box-shadow: 0 1px 2px rgba(0,0,0,0.1); position:relative;";
                            const cleanFlavorText = (flavorText || "").replace(/<img[^>]*>/g, '').trim();
                            nRow.innerHTML = `
                                <div style="position:absolute; top:-8px; right:-8px; background:#ff5252; color:#fff; border-radius:50%; width:20px; height:20px; text-align:center; line-height:20px; font-size:12px; font-weight:bold; cursor:pointer; z-index:10; border:1px solid #d32f2f; box-shadow:0 1px 2px rgba(0,0,0,0.3);" class="not-dice-remove-gm-row-btn" title="Eliminar"><i class="fas fa-times"></i></div>
                                <div style="display:flex; align-items:center; gap:6px; margin-bottom: 6px; border-bottom: 1px dashed var(--color-border-light-2, #ddd); padding-bottom: 4px; color:${stl.color}; font-weight:bold;">
                                    <div style="font-size:1.25em; font-weight:800; opacity:0.95; font-family:monospace; background:rgba(128,128,128,0.12); padding:4px 12px; border-radius:4px; border:1px solid var(--color-border-light-1, #888); text-align:right; cursor:help;">${selectedFormula}</div>
                                    <span style="font-size:0.85em; opacity:0.75; font-weight:normal; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${cleanFlavorText}">(${cleanFlavorText})</span>
                                </div>
                                <div style="display:flex; align-items:center; gap:6px; width:100%;">
                                    <input type="number" name="total-${dmgIdx}" value="${rollTotal}" class="not-dice-dmg-input" style="width:110px; flex-shrink:0; height:32px; font-size:1.3em; font-weight:bold; text-align:center; padding:2px; border:1px solid var(--color-border-light-2, #aaa); border-radius:4px; color:#ff5252; background:rgba(128,128,128,0.1); box-sizing:border-box; margin:0;" title="Total de daño base" data-index="${dmgIdx}">
                                    ${partTargetMultipliersHtml}
                                    <div style="flex:1; display:flex; justify-content:flex-end; align-items:center;">
                                        <select name="type-${dmgIdx}" class="not-dice-gm-type-select" style="max-width:140px; text-overflow:ellipsis; height:24px; font-size:1.05em; font-weight:bold; background:transparent; border:1px solid var(--color-border-light-2, #ccc); border-radius:3px; color:inherit; cursor:pointer; padding:0 2px;">
                                            ${typesDropdownHtml}
                                        </select>
                                    </div>
                                </div>
                            `;
                            const dmgList = root.querySelector("#not-dice-damage-list");
                            if (dmgList) {
                                dmgList.appendChild(nRow);
                                nRow.querySelector(".not-dice-remove-gm-row-btn").addEventListener("click", () => {
                                    nRow.remove();
                                    const pIdx = damageParts.findIndex(p => p.index === dmgIdx);
                                    if (pIdx !== -1) damageParts.splice(pIdx, 1);
                                });

                                const selectEl = nRow.querySelector("select.not-dice-gm-type-select");
                                if (selectEl) {
                                    selectEl.addEventListener("change", (ev) => {
                                        const newType = ev.currentTarget.value;
                                        const p = damageParts.find(dp => dp.index === dmgIdx);
                                        if (p) p.type = newType;
                                        const style = damageStyle[newType] || { color: "inherit" };
                                        ev.currentTarget.style.color = style.color;
                                        ev.currentTarget.parentElement.style.color = style.color;
                                    });
                                    // Trigger once to set initial color
                                    selectEl.dispatchEvent(new Event("change"));
                                }

                                const newRollObj = typeof DamageRoll !== 'undefined' ? new DamageRoll(selectedFormula) : new Roll(selectedFormula);
                                newRollObj.options = newRollObj.options || {};
                                newRollObj.options.type = selectedType;
                                damageParts.push({
                                    index: dmgIdx,
                                    roll: newRollObj,
                                    formula: selectedFormula,
                                    label: flavorText,
                                    type: selectedType,
                                    availableTypes: availableTypesArr || [selectedType],
                                    isOffhandWithoutStyle: false,
                                    isCritical: typeof isAttackCrit !== "undefined" ? isAttackCrit : false,
                                    consumeSpellCallback: consumeSpellCallback
                                });
                            }
                        };

                        globalThis.notDiceCreateExtraDamagePopup(addGmDamageBtn, item, item?.actor, appendGmDamageRowWrapper);
                    });
                }

                globalThis._notDiceActiveAttackDialogs = globalThis._notDiceActiveAttackDialogs || {};
                globalThis._notDiceActiveAttackDialogs[item.uuid] = (totals, parts = null, applyMastery = null, applySavage = null, applyGwf = null, isCritical = false) => {
                    const reqBtn = root.querySelector(`#not-dice-btn-request-damage-attack`);
                    if (!document.body.contains(root)) return false; // El DOM del dialog ya no existe

                    if (applyMastery !== null) {
                        const masteryCb = root.querySelector("#mastery-cb");
                        if (masteryCb) {
                            masteryCb.checked = !!applyMastery;
                            masteryCb.dispatchEvent(new Event("change", { bubbles: true }));
                        }
                    }

                    if (applySavage !== null && applySavage !== undefined) {
                        root.querySelectorAll("[id^='savage-']").forEach(cb => {
                            cb.checked = !!applySavage;
                            cb.dispatchEvent(new Event("change", { bubbles: true }));
                        });
                    }

                    if (applyGwf !== null && applyGwf !== undefined) {
                        root.querySelectorAll("[id^='gwf-']").forEach(cb => {
                            cb.checked = !!applyGwf;
                            cb.dispatchEvent(new Event("change", { bubbles: true }));
                        });
                    }

                    const safeTotals = Array.isArray(totals) ? totals : [];
                    const safeParts = Array.isArray(parts) ? parts : [];
                    const assigned = new Set();
                    let createdRows = 0;
                    const normalize = (text) => String(text || "").replace(/\s+/g, "").toLowerCase();

                    const findRowContainer = () => {
                        const first = root.querySelector(".damage-part-container");
                        return first?.parentElement || null;
                    };

                    const applyValueAtIndex = (partIdx, value) => {
                        const part = damageParts[partIdx];
                        if (!part) return false;
                        const inputTotal = root.querySelector(`[name='total-${part.index}']`);
                        if (!inputTotal) return false;
                        inputTotal.value = Number.isFinite(value) ? value : 0;
                        assigned.add(partIdx);
                        if (isCritical) {
                            part.isCritical = true;
                        }
                        return true;
                    };

                    const applyTypeAtIndex = (partIdx, incomingType) => {
                        const part = damageParts[partIdx];
                        if (!part) return false;

                        const normalizedType = String(incomingType || "").trim().toLowerCase();
                        if (!normalizedType) return false;

                        const select = root.querySelector(`select[name='type-${part.index}']`);
                        if (select) {
                            const hasOption = Array.from(select.options).some(o => o.value === normalizedType);
                            if (!hasOption) {
                                return false;
                            }
                            select.value = normalizedType;
                            select.dispatchEvent(new Event("change", { bubbles: true }));
                            part.type = normalizedType;
                            if (part.roll?.options) part.roll.options.type = normalizedType;
                            return true;
                        }

                        const hidden = root.querySelector(`input[type='hidden'][name='type-${part.index}']`);
                        if (hidden) {
                            hidden.value = normalizedType;
                            part.type = normalizedType;
                            if (part.roll?.options) part.roll.options.type = normalizedType;
                            return true;
                        }

                        return false;
                    };

                    const addIncomingPartRow = (incomingPart, totalVal) => {
                        const formula = String(incomingPart?.formula || "0").trim() || "0";
                        const type = String(incomingPart?.type || "").trim().toLowerCase();
                        const availableTypes = Array.isArray(incomingPart?.availableTypes)
                            ? incomingPart.availableTypes.map(t => String(t || "").trim().toLowerCase()).filter(Boolean)
                            : (type ? [type] : []);

                        const newIndex = damageParts.reduce((max, part) => Math.max(max, Number(part.index) || 0), -1) + 1;
                        const damageConfig = type ? CONFIG.DND5E.damageTypes[type] : null;
                        let label = damageConfig?.label || type || "Extra";
                        if (damageConfig?.icon) {
                            label = `<img src="${damageConfig.icon}" style="width: 16px; height: 16px; vertical-align: text-bottom; margin-right: 4px; border: none; filter: drop-shadow(0px 1px 1px rgba(0,0,0,0.3));" /> ${label}`;
                        }

                        const newRoll = new DamageRoll(formula);
                        newRoll.options = newRoll.options || {};
                        if (type) newRoll.options.type = type;

                        damageParts.push({
                            index: newIndex,
                            roll: newRoll,
                            formula,
                            versatileFormula: null,
                            label,
                            type,
                            availableTypes,
                            isOffhandWithoutStyle: false,
                            isCritical: isCritical
                        });

                        const style = type ? (damageStyle[type] || { color: "inherit", icon: "" }) : { color: "inherit", icon: "" };
                        const hiddenTypeInput = `<input type="hidden" name="type-${newIndex}" value="${type}">`;
                        const newRowHtml = `
                        <div class="damage-part-container" data-index="${newIndex}" style="margin-bottom: 8px; padding: 6px 8px; border: 1px solid rgba(26,115,232,0.4); border-radius: 6px; background: rgba(26,115,232,0.05); box-shadow: 0 1px 2px rgba(0,0,0,0.1);">
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 6px; border-bottom: 1px dashed var(--color-border-light-2, #ddd); padding-bottom: 4px; color:${style.color}; font-weight:bold;">
                                <div>${label} <span style="font-size:0.8em; opacity:0.75; margin-left:4px; font-weight:normal;">(Jugador)</span>${hiddenTypeInput}</div>
                                <div style="font-size:1.25em; font-weight:800; opacity:0.95; font-family:monospace; background:rgba(128,128,128,0.12); padding:4px 12px; border-radius:4px; border:1px solid var(--color-border-light-1, #888); text-align:right; cursor:help;" title="${notDiceGetDamageFormulaBreakdown(formula, false, item, actor)}">${formula}</div>
                            </div>
                            
                            <div style="display:flex; align-items:center; gap:6px; width:100%;">
                                <!-- 1. Input de daño -->
                                <input type="number" name="total-${newIndex}" value="${Number(totalVal) || 0}" style="width:110px; flex-shrink:0; height:32px; font-size:1.3em; font-weight:bold; text-align:center; padding:2px; border:1px solid var(--color-border-light-2, #aaa); border-radius:4px; color:#ff5252; background:rgba(128,128,128,0.1); box-sizing:border-box; margin:0;" title="Total de daño base"/>
                                
                                <!-- 2. Multiplicador(es) (estirado) -->
                                ${(() => {
                                const targets = resolveTargets();
                                let partTargetMultipliersHtml = "";
                                if (targets.length > 0) {
                                    if (targets.length === 1) {
                                        const t = targets[0];
                                        const traits = t.actor?.system?.traits;
                                        let detectedMultiplier = 1;
                                        if (traits) {
                                            if (traits.di?.value?.has(type)) detectedMultiplier = 0;
                                            else if (traits.dv?.value?.has(type)) detectedMultiplier = 2;
                                            else if (traits.dr?.value?.has(type)) detectedMultiplier = 0.5;
                                        }
                                        const baseMult = passedMultipliers[t.id] !== undefined ? passedMultipliers[t.id] : 1;
                                        detectedMultiplier = detectedMultiplier * baseMult;

                                        const selectName = `target-multiplier-${t.id}-part-${newIndex}`;
                                        partTargetMultipliersHtml = `
                                            <select name="${selectName}" style="flex:1; height:32px; border:1px solid var(--color-border-light-2, #ccc); background:rgba(128,128,128,0.1); color:inherit; border-radius:4px; cursor:pointer; font-weight:bold; font-size:1.05em; text-align:center; box-sizing:border-box; margin:0; padding:0;" title="Multiplicador para ${t.name}">
                                                ${multiplierOptions.map(o => `<option value="${o.val}" ${o.val === detectedMultiplier ? "selected" : ""}>${o.label}</option>`).join("")}
                                            </select>`;
                                    } else {
                                        partTargetMultipliersHtml += `<div style="display:flex; flex-direction:column; gap:2px; flex:1;">`;
                                        for (const t of targets) {
                                            const traits = t.actor?.system?.traits;
                                            let detectedMultiplier = 1;
                                            if (traits) {
                                                if (traits.di?.value?.has(type)) detectedMultiplier = 0;
                                                else if (traits.dv?.value?.has(type)) detectedMultiplier = 2;
                                                else if (traits.dr?.value?.has(type)) detectedMultiplier = 0.5;
                                            }
                                            const baseMult = passedMultipliers[t.id] !== undefined ? passedMultipliers[t.id] : 1;
                                            detectedMultiplier = detectedMultiplier * baseMult;

                                            const selectName = `target-multiplier-${t.id}-part-${newIndex}`;
                                            partTargetMultipliersHtml += `
                                                <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.8em; background: rgba(128,128,128,0.08); padding: 1px 4px; border-radius: 4px; border:1px solid var(--color-border-light-2, #eee); min-height:30px; gap:4px; box-sizing:border-box; width:100%;">
                                                    <span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis; flex:1;" title="${t.name}">${t.name}</span>
                                                    <select name="${selectName}" style="width:55px; height:24px; padding:0; border:1px solid var(--color-border-light-2, #ccc); background:transparent; color:inherit; border-radius:3px; cursor:pointer; font-weight:bold; font-size:0.95em; flex-shrink:0; text-align:center; box-sizing:border-box; margin:0;">
                                                        ${multiplierOptions.map(o => `<option value="${o.val}" ${o.val === detectedMultiplier ? "selected" : ""}>${o.label}</option>`).join("")}
                                                    </select>
                                                </div>`;
                                        }
                                        partTargetMultipliersHtml += `</div>`;
                                    }
                                }
                                return partTargetMultipliersHtml;
                            })()}
                            </div>
                        </div>`;

                        const rowContainer = findRowContainer();
                        if (rowContainer) {
                            rowContainer.insertAdjacentHTML("beforeend", newRowHtml);
                        }
                        createdRows += 1;
                        if (type) allDamageTypes.add(type);
                    };

                    if (safeParts.length === safeTotals.length && safeParts.length > 0) {
                        for (let i = 0; i < safeTotals.length; i++) {
                            const totalVal = Number(safeTotals[i]) || 0;
                            const incoming = safeParts[i] || {};
                            const incomingFormula = normalize(incoming.formula);
                            const incomingType = normalize(incoming.type);
                            const incomingAvailable = Array.isArray(incoming.availableTypes)
                                ? incoming.availableTypes.map(t => normalize(t)).filter(Boolean)
                                : [];

                            let matchedIdx = -1;
                            for (let j = 0; j < damageParts.length; j++) {
                                if (assigned.has(j)) continue;
                                const current = damageParts[j] || {};
                                const currentFormula = normalize(current.formula);
                                const currentType = normalize(current.type);
                                if (incomingFormula === currentFormula && incomingType === currentType) {
                                    matchedIdx = j;
                                    break;
                                }
                            }

                            // Same damage part with switched type (e.g. contundente -> fuerza)
                            if (matchedIdx < 0) {
                                for (let j = 0; j < damageParts.length; j++) {
                                    if (assigned.has(j)) continue;
                                    const current = damageParts[j] || {};
                                    const currentFormula = normalize(current.formula);
                                    if (incomingFormula !== currentFormula) continue;

                                    const currentAvailable = Array.isArray(current.availableTypes)
                                        ? current.availableTypes.map(t => normalize(t)).filter(Boolean)
                                        : [];

                                    const compatible = incomingType && (
                                        currentAvailable.includes(incomingType) ||
                                        incomingAvailable.includes(normalize(current.type))
                                    );

                                    if (compatible) {
                                        matchedIdx = j;
                                        break;
                                    }
                                }
                            }

                            if (matchedIdx >= 0) {
                                applyTypeAtIndex(matchedIdx, incomingType);
                                applyValueAtIndex(matchedIdx, totalVal);
                            } else {
                                addIncomingPartRow(incoming, totalVal);
                            }
                        }
                    } else {
                        for (let i = 0; i < safeTotals.length; i++) {
                            const totalVal = Number(safeTotals[i]) || 0;
                            if (i < damageParts.length) {
                                applyValueAtIndex(i, totalVal);
                            } else {
                                addIncomingPartRow(safeParts[i] || { formula: "0", type: "" }, totalVal);
                            }
                        }
                    }

                    if (reqBtn) {
                        reqBtn.innerHTML = createdRows > 0
                            ? "<i class='fas fa-check'></i> Daño Recibido (+nuevos tipos)"
                            : "<i class='fas fa-check'></i> Daño Recibido";
                    }
                    return true;
                };

                globalThis._notDiceUpdatePiercerTotal = globalThis._notDiceUpdatePiercerTotal || {};
                globalThis._notDiceUpdatePiercerTotal[item.uuid] = (targetIdx, oldResult, newResult) => {
                    if (!document.body.contains(root)) return false;
                    const inputTotal = root.querySelector(`[name='total-${targetIdx}']`);
                    if (inputTotal) {
                        let current = parseInt(inputTotal.value) || 0;
                        let previous = current;
                        current = current - oldResult + newResult;
                        inputTotal.value = current;
                        return { previous, current };
                    }
                    return false;
                };

                globalThis._notDiceUpdateSavageTotal = globalThis._notDiceUpdateSavageTotal || {};
                globalThis._notDiceUpdateSavageTotal[item.uuid] = (targetIdx, newTotal) => {
                    if (!document.body.contains(root)) return false;
                    const inputTotal = root.querySelector(`[name='total-${targetIdx}']`);
                    if (inputTotal) {
                        inputTotal.value = newTotal;
                        return true;
                    }
                    return false;
                };

                const reqBtn = root.querySelector(`#not-dice-btn-request-damage-attack`);
                if (reqBtn) {
                    reqBtn.addEventListener("click", async (ev) => {
                        ev.preventDefault();
                        const requestTargets = getDamageRequestTargets(root);
                        if (!requestTargets) {
                            ui.notifications.warn("Not Dice | No hay objetivos válidos para solicitar daño.");
                            return;
                        }

                        await sendDamageRequestToPlayer(root);
                    });
                }

                const autoRequestOnHit = game.settings.get("not-dice", "enableAutoDamageRequestOnHit");
                if (autoRequestOnHit && canRequestPlayerDamage && attackRollState && reqBtn) {
                    const hitTargetIds = getHitTargetIds();
                    if (hitTargetIds.length > 0) {
                        sendDamageRequestToPlayer(root, hitTargetIds).then((sent) => {
                            if (sent) {
                                ui.notifications.info("Not Dice | Solicitud de daño enviada automáticamente al jugador (ataque acertado).");
                            }
                        }).catch(err => {
                            (globalThis.notDiceLogger || console).error("Error en solicitud automática de daño", err);
                        });
                    }
                }
            };

            const unregisterChatAttackModeHandler = () => {
                const handlers = globalThis._notDiceAttackModeHandlers;
                if (!handlers) return;
                if (item?.uuid && handlers[item.uuid]) delete handlers[item.uuid];
                if (attackRollMessageId && handlers[`msg:${attackRollMessageId}`]) delete handlers[`msg:${attackRollMessageId}`];
            };

            // --- Detectar si todos los tipos son curación ---
            const healingTypes = new Set(["healing", "temphp"]);
            const isHealingOnly = damageParts.length > 0 && damageParts.every(p => healingTypes.has(p.type));
            const hasAttackEffects = attackEffects.length > 0;

            const damageButtonLabel = isHealingOnly
                ? "Aplicar Curación"
                : (damageParts.length === 0 && hasAttackEffects ? "Aplicar Efecto" : "Aplicar Daño");
            const damageButtonIcon = isHealingOnly
                ? "fa-solid fa-heart"
                : (damageParts.length === 0 && hasAttackEffects ? "fa-solid fa-bolt" : "fa-solid fa-skull");
            const damageButtonIconLegacy = isHealingOnly
                ? "<i class='fas fa-heart'></i>"
                : (damageParts.length === 0 && hasAttackEffects ? "<i class='fas fa-bolt'></i>" : "<i class='fas fa-skull'></i>");

            const result = await new Promise(resolve => {
                const DialogV2 = foundry?.applications?.api?.DialogV2;
                const savedPos = notDiceGetSavedAttackDialogPosition();
                let cleanedUp = false;
                let positionListener = null;

                const cleanupPositionListener = () => {
                    if (cleanedUp) return;
                    cleanedUp = true;
                    if (positionListener) {
                        window.removeEventListener("pointerup", positionListener);
                        positionListener = null;
                    }
                };

                if (DialogV2) {
                    const posConfig = { width: 440 };
                    if (savedPos) {
                        posConfig.top = savedPos.top;
                        posConfig.left = savedPos.left;
                    }
                    const app = new DialogV2({
                        window: { title: `Resolución: ${item.name} (v${notDiceVersion})` },
                        content: dialogContent,
                        position: posConfig,
                        buttons: [
                            { action: "damage", icon: damageButtonIcon, label: damageButtonLabel, default: true },
                            { action: "ok", icon: "fa-solid fa-xmark", label: "Falla" }
                        ],
                        submit: async (res) => {
                            notDiceSaveAttackDialogPosition(app);
                            cleanupPositionListener();
                            const container = app.element;
                            if (res === "damage") await applyAndResolve(container, true);
                            else if (res === "ok") await applyAndResolve(container, false);
                            unregisterChatAttackModeHandler();
                            resolve(rolls);
                        },
                        close: () => {
                            notDiceSaveAttackDialogPosition(app);
                            cleanupPositionListener();
                            unregisterChatAttackModeHandler();
                            resolve(rolls);
                        }
                    });

                    positionListener = () => notDiceSaveAttackDialogPosition(app);
                    window.addEventListener("pointerup", positionListener);

                    app.render(true).then(() => {
                        if (savedPos && typeof app.setPosition === "function") {
                            try { app.setPosition(savedPos); } catch (e) {}
                        }
                        onRenderComplete(app.element);
                    });
                } else {
                    const dialogOptions = { width: 440 };
                    if (savedPos) {
                        dialogOptions.top = savedPos.top;
                        dialogOptions.left = savedPos.left;
                    }
                    let legacyApp = null;
                    legacyApp = new Dialog({
                        title: `Resolución: ${item.name} (v${notDiceVersion})`,
                        content: dialogContent,
                        buttons: {
                            damage: {
                                label: damageButtonLabel,
                                icon: damageButtonIconLegacy,
                                callback: async html => {
                                    notDiceSaveAttackDialogPosition(legacyApp);
                                    cleanupPositionListener();
                                    await applyAndResolve(html, true);
                                    unregisterChatAttackModeHandler();
                                    resolve(rolls);
                                }
                            },
                            ok: {
                                label: "Falla",
                                icon: "<i class='fa-solid fa-xmark'></i>",
                                callback: async html => {
                                    notDiceSaveAttackDialogPosition(legacyApp);
                                    cleanupPositionListener();
                                    await applyAndResolve(html, false);
                                    unregisterChatAttackModeHandler();
                                    resolve(rolls);
                                }
                            }
                        },
                        default: "damage",
                        render: (html) => {
                            if (savedPos && legacyApp && typeof legacyApp.setPosition === "function") {
                                try { legacyApp.setPosition(savedPos); } catch (e) {}
                            }
                            onRenderComplete(html);
                        },
                        close: () => {
                            notDiceSaveAttackDialogPosition(legacyApp);
                            cleanupPositionListener();
                            unregisterChatAttackModeHandler();
                            resolve(rolls);
                        }
                    }, dialogOptions);

                    positionListener = () => notDiceSaveAttackDialogPosition(legacyApp);
                    window.addEventListener("pointerup", positionListener);

                    legacyApp.render(true);
                }
            });

            for (const r of rolls) {
                if (!r._evaluated) {
                    r._total = 0;
                    r._evaluated = true;
                    r.terms = [new foundry.dice.terms.NumericTerm({ number: 0, options: {} })];
                }
            }
            return rolls;
        };

        DamageRoll.buildConfigure = async function (config, dialog, message) {
            (globalThis.notDiceLogger || console).debug("Damage buildConfigure intercepted", config, dialog, message);
            const subject = dialog?.subject || config?.subject || (Array.isArray(config) ? null : config?.subject);
            const item = subject?.item || (subject?.documentName === "Item" ? subject : null) || dialog?.item || null;

            const isFallDamage = !!(
                dialog?.isFallDamage ||
                dialog?.options?.isFallDamage ||
                dialog?.context?.fall ||
                dialog?.options?.context?.fall ||
                dialog?.data?.flags?.dnd5e?.context?.fall ||
                config?.isFallDamage ||
                (Array.isArray(config) && config.some(c => c?.options?.isFallDamage || c?.options?.context?.fall))
            );

            if (!config?.options?.notDiceBypass && !dialog?.options?.notDiceBypass && !isFallDamage && item) {
                dialog = foundry.utils.mergeObject(dialog ?? {}, { configure: false });
                if (message) message.create = false;
            }

            const itemNameLower = (item?.name || "").toLowerCase().trim();
            const isFalseLife = itemNameLower === "false life" || itemNameLower === "falsa vida" || item?.system?.identifier === "false-life";
            if (isFalseLife && config?.rolls && Array.isArray(config.rolls)) {
                for (const r of config.rolls) {
                    if (Array.isArray(r.parts)) {
                        r.parts = r.parts.map(p => {
                            if (typeof p !== "string") return p;
                            const m = p.match(/(\d+)d4/i);
                            if (m) {
                                const numDice = parseInt(m[1]);
                                const extra = numDice > 2 ? (numDice - 2) : 0;
                                let res = p.replace(/\b\d+d4\b/gi, "2d4");
                                if (extra > 0 && !res.includes(`+ ${extra}`)) res = `${res} + ${extra}`;
                                return res;
                            }
                            return p;
                        });
                    }
                }
            }

            let rolls = await originalDamageBuildConfigure.call(this, config, dialog, message);

            if (isFalseLife && Array.isArray(rolls)) {
                rolls = rolls.map(r => {
                    let formula = r.formula;
                    const m = formula.match(/(\d+)d4/i);
                    if (m) {
                        const numDice = parseInt(m[1]);
                        const extra = numDice > 2 ? (numDice - 2) : 0;
                        formula = formula.replace(/\b\d+d4\b/gi, "2d4");
                        if (extra > 0 && !formula.includes(`+ ${extra}`)) {
                            formula = `${formula} + ${extra}`;
                        }
                    }
                    return new DamageRoll(formula, r.data, r.options);
                });
            }

            return rolls;
        };

        DamageRoll.buildEvaluate = async function (rolls, rollConfig, messageConfig) {
            const subject = rollConfig?.subject;
            const item = subject?.item || (subject?.documentName === "Item" ? subject : null) || rollConfig?.item || null;

            const isFallDamage = !!(
                rollConfig?.context?.fall ||
                rollConfig?.options?.context?.fall ||
                rollConfig?.data?.flags?.dnd5e?.context?.fall ||
                rollConfig?.isFallDamage ||
                rollConfig?.options?.isFallDamage ||
                (Array.isArray(rolls) && rolls.some(r => r?.options?.isFallDamage || r?.options?.context?.fall))
            );

            if (rollConfig?.options?.notDiceBypass || isFallDamage || !item) {
                return originalDamageBuildEvaluate.call(this, rolls, rollConfig, messageConfig);
            }

            const itemNameLower = (item?.name || "").toLowerCase().trim();
            const isFalseLife = itemNameLower === "false life" || itemNameLower === "falsa vida" || item?.system?.identifier === "false-life";
            if (isFalseLife && Array.isArray(rolls)) {
                rolls = rolls.map(r => {
                    let formula = r.formula;
                    const m = formula.match(/(\d+)d4/i);
                    if (m) {
                        const numDice = parseInt(m[1]);
                        const extra = numDice > 2 ? (numDice - 2) : 0;
                        formula = formula.replace(/\b\d+d4\b/gi, "2d4");
                        if (extra > 0 && !formula.includes(`+ ${extra}`)) {
                            formula = `${formula} + ${extra}`;
                        }
                    }
                    return new DamageRoll(formula, r.data, r.options);
                });
            }

            const hasMultipliers = rollConfig?.notDiceMultipliers || rollConfig?.options?.notDiceMultipliers || rollConfig?.event?.notDiceMultipliers;

            const healingTypes = new Set(["healing", "temphp"]);
            const isHealingOnly = rolls.length > 0 && rolls.every(r => r.options?.type && healingTypes.has(r.options.type));

            if (isHealingOnly) {
                if (typeof globalThis.notDiceOpenHealingDialog === "function") {
                    const subject = rollConfig?.subject;
                    const item = subject?.item || (subject?.documentName === "Item" ? subject : null);
                    
                    const requestedDamageParts = rolls.map(r => ({
                        formula: r.formula,
                        type: r.options?.type || ""
                    }));

                    // Abrir nuestra nueva caja asincronamente
                    globalThis.notDiceOpenHealingDialog({
                        uuid: item?.uuid,
                        itemName: item?.name,
                        targetIds: Array.from(game.user.targets).map(t => t.id),
                        senderName: game.user.name,
                        requestedDamageParts: requestedDamageParts
                    });
                    
                    // Retornamos un array vacio para que el sistema dnd5e no imprima mas mensajes ni siga el flujo
                    return [];
                }
            }

            const isAutoTriggered = rollConfig?.notDiceAutoTriggered ||
                rollConfig?.options?.notDiceAutoTriggered ||
                rollConfig?.event?.notDiceAutoTriggered ||
                rollConfig?.options?.event?.notDiceAutoTriggered ||
                !!hasMultipliers ||
                isHealingOnly ||
                false;

            const hasPreCalculated = rollConfig?.notDicePreCalculatedTotals ||
                rollConfig?.options?.notDicePreCalculatedTotals ||
                rollConfig?.event?.options?.notDicePreCalculatedTotals ||
                false;

            // Si es una tirada manual de daño (no auto-disparada y sin totales precalculados), abrimos el diálogo de daño personalizado en la pantalla del usuario
            if (!isAutoTriggered && !hasPreCalculated) {
                const subject = rollConfig?.subject;
                const item = subject?.item || (subject?.documentName === "Item" ? subject : null);

                if (item && typeof globalThis.notDiceOpenDamageDialog === "function") {
                    const isCleaveAttack = rollConfig.isCleaveAttack || rollConfig.options?.isCleaveAttack || rollConfig.event?.isCleaveAttack || false;
                    const isNickAttack = rollConfig.isNickAttack || rollConfig.options?.isNickAttack || rollConfig.event?.isNickAttack || false;
                    const actor = item.actor;
                    const hasTwoWeaponStyle = actor?.items?.some(i =>
                        i.system?.identifier === "two-weapon-fighting" ||
                        i.name === "Two-Weapon Fighting" ||
                        (i.name.toLowerCase().includes("combate con dos armas") && i.type === "feat")
                    );
                    const isOffhandWithoutStyle = isNickAttack && !hasTwoWeaponStyle;

                    const activeMastery = globalThis.notDiceMasteries?.getActiveMastery(item, item?.actor || actor) || null;
                    let masteryAlreadyUsed = false;
                    if (activeMastery && actor) {
                        let flagKey = "";
                        if (activeMastery.id === "cleave") flagKey = `lastCleave-${actor.id}`;
                        else if (activeMastery.id === "nick") flagKey = `lastNick-${actor.id}`;

                        if (flagKey) {
                            const lastTurn = actor.getFlag("not-dice", flagKey);
                            const currentTurn = game.combat
                                ? `${game.combat.id}-${game.combat.round ?? 0}-${game.combat.turn ?? 0}`
                                : Date.now();

                            masteryAlreadyUsed = game.combat
                                ? lastTurn === currentTurn
                                : (typeof lastTurn === "number" && (Date.now() - lastTurn) < 6000);
                        }
                    }

                    const baseWeaponRows = notDiceExtractDamageRows(item);
                    const baseWeaponPartsCount = baseWeaponRows.length;

                    const requestedDamageParts = rolls.map((r, i) => {
                        let f = r.formula;
                        if (isCleaveAttack || isOffhandWithoutStyle) {
                            const abilityId = item.abilityMod || item.system?.ability || (item.system?.properties?.has("fin") ? (actor?.system?.abilities?.dex?.mod > actor?.system?.abilities?.str?.mod ? "dex" : "str") : "str");
                            const mod = actor?.system?.abilities?.[abilityId]?.mod ?? 0;
                            const negativeMod = mod < 0 ? mod : 0;
                            f = notDiceExtractDiceOnly(item, f, negativeMod);
                        }
                        return {
                            formula: f,
                            type: r.options?.type || "",
                            availableTypes: r.options?.availableTypes || [],
                            weaponDamage: i < baseWeaponPartsCount
                        };
                    });

                    globalThis.notDiceOpenDamageDialog({
                        uuid: item.uuid,
                        itemName: item.name,
                        targetIds: Array.from(game.user.targets ?? []).map(t => t.id),
                        targetUserId: notDiceFirstActiveGmId(),
                        senderName: game.user?.name || "Jugador",
                        requestedDamageParts: requestedDamageParts,
                        isCleaveAttack: isCleaveAttack,
                        isNickAttack: isNickAttack,
                        masteryAlreadyUsed: masteryAlreadyUsed
                    });
                    return [];
                } else if (!item) {
                    // Tirada sin ítem (daño ambiental, caídas, macros nativas del sistema, etc.) -> evaluación nativa
                    return originalDamageBuildEvaluate.call(this, rolls, rollConfig, messageConfig);
                } else {
                    ui.notifications?.warn("Not Dice | No se pudo abrir el diálogo de daño personalizado.");
                    return [];
                }
            }

            // Si es auto-disparada o precalculada, la resolución final recae en el GM
            if (!game.user.isGM) return [];
            return notDiceEvaluateDamageRoll(rolls, rollConfig, messageConfig);
        };
    }

    /* ------------------------------------------------------------------ */
    /* Concentration Check on Damage Logic                                */
    /* ------------------------------------------------------------------ */
    Hooks.on("preUpdateActor", (actor, updateData, options, userId) => {
        if (game.user.id !== userId && !game.user.isGM && !actor.isOwner) return;

        const hpUpdate = updateData.system?.attributes?.hp;
        if (!hpUpdate) return;

        const oldHP = actor.system.attributes.hp.value;
        const oldTemp = actor.system.attributes.hp.temp || 0;
        const newHP = (hpUpdate.value !== undefined) ? hpUpdate.value : oldHP;
        const newTemp = (hpUpdate.temp !== undefined) ? hpUpdate.temp : oldTemp;

        const totalOld = oldHP + oldTemp;
        const totalNew = newHP + newTemp;
        const damage = totalOld - totalNew;

        if (damage > 0) {
            const isConcentrating = actor.statuses?.has("concentrating") ||
                actor.effects.some(e => e.getFlag("core", "statusId") === "concentrating" || e.name === "Concentrating");

            if (isConcentrating) {
                const dc = Math.max(10, Math.floor(damage / 2));
                let bonus = 0;

                const con = actor.system?.abilities?.con;
                if (con) {
                    if (typeof con.save === "number") bonus = con.save;
                    else if (typeof con.mod === "number") {
                        bonus = con.mod;
                        if (con.proficient) bonus += (actor.system.attributes?.prof || 0);
                    }
                }

                const operator = bonus >= 0 ? "+" : "";
                const content = `
                    <div style="text-align: center; font-family:inherit; padding:10px;">
                        <div style="font-size:1.1em; margin-bottom:8px; color:inherit;"><strong>${actor.name}</strong> recibió <span style="color:#ff5252; font-weight:bold;">${damage}</span> de daño.</div>
                        <div style="font-size:0.9em; color:inherit; opacity:0.8; font-style:italic; margin-bottom:12px;">Está concentrado en un hechizo.</div>
                        <div style="font-size: 1.2em; font-weight: bold; background:rgba(197,34,31,0.1); color:#ff5252; padding:6px; border-radius:6px; border:1px solid rgba(197,34,31,0.4); margin-bottom:10px;">Salvación de Constitución</div>
                        <div style="font-size: 1.2em; margin-bottom:10px; color:inherit;">CD: <span style="font-size: 1.5em; font-weight: 900; color: #ff5252;">${dc}</span></div>
                        <div style="font-size: 0.9em; color:inherit; opacity:0.8;">Bonificador CON: <strong>${operator}${bonus}</strong></div>
                    </div>
                `;

                const DialogV2 = foundry?.applications?.api?.DialogV2;
                if (DialogV2) {
                    new DialogV2({
                        window: { title: "Concentración: Chequeo Requerido" },
                        content: content,
                        position: { width: 340 },
                        buttons: [{ action: "ok", label: "Entendido", icon: "fa-solid fa-check", default: true }]
                    }).render(true);
                } else {
                    new Dialog({
                        title: "Concentración: Chequeo Requerido",
                        content: content,
                        buttons: { ok: { label: "<i class='fas fa-check'></i> Entendido", callback: () => { } } },
                        default: "ok"
                    }, { width: 340 }).render(true);
                }
            }
        }
    });
});

const notDiceBindHealingChatCard = (message, rootEl) => {
    if (!rootEl || !(rootEl instanceof HTMLElement)) return;

    if (message.getFlag("not-dice", "gmOnlyHealingRequest") && !game.user?.isGM) {
        rootEl.style.display = "none";
        return;
    }

    const btn = rootEl.querySelector(".not-dice-gm-apply-healing-btn");
    if (!btn) return;

    const markApplied = () => {
        btn.disabled = true;
        btn.style.opacity = "0.65";
        btn.style.cursor = "default";
        btn.style.background = "rgba(34, 197, 94, 0.25)";
        btn.style.color = "#16a34a";
        btn.innerHTML = "<i class='fas fa-check'></i> <span>Curación Aplicada</span>";
    };

    if (message.getFlag("not-dice", "healingApplied")) {
        markApplied();
        return;
    }

    if (btn.dataset.notDiceBound === "1") return;
    btn.dataset.notDiceBound = "1";

    btn.addEventListener("click", async (ev) => {
        ev.preventDefault();
        if (btn.disabled) return;
        if (!game.user?.isGM) {
            ui.notifications?.warn("Not Dice | Solo el GM puede aplicar la curación.");
            return;
        }

        const reqData = message.getFlag("not-dice", "healingRequestData");
        if (!reqData) {
            ui.notifications?.warn("Not Dice | No se encontraron los datos de curación en el mensaje.");
            return;
        }

        btn.disabled = true;
        if (typeof globalThis.notDiceExecuteHealingApplication === "function") {
            const ok = await globalThis.notDiceExecuteHealingApplication({
                targets: reqData.targets || [],
                total: reqData.total || 0,
                isTempHp: !!reqData.isTempHp
            });
            if (ok) {
                markApplied();
                try {
                    await message.setFlag("not-dice", "healingApplied", true);
                } catch (e) {
                    // ignore
                }
            } else {
                btn.disabled = false;
            }
        } else {
            btn.disabled = false;
        }
    });
};

Hooks.on("renderChatMessageHTML", (message, html) => {
    notDiceBindHealingChatCard(message, html instanceof HTMLElement ? html : html?.[0]);
    if (message.getFlag("not-dice", "hideHeader")) {
        const header = html.querySelector(".message-header");
        if (header) header.style.display = "none";
        const sender = html.querySelector(".message-sender, .whisper-to, header");
        if (sender) sender.style.display = "none";
    }

    if (message.getFlag("not-dice", "attackRoll") && !html.querySelector(".not-dice-chat-attack-mode")) {
        const host = html.querySelector(".message-content") || html;
        const btnDiv = document.createElement("div");
        btnDiv.className = "not-dice-chat-attack-mode";
        btnDiv.dataset.notDiceBound = "1";
        btnDiv.style.cssText = "display:flex; gap:6px; margin-top:6px; padding:6px 4px 2px; border-top:1px solid rgba(128,128,128,0.25);";
        btnDiv.innerHTML = `
            <button type="button" class="not-dice-chat-disadvantage" style="flex:1; padding:5px 8px; border:1px solid rgba(197,34,31,0.4); border-radius:6px; background:rgba(197,34,31,0.1); color:#ff5252; cursor:pointer; font-size:0.85em; font-weight:bold;">
                <i class="fas fa-arrow-down"></i> Desventaja
            </button>
            <button type="button" class="not-dice-chat-advantage" style="flex:1; padding:5px 8px; border:1px solid rgba(19,115,51,0.4); border-radius:6px; background:rgba(19,115,51,0.1); color:#4caf50; cursor:pointer; font-size:0.85em; font-weight:bold;">
                <i class="fas fa-arrow-up"></i> Ventaja
            </button>
        `;
        const disadvBtn = btnDiv.querySelector(".not-dice-chat-disadvantage");
        const advBtn = btnDiv.querySelector(".not-dice-chat-advantage");
        if (disadvBtn) {
            disadvBtn.addEventListener("click", async (ev) => {
                ev.preventDefault();
                await notDiceApplyChatAttackMode(message, "disadvantage");
            });
        }
        if (advBtn) {
            advBtn.addEventListener("click", async (ev) => {
                ev.preventDefault();
                await notDiceApplyChatAttackMode(message, "advantage");
            });
        }
        host.appendChild(btnDiv);
    }
});

const notDiceApplyChatAttackMode = async (message, mode) => {
    const lockKey = message?.id || message?.getFlag?.("not-dice", "itemUuid") || "default";
    globalThis._notDiceChatAttackModeLocks = globalThis._notDiceChatAttackModeLocks || new Set();
    if (globalThis._notDiceChatAttackModeLocks.has(lockKey)) return;
    globalThis._notDiceChatAttackModeLocks.add(lockKey);
    try {
    const itemUuid = message.getFlag("not-dice", "itemUuid");
    const handlers = globalThis._notDiceAttackModeHandlers || {};
    const messageHandler = message?.id ? handlers[`msg:${message.id}`] : null;
    const itemHandler = itemUuid ? handlers[itemUuid] : null;
    const handler = messageHandler || itemHandler;

    if (handler) {
        await handler(mode);
        return;
    }

    if (game.user.isGM) {
        ui.notifications?.warn("Not Dice | La caja de ataque del GM no esta abierta para sincronizar ventaja/desventaja.");
        return;
    }

    const gmId = notDiceFirstActiveGmId();
    if (!gmId || !game.socket) {
        ui.notifications?.warn("Not Dice | No hay GM activo para aplicar ventaja/desventaja.");
        return;
    }

    game.socket.emit("module.not-dice", {
        type: "not-dice.chat-attack-mode",
        mode: mode === "disadvantage" ? "disadvantage" : "advantage",
        itemUuid,
        messageId: message?.id || null,
        targetUserId: gmId,
        senderUserId: game.user.id,
        senderName: game.user.name
    });

    ui.notifications?.info(`Not Dice | Solicitud de ${mode === "advantage" ? "Ventaja" : "Desventaja"} enviada al GM.`);
    } finally {
        globalThis._notDiceChatAttackModeLocks?.delete(lockKey);
    }
};

Hooks.on("renderChatMessage", (message, html, data) => {
    // Normalizar a elemento DOM nativo y envoltorio jQuery para compatibilidad v13/v14
    const rootEl = html instanceof HTMLElement ? html : html?.[0];
    const $html = (typeof html?.find === "function") ? html : (rootEl ? $(rootEl) : null);

    // --- Player Color Background ---
    if (game.settings.get("not-dice", "enablePlayerColorChat") && rootEl) {
        const author = message.author || message.user;
        if (author && author.color) {
            const colorVal = author.color.css || (typeof author.color === "string" ? author.color : author.color.toString());
            if (colorVal && colorVal.startsWith("#")) {
                const r = parseInt(colorVal.slice(1, 3), 16) || 0;
                const g = parseInt(colorVal.slice(3, 5), 16) || 0;
                const b = parseInt(colorVal.slice(5, 7), 16) || 0;
                rootEl.style.boxShadow = `inset 0 0 15px rgba(${r}, ${g}, ${b}, 0.5), inset 0 0 40px rgba(${r}, ${g}, ${b}, 0.1)`;
                rootEl.style.borderColor = colorVal;
            }
        }
    }

    if (!rootEl || !$html) return;

    notDiceBindHealingChatCard(message, rootEl);

    if (message.getFlag("not-dice", "attackRoll") && $html.find(".not-dice-chat-attack-mode").length === 0) {
        const btnHtml = `
            <div class="not-dice-chat-attack-mode" style="display:flex; gap:6px; margin-top:6px; padding:6px 4px 2px; border-top:1px solid rgba(128,128,128,0.25);">
                <button type="button" class="not-dice-chat-disadvantage" style="flex:1; padding:5px 8px; border:1px solid rgba(197,34,31,0.4); border-radius:6px; background:rgba(197,34,31,0.1); color:#ff5252; cursor:pointer; font-size:0.85em; font-weight:bold;">
                    <i class="fas fa-arrow-down"></i> Desventaja
                </button>
                <button type="button" class="not-dice-chat-advantage" style="flex:1; padding:5px 8px; border:1px solid rgba(19,115,51,0.4); border-radius:6px; background:rgba(19,115,51,0.1); color:#4caf50; cursor:pointer; font-size:0.85em; font-weight:bold;">
                    <i class="fas fa-arrow-up"></i> Ventaja
                </button>
            </div>
        `;
        const contentNode = $html.find(".message-content");
        if (contentNode.length) contentNode.append(btnHtml);
        else $html.append(btnHtml);
    }

    $html.off("click.notDiceChatAttackMode", ".not-dice-chat-disadvantage");
    $html.off("click.notDiceChatAttackMode", ".not-dice-chat-advantage");

    if (!rootEl.querySelector('.not-dice-chat-attack-mode[data-not-dice-bound="1"]')) {
        $html.on("click.notDiceChatAttackMode", ".not-dice-chat-disadvantage", async (ev) => {
            ev.preventDefault();
            await notDiceApplyChatAttackMode(message, "disadvantage");
        });

        $html.on("click.notDiceChatAttackMode", ".not-dice-chat-advantage", async (ev) => {
            ev.preventDefault();
            await notDiceApplyChatAttackMode(message, "advantage");
        });
    }


    $html.find(".not-dice-topple-save").click(async (ev) => {
        ev.preventDefault();
        const btn = ev.currentTarget;
        const actorId = btn.dataset.actorId;

        const actor = game.actors.get(actorId) || canvas.tokens.placeables.find(t => t.actor?.id === actorId)?.actor;
        if (!actor) return ui.notifications.warn("Not Dice | Actor no encontrado.");

        try {
            await actor.rollSavingThrow({ ability: "con", event: ev });
        } catch (e) {
            if (typeof actor.rollAbilitySave === "function") {
                await actor.rollAbilitySave("con", { event: ev });
            } else {
                (globalThis.notDiceLogger || console).error("No se pudo lanzar la salvación", e);
            }
        }

        btn.disabled = true;
        btn.style.opacity = "0.6";
        btn.innerHTML = "<i class='fas fa-check'></i> Salvación Realizada";
    });

    $html.find(".not-dice-piercer-reroll").click(async (ev) => {
        ev.preventDefault();
        const btn = ev.currentTarget;
        const faces = btn.dataset.faces;
        const original = parseInt(btn.dataset.original);
        const uuid = btn.dataset.uuid;
        const idx = btn.dataset.idx;
        const damageType = btn.dataset.damageType;

        if (!faces) return;

        const rollObj = new Roll(`1d${faces}`);
        if (globalThis.notDiceApplyColorset) globalThis.notDiceApplyColorset(rollObj, damageType);
        const rDie = await rollObj.evaluate();
        const newDieResult = rDie.total;

        let newTotal = newDieResult;
        let modifier = 0;

        if (uuid && idx !== undefined) {
            if (globalThis._notDiceUpdatePiercerTotal && globalThis._notDiceUpdatePiercerTotal[uuid]) {
                const resultObj = globalThis._notDiceUpdatePiercerTotal[uuid](idx, original, newDieResult);
                if (resultObj) {
                    newTotal = resultObj.current;
                    modifier = resultObj.previous - original;
                }
            } else {
                game.socket.emit("module.not-dice", {
                    type: "not-dice.update-piercer-total",
                    uuid: uuid,
                    idx: idx,
                    original: original,
                    newDieResult: newDieResult
                });
            }
        }

        let displayRoll;
        if (modifier !== 0) {
            const sign = modifier >= 0 ? "+" : "-";
            const displayRollObj = new Roll(`1d${faces} ${sign} ${Math.abs(modifier)}`);
            if (globalThis.notDiceApplyColorset) globalThis.notDiceApplyColorset(displayRollObj, damageType);
            displayRoll = await displayRollObj.evaluate();
            displayRoll.terms[0].results[0].result = rDie.terms[0].results[0].result;
            displayRoll._total = newTotal;
        } else {
            displayRoll = rDie;
        }

        await displayRoll.toMessage({
            speaker: message.speaker,
            flavor: `<strong>Perforador</strong>: Relanzando d${faces}<br>Original: ${original} <i class="fas fa-arrow-right"></i> <strong style="font-size:1.2em;">${newDieResult}</strong>`
        });

        // Deshabilitar botón para evitar multiclips y dar feedback
        btn.disabled = true;
        btn.style.opacity = "0.5";
        btn.style.textDecoration = "line-through";
        btn.style.color = "#ff5252";
    });

    $html.find(".not-dice-savage-reroll").click(async (ev) => {
        ev.preventDefault();
        const btn = ev.currentTarget;
        const uuid = btn.dataset.uuid;
        const idx = btn.dataset.idx;
        const formula = atob(btn.dataset.formula);
        const flavorBase = atob(btn.dataset.flavor);
        const damageLabel = atob(btn.dataset.damagelabel || "");
        const modsString = atob(btn.dataset.mods || "");
        const originalTotal = parseInt(btn.dataset.original);
        const damageType = btn.dataset.damageType;

        if (!formula) return;

        const item = await fromUuid(uuid);
        if (item?.actor && globalThis.notDiceEspeciales) {
            try {
                await globalThis.notDiceEspeciales.useSavageAttacker(item.actor);
            } catch (err) {
                (globalThis.notDiceLogger || console).warn("Error setting Savage Attacker flag (User may lack permission):", err);
            }
        }

        const rollObj = new Roll(formula);
        if (globalThis.notDiceApplyColorset) globalThis.notDiceApplyColorset(rollObj, damageType);
        const rNew = await rollObj.evaluate();
        const newTotal = rNew.total;

        let finalTotal = originalTotal;
        if (newTotal > originalTotal) {
            finalTotal = newTotal;
            if (globalThis._notDiceUpdateSavageTotal && globalThis._notDiceUpdateSavageTotal[uuid]) {
                globalThis._notDiceUpdateSavageTotal[uuid](idx, finalTotal);
            } else {
                game.socket.emit("module.not-dice", {
                    type: "not-dice.update-savage-total",
                    uuid: uuid,
                    idx: idx,
                    total: finalTotal
                });
            }
        }

        const isNewBetter = newTotal > originalTotal;
        const styleBase = "padding:4px 8px; cursor:pointer; transition:all 0.2s; border: 1px solid var(--color-border-light-2, #ccc); border-radius:4px;";
        const styleSelected = "background: rgba(19,115,51,0.2); border-color: #4caf50; box-shadow: inset 0 0 4px rgba(19,115,51,0.5); font-weight: bold; opacity: 1;";
        const styleUnselected = "background: rgba(127,127,127,0.1); font-weight: normal; opacity: 0.8;";

        const choicesHtml = `
            <div style="margin-top: 8px; text-align:center;">
                <p style="margin-bottom: 4px; font-weight:bold;">Atacante Salvaje: Elige el daño</p>
                <div class="not-dice-savage-choice-container" style="display:flex; gap:6px; justify-content:center;">
                    <button type="button" class="not-dice-savage-choice ${!isNewBetter ? 'selected' : ''}" data-uuid="${uuid}" data-idx="${idx}" data-total="${originalTotal}" style="${styleBase} ${!isNewBetter ? styleSelected : styleUnselected}">Original: ${originalTotal}</button>
                    <button type="button" class="not-dice-savage-choice ${isNewBetter ? 'selected' : ''}" data-uuid="${uuid}" data-idx="${idx}" data-total="${newTotal}" style="${styleBase} ${isNewBetter ? styleSelected : styleUnselected}">Nuevo: ${newTotal}</button>
                </div>
            </div>
        `;

        await rNew.toMessage({
            speaker: message.speaker,
            flavor: `<strong>${flavorBase}</strong> • ${item?.name || "Daño"} <span style="opacity:0.75;">(${damageLabel})</span>${modsString}${choicesHtml}`
        });

        btn.disabled = true;
        btn.style.opacity = "0.5";
        btn.style.textDecoration = "line-through";
        btn.innerHTML = `<i class="fas fa-paw"></i> Atacante Salvaje (Usado)`;
    });

    $html.find(".not-dice-savage-choice").click(async (ev) => {
        ev.preventDefault();
        const btn = ev.currentTarget;

        const container = btn.closest('.not-dice-savage-choice-container');
        if (container) {
            container.querySelectorAll('.not-dice-savage-choice').forEach(b => {
                b.style.background = "rgba(127,127,127,0.1)";
                b.style.borderColor = "var(--color-border-light-2, #ccc)";
                b.style.boxShadow = "none";
                b.style.fontWeight = "normal";
                b.style.opacity = "0.8";
                b.classList.remove('selected');
            });
            btn.style.background = "rgba(19,115,51,0.2)";
            btn.style.borderColor = "#4caf50";
            btn.style.boxShadow = "inset 0 0 4px rgba(19,115,51,0.5)";
            btn.style.fontWeight = "bold";
            btn.style.opacity = "1";
            btn.classList.add('selected');
        }
        const uuid = btn.dataset.uuid;
        const idx = btn.dataset.idx;
        const total = parseInt(btn.dataset.total);

        if (globalThis._notDiceUpdateSavageTotal && globalThis._notDiceUpdateSavageTotal[uuid]) {
            globalThis._notDiceUpdateSavageTotal[uuid](idx, total);
            ui.notifications?.info(`Not Dice | Daño actualizado a ${total}`);
        } else {
            game.socket.emit("module.not-dice", {
                type: "not-dice.update-savage-total",
                uuid: uuid,
                idx: idx,
                total: total
            });
            ui.notifications?.info(`Not Dice | Daño actualizado (enviado al GM).`);
        }
    });

    $html.find(".not-dice-cleave-attack-btn").click(async (ev) => {
        ev.preventDefault();
        const btn = ev.currentTarget;
        const attackerId = btn.dataset.attackerId;
        const weaponUuid = btn.dataset.weaponUuid;
        const actor = game.actors.get(attackerId) || canvas.tokens.placeables.find(t => t.actor?.id === attackerId)?.actor;

        if (!actor) return ui.notifications.warn("Not Dice | Actor no encontrado.");
        if (!actor.isOwner && !game.user.isGM) return ui.notifications.warn("Not Dice | No tienes permiso para controlar este personaje.");

        const targets = Array.from(game.user.targets);
        if (targets.length === 0) {
            return ui.notifications.warn("Not Dice | Selecciona primero un nuevo objetivo.");
        }

        const weapon = await fromUuid(weaponUuid);
        if (!weapon) return ui.notifications.warn("Not Dice | Arma no encontrada.");

        const attackActivity = weapon.system.activities?.find(a => a.type === "attack");
        if (!attackActivity) return ui.notifications.warn("Not Dice | No se encontró actividad de ataque en este objeto.");

        btn.disabled = true;
        btn.style.opacity = "0.6";
        btn.innerHTML = "<i class='fas fa-check'></i> Ataque Hender Iniciado";

        try {
            await attackActivity.rollAttack({
                event: ev,
                isCleaveAttack: true
            });
        } catch (e) {
            (globalThis.notDiceLogger || console).error("Error launching Cleave attack", e);
        }
    });

    $html.find(".not-dice-nick-attack-btn").click(async (ev) => {
        ev.preventDefault();
        const btn = ev.currentTarget;
        const attackerId = btn.dataset.attackerId;
        const weaponUuid = btn.dataset.weaponUuid;
        const actor = game.actors.get(attackerId) || canvas.tokens.placeables.find(t => t.actor?.id === attackerId)?.actor;

        if (!actor) return ui.notifications.warn("Not Dice | Actor no encontrado.");
        if (!actor.isOwner && !game.user.isGM) return ui.notifications.warn("Not Dice | No tienes permiso para controlar este personaje.");

        const targets = Array.from(game.user.targets);
        if (targets.length === 0) {
            return ui.notifications.warn("Not Dice | Selecciona primero un nuevo objetivo.");
        }

        const weapon = await fromUuid(weaponUuid);
        if (!weapon) return ui.notifications.warn("Not Dice | Arma no encontrada.");

        const attackActivity = weapon.system.activities?.find(a => a.type === "attack");
        if (!attackActivity) return ui.notifications.warn("Not Dice | No se encontró actividad de ataque en este objeto.");

        btn.disabled = true;
        btn.style.opacity = "0.6";
        btn.innerHTML = "<i class='fas fa-check'></i> Ataque Mellar Iniciado";

        try {
            await attackActivity.rollAttack({
                event: ev,
                isNickAttack: true
            });
        } catch (e) {
            (globalThis.notDiceLogger || console).error("Error launching Nick attack", e);
        }
    });

    $html.find(".not-dice-graze-apply-btn").click(async (ev) => {
        ev.preventDefault();
        const btn = ev.currentTarget;
        if (btn.disabled) return;

        const attackerId = btn.dataset.attackerId;
        const attacker = game.actors.get(attackerId) || canvas.tokens.placeables.find(t => t.actor?.id === attackerId)?.actor;
        if (!attacker) return ui.notifications.warn("Not Dice | Actor no encontrado.");
        if (!attacker.isOwner && !game.user.isGM) return ui.notifications.warn("Not Dice | No tienes permiso para controlar este personaje.");

        const targetIds = btn.dataset.targetIds.split(",");
        const abilityMod = parseInt(btn.dataset.abilityMod) || 0;
        const damageType = btn.dataset.damageType;
        const weaponName = btn.dataset.weaponName;
        const weaponUuid = btn.dataset.weaponUuid;

        btn.disabled = true;
        btn.style.opacity = "0.5";
        btn.innerHTML = "<i class='fas fa-check'></i> Rozar Iniciado";

        if (game.user.isGM) {
            const item = weaponUuid ? await fromUuid(weaponUuid) : null;
            const activity = item?.system?.activities?.find(a => a.type === "save" || a.type === "damage" || a.type === "attack")
                || (item?.system?.activities?.size > 0 ? item.system.activities.first() : null)
                || item;

            if (!item || !activity) return ui.notifications?.warn("Not Dice | No se pudo recuperar el arma/actividad para Rozar.");

            await activity.rollDamage({
                event: notDiceMockEvent({ targetIds: targetIds }),
                options: {
                    notDiceAutoTriggered: true,
                    notDicePreCalculatedTotals: [abilityMod],
                    notDicePreCalculatedParts: [{ formula: abilityMod.toString(), type: damageType }],
                    notDiceMultipliers: {},
                    notDiceApplyMastery: false
                }
            });
        } else {
            const gmId = notDiceFirstActiveGmId();
            if (!gmId || !game.socket) {
                ui.notifications.warn("Not Dice | No hay ningún GM activo para aplicar el daño.");
                btn.disabled = false;
                btn.style.opacity = "1";
                btn.innerHTML = "<i class='fas fa-gavel'></i> Aplicar Rozar";
                return;
            }
            game.socket.emit("module.not-dice", {
                type: "not-dice.apply-graze",
                attackerId,
                targetIds,
                abilityMod,
                damageType,
                weaponName,
                weaponUuid,
                senderName: game.user.name,
                targetUserId: gmId
            });
            ui.notifications.info("Not Dice | Solicitud de Rozar enviada al GM.");
        }
    });
});

Hooks.on("preUpdateCombat", (combat, updateData, options, userId) => {
    // Solo actuar si el turno o la ronda están a punto de cambiar
    const turnChanging = updateData.hasOwnProperty("turn");
    const roundChanging = updateData.hasOwnProperty("round");
    if (turnChanging || roundChanging) {
        combat._notDiceEndingCombatState = {
            actorId: combat.combatant?.actor?.id || null,
            actorName: combat.combatant?.actor?.name || null,
            round: combat.round,
            turn: combat.turn
        };
    }
});

Hooks.on("updateCombat", async (combat, changed, options, userId) => {
    if (!game.user.isGM) return;

    // Solo actuar si el turno o la ronda han cambiado
    const turnChanged = changed.hasOwnProperty("turn");
    const roundChanged = changed.hasOwnProperty("round");
    if (!turnChanged && !roundChanged) return;

    const currentRound = combat.round;
    const currentTurn = combat.turn;

    // 1. Obtener datos del combatiente que acaba de comenzar su turno (para condición 2 de Debilitar)
    const startingCombatant = combat.combatant;
    const startingActorId = startingCombatant?.actor?.id || null;
    const lowerStartingActorName = (startingCombatant?.actor?.name || "").toLowerCase();

    // 2. Obtener los datos del turno que acaba de terminar (para condición 2 de Molestar)
    const endingState = combat._notDiceEndingCombatState;
    delete combat._notDiceEndingCombatState; // Limpiar

    const previousActorId = endingState?.actorId || null;
    const lowerAttackerName = (endingState?.actorName || "").toLowerCase();
    const endingRound = endingState?.round;
    const endingTurn = endingState?.turn;

    // Recorrer todos los combatientes para buscar y procesar efectos de maestría
    for (const combatant of combat.combatants) {
        const targetActor = combatant.actor;
        if (!targetActor) continue;

        const getActorEffects = globalThis.notDiceGetActorEffects;
        const effects = typeof getActorEffects === "function"
            ? getActorEffects(targetActor)
            : Array.from(targetActor.appliedEffects || targetActor.effects || []);

        const masteryEffects = effects.filter(e => {
            return notDiceIsVexEffect(e) || notDiceIsSapEffect(e) || notDiceIsSlowEffect(e);
        });

        for (const e of masteryEffects) {
            const eName = (e.name || e.label || "").toLowerCase();
            const flags = e.flags?.["not-dice"] || e.getFlag?.("not-dice") || {};
            const isVex = notDiceIsVexEffect(e);
            const isSap = notDiceIsSapEffect(e);
            const isSlow = notDiceIsSlowEffect(e);

            const appliedRound = flags.appliedRound;
            const appliedTurn = flags.appliedTurn;
            const appliedActorId = flags.appliedActorId;

            // Si no tiene tracking de inicio, lo hacemos expirar
            if (appliedRound === undefined || appliedTurn === undefined) {
                await targetActor.deleteEmbeddedDocuments("ActiveEffect", [e.id]);
                continue;
            }

            // Condición 4: Pasa más de una ronda del turno en donde se recibió el efecto y este sigue activo
            const roundsDiff = currentRound - appliedRound;
            let roundsExceeded = false;
            if (roundsDiff > 1) {
                roundsExceeded = true;
            } else if (roundsDiff === 1) {
                if (currentTurn > appliedTurn) {
                    roundsExceeded = true;
                }
            }

            if (roundsExceeded) {
                await targetActor.deleteEmbeddedDocuments("ActiveEffect", [e.id]);
                let effectType = "Molestar";
                if (isSap) effectType = "Debilitar";
                else if (isSlow) effectType = "Ralentizar";
                ui.notifications?.info(`Not Dice | ${effectType} Expirado (más de 1 ronda transcurrida) en ${targetActor.name}`);
                continue;
            }

            // Condición 2 para Molestar: Luego de un cambio de turno, la próxima vez que el actor que lo aplicó termine un turno
            if (isVex && previousActorId && (appliedActorId === previousActorId || eName.includes(`(${lowerAttackerName})`))) {
                const wasAppliedOnEndingTurn = Number(appliedRound) === Number(endingRound) && Number(appliedTurn) === Number(endingTurn);
                if (!wasAppliedOnEndingTurn) {
                    await targetActor.deleteEmbeddedDocuments("ActiveEffect", [e.id]);
                    ui.notifications?.info(`Not Dice | Molestar Expirado: ${e.name} en ${targetActor.name}`);
                    continue;
                }
            }

            // Condición 2 para Debilitar / Ralentizar: La próxima vez que el actor que lo aplicó comience un turno
            if ((isSap || isSlow) && startingActorId && (appliedActorId === startingActorId || eName.includes(`(${lowerStartingActorName})`))) {
                const wasAppliedOnCurrentTurn = Number(appliedRound) === Number(currentRound) && Number(appliedTurn) === Number(currentTurn);
                if (!wasAppliedOnCurrentTurn) {
                    await targetActor.deleteEmbeddedDocuments("ActiveEffect", [e.id]);
                    ui.notifications?.info(`Not Dice | ${isSap ? "Debilitar" : "Ralentizar"} Expirado: ${e.name} en ${targetActor.name}`);
                }
            }
        }
    }
});

Hooks.on("deleteCombat", async (combat, options, userId) => {
    if (!game.user.isGM) return;

    for (const combatant of combat.combatants) {
        const targetActor = combatant.actor;
        if (!targetActor) continue;

        const getActorEffects = globalThis.notDiceGetActorEffects;
        const effects = typeof getActorEffects === "function"
            ? getActorEffects(targetActor)
            : Array.from(targetActor.appliedEffects || targetActor.effects || []);

        const masteryEffects = effects.filter(e => {
            return notDiceIsVexEffect(e) || notDiceIsSapEffect(e) || notDiceIsSlowEffect(e);
        });

        if (masteryEffects.length > 0) {
            const idsToDelete = masteryEffects.map(e => e.id);
            await targetActor.deleteEmbeddedDocuments("ActiveEffect", idsToDelete);
        }
    }
});

Hooks.on("updateActiveEffect", (effect, changed, options, userId) => {
    if (!game.user.isGM) return;

    // Verificar si el efecto ha sido desactivado
    if (changed.hasOwnProperty("disabled") && changed.disabled === true) {
        const name = (effect.name || effect.label || "").toLowerCase();
        const flags = effect.flags?.["not-dice"] || effect.getFlag?.("not-dice") || {};

        const isMasteryEffect = notDiceIsVexEffect(effect) || notDiceIsSapEffect(effect) || notDiceIsSlowEffect(effect);

        if (isMasteryEffect) {
            const actor = effect.parent;
            if (actor && actor.documentName === "Actor") {
                // Eliminar el documento del efecto por completo tras un breve delay para evitar colisiones
                setTimeout(async () => {
                    try {
                        const existingEffect = actor.effects.get(effect.id);
                        if (existingEffect) {
                            await actor.deleteEmbeddedDocuments("ActiveEffect", [effect.id]);
                            (globalThis.notDiceLogger || console).debug(`Deleted disabled/expired mastery effect: ${effect.name}`);
                        }
                    } catch (e) {
                        (globalThis.notDiceLogger || console).error("Error deleting disabled mastery effect", e);
                    }
                }, 100);
            }
        }
    }
});

Hooks.on("deleteActiveEffect", async (effect, options, userId) => {
    if (!game.user.isGM) return;

    const isSlow = notDiceIsSlowEffect(effect);

    if (!isSlow) return;

    const actor = effect.parent;
    if (!actor || actor.documentName !== "Actor") return;

    // Verificar si el efecto eliminado era el que tenía los cambios de movimiento
    const hadChanges = effect.changes && effect.changes.some(c => c.key?.startsWith("system.attributes.movement."));
    if (!hadChanges) return;

    // Obtener los efectos restantes
    const getActorEffects = globalThis.notDiceGetActorEffects;
    const effects = typeof getActorEffects === "function"
        ? getActorEffects(actor)
        : Array.from(actor.appliedEffects || actor.effects || []);

    const remainingSlows = effects.filter(e => {
        return e.id !== effect.id && notDiceIsSlowEffect(e);
    });

    if (remainingSlows.length === 0) return;

    // Verificar si alguno de los restantes ya tiene cambios (por si acaso)
    const alreadyHasChanges = remainingSlows.some(e => e.changes && e.changes.some(c => c.key?.startsWith("system.attributes.movement.")));
    if (alreadyHasChanges) return;

    // Transferir los cambios al primer efecto de ralentizar restante
    const slowToUpdate = remainingSlows[0];
    const changes = [
        { key: "system.attributes.movement.walk", mode: 2, value: "-10" },
        { key: "system.attributes.movement.fly", mode: 2, value: "-10" },
        { key: "system.attributes.movement.swim", mode: 2, value: "-10" },
        { key: "system.attributes.movement.climb", mode: 2, value: "-10" },
        { key: "system.attributes.movement.burrow", mode: 2, value: "-10" }
    ];

    try {
        await slowToUpdate.update({ changes });
        (globalThis.notDiceLogger || console).debug(`Transferred Slow changes to remaining effect: ${slowToUpdate.name} on ${actor.name}`);
    } catch (err) {
        (globalThis.notDiceLogger || console).error("Error transferring Slow changes", err);
    }
});

Hooks.on("dnd5e.preRollDamage", (activity, rollConfig) => {
    if (rollConfig) {
        rollConfig.consume = false;
        if (rollConfig.options) rollConfig.options.consume = false;
    }
});

Hooks.on("dnd5e.preRollHealing", (activity, rollConfig) => {
    if (rollConfig) {
        rollConfig.consume = false;
        if (rollConfig.options) rollConfig.options.consume = false;
    }
});

// Prevenir la eliminación automática de consumibles u objetos de la mochila al llegar a cantidad 0
Hooks.on("dnd5e.preUseActivity", (activity, usageConfig, dialogConfig, messageConfig) => {
    if (usageConfig?.consume) {
        usageConfig.consume.destroy = false;
    }
});

Hooks.on("dnd5e.preUseItem", (item, config, options) => {
    if (config) {
        config.destroy = false;
    }
});

const notDiceGetLevelsAutoCoverBonus = (attackerToken, targetToken) => {
    const autoCoverMod = game.modules?.get("levelsautocover");
    if (!autoCoverMod?.active || !attackerToken || !targetToken || attackerToken.id === targetToken.id) {
        return null;
    }

    try {
        let result = null;
        if (typeof autoCoverMod.api?.computeCover === "function") {
            result = autoCoverMod.api.computeCover(attackerToken, targetToken);
        } else if (typeof globalThis.AutoCover?.calculateCover === "function") {
            result = globalThis.AutoCover.calculateCover(attackerToken, targetToken, { apiMode: true })?.result || null;
        }

        const tierId = result?.tier?.id;
        if (!tierId || tierId === "none") return null;

        const statuses = targetToken.actor?.statuses;
        if (tierId === "half") {
            return {
                tierId,
                acBonus: 2,
                isTotalCover: false,
                alreadyApplied: !!statuses?.has?.("coverHalf"),
                shortLabel: "Cobertura Media",
                badgeLabel: "Cobertura Media (+2 CA)"
            };
        }
        if (tierId === "threeQuarters") {
            return {
                tierId,
                acBonus: 5,
                isTotalCover: false,
                alreadyApplied: !!statuses?.has?.("coverThreeQuarters"),
                shortLabel: "Cobertura 3/4",
                badgeLabel: "Cobertura 3/4 (+5 CA)"
            };
        }
        if (tierId === "total") {
            return {
                tierId,
                acBonus: 0,
                isTotalCover: true,
                alreadyApplied: !!statuses?.has?.("coverTotal"),
                shortLabel: "Cobertura Total",
                badgeLabel: "Cobertura Total"
            };
        }
    } catch (err) {
        (globalThis.notDiceLogger || console).debug("LevelsAutoCover: error al calcular cobertura", err);
    }
    return null;
};

const notDiceIsAnimaterSyncEnabled = () => {
    if (!game.modules?.get("animater")?.active) return false;
    return !game.settings?.settings?.has?.("not-dice.syncAnimaterOnDamage")
        || game.settings.get("not-dice", "syncAnimaterOnDamage");
};

const notDiceExtractAnimaterRecipeId = (recipe) => {
    if (!recipe) return null;
    if (typeof recipe === "string") return recipe;
    return recipe.id || recipe.key || recipe.slug || recipe.recipeId || recipe.name || null;
};

const notDicePlayAnimaterOnDamage = async ({ item, attackerToken = null, attackerActor = null, targets = [], attackRollMessageId = null } = {}) => {
    if (!notDiceIsAnimaterSyncEnabled() || !item) return;
    const animaterApi = game.modules?.get("animater")?.api;
    if (!animaterApi || typeof animaterApi.play !== "function") return;

    const source = attackerToken
        || canvas?.tokens?.controlled?.find(t => t.actor?.id === attackerActor?.id)
        || canvas?.tokens?.placeables?.find(t => t.actor?.id === attackerActor?.id)
        || canvas?.tokens?.controlled?.[0]
        || null;
    const validTargets = (Array.isArray(targets) ? targets : []).filter(Boolean);

    const pendingMap = globalThis._notDicePendingAnimater;
    let pendingEntry = null;
    if (pendingMap instanceof Map) {
        if (item.uuid && pendingMap.has(item.uuid)) {
            pendingEntry = pendingMap.get(item.uuid);
            pendingMap.delete(item.uuid);
        } else if (item.name && pendingMap.has(`name:${item.name}`)) {
            pendingEntry = pendingMap.get(`name:${item.name}`);
            pendingMap.delete(`name:${item.name}`);
        }
    }

    const candidates = [];
    const addCandidate = (val) => {
        if (!val) return;
        if (typeof val === "object" || typeof val === "string") {
            if (!candidates.includes(val)) candidates.push(val);
        }
    };

    // 1. Receta exacta capturada en animater.preDispatch durante el ataque
    if (pendingEntry?.recipe) {
        addCandidate(pendingEntry.recipe);
    }

    // 2. Resolver receta mediante la API oficial de Animater (objeto { type, item, actor } o mensaje)
    if (typeof animaterApi.resolve === "function") {
        for (const evType of ["attack", "damage", "use"]) {
            try {
                const resolved = animaterApi.resolve({ type: evType, item, actor: item.actor || attackerActor });
                if (resolved) addCandidate(resolved);
            } catch (_) { /* ignore */ }
        }
        const attackMsg = attackRollMessageId ? game.messages?.get(attackRollMessageId) : null;
        if (attackMsg) {
            try {
                const resolved = animaterApi.resolve(attackMsg);
                if (resolved) addCandidate(resolved);
            } catch (_) { /* ignore */ }
        }
        try {
            const resolved = animaterApi.resolve(item);
            if (resolved) addCandidate(resolved);
        } catch (_) { /* ignore */ }
    }

    // 3. Fallback por identificador de arma / nombre
    const baseItem = item.system?.type?.baseItem || item.system?.baseItem || "";
    if (baseItem) {
        addCandidate(`attack:${String(baseItem).toLowerCase()}`);
        addCandidate(String(baseItem).toLowerCase());
    }
    if (item.name) {
        const slug = String(item.name).trim().toLowerCase().replace(/\s+/g, "-");
        addCandidate(`attack:${slug}`);
        addCandidate(slug);
        addCandidate(item.name);
    }

    try {
        globalThis._notDiceAllowAnimaterPlay = true;
        let lastErr = null;
        for (const recipeOrId of candidates) {
            try {
                await animaterApi.play(recipeOrId, {
                    source,
                    targets: validTargets,
                    item,
                    actor: item.actor || attackerActor,
                    weaponMode: pendingEntry?.event?.weaponMode
                });
                return;
            } catch (err) {
                lastErr = err;
                const msg = String(err?.message || err || "");
                if (!msg.includes("Unknown Animater recipe")) {
                    throw err;
                }
            }
        }
        if (lastErr) {
            (globalThis.notDiceLogger || console).debug("Animater: no se encontró receta para el ataque", { item: item.name, candidates, error: lastErr.message });
        }
    } catch (err) {
        (globalThis.notDiceLogger || console).warn("Error al reproducir animación de Animater al aplicar daño", err);
    } finally {
        globalThis._notDiceAllowAnimaterPlay = false;
    }
};

Hooks.on("animater.preDispatch", (event, recipe) => {
    if (globalThis._notDiceAllowAnimaterPlay) return;
    if (!notDiceIsAnimaterSyncEnabled()) return;

    const msg = event?.message || (event?.messageId ? game.messages?.get(event.messageId) : null);
    const isNotDiceAttackMsg = !!msg?.getFlag?.("not-dice", "attackRoll");
    const eventActivity = event?.activity || event?.subject || null;
    let eventItem = event?.item || eventActivity?.item || null;
    if (!eventItem && msg?.flags?.dnd5e?.item?.uuid && typeof fromUuidSync === "function") {
        try { eventItem = fromUuidSync(msg.flags.dnd5e.item.uuid); } catch (_) { /* ignore */ }
    }

    const isAttackActivity = event?.type === "attack"
        || event?.action === "attack"
        || eventActivity?.type === "attack"
        || msg?.flags?.dnd5e?.roll?.type === "attack"
        || msg?.flags?.dnd5e?.activity?.type === "attack";
    const hasAttackActivity = !!eventItem?.system?.activities?.some?.(a => a.type === "attack");
    const isUseCardWithAttack = (event?.type === "use" || event?.type === "item" || !!msg?.flags?.dnd5e?.activity)
        && (isAttackActivity || hasAttackActivity);

    if (isNotDiceAttackMsg || isAttackActivity || isUseCardWithAttack) {
        if (recipe) {
            globalThis._notDicePendingAnimater = globalThis._notDicePendingAnimater || new Map();
            const entry = { recipe, event, timestamp: Date.now() };
            if (eventItem?.uuid) globalThis._notDicePendingAnimater.set(eventItem.uuid, entry);
            if (eventItem?.name) globalThis._notDicePendingAnimater.set(`name:${eventItem.name}`, entry);
        }
        (globalThis.notDiceLogger || console).debug("Animater preDispatch: animación diferida hasta aplicar daño.", { event, recipe });
        return false;
    }
});

Hooks.on("preDeleteItem", (item, options, userId) => {
    const isConsumption = !!(options?.isConsumption || options?.dnd5e?.cause === "consumption" || options?.cause === "consumption");
    const quantityIsZero = item?.system?.quantity === 0;

    if (isConsumption || (quantityIsZero && (item?.type === "consumable" || item?.type === "loot"))) {
        (globalThis.notDiceLogger || console).info(`Prevenido borrado automático del objeto '${item.name}' al llegar a cantidad 0.`);
        return false;
    }
});

// Compatibilidad dnd5e 6.0+: 'postFallDamage' y tiradas de daño ambiental llaman a 'dnd5e.rollDamageV2'
// pasando únicamente 'rolls' sin el segundo parámetro 'data' ({ subject: Activity }).
// Módulos como Autoanimations (7.1+) asumen que 'data.subject' siempre existe, lanzando TypeError al caer tokens.
(() => {
    const originalCallAll = Hooks.callAll;
    Hooks.callAll = function (hook, ...args) {
        if (hook === "dnd5e.rollDamageV2" || hook === "dnd5e.rollDamage") {
            const dummyActivity = {
                actor: { hits: {} },
                hits: {},
                description: {},
                target: {},
                relativeID: "dummy"
            };
            if (args.length < 2 || !args[1] || typeof args[1] !== "object") {
                args[1] = { subject: dummyActivity };
            } else if (!args[1].subject) {
                args[1].subject = dummyActivity;
            } else if (typeof args[1].subject === "object" && !args[1].subject.actor) {
                args[1].subject.actor = { hits: {} };
            }
        }
        return originalCallAll.apply(this, [hook, ...args]);
    };
})();

// ============================================================
// Ataque Rápido al Apuntar (Hover 2s sobre token hostil)
// ============================================================
(() => {
    let hoverTimer = null;
    let hideGraceTimer = null;
    let activeTargetId = null;
    let overlayEl = null;

    const clearQuickAttackHover = () => {
        if (hoverTimer) {
            clearTimeout(hoverTimer);
            hoverTimer = null;
        }
        if (hideGraceTimer) {
            clearTimeout(hideGraceTimer);
            hideGraceTimer = null;
        }
        activeTargetId = null;
        if (overlayEl && overlayEl.parentNode) {
            overlayEl.parentNode.removeChild(overlayEl);
        }
        overlayEl = null;
    };

    const collectQuickAttackEntries = (actor) => {
        if (!actor) return [];
        const entriesMap = new Map();

        const addEntry = (item, { equipped = false, favorite = false, activity = null } = {}) => {
            if (!item) return;
            const key = activity ? `${item.id}:${activity.id}` : `${item.id}`;
            if (entriesMap.has(key)) {
                const existing = entriesMap.get(key);
                if (equipped) existing.equipped = true;
                if (favorite) existing.favorite = true;
                return;
            }
            entriesMap.set(key, {
                key,
                item,
                activity,
                name: activity ? `${item.name} (${activity.name})` : item.name,
                img: activity?.img || item.img || "icons/svg/sword.svg",
                toHit: item.labels?.toHit || "",
                equipped,
                favorite
            });
        };

        // 1. Armas equipadas
        for (const item of actor.items || []) {
            if (item.type === "weapon" && item.system?.equipped === true) {
                addEntry(item, { equipped: true });
            }
        }

        // 2. Favoritos del actor (armas, objetos, conjuros, rasgos)
        const favorites = Array.isArray(actor.system?.favorites) ? [...actor.system.favorites] : [];
        favorites.sort((a, b) => (Number(a?.sort) || 0) - (Number(b?.sort) || 0));

        for (const fav of favorites) {
            const rawId = String(fav?.id || "");
            if (!rawId) continue;

            const actMatch = rawId.match(/\.Item\.([^.]+)\.Activity\.([^.]+)$/);
            if (actMatch) {
                const favItem = actor.items?.get(actMatch[1]);
                const favAct = favItem?.system?.activities?.get?.(actMatch[2])
                    || favItem?.system?.activities?.find?.(a => a.id === actMatch[2])
                    || null;
                if (favItem) {
                    addEntry(favItem, {
                        equipped: favItem.type === "weapon" && favItem.system?.equipped === true,
                        favorite: true,
                        activity: favAct
                    });
                }
                continue;
            }

            if (fav?.type === "item" || rawId.includes(".Item.")) {
                const itemId = rawId.startsWith(".Item.") ? rawId.slice(6) : rawId.split(".").pop();
                const favItem = actor.items?.get(itemId);
                if (favItem) {
                    addEntry(favItem, {
                        equipped: favItem.type === "weapon" && favItem.system?.equipped === true,
                        favorite: true
                    });
                }
            }
        }

        return Array.from(entriesMap.values());
    };

    const openQuickAttackSelectorDialog = async (attackerToken, targetToken) => {
        const actor = attackerToken?.actor;
        if (!actor) return;

        const entries = collectQuickAttackEntries(actor);
        if (entries.length === 0) {
            ui.notifications?.warn(`Not Dice | ${actor.name} no tiene armas equipadas ni objetos marcados como favoritos.`);
            return;
        }

        const cardsHtml = entries.map((entry, idx) => {
            const tags = [];
            if (entry.equipped) tags.push(`<span style="color:#4caf50;">Equipada</span>`);
            if (entry.favorite) tags.push(`<span style="color:#ffca28;">★ Favorito</span>`);
            if (entry.toHit) tags.push(`<span style="color:#90caf9;">${entry.toHit}</span>`);
            const subtitle = tags.join(" · ");

            return `
                <button type="button" class="not-dice-quick-attack-card" data-entry-idx="${idx}" style="width:126px; height:146px; border:2px solid var(--color-border-light-2, #aaa); border-radius:10px; cursor:pointer; background-color:rgba(20,20,24,0.85); background-image:url('${entry.img}'); background-size:cover; background-position:center; position:relative; overflow:hidden; transition:transform 0.18s, border-color 0.18s, box-shadow 0.18s; box-shadow:0 4px 8px rgba(0,0,0,0.25); padding:0; outline:none; flex-shrink:0;">
                    <div style="position:absolute; bottom:0; left:0; right:0; background:rgba(0,0,0,0.82); color:#fff; padding:7px 6px; font-weight:bold; font-size:0.86em; line-height:1.2; text-shadow:1px 1px 2px #000; border-top:1px solid rgba(255,255,255,0.15);">
                        <div style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${entry.name}">${entry.name}</div>
                        ${subtitle ? `<div style="font-size:0.8em; font-weight:bold; margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${subtitle}</div>` : ""}
                    </div>
                </button>
            `;
        }).join("");

        const dialogContent = `
            <div style="text-align:center; padding:8px 4px; font-family:inherit;">
                <h3 style="margin:0 0 12px 0; font-size:1.1em; border-bottom:1px solid rgba(128,128,128,0.25); padding-bottom:8px; color:inherit; font-weight:bold;">
                    Atacar a <span style="color:#ff5252;">${targetToken?.name || "Objetivo"}</span> con ${actor.name}
                </h3>
                <div style="display:flex; justify-content:center; flex-wrap:wrap; gap:12px; padding:4px 0; max-height:340px; overflow-y:auto;">
                    ${cardsHtml}
                </div>
            </div>
            <style>
                .not-dice-quick-attack-card:hover {
                    transform: scale(1.05);
                    border-color: #ff5252 !important;
                    box-shadow: 0 6px 14px rgba(255, 82, 82, 0.4) !important;
                }
                .dialog-buttons, nav.dialog-buttons, footer.dialog-buttons {
                    display: none !important;
                }
            </style>
        `;

        const DialogV2 = foundry?.applications?.api?.DialogV2;
        let dialogApp = null;

        const bindEvents = (htmlElement) => {
            htmlElement.querySelectorAll(".not-dice-quick-attack-card").forEach(btn => {
                btn.addEventListener("click", async (ev) => {
                    ev.preventDefault();
                    const idx = Number(btn.dataset.entryIdx);
                    const chosen = entries[idx];
                    if (dialogApp && typeof dialogApp.close === "function") {
                        await dialogApp.close();
                    }
                    if (!chosen) return;
                    try {
                        if (chosen.activity && typeof chosen.activity.use === "function") {
                            await chosen.activity.use({ event: ev });
                        } else if (typeof chosen.item.use === "function") {
                            await chosen.item.use({ event: ev });
                        }
                    } catch (err) {
                        (globalThis.notDiceLogger || console).error("Quick Attack Hover: error al iniciar ataque", err);
                    }
                });
            });
        };

        const dialogWidth = Math.min(580, Math.max(320, entries.length * 142 + 40));
        if (DialogV2) {
            dialogApp = new DialogV2({
                window: { title: "Ataque Rápido" },
                content: dialogContent,
                position: { width: dialogWidth },
                buttons: [{ action: "cancel", label: "Cancelar" }]
            });
            await dialogApp.render(true);
            bindEvents(dialogApp.element);
        } else {
            dialogApp = new Dialog({
                title: "Ataque Rápido",
                content: dialogContent,
                buttons: {},
                render: (html) => bindEvents(html[0] || html)
            }, { width: dialogWidth });
            dialogApp.render(true);
        }
    };

    const showQuickAttackOverlay = (attackerToken, targetToken) => {
        clearQuickAttackHover();
        if (!canvas?.stage || !canvas?.app?.view || !targetToken) return;

        const center = targetToken.center || targetToken.getCenterPoint?.();
        if (!center) return;

        const screenPoint = canvas.stage.worldTransform.apply(center);
        const viewRect = canvas.app.view.getBoundingClientRect();
        const clientX = viewRect.left + screenPoint.x;
        const clientY = viewRect.top + screenPoint.y;

        activeTargetId = targetToken.id;

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "not-dice-quick-attack-hover-btn";
        btn.title = `Atacar a ${targetToken.name}`;
        btn.style.cssText = [
            "position:fixed",
            `left:${Math.round(clientX)}px`,
            `top:${Math.round(clientY)}px`,
            "transform:translate(-50%, -50%)",
            "z-index:90",
            "width:46px",
            "height:46px",
            "border-radius:50%",
            "border:2px solid #ff5252",
            "background:radial-gradient(circle, rgba(197,34,31,0.92) 0%, rgba(110,15,15,0.95) 100%)",
            "box-shadow:0 0 14px rgba(255,82,82,0.85), 0 3px 8px rgba(0,0,0,0.6)",
            "cursor:pointer",
            "display:flex",
            "align-items:center",
            "justify-content:center",
            "padding:6px",
            "transition:transform 0.15s ease, box-shadow 0.15s ease"
        ].join(";");
        btn.innerHTML = `<img src="icons/svg/sword.svg" alt="Atacar" style="width:28px; height:28px; border:none; filter:drop-shadow(0 1px 2px #000); pointer-events:none;" />`;

        btn.addEventListener("mouseenter", () => {
            if (hideGraceTimer) {
                clearTimeout(hideGraceTimer);
                hideGraceTimer = null;
            }
            btn.style.transform = "translate(-50%, -50%) scale(1.12)";
        });
        btn.addEventListener("mouseleave", () => {
            btn.style.transform = "translate(-50%, -50%)";
            hideGraceTimer = setTimeout(() => {
                if (!targetToken.hover) clearQuickAttackHover();
            }, 220);
        });
        btn.addEventListener("click", async (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            clearQuickAttackHover();
            if (typeof targetToken.setTarget === "function") {
                targetToken.setTarget(true, { user: game.user, releaseOthers: true, groupSelection: false });
            }
            await openQuickAttackSelectorDialog(attackerToken, targetToken);
        });

        document.body.appendChild(btn);
        overlayEl = btn;
    };

    Hooks.on("hoverToken", (token, hovered) => {
        const isEnabled = game.settings?.settings?.has?.("not-dice.enableQuickAttackHover")
            && game.settings.get("not-dice", "enableQuickAttackHover");
        if (!isEnabled) {
            clearQuickAttackHover();
            return;
        }

        if (hovered) {
            if (hoverTimer) {
                clearTimeout(hoverTimer);
                hoverTimer = null;
            }
            if (hideGraceTimer) {
                clearTimeout(hideGraceTimer);
                hideGraceTimer = null;
            }

            const attackerToken = canvas.tokens?.controlled?.[0];
            if (!attackerToken || !attackerToken.actor || !attackerToken.isOwner) return;
            if (attackerToken.id === token.id) return;
            if (token.document?.disposition !== CONST.TOKEN_DISPOSITIONS.HOSTILE) return;

            hoverTimer = setTimeout(() => {
                hoverTimer = null;
                const stillEnabled = game.settings?.settings?.has?.("not-dice.enableQuickAttackHover")
                    && game.settings.get("not-dice", "enableQuickAttackHover");
                const currentAttacker = canvas.tokens?.controlled?.[0];
                if (!stillEnabled || !token.hover || !currentAttacker || currentAttacker.id === token.id) return;
                showQuickAttackOverlay(currentAttacker, token);
            }, 2000);
        } else {
            if (hoverTimer) {
                clearTimeout(hoverTimer);
                hoverTimer = null;
            }
            if (activeTargetId === token.id && overlayEl) {
                hideGraceTimer = setTimeout(() => {
                    if (overlayEl && !overlayEl.matches(":hover")) {
                        clearQuickAttackHover();
                    }
                }, 250);
            }
        }
    });

    Hooks.on("canvasPan", clearQuickAttackHover);
    Hooks.on("canvasReady", clearQuickAttackHover);
    Hooks.on("controlToken", clearQuickAttackHover);
    Hooks.on("deleteToken", (tokenDoc) => {
        if (activeTargetId && tokenDoc?.id === activeTargetId) clearQuickAttackHover();
    });
})();




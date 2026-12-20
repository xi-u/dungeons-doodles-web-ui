import { computed, ref } from "vue";

// Module-level state so InkBar, views, and drawing tools all share the exact same live meter.
const inkCurrent = ref(100);
const inkMax = ref(100);
const characterCreated = ref(false);

function clampInk(value, max = inkMax.value) {
    const safeMax = Math.max(1, Number(max) || 100);
    const safeValue = Math.min(safeMax, Math.max(0, Number(value) || 0));
    return { value: safeValue, max: safeMax };
}

export function useInkMeter() {
    const inkPercent = computed(() => (inkCurrent.value / inkMax.value) * 100);

    function setInk(value, max = inkMax.value) {
        const next = clampInk(value, max);
        inkMax.value = next.max;
        inkCurrent.value = next.value;
    }

    function spendInk(amount) {
        setInk(inkCurrent.value - Number(amount || 0), inkMax.value);
    }

    function refundInk(amount) {
        setInk(inkCurrent.value + Number(amount || 0), inkMax.value);
    }

    function resetInk(max = inkMax.value) {
        const safeMax = Math.max(1, Number(max) || 100);
        inkMax.value = safeMax;
        inkCurrent.value = safeMax;
    }

    function markCharacterCreated(value = true) {
        characterCreated.value = Boolean(value);
    }

    return {
        inkCurrent,
        inkMax,
        inkPercent,
        characterCreated,
        markCharacterCreated,
        setInk,
        spendInk,
        refundInk,
        resetInk,
    };
}
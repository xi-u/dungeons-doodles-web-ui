<script setup>
import {computed, ref} from "vue";
import CharacterClass from "./CharacterClass.vue";
import CharacterRace from "./CharacterRace.vue";
import CharacterGender from "./CharacterGender.vue";
import CharacterPortrait from "./CharacterPortrait.vue";
import CharacterColor from "./CharacterColor.vue";
import CharacterProfile from "./CharacterProfile.vue";
import CharacterStatsDialog from "./CharacterStatsDialog.vue";
import SaveCharacterDialog from "./SaveCharacterDialog.vue";
import {characterStats} from "./customizationStats";
import {exportPortraitWithPaper} from "./portraitExport";

// A component that allows the user to customize their character by selecting a class, race, gender,
// and drawing a portrait. It also displays a preview of the character's profile.

const paperUrl = new URL("../assets/img/old-paper.jpg", import.meta.url).href;
const props = defineProps({
  catalog: {type: Object, required: true},
  sending: {type: Boolean, default: false},
  connected: {type: Boolean, default: false},
  playerName: {type: String, default: ""},
});
const emit = defineEmits(["submit"]);
const className = ref("");
const raceName = ref("");
const gender = ref("");
const pronouns = ref("");
const color = ref("#d5a448");
const portrait = ref("");
const preparingPortrait = ref(false);
const portraitError = ref("");
const portraitComponent = ref(null);
const showStatsInfo = ref(false);
const showProfile = ref(false);
const showSaveConfirm = ref(false);
const step = ref(0);

const steps = computed(() => [
  {label: "Class", done: Boolean(className.value)},
  {label: "Race", done: Boolean(raceName.value)},
  {label: "Gender", done: Boolean(gender.value)},
  {label: "Color", done: true},
  {label: "Portrait", done: Boolean(portrait.value)},
]);

const missing = computed(() => [
  !className.value && "a class",
  !raceName.value && "a race",
  !gender.value && "a gender",
].filter(Boolean));

function goTo(index) {
  step.value = Math.min(Math.max(index, 0), steps.value.length - 1);
}

function submitForm() {
  if (missing.value.length === 0 && !props.sending && !preparingPortrait.value && props.connected) {
    showSaveConfirm.value = true;
  }
}

function confirmSave() {
  showSaveConfirm.value = false;
  portraitComponent.value?.submitDrawing();
}

const selectedClass = computed(() => props.catalog.classes.find(option => option.name === className.value));
const selectedRace = computed(() => props.catalog.races.find(option => option.name === raceName.value));
const stats = computed(() => characterStats(selectedClass.value, selectedRace.value, props.catalog));

// Submit the character customization form by preparing the portrait and emitting the submit event
async function submitPortrait(png) {
  if (preparingPortrait.value || props.sending || !props.connected) {
    return;
  }
  const character = {
    className: className.value, raceName: raceName.value, gender: gender.value,
    pronouns: pronouns.value, color: color.value,
  };
  preparingPortrait.value = true;
  portraitError.value = "";
  try {
    character.portrait = await exportPortraitWithPaper(png, paperUrl);
    emit("submit", character);
  } catch (error) {
    console.error("Could not prepare portrait:", error);
    portraitError.value = "Your portrait could not be prepared. Please try again.";
  } finally {
    preparingPortrait.value = false;
  }
}
</script>

<template>
  <form class="customization" @submit.prevent="submitForm">
    <div class="book panel panel--gradient">
      <nav class="steps" aria-label="Character steps">
        <button v-for="(item, index) in steps" :key="item.label" type="button" class="btn btn--small step-tab"
                :class="{ 'step-tab--active': step === index }"
                :aria-current="step === index ? 'step' : null" @click="goTo(index)">
          {{ item.label }}<span v-if="item.done" class="check" aria-hidden="true"> ✓</span>
        </button>
        <button class="round-button" type="button" aria-label="About character stats"
                @click="showStatsInfo = true">?</button>
      </nav>

      <div class="step-body">
        <div v-show="step === 0">
          <CharacterClass v-model="className" :options="catalog.classes"/>
        </div>
        <div v-show="step === 1">
          <CharacterRace v-model="raceName" :options="catalog.races"/>
        </div>
        <div v-show="step === 2">
          <CharacterGender v-model="gender" v-model:pronouns="pronouns" :options="catalog.genders"/>
        </div>
        <div v-show="step === 3">
          <CharacterColor v-model="color" :player-name="playerName"/>
        </div>
        <div v-show="step === 4">
          <CharacterPortrait ref="portraitComponent" @change="portrait = $event" @submit="submitPortrait"/>
        </div>
      </div>

      <div class="step-footer">
        <button class="btn btn--small" type="button" :disabled="step === 0" @click="goTo(step - 1)">Back</button>
        <button class="btn btn--primary btn--small save-button" type="submit"
                :disabled="sending || preparingPortrait || !connected || missing.length > 0">
          {{ sending || preparingPortrait ? "SAVING..." : "SAVE" }}
        </button>
        <button class="btn btn--small" type="button" :disabled="step === steps.length - 1"
                @click="goTo(step + 1)">Next</button>
      </div>
    </div>

    <!-- Docked to the bottom of the screen: a summary bar that opens the full profile upwards -->
    <div class="profile-dock" @keydown.esc.stop.prevent="showProfile = false">
      <div v-if="showProfile" id="profile-sheet" class="profile-sheet">
        <CharacterProfile :player-name="playerName" :class-name="className" :race-name="raceName"
                          :gender="gender" :pronouns="pronouns" :portrait="portrait" :stats="stats"
                          :missing="missing"/>
      </div>
      <button class="dock-toggle" type="button" :aria-expanded="showProfile" aria-controls="profile-sheet"
              @click="showProfile = !showProfile">
        <span class="dock-portrait"><img v-if="portrait" :src="portrait" alt=""/></span>
        <span class="dock-text">
          <strong>{{ playerName || "Your character" }}</strong>
          <span>{{ [className, raceName].filter(Boolean).join(" · ") || "Profile" }}</span>
        </span>
        <span class="dock-chevron" aria-hidden="true">{{ showProfile ? "▼" : "▲" }}</span>
      </button>
      <p v-if="portraitError" class="save-error" role="alert">{{ portraitError }}</p>
    </div>
    <CharacterStatsDialog v-if="showStatsInfo" :stats="stats" @close="showStatsInfo = false"/>
    <SaveCharacterDialog v-if="showSaveConfirm" @confirm="confirmSave" @cancel="showSaveConfirm = false"/>
  </form>
</template>

<style scoped>
.customization {
  width: min(100%, 460px);
  height: 100%;
  min-height: 0;
  flex: 1 1 0;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
}

.book {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  flex: 1 1 0;
  min-height: 0;
  padding: 10px 12px;
}

.steps {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: none;
}

.step-tab {
  flex: 1;
  width: auto;
  min-width: 0;
  min-height: 48px;
  margin: 0;
  padding: 8px 2px;
  font-size: 0.85rem;
  white-space: nowrap;
}

.step-tab--active {
  filter: brightness(1.5);
}

.step-tab .check {
  color: #ffd98a;
}

.step-tab:focus-visible,
.round-button:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}

.step-body {
  flex: 1;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  scrollbar-color: #9c6a29 #281507;
}

.step-footer {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  flex: none;
}

.step-footer .btn {
  margin: 0;
  padding: 10px 6px;
  min-height: 52px;
}

.step-footer .save-button {
  min-height: 52px;
}

.round-button {
  display: grid;
  place-items: center;
  flex: none;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 2px solid #d5a448;
  border-radius: 50%;
  color: #fff;
  background: #291507;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.55);
  font: bold 1.2rem "Playfair", serif;
  cursor: pointer;
}

.round-button:hover {
  filter: brightness(1.35);
}

.profile-dock {
  position: relative;
  flex: none;
  width: 100%;
  margin-top: 8px;
}

.dock-toggle {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 6px 12px;
  border: 8px solid transparent;
  border-image: var(--sprite-frame) 50 round;
  border-radius: 12px;
  color: #e2d6bc;
  background: linear-gradient(180deg, #5c3412 0%, #301a0a 100%);
  box-shadow: 0 -4px 14px rgba(0, 0, 0, 0.45);
  font-family: "Playfair", serif;
  text-align: left;
  cursor: pointer;
}

.dock-toggle:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}

.dock-portrait {
  flex: none;
  width: 40px;
  height: 40px;
  border: 2px solid #d5a448;
  border-radius: 6px;
  background: url("../assets/img/old-paper.jpg") center/cover;
  overflow: hidden;
}

.dock-portrait img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.dock-text {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  line-height: 1.25;
}

.dock-text strong,
.dock-text span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dock-text strong {
  color: #ffe18c;
  font-size: 1rem;
}

.dock-text span {
  font-size: 0.85rem;
}

.dock-chevron {
  color: #ffe18c;
}

.save-error {
  margin-top: 6px;
  text-align: center;
}

/* Opens upwards from the dock, over the steps */
.profile-sheet {
  position: absolute;
  right: 0;
  bottom: calc(100% + 8px);
  left: 0;
  max-height: calc(100dvh - 210px);
  overflow-y: auto;
  z-index: 10;
}

.profile-sheet :deep(.profile) {
  position: static;
  width: 100%;
}
</style>

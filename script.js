// ====== DOM refs ======
const sizeInput = document.getElementById("size");
const elementsInput = document.getElementById("elements");
const generateBtn = document.getElementById("generate");
const sortBtn = document.getElementById("sort");
const resetBtn = document.getElementById("reset");
const algoSelect = document.getElementById("algo");
const speedSelect = document.getElementById("speed");
const barsContainer = document.getElementById("bars-container");

// New controls
const pauseBtn = document.getElementById("pause");
const resumeBtn = document.getElementById("resume");
const stopBtn = document.getElementById("stop");
const themeToggleBtn = document.getElementById("theme-toggle");

// Stats refs
const cmpEl = document.getElementById("cmp");
const swpEl = document.getElementById("swp");
const timeEl = document.getElementById("time");
const spaceEl = document.getElementById("space");
const statusEl = document.getElementById("status");

// Optional audio
const cmpSound = document.getElementById("cmp-sound");
const swpSound = document.getElementById("swp-sound");

// ====== State ======
let array = [];
let isSorting = false;

// NEW states
let isPaused = false;
let pauseResolver = null;
let isStopped = false;

// Stats
let comparisons = 0;
let swaps = 0;

const spaceComplexity = {
  bubble: "O(1)",
  selection: "O(1)",
  insertion: "O(1)",
  merge: "O(n)",
  quick: "O(log n) (avg) / O(n) worst",
  heap: "O(1)"
};

/* helper sleep (pausable & stoppable) */
function sleep(ms) {
  return new Promise(async resolve => {
    let elapsed = 0;
    const step = 20; // granularity
    while (elapsed < ms) {
      await pauseCheck();
      if (isStopped) return resolve(); // stop immediately
      await new Promise(r => setTimeout(r, step));
      elapsed += step;
    }
    resolve();
  });
}

/* pause check helper */
async function pauseCheck() {
  while (isPaused) {
    await new Promise(resolve => pauseResolver = resolve);
  }
  if (isStopped) throw new Error("STOPPED");
}

/* disable/enable controls while sorting */
function setControlsDisabled(val) {
  [sizeInput, elementsInput, generateBtn, algoSelect, speedSelect, sortBtn].forEach(el => {
    el.disabled = val;
    if (val) el.classList && el.classList.add("disabled");
    else el.classList && el.classList.remove("disabled");
  });

  // pause/resume/stop availability
  pauseBtn.disabled = !val || isPaused;   // show pause only while sorting and not paused
  resumeBtn.disabled = !val || !isPaused; // show resume only while paused
  stopBtn.disabled = !val;
}

/* render bars */
function renderBars() {
  barsContainer.innerHTML = "";
  const width = Math.max(6, Math.floor((barsContainer.clientWidth - 40) / Math.max(6, array.length)));
  array.forEach((val, idx) => {
    const bar = document.createElement("div");
    bar.className = "bar";
    bar.style.height = (val * 3) + "px";
    bar.style.width = Math.max(8, width) + "px";
    bar.dataset.index = idx;

    const label = document.createElement("div");
    label.className = "label";
    label.textContent = val;
    bar.appendChild(label);

    barsContainer.appendChild(bar);
  });
}

/* update two bars quickly without re-rendering whole container */
function updateBarAt(i) {
  const bars = document.querySelectorAll(".bar");
  const b = bars[i];
  if (!b) return;
  b.style.height = (array[i] * 3) + "px";
  const lbl = b.querySelector(".label");
  if (lbl) lbl.textContent = array[i];
}

/* swap visuals + data */
function swap(i, j) {
  const temp = array[i];
  array[i] = array[j];
  array[j] = temp;

  updateBarAt(i);
  updateBarAt(j);
}

/* play sound helpers (safe) */
function playCompareSound(){
  try {
    if (cmpSound) { cmpSound.currentTime = 0; cmpSound.play().catch(()=>{}); }
  } catch(e){}
}
function playSwapSound(){
  try {
    if (swpSound) { swpSound.currentTime = 0; swpSound.play().catch(()=>{}); }
  } catch(e){}
}

/* update stats UI */
function updateStats() {
  if (cmpEl) cmpEl.textContent = comparisons;
  if (swpEl) swpEl.textContent = swaps;
}

/* utility to clear classes */
function clearAllBarClasses() {
  document.querySelectorAll(".bar").forEach(b => {
    b.classList.remove("compare", "swap", "sorted");
  });
}

/* mark full array sorted */
function markAllSorted() {
  document.querySelectorAll(".bar").forEach(b => {
    b.classList.remove("compare", "swap");
    b.classList.add("sorted");
  });
}

/* generate array either from custom elements or random based on size */
function generateArray() {
  if (isSorting) return;
  clearAllBarClasses();

  const custom = elementsInput.value.trim();
  if (custom !== "") {
    const parts = custom.split(",").map(value => value.trim());
    const values = parts.map(Number);

    if (parts.length > 120 || parts.some(value => value === "") ||
        values.some(value => !Number.isInteger(value) || value < 1 || value > 100)) {
      if (statusEl) statusEl.textContent = "Enter 1–120 comma-separated whole numbers, each between 1 and 100.";
      return;
    }
    array = values;
  } else {
    const size = clampSize(Number(sizeInput.value));
    array = Array.from({ length: size }, () => randInt(5, 80));
  }

  comparisons = 0;
  swaps = 0;
  updateStats();
  if (timeEl) timeEl.textContent = "0 ms";
  if (statusEl) statusEl.textContent = `Generated an array of ${array.length} values.`;
  renderBars();
}
async function insertionSort(delay) {
  const n = array.length;
  for (let i = 1; i < n; i++) {
    await pauseCheck();
    const key = array[i];
    let j = i - 1;

    document.querySelectorAll(".bar")[i].classList.add("compare");
    await sleep(delay);

    while (j >= 0) {
      await pauseCheck();
      comparisons++;
      updateStats();
      playCompareSound();

      if (array[j] <= key) break;

      const bs = document.querySelectorAll(".bar");
      bs[j].classList.add("compare");
      bs[j + 1].classList.add("swap");
      await sleep(Math.max(20, delay / 2));

      array[j + 1] = array[j];
      updateBarAt(j + 1);
      bs[j].classList.remove("compare");
      bs[j + 1].classList.remove("swap");
      j--;
      swaps++;
      updateStats();
      playSwapSound();
      await sleep(Math.max(20, delay / 2));
    }

    array[j + 1] = key;
    updateBarAt(j + 1);
    for (let k = 0; k <= i; k++) {
      document.querySelectorAll(".bar")[k].classList.add("sorted");
    }
  }
  markAllSorted();
}


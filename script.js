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

  array = [];

  // read custom elements if present
  const custom = elementsInput.value.trim();
  if (custom !== "") {
    const parts = custom.split(",").map(s => s.trim()).filter(Boolean);
    for (let p of parts) {
      const n = Number(p);
      if (!isNaN(n)) array.push(n);
    }
    // if no valid numbers, fallback to size-based generation
    if (array.length === 0) {
      const size = clampSize(Number(sizeInput.value));
      for (let i = 0; i < size; i++) array.push(randInt(5, 80));
    }
  } else {
    const size = clampSize(Number(sizeInput.value));
    for (let i = 0; i < size; i++) array.push(randInt(5, 80));
  }

  renderBars();
}

/* small utilities */
function clampSize(n) {
  if (!n || isNaN(n)) return 30;
  return Math.min(120, Math.max(5, Math.floor(n)));
}
function randInt(a, b) {
  return Math.floor(Math.random() * (b - a + 1)) + a;
}

//
// ======= Sorting Algorithms (animated) =======
// Each algorithm uses array[] and updates DOM via classes and updateBarAt/swap
//

/* Bubble Sort */
async function bubbleSort(delay) {
  const n = array.length;
  const bars = () => document.querySelectorAll(".bar");
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < n - i - 1; j++) {
      await pauseCheck();
      const bs = bars();
      bs[j].classList.add("compare");
      bs[j+1].classList.add("compare");

      // stat: comparison
      comparisons++;
      if (comparisons % 1 === 0) { // every comparison update (kept for possible rate control)
        updateStats();
      }
      playCompareSound();

      await sleep(delay);

      if (array[j] > array[j+1]) {
        // swap visually
        bs[j].classList.remove("compare");
        bs[j+1].classList.remove("compare");
        bs[j].classList.add("swap");
        bs[j+1].classList.add("swap");
        await sleep(Math.max(20, delay/2));

        swap(j, j+1);
        swaps++;
        updateStats();
        playSwapSound();

        await sleep(Math.max(20, delay/2));
        bs[j].classList.remove("swap");
        bs[j+1].classList.remove("swap");
      } else {
        bs[j].classList.remove("compare");
        bs[j+1].classList.remove("compare");
      }
    }
    // this position is sorted
    const bs2 = document.querySelectorAll(".bar");
    bs2[n - 1 - i].classList.add("sorted");
  }
  markAllSorted();
}

/* Selection Sort */
async function selectionSort(delay) {
  const n = array.length;
  for (let i = 0; i < n; i++) {
    await pauseCheck();
    let minIdx = i;
    const bars = () => document.querySelectorAll(".bar");
    bars()[minIdx].classList.add("compare");
    for (let j = i + 1; j < n; j++) {
      await pauseCheck();
      const bs = bars();
      bs[j].classList.add("compare");

      comparisons++;
      updateStats();
      playCompareSound();

      await sleep(delay);

      if (array[j] < array[minIdx]) {
        bs[minIdx].classList.remove("compare");
        minIdx = j;
        bs[minIdx].classList.add("compare");
      } else {
        bs[j].classList.remove("compare");
      }
    }

    if (minIdx !== i) {
      const bsSwap = document.querySelectorAll(".bar");
      bsSwap[i].classList.add("swap");
      bsSwap[minIdx].classList.add("swap");
      await sleep(Math.max(20, delay/2));
      swap(i, minIdx);
      swaps++;
      updateStats();
      playSwapSound();
      await sleep(Math.max(20, delay/2));
      bsSwap[i].classList.remove("swap");
      bsSwap[minIdx].classList.remove("swap");
    }

    document.querySelectorAll(".bar")[i].classList.add("sorted");
    // ensure no lingering compare classes
    clearAllBarClasses();
    for (let k=0;k<=i;k++){
      document.querySelectorAll(".bar")[k].classList.add("sorted");
    }
  }
  markAllSorted();
}

/* Insertion Sort */
async function insertionSort(delay) {
  const n = array.length;
  for (let i = 1; i < n; i++) {
    await pauseCheck();
    let key = array[i];
    let j = i - 1;

    const bars = () => document.querySelectorAll(".bar");
    bars()[i].classList.add("compare");
    await sleep(delay);

    while (j >= 0 && array[j] > key) {
      await pauseCheck();
      const bs = bars();
      bs[j].classList.add("compare");
      bs[j+1].classList.add("swap");
      await sleep(Math.max(20, delay/2));

      comparisons++;
      updateStats();
      playCompareSound();

      array[j+1] = array[j];
      updateBarAt(j+1);

      bs[j].classList.remove("compare");
      bs[j+1].classList.remove("swap");
      j--;
      swaps++;
      updateStats();
      playSwapSound();
      await sleep(Math.max(20, delay/2));
    }
    array[j+1] = key;
    updateBarAt(j+1);

    // visually mark sorted prefix
    for (let k = 0; k <= i; k++) {
      document.querySelectorAll(".bar")[k].classList.add("sorted");
    }
  }
  markAllSorted();
}

/* Merge Sort (recursive) */
async function mergeSortWrapper(delay) {
  await mergeSort(0, array.length - 1, delay);
  markAllSorted();
}
async function mergeSort(left, right, delay) {
  if (left >= right) return;
  await pauseCheck();
  const mid = Math.floor((left + right) / 2);
  await mergeSort(left, mid, delay);
  await mergeSort(mid + 1, right, delay);
  await merge(left, mid, right, delay);
}
async function merge(left, mid, right, delay) {
  await pauseCheck();
  const leftArr = array.slice(left, mid + 1);
  const rightArr = array.slice(mid + 1, right + 1);
  let i = 0, j = 0, k = left;

  while (i < leftArr.length && j < rightArr.length) {
    await pauseCheck();
    const bars = document.querySelectorAll(".bar");
    bars[k].classList.add("compare");

    comparisons++;
    updateStats();
    playCompareSound();

    if (leftArr[i] <= rightArr[j]) {
      array[k] = leftArr[i++];
    } else {
      array[k] = rightArr[j++];
    }
    updateBarAt(k);
    await sleep(Math.max(20, delay/1.2));
    bars[k].classList.remove("compare");
    k++;
  }

  while (i < leftArr.length) {
    await pauseCheck();
    array[k] = leftArr[i++];
    updateBarAt(k);
    k++;
    await sleep(Math.max(20, delay/1.5));
  }
  while (j < rightArr.length) {
    await pauseCheck();
    array[k] = rightArr[j++];
    updateBarAt(k);
    k++;
    await sleep(Math.max(20, delay/1.5));
  }

  // optionally mark this merged segment briefly
  for (let p = left; p <= right; p++) {
    document.querySelectorAll(".bar")[p].classList.add("sorted");
  }
  await sleep(Math.max(20, delay/2));
  // remove sorted class for partial merges to allow later coloring,
  // final markAllSorted will set everything green
  for (let p = left; p <= right; p++) {
    document.querySelectorAll(".bar")[p].classList.remove("sorted");
  }
}

/* Quick Sort (recursive) */
async function quickSortWrapper(delay) {
  await quickSort(0, array.length - 1, delay);
  markAllSorted();
}
async function quickSort(low, high, delay) {
  if (low < high) {
    await pauseCheck();
    const pi = await partition(low, high, delay);
    await quickSort(low, pi - 1, delay);
    await quickSort(pi + 1, high, delay);
  }
}
async function partition(low, high, delay) {
  await pauseCheck();
  const pivot = array[high];
  const bars = () => document.querySelectorAll(".bar");
  bars()[high].classList.add("swap"); // pivot highlight
  let i = low - 1;
  for (let j = low; j < high; j++) {
    await pauseCheck();
    const bs = bars();
    bs[j].classList.add("compare");

    comparisons++;
    updateStats();
    playCompareSound();

    await sleep(Math.max(20, delay/2));
    if (array[j] < pivot) {
      i++;
      bs[i].classList.add("swap");
      bs[j].classList.add("swap");
      await sleep(Math.max(20, delay/2));
      swap(i, j);
      swaps++;
      updateStats();
      playSwapSound();
      await sleep(Math.max(20, delay/2));
      bs[i].classList.remove("swap");
      bs[j].classList.remove("swap");
    }
    bs[j].classList.remove("compare");
  }
  // place pivot at i+1
  const bsFinal = document.querySelectorAll(".bar");
  bsFinal[i+1].classList.add("swap");
  bsFinal[high].classList.add("swap");
  await sleep(Math.max(20, delay/2));
  swap(i+1, high);
  swaps++;
  updateStats();
  playSwapSound();
  await sleep(Math.max(20, delay/2));
  bsFinal[i+1].classList.remove("swap");
  bsFinal[high].classList.remove("swap");
  return i+1;
}

/* Heap Sort */
async function heapSort(delay) {
  const n = array.length;

  // build max heap
  for (let i = Math.floor(n/2)-1; i >= 0; i--) {
    await heapify(n, i, delay);
  }

  // one by one extract elements
  for (let i = n - 1; i >= 0; i--) {
    await pauseCheck();
    const bs = document.querySelectorAll(".bar");
    bs[0].classList.add("swap");
    bs[i].classList.add("swap");
    await sleep(Math.max(20, delay/2));
    swap(0, i);
    swaps++;
    updateStats();
    playSwapSound();
    await sleep(Math.max(20, delay/2));
    bs[0].classList.remove("swap");
    bs[i].classList.remove("swap");
    document.querySelectorAll(".bar")[i].classList.add("sorted");
    await heapify(i, 0, delay);
  }
  markAllSorted();
}

async function heapify(n, i, delay) {
  await pauseCheck();
  let largest = i;
  const l = 2*i + 1;
  const r = 2*i + 2;
  const bars = () => document.querySelectorAll(".bar");

  if (l < n) {
    bars()[l].classList.add("compare");
    await sleep(Math.max(10, delay/5));
    comparisons++;
    updateStats();
    playCompareSound();
    if (array[l] > array[largest]) largest = l;
    bars()[l].classList.remove("compare");
  }
  if (r < n) {
    bars()[r].classList.add("compare");
    await sleep(Math.max(10, delay/5));
    comparisons++;
    updateStats();
    playCompareSound();
    if (array[r] > array[largest]) largest = r;
    bars()[r].classList.remove("compare");
  }

  if (largest !== i) {
    const bs = document.querySelectorAll(".bar");
    bs[i].classList.add("swap");
    bs[largest].classList.add("swap");
    await sleep(Math.max(20, delay/3));
    swap(i, largest);
    swaps++;
    updateStats();
    playSwapSound();
    await sleep(Math.max(20, delay/3));
    bs[i].classList.remove("swap");
    bs[largest].classList.remove("swap");
    await heapify(n, largest, delay);
  }
}

/* choose algorithm and run */
async function startSort() {
  if (isSorting) return;
  if (array.length <= 1) return;
  isSorting = true;
  isStopped = false;
  isPaused = false;
  pauseResolver = null;
  clearAllBarClasses();
  setControlsDisabled(true);

  // reset stats
  comparisons = 0;
  swaps = 0;
  updateStats();
  if (timeEl) timeEl.textContent = "0 ms";

  const algo = algoSelect.value;
  const delay = Number(speedSelect.value) || 120;

  // show space complexity
  if (spaceEl) {
    spaceEl.textContent = "Space Complexity: " + (spaceComplexity[algo] || "—");
  }

  const t0 = performance.now();
  try {
    if (algo === "bubble") {
      await bubbleSort(delay);
    } else if (algo === "selection") {
      await selectionSort(delay);
    } else if (algo === "insertion") {
      await insertionSort(delay);
    } else if (algo === "merge") {
      await mergeSortWrapper(delay);
    } else if (algo === "quick") {
      await quickSortWrapper(delay);
    } else if (algo === "heap") {
      await heapSort(delay);
    }
    const t1 = performance.now();
    if (timeEl) timeEl.textContent = `${(t1 - t0).toFixed(2)} ms`;
    markAllSorted();
  } catch (e) {
    // If stopped, we may get "STOPPED" error; handle gracefully
    if (e && e.message === "STOPPED") {
      // leave current visual as-is, reset controls
      console.info("Sorting stopped by user.");
    } else {
      console.error("Sorting error:", e);
    }
  } finally {
    // reset flags and UI
    isSorting = false;
    isPaused = false;
    isStopped = false;
    pauseResolver = null;
    setControlsDisabled(false);
    // ensure buttons state
    pauseBtn.disabled = true;
    resumeBtn.disabled = true;
    stopBtn.disabled = true;
  }
}

/* Reset: stop and regenerate baseline (doesn't forcibly cancel running async — guard via isSorting) */
function resetAll() {
  if (isSorting) return;
  elementsInput.value = "";
  sizeInput.value = "";
  array = [];
  barsContainer.innerHTML = "";
  comparisons = swaps = 0;
  updateStats();
  if (timeEl) timeEl.textContent = "0 ms";
  if (spaceEl) spaceEl.textContent = "";
}

/* event listeners */
generateBtn.addEventListener("click", generateArray);
sortBtn.addEventListener("click", startSort);
resetBtn.addEventListener("click", resetAll);

// Pause / Resume / Stop
pauseBtn.addEventListener("click", () => {
  if (isSorting && !isPaused) {
    isPaused = true;
    pauseBtn.disabled = true;
    resumeBtn.disabled = false;
  }
});
resumeBtn.addEventListener("click", () => {
  if (isPaused) {
    isPaused = false;
    if (pauseResolver) { pauseResolver(); pauseResolver = null; }
    pauseBtn.disabled = false;
    resumeBtn.disabled = true;
  }
});
stopBtn.addEventListener("click", () => {
  if (isSorting) {
    isStopped = true;
    isPaused = false;
    if (pauseResolver) { pauseResolver(); pauseResolver = null; }
    // controls will be reset in finally block of startSort
  }
});

// Theme toggle
themeToggleBtn.addEventListener("click", () => {
  document.body.classList.toggle("dark");
});

// init button states
pauseBtn.disabled = true;
resumeBtn.disabled = true;
stopBtn.disabled = true;

/* generate default on load */
window.addEventListener("load", () => {
  sizeInput.value = 30;
  speedSelect.value = 120;
  generateArray();
});

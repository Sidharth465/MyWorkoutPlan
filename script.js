import {
  workouts,
  warmupRoutine,
  postWorkoutStretches,
  coverage,
} from "./data.js";

const DAY_NAMES = [
  "SUNDAY",
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
];

const scheduleGrid = document.getElementById("scheduleGrid");
const warmupContainer = document.getElementById("warmupContainer");
const workoutContainer = document.getElementById("workoutContainer");
const coverageGrid = document.getElementById("coverageGrid");
const search = document.getElementById("search");
const sidebar = document.getElementById("sidebar");
const mobileMenu = document.getElementById("mobileMenu");

const imageModal = document.getElementById("imageModal");
const imageModalImg = document.getElementById("imageModalImg");
const imageModalTitle = document.getElementById("imageModalTitle");
const imageModalMeta = document.getElementById("imageModalMeta");
const imageModalClose = document.getElementById("imageModalClose");

let activeFilter = "All";
let searchTerm = "";
let warmupOpen = false;
let openCooldowns = {};
let selectedDayId = null;

function openImageModal(src, title, meta) {
  if (!imageModal) return;
  imageModalImg.src = src;
  imageModalImg.alt = title;
  imageModalTitle.textContent = title;
  imageModalMeta.textContent = meta;
  imageModal.classList.add("open");
  imageModal.setAttribute("aria-hidden", "false");
}

function closeImageModal() {
  if (!imageModal) return;
  imageModal.classList.remove("open");
  imageModal.setAttribute("aria-hidden", "true");
}

function getCompleted() {
  return JSON.parse(localStorage.getItem("sidFitnessCompleted") || "[]");
}

function saveCompleted(list) {
  localStorage.setItem("sidFitnessCompleted", JSON.stringify(list));
}

function getActiveWorkout() {
  if (selectedDayId) {
    const chosen = workouts.find((w) => w.id === selectedDayId);
    if (chosen) return chosen;
  }
  const todayName = DAY_NAMES[new Date().getDay()];
  return workouts.find((w) => w.day === todayName) || workouts[0];
}

function toggleWarmup() {
  warmupOpen = !warmupOpen;
  renderWarmup();
}

function toggleCooldown(dayId) {
  openCooldowns[dayId] = !openCooldowns[dayId];
  renderWorkouts();
}

function toggleExercise(key) {
  const dayId = key.split("-")[0];
  selectedDayId = dayId;

  let completed = getCompleted();
  completed = completed.includes(key)
    ? completed.filter((x) => x !== key)
    : [...completed, key];
  saveCompleted(completed);
  renderWorkouts();
  updateProgress();
}

function resetDayProgress() {
  const activeWorkout = getActiveWorkout();
  const completed = getCompleted().filter(
    (key) => !key.startsWith(`${activeWorkout.id}-`),
  );
  saveCompleted(completed);
  renderWorkouts();
  updateProgress();
}

function renderSchedule() {
  const days = [
    ...workouts,
    {
      day: "SUNDAY",
      name: "Rest Day",
      priority: "Recovery",
      muscles: "Rest · Nutrition · Mobility",
    },
  ];

  scheduleGrid.innerHTML = days
    .map(
      (w) => `
    <article class="schedule-card">
      <span class="day">${w.day}</span>
      <h3>${w.name}</h3>
      <p>${w.muscles}</p>
      <div class="focus">${w.priority}</div>
    </article>
  `,
    )
    .join("");
}

function renderWarmup() {
  if (!warmupContainer) return;

  const matchingExercises = warmupRoutine.exercises.filter(
    (e) =>
      !searchTerm ||
      warmupRoutine.name.toLowerCase().includes(searchTerm) ||
      e.join(" ").toLowerCase().includes(searchTerm),
  );

  const shouldShow =
    (activeFilter === "All" || activeFilter === "Warmup") &&
    matchingExercises.length > 0;

  if (!shouldShow) {
    warmupContainer.innerHTML = "";
    return;
  }

  const isExpanded =
    activeFilter === "Warmup" || Boolean(searchTerm) || warmupOpen;

  warmupContainer.innerHTML = `
    <section class="day-block" style="margin-bottom: 1.5rem;">
      <div class="day-header" style="cursor: pointer;" onclick="toggleWarmup()">
        <div>
          <h3>${warmupRoutine.day} / <span>${warmupRoutine.name}</span></h3>
          <p>${warmupRoutine.priority} · ${warmupRoutine.muscles}</p>
        </div>
        <span class="day-count">${isExpanded ? "HIDE WARM-UP ▲" : "SHOW 14 MOVES ▼"}</span>
      </div>
      ${
        isExpanded
          ? `<div class="warmup-grid">
              ${matchingExercises
                .map(
                  (e, i) => `
                  <article class="warmup-card">
                    <img src="${e[3]}" alt="${e[0]}" loading="lazy"
                      onerror="this.onerror=null;this.src='https://placehold.co/120x120/17202b/ed2635?text=${i + 1}'">
                    <div class="warmup-info">
                      <div class="warmup-top">
                        <h4>${i + 1}. ${e[0]}</h4>
                        <span class="rep-pill">${e[1]}</span>
                      </div>
                      <small>${e[2]}</small>
                    </div>
                  </article>`,
                )
                .join("")}
            </div>`
          : ""
      }
    </section>
  `;
}

function renderWorkouts() {
  const completed = getCompleted();

  const filtered = workouts.filter(
    (w) =>
      (activeFilter === "All" || w.category === activeFilter) &&
      (w.name.toLowerCase().includes(searchTerm) ||
        w.day.toLowerCase().includes(searchTerm) ||
        w.exercises.some((e) =>
          e.join(" ").toLowerCase().includes(searchTerm),
        )),
  );

  const visibleCount =
    activeFilter === "Warmup"
      ? warmupRoutine.exercises.filter(
          (e) =>
            !searchTerm ||
            warmupRoutine.name.toLowerCase().includes(searchTerm) ||
            e.join(" ").toLowerCase().includes(searchTerm),
        ).length
      : filtered.reduce((sum, w) => sum + w.exercises.length, 0);

  const resultsCountEl = document.getElementById("resultsCount");
  if (resultsCountEl) {
    resultsCountEl.textContent = `${visibleCount} EXERCISES`;
  }

  if (activeFilter === "Warmup") {
    workoutContainer.innerHTML = "";
    return;
  }

  workoutContainer.innerHTML =
    filtered
      .map(
        (w) => `
    <section class="day-block">
      <div class="day-header">
        <div>
          <h3>${w.day} / <span>${w.name}</span></h3>
          <p>${w.priority} · ${w.muscles}</p>
        </div>
        <span class="day-count">${w.exercises.length} EXERCISES</span>
      </div>
      <div class="exercise-grid">
        ${w.exercises
          .map((e, i) => {
            const key = `${w.id}-${i}`;
            const done = completed.includes(key);
            return `
            <article class="exercise-card ${done ? "completed" : ""}">
              <div class="exercise-title-row">
                <h4>${e[0]}</h4>
                <span class="rep-pill">${e[1]}</span>
              </div>
              <div class="exercise-visual-row">
                <div class="exercise-visual">
                  <img src="${e[3]}" alt="${e[0]}" loading="lazy"
                    onerror="this.onerror=null;this.src='https://placehold.co/400x300/17202b/ed2635?text=SID+FITNESS'">
                  <span class="visual-caption">${w.category.toUpperCase()}</span>
                </div>
                <div class="muscle-target">
                  <span class="target-icon">◉</span>
                  <small>TARGET</small>
                  <strong>${e[2]}</strong>
                </div>
              </div>
              <div class="exercise-details">
                <p class="form-cue"><i>✓</i> Perform controlled repetitions with full range of motion.</p>
                <div class="card-actions">
                  <button class="complete-button ${done ? "done" : ""}" style="width:100%"
                    onclick="toggleExercise('${key}')">
                    ${done ? "✓ Completed" : "Mark as completed"}
                  </button>
                </div>
              </div>
            </article>`;
          })
          .join("")}
      </div>
      <div class="cooldown-box">
        <div
          class="cooldown-header"
          style="margin-bottom: ${openCooldowns[w.id] ? "0.85rem" : "0"};"
          onclick="toggleCooldown('${w.id}')"
        >
          <div>
            <h4>POST-WORKOUT STRETCH / <span>${w.category} Cool-Down (4 Moves)</span></h4>
            <p>5-minute static recovery stretch for ${w.muscles}</p>
          </div>
          <span class="day-count">${openCooldowns[w.id] ? "HIDE ▲" : "SHOW STRETCHES ▼"}</span>
        </div>
        ${
          openCooldowns[w.id]
            ? `<div class="warmup-grid">
                ${(postWorkoutStretches[w.category] || [])
                  .map(
                    (s, idx) => `
                    <article class="warmup-card">
                      <img src="${s[3]}" alt="${s[0]}" loading="lazy"
                        onerror="this.onerror=null;this.src='https://placehold.co/120x120/17202b/ed2635?text=${idx + 1}'">
                      <div class="warmup-info">
                        <div class="warmup-top">
                          <h4>${idx + 1}. ${s[0]}</h4>
                          <span class="rep-pill">${s[1]}</span>
                        </div>
                        <small>${s[2]}</small>
                      </div>
                    </article>`,
                  )
                  .join("")}
              </div>`
            : ""
        }
      </div>
    </section>
  `,
      )
      .join("") || '<p class="empty-state">No matching exercises found.</p>';
}

function updateProgress() {
  const completed = getCompleted();
  const activeWorkout = getActiveWorkout();
  const totalExercises = activeWorkout.exercises.length;
  const completedExercises = activeWorkout.exercises.filter((_, i) =>
    completed.includes(`${activeWorkout.id}-${i}`),
  ).length;
  const percent = Math.round((completedExercises / totalExercises) * 100);

  const progressCountEl = document.getElementById("progressCount");
  const progressPercentEl = document.getElementById("progressPercent");
  const progressDayLabelEl = document.getElementById("progressDayLabel");
  const completedExerciseCountEl = document.getElementById(
    "completedExerciseCount",
  );
  const progressRingEl = document.getElementById("progressRing");

  if (progressDayLabelEl) {
    progressDayLabelEl.textContent = activeWorkout.name.toUpperCase();
  }
  if (progressCountEl) {
    progressCountEl.textContent = `${completedExercises} / ${totalExercises} exercises`;
  }
  if (progressPercentEl) {
    progressPercentEl.textContent = `${percent}%`;
  }
  if (completedExerciseCountEl) {
    completedExerciseCountEl.textContent = completedExercises;
  }
  if (progressRingEl) {
    progressRingEl.style.setProperty("--progress", `${percent}%`);
  }
}

function renderCoverage() {
  coverageGrid.innerHTML = coverage
    .map(
      (c) => `
    <article class="coverage-card">
      <h3>${c[0]}</h3>
      <p><strong>${c[1]}</strong></p>
      <p>${c[2]}</p>
    </article>
  `,
    )
    .join("");
}

document.addEventListener("click", (e) => {
  const clickedImg = e.target.closest(".exercise-visual img, .warmup-card img");
  if (!clickedImg) return;

  const exerciseCard = clickedImg.closest(".exercise-card");
  if (exerciseCard) {
    const title =
      exerciseCard.querySelector("h4")?.textContent || clickedImg.alt;
    const reps = exerciseCard.querySelector(".rep-pill")?.textContent || "";
    const target =
      exerciseCard.querySelector(".muscle-target strong")?.textContent || "";
    openImageModal(
      clickedImg.src,
      title,
      `${reps}${target ? ` · ${target}` : ""}`,
    );
    return;
  }

  const warmupCard = clickedImg.closest(".warmup-card");
  if (warmupCard) {
    const title = warmupCard.querySelector("h4")?.textContent || clickedImg.alt;
    const reps = warmupCard.querySelector(".rep-pill")?.textContent || "";
    const focus = warmupCard.querySelector("small")?.textContent || "";
    openImageModal(
      clickedImg.src,
      title,
      `${reps}${focus ? ` · ${focus}` : ""}`,
    );
  }
});

if (imageModalClose) {
  imageModalClose.addEventListener("click", closeImageModal);
}

if (imageModal) {
  imageModal.addEventListener("click", (e) => {
    if (e.target === imageModal) closeImageModal();
  });
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeImageModal();
});

document.getElementById("filters").addEventListener("click", (e) => {
  const button = e.target.closest("button[data-filter]");
  if (!button) return;
  activeFilter = button.dataset.filter;
  document
    .querySelectorAll(".filter")
    .forEach((b) => b.classList.toggle("active", b === button));
  renderWarmup();
  renderWorkouts();
});

search.addEventListener("input", (e) => {
  searchTerm = e.target.value.toLowerCase().trim();
  renderWarmup();
  renderWorkouts();
});

if (mobileMenu && sidebar) {
  mobileMenu.addEventListener("click", () => {
    sidebar.classList.toggle("open");
  });
}

document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", () => {
    document
      .querySelectorAll(".nav-link")
      .forEach((l) => l.classList.remove("active"));
    link.classList.add("active");
    if (sidebar) sidebar.classList.remove("open");
  });
});

window.toggleWarmup = toggleWarmup;
window.toggleCooldown = toggleCooldown;
window.toggleExercise = toggleExercise;
window.resetDayProgress = resetDayProgress;

renderSchedule();
renderWarmup();
renderWorkouts();
renderCoverage();
updateProgress();

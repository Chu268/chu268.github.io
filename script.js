document.querySelector("#year").textContent = new Date().getFullYear();

const carousel = document.querySelector("[data-carousel]");
const deck = carousel.querySelector("[data-slide-deck]");
const slides = [...deck.querySelectorAll("[data-project-slide]")];
const slideControls = carousel.querySelector("[data-slide-controls]");
const slideStatus = carousel.querySelector("[data-slide-status]");
let activeSlide = 0;

function showProject(index) {
  const focusWasInDeck = deck.contains(document.activeElement);
  activeSlide = (index + slides.length) % slides.length;
  slides.forEach((slide, slideIndex) => {
    const distance = (slideIndex - activeSlide + slides.length) % slides.length;
    const position = distance === slides.length - 1 ? -1 : distance;
    const isCurrent = position === 0;
    slide.dataset.position = position;
    slide.style.setProperty("--position", position);
    slide.querySelector(".highlight-preview").hidden = isCurrent || position === 2;
    slide.querySelector(".highlight-copy").inert = !isCurrent;
    slide.setAttribute("aria-hidden", String(!isCurrent));
  });
  slideStatus.firstChild.textContent = `${activeSlide + 1} / ${slides.length}`;
  slideStatus.querySelector(".slide-announcement").textContent =
    ` — ${slides[activeSlide].querySelector("h3").textContent}`;
  if (focusWasInDeck) {
    slideControls.querySelector("[data-slide-step='1']").focus({ preventScroll: true });
  }
}

showProject(0);
deck.classList.add("is-sliding");
slideControls.hidden = false;

slideControls.querySelectorAll("[data-slide-step]").forEach((button) => {
  button.addEventListener("click", () => showProject(activeSlide + Number(button.dataset.slideStep)));
});
deck.querySelectorAll("[data-select-slide]").forEach((button) => {
  button.addEventListener("click", () => {
    showProject(Number(button.dataset.selectSlide));
  });
});
carousel.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  event.preventDefault();
  showProject(activeSlide + (event.key === "ArrowLeft" ? -1 : 1));
});

let gesture;
let suppressSlideClick = false;
deck.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  suppressSlideClick = false;
  gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
});
deck.addEventListener("pointermove", (event) => {
  if (gesture?.id !== event.pointerId) return;
  const dx = Math.abs(event.clientX - gesture.x);
  const dy = Math.abs(event.clientY - gesture.y);
  if (dx > 12 && dx > dy) {
    deck.setPointerCapture(event.pointerId);
    deck.classList.add("is-swiping");
  }
});
function endSlideGesture(event) {
  if (gesture?.id !== event.pointerId) return;
  const dx = event.clientX - gesture.x;
  const dy = event.clientY - gesture.y;
  suppressSlideClick = deck.classList.contains("is-swiping");
  if (event.type === "pointerup" && Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
    showProject(activeSlide + (dx < 0 ? 1 : -1));
  }
  gesture = undefined;
  deck.classList.remove("is-swiping");
}
deck.addEventListener("pointerup", endSlideGesture);
deck.addEventListener("pointercancel", endSlideGesture);
deck.addEventListener("lostpointercapture", endSlideGesture);
deck.addEventListener("dragstart", (event) => event.preventDefault());
deck.addEventListener("click", (event) => {
  if (!suppressSlideClick || event.detail === 0) return;
  event.preventDefault();
  event.stopPropagation();
}, { capture: true });

const archive = document.querySelector("[data-project-archive]");
const filters = archive.querySelector("[data-project-filters]");
const projects = [...archive.querySelectorAll("[data-type]")];
const projectCount = archive.querySelector("[data-project-count]");
filters.hidden = false;
function applyProjectFilter(filter) {
  filters.querySelectorAll("[data-filter]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button === filter));
  });
  const visible = projects.filter((project) => {
    project.hidden = filter.dataset.filter !== "all" && project.dataset.type !== filter.dataset.filter;
    return !project.hidden;
  }).length;
  projectCount.textContent = `${visible} projects`;
}

filters.addEventListener("click", (event) => {
  const filter = event.target.closest("[data-filter]");
  if (filter) applyProjectFilter(filter);
});

function showProjectInIndex() {
  const project = document.getElementById(window.location.hash.slice(1));
  if (!project?.matches(".project-entry")) return;

  if (project.hidden) applyProjectFilter(filters.querySelector("[data-filter='all']"));
  requestAnimationFrame(() => project.querySelector(".index-card").focus({ preventScroll: true }));
}

function handleProjectHash() {
  const oldCaseId = window.location.hash.match(/^#case-([a-z0-9-]+)$/);
  if (oldCaseId) {
    const renamed = document.getElementById(`work-${oldCaseId[1]}`);
    const link = renamed?.querySelector(".index-card");
    if (link) window.location.replace(link.href);
    return;
  }
  showProjectInIndex();
}

window.addEventListener("hashchange", handleProjectHash);
handleProjectHash();

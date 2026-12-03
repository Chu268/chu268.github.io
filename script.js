const roomButtons = [...document.querySelectorAll("[data-room-target]")];
const roomCards = [...document.querySelectorAll(".room-card")];
const panels = [...document.querySelectorAll("[data-room-panel]")];
const closeButtons = [...document.querySelectorAll("[data-close-room]")];
const draggableCards = [...document.querySelectorAll("[data-draggable]")];
let activeRoom = null;

function openRoom(roomName, shouldScroll = true) {
  const nextPanel = document.querySelector(`[data-room-panel="${roomName}"]`);
  if (!nextPanel) return;

  activeRoom = roomName;
  panels.forEach((panel) => {
    panel.hidden = panel !== nextPanel;
  });
  roomCards.forEach((card) => {
    const isActive = card.dataset.roomTarget === roomName;
    card.classList.toggle("is-active", isActive);
    card.setAttribute("aria-expanded", String(isActive));
  });

  if (shouldScroll) {
    requestAnimationFrame(() => {
      nextPanel.scrollIntoView({ behavior: "smooth", block: "start" });
      const heading = nextPanel.querySelector("h2");
      heading?.setAttribute("tabindex", "-1");
      window.setTimeout(() => heading?.focus({ preventScroll: true }), 450);
    });
  }

  history.replaceState(null, "", `#${roomName}`);
}

function closeRoom() {
  panels.forEach((panel) => { panel.hidden = true; });
  roomCards.forEach((card) => {
    card.classList.remove("is-active");
    card.setAttribute("aria-expanded", "false");
  });
  activeRoom = null;
  history.replaceState(null, "", "#rooms");
  document.querySelector("#rooms")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

roomButtons.forEach((button) => {
  button.addEventListener("click", (event) => {
    if (button.dataset.justDragged === "true") {
      event.preventDefault();
      button.dataset.justDragged = "false";
      return;
    }
    openRoom(button.dataset.roomTarget);
  });
});

closeButtons.forEach((button) => button.addEventListener("click", closeRoom));

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && activeRoom) closeRoom();
});

const initialRoom = window.location.hash.replace("#", "");
if (initialRoom === "all-projects") {
  openRoom("projects", false);
  history.replaceState(null, "", "#all-projects");
  requestAnimationFrame(() => document.querySelector("#all-projects").scrollIntoView());
} else if (["about", "projects", "personal"].includes(initialRoom)) {
  openRoom(initialRoom, false);
  if (initialRoom === "projects") {
    requestAnimationFrame(() => document.querySelector("#projects-panel").scrollIntoView());
  }
}

document.querySelector("#year").textContent = new Date().getFullYear();

function enableDeskDrag(card) {
  if (!window.matchMedia("(pointer: fine) and (min-width: 901px)").matches) return;

  let startX = 0;
  let startY = 0;
  let originX = 0;
  let originY = 0;
  let moved = false;

  card.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    startX = event.clientX;
    startY = event.clientY;
    originX = Number(card.dataset.dragX || 0);
    originY = Number(card.dataset.dragY || 0);
    moved = false;
    card.classList.add("is-dragging");
    card.setPointerCapture(event.pointerId);
  });

  card.addEventListener("pointermove", (event) => {
    if (!card.hasPointerCapture(event.pointerId)) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    if (Math.hypot(dx, dy) > 6) moved = true;
    if (!moved) return;
    const nextX = Math.max(-280, Math.min(280, originX + dx));
    const nextY = Math.max(-180, Math.min(220, originY + dy));
    card.dataset.dragX = String(nextX);
    card.dataset.dragY = String(nextY);
    card.style.setProperty("--drag-x", `${nextX}px`);
    card.style.setProperty("--drag-y", `${nextY}px`);
  });

  card.addEventListener("pointerup", (event) => {
    if (card.hasPointerCapture(event.pointerId)) card.releasePointerCapture(event.pointerId);
    card.classList.remove("is-dragging");
    card.dataset.justDragged = String(moved);
  });

  card.addEventListener("pointercancel", () => card.classList.remove("is-dragging"));
}

draggableCards.forEach(enableDeskDrag);

document.querySelector("#tidy-desk")?.addEventListener("click", () => {
  draggableCards.forEach((card) => {
    card.dataset.dragX = "0";
    card.dataset.dragY = "0";
    card.style.setProperty("--drag-x", "0px");
    card.style.setProperty("--drag-y", "0px");
  });
});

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
    ` — ${slides[activeSlide].querySelector("h4").textContent}`;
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
filters.addEventListener("click", (event) => {
  const filter = event.target.closest("[data-filter]");
  if (!filter) return;

  filters.querySelectorAll("[data-filter]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button === filter));
  });
  const visible = projects.filter((project) => {
    project.hidden = filter.dataset.filter !== "all" && project.dataset.type !== filter.dataset.filter;
    return !project.hidden;
  }).length;
  projectCount.textContent = `${visible} projects`;
});

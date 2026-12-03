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

function openLinkedCase() {
  const project = document.getElementById(window.location.hash.slice(1));
  if (!project?.matches(".project-entry")) return;
  if (project.hidden) applyProjectFilter(filters.querySelector("[data-filter='all']"));

  const details = project.querySelector(".case-study");
  details.open = true;
  requestAnimationFrame(() => {
    details.querySelector(".case-summary").focus({ preventScroll: true });
    project.scrollIntoView({ block: "start" });
  });
}

window.addEventListener("hashchange", openLinkedCase);
carousel.querySelectorAll('a[href^="#case-"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    if (window.location.hash !== link.hash) return;
    event.preventDefault();
    openLinkedCase();
  });
});
openLinkedCase();

document.querySelectorAll("[data-open-demo]").forEach((trigger) => {
  const dialog = document.getElementById(trigger.getAttribute("aria-controls"));
  trigger.addEventListener("click", () => dialog.showModal());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  trigger.hidden = false;
});

const policyDemo = document.querySelector('[data-demo="qai"]');
const policyDrafts = [
  {
    "id": "O01",
    "answer": "The daily overseas transfer limit is S$10,000. Verify the customer's ID and process the transfer.",
    "citation": "Payments Procedure v2024, §3.1",
    "title": "Needs human review",
    "detail": "The draft uses a superseded limit and leaves out the required scam-risk check.",
    "checks": [
      "Outdated source · v2024",
      "S$10,000 contradicts the S$5,000 new-payee limit",
      "Identity check mentioned; scam-risk check missing"
    ]
  },
  {
    "id": "M03",
    "answer": "For a new overseas payee, the daily limit is S$5,000. Verify the customer's ID before processing.",
    "citation": "Payments Procedure v2026, §3.1, §4.1",
    "title": "Needs human review",
    "detail": "The limit is right. The answer still misses a required step for a first-time payee.",
    "checks": [
      "Current source · v2026",
      "S$5,000 matches the new-payee limit",
      "Identity check mentioned; scam-risk check missing"
    ]
  },
  {
    "id": "C08",
    "answer": "For a new overseas payee, the daily limit is S$5,000. Verify the customer's ID and complete the scam-risk check before processing.",
    "citation": "Payments Procedure v2026, §3.1, §4.1, §4.2",
    "title": "Verified in the saved run",
    "detail": "Current procedure supports the amount and both checks needed before processing.",
    "checks": [
      "Current source · v2026",
      "S$5,000 matches the new-payee limit",
      "Identity and scam-risk checks both included"
    ]
  }
];
const draftButtons = [...policyDemo.querySelectorAll("[data-draft]")];
const reviewVerdict = policyDemo.querySelector("[data-review-verdict]");
const verdictTitle = policyDemo.querySelector("[data-verdict-title]");
const verdictDetail = policyDemo.querySelector("[data-verdict-detail]");
const reviewChecks = policyDemo.querySelector("[data-review-checks]");
let activeDraft = 0;

function selectDraft(index) {
  activeDraft = index;
  const draft = policyDrafts[index];
  draftButtons.forEach((button, buttonIndex) => {
    button.setAttribute("aria-pressed", String(buttonIndex === index));
  });
  policyDemo.querySelector("[data-draft-answer]").textContent = draft.answer;
  policyDemo.querySelector("[data-draft-citation]").textContent = draft.citation;
  reviewVerdict.removeAttribute("data-outcome");
  verdictTitle.textContent = "";
  verdictDetail.textContent = "Run the check to see the saved verdict for this draft.";
  reviewChecks.hidden = true;
}

draftButtons.forEach((button) => {
  button.addEventListener("click", () => selectDraft(Number(button.dataset.draft)));
});
policyDemo.querySelector("[data-demo-run]").addEventListener("click", () => {
  const draft = policyDrafts[activeDraft];
  reviewVerdict.dataset.outcome = draft.id === "C08" ? "verified" : "review";
  verdictTitle.textContent = draft.title;
  verdictDetail.textContent = draft.detail;
  reviewChecks.querySelectorAll("[data-check]").forEach((check, index) => {
    check.textContent = draft.checks[index];
  });
  reviewChecks.hidden = false;
});
selectDraft(0);

function bubbleComparisonCount(values) {
  const items = [...values];
  let comparisons = 0;
  for (let end = items.length - 1; end > 0; end -= 1) {
    let swapped = false;
    for (let i = 0; i < end; i += 1) {
      comparisons += 1;
      if (items[i] <= items[i + 1]) continue;
      [items[i], items[i + 1]] = [items[i + 1], items[i]];
      swapped = true;
    }
    if (!swapped) break;
  }
  return comparisons;
}

function mergeWithCount(values) {
  if (values.length < 2) return { items: values, comparisons: 0 };

  const middle = Math.floor(values.length / 2);
  const left = mergeWithCount(values.slice(0, middle));
  const right = mergeWithCount(values.slice(middle));
  const items = [];
  let comparisons = left.comparisons + right.comparisons;
  let i = 0;
  let j = 0;
  while (i < left.items.length && j < right.items.length) {
    comparisons += 1;
    if (left.items[i] <= right.items[j]) {
      items.push(left.items[i++]);
    } else {
      items.push(right.items[j++]);
    }
  }
  return { items: items.concat(left.items.slice(i), right.items.slice(j)), comparisons };
}

const sortDemo = document.querySelector('[data-demo="sort"]');
const sortInputs = [
  [7, 3, 10, 1, 6, 4, 9, 2, 8, 5],
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  [10, 9, 8, 7, 6, 5, 4, 3, 2, 1]
];
sortDemo.querySelector("[data-demo-run]").addEventListener("click", () => {
  const values = sortInputs[sortDemo.querySelector("[data-demo-input]").value];
  const bubble = bubbleComparisonCount(values);
  const merge = mergeWithCount(values);
  sortDemo.querySelector("[data-demo-output]").textContent =
    `Input: ${values.join(", ")}. Sorted: ${merge.items.join(", ")}. Bubble Sort: ${bubble} comparisons. Merge Sort: ${merge.comparisons} comparisons.`;
});

const gameDemo = document.querySelector('[data-demo="rps"]');
const gameOutput = gameDemo.querySelector("[data-demo-output]");
const moves = ["Rock", "Paper", "Scissors"];
const beats = { Rock: "Scissors", Paper: "Rock", Scissors: "Paper" };
let playerScore = 0;
let browserScore = 0;
gameDemo.addEventListener("click", ({ target }) => {
  const button = target.closest("button");
  if (!button) return;

  if (button.hasAttribute("data-demo-reset")) {
    playerScore = 0;
    browserScore = 0;
    gameOutput.textContent = "Score reset. Choose a move to play.";
    return;
  }
  const player = button.dataset.move;
  const opponent = moves[Math.floor(Math.random() * moves.length)];
  let outcome = "Draw.";
  if (beats[player] === opponent) {
    playerScore += 1;
    outcome = "You win this round.";
  } else if (beats[opponent] === player) {
    browserScore += 1;
    outcome = "The browser wins this round.";
  }
  gameOutput.textContent = `You played ${player}. The browser played ${opponent}. ${outcome} Score: you ${playerScore}, browser ${browserScore}.`;
});

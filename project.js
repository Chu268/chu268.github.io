document.querySelector("#year").textContent = new Date().getFullYear();

document.querySelectorAll("[data-open-demo]").forEach((trigger) => {
  const dialog = document.getElementById(trigger.getAttribute("aria-controls"));
  trigger.addEventListener("click", () => dialog.showModal());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  trigger.hidden = false;
});


const policyDemo = document.querySelector('[data-demo="qai"]');
if (policyDemo) {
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
}

const sortDemo = document.querySelector('[data-demo="sort"]');
if (sortDemo) {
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
}

const gameDemo = document.querySelector('[data-demo="rps"]');
if (gameDemo) {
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
}

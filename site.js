(() => {
  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- the lanyard: a damped pendulum you can grab and swing ---- */
  const lanyard = document.querySelector("[data-lanyard]");
  const badge = document.querySelector("[data-badge]");
  if (lanyard && badge) {
    let angle = reduce ? 0 : 0.32;   // radians
    let vel = 0;
    let dragging = false;
    let running = false;
    let last = 0;
    const scale = () => (window.innerWidth <= 600 ? " scale(.86)" : "");
    const render = () => { lanyard.style.transform = `rotate(${angle}rad)${scale()}`; };
    const pivot = () => {
      const r = lanyard.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top };
    };
    const step = (t) => {
      const dt = Math.min(0.032, (t - last) / 1000 || 0.016);
      last = t;
      if (!dragging) {
        vel += -9.5 * Math.sin(angle) * dt;   // gravity
        vel *= Math.pow(0.35, dt);            // air + friction
        angle += vel * dt;
      }
      render();
      if (dragging || Math.abs(angle) > 0.0015 || Math.abs(vel) > 0.0015) {
        requestAnimationFrame(step);
      } else {
        angle = 0; vel = 0; render(); running = false;
      }
    };
    const kick = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(step); } };

    let prevAngle = 0, prevTime = 0;
    badge.addEventListener("pointerdown", (ev) => {
      if (reduce) return;
      dragging = true; badge.setPointerCapture(ev.pointerId);
      prevAngle = angle; prevTime = performance.now(); kick();
    });
    badge.addEventListener("pointermove", (ev) => {
      if (!dragging) return;
      const p = pivot();
      const a = Math.atan2(-(ev.clientX - p.x), ev.clientY - p.y);
      const clamped = Math.max(-1.1, Math.min(1.1, a));
      const now = performance.now();
      vel = (clamped - prevAngle) / Math.max(0.008, (now - prevTime) / 1000);
      prevAngle = clamped; prevTime = now; angle = clamped;
    });
    const release = () => { if (dragging) { dragging = false; vel = Math.max(-6, Math.min(6, vel)); kick(); } };
    badge.addEventListener("pointerup", release);
    badge.addEventListener("pointercancel", release);
    window.addEventListener("resize", render);
    render();
    if (!reduce) setTimeout(kick, 250);
  }

  /* ---- slide strips ---- */
  document.querySelectorAll("[data-slides]").forEach((box) => {
    const track = box.querySelector("[data-slide-track]");
    const step = (dir) => track.scrollBy({ left: dir * track.clientWidth * 0.85, behavior: reduce ? "auto" : "smooth" });
    box.querySelector("[data-slide-prev]").addEventListener("click", () => step(-1));
    box.querySelector("[data-slide-next]").addEventListener("click", () => step(1));
    track.addEventListener("keydown", (ev) => {
      if (ev.key === "ArrowRight") { ev.preventDefault(); step(1); }
      if (ev.key === "ArrowLeft") { ev.preventDefault(); step(-1); }
    });
  });

  /* ---- lightbox for figures and slides ---- */
  const lb = document.querySelector("[data-lightbox-dialog]");
  if (lb && lb.showModal) {
    const img = lb.querySelector("[data-lb-img]"), cap = lb.querySelector("[data-lb-cap]"), count = lb.querySelector("[data-lb-count]");
    const prev = lb.querySelector("[data-lb-prev]"), next = lb.querySelector("[data-lb-next]");
    let group = [], idx = 0;
    const show = () => {
      const a = group[idx];
      img.src = a.getAttribute("href"); img.alt = a.dataset.caption || "";
      cap.textContent = a.dataset.caption || "";
      count.textContent = group.length > 1 ? `${idx + 1} / ${group.length}` : "";
      prev.hidden = next.hidden = group.length < 2;
    };
    document.querySelectorAll("[data-lightbox]").forEach((a) => {
      a.addEventListener("click", (ev) => {
        ev.preventDefault();
        group = [...document.querySelectorAll(`[data-lightbox="${a.dataset.lightbox}"]`)];
        idx = group.indexOf(a); show(); lb.showModal();
      });
    });
    prev.addEventListener("click", () => { idx = (idx - 1 + group.length) % group.length; show(); });
    next.addEventListener("click", () => { idx = (idx + 1) % group.length; show(); });
    lb.querySelector("[data-lb-close]").addEventListener("click", () => lb.close());
    lb.addEventListener("click", (ev) => { if (ev.target === lb) lb.close(); });
    lb.addEventListener("keydown", (ev) => {
      if (ev.key === "ArrowRight") next.click();
      if (ev.key === "ArrowLeft") prev.click();
    });
  }

  /* ---- live Singapore time ---- */
  const clocks = document.querySelectorAll("[data-clock]");
  if (clocks.length) {
    const fmt = new Intl.DateTimeFormat("en-SG", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Singapore" });
    const tick = () => clocks.forEach((c) => (c.textContent = fmt.format(new Date())));
    tick(); setInterval(tick, 30000);
  }

  /* ---- copy email ---- */
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(btn.dataset.copy); toast("Email copied"); }
      catch (e) { window.location.href = "mailto:" + btn.dataset.copy; }
    });
  });
  function toast(msg) {
    let t = document.querySelector(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("is-on");
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("is-on"), 1800);
  }

  /* ---- card catalogue: drawers + search ---- */
  const list = document.querySelector("[data-index]");
  if (list) {
    const cards = [...list.querySelectorAll(".icard")];
    const drawers = [...document.querySelectorAll("[data-filter]")];
    const search = document.querySelector("[data-search]");
    const status = document.querySelector("[data-index-status]");
    const empty = document.querySelector("[data-index-empty]");
    let group = "all";
    const apply = () => {
      const q = search.value.trim().toLowerCase();
      let n = 0;
      cards.forEach((c) => {
        const ok = (group === "all" || c.dataset.group === group) && (!q || c.dataset.search.includes(q));
        c.hidden = !ok; if (ok) n++;
      });
      status.textContent = `${n} of ${cards.length} cards` + (q ? ` matching “${search.value.trim()}”` : "");
      empty.hidden = n !== 0;
    };
    const setGroup = (g) => { group = g; drawers.forEach((d) => d.setAttribute("aria-pressed", String(d.dataset.filter === g))); apply(); };
    drawers.forEach((d) => d.addEventListener("click", () => setGroup(d.dataset.filter)));
    search.addEventListener("input", apply);
    document.querySelector("[data-clear]").addEventListener("click", () => { search.value = ""; setGroup("all"); });
    document.querySelectorAll("[data-skill]").forEach((b) => b.addEventListener("click", () => {
      search.value = b.dataset.skill; setGroup("all");
      document.getElementById("catalogue").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    }));
  }
})();

"use strict";
document.documentElement.classList.add("js");
const $ = (selector) => document.querySelector(selector);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
let motionPaused = reduced.matches;
function setMotion(paused) {
  motionPaused = paused;
  document.documentElement.classList.toggle("motion-paused", paused);
  const label = paused ? "Resume motion" : "Pause motion";
  $("#motion-toggle").textContent = label;
  $(".motion-switch").title = label;
  $(".motion-switch").setAttribute("aria-label", label);
  window.dispatchEvent(new CustomEvent("portfolio-motion", { detail: { paused } }));
}
try {
  motionPaused ||= localStorage.getItem("bridev-pause") === "yes";
} catch { /* Storage may be blocked. */ }
setMotion(motionPaused);
document.querySelectorAll("#motion-toggle, .motion-switch").forEach((button) => {
  button.addEventListener("click", () => {
    setMotion(!motionPaused);
    try {
      localStorage.setItem("bridev-pause", motionPaused ? "yes" : "no");
    } catch { /* The current page still honors the choice. */ }
  });
});
reduced.addEventListener("change", (event) => setMotion(event.matches));

// Keep one accessible heading while revealing each letter in sequence.
const nameHeading = $(".intro h1");
if (!motionPaused) {
  const name = nameHeading.textContent;
  nameHeading.setAttribute("aria-label", name);
  nameHeading.replaceChildren(...Array.from(name, (char, i) => {
    const letter = document.createElement("span");
    letter.setAttribute("aria-hidden", "true");
    letter.textContent = char === " " ? "\u00a0" : char;
    letter.style.animationDelay = i * 32 + "ms";
    return letter;
  }));
}
const reveal = new IntersectionObserver(
  (entries) =>
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        reveal.unobserve(entry.target);
      }
    }),
  { threshold: 0.07 },
);
document.querySelectorAll(".reveal").forEach((el) => reveal.observe(el));
const toggle = $("#menu-toggle"),
  mobileNav = $("#mobile-nav");
function closeMenu() {
  mobileNav.hidden = true;
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-label", "Open menu");
  toggle.textContent = "☰";
}
toggle.addEventListener("click", () => {
  const open = mobileNav.hidden;
  mobileNav.hidden = !open;
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  toggle.textContent = open ? "✕" : "☰";
});
mobileNav
  .querySelectorAll("a")
  .forEach((a) => a.addEventListener("click", closeMenu));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !mobileNav.hidden) {
    closeMenu();
    toggle.focus();
  }
});
let ticking = false;
function updateReadingProgress() {
  const max = document.documentElement.scrollHeight - innerHeight;
  $(".reading-progress").style.width =
    `${max > 0 ? (scrollY / max) * 100 : 0}%`;
  ticking = false;
}
window.addEventListener(
  "scroll",
  () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateReadingProgress);
    }
  },
  { passive: true },
);
updateReadingProgress();
if ("ResizeObserver" in window) {
  new ResizeObserver(updateReadingProgress).observe(document.body);
}
document.querySelectorAll("[data-filter]").forEach((button) =>
  button.addEventListener("click", () => {
    const filter = button.dataset.filter;
    let count = 0;
    document.querySelectorAll("[data-filter]").forEach((b) => {
      const active = b === button;
      b.classList.toggle("active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    document.querySelectorAll(".project").forEach((project) => {
      project.hidden = filter !== "all" && project.dataset.category !== filter;
      if (!project.hidden) {
        count++;
        project.classList.add("visible");
        if (!motionPaused && project.animate) {
          project.animate(
            [{ opacity: 0.4, translate: "0 10px" }, { opacity: 1, translate: "0 0" }],
            { duration: 280, delay: (count - 1) * 35, easing: "ease-out", fill: "backwards" },
          );
        }
      }
    });
    $("#filter-status").textContent =
      `Showing ${count} ${count === 1 ? "project" : "projects"}.`;
  }),
);
const dialog = $("#project-dialog");
let projectTrigger = null;
document.querySelectorAll("[data-project]").forEach((button) =>
  button.addEventListener("click", () => {
    const project = projects[button.dataset.project];
    projectTrigger = button;
    $("#project-kind").textContent = project.kind;
    $("#project-title").textContent = project.title;
    $("#project-description").textContent = project.description;
    $("#project-disclosure").textContent = project.disclosure;
    const gallery = $("#project-gallery");
    gallery.replaceChildren();
    (project.images || []).forEach(([src, alt]) => {
      const a = document.createElement("a");
      a.href = src;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      const img = document.createElement("img");
      img.src = src;
      img.alt = alt;
      a.append(img);
      gallery.append(a);
    });
    const list = $("#project-features");
    list.replaceChildren();
    project.features.forEach((text) => {
      const li = document.createElement("li");
      li.textContent = text;
      list.append(li);
    });
    const tags = $("#project-tags");
    tags.replaceChildren();
    project.tags.forEach((text) => {
      const tag = document.createElement("span");
      tag.textContent = text;
      tags.append(tag);
    });
    const link = $("#project-link");
    link.hidden = !project.url;
    if (project.url) link.href = project.url;
    else link.removeAttribute("href");
    dialog.showModal();
    dialog.scrollTop = 0;
    document.body.style.overflow = "hidden";
  }),
);
$(".dialog-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      dialog.close();
  }
});
dialog.addEventListener("close", () => {
  document.body.style.overflow = "";
  projectTrigger?.focus({ preventScroll: true });
});
let indigo = false;
$("#palette").addEventListener("click", () => {
  indigo = !indigo;
  document.documentElement.classList.toggle("indigo", indigo);
  $("#palette").setAttribute("aria-pressed", String(indigo));
  $("#palette").innerHTML = indigo
    ? 'RETURN TO BLUE <span aria-hidden="true">&lt;/&gt;</span>'
    : 'SWITCH TO INDIGO <span aria-hidden="true">&lt;/&gt;</span>';
  window.dispatchEvent(
    new CustomEvent("portfolio-palette", { detail: { indigo } }),
  );
});

// Limit pointer work to one paint per frame. Touch and keyboard keep stable targets.
const halo = document.createElement("div");
halo.className = "pointer-halo";
halo.setAttribute("aria-hidden", "true");
document.body.append(halo);
const magnetic = ".actions a, .nav-contact, .contact > a";
let activeTarget = null;
let pointerFrame = 0;
let latestPointer;
function clearPointer() {
  cancelAnimationFrame(pointerFrame);
  pointerFrame = 0;
  activeTarget?.classList.remove("tracking");
  activeTarget = null;
  halo.classList.remove("tracking");
}
function paintPointer() {
  pointerFrame = 0;
  const { target, clientX, clientY } = latestPointer;
  const next = target.closest(magnetic + ", .project-cover");
  if (activeTarget !== next) {
    activeTarget?.classList.remove("tracking");
    activeTarget = next;
  }
  const box = next?.getBoundingClientRect();
  halo.style.transform = `translate3d(${clientX}px,${clientY}px,0)`;
  halo.classList.add("tracking");
  if (!box || !box.width || !box.height) return;
  const x = (clientX - box.left) / box.width - 0.5;
  const y = (clientY - box.top) / box.height - 0.5;
  if (next.matches(".project-cover")) {
    next.style.setProperty("--tilt-x", -y * 7 + "deg");
    next.style.setProperty("--tilt-y", x * 8 + "deg");
    next.style.setProperty("--light-x", (x + 0.5) * 100 + "%");
    next.style.setProperty("--light-y", (y + 0.5) * 100 + "%");
  } else {
    next.style.setProperty("--pull-x", x * 9 + "px");
    next.style.setProperty("--pull-y", y * 6 + "px");
  }
  next.classList.add("tracking");
}
document.addEventListener("pointermove", (event) => {
  if (motionPaused || !finePointer.matches || event.pointerType === "touch" || dialog.open) return;
  latestPointer = event;
  if (!pointerFrame) pointerFrame = requestAnimationFrame(paintPointer);
}, { passive: true });
document.documentElement.addEventListener("pointerleave", clearPointer);
window.addEventListener("blur", clearPointer);
window.addEventListener("portfolio-motion", clearPointer);
finePointer.addEventListener("change", clearPointer);
document.addEventListener("keydown", clearPointer);
document.addEventListener("click", clearPointer);
window.addEventListener("scroll", () => {
  if (activeTarget || pointerFrame) clearPointer();
}, { passive: true });

// Slide the underline between desktop navigation links.
const nav = $(".site-header nav");
function markLink(event) {
  const link = event.target.closest("a");
  if (!link) return;
  nav.style.setProperty("--left", link.offsetLeft + "px");
  nav.style.setProperty("--length", link.offsetWidth + "px");
}
nav.addEventListener("pointerover", markLink);
nav.addEventListener("focusin", markLink);

import background from "../images/backgroundforform.svg?raw";
import { raiseGrain } from "./site-grain.js";

const dialog = document.querySelector(".email-dialog");
const form = dialog.querySelector("form");
const input = form.elements.email;
const message = dialog.querySelector(".email-dialog-message");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const touch = matchMedia("(pointer: coarse)");
const viewport = window.visualViewport;

// Keep the full region of the exported grain filter, as in the final scene.
const visibleBackground = background.replace(
  /(<feDisplacementMap\b[^>]*?) width="100%" height="100%"/,
  "$1",
);
dialog.querySelector(".email-dialog-background").src =
  `data:image/svg+xml,${encodeURIComponent(visibleBackground)}`;

let opener;
let transition;
let closing = false;
let outsidePress = false;
let savedScroll = 0;

function resizeDialog() {
  if (!viewport) return;
  dialog.style.setProperty("--dialog-viewport-top", `${viewport.offsetTop}px`);
  dialog.style.setProperty("--dialog-viewport-height", `${viewport.height}px`);
}

function showMessage(text, invalid = false) {
  message.textContent = text;
  if (invalid) input.setAttribute("aria-invalid", "true");
  else input.removeAttribute("aria-invalid");
}

for (const trigger of document.querySelectorAll(".email-trigger")) {
  trigger.addEventListener("click", () => {
    if (dialog.open || closing) return;
    opener = trigger;
    savedScroll = window.scrollY;
    outsidePress = false;
    form.reset();
    showMessage("");
    dialog.setAttribute("aria-label", `${trigger.textContent.trim()} — электронная почта`);
    trigger.setAttribute("aria-expanded", "true");
    document.documentElement.classList.add("email-dialog-open");
    // Let touch users bring up the keyboard deliberately by tapping the field.
    input.autofocus = !touch.matches;
    resizeDialog();
    dialog.showModal();
    viewport?.addEventListener("resize", resizeDialog);
    viewport?.addEventListener("scroll", resizeDialog);
    raiseGrain();
    if (!motion.matches) {
      transition = dialog.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 400,
        easing: "ease-in-out",
        fill: "both",
      });
    }
  });
}

async function closeDialog() {
  if (!dialog.open || closing) return;
  closing = true;
  if (transition && !motion.matches) {
    transition.reverse();
    await transition.finished.catch(() => {});
  }
  dialog.close();
}

dialog.addEventListener("close", () => {
  transition?.cancel();
  transition = undefined;
  viewport?.removeEventListener("resize", resizeDialog);
  viewport?.removeEventListener("scroll", resizeDialog);
  document.documentElement.classList.remove("email-dialog-open");
  if (window.scrollY !== savedScroll) window.scrollTo({ top: savedScroll, behavior: "instant" });
  opener?.setAttribute("aria-expanded", "false");
  opener?.focus({ preventScroll: true });
  closing = false;
});

dialog.querySelector(".email-dialog-close").addEventListener("click", closeDialog);
dialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeDialog();
});
dialog.addEventListener("pointerdown", (event) => {
  outsidePress = !form.contains(event.target);
});
dialog.addEventListener("click", (event) => {
  if (outsidePress && !form.contains(event.target)) closeDialog();
  outsidePress = false;
});

input.addEventListener("input", () => showMessage(""));
form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!input.validity.valid) {
    showMessage(input.validity.valueMissing ? "Введите электронную почту." : "Проверьте адрес электронной почты.", true);
    input.focus({ preventScroll: true });
    return;
  }
  showMessage("Отправка пока недоступна.");
});

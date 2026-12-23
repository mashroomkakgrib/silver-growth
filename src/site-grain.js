const grain = document.querySelector(".site-grain");

export function raiseGrain() {
  // Dialogs also use the top layer; re-open the non-interactive grain above them.
  if (typeof grain.showPopover !== "function") return;
  if (grain.matches(":popover-open")) grain.hidePopover();
  grain.showPopover();
}

raiseGrain();

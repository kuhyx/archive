import "@testing-library/jest-dom/vitest";

// jsdom has <dialog> without showModal/close; the app only needs the open flag.
Object.assign(HTMLDialogElement.prototype, {
  showModal(this: HTMLDialogElement) {
    this.open = true;
  },
  close(this: HTMLDialogElement) {
    this.open = false;
  },
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ConfirmDialog } from "../src/components/modals/ConfirmDialog";
import { Modal } from "../src/components/modals/Modal";

// H40: foco entra al dialogo al abrir, se restaura al cerrar, Tab no escapa
// del dialogo y el titulo queda enlazado via aria-labelledby.
describe("Modal (accesibilidad H40)", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("mueve el foco al dialogo al abrir y lo restaura al cerrar", () => {
    // Arrange: un boton externo tiene el foco antes de abrir el modal.
    const openButton = document.createElement("button");
    openButton.textContent = "Abrir";
    document.body.appendChild(openButton);
    openButton.focus();

    // Act
    const { unmount } = render(
      <Modal>
        <button type="button">Aceptar</button>
      </Modal>
    );

    // Assert: el dialogo recibe el foco al abrir.
    expect(screen.getByRole("dialog")).toHaveFocus();

    // Act: cerrar (desmontar) -> el foco vuelve al boton que lo abrio.
    unmount();
    expect(document.activeElement).toBe(openButton);
  });

  it("el foco no escapa del dialogo con Tab (focus trap)", async () => {
    // Arrange
    const user = userEvent.setup();
    render(
      <Modal>
        <button type="button">Primero</button>
        <button type="button">Segundo</button>
      </Modal>
    );

    // Act/Assert: Tab avanza y al llegar al ultimo cicla al primero.
    await user.tab();
    expect(screen.getByRole("button", { name: "Primero" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Segundo" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Primero" })).toHaveFocus();
  });

  it("cierra con Escape", async () => {
    // Arrange
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Modal onClose={onClose}>
        <button type="button">Aceptar</button>
      </Modal>
    );

    // Act
    await user.keyboard("{Escape}");

    // Assert
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("aria-labelledby enlaza el titulo del ConfirmDialog", () => {
    // Act
    render(
      <ConfirmDialog
        title="Abandonar partida"
        message="¿Seguro?"
        confirmLabel="Sí"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    // Assert: el dialogo apunta al id del h2 que lo titula.
    const dialog = screen.getByRole("dialog");
    const titleId = dialog.getAttribute("aria-labelledby");
    expect(titleId).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Abandonar partida" }).id).toBe(titleId);
  });
});

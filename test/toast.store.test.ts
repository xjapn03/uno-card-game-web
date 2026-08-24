import { beforeEach, describe, expect, it } from "vitest";
import { useToastStore } from "../src/store/toast.store";

describe("toast.store", () => {
  beforeEach(() => {
    useToastStore.getState().clearToasts();
  });

  it("agrega un toast de error", () => {
    // Act
    useToastStore.getState().addError("No es tu turno.");

    // Assert
    const toasts = useToastStore.getState().toasts;
    expect(toasts).toHaveLength(1);
    expect(toasts[0].type).toBe("error");
    expect(toasts[0].message).toBe("No es tu turno.");
  });

  it("agrega toasts de exito y de info", () => {
    // Act
    useToastStore.getState().addSuccess("Listo");
    useToastStore.getState().addInfo("Conectado");

    // Assert
    const types = useToastStore.getState().toasts.map((t) => t.type);
    expect(types).toEqual(["success", "info"]);
  });

  it("agrega varios toasts con ids unicos", () => {
    // Act
    useToastStore.getState().addError("uno");
    useToastStore.getState().addError("dos");

    // Assert
    const ids = useToastStore.getState().toasts.map((t) => t.id);
    expect(new Set(ids).size).toBe(2);
  });

  it("elimina un toast por id", () => {
    // Arrange
    useToastStore.getState().addError("uno");
    const id = useToastStore.getState().toasts[0].id;

    // Act
    useToastStore.getState().removeToast(id);

    // Assert
    expect(useToastStore.getState().toasts).toHaveLength(0);
  });
});

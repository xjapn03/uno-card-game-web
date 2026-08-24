import { render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import type { ReactElement } from "react";

/**
 * Renderiza un componente envuelto en los providers que usa la app
 * (QueryClient + Router), útil para tests de componentes que usan
 * TanStack Query o react-router-dom.
 */
export const renderWithProviders = (ui: ReactElement, route = "/") => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
};

import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { setupServer } from "msw/node";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import FirePlanner from "@/react-app/pages/FirePlanner";
import { handlers } from "@/react-app/mocks/handlers";

const server = setupServer(...handlers);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <FirePlanner />
    </QueryClientProvider>
  );
}

describe("Fire Planner", () => {
  it("renders wizard, submits and displays results", async () => {
    const user = userEvent.setup();
    renderPage();

    expect(screen.getByText("FIRE Planner")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(screen.getByRole("button", { name: "Next" }));

    await user.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => {
      expect(screen.getByText(/You can retire in/i)).toBeTruthy();
    });

    expect(screen.getByText(/age 45/i)).toBeTruthy();
    expect(screen.getByText(/Corpus Needed/i)).toBeTruthy();
    expect(screen.getByText(/₹6,20,00,000/i)).toBeTruthy();
    expect(screen.getByText(/Monthly SIP Required/i)).toBeTruthy();
  });
});

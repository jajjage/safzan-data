import { BalanceCard } from "@/components/features/dashboard/balance-card";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const createVirtualAccount = vi.hoisted(() => vi.fn());

vi.mock("@/services/user.service", () => ({
  userService: { createVirtualAccount },
}));

function renderCard({
  hasAccount = true,
  visible = true,
  onAccountCreated = vi.fn(),
} = {}) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  function Wrapper() {
    const [isVisible, setIsVisible] = useState(visible);
    return (
      <QueryClientProvider client={client}>
        <BalanceCard
          balance={5000.5}
          isVisible={isVisible}
          setIsVisible={setIsVisible}
          virtualAccountNumber={hasAccount ? "1234567890" : undefined}
          virtualAccountAccountName={hasAccount ? "John Doe" : undefined}
          virtualAccountBankName={hasAccount ? "Test Bank" : undefined}
          onAccountCreated={onAccountCreated}
        />
      </QueryClientProvider>
    );
  }

  return render(<Wrapper />);
}

describe("BalanceCard", () => {
  beforeEach(() => {
    createVirtualAccount.mockReset();
    createVirtualAccount.mockResolvedValue({
      success: true,
      message: "Created",
    });
  });

  it("renders the balance when an account exists", () => {
    renderCard();
    expect(screen.getByText(/5,000\.50/)).toBeInTheDocument();
  });

  it("masks the balance when hidden", () => {
    renderCard({ visible: false });
    expect(screen.getByText("••••••••")).toBeInTheDocument();
    expect(screen.queryByText(/5,000\.50/)).not.toBeInTheDocument();
  });

  it("shows the account details in the Add Money dialog", () => {
    renderCard();
    fireEvent.click(screen.getByRole("button", { name: "Add Money" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getAllByText("1234567890")[0]).toBeInTheDocument();
    expect(within(dialog).getAllByText("John Doe")[0]).toBeInTheDocument();
    expect(within(dialog).getAllByText("Test Bank")[0]).toBeInTheDocument();
    expect(createVirtualAccount).not.toHaveBeenCalled();
  });

  it("toggles balance visibility", () => {
    renderCard();
    fireEvent.click(screen.getByRole("button", { name: "Hide balance" }));
    expect(screen.getByText("••••••••")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show balance" }));
    expect(screen.getByText(/5,000\.50/)).toBeInTheDocument();
  });

  it("asks for an identity without creating an account automatically", () => {
    renderCard({ hasAccount: false });
    expect(
      screen.getByRole("heading", { name: "Generate your account number" })
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "BVN" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Generate account number" })
    ).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: "Add Money" })
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/5,000\.50/)).not.toBeInTheDocument();
    expect(createVirtualAccount).not.toHaveBeenCalled();
  });

  it.each(["bvn", "nin"] as const)("submits the selected %s", async (type) => {
    const onAccountCreated = vi.fn();
    renderCard({ hasAccount: false, onAccountCreated });
    fireEvent.click(screen.getByRole("button", { name: type.toUpperCase() }));
    const input = screen.getByRole("textbox", { name: type.toUpperCase() });
    fireEvent.change(input, { target: { value: "123" } });
    const submit = screen.getByRole("button", {
      name: "Generate account number",
    });
    expect(submit).toBeDisabled();
    fireEvent.change(input, { target: { value: "22345678901" } });
    expect(createVirtualAccount).not.toHaveBeenCalled();
    fireEvent.click(submit);
    await waitFor(() => expect(onAccountCreated).toHaveBeenCalledOnce());
    expect(createVirtualAccount).toHaveBeenCalledOnce();
    expect(createVirtualAccount).toHaveBeenCalledWith({
      [type]: "22345678901",
    });
  });

  it("keeps the form available when creation fails", async () => {
    createVirtualAccount.mockRejectedValueOnce(
      new Error("Provider unavailable")
    );
    renderCard({ hasAccount: false });
    fireEvent.change(screen.getByRole("textbox", { name: "BVN" }), {
      target: { value: "22345678901" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Generate account number" })
    );
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "BVN" })).toBeInTheDocument();
  });
});

/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { userService } from "@/services/user.service";
import type { VirtualAccount } from "@/types/api.types";
import { useMutation } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { Copy, Eye, EyeOff, Loader2, Plus, Share2 } from "lucide-react";
import { Dispatch, SetStateAction, useState } from "react";
import { toast } from "sonner";

interface BalanceCardProps {
  balance: number;
  isVisible: boolean;
  setIsVisible: Dispatch<SetStateAction<boolean>>;
  virtualAccountNumber?: string;
  virtualAccountBankName?: string;
  virtualAccountAccountName?: string;
  virtualAccounts?: VirtualAccount[];
  onAccountCreated?: () => void;
}

export function BalanceCard({
  balance,
  isVisible,
  setIsVisible,
  virtualAccountNumber,
  virtualAccountBankName,
  virtualAccountAccountName,
  virtualAccounts,
  onAccountCreated,
}: BalanceCardProps) {
  const [dialogOpen, setDialogOpen] = useState(false);

  const displayAccounts =
    virtualAccounts
      ?.filter((account) => !!account.accountNumber)
      .map((account, index) => ({
        id: account.id || account.accountNumber || `account-${index}`,
        accountNumber: account.accountNumber,
        bankName: account.bankName || virtualAccountBankName,
        accountName: account.accountName || virtualAccountAccountName,
      })) ||
    (virtualAccountNumber
      ? [
          {
            id: "primary",
            accountNumber: virtualAccountNumber,
            bankName: virtualAccountBankName,
            accountName: virtualAccountAccountName,
          },
        ]
      : []);
  const hasVirtualAccount = displayAccounts.length > 0;

  const formattedBalance = balance.toLocaleString("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const accountDetailsText = hasVirtualAccount
    ? displayAccounts
        .map(
          (account, index) =>
            `Account ${index + 1}\nAccount Name: ${account.accountName || ""}\nAccount Number: ${account.accountNumber}\nBank: ${account.bankName || ""}`
        )
        .join("\n\n")
    : "";

  const handleCopy = (accountNumber?: string) => {
    if (accountNumber) {
      navigator.clipboard.writeText(accountNumber);
      toast.success("Account number copied to clipboard!");
    }
  };

  const handleShare = async () => {
    if (navigator.share && hasVirtualAccount) {
      try {
        await navigator.share({
          title: "My Account Details",
          text: accountDetailsText,
        });
      } catch (error) {
        console.error("Error sharing:", error);
        toast.error("Could not share details.");
      }
    } else {
      handleCopy(displayAccounts[0]?.accountNumber);
      toast.info("Sharing not supported, account number copied instead.");
    }
  };

  const [idType, setIdType] = useState<"bvn" | "nin">("bvn");
  const [idNumber, setIdNumber] = useState("");
  const createAccountMutation = useMutation({
    mutationFn: (
      data: { bvn: string; nin?: never } | { nin: string; bvn?: never }
    ) => userService.createVirtualAccount(data),
    onSuccess: () => {
      setIdNumber("");
      toast.success("Virtual account created successfully!");
      onAccountCreated?.();
    },
    onError: (error: AxiosError<any>) => {
      toast.error(
        error.response?.data?.message || "Failed to create virtual account"
      );
    },
  });

  if (!hasVirtualAccount) {
    return (
      <Card className="bg-primary text-primary-foreground w-full rounded-2xl p-4 shadow-lg md:p-6">
        <h2 className="text-lg font-semibold">Generate your account number</h2>
        <p className="mt-1 text-sm">
          Enter your BVN or NIN to create a deposit account.
        </p>
        <form
          className="mt-4 space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (idNumber.length !== 11 || createAccountMutation.isPending)
              return;
            createAccountMutation.mutate(
              idType === "bvn" ? { bvn: idNumber } : { nin: idNumber }
            );
          }}
        >
          <div className="flex gap-2">
            {(["bvn", "nin"] as const).map((type) => (
              <Button
                key={type}
                type="button"
                variant={idType === type ? "secondary" : "ghost"}
                aria-pressed={idType === type}
                disabled={createAccountMutation.isPending}
                onClick={() => {
                  setIdType(type);
                  setIdNumber("");
                }}
              >
                {type.toUpperCase()}
              </Button>
            ))}
          </div>
          <input
            className="w-full rounded-md bg-white px-3 py-2 text-black"
            aria-label={idType.toUpperCase()}
            placeholder={"Enter 11 digit " + idType.toUpperCase()}
            inputMode="numeric"
            autoComplete="off"
            required
            minLength={11}
            disabled={createAccountMutation.isPending}
            value={idNumber}
            onChange={(event) =>
              setIdNumber(event.target.value.replace(/\D/g, "").slice(0, 11))
            }
          />
          <Button
            type="submit"
            disabled={idNumber.length !== 11 || createAccountMutation.isPending}
          >
            {createAccountMutation.isPending
              ? "Generating account..."
              : "Generate account number"}
          </Button>
          {createAccountMutation.isError && (
            <p role="alert" className="text-sm">
              Account creation failed. Check your details and try again.
            </p>
          )}
        </form>
      </Card>
    );
  }

  return (
    <Card className="bg-primary text-primary-foreground relative z-10 w-full rounded-t-2xl rounded-b-none p-4 shadow-lg md:p-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-xs opacity-90 md:text-sm">Available Balance</p>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsVisible((prev) => !prev)}
              className="text-primary-foreground/90 h-auto w-auto p-0 hover:bg-transparent hover:text-white"
              aria-label={isVisible ? "Hide balance" : "Show balance"}
            >
              {isVisible ? (
                <Eye className="size-4 md:size-5" />
              ) : (
                <EyeOff className="size-4 md:size-5" />
              )}
            </Button>
          </div>
          <p className="mt-0.5 text-2xl font-bold md:mt-1 md:text-3xl">
            {isVisible ? formattedBalance : "••••••••"}
          </p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="h-9 gap-1.5 rounded-full bg-white/20 px-3 text-xs backdrop-blur-sm hover:bg-white/30 md:h-10 md:gap-2 md:px-4 md:text-sm">
              <Plus className="size-3.5 md:size-4" />
              <span>Add Money</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] w-[340px] max-w-[95vw] overflow-y-auto p-0 sm:max-w-md">
            <DialogHeader className="px-4 pt-6 pb-2">
              <DialogTitle className="text-center">
                {hasVirtualAccount ? "Add Money" : "Creating Virtual Account"}
              </DialogTitle>
              <DialogDescription className="text-center">
                {hasVirtualAccount
                  ? "Transfer to any of the accounts below to fund your wallet."
                  : "Please wait while we set up your virtual account."}
              </DialogDescription>
            </DialogHeader>

            {hasVirtualAccount ? (
              // Show account details
              <>
                <div className="space-y-3 p-4 pb-2">
                  {displayAccounts.map((account, index) => (
                    <div key={account.id} className="bg-muted rounded-lg p-4">
                      {displayAccounts.length > 1 && (
                        <p className="text-primary mb-2 text-xs font-semibold uppercase">
                          Account {index + 1}
                        </p>
                      )}
                      {account.accountName && (
                        <div className="mb-3 text-center">
                          <p className="text-muted-foreground text-sm">
                            Account Name
                          </p>
                          <p className="text-base font-semibold">
                            {account.accountName}
                          </p>
                        </div>
                      )}
                      <div className="text-center">
                        <p className="text-muted-foreground text-sm">
                          Account Number
                        </p>
                        <div className="mt-1 flex items-center justify-center gap-2">
                          <p className="text-2xl font-bold tracking-widest">
                            {account.accountNumber}
                          </p>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            onClick={() => handleCopy(account.accountNumber)}
                          >
                            <Copy className="size-4" />
                          </Button>
                        </div>
                      </div>
                      {account.bankName && (
                        <div className="mt-3 text-center">
                          <p className="text-muted-foreground text-sm">Bank</p>
                          <p className="text-base font-semibold">
                            {account.bankName}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-4 p-4 pt-0 pb-6">
                  <Button
                    variant="outline"
                    onClick={() =>
                      handleCopy(displayAccounts[0]?.accountNumber)
                    }
                  >
                    <Copy className="mr-2 size-4" /> Copy First
                  </Button>
                  <Button onClick={handleShare}>
                    <Share2 className="mr-2 size-4" /> Share
                  </Button>
                </div>
              </>
            ) : (
              // Show loading state while creating account
              <div className="flex flex-col items-center justify-center space-y-4 p-8">
                <Loader2 className="text-primary h-12 w-12 animate-spin" />
                <p className="text-muted-foreground text-center">
                  Creating your virtual account...
                </p>
                <p className="text-muted-foreground text-center text-sm">
                  This may take a few seconds
                </p>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </Card>
  );
}

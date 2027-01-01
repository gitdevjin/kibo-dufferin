"use client";

import { useState } from "react";
import { LockKeyhole, Loader2 } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { verifyManager } from "@/actions/auth/verify-manager";

type VerifyManagerDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (password: string) => void;
};

export default function VerifyManagerDialog({
  open,
  onOpenChange,
  onSuccess,
}: VerifyManagerDialogProps) {
  const [password, setPassword] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState("");

  const handleClose = () => {
    if (isPending) return;

    setPassword("");
    setError("");
    onOpenChange(false);
  };

  const handleVerify = async () => {
    if (!password || isPending) return;

    try {
      setIsPending(true);
      setError("");

      await verifyManager(password);

      onSuccess(password);

      setPassword("");
      onOpenChange(false);

      toast.success("Editing unlocked");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Verification failed");

      setPassword("");
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) handleClose();
      }}
    >
      <DialogContent className="sm:max-w-sm">
        <DialogHeader className="items-center gap-2">
          <div className="bg-muted mb-2 rounded-full p-4">
            <LockKeyhole className="size-7" />
          </div>

          <DialogTitle className="text-center text-xl">
            Manager Verification
          </DialogTitle>

          <DialogDescription className="text-center">
            Enter the manager password to unlock editing.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleVerify();
          }}
          className="flex flex-col gap-5"
        >
          <div className="flex flex-col gap-2">
            <Label htmlFor="manager-password">Manager Password</Label>

            <Input
              id="manager-password"
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError("");
              }}
              autoFocus
              autoComplete="off"
              disabled={isPending}
            />

            {error && (
              <p role="alert" className="text-destructive text-sm">
                {error}
              </p>
            )}
          </div>

          <DialogFooter className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isPending}
              className="cursor-pointer"
            >
              Cancel
            </Button>

            <Button
              type="submit"
              disabled={!password || isPending}
              className="cursor-pointer"
            >
              {isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Verifying
                </>
              ) : (
                "Unlock"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

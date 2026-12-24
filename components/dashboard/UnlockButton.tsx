"use client";

import React, { useState } from "react";
import { Lock, LockOpen, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * "Unlock all data": asks for an e-mail address, sends a one-time code to
 * registered addresses only (/api/unlock/request) and checks it
 * (/api/unlock/verify). The unlock itself is an httpOnly session cookie set
 * by the server; this component only reports the result via onChange.
 */
export function UnlockButton({
  unlocked,
  email,
  onChange,
}: {
  unlocked: boolean;
  email: string | null;
  onChange: (unlocked: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"email" | "code">("email");
  const [address, setAddress] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setStep("email");
    setCode("");
    setMessage(null);
    setError(null);
  }

  async function requestCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/unlock/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: address }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Could not send the code");
      setMessage(body.message ?? null);
      setStep("code");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/unlock/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: address, code }),
      });
      const body = await res.json().catch(() => ({}));
      if (body.result === "ok") {
        setOpen(false);
        reset();
        onChange(true);
      } else if (body.result === "invalid") {
        setError("Wrong or expired code.");
      } else if (res.status === 429) {
        setError("Too many attempts. Try again in a minute.");
      } else if (!res.ok && !body.result) {
        throw new Error(body.error ?? "Could not check the code");
      } else {
        setError("The code has expired. Request a new one.");
        setStep("email");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function lock() {
    const res = await fetch("/api/unlock", { method: "DELETE" }).catch(() => null);
    // Still unlocked on the server: don't show it as locked
    if (res?.ok) onChange(false);
  }

  const buttonClass =
    "shadow-md gap-1.5 backdrop-blur-sm border border-black/10 dark:border-white/10";

  if (unlocked) {
    return (
      <Button
        size="sm"
        variant="default"
        className={buttonClass}
        onClick={lock}
        title={`All data unlocked${email ? ` (${email})` : ""}. Click to lock.`}
        aria-pressed
      >
        <LockOpen className="size-3.5" />
      </Button>
    );
  }

  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        className={buttonClass}
        onClick={() => {
          reset();
          setOpen(true);
        }}
        title="Unlock all data (France, Austrian history)"
      >
        <Lock className="size-3.5" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Unlock all data</DialogTitle>
            <DialogDescription>
              Publicly shown are only openly licensed data (SLF, Euregio since
              1 Oct 2026). Registered accounts can also see France (ANENA) and
              the Austrian history (LAWIS).
            </DialogDescription>
          </DialogHeader>

          {step === "email" ? (
            <form onSubmit={requestCode} className="grid gap-3">
              <Label htmlFor="unlock-email">E-mail address</Label>
              <Input
                id="unlock-email"
                type="email"
                autoComplete="email"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
              {error && <p className="text-sm text-red-600">{error}</p>}
              <DialogFooter>
                <Button type="submit" disabled={busy || !address}>
                  {busy && <Loader2 className="size-4 animate-spin" />}
                  Send code
                </Button>
              </DialogFooter>
            </form>
          ) : (
            <form onSubmit={verifyCode} className="grid gap-3">
              {message && <p className="text-sm text-muted-foreground">{message}</p>}
              <Label htmlFor="unlock-code">Code from the e-mail</Label>
              <Input
                id="unlock-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
              {error && <p className="text-sm text-red-600">{error}</p>}
              <DialogFooter className="gap-2">
                <Button type="button" variant="outline" onClick={reset} disabled={busy}>
                  Other address
                </Button>
                <Button type="submit" disabled={busy || !code}>
                  {busy && <Loader2 className="size-4 animate-spin" />}
                  Unlock
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

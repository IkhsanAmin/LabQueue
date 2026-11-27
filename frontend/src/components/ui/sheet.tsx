"use client";

import * as React from "react";
import * as SheetPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export const Sheet = SheetPrimitive.Root;
export const SheetClose = SheetPrimitive.Close;

export function SheetContent({
  side = "right",
  className,
  children,
  ...props
}: React.ComponentPropsWithoutRef<typeof SheetPrimitive.Content> & {
  side?: "right" | "bottom";
}) {
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay className="fixed inset-0 z-50 bg-zinc-950/50 backdrop-blur-[1px]" />
      <SheetPrimitive.Content
        className={cn(
          "fixed z-50 bg-white shadow-2xl border-zinc-200 focus:outline-none overflow-y-auto",
          side === "right"
            ? "inset-y-0 right-0 h-full w-full max-w-md border-l p-6"
            : "inset-x-0 bottom-0 max-h-[85vh] rounded-t-2xl border-t p-5",
          className
        )}
        {...props}
      >
        {children}
        <SheetPrimitive.Close
          aria-label="Tutup panel"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </SheetPrimitive.Close>
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  );
}

export function SheetTitle({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      className={cn("text-base font-extrabold text-zinc-950", className)}
      {...props}
    />
  );
}

export function SheetDescription({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      className={cn("text-xs text-zinc-600", className)}
      {...props}
    />
  );
}

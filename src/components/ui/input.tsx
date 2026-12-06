import * as React from "react";
import { cn } from "@/lib/utils/cn";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        "flex h-9 w-full rounded-md border border-[#263830] bg-[#0d1412] px-3 py-1.5 text-sm text-[#f1f5f3] placeholder:text-[#667970] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b9f33d]/50 focus-visible:border-[#b9f33d]/60 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        "flex min-h-[96px] w-full rounded-md border border-[#263830] bg-[#0d1412] px-3 py-2 text-sm text-[#f1f5f3] placeholder:text-[#667970] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b9f33d]/50 focus-visible:border-[#b9f33d]/60 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export const SelectNative = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => {
  return (
    <select
      ref={ref}
      className={cn(
        "flex h-9 w-full rounded-md border border-[#263830] bg-[#0d1412] px-3 py-1.5 text-sm text-[#f1f5f3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b9f33d]/50 focus-visible:border-[#b9f33d]/60 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
});
SelectNative.displayName = "SelectNative";

export function Label({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("text-xs font-medium text-[#b6c7bf]", className)}
      {...props}
    />
  );
}

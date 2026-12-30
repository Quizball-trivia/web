import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "./utils";

/**
 * The one button. `default` is the yellow "go" button (play, join, buy, save); a screen's other choices are
 * `secondary`; `outline` sits on a coloured panel; `ghost` is text only. Heights: 40, 48, 56.
 */
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 max-w-full min-w-0 whitespace-normal text-center [overflow-wrap:anywhere] rounded-xl font-bold transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-5 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-white active:scale-[0.98]",
  {
    variants: {
      variant: {
        default: "bg-action text-play-ink hover:bg-action-press",
        destructive: "bg-loss text-play-ink hover:bg-loss/90",
        outline: "border border-line text-white hover:bg-line/50",
        secondary: "bg-raised text-white hover:bg-line",
        ghost: "text-white hover:bg-raised",
        link: "text-white underline underline-offset-4",
      },
      size: {
        default: "min-h-12 px-6 py-2 text-base",
        sm: "min-h-10 rounded-lg px-4 py-1.5 text-sm",
        lg: "min-h-14 px-8 py-2 text-xl",
        icon: "size-11 shrink-0 rounded-full",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/** Heights are minimums, so a long translation wraps instead of being cut off. Use on links as `className={buttonVariants(...)}`. */
const buttonVariants = cva(
    "inline-flex items-center justify-center gap-2 rounded-lg text-center font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 disabled:cursor-not-allowed disabled:opacity-50",
    {
        variants: {
            variant: {
                primary: "bg-accent text-surface-2 hover:bg-accent-soft",
                secondary: "border border-edge bg-surface-4 text-bright hover:border-faint hover:text-strong",
                ghost: "text-mid hover:bg-edge/60 hover:text-strong data-[state=open]:bg-edge/60 data-[state=open]:text-strong",
                danger: "bg-danger text-surface-2 hover:bg-danger/90",
            },
            size: {
                xs: "min-h-7 px-2 py-1 text-xs",
                sm: "min-h-8 px-3 py-1 text-xs",
                md: "min-h-10 px-4 py-1.5 text-sm md:min-h-9",
                lg: "min-h-11 px-5 py-2 text-sm",
                "icon-xs": "h-7 w-7 shrink-0",
                "icon-sm": "h-8 w-8 shrink-0",
                icon: "h-10 w-10 shrink-0 md:h-9 md:w-9",
                "icon-lg": "h-11 w-11 shrink-0",
            },
        },
        defaultVariants: {
            variant: "primary",
            size: "md",
        },
    }
);

export interface ButtonProps
    extends React.ButtonHTMLAttributes<HTMLButtonElement>,
        VariantProps<typeof buttonVariants> {
    asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant, size, asChild = false, ...props }, ref) => {
        const Comp = asChild ? Slot : "button";
        return (
            <Comp
                className={cn(buttonVariants({ variant, size }), className)}
                ref={ref}
                {...props}
            />
        );
    }
);
Button.displayName = "Button";

export { Button, buttonVariants };

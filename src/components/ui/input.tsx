import * as React from "react";

import { cn } from "@/lib/utils";

/** The look of every text field, for inputs and textareas that cannot use `Input` itself. */
function fieldClass(className?: string) {
    return cn(
        "min-h-10 w-full rounded-lg border border-edge bg-surface-1 px-3 py-2 text-sm text-strong transition-colors placeholder:text-faint hover:border-edge-strong focus:border-accent/60 focus:outline-none disabled:opacity-60",
        className,
    );
}

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
    ({ className, ...props }, ref) => <input ref={ref} className={fieldClass(className)} {...props} />
);
Input.displayName = "Input";

export { Input, fieldClass };

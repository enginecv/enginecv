import * as React from "react";

import { cn } from "@/lib/utils";

/** The caption above a form field. */
export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
    return <label className={cn("text-xs font-medium text-faint", className)} {...props} />;
}

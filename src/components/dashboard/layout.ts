/** Shared page chrome for the dashboard tabs, so every tab's toolbar and content line up. */
export const DASHBOARD_CONTENT_CLASS = "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8";
export const DASHBOARD_NAV_CLASS = "sticky top-0 z-30 border-b border-edge bg-surface-2 md:h-[68px] md:max-h-[68px]";
export const DASHBOARD_TOOLBAR_CLASS = "relative mx-auto flex h-full w-full max-w-7xl items-center gap-2 px-4 py-3 sm:px-6 md:gap-1 md:py-0 lg:px-8";

const TOOLBAR_CONTROL = "flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 md:h-9";
/** Toolbar tools carry no box of their own: search is the one field and the primary action the one filled button. */
export const TOOLBAR_BUTTON_CLASS = `${TOOLBAR_CONTROL} text-mid hover:bg-surface-4 hover:text-strong data-[state=open]:bg-surface-4 data-[state=open]:text-strong`;
export const TOOLBAR_PRIMARY_CLASS = `${TOOLBAR_CONTROL} bg-accent text-surface-2 hover:bg-accent-soft disabled:opacity-60 md:px-3`;

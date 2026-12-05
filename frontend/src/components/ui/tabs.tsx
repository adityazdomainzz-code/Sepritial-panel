import * as T from "@radix-ui/react-tabs";
import * as React from "react";
import { cn } from "@/utils/cn";

export const Tabs = T.Root;
export const TabsList = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof T.List>>(({ className, ...p }, ref) => (
  <T.List ref={ref} className={cn("flex gap-1 overflow-x-auto border-b border-line", className)} {...p} />
));
TabsList.displayName = "TabsList";
export const TabsTrigger = React.forwardRef<HTMLButtonElement, React.ComponentProps<typeof T.Trigger>>(({ className, ...p }, ref) => (
  <T.Trigger ref={ref} className={cn("relative -mb-px flex items-center gap-2 whitespace-nowrap border-b-2 border-transparent px-3 py-2.5 text-sm font-medium text-muted transition-colors hover:text-fg focus-visible:outline-none focus-visible:bg-elevated/60 focus-visible:rounded-t-md data-[state=active]:border-primary data-[state=active]:text-fg [&_svg]:size-4", className)} {...p} />
));
TabsTrigger.displayName = "TabsTrigger";
export const TabsContent = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof T.Content>>(({ className, ...p }, ref) => (
  <T.Content ref={ref} className={cn("mt-5 animate-fade-in focus-visible:outline-none", className)} {...p} />
));
TabsContent.displayName = "TabsContent";

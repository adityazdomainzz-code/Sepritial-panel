import * as S from "@radix-ui/react-switch";
import { cn } from "@/utils/cn";

export const Switch = ({ className, ...p }: React.ComponentProps<typeof S.Root>) => (
  <S.Root className={cn("relative h-6 w-11 shrink-0 rounded-full border border-line bg-elevated transition-colors data-[state=checked]:border-primary data-[state=checked]:bg-primary disabled:opacity-50", className)} {...p}>
    <S.Thumb className="block size-[18px] translate-x-[3px] rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[22px]" />
  </S.Root>
);

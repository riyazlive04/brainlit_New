import { cn } from "@/lib/cn";

type ContainerProps = {
  children: React.ReactNode;
  className?: string;
  /** `narrow` for prose, `default` for sections, `wide` for full-bleed layouts */
  size?: "narrow" | "default" | "wide";
  as?: "div" | "section" | "header" | "footer" | "main" | "article";
};

const SIZES = {
  narrow: "max-w-2xl",
  default: "max-w-6xl",
  // Grows on 2xl screens (1536px+) so big monitors are not a narrow strip.
  // Header, footer and every wide section share it, so they stay aligned.
  wide: "max-w-7xl 2xl:max-w-[88rem]",
} as const;

export function Container({
  children,
  className,
  size = "default",
  as: Tag = "div",
}: ContainerProps) {
  return (
    <Tag className={cn("mx-auto w-full px-5 sm:px-8", SIZES[size], className)}>
      {children}
    </Tag>
  );
}

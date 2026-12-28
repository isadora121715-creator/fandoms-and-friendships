import { Text } from "@/components/ui/Text";
import { fonts } from "@/lib/catalog";

/** The large name at the top of a tab screen. */
export function ScreenTitle({ children }: { children: string }) {
  return (
    <Text
      accessibilityRole="header"
      style={{ fontFamily: fonts.heavy, fontSize: 34, lineHeight: 40, letterSpacing: -0.5 }}
      className="text-foreground"
    >
      {children}
    </Text>
  );
}

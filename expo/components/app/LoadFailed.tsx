import { View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";

export function LoadFailed({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View className="items-start gap-inset pt-item">
      <Text className="text-[17px] leading-[22px] text-muted-foreground">{message}</Text>
      <Button onPress={onRetry}>Tentar de novo</Button>
    </View>
  );
}

/** Rows of blocks in the shape of a list that is still on its way. */
export function RowsSkeleton({ rows = 4, label }: { rows?: number; label: string }) {
  return (
    <View className="gap-item pt-item" accessibilityLabel={label}>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} className="min-h-[96px] rounded-card bg-muted" />
      ))}
    </View>
  );
}

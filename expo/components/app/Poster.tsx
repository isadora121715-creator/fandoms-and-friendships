import { Image } from "expo-image";
import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { fonts } from "@/lib/catalog";
import { radius } from "@/lib/theme";

type PosterProps = {
  name: string;
  coverUrl: string | null;
  /** The title's own colour, used as the ground while there is no cover. */
  hue: number;
  width: number;
  corner?: number;
};

/** A cover at the poster ratio (2:3). A title without one shows its name on its own colour. */
export function Poster({ name, coverUrl, hue, width, corner = radius.card }: PosterProps) {
  return (
    <View
      style={{ width, aspectRatio: 2 / 3, borderRadius: corner, backgroundColor: `hsl(${hue}, 32%, 20%)` }}
      className="overflow-hidden border-hairline border-foreground/10"
    >
      {coverUrl ? (
        <Image
          source={{ uri: coverUrl }}
          style={{ flex: 1 }}
          contentFit="cover"
          transition={200}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <View className="flex-1 justify-end p-stack">
          <Text
            style={{ fontFamily: fonts.bold, fontSize: Math.max(13, width / 8), lineHeight: Math.max(16, width / 6.4) }}
            className="text-foreground"
            numberOfLines={4}
          >
            {name}
          </Text>
        </View>
      )}
    </View>
  );
}

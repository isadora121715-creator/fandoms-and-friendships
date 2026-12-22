import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams } from "expo-router";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Poster } from "@/components/app/Poster";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { ZoomTarget } from "@/components/ui/ZoomLink";
import { getTitle } from "@/lib/api.gen";
import { fonts, kindLabel } from "@/lib/catalog";
import { readable } from "@/lib/layout";
import { radius, space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/useLoad";

export default function TitleScreen() {
  const params = useLocalSearchParams<{ id: string; name?: string; hue?: string; cover?: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { width: screen } = useWindowDimensions();
  const { data, error, reload } = useLoad(`title|${params.id}`, () => getTitle({ id: params.id }));

  // What the catalog already showed arrives with the tap, so the cover and the name are there at once.
  const name = data?.name ?? params.name ?? "";
  const coverUrl = data ? data.coverUrl : params.cover || null;
  const hue = data?.hue ?? (Number(params.hue) || 270);
  const posterWidth = Math.min(220, Math.round(screen * 0.52));

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{ paddingBottom: insets.bottom + space.group }}
    >
      <ZoomTarget>
        <View style={{ paddingTop: insets.top + 64, paddingBottom: space.group }} className="items-center">
          {coverUrl ? (
            <Image source={{ uri: coverUrl }} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={40} />
          ) : (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: `hsl(${hue}, 32%, 16%)` }]} />
          )}
          <LinearGradient
            colors={[`${colors.background}66`, `${colors.background}b3`, colors.background]}
            locations={[0, 0.55, 1]}
            style={StyleSheet.absoluteFill}
          />
          <Poster name={name} coverUrl={coverUrl} hue={hue} width={posterWidth} corner={radius.hero} />
        </View>
      </ZoomTarget>

      <View style={readable} className="px-margin">
        <Text
          accessibilityRole="header"
          style={{ fontFamily: fonts.heavy, fontSize: 28, lineHeight: 34, letterSpacing: -0.5 }}
          className="text-foreground"
        >
          {name}
        </Text>

        {data ? (
          <>
            <Text className="mt-stack text-[15px] leading-[20px] text-muted-foreground">
              {data.year ? `${kindLabel(data.kind)} de ${data.year}` : kindLabel(data.kind)}
            </Text>
            {data.genres.length > 0 ? (
              <Text className="mt-inline text-[15px] leading-[20px] text-primary">{data.genres.join(", ")}</Text>
            ) : null}
            {data.synopsis ? (
              <Text className="mt-group text-[17px] leading-[24px] text-foreground">{data.synopsis}</Text>
            ) : null}
            {data.info ? (
              <Text className="mt-group text-[15px] leading-[20px] text-muted-foreground">{data.info}</Text>
            ) : null}
          </>
        ) : error ? (
          <View className="mt-group items-start gap-inset">
            <Text className="text-[17px] leading-[22px] text-muted-foreground">
              Não foi possível carregar os detalhes deste título.
            </Text>
            <Button onPress={reload}>Tentar de novo</Button>
          </View>
        ) : (
          <View className="mt-item gap-stack" accessibilityLabel="Carregando os detalhes">
            <View className="h-[16px] w-2/5 rounded-control bg-muted" />
            <View className="mt-group h-[16px] rounded-control bg-muted" />
            <View className="h-[16px] rounded-control bg-muted" />
            <View className="h-[16px] w-3/4 rounded-control bg-muted" />
          </View>
        )}
      </View>
    </ScrollView>
  );
}

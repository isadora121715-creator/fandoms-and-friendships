import { useEffect, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, RefreshControl, View } from "react-native";

import { Poster } from "@/components/app/Poster";
import { SegmentedControl } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { ZoomLink } from "@/components/ui/ZoomLink";
import { listTitles, type ListTitlesOutput } from "@/lib/api.gen";
import { fonts, type Kind, kindOptions } from "@/lib/catalog";
import { useColumns } from "@/lib/layout";
import { useTabScreenPadding } from "@/lib/tab-screen";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/useLoad";

type Title = ListTitlesOutput["titles"][number];

function useDebounced<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

export default function CatalogScreen() {
  const colors = useThemeColors();
  const padding = useTabScreenPadding();
  const [kind, setKind] = useState<Kind>("serie");
  const [text, setText] = useState("");
  const q = useDebounced(text.trim(), 250);
  const { columns, width } = useColumns(104);

  const { data, error, loading, reload } = useLoad(`${kind}|${q}`, async () => ({
    kind,
    titles: (await listTitles(q ? { kind, q } : { kind })).titles,
  }));
  // The last answer stays on screen while a search narrows it, but never under another kind's name.
  const titles = data && data.kind === kind ? data.titles : undefined;

  const empty = !titles ? (
    error ? (
      <View className="items-center gap-inset pt-pause">
        <Text className="text-center text-[17px] leading-[22px] text-muted-foreground">
          Não foi possível carregar o catálogo.
        </Text>
        <Button onPress={reload}>Tentar de novo</Button>
      </View>
    ) : (
      <View className="flex-row flex-wrap gap-item" accessibilityLabel="Carregando o catálogo">
        {Array.from({ length: columns * 4 }, (_, i) => (
          <View key={i} style={{ width, aspectRatio: 2 / 3 }} className="rounded-card bg-muted" />
        ))}
      </View>
    )
  ) : (
    <View className="items-center gap-inset pt-pause">
      <Text className="text-center text-[17px] leading-[22px] text-muted-foreground">
        Nenhum título com “{q}” aqui.
      </Text>
      <Button onPress={() => setText("")}>Limpar busca</Button>
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList<Title>
        key={columns}
        data={titles ?? []}
        keyExtractor={(item) => item.id}
        numColumns={columns}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        columnWrapperStyle={columns > 1 ? { gap: space.item } : undefined}
        contentContainerStyle={{
          paddingHorizontal: space.margin,
          ...padding,
          rowGap: space.inset,
        }}
        refreshControl={
          <RefreshControl refreshing={loading && !!titles} onRefresh={reload} tintColor={colors.mutedForeground} />
        }
        ListHeaderComponent={
          <View className="gap-item pb-stack">
            <Text
              accessibilityRole="header"
              style={{ fontFamily: fonts.heavy, fontSize: 34, lineHeight: 40, letterSpacing: -0.5 }}
              className="text-foreground"
            >
              Catálogo
            </Text>
            <Input
              value={text}
              onChangeText={setText}
              placeholder="Buscar no catálogo"
              accessibilityLabel="Buscar no catálogo"
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="none"
              clearButtonMode="while-editing"
            />
            <SegmentedControl options={kindOptions} value={kind} onChange={setKind} />
          </View>
        }
        ListEmptyComponent={empty}
        renderItem={({ item }) => (
          <ZoomLink
            href={{
              pathname: "/titulo/[id]",
              params: { id: item.id, name: item.name, hue: String(item.hue), cover: item.coverUrl ?? "" },
            }}
            accessibilityLabel={item.name}
            style={{ width }}
          >
            <Poster name={item.name} coverUrl={item.coverUrl} hue={item.hue} width={width} />
            <Text className="mt-stack text-[13px] leading-[17px] text-foreground" numberOfLines={2}>
              {item.name}
            </Text>
          </ZoomLink>
        )}
      />
    </KeyboardAvoidingView>
  );
}

import { Stack } from "expo-router";
import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadFailed, RowsSkeleton } from "@/components/app/LoadFailed";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { listBlockedUsers, type ListBlockedUsersOutput, unblockUser } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/useLoad";

type Person = ListBlockedUsersOutput["users"][number];

export default function BlockedScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { data, error, reload, setData } = useLoad("blocked", async () => (await listBlockedUsers()).users);

  async function unblock(person: Person) {
    setData((users) => users.filter((u) => u.id !== person.id));
    try {
      await unblockUser({ userId: person.id });
      toast.show({ message: `${person.displayName} desbloqueado` });
    } catch {
      reload();
      toast.show({ message: "Não foi possível desbloquear" });
    }
  }

  return (
    <FlatList<Person>
      data={data ?? []}
      keyExtractor={(item) => item.id}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        ...readable,
        paddingHorizontal: space.margin,
        paddingTop: space.inset,
        paddingBottom: insets.bottom + space.group,
        gap: space.item,
      }}
      ListHeaderComponent={
        <Stack.Screen
          options={{
            headerShown: true,
            title: "Pessoas bloqueadas",
            headerBackButtonDisplayMode: "minimal",
            headerShadowVisible: false,
            headerStyle: { backgroundColor: colors.background },
          }}
        />
      }
      ListEmptyComponent={
        data ? (
          <Text className="text-[17px] leading-[24px] text-muted-foreground">
            Você não bloqueou ninguém. Para bloquear, abra o menu de uma publicação no feed.
          </Text>
        ) : error ? (
          <LoadFailed message="Não foi possível carregar seus bloqueios." onRetry={reload} />
        ) : (
          <RowsSkeleton rows={3} label="Carregando seus bloqueios" />
        )
      }
      renderItem={({ item }) => (
        <View className="flex-row items-center gap-item rounded-card bg-card p-inset">
          <View className="flex-1">
            <Text className="text-[17px] font-semibold leading-[22px] text-foreground" numberOfLines={1}>
              {item.displayName}
            </Text>
            <Text className="text-[15px] leading-[20px] text-muted-foreground" numberOfLines={1}>
              @{item.username}
            </Text>
          </View>
          <Button variant="tinted" onPress={() => unblock(item)}>
            Desbloquear
          </Button>
        </View>
      )}
    />
  );
}

import { Stack } from "expo-router";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";

const sections: { title: string; body: string }[] = [
  {
    title: "O que guardamos",
    body: "Seu e-mail e sua senha (protegida) para entrar. Seu perfil: nome, nome de usuário, biografia e gêneros favoritos. O que você registra: títulos na biblioteca, status, notas, favoritos, publicações, curtidas e quem você segue.",
  },
  {
    title: "Para que usamos",
    body: "Para mostrar sua biblioteca e seu feed, no app e no site, e para que outras pessoas com conta vejam seu perfil e suas publicações. Não vendemos seus dados e não usamos anúncios nem rastreamento de publicidade.",
  },
  {
    title: "Denúncias e bloqueios",
    body: "Quando você denuncia uma publicação, guardamos a denúncia e o motivo para análise. Quando você bloqueia alguém, guardamos o bloqueio para esconder as publicações dessa pessoa de você.",
  },
  {
    title: "Excluir sua conta",
    body: "Em Perfil, toque em Excluir conta. Sua conta, seu perfil, sua biblioteca e suas publicações são apagados de vez.",
  },
];

export default function PrivacyScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        ...readable,
        paddingHorizontal: space.margin,
        paddingTop: space.inset,
        paddingBottom: insets.bottom + space.group,
        gap: space.group,
      }}
    >
      <Stack.Screen
        options={{
          headerShown: true,
          title: "Privacidade",
          headerBackButtonDisplayMode: "minimal",
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.background },
        }}
      />
      {sections.map((section) => (
        <View key={section.title} className="gap-stack">
          <Text accessibilityRole="header" className="text-[20px] font-bold leading-[25px] text-foreground">
            {section.title}
          </Text>
          <Text className="text-[17px] leading-[24px] text-muted-foreground">{section.body}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

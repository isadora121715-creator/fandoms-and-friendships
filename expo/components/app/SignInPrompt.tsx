import { router } from "expo-router";
import { View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";

/** What a signed-out person sees where an account is needed. */
export function SignInPrompt({ message }: { message: string }) {
  return (
    <View className="items-start gap-inset pt-item">
      <Text className="text-[17px] leading-[24px] text-muted-foreground">{message}</Text>
      <Button onPress={() => router.push("/entrar")}>Entrar ou criar conta</Button>
    </View>
  );
}

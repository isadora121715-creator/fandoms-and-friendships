import { router, Stack } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GoogleButton } from "@/components/app/GoogleButton";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { lovable, NativeSignInError } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { readable } from "@/lib/layout";
import { signIn } from "@/lib/supabase-auth";
import { space, useThemeColors } from "@/lib/theme";

function leave() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

export default function SignInScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<"entrar" | "criar">("entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);

  const ready = email.trim().length > 3 && password.length >= 6;

  async function submit() {
    if (!ready || busy) return;
    setBusy(true);
    setProblem(null);
    try {
      if (mode === "entrar") {
        await signIn(email.trim(), password);
        leave();
      } else {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
        if (error) throw error;
        // With e-mail confirmation on, the account exists but nobody is signed in yet.
        if (data.session) leave();
        else setConfirm(true);
      }
    } catch {
      setProblem(
        mode === "entrar"
          ? "Não foi possível entrar. Confira o e-mail e a senha."
          : "Não foi possível criar a conta. Confira o e-mail e use uma senha com pelo menos 6 caracteres.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    const result = await lovable.auth.signInWithOAuth("google");
    setBusy(false);
    if (result.error) {
      if (result.error instanceof NativeSignInError && result.error.code === "cancelled") return;
      setProblem("Não foi possível entrar com o Google. Tente de novo.");
      return;
    }
    if (!result.redirected) leave();
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: mode === "entrar" ? "Entrar" : "Criar conta",
          headerBackButtonDisplayMode: "minimal",
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.background },
        }}
      />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          ...readable,
          paddingHorizontal: space.margin,
          paddingTop: space.inset,
          paddingBottom: insets.bottom + space.group,
          gap: space.item,
        }}
      >
        {confirm ? (
          <View className="gap-inset">
            <Text className="text-[17px] leading-[24px] text-foreground">
              Enviamos um link para {email.trim()}. Abra o e-mail para confirmar a conta e depois entre aqui.
            </Text>
            <Button
              onPress={() => {
                setConfirm(false);
                setMode("entrar");
              }}
            >
              Já confirmei, entrar
            </Button>
          </View>
        ) : (
          <>
            <Text className="pb-stack text-[17px] leading-[24px] text-muted-foreground">
              A mesma conta do site: sua biblioteca, suas publicações e quem você segue.
            </Text>
            <GoogleButton onPress={google} disabled={busy} />
            <Text className="py-stack text-center text-[13px] text-muted-foreground">ou com e-mail</Text>
            <Input
              value={email}
              onChangeText={setEmail}
              placeholder="E-mail"
              accessibilityLabel="E-mail"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
            />
            <Input
              value={password}
              onChangeText={setPassword}
              placeholder="Senha"
              accessibilityLabel="Senha"
              secureTextEntry
              autoCapitalize="none"
              autoComplete={mode === "entrar" ? "current-password" : "new-password"}
              textContentType={mode === "entrar" ? "password" : "newPassword"}
              onSubmitEditing={submit}
              returnKeyType="go"
            />
            {problem ? (
              <Text accessibilityRole="alert" className="text-[15px] leading-[20px] text-destructive">
                {problem}
              </Text>
            ) : null}
            <Button onPress={submit} disabled={!ready || busy} className={!ready || busy ? "opacity-50" : undefined}>
              {busy ? "Um momento…" : mode === "entrar" ? "Entrar" : "Criar conta"}
            </Button>
            <Button
              variant="ghost"
              onPress={() => {
                setProblem(null);
                setMode(mode === "entrar" ? "criar" : "entrar");
              }}
            >
              {mode === "entrar" ? "Ainda não tenho conta" : "Já tenho conta"}
            </Button>
            <Button variant="ghost" onPress={() => router.push("/privacidade")}>
              Política de privacidade
            </Button>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

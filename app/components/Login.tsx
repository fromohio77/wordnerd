import { useState } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";

const redirectTo = Platform.OS === "web" && typeof window !== "undefined" ? window.location.origin : undefined;
import { configured, supabase } from "@/lib/supabase";
import { useColors } from "@/lib/theme";
import { Icon } from "./Icon";
import { Button, Input, T } from "./ui";

/** Email sign-in with a 6-digit code: same flow on iOS and web, no deep links needed. */
export function Login() {
  const c = useColors();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const send = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email)) return setMsg("이메일 주소를 확인해 주세요.");
    setBusy(true); setMsg("");
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true, emailRedirectTo: redirectTo, data: name.trim() ? { name: name.trim() } : undefined } });
    setBusy(false);
    if (error) return setMsg("코드를 보내지 못했어요. 잠시 후 다시 해주세요.");
    setStep("code");
  };
  const verify = async () => {
    setBusy(true); setMsg("");
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: "email" });
    if (!error && name.trim()) await supabase.auth.updateUser({ data: { name: name.trim() } });
    setBusy(false);
    if (error) setMsg("코드가 맞지 않거나 만료됐어요.");
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: c.bg, alignItems: "center", justifyContent: "center", padding: 20 }}>
      <View style={{ width: "100%", maxWidth: 420, backgroundColor: c.shell, borderRadius: 32, padding: 28, gap: 14 }}>
        <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: c.violet, alignItems: "center", justifyContent: "center" }}>
          <Icon name="book" color={c.onViolet} size={24} />
        </View>
        <T w="bold" size={28} style={{ letterSpacing: -0.6, lineHeight: 34 }}>wordnerd</T>
        <T color={c.mute}>배운 영어 표현을 모으고, 뜻·예문을 채우고, 간격 반복으로 복습해요.</T>
        {!configured && <T size={13} color={c.pinkD}>EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY가 설정되지 않았어요. app/.env.example을 참고하세요.</T>}
        {step === "email" ? (
          <>
            <Input value={name} onChangeText={setName} placeholder="이름 (선택)" autoComplete="name" />
            <Input value={email} onChangeText={setEmail} placeholder="이메일" keyboardType="email-address" autoCapitalize="none" autoComplete="email" onSubmitEditing={send} />
            <Button label="로그인 코드 받기" kind="primary" onPress={send} loading={busy} />
          </>
        ) : (
          <>
            <T size={14}>{email}로 메일을 보냈어요.{"\n"}메일의 로그인 링크를 누르거나, 메일에 코드가 있으면 아래에 입력하세요.</T>
            <Input value={code} onChangeText={setCode} placeholder="123456" keyboardType="number-pad" autoComplete="one-time-code" maxLength={8} onSubmitEditing={verify} />
            <Button label="로그인" kind="primary" onPress={verify} loading={busy} />
            <Button label="이메일 다시 입력" kind="ghost" onPress={() => { setStep("email"); setCode(""); }} />
          </>
        )}
        {!!msg && <T size={13} color={c.pinkD}>{msg}</T>}
      </View>
    </KeyboardAvoidingView>
  );
}

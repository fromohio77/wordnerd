import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, useWindowDimensions, View } from "react-native";
import { configured, supabase } from "@/lib/supabase";
import { radius, useColors } from "@/lib/theme";
import { BubblesArt } from "./Illustration";
import { Button, Input, T } from "./ui";

const redirectTo = Platform.OS === "web" && typeof window !== "undefined" ? window.location.origin : undefined;

/** Sign in with an email link (web) or a one-time code (iOS, once custom SMTP sends codes). */
export function Login() {
  const c = useColors();
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const send = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email)) return setMsg("이메일 주소를 확인해 주세요.");
    setBusy(true); setMsg("");
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: true, emailRedirectTo: redirectTo, data: name.trim() ? { name: name.trim() } : undefined },
    });
    setBusy(false);
    if (error) return setMsg("메일을 보내지 못했어요. 잠시 후 다시 해주세요.");
    setStep("code");
  };
  const verify = async () => {
    setBusy(true); setMsg("");
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: "email" });
    if (!error && name.trim()) await supabase.auth.updateUser({ data: { name: name.trim() } });
    setBusy(false);
    if (error) setMsg("코드가 맞지 않거나 만료됐어요.");
  };

  const label = (t: string) => <T w="semibold" size={14} style={{ marginBottom: 6 }}>{t}</T>;

  const form = (
    <View style={{ width: "100%", maxWidth: 400, gap: 16 }}>
      <View style={{ gap: 6, marginBottom: 6 }}>
        <T w="bold" size={30} style={{ letterSpacing: -0.6, lineHeight: 38 }}>{step === "email" ? "로그인" : "메일을 확인하세요"}</T>
        <T color={c.mute} size={15}>
          {step === "email" ? "처음이면 자동으로 가입돼요. 비밀번호는 필요 없어요." : `${email}로 로그인 메일을 보냈어요.`}
        </T>
      </View>
      {!configured && <T size={13} color={c.pinkD}>EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY가 설정되지 않았어요. app/.env.example을 참고하세요.</T>}
      {step === "email" ? (
        <>
          <View>{label("이름")}<Input value={name} onChangeText={setName} placeholder="Theo" autoComplete="name" /></View>
          <View>{label("이메일")}<Input value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" onSubmitEditing={send} /></View>
          <Button label="로그인 메일 받기" kind="primary" onPress={send} loading={busy} style={{ minHeight: 52, marginTop: 4 }} />
        </>
      ) : (
        <>
          <View style={{ backgroundColor: c.lav, borderRadius: radius.control, padding: 14 }}>
            <T size={14}>메일의 <T w="semibold" size={14} color={c.violet}>로그인 링크</T>를 누르면 바로 들어와요. 메일에 코드가 있으면 아래에 입력해도 돼요.</T>
          </View>
          <View>{label("코드")}<Input value={code} onChangeText={setCode} placeholder="123456" keyboardType="number-pad" autoComplete="one-time-code" maxLength={8} onSubmitEditing={verify} /></View>
          <Button label="로그인" kind="primary" onPress={verify} loading={busy} style={{ minHeight: 52 }} />
          <T size={14} color={c.mute} style={{ textAlign: "center" }}>
            메일이 안 왔나요? <T size={14} w="semibold" color={c.violet} onPress={() => { setStep("email"); setCode(""); }}>다시 보내기</T>
          </T>
        </>
      )}
      {!!msg && <T size={13} color={c.pinkD}>{msg}</T>}
    </View>
  );

  const art = (
    <View style={{ backgroundColor: c.navy, flex: wide ? 1 : undefined, paddingHorizontal: 36, paddingTop: wide ? 56 : 36, paddingBottom: wide ? 56 : 28, justifyContent: "space-between", gap: 24,
      borderBottomLeftRadius: wide ? 0 : 28, borderBottomRightRadius: wide ? 0 : 28 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: c.pinkD, alignItems: "center", justifyContent: "center" }}>
          <T w="bold" color="#fff" size={16}>w</T>
        </View>
        <T w="bold" color="#fff" size={20}>wordnerd</T>
      </View>
      <View style={{ alignItems: "center" }}><BubblesArt width={wide ? 420 : Math.min(320, width - 72)} /></View>
      <View style={{ gap: 8 }}>
        <T w="bold" color="#fff" size={wide ? 32 : 24} style={{ lineHeight: wide ? 40 : 30, letterSpacing: -0.5 }}>
          들은 표현을 모으고,{"\n"}<T w="bold" size={wide ? 32 : 24} color={c.pinkD}>진짜 내 말</T>로 만들기
        </T>
        <T color="rgba(255,255,255,0.7)" size={15}>뜻·예문은 자동으로, 복습은 알아서 챙겨드려요.</T>
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: c.shell }}>
      {wide ? (
        <View style={{ flex: 1, flexDirection: "row" }}>
          {art}
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 40 }}>{form}</View>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          {art}
          <View style={{ padding: 24, alignItems: "center" }}>{form}</View>
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}

// app/auth/login.tsx
import { useRouter } from "expo-router";
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Image,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import i18n from "../../i18n";
import { auth, db } from "../../lib/firebase";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 450, useNativeDriver: true }).start();
  }, []);

  async function onLogin() {
    try {
      setLoading(true);
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (!cred.user.emailVerified) {
        router.replace({ pathname: "/auth/verify", params: { email } });
        return;
      }
      const snap = await getDoc(doc(db, "users", cred.user.uid));
      if (!snap.exists()) router.replace("/auth/register" as any);
      else router.replace("/tabs/home" as any);
    } catch (e: any) {
      // friendly inline error
      alert(e.message || i18n.t('login_failed'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: "#f6f2ea" }}>
      <Animated.View style={[styles.container, { opacity: fade }]}>
        <View style={styles.card}>
          <Image source={require('../../assets/images/icon.png')} style={styles.logo} />
          <Text style={styles.title}>{i18n.t('welcome_back')}</Text>
          <Text style={styles.subtitle}>{i18n.t('login_subtitle')}</Text>

          <Text style={styles.label}>{i18n.t('email')}</Text>
          <TextInput value={email} onChangeText={setEmail} placeholder={i18n.t('enter_email')} keyboardType="email-address" autoCapitalize="none" style={styles.input} />

          <Text style={styles.label}>{i18n.t('password')}</Text>
          <View>
            <TextInput value={password} onChangeText={setPassword} placeholder={i18n.t('enter_password')} secureTextEntry={!showPassword} style={styles.input} />
            <TouchableOpacity onPress={() => setShowPassword((s) => !s)} style={styles.eye}>
              <Text style={{ color: "#888" }}>{showPassword ? i18n.t('hide') : i18n.t('show')}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity onPress={() => router.push("/auth/forgotpassword")} style={{ alignSelf: "flex-end", marginTop: 8 }}>
            <Text style={{ color: "#c6862c" }}>{i18n.t('forgot_password')}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onLogin} activeOpacity={0.9} style={styles.primary}>
            <Text style={{ color: "#fff", fontWeight: "700" }}>{loading ? i18n.t('logging_in') : i18n.t('login')}</Text>
          </TouchableOpacity>

          <View style={{ flexDirection: "row", justifyContent: "center", marginTop: 12 }}>
            <Text style={{ color: "#666" }}>{i18n.t('dont_have_account')}</Text>
            <Text style={{ color: "#c6862c", fontWeight: "700" }} onPress={() => router.push("/auth/register")}>{i18n.t('register')}</Text>
          </View>

          {/* Google button placeholder — remove or wire real provider later */}
          <TouchableOpacity onPress={() => alert(i18n.t('google_signin_config'))} style={styles.google}>
            <Text style={{ fontWeight: "600" }}>{i18n.t('sign_in_with_google')}</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", padding: 20 },
  card: { width: "100%", maxWidth: 420, backgroundColor: "#fbf8f3", padding: 22, borderRadius: 14, alignItems: "stretch", elevation: 2 },
  logo: { width: 64, height: 64, alignSelf: "center", marginBottom: 8, borderRadius: 12 },
  title: { fontSize: 20, fontWeight: "700", textAlign: "center" },
  subtitle: { textAlign: "center", color: "#666", marginBottom: 14 },
  label: { marginTop: 8, marginBottom: 6, color: "#333", fontWeight: "600" },
  input: { backgroundColor: "#fff", padding: 12, borderRadius: 10, borderWidth: 1, borderColor: "#eee" },
  eye: { position: "absolute", right: 12, top: 14 },
  primary: { backgroundColor: "#2f5a36", padding: 14, borderRadius: 10, alignItems: "center", marginTop: 16 },
  google: { marginTop: 12, alignItems: "center", padding: 12, borderRadius: 10, borderWidth: 1, borderColor: "#e6e6e6" },
});


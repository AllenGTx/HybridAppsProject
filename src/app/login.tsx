import { MaterialIcons } from "@expo/vector-icons";
import { Link, router } from "expo-router";
import { FirebaseError } from "firebase/app";
import { reload, signInWithEmailAndPassword } from "firebase/auth";
import { useEffect, useState } from "react";
import {
  Alert,
  Animated,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { AuthHeader } from "../components/auth/AuthHeader";
import { auth } from "../data/firebaseconfig";

const googleIcon = require("../../assets/google_icon.png");

export default function LoginScreen() {
  const [emailOrName, setEmailOrName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{
    emailOrName?: string;
    password?: string;
  }>({});
  const [emailErrorAnimationKey, setEmailErrorAnimationKey] = useState(0);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [emailShake] = useState(() => new Animated.Value(0));
  const [emailErrorOpacity] = useState(() => new Animated.Value(0));
  const [emailErrorTranslateY] = useState(() => new Animated.Value(-6));

  useEffect(() => {
    if (!errors.emailOrName) {
      emailErrorOpacity.setValue(0);
      emailErrorTranslateY.setValue(-6);
      return;
    }

    emailShake.setValue(0);
    emailErrorOpacity.setValue(0);
    emailErrorTranslateY.setValue(-6);

    const animation = Animated.parallel([
      Animated.sequence([
        Animated.timing(emailShake, {
          toValue: -8,
          duration: 45,
          useNativeDriver: true,
        }),
        Animated.timing(emailShake, {
          toValue: 8,
          duration: 45,
          useNativeDriver: true,
        }),
        Animated.timing(emailShake, {
          toValue: -6,
          duration: 45,
          useNativeDriver: true,
        }),
        Animated.timing(emailShake, {
          toValue: 6,
          duration: 45,
          useNativeDriver: true,
        }),
        Animated.timing(emailShake, {
          toValue: 0,
          duration: 45,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(emailErrorOpacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(emailErrorTranslateY, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
      ]),
    ]);

    animation.start();
    return () => animation.stop();
  }, [
    emailErrorOpacity,
    emailErrorTranslateY,
    emailShake,
    emailErrorAnimationKey,
    errors.emailOrName,
  ]);

  const validate = () => {
    const newErrors: { emailOrName?: string; password?: string } = {};
    const trimmed = emailOrName.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!trimmed) {
      newErrors.emailOrName = "Email is required";
    } else if (!emailRegex.test(trimmed)) {
      newErrors.emailOrName = "Enter a valid email address";
    }

    if (!password) {
      newErrors.password = "Password is required";
    }

    if (newErrors.emailOrName) {
      setEmailErrorAnimationKey((key) => key + 1);
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleForgotPassword = () => {
    const trimmed = emailOrName.trim();
    if (!trimmed) {
      setErrors((prev) => ({
        ...prev,
        emailOrName: "Please enter your name or email first to reset password",
      }));
      return;
    }

    if (trimmed.includes("@")) {
      const gmailRegex = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;
      if (!gmailRegex.test(trimmed)) {
        setErrors((prev) => ({
          ...prev,
          emailOrName: "Email must end with @gmail.com",
        }));
        return;
      }
    } else if (trimmed.length < 3) {
      setErrors((prev) => ({
        ...prev,
        emailOrName: "Name must be at least 3 characters",
      }));
      return;
    }

    setShowForgotModal(true);
  };

  const handleLogin = async () => {
    if (!validate()) return;
    setIsLoading(true);

    try {
      const credential = await signInWithEmailAndPassword(
        auth,
        emailOrName.trim(),
        password,
      );
      await reload(credential.user);
      if (!credential.user.emailVerified) {
        router.replace({
          pathname: "/verify-email",
          params: { email: credential.user.email ?? emailOrName.trim() },
        });
        return;
      }
      router.replace("/home");
    } catch (error) {
      setEmailErrorAnimationKey((key) => key + 1);
      if (error instanceof FirebaseError) {
        switch (error.code) {
          case "auth/invalid-credential":
          case "auth/user-not-found":
          case "auth/wrong-password":
            setErrors({ emailOrName: "Email or password is incorrect" });
            break;
          case "auth/network-request-failed":
            setErrors({
              emailOrName: "Check your internet connection and try again",
            });
            break;
          case "auth/too-many-requests":
            setErrors({
              emailOrName: "Too many attempts. Please try again later",
            });
            break;
          default:
            setErrors({ emailOrName: error.message });
        }
      } else {
        setErrors({ emailOrName: "Unable to log in. Please try again" });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    Alert.alert("Not available", "Google sign-in is not configured yet.");
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <AuthHeader
            title={"Login to your\naccount"}
            subtitle={"Welcome back to your\ndaily wellness journey!"}
          />

          <View style={styles.formContainer}>
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Email</Text>
              <Animated.View
                style={{ transform: [{ translateX: emailShake }] }}
              >
                <TextInput
                  style={[
                    styles.input,
                    errors.emailOrName ? styles.inputError : null,
                  ]}
                  placeholder="you@example.com"
                  placeholderTextColor="#C7C7CC"
                  value={emailOrName}
                  onChangeText={(text) => {
                    setEmailOrName(text);
                    if (errors.emailOrName) {
                      setErrors((prev) => ({
                        ...prev,
                        emailOrName: undefined,
                      }));
                    }
                  }}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </Animated.View>
              {errors.emailOrName && (
                <Animated.View
                  style={{
                    opacity: emailErrorOpacity,
                    transform: [{ translateY: emailErrorTranslateY }],
                  }}
                >
                  <Text style={styles.errorText}>{errors.emailOrName}</Text>
                </Animated.View>
              )}
            </View>

            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>Password</Text>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={handleForgotPassword}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={styles.forgotText}>Forgot?</Text>
                </TouchableOpacity>
              </View>
              <View
                style={[
                  styles.passwordInputContainer,
                  errors.password ? styles.inputError : null,
                ]}
              >
                <TextInput
                  style={styles.passwordInput}
                  placeholder="••••••••••••••••"
                  placeholderTextColor="#C7C7CC"
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={(text) => {
                    setPassword(text);
                    if (errors.password) {
                      setErrors((prev) => ({ ...prev, password: undefined }));
                    }
                  }}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  activeOpacity={0.7}
                  style={styles.eyeIconBtn}
                >
                  <MaterialIcons
                    name={showPassword ? "visibility" : "visibility-off"}
                    size={20}
                    color="#9CA3AF"
                  />
                </TouchableOpacity>
              </View>
              {errors.password && (
                <Text style={styles.errorText}>{errors.password}</Text>
              )}
            </View>

            <TouchableOpacity
              style={styles.submitButton}
              activeOpacity={0.85}
              disabled={isLoading}
              onPress={handleLogin}
            >
              <Text style={styles.submitButtonText}>
                {isLoading ? "Logging in..." : "Log in"}
              </Text>
            </TouchableOpacity>

            <Text style={styles.orText}>Or use</Text>

            <TouchableOpacity
              style={styles.googleButton}
              activeOpacity={0.85}
              onPress={handleGoogleLogin}
            >
              <View style={styles.googleIconWrap}>
                <Image
                  source={googleIcon}
                  style={styles.googleIconImage}
                  resizeMode="contain"
                />
              </View>
              <Text style={styles.googleButtonText}>Google</Text>
            </TouchableOpacity>

            <View style={styles.footer}>
              <Text style={styles.footerText}>
                Don&apos;t have an account?{" "}
              </Text>
              <Link href="/register" asChild>
                <TouchableOpacity activeOpacity={0.7}>
                  <Text style={styles.footerLink}>Sign up</Text>
                </TouchableOpacity>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={showForgotModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowForgotModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconBox}>
              <MaterialIcons name="mark-email-read" size={32} color="#006a43" />
            </View>
            <Text style={styles.modalTitle}>Reset Password</Text>
            <Text style={styles.modalDesc}>
              A password reset link has been sent to your email.
            </Text>
            <TouchableOpacity
              style={styles.modalButton}
              activeOpacity={0.85}
              onPress={() => setShowForgotModal(false)}
            >
              <Text style={styles.modalButtonText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 32,
  },
  formContainer: {
    flex: 1,
    width: "100%",
    paddingHorizontal: 32,
    paddingTop: 22,
  },
  fieldGroup: {
    marginBottom: 22,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: "#6E747C",
    marginBottom: 8,
  },
  forgotText: {
    fontSize: 12,
    color: "#B0B5BC",
    fontWeight: "600",
    marginBottom: 8,
  },
  input: {
    height: 42,
    borderBottomWidth: 1,
    borderBottomColor: "#ECEEF0",
    fontSize: 15,
    color: "#2C333A",
    paddingVertical: 8,
  },
  passwordInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    height: 42,
    borderBottomWidth: 1,
    borderBottomColor: "#ECEEF0",
  },
  passwordInput: {
    flex: 1,
    fontSize: 15,
    color: "#2C333A",
    paddingVertical: 8,
  },
  eyeIconBtn: {
    paddingLeft: 8,
    paddingRight: 4,
    justifyContent: "center",
    alignItems: "center",
  },
  inputError: {
    borderBottomColor: "#EF4444",
  },
  errorText: {
    fontSize: 11,
    color: "#EF4444",
    marginTop: 4,
    fontWeight: "500",
  },
  submitButton: {
    height: 52,
    borderRadius: 26,
    backgroundColor: "#E59572",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 10,
    shadowColor: "#E59572",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  submitButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },
  orText: {
    textAlign: "center",
    color: "#B0B5BC",
    fontSize: 12,
    fontWeight: "500",
    marginVertical: 18,
  },
  googleButton: {
    height: 48,
    borderRadius: 24,
    backgroundColor: "#B5ADC2",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  googleIconWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  googleIconImage: {
    width: 22,
    height: 22,
  },
  googleButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 32,
  },
  footerText: {
    fontSize: 12,
    color: "#A6ACB4",
  },
  footerLink: {
    fontSize: 12,
    color: "#8D949E",
    fontWeight: "600",
    textDecorationLine: "underline",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(19, 30, 26, 0.55)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  modalCard: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  modalIconBox: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#E4F7ED",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#131E1A",
    marginBottom: 8,
  },
  modalDesc: {
    fontSize: 14,
    color: "#5B636E",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 22,
  },
  modalButton: {
    width: "100%",
    height: 46,
    backgroundColor: "#006A43",
    borderRadius: 23,
    justifyContent: "center",
    alignItems: "center",
  },
  modalButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },
});

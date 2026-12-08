import { MaterialIcons } from "@expo/vector-icons";
import { FirebaseError } from "firebase/app";
import {
  applyActionCode,
  checkActionCode,
  reload,
  sendEmailVerification,
} from "firebase/auth";
import { Link, router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  AppState,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { auth } from "../data/firebaseconfig";
import { emailVerificationActionSettings } from "../data/emailVerification";

type VerificationStatus = "checking" | "sending" | "sent" | "verified" | "error";

export default function VerifyEmailScreen() {
  const { email, mode, oobCode, send, linkError } =
    useLocalSearchParams<{
      email?: string;
      mode?: string;
      oobCode?: string;
      send?: string;
      linkError?: string;
    }>();
  const emailAddress = typeof email === "string" ? email : "";
  const [status, setStatus] = useState<VerificationStatus>(
    linkError === "invalid"
      ? "error"
      : oobCode
        ? "checking"
        : send === "1"
          ? "sending"
          : "sent",
  );
  const [message, setMessage] = useState(
    linkError === "invalid"
      ? "This verification link is invalid. Request a new one."
      : "",
  );
  const [isResending, setIsResending] = useState(false);
  const [checkScale] = useState(() => new Animated.Value(0.5));
  const handledCode = useRef<string | null>(null);
  const homeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const navigateHome = useCallback(() => {
    setStatus("verified");
    if (homeTimer.current) clearTimeout(homeTimer.current);
    homeTimer.current = setTimeout(() => router.replace("/home"), 700);
  }, []);

  const refreshVerification = useCallback(async () => {
    await auth.authStateReady();
    const user = auth.currentUser;
    if (!user) return false;

    await reload(user);
    if (user.emailVerified) {
      navigateHome();
      return true;
    }
    return false;
  }, [navigateHome]);

  const resendVerification = useCallback(async () => {
    setIsResending(true);
    setMessage("");

    try {
      await auth.authStateReady();
      const user = auth.currentUser;
      if (!user) {
        setMessage("Please sign in again before requesting a new link.");
        setStatus("error");
        return;
      }

      await reload(user);
      if (user.emailVerified) {
        navigateHome();
        return;
      }

      await sendEmailVerification(user, emailVerificationActionSettings);
      setStatus("sent");
      setMessage("A new verification link has been sent.");
    } catch (error) {
      setStatus("error");
      setMessage(
        error instanceof FirebaseError
          ? error.message
          : "Unable to send the verification email. Please try again.",
      );
    } finally {
      setIsResending(false);
    }
  }, [navigateHome]);

  useEffect(() => {
    if (linkError === "invalid") {
      return;
    }

    if (mode === "verifyEmail" && typeof oobCode === "string") {
      if (handledCode.current === oobCode) return;
      handledCode.current = oobCode;

      const verifyLink = async () => {
        try {
          const action = await checkActionCode(auth, oobCode);
          await applyActionCode(auth, oobCode);
          await auth.authStateReady();

          const user = auth.currentUser;
          if (user) {
            await reload(user);
            const actionEmail = action.data.email?.toLowerCase();
            const userEmail = user.email?.toLowerCase();
            if (
              user.emailVerified &&
              (!actionEmail || actionEmail === userEmail)
            ) {
              navigateHome();
              return;
            }
          }

          setStatus("verified");
          setMessage(
            "Your email is verified. Sign in to continue to your account.",
          );
        } catch (error) {
          setStatus("error");
          setMessage(
            error instanceof FirebaseError &&
              (error.code === "auth/expired-action-code" ||
                error.code === "auth/invalid-action-code")
              ? "This verification link is invalid or has expired. Request a new one."
              : error instanceof FirebaseError
                ? error.message
                : "We couldn't verify this link. Please try again.",
          );
        }
      };

      void verifyLink();
      return;
    }

    if (send === "1") {
      const timer = setTimeout(() => {
        void resendVerification();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [linkError, mode, navigateHome, oobCode, resendVerification, send]);

  useEffect(() => {
    if (status === "sent" || status === "verified") {
      Animated.spring(checkScale, {
        toValue: 1,
        friction: 4,
        tension: 80,
        useNativeDriver: true,
      }).start();
    } else {
      checkScale.setValue(0.5);
    }
  }, [checkScale, status]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        void refreshVerification();
      }
    });
    return () => subscription.remove();
  }, [refreshVerification]);

  useEffect(
    () => () => {
      if (homeTimer.current) clearTimeout(homeTimer.current);
    },
    [],
  );

  const isBusy = status === "checking" || status === "sending";
  const title =
    status === "verified"
      ? "Email verified!"
      : status === "error"
        ? "Verification needs attention"
        : status === "sent"
          ? "Verification email sent"
          : "Sending verification email...";
  const description =
    status === "verified"
      ? message || "Your email address has been verified."
      : status === "error"
        ? message
        : status === "sent"
          ? `We sent a verification link to ${emailAddress || "your email"}. Open it to verify your account.`
          : "Please wait while we prepare your verification link.";

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.card}>
        <Animated.View
          style={[
            styles.iconCircle,
            status === "error" && styles.errorCircle,
            { transform: [{ scale: checkScale }] },
          ]}
        >
          {isBusy ? (
            <ActivityIndicator size="large" color="#006A43" />
          ) : (
            <MaterialIcons
              name={status === "error" ? "error-outline" : "check"}
              size={42}
              color={status === "error" ? "#D14343" : "#006A43"}
            />
          )}
        </Animated.View>

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
        {message && status === "sent" ? (
          <Text style={styles.notice}>{message}</Text>
        ) : null}

        {status !== "verified" && (
          <TouchableOpacity
            style={[styles.primaryButton, isResending && styles.disabledButton]}
            activeOpacity={0.85}
            disabled={isBusy || isResending}
            onPress={() => void resendVerification()}
          >
            <Text style={styles.primaryButtonText}>
              {isResending ? "Sending..." : "Resend verification link"}
            </Text>
          </TouchableOpacity>
        )}

        {status === "sent" && (
          <TouchableOpacity
            style={styles.secondaryButton}
            activeOpacity={0.75}
            onPress={() => void refreshVerification()}
          >
            <Text style={styles.secondaryButtonText}>I have verified</Text>
          </TouchableOpacity>
        )}

        <View style={styles.footer}>
          <Text style={styles.footerText}>Need to sign in? </Text>
          <Link href="/login" asChild>
            <TouchableOpacity activeOpacity={0.7}>
              <Text style={styles.footerLink}>Go to login</Text>
            </TouchableOpacity>
          </Link>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  card: {
    alignItems: "center",
    borderRadius: 28,
    paddingHorizontal: 24,
    paddingVertical: 36,
    backgroundColor: "#FFFFFF",
  },
  iconCircle: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: "#E4F7ED",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
  },
  errorCircle: {
    backgroundColor: "#FDECEC",
  },
  title: {
    color: "#131E1A",
    fontSize: 22,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 12,
  },
  description: {
    color: "#5B636E",
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    marginBottom: 24,
  },
  notice: {
    color: "#006A43",
    fontSize: 13,
    textAlign: "center",
    marginTop: -12,
    marginBottom: 16,
  },
  primaryButton: {
    minHeight: 48,
    alignSelf: "stretch",
    borderRadius: 24,
    backgroundColor: "#006A43",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 18,
  },
  disabledButton: {
    opacity: 0.6,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  secondaryButton: {
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  secondaryButtonText: {
    color: "#006A43",
    fontSize: 14,
    fontWeight: "600",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 24,
  },
  footerText: {
    color: "#8D949E",
    fontSize: 13,
  },
  footerLink: {
    color: "#006A43",
    fontSize: 13,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
});

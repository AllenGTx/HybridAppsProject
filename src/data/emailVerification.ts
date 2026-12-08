import type { ActionCodeSettings } from "firebase/auth";

export const emailVerificationActionSettings = {
  url: "https://revitalize-6f295.firebaseapp.com/",
  handleCodeInApp: true,
  iOS: {
    bundleId: "com.revitalize",
  },
  android: {
    packageName: "com.anonymous.Project",
    installApp: false,
  },
} satisfies ActionCodeSettings;

export function redirectSystemPath({
  path,
}: {
  path: string;
  initial: boolean;
}) {
  try {
    const url = new URL(path, "revitalize://");
    const mode = url.searchParams.get("mode");
    const oobCode = url.searchParams.get("oobCode");

    if (mode === "verifyEmail" && oobCode) {
      return `/verify-email?mode=verifyEmail&oobCode=${encodeURIComponent(oobCode)}`;
    }

    return path;
  } catch {
    return "/verify-email?linkError=invalid";
  }
}

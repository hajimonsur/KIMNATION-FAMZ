const COMMUNITY_DEVICE_KEY = "kimnation-community-device-id";

/** Returns a persistent ID for this browser profile on this device. */
export function getCommunityDeviceId(): string {
  if (typeof window === "undefined") {
    throw new Error("Device identity is only available in the browser.");
  }

  try {
    const existing = window.localStorage.getItem(COMMUNITY_DEVICE_KEY);
    if (existing) return existing;

    const generated = window.crypto?.randomUUID?.();
    if (!generated) {
      throw new Error("This browser cannot create a secure device identity.");
    }

    window.localStorage.setItem(COMMUNITY_DEVICE_KEY, generated);
    return generated;
  } catch {
    throw new Error(
      "Kimnation could not save this device identity. Please enable site storage and try again.",
    );
  }
}

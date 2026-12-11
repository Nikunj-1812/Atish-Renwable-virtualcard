(function (global) {
  const AtishCard = (global.AtishCard = global.AtishCard || {});

  const ASSETS = {
    brandLogo: "assets/images/brand-logo.png",
    defaultAvatar: "assets/images/default-avatar.png",
    qrBackground: "assets/images/qr-background.jpg",
    favicon: "assets/images/logo.webp"
  };

  // Backward compatibility for profiles saved in Firestore before folder restructure.
  const LEGACY_PHOTO_MAP = {
    "Picsart_26-04-05_08-30-46-650.png": ASSETS.defaultAvatar
  };

  const config = {
    PROFILES_COLLECTION: "profiles",
    ADMIN_SESSION_KEY: "atishAdminLoggedIn",
    ADMIN_USERNAME: "Atish Renewable",
    ADMIN_PASSWORD: "Atish1234",
    CONTACT_EMAIL: "atishrenewables@gmail.com",
    WEBSITE_URL: "https://www.atishrenewables.com/",
    QUOTE_URL: "https://www.atishrenewables.com/contact",
    QR_DOWNLOAD_FILENAME: "ATISH_RENEWABLE.png",
    ASSETS,
    firebaseConfig: {
      apiKey: "AIzaSyBiyBYZk82TlgwtCd9xSphKj_Px7n1CVnk",
      authDomain: "atish-renewables.firebaseapp.com",
      projectId: "atish-renewables",
      storageBucket: "atish-renewables.firebasestorage.app",
      messagingSenderId: "550633376882",
      appId: "1:550633376882:web:2bd1a1bbf85238348286eb",
      measurementId: "G-N77FZY8FQJ"
    },
    defaults: {
      name: "ATISH RENEWABLE",
      role: "Solar EPC Engineer",
      phone: "9999988877",
      photo: ASSETS.defaultAvatar
    }
  };

  function sanitizeText(value, maxLength = 80) {
    return (value || "")
      .replace(/[<>"'`]/g, "")
      .replace(/[\u0000-\u001F\u007F]/g, "")
      .trim()
      .slice(0, maxLength);
  }

  function sanitizeNumber(value) {
    return (value || "").replace(/\D/g, "").slice(-10);
  }

  function resolvePhotoPath(photo) {
    if (!photo) return config.defaults.photo;
    if (Object.prototype.hasOwnProperty.call(LEGACY_PHOTO_MAP, photo)) {
      return LEGACY_PHOTO_MAP[photo];
    }
    return photo;
  }

  function sanitizeState(inputState) {
    return {
      id: String(inputState?.id || "").trim(),
      name: sanitizeText(inputState?.name || config.defaults.name, 70),
      role: sanitizeText(inputState?.role || config.defaults.role, 80),
      phone: sanitizeNumber(inputState?.phone || config.defaults.phone),
      photo: resolvePhotoPath(inputState?.photo)
    };
  }

  function createProfileId() {
    return `p_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function createDefaultProfile(overrides = {}) {
    return sanitizeState({
      id: createProfileId(),
      ...config.defaults,
      ...overrides
    });
  }

  function ensureProfileId(profile, fallbackId = "") {
    const existingId = sanitizeText(profile?.id || "", 80);
    const backupId = sanitizeText(fallbackId || "", 80);
    return existingId || backupId || createProfileId();
  }

  function formatPhoneDisplay(value) {
    const n = sanitizeNumber(value);
    return n ? `+91 ${n.slice(0, 5)} ${n.slice(5)}` : "+91";
  }

  function buildWhatsappLink(value) {
    const n = sanitizeNumber(value);
    return n ? `https://wa.me/91${n}` : "https://wa.me/91";
  }

  function slugifyName(value) {
    const text = sanitizeText(value, 80).toLowerCase();
    const slug = text
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
    return slug || "profile";
  }

  function buildShareUrl(profile) {
    const params = new URLSearchParams();
    params.set("name", slugifyName(profile?.name || config.defaults.name));
    params.set("view", "1");
    return `${window.location.origin}${window.location.pathname}?${params.toString()}`;
  }

  AtishCard.config = config;
  AtishCard.utils = {
    sanitizeText,
    sanitizeNumber,
    resolvePhotoPath,
    sanitizeState,
    createProfileId,
    createDefaultProfile,
    ensureProfileId,
    formatPhoneDisplay,
    buildWhatsappLink,
    slugifyName,
    buildShareUrl
  };
})(window);

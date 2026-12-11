(function (global) {
  const AtishCard = (global.AtishCard = global.AtishCard || {});
  const { config, utils } = AtishCard;

  let db = null;

  function firebaseConfigReady() {
    return Object.values(config.firebaseConfig).every(
      (value) => value && !String(value).startsWith("YOUR_FIREBASE_")
    );
  }

  function init(onStatus) {
    if (!firebaseConfigReady()) {
      if (onStatus) onStatus("Configure Firebase keys to enable cloud profiles.", "error");
      return false;
    }

    try {
      if (!firebase.apps.length) {
        firebase.initializeApp(config.firebaseConfig);
      }
      db = firebase.firestore();
      console.log("[firebase] initialized", {
        hasDb: !!db,
        projectId: config.firebaseConfig.projectId
      });
      return true;
    } catch (error) {
      console.error(error);
      if (onStatus) onStatus("Failed to initialize Firebase.", "error");
      return false;
    }
  }

  function isReady() {
    return !!db;
  }

  async function fetchAllProfiles() {
    if (!db) return [];
    const snap = await db.collection(config.PROFILES_COLLECTION).get();
    return snap.docs
      .map((doc) => {
        const data = doc.data() || {};
        const normalized = utils.sanitizeState(data);
        normalized.id = utils.ensureProfileId(normalized, doc.id);
        return normalized;
      })
      .filter((profile) => !!profile.id)
      .sort((a, b) => a.id.localeCompare(b.id));
  }

  async function fetchProfileBySlug(profileSlug) {
    if (!db || !profileSlug) return null;
    const slug = utils.slugifyName(profileSlug);
    const exact = await db
      .collection(config.PROFILES_COLLECTION)
      .where("slug", "==", slug)
      .limit(1)
      .get();

    if (!exact.empty) {
      const doc = exact.docs[0];
      const normalized = utils.sanitizeState(doc.data() || {});
      normalized.id = utils.ensureProfileId(normalized, doc.id);
      return normalized;
    }

    // Backward compatibility for existing docs without a slug field.
    const allProfiles = await fetchAllProfiles();
    return allProfiles.find((profile) => utils.slugifyName(profile.name) === slug) || null;
  }

  async function upsertProfile(profile) {
    if (!db) {
      console.warn("[save] Firestore is not initialized. Skipping cloud save.");
      return;
    }

    const safeProfile = utils.sanitizeState(profile);
    const profileId = safeProfile.id;
    if (!profileId) {
      throw new Error("Missing profileId while saving profile.");
    }

    const data = {
      id: profileId,
      slug: utils.slugifyName(safeProfile.name),
      name: safeProfile.name,
      role: safeProfile.role,
      phone: safeProfile.phone,
      photo: safeProfile.photo
    };

    console.log("[save] upsertProfile", { profileId, data });
    await db.collection(config.PROFILES_COLLECTION).doc(profileId).set(data, { merge: true });
  }

  async function createProfile(profileInput = {}) {
    if (!db) {
      throw new Error("Firestore is not initialized.");
    }

    const baseProfile = utils.sanitizeState({
      ...config.defaults,
      ...profileInput,
      id: ""
    });
    const data = {
      slug: utils.slugifyName(baseProfile.name),
      name: baseProfile.name,
      role: baseProfile.role,
      phone: baseProfile.phone,
      photo: baseProfile.photo
    };

    console.log("[create] add profile request", data);
    const docRef = await db.collection(config.PROFILES_COLLECTION).add(data);
    const profileId = utils.sanitizeText(docRef.id, 80);
    await db
      .collection(config.PROFILES_COLLECTION)
      .doc(profileId)
      .set({ id: profileId }, { merge: true });

    const createdProfile = utils.sanitizeState({
      id: profileId,
      ...data
    });
    console.log("[create] profile created", { profileId, createdProfile });
    return createdProfile;
  }

  async function deleteProfile(profileId) {
    if (!db) return;
    await db.collection(config.PROFILES_COLLECTION).doc(profileId).delete();
  }

  AtishCard.firebaseService = {
    init,
    isReady,
    fetchAllProfiles,
    fetchProfileBySlug,
    upsertProfile,
    createProfile,
    deleteProfile
  };
})(window);

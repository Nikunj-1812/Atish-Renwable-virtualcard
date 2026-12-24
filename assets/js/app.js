(async function () {
  const { config, utils, firebaseService, qrService } = window.AtishCard;

  const el = {
    displayName: document.getElementById("displayName"),
    displayRole: document.getElementById("displayRole"),
    displayPhone: document.getElementById("displayPhone"),
    displayWhatsapp: document.getElementById("displayWhatsapp"),
    profilePhoto: document.getElementById("profilePhoto"),
    phoneLink: document.getElementById("phoneLink"),
    callNowBtn: document.getElementById("callNowBtn"),
    whatsappLink: document.getElementById("whatsappLink"),
    whatsappBtn: document.getElementById("whatsappBtn"),
    connectWhatsappLink: document.getElementById("connectWhatsappLink"),
    getQuoteBtn: document.getElementById("getQuoteBtn"),
    emailLink: document.getElementById("emailLink"),
    nameInput: document.getElementById("nameInput"),
    roleInput: document.getElementById("roleInput"),
    whatsappInput: document.getElementById("whatsappInput"),
    photoInput: document.getElementById("photoInput"),
    adminLoginSection: document.getElementById("adminLoginSection"),
    adminUsername: document.getElementById("adminUsername"),
    adminPassword: document.getElementById("adminPassword"),
    adminLoginBtn: document.getElementById("adminLoginBtn"),
    adminError: document.getElementById("adminError"),
    ownerTools: document.getElementById("ownerTools"),
    createProfileBtn: document.getElementById("createProfileBtn"),
    logoutBtn: document.getElementById("logoutBtn"),
    profileList: document.getElementById("profileList"),
    cropperWrap: document.getElementById("cropperWrap"),
    cropImage: document.getElementById("cropImage"),
    cropPreview: document.getElementById("cropPreview"),
    cropSaveBtn: document.getElementById("cropSaveBtn"),
    saveBtn: document.getElementById("saveBtn"),
    qrBtn: document.getElementById("qrBtn"),
    shareCardBtn: document.getElementById("shareCardBtn"),
    copyLinkBtn: document.getElementById("copyLinkBtn"),
    downloadQrBtn: document.getElementById("downloadQrBtn"),
    viewWhatsappBtn: document.getElementById("viewWhatsappBtn"),
    editToggleWrap: document.getElementById("editToggleWrap"),
    toggleEdit: document.getElementById("toggleEdit"),
    editPanel: document.getElementById("editPanel"),
    shareSection: document.getElementById("shareSection"),
    shareLinkDisplay: document.getElementById("shareLinkDisplay"),
    copyFeedback: document.getElementById("copyFeedback"),
    qrFeedback: document.getElementById("qrFeedback"),
    saveFeedback: document.getElementById("saveFeedback"),
    dataStatus: document.getElementById("dataStatus"),
    qrCode: document.getElementById("qrCode")
  };

  let qrReady = false;
  let cropper = null;
  let profiles = [];
  let currentProfileId = null;

  function loadProfileSlugFromQuery() {
    const params = new URLSearchParams(window.location.search);
    const profileName = params.get("name");
    return profileName ? utils.slugifyName(profileName) : null;
  }

  function loadViewOnlyModeFromQuery() {
    const params = new URLSearchParams(window.location.search);
    const value = (params.get("view") || "").trim().toLowerCase();
    return value === "1" || value === "true" || value === "yes";
  }

  const profileSlugFromQuery = loadProfileSlugFromQuery();
  const shouldLoadProfileByName = profileSlugFromQuery !== null;
  const isViewerMode = loadViewOnlyModeFromQuery();
  const isOwnerMode = !isViewerMode;
  let isAdminLoggedIn = isOwnerMode && localStorage.getItem(config.ADMIN_SESSION_KEY) === "1";

  console.log("[mode] init", {
    profileSlugFromQuery,
    shouldLoadProfileByName,
    isViewerMode,
    isOwnerMode
  });

  function hasAdminAccess() {
    return isOwnerMode && isAdminLoggedIn;
  }

  function setDataStatus(message, type = "") {
    if (!el.dataStatus) return;
    el.dataStatus.textContent = message || "";
    el.dataStatus.classList.remove("error", "ok");
    if (type) {
      el.dataStatus.classList.add(type);
    }
  }

  function getUniqueProfileName(baseName = config.defaults.name) {
    const cleanBase = utils.sanitizeText(baseName, 70) || config.defaults.name;
    const existing = new Set(
      profiles.map((profile) => utils.sanitizeText(profile.name, 70).toLowerCase())
    );
    if (!existing.has(cleanBase.toLowerCase())) {
      return cleanBase;
    }

    let index = 2;
    while (existing.has(`${cleanBase} ${index}`.toLowerCase())) {
      index += 1;
    }
    return `${cleanBase} ${index}`;
  }

  function getProfileById(profileId) {
    return profiles.find((profile) => profile.id === profileId) || null;
  }

  function getCurrentProfile() {
    return getProfileById(currentProfileId);
  }

  function renderProfile(profile) {
    if (!profile) return "";
    const cleanPhone = utils.sanitizeNumber(profile.phone);
    const telHref = cleanPhone ? `tel:+91${cleanPhone}` : "tel:";
    const waHref = utils.buildWhatsappLink(cleanPhone);
    const mailHref = `mailto:${config.CONTACT_EMAIL}`;

    const safeName = utils.sanitizeText(profile.name || config.defaults.name, 70);
    const safeRole = utils.sanitizeText(profile.role || config.defaults.role, 80);
    const displayName = safeName || config.defaults.name;

    el.displayName.textContent = displayName;
    el.displayRole.textContent = safeRole || config.defaults.role;
    if (el.displayPhone) el.displayPhone.textContent = utils.formatPhoneDisplay(cleanPhone);
    if (el.displayWhatsapp) el.displayWhatsapp.textContent = utils.formatPhoneDisplay(cleanPhone);
    el.profilePhoto.src = utils.resolvePhotoPath(profile.photo);
    el.profilePhoto.alt = displayName;

    if (el.phoneLink) el.phoneLink.href = telHref;
    if (el.callNowBtn) el.callNowBtn.href = telHref;
    if (el.whatsappLink) el.whatsappLink.href = waHref;
    if (el.whatsappBtn) el.whatsappBtn.href = waHref;
    if (el.connectWhatsappLink) el.connectWhatsappLink.href = waHref;
    if (el.getQuoteBtn) {
      el.getQuoteBtn.href = config.QUOTE_URL;
    }
    if (el.viewWhatsappBtn) el.viewWhatsappBtn.href = waHref;
    if (el.emailLink) el.emailLink.href = mailHref;

    const shareUrl = utils.buildShareUrl(profile);
    el.shareLinkDisplay.href = shareUrl;
    el.shareLinkDisplay.textContent = "Open Profile";
    return shareUrl;
  }

  function generateQR(url) {
    qrReady = qrService.generate(el.qrCode, url, el.qrFeedback);
  }

  function syncShareArtifacts(url) {
    generateQR(url);
    el.shareLinkDisplay.href = url;
    el.shareLinkDisplay.textContent = "Open Profile";
  }

  function updateCurrentProfileFromInputs() {
    const currentProfile = getCurrentProfile();
    if (!currentProfile) return;
    currentProfile.name = utils.sanitizeText(el.nameInput.value, 70);
    currentProfile.role = utils.sanitizeText(el.roleInput.value, 80);
    currentProfile.phone = utils.sanitizeNumber(el.whatsappInput.value);
  }

  function renderProfileList() {
    if (!el.profileList) return;
    el.profileList.innerHTML = "";

    profiles.forEach((profile) => {
      const item = document.createElement("div");
      item.className = `profile-item${profile.id === currentProfileId ? " active" : ""}`;
      item.addEventListener("click", () => {
        setCurrentProfile(profile.id, false);
      });

      const main = document.createElement("div");
      main.className = "profile-main";

      const thumb = document.createElement("img");
      thumb.className = "profile-thumb";
      thumb.src = utils.resolvePhotoPath(profile.photo);
      thumb.alt = `${profile.name || "Profile"} thumbnail`;

      const meta = document.createElement("div");
      meta.className = "profile-meta";

      const name = document.createElement("p");
      name.className = "profile-name";
      name.textContent = utils.sanitizeText(profile.name || "Untitled Profile", 70);

      const id = document.createElement("p");
      id.className = "profile-id";
      id.textContent = profile.id;

      const role = document.createElement("p");
      role.className = "profile-role";
      role.textContent = utils.sanitizeText(profile.role || "Solar Profile", 80);

      meta.appendChild(name);
      meta.appendChild(role);
      meta.appendChild(id);
      main.appendChild(thumb);
      main.appendChild(meta);

      item.appendChild(main);
      if (hasAdminAccess()) {
        const controls = document.createElement("div");
        controls.className = "profile-controls";

        const editBtn = document.createElement("button");
        editBtn.className = "profile-btn edit";
        editBtn.type = "button";
        editBtn.textContent = "Edit";
        editBtn.addEventListener("click", (event) => {
          event.stopPropagation();
          setCurrentProfile(profile.id, true);
        });

        const deleteBtn = document.createElement("button");
        deleteBtn.className = "profile-btn delete";
        deleteBtn.type = "button";
        deleteBtn.setAttribute("aria-label", "Delete profile");
        deleteBtn.innerHTML = '<i class="fa-solid fa-trash"></i>';
        deleteBtn.addEventListener("click", (event) => {
          event.stopPropagation();
          deleteProfile(profile.id);
        });

        controls.appendChild(editBtn);
        controls.appendChild(deleteBtn);
        item.appendChild(controls);
      }
      el.profileList.appendChild(item);
    });
  }

  async function deleteProfile(profileId) {
    const target = getProfileById(profileId);
    if (!target) return;

    const shouldDelete = window.confirm(
      `Are you sure you want to delete "${target.name || "this profile"}"?`
    );
    if (!shouldDelete) return;

    try {
      await firebaseService.deleteProfile(profileId);
      profiles = profiles.filter((profile) => profile.id !== profileId);

      if (profiles.length === 0) {
        const fallbackProfile = utils.createDefaultProfile();
        profiles.push(fallbackProfile);
        await firebaseService.upsertProfile(fallbackProfile);
      }

      if (currentProfileId === profileId) {
        currentProfileId = profiles[0].id;
      }

      setCurrentProfile(currentProfileId, false);
      renderProfileList();
      setDataStatus("Profile deleted.", "ok");
    } catch (error) {
      console.error(error);
      setDataStatus("Failed to delete profile.", "error");
    }
  }

  function syncFormFromProfile(profile) {
    if (!profile) return;
    el.nameInput.value = profile.name || "";
    el.roleInput.value = profile.role || "";
    el.whatsappInput.value = utils.sanitizeNumber(profile.phone || "");
  }

  let currentShareUrl = "";

  function setCurrentProfile(profileId, openEdit = false) {
    const targetProfile = getProfileById(profileId) || profiles[0] || null;
    if (!targetProfile) {
      console.error("[profile] No profile available to select.");
      return;
    }

    currentProfileId = targetProfile.id;
    const currentProfile = getCurrentProfile();
    if (!currentProfile) return;

    syncFormFromProfile(currentProfile);
    currentShareUrl = renderProfile(currentProfile);
    syncShareArtifacts(currentShareUrl);
    renderProfileList();

    if (openEdit && isOwnerMode) {
      el.editPanel.classList.add("open");
    }
  }

  function setEditAccess(allowed) {
    const editNodes = [
      el.nameInput,
      el.roleInput,
      el.whatsappInput,
      el.photoInput,
      el.saveBtn,
      el.qrBtn
    ];
    if (allowed) {
      el.editToggleWrap.classList.remove("is-hidden");
      el.editPanel.classList.remove("is-hidden");
      editNodes.forEach((node) => {
        node.disabled = false;
      });
      el.cropSaveBtn.disabled = false;
    } else {
      el.editToggleWrap.classList.add("is-hidden");
      el.editPanel.classList.add("is-hidden");
      el.editPanel.classList.remove("open");
      editNodes.forEach((node) => {
        node.disabled = true;
      });
      el.cropSaveBtn.disabled = true;
    }
  }

  function updateAdminUI() {
    if (isViewerMode) {
      setEditAccess(false);
      el.adminLoginSection.classList.add("is-hidden");
      el.ownerTools.classList.add("is-hidden");
      el.logoutBtn.classList.add("is-hidden");
      el.shareSection.classList.remove("is-hidden");
      el.shareLinkDisplay.classList.add("is-hidden");
      return;
    }

    el.shareSection.classList.remove("is-hidden");
    el.shareLinkDisplay.classList.remove("is-hidden");

    if (isAdminLoggedIn) {
      setEditAccess(true);
      el.adminLoginSection.classList.add("is-hidden");
      el.ownerTools.classList.remove("is-hidden");
      el.logoutBtn.classList.remove("is-hidden");
      el.adminError.textContent = "";
    } else {
      setEditAccess(false);
      el.adminLoginSection.classList.remove("is-hidden");
      el.ownerTools.classList.add("is-hidden");
      el.logoutBtn.classList.add("is-hidden");
    }
  }

  updateAdminUI();
  el.shareSection.classList.add("is-hidden");

  const firebaseReady = firebaseService.init(setDataStatus);
  if (firebaseReady) {
    console.log("[firebase] Verify Firestore rules allow read/write for this app path.");
  }

  if (firebaseReady) {
    try {
      setDataStatus("Loading profiles...", "");
      if (isViewerMode) {
        if (shouldLoadProfileByName) {
          const selectedProfile = await firebaseService.fetchProfileBySlug(profileSlugFromQuery);
          if (!selectedProfile) {
            setDataStatus("Profile not found.", "error");
          } else {
            profiles = [selectedProfile];
            currentProfileId = selectedProfile.id;
            setCurrentProfile(currentProfileId, false);
            setDataStatus("Profile loaded.", "ok");
          }
        } else {
          profiles = await firebaseService.fetchAllProfiles();
          if (profiles.length === 0) {
            setDataStatus("No profiles available.", "error");
          } else {
            currentProfileId = profiles[0].id;
            setCurrentProfile(currentProfileId, false);
            setDataStatus("Profile loaded.", "ok");
          }
        }
      } else {
        profiles = await firebaseService.fetchAllProfiles();
        if (profiles.length === 0) {
          const initialProfile = utils.createDefaultProfile();
          await firebaseService.upsertProfile(initialProfile);
          profiles = [initialProfile];
        }

        profiles = profiles.map((profile) => ({
          ...profile,
          id: utils.ensureProfileId(profile)
        }));

        if (shouldLoadProfileByName) {
          const selectedOwnerProfile = profiles.find(
            (profile) => utils.slugifyName(profile.name) === profileSlugFromQuery
          );
          currentProfileId = selectedOwnerProfile ? selectedOwnerProfile.id : profiles[0].id;
        } else {
          currentProfileId = profiles[0].id;
        }

        console.log("[profile] owner init", {
          profileCount: profiles.length,
          currentProfileId,
          ids: profiles.map((p) => p.id)
        });

        renderProfileList();
        setCurrentProfile(currentProfileId, false);
        setDataStatus("Profiles synced.", "ok");
      }
    } catch (error) {
      console.error("[profile] Firestore load failed", error);
      setDataStatus(
        `Error loading profiles from Firestore: ${error?.message || "Unknown error"}`,
        "error"
      );
    }
  } else {
    profiles = [utils.createDefaultProfile()];
    currentProfileId = profiles[0].id;
    renderProfileList();
    setCurrentProfile(currentProfileId, false);
  }

  syncShareArtifacts(currentShareUrl);

  [el.nameInput, el.roleInput, el.whatsappInput].forEach((input) => {
    input.addEventListener("input", () => {
      if (!hasAdminAccess()) return;
      updateCurrentProfileFromInputs();
      const currentProfile = getCurrentProfile();
      if (!currentProfile) return;
      currentShareUrl = renderProfile(currentProfile);
      syncShareArtifacts(currentShareUrl);
    });
  });

  el.photoInput.addEventListener("change", (event) => {
    if (!hasAdminAccess()) return;
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof Cropper === "undefined") {
        alert("Image crop library failed to load.");
        return;
      }

      el.cropImage.src = reader.result;
      el.cropperWrap.classList.add("open");

      if (cropper) {
        cropper.destroy();
      }

      cropper = new Cropper(el.cropImage, {
        aspectRatio: 1,
        viewMode: 1,
        dragMode: "move",
        autoCropArea: 1,
        responsive: true,
        background: false,
        preview: el.cropPreview,
        zoomOnWheel: true
      });
    };
    reader.readAsDataURL(file);
  });

  el.cropSaveBtn.addEventListener("click", async () => {
    if (!hasAdminAccess() || !cropper) return;

    const croppedCanvas = cropper.getCroppedCanvas({
      width: 400,
      height: 400,
      imageSmoothingEnabled: true,
      imageSmoothingQuality: "high"
    });

    if (!croppedCanvas) {
      alert("Please select an image area to crop.");
      return;
    }

    const currentProfile = getCurrentProfile();
    if (!currentProfile) return;

    currentProfile.photo = croppedCanvas.toDataURL("image/png");
    currentShareUrl = renderProfile(currentProfile);
    await firebaseService.upsertProfile(currentProfile);
    syncShareArtifacts(currentShareUrl);
    renderProfileList();
    el.saveFeedback.textContent = "Profile Saved Successfully ✅";
    setTimeout(() => {
      el.saveFeedback.textContent = "";
    }, 2200);
  });

  el.saveBtn.addEventListener("click", async () => {
    if (!hasAdminAccess()) return;

    const currentProfile = getCurrentProfile();
    const fallbackProfileId = (profiles[0] && profiles[0].id) || "";
    let profileId = utils.ensureProfileId(currentProfile, currentProfileId || fallbackProfileId);
    const name = utils.sanitizeText(el.nameInput.value, 70);
    const role = utils.sanitizeText(el.roleInput.value, 80);
    const phone = utils.sanitizeNumber(el.whatsappInput.value);

    console.log("[save] saveBtn click", {
      profileId,
      name,
      role,
      phone,
      hasCurrentProfile: !!currentProfile
    });

    if (!profileId) {
      profileId = utils.createProfileId();
      console.warn("[save] Generated fallback profileId", { profileId });
    }

    if (!firebaseService.isReady()) {
      console.error("[save] Firestore is not initialized.");
      el.saveFeedback.textContent = "Save unavailable: Firestore not configured.";
      setDataStatus("Firestore not initialized.", "error");
      return;
    }

    const updatedProfile = utils.sanitizeState({
      id: profileId,
      name: name || config.defaults.name,
      role: role || config.defaults.role,
      phone: phone || config.defaults.phone,
      photo: currentProfile?.photo || config.defaults.photo
    });

    try {
      await firebaseService.upsertProfile(updatedProfile);

      const profileIndex = profiles.findIndex((profile) => profile.id === profileId);
      if (profileIndex >= 0) {
        profiles[profileIndex] = updatedProfile;
      } else {
        profiles.push(updatedProfile);
      }

      currentProfileId = profileId;
      currentShareUrl = renderProfile(updatedProfile);
      syncShareArtifacts(currentShareUrl);
      renderProfileList();
      el.saveFeedback.textContent = "Profile Saved Successfully ✅";
      setDataStatus("Profile updated in Firestore.", "ok");
      setTimeout(() => {
        el.saveFeedback.textContent = "";
      }, 2200);
    } catch (error) {
      console.error("[save] Failed to save profile", error);
      el.saveFeedback.textContent = "Save failed. Check console and try again.";
      setDataStatus(`Failed to update profile: ${error?.message || "Unknown error"}`, "error");
    }
  });

  el.qrBtn.addEventListener("click", () => {
    if (!hasAdminAccess()) return;
    const currentProfile = getCurrentProfile();
    if (!currentProfile) return;
    currentShareUrl = renderProfile(currentProfile);
    generateQR(currentShareUrl);
    el.shareLinkDisplay.href = currentShareUrl;
    el.shareLinkDisplay.textContent = "Open Profile";
    el.shareSection.classList.remove("is-hidden");
    if (!qrReady) {
      alert("QR code could not be generated. Please try again.");
    }
  });

  el.shareCardBtn.addEventListener("click", () => {
    const currentProfile = getCurrentProfile();
    if (!currentProfile) return;
    currentShareUrl = renderProfile(currentProfile);
    el.shareSection.classList.toggle("is-hidden");
    if (!el.shareSection.classList.contains("is-hidden")) {
      generateQR(currentShareUrl);
    }
  });

  el.createProfileBtn.addEventListener("click", async () => {
    if (!hasAdminAccess()) return;
    try {
      const profileName = getUniqueProfileName(config.defaults.name);
      const createdProfile = await firebaseService.createProfile({ name: profileName });
      profiles.push(createdProfile);
      setCurrentProfile(createdProfile.id, true);
      el.saveFeedback.textContent = "New profile created successfully ✅";
      setDataStatus("Profile created in Firestore.", "ok");
      setTimeout(() => {
        el.saveFeedback.textContent = "";
      }, 2200);
    } catch (error) {
      console.error("[create] Failed to create profile", error);
      el.saveFeedback.textContent = "Create failed. Check console and try again.";
      setDataStatus(`Failed to create profile: ${error?.message || "Unknown error"}`, "error");
    }
  });

  el.adminLoginBtn.addEventListener("click", () => {
    if (!isOwnerMode) return;
    const username = utils.sanitizeText(el.adminUsername.value, 80);
    const password = el.adminPassword.value || "";

    if (username === config.ADMIN_USERNAME && password === config.ADMIN_PASSWORD) {
      isAdminLoggedIn = true;
      localStorage.setItem(config.ADMIN_SESSION_KEY, "1");
      el.adminPassword.value = "";
      updateAdminUI();
    } else {
      isAdminLoggedIn = false;
      el.adminError.textContent = "Invalid username or password.";
    }
  });

  el.logoutBtn.addEventListener("click", () => {
    isAdminLoggedIn = false;
    localStorage.removeItem(config.ADMIN_SESSION_KEY);
    el.adminUsername.value = "";
    el.adminPassword.value = "";
    updateAdminUI();
  });

  el.copyLinkBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(currentShareUrl);
      el.copyFeedback.textContent = "Link copied to clipboard.";
    } catch {
      const helper = document.createElement("textarea");
      helper.value = currentShareUrl;
      document.body.appendChild(helper);
      helper.select();
      document.execCommand("copy");
      document.body.removeChild(helper);
      el.copyFeedback.textContent = "Link copied to clipboard.";
    }
    setTimeout(() => {
      el.copyFeedback.textContent = "";
    }, 1800);
  });

  el.downloadQrBtn.addEventListener("click", () => {
    const qrCanvas = el.qrCode.querySelector("canvas");
    if (!qrReady || !qrCanvas) {
      alert("Generate QR first");
      return;
    }

    (async () => {
      try {
        await qrService.downloadPoster(
          qrCanvas,
          config.ASSETS.qrBackground,
          config.QR_DOWNLOAD_FILENAME
        );
        el.copyFeedback.textContent = "QR code downloaded.";
        setTimeout(() => {
          el.copyFeedback.textContent = "";
        }, 1800);
      } catch (error) {
        console.error(error);
        alert("Unable to generate the combined QR image. Please try again.");
      }
    })();
  });

  el.toggleEdit.addEventListener("click", () => {
    if (isViewerMode) return;
    el.editPanel.classList.toggle("open");
  });
})();

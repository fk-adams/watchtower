import { supabase } from "./supabase.js";

// ========================================
// HTML ELEMENTS
// ========================================

// Authentication
const authScreen = document.querySelector("#authScreen");
const dashboardScreen = document.querySelector("#dashboardScreen");
const authForm = document.querySelector("#authForm");
const signupTab = document.querySelector("#signupTab");
const loginTab = document.querySelector("#loginTab");
const nameGroup = document.querySelector("#nameGroup");
const formTitle = document.querySelector("#formTitle");
const formSubtitle = document.querySelector("#formSubtitle");
const submitButton = document.querySelector("#submitButton");
const authMessage = document.querySelector("#authMessage");
const passwordToggle = document.querySelector("#passwordToggle");
const passwordInput = document.querySelector("#password");

// Dashboard
const userName = document.querySelector("#userName");
const logoutButton = document.querySelector("#logoutButton");
const openReportButton = document.querySelector("#openReportButton");
const openReportCard = document.querySelector("#openReportCard");
const openBrowseCard = document.querySelector("#openBrowseCard");
const openMyReportsCard = document.querySelector("#openMyReportsCard");

// Incident reporting
const reportScreen = document.querySelector("#reportScreen");
const backToDashboard = document.querySelector("#backToDashboard");
const incidentForm = document.querySelector("#incidentForm");
const incidentTitle = document.querySelector("#incidentTitle");
const incidentCategory = document.querySelector("#incidentCategory");
const incidentDescription = document.querySelector("#incidentDescription");
const incidentLocation = document.querySelector("#incidentLocation");
const incidentImage = document.querySelector("#incidentImage");
const incidentSubmitButton = document.querySelector("#incidentSubmitButton");
const getLocationButton = document.querySelector("#getLocationButton");
const locationStatus = document.querySelector("#locationStatus");
const incidentMessage = document.querySelector("#incidentMessage");

// Browse incidents
const browseScreen = document.querySelector("#browseScreen");
const browseBackButton = document.querySelector("#browseBackButton");
const browseCategoryFilter = document.querySelector("#browseCategoryFilter");
const browseCount = document.querySelector("#browseCount");
const browseMessage = document.querySelector("#browseMessage");
const incidentFeed = document.querySelector("#incidentFeed");

// My reports
const myReportsScreen = document.querySelector("#myReportsScreen");
const myReportsBackButton = document.querySelector("#myReportsBackButton");
const myReportsMessage = document.querySelector("#myReportsMessage");
const myIncidentFeed = document.querySelector("#myIncidentFeed");

// ========================================
// APPLICATION STATE
// ========================================

let isSignup = true;
let incidentCoordinates = null;
let currentUser = null;
let categories = [];
let allIncidents = [];
let realtimeChannel = null;

let notifications = [];
let notificationButton = null;
let notificationBadge = null;
let notificationPanel = null;
let notificationList = null;
let notificationToast = null;
let notificationToastTimer = null;

const MAX_NOTIFICATIONS = 20;
const IMAGE_BUCKET = "incident-images";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

// ========================================
// SHARED UI HELPERS
// ========================================

function hideAllScreens() {
    authScreen.hidden = true;
    dashboardScreen.hidden = true;
    reportScreen.hidden = true;
    browseScreen.hidden = true;
    myReportsScreen.hidden = true;
}

function showDashboard(user = currentUser) {
    if (!user) return;

    currentUser = user;
    hideAllScreens();
    dashboardScreen.hidden = false;

    const name = user.user_metadata?.full_name
        || user.email?.split("@")[0]
        || "there";

    userName.textContent = name;

    createNotificationsUI();
    loadSavedNotifications();
}

function showAuthScreen() {
    removeNotificationsUI();
    currentUser = null;
    hideAllScreens();
    authScreen.hidden = false;
}

function showReportScreen() {
    hideAllScreens();
    reportScreen.hidden = false;
    incidentMessage.textContent = "";
    incidentMessage.className = "auth-message";
}

function showBrowseScreen() {
    hideAllScreens();
    browseScreen.hidden = false;
    loadBrowseIncidents();
}

function showMyReportsScreen() {
    hideAllScreens();
    myReportsScreen.hidden = false;
    loadMyReports();
}

// ========================================
// AUTHENTICATION
// ========================================

function setAuthMode(signupMode) {
    isSignup = signupMode;

    signupTab.classList.toggle("active", isSignup);
    loginTab.classList.toggle("active", !isSignup);
    nameGroup.hidden = !isSignup;

    formTitle.textContent = isSignup
        ? "Create your account"
        : "Welcome back";

    formSubtitle.textContent = isSignup
        ? "Join your community and stay informed."
        : "Sign in to continue to Watchtower.";

    submitButton.textContent = isSignup
        ? "Create account"
        : "Sign in";

    passwordInput.autocomplete = isSignup
        ? "new-password"
        : "current-password";

    authMessage.textContent = "";
    authMessage.className = "auth-message";
    authForm.reset();
}

signupTab.addEventListener("click", () => setAuthMode(true));
loginTab.addEventListener("click", () => setAuthMode(false));

passwordToggle.addEventListener("click", () => {
    const hidden = passwordInput.type === "password";
    passwordInput.type = hidden ? "text" : "password";
    passwordToggle.textContent = hidden ? "Hide" : "Show";
});

function showAuthMessage(message, type) {
    authMessage.textContent = message;
    authMessage.className = `auth-message ${type}`;
}

authForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const fullName = document.querySelector("#fullName").value.trim();
    const email = document.querySelector("#email").value.trim();
    const password = passwordInput.value;

    if (password.length < 8) {
        showAuthMessage(
            "Your password must contain at least 8 characters.",
            "error"
        );
        return;
    }

    if (isSignup && !fullName) {
        showAuthMessage("Please enter your full name.", "error");
        return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Please wait...";
    showAuthMessage("Connecting securely...", "");

    try {
        if (isSignup) {
            const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: { full_name: fullName }
                }
            });

            if (error) throw error;

            if (data.session) {
                currentUser = data.session.user;
                showDashboard(currentUser);
                await loadCategories();
                subscribeToIncidentUpdates();
            } else {
                showAuthMessage(
                    "Account created! Please check your email to confirm your account.",
                    "success"
                );
            }
        } else {
            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password
            });

            if (error) throw error;

            currentUser = data.user;
            showDashboard(currentUser);
            await loadCategories();
            subscribeToIncidentUpdates();
        }
    } catch (error) {
        showAuthMessage(error.message, "error");
    } finally {
        submitButton.disabled = false;
        submitButton.textContent = isSignup
            ? "Create account"
            : "Sign in";
    }
});

// ========================================
// DASHBOARD NAVIGATION
// ========================================

openReportButton.addEventListener("click", showReportScreen);
openReportCard.addEventListener("click", showReportScreen);
openBrowseCard.addEventListener("click", showBrowseScreen);
openMyReportsCard.addEventListener("click", showMyReportsScreen);

backToDashboard.addEventListener("click", () => showDashboard());
browseBackButton.addEventListener("click", () => showDashboard());
myReportsBackButton.addEventListener("click", () => showDashboard());

// ========================================
// LOAD CATEGORIES
// ========================================

async function loadCategories() {
    const { data, error } = await supabase
        .from("categories")
        .select("id, name")
        .order("name");

    if (error) {
        console.error("Category loading error:", error.message);
        incidentCategory.innerHTML =
            '<option value="">Unable to load categories</option>';
        return;
    }

    categories = data || [];

    incidentCategory.innerHTML =
        '<option value="">Select a category</option>';

    browseCategoryFilter.innerHTML =
        '<option value="all">All categories</option>';

    categories.forEach((category) => {
        const reportOption = document.createElement("option");
        reportOption.value = category.id;
        reportOption.textContent = category.name;
        incidentCategory.appendChild(reportOption);

        const filterOption = document.createElement("option");
        filterOption.value = category.id;
        filterOption.textContent = category.name;
        browseCategoryFilter.appendChild(filterOption);
    });
}

browseCategoryFilter.addEventListener("change", renderBrowseIncidents);

// ========================================
// REVERSE GEOCODING
// ========================================

async function getReadableAddress(latitude, longitude) {
    const url = new URL(
        "https://api.bigdatacloud.net/data/reverse-geocode-client"
    );

    url.searchParams.set("latitude", latitude);
    url.searchParams.set("longitude", longitude);
    url.searchParams.set("localityLanguage", "en");

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Address lookup failed.");
    }

    const data = await response.json();

    const parts = [
        data.locality,
        data.city,
        data.principalSubdivision,
        data.countryName
    ].filter(Boolean);

    return [...new Set(parts)].join(", ");
}

// ========================================
// GEOLOCATION
// ========================================

getLocationButton.addEventListener("click", () => {
    if (!navigator.geolocation) {
        locationStatus.textContent =
            "Location services are not supported on this device.";
        return;
    }

    getLocationButton.disabled = true;
    getLocationButton.textContent = "Getting location...";

    locationStatus.textContent =
        "Requesting location access. Please allow permission when Android asks.";

    navigator.geolocation.getCurrentPosition(
        async (position) => {
            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;

            incidentCoordinates = { latitude, longitude };

            locationStatus.textContent =
                `GPS captured: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}. Looking up address...`;

            try {
                const address = await getReadableAddress(
                    latitude,
                    longitude
                );

                if (address) {
                    incidentLocation.value = address;

                    locationStatus.textContent =
                        `Location updated successfully. Coordinates: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
                } else {
                    locationStatus.textContent =
                        "Coordinates captured, but no readable address was found. Please enter your location manually.";
                }
            } catch (error) {
                console.error("Reverse geocoding error:", error);

                locationStatus.textContent =
                    "GPS captured, but address lookup failed. Please enter your location manually.";
            } finally {
                getLocationButton.disabled = false;
                getLocationButton.textContent = "Update my location";
            }
        },
        (error) => {
            console.error("Geolocation error:", error);

            if (error.code === 1) {
                locationStatus.textContent =
                    "Location access was not granted. Please allow Watchtower to access your location in Android permissions. If you previously denied permission permanently, open Settings → Apps → Watchtower → Permissions → Location and enable it.";
            } else if (error.code === 2) {
                locationStatus.textContent =
                    "Your location is unavailable. Please enable GPS/location services and try again.";
            } else if (error.code === 3) {
                locationStatus.textContent =
                    "Location request timed out. Please try again.";
            } else {
                locationStatus.textContent =
                    "Unable to retrieve your location. Please check your device settings and try again.";
            }

            getLocationButton.disabled = false;
            getLocationButton.textContent = "Use my current location";
        },
        {
            enableHighAccuracy: true,
            timeout: 20000,
            maximumAge: 0
        }
    );
});
// ========================================
// INCIDENT IMAGE UPLOAD
// ========================================

function createSafeFilename(filename) {
    return filename.toLowerCase().replace(/[^a-z0-9.-]/g, "-");
}

async function uploadIncidentImage(file, userId) {
    if (!file) return null;

    if (!file.type.startsWith("image/")) {
        throw new Error("Please select a valid image.");
    }

    if (file.size > MAX_IMAGE_SIZE) {
        throw new Error("Image must not exceed 5 MB.");
    }

    const filename =
        `${crypto.randomUUID()}-${createSafeFilename(file.name)}`;

    const imagePath = `${userId}/${filename}`;

    const { error } = await supabase.storage
        .from(IMAGE_BUCKET)
        .upload(imagePath, file, {
            cacheControl: "3600",
            contentType: file.type,
            upsert: false
        });

    if (error) throw error;

    return imagePath;
}

// ========================================
// SUBMIT INCIDENT
// ========================================

function showIncidentMessage(message, type) {
    incidentMessage.textContent = message;
    incidentMessage.className = `auth-message ${type}`;
}

incidentForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const title = incidentTitle.value.trim();
    const categoryId = incidentCategory.value;
    const description = incidentDescription.value.trim();
    const locationName = incidentLocation.value.trim();
    const imageFile = incidentImage.files[0];

    if (!title || !categoryId || !description) {
        showIncidentMessage(
            "Please complete all required fields.",
            "error"
        );
        return;
    }

    incidentSubmitButton.disabled = true;
    incidentSubmitButton.textContent = "Submitting incident...";

    let uploadedImagePath = null;

    try {
        const { data: userData, error: userError } =
            await supabase.auth.getUser();

        if (userError) throw userError;

        const user = userData.user;

        if (!user) {
            throw new Error("Please sign in before submitting a report.");
        }

        if (imageFile) {
            showIncidentMessage("Uploading photograph...", "");
            uploadedImagePath = await uploadIncidentImage(imageFile, user.id);
        }

        const incidentData = {
            user_id: user.id,
            category_id: categoryId,
            title,
            description,
            location_name: locationName || null,
            latitude: incidentCoordinates?.latitude ?? null,
            longitude: incidentCoordinates?.longitude ?? null,
            image_path: uploadedImagePath
        };

        showIncidentMessage("Saving your incident...", "");

        const { error: insertError } = await supabase
            .from("incidents")
            .insert(incidentData);

        if (insertError) throw insertError;

        showIncidentMessage(
            "Incident submitted successfully! Thank you for helping keep your community safe.",
            "success"
        );

        incidentForm.reset();
        incidentCoordinates = null;
        locationStatus.textContent = "GPS coordinates not captured yet.";

        await fetchIncidents();

    } catch (error) {
        console.error("Incident submission error:", error);

        if (uploadedImagePath) {
            const { error: cleanupError } = await supabase.storage
                .from(IMAGE_BUCKET)
                .remove([uploadedImagePath]);

            if (cleanupError) {
                console.error("Image cleanup error:", cleanupError.message);
            }
        }

        showIncidentMessage(
            error.message || "Something went wrong. Please try again.",
            "error"
        );
    } finally {
        incidentSubmitButton.disabled = false;
        incidentSubmitButton.textContent = "Submit incident";
    }
});

// ========================================
// FETCH INCIDENTS
// ========================================

async function fetchIncidents() {
    const { data, error } = await supabase
        .from("incidents")
        .select(
            "id, user_id, category_id, title, description, location_name, latitude, longitude, image_path, created_at"
        )
        .order("created_at", { ascending: false });

    if (error) {
        throw error;
    }

    allIncidents = (data || []).map((incident) => {
        const category = categories.find(
            (item) => item.id === incident.category_id
        );

        return {
            ...incident,
            category_name: category?.name || "Uncategorised"
        };
    });

    return allIncidents;
}

// ========================================
// RENDER INCIDENT CARDS
// ========================================

function formatIncidentDate(value) {
    if (!value) return "Date unavailable";

    return new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short"
    }).format(new Date(value));
}

function createIncidentCard(incident) {
    const card = document.createElement("article");
    card.className = "incident-card";

    if (incident.image_path) {
        const image = document.createElement("img");
        image.className = "incident-photo";
        image.alt = `Photograph for incident: ${incident.title}`;
        image.loading = "lazy";

        supabase.storage
            .from(IMAGE_BUCKET)
            .createSignedUrl(incident.image_path, 60 * 60)
            .then(({ data, error }) => {
                if (!error && data?.signedUrl) {
                    image.src = data.signedUrl;
                    card.insertBefore(image, card.firstChild);
                }
            })
            .catch((error) => {
                console.error("Image URL error:", error);
            });
    }

    const content = document.createElement("div");
    content.className = "incident-card-content";

    const top = document.createElement("div");
    top.className = "incident-card-top";

    const title = document.createElement("h2");
    title.textContent = incident.title;

    const category = document.createElement("span");
    category.className = "incident-category";
    category.textContent = incident.category_name;

    top.append(title, category);

    const description = document.createElement("p");
    description.className = "incident-description";
    description.textContent = incident.description;

    const meta = document.createElement("div");
    meta.className = "incident-meta";

    const location = document.createElement("span");
    location.textContent = incident.location_name
        ? `Location: ${incident.location_name}`
        : "Location not provided";

    const date = document.createElement("span");
    date.textContent = formatIncidentDate(incident.created_at);

    meta.append(location, date);

    if (
        incident.latitude !== null &&
        incident.longitude !== null
    ) {
        const coordinates = document.createElement("span");
        coordinates.textContent =
            `GPS: ${Number(incident.latitude).toFixed(5)}, ${Number(incident.longitude).toFixed(5)}`;
        meta.appendChild(coordinates);
    }

    content.append(top, description, meta);
    card.appendChild(content);

    return card;
}

function renderIncidentList(container, incidents, emptyMessage) {
    container.replaceChildren();

    if (!incidents.length) {
        const empty = document.createElement("div");
        empty.className = "incident-empty";
        empty.textContent = emptyMessage;
        container.appendChild(empty);
        return;
    }

    incidents.forEach((incident) => {
        container.appendChild(createIncidentCard(incident));
    });
}

// ========================================
// BROWSE ALL INCIDENTS
// ========================================

function renderBrowseIncidents() {
    const selectedCategory = browseCategoryFilter.value || "all";

    const filteredIncidents = selectedCategory === "all"
        ? allIncidents
        : allIncidents.filter(
            (incident) => incident.category_id === selectedCategory
        );

    browseCount.textContent =
        `${filteredIncidents.length} incident${filteredIncidents.length === 1 ? "" : "s"}`;

    renderIncidentList(
        incidentFeed,
        filteredIncidents,
        selectedCategory === "all"
            ? "No incidents have been reported yet."
            : "No incidents found in this category."
    );
}

async function loadBrowseIncidents() {
    browseMessage.textContent = "Loading community incidents...";
    incidentFeed.innerHTML = '<p class="incident-loading">Loading reports...</p>';

    try {
        await fetchIncidents();
        browseMessage.textContent = "";
        renderBrowseIncidents();
    } catch (error) {
        console.error("Browse incidents error:", error);
        browseMessage.textContent =
            "Unable to load incidents. Please try again.";
        incidentFeed.replaceChildren();
    }
}

// ========================================
// MY REPORTS
// ========================================

async function loadMyReports() {
    if (!currentUser) return;

    myReportsMessage.textContent = "Loading your reports...";
    myIncidentFeed.innerHTML = '<p class="incident-loading">Loading your reports...</p>';

    try {
        await fetchIncidents();

        const myIncidents = allIncidents.filter(
            (incident) => incident.user_id === currentUser.id
        );

        myReportsMessage.textContent =
            `${myIncidents.length} report${myIncidents.length === 1 ? "" : "s"} submitted by you.`;

        renderIncidentList(
            myIncidentFeed,
            myIncidents,
            "You haven't submitted any incidents yet."
        );
    } catch (error) {
        console.error("My reports error:", error);
        myReportsMessage.textContent =
            "Unable to load your reports. Please try again.";
        myIncidentFeed.replaceChildren();
    }
}

// ========================================
// NOTIFICATION SYSTEM
// ========================================

function getNotificationStorageKey() {
    return currentUser
        ? `watchtower_notifications_${currentUser.id}`
        : null;
}

function loadSavedNotifications() {
    if (!currentUser) return;

    const storageKey = getNotificationStorageKey();

    try {
        notifications = JSON.parse(
            localStorage.getItem(storageKey) || "[]"
        );

        if (!Array.isArray(notifications)) {
            notifications = [];
        }
    } catch (error) {
        console.error("Notification loading error:", error);
        notifications = [];
    }

    renderNotifications();
}

function saveNotifications() {
    const storageKey = getNotificationStorageKey();

    if (!storageKey) return;

    try {
        notifications = notifications.slice(0, MAX_NOTIFICATIONS);

        localStorage.setItem(
            storageKey,
            JSON.stringify(notifications)
        );
    } catch (error) {
        console.error("Notification saving error:", error);
    }
}

// ========================================
// CREATE NOTIFICATION INTERFACE
// ========================================

function createNotificationsUI() {
    if (!dashboardScreen || !currentUser) return;

    if (document.querySelector("#watchtowerNotificationWrapper")) {
        return;
    }

    const wrapper = document.createElement("div");
    wrapper.id = "watchtowerNotificationWrapper";

    wrapper.style.cssText = `
        position: relative;
        display: inline-flex;
        align-items: center;
        margin-left: auto;
        z-index: 1000;
    `;

    notificationButton = document.createElement("button");
    notificationButton.type = "button";
    notificationButton.setAttribute(
        "aria-label",
        "Open notifications"
    );

    notificationButton.style.cssText = `
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 44px;
        height: 44px;
        border: 1px solid rgba(255,255,255,0.15);
        border-radius: 12px;
        background: rgba(255,255,255,0.08);
        color: inherit;
        font-size: 22px;
        cursor: pointer;
    `;

    notificationButton.innerHTML = "&#128276;";

    notificationBadge = document.createElement("span");

    notificationBadge.style.cssText = `
        position: absolute;
        top: -5px;
        right: -5px;
        min-width: 18px;
        height: 18px;
        padding: 0 4px;
        border-radius: 20px;
        background: #ef4444;
        color: white;
        font-size: 11px;
        font-weight: 700;
        display: none;
        align-items: center;
        justify-content: center;
    `;

    notificationButton.appendChild(notificationBadge);

    // Notification panel
    notificationPanel = document.createElement("div");
    notificationPanel.id = "watchtowerNotificationPanel";

    notificationPanel.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: min(360px, calc(100vw - 24px));
        max-height: min(480px, calc(100vh - 24px));
        max-height: min(480px, calc(100dvh - 24px));
        display: none;
        flex-direction: column;
        overflow: hidden;
        box-sizing: border-box;
        padding: 16px;
        background: #172638;
        color: #f1f5f9;
        border: 1px solid #33465d;
        border-radius: 14px;
        box-shadow: 0 16px 45px rgba(0,0,0,0.35);
        z-index: 99998;
    `;

    // Panel header
    const panelHeader = document.createElement("div");

    panelHeader.style.cssText = `
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-shrink: 0;
        padding-bottom: 13px;
        margin-bottom: 12px;
        border-bottom: 1px solid #33465d;
    `;

    const heading = document.createElement("h3");
    heading.textContent = "Notifications";

    heading.style.cssText = `
        margin: 0;
        color: #f8fafc;
        font-size: 17px;
        font-weight: 700;
    `;

    const markAllButton = document.createElement("button");
    markAllButton.type = "button";
    markAllButton.textContent = "Mark all read";

    markAllButton.style.cssText = `
        border: none;
        background: transparent;
        color: #7dd3fc;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
    `;

    markAllButton.addEventListener("click", markAllNotificationsRead);

    panelHeader.append(heading, markAllButton);

    // Notification list
    notificationList = document.createElement("div");
    notificationList.id = "watchtowerNotificationList";

    notificationList.style.cssText = `
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        padding-right: 2px;
    `;

    notificationPanel.append(panelHeader, notificationList);

    wrapper.append(notificationButton, notificationPanel);

    // Position panel within the visible screen.
    function positionNotificationPanel() {
        if (!notificationPanel || notificationPanel.style.display === "none") {
            return;
        }

        const buttonRect = notificationButton.getBoundingClientRect();
        const panelWidth = Math.min(360, window.innerWidth - 24);
        const panelHeight = notificationPanel.offsetHeight;
        const margin = 12;

        let left = buttonRect.right - panelWidth;

        left = Math.max(
            margin,
            Math.min(left, window.innerWidth - panelWidth - margin)
        );

        let top = buttonRect.bottom + 10;

        if (top + panelHeight > window.innerHeight - margin) {
            top = buttonRect.top - panelHeight - 10;
        }

        top = Math.max(
            margin,
            Math.min(top, window.innerHeight - panelHeight - margin)
        );

        notificationPanel.style.left = `${left}px`;
        notificationPanel.style.top = `${top}px`;
    }

    notificationButton.addEventListener("click", (event) => {
        event.stopPropagation();

        const isVisible = notificationPanel.style.display === "flex";

        if (isVisible) {
            notificationPanel.style.display = "none";
        } else {
            renderNotifications();
            notificationPanel.style.display = "flex";

            requestAnimationFrame(positionNotificationPanel);
        }
    });

    notificationPanel.addEventListener("click", (event) => {
        event.stopPropagation();
    });

    document.addEventListener("click", () => {
        if (notificationPanel) {
            notificationPanel.style.display = "none";
        }
    });

    window.addEventListener("resize", positionNotificationPanel);

    // Toast notification
    notificationToast = document.createElement("div");
    notificationToast.id = "watchtowerNotificationToast";

    notificationToast.style.cssText = `
        position: fixed;
        bottom: 24px;
        right: 20px;
        width: min(340px, calc(100vw - 40px));
        box-sizing: border-box;
        padding: 15px 18px;
        background: #172638;
        color: #f8fafc;
        border: 1px solid #33465d;
        border-radius: 12px;
        box-shadow: 0 8px 25px rgba(0,0,0,0.3);
        z-index: 99999;
        opacity: 0;
        transform: translateY(15px);
        transition: all 0.25s ease;
        pointer-events: none;
        font-size: 14px;
    `;

    document.body.appendChild(notificationToast);

    // Add notification control to dashboard header.
    const dashboardHeader = dashboardScreen.querySelector("header");

    if (dashboardHeader) {
        dashboardHeader.appendChild(wrapper);

        dashboardHeader.style.display = "flex";
        dashboardHeader.style.alignItems = "center";
        dashboardHeader.style.flexWrap = "wrap";
        dashboardHeader.style.gap = "12px";
    } else {
        dashboardScreen.prepend(wrapper);
    }

    updateNotificationBadge();
}

// ========================================
// REMOVE NOTIFICATION UI ON LOGOUT
// ========================================

function removeNotificationsUI() {
    document.querySelector("#watchtowerNotificationWrapper")?.remove();
    document.querySelector("#watchtowerNotificationToast")?.remove();

    notificationButton = null;
    notificationBadge = null;
    notificationPanel = null;
    notificationList = null;
    notificationToast = null;

    notifications = [];

    if (notificationToastTimer) {
        clearTimeout(notificationToastTimer);
        notificationToastTimer = null;
    }
}

// ========================================
// UPDATE NOTIFICATION BADGE
// ========================================

function updateNotificationBadge() {
    if (!notificationBadge) return;

    const unreadCount = notifications.filter(
        (notification) => !notification.read
    ).length;

    if (unreadCount > 0) {
        notificationBadge.textContent =
            unreadCount > 9 ? "9+" : unreadCount;

        notificationBadge.style.display = "flex";
    } else {
        notificationBadge.style.display = "none";
    }
}

// ========================================
// RENDER NOTIFICATIONS
// ========================================

function renderNotifications() {
    if (!notificationList) return;

    notificationList.replaceChildren();

    if (!notifications.length) {
        const empty = document.createElement("p");

        empty.textContent =
            "You're all caught up. No notifications yet.";

        empty.style.cssText = `
            color: #94a3b8;
            text-align: center;
            font-size: 13px;
            line-height: 1.6;
            padding: 24px 10px;
            margin: 0;
        `;

        notificationList.appendChild(empty);
        updateNotificationBadge();
        return;
    }

    notifications.forEach((notification) => {
        const item = document.createElement("button");
        item.type = "button";

        item.style.cssText = `
            display: block;
            width: 100%;
            box-sizing: border-box;
            text-align: left;
            padding: 13px;
            margin: 0;
            border: 1px solid ${
                notification.read ? "#33465d" : "#2563a6"
            };
            border-radius: 10px;
            background: ${
                notification.read ? "#1e3045" : "#203e5d"
            };
            cursor: pointer;
            color: #f1f5f9;
            transition: background 0.2s ease, border-color 0.2s ease;
        `;

        item.addEventListener("mouseenter", () => {
            item.style.background = "#2b4058";
        });

        item.addEventListener("mouseleave", () => {
            item.style.background = notification.read
                ? "#1e3045"
                : "#203e5d";
        });

        const title = document.createElement("strong");
        title.textContent = notification.title;

        title.style.cssText = `
            display: block;
            font-size: 13px;
            font-weight: 700;
            margin-bottom: 5px;
            color: #f8fafc;
            line-height: 1.4;
        `;

        const details = document.createElement("span");
        details.textContent = notification.message;

        details.style.cssText = `
            display: block;
            font-size: 12px;
            color: #cbd5e1;
            line-height: 1.6;
            overflow-wrap: anywhere;
        `;

        const date = document.createElement("small");
        date.textContent = formatIncidentDate(
            notification.created_at
        );

        date.style.cssText = `
            display: block;
            margin-top: 8px;
            font-size: 10px;
            color: #94a3b8;
        `;

        item.append(title, details, date);

        item.addEventListener("click", () => {
            markNotificationRead(notification.id);

            if (notificationPanel) {
                notificationPanel.style.display = "none";
            }

            showBrowseScreen();
        });

        notificationList.appendChild(item);
    });

    updateNotificationBadge();
}

// ========================================
// MARK ONE NOTIFICATION AS READ
// ========================================

function markNotificationRead(notificationId) {
    notifications = notifications.map((notification) => {
        if (notification.id === notificationId) {
            return {
                ...notification,
                read: true
            };
        }

        return notification;
    });

    saveNotifications();
    renderNotifications();
}

// ========================================
// MARK ALL NOTIFICATIONS AS READ
// ========================================

function markAllNotificationsRead() {
    notifications = notifications.map((notification) => ({
        ...notification,
        read: true
    }));

    saveNotifications();
    renderNotifications();
}

// ========================================
// DISPLAY TOAST NOTIFICATION
// ========================================

function showNotificationToast(title, message) {
    if (!notificationToast) return;

    notificationToast.innerHTML = "";

    const heading = document.createElement("strong");
    heading.textContent = title;

    heading.style.cssText = `
        display: block;
        font-size: 14px;
        font-weight: 700;
        color: #f8fafc;
    `;

    const details = document.createElement("p");
    details.textContent = message;

    details.style.cssText = `
        margin: 6px 0 0;
        font-size: 13px;
        line-height: 1.5;
        color: #cbd5e1;
    `;

    notificationToast.append(heading, details);

    notificationToast.style.opacity = "1";
    notificationToast.style.transform = "translateY(0)";

    if (notificationToastTimer) {
        clearTimeout(notificationToastTimer);
    }

    notificationToastTimer = setTimeout(() => {
        notificationToast.style.opacity = "0";
        notificationToast.style.transform = "translateY(15px)";
    }, 5000);
}

// ========================================
// ADD NOTIFICATION WHEN NEW INCIDENT ARRIVES
// ========================================

function addIncidentNotification(incident) {
    if (!currentUser || !incident) return;

    // Do not notify the person who submitted the incident.
    if (incident.user_id === currentUser.id) return;

    // Avoid duplicate notifications.
    const alreadyExists = notifications.some(
        (notification) => notification.id === incident.id
    );

    if (alreadyExists) return;

    const category = categories.find(
        (item) => item.id === incident.category_id
    );

    const notification = {
        id: incident.id,
        title: "New community incident",
        message: `${incident.title} — ${
            category?.name || "Uncategorised"
        }`,
        created_at: incident.created_at || new Date().toISOString(),
        read: false
    };

    notifications.unshift(notification);

    saveNotifications();
    renderNotifications();

    showNotificationToast(
        "New incident reported",
        notification.message
    );
}

// ========================================
// REALTIME UPDATES
// ========================================

function subscribeToIncidentUpdates() {
    if (realtimeChannel) {
        supabase.removeChannel(realtimeChannel);
    }

    realtimeChannel = supabase
        .channel("watchtower-incident-feed")
        .on(
            "postgres_changes",
            {
                event: "INSERT",
                schema: "public",
                table: "incidents"
            },
            async (payload) => {
                console.log(
                    "New incident received:",
                    payload.new
                );

                // Notify other users about the new incident.
                addIncidentNotification(payload.new);

                try {
                    await fetchIncidents();

                    if (!browseScreen.hidden) {
                        renderBrowseIncidents();

                        browseMessage.textContent =
                            "The community feed has been updated.";
                    }

                    if (!myReportsScreen.hidden) {
                        await loadMyReports();
                    }
                } catch (error) {
                    console.error(
                        "Realtime refresh error:",
                        error
                    );
                }
            }
        )
        .subscribe((status) => {
            console.log(
                "Incident feed realtime status:",
                status
            );
        });
}

// ========================================
// SIGN OUT
// ========================================

logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;
    logoutButton.textContent = "Signing out...";

    const { error } = await supabase.auth.signOut();

    logoutButton.disabled = false;
    logoutButton.textContent = "Sign out";

    if (error) {
        console.error("Sign out error:", error.message);
    }
});

// ========================================
// AUTHENTICATION STATE
// ========================================

supabase.auth.onAuthStateChange((event, session) => {
    console.log("Authentication event:", event);

    if (session?.user) {
        currentUser = session.user;
        showDashboard(currentUser);

        if (!realtimeChannel) {
            loadCategories().then(() => {
                subscribeToIncidentUpdates();
            });
        }
    } else {
        showAuthScreen();

        if (realtimeChannel) {
            supabase.removeChannel(realtimeChannel);
            realtimeChannel = null;
        }
    }
});

// ========================================
// INITIALIZE APPLICATION
// ========================================

async function initializeApp() {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
        console.error("Session error:", error.message);
        showAuthScreen();
        return;
    }

    if (data.session?.user) {
        currentUser = data.session.user;

        showDashboard(currentUser);

        await loadCategories();

        subscribeToIncidentUpdates();
    } else {
        showAuthScreen();
    }
}

initializeApp();

console.log("Watchtower application initialized.");
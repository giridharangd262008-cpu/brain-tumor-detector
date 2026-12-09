document.addEventListener("DOMContentLoaded", () => {
    // --- Authentication & User State ---
    let currentUser = null;
    let currentAnalysisData = null;
    let selectedFile = null;
    let comparePrevFile = null;
    let compareCurrFile = null;

    // --- DOM Elements ---
    // Auth & Layout
    const loginScreen = document.getElementById("login-screen");
    const appContainer = document.getElementById("app-container");
    const loginForm = document.getElementById("login-form");
    const loginUsernameInput = document.getElementById("login-username");
    const loginPasswordInput = document.getElementById("login-password");
    const loginError = document.getElementById("login-error");
    const loginBtn = document.getElementById("login-btn");
    const logoutBtn = document.getElementById("logout-btn");
    const userBadge = document.getElementById("user-badge");
    const demoPillBtns = document.querySelectorAll(".demo-pill-btn");

    // Admin Console
    const navAdminBtn = document.getElementById("nav-admin-btn");
    const registerForm = document.getElementById("register-form");
    const regUsernameInput = document.getElementById("reg-username");
    const regPasswordInput = document.getElementById("reg-password");
    const regRoleSelect = document.getElementById("reg-role");
    const regMsg = document.getElementById("register-msg");
    const regBtn = document.getElementById("reg-btn");

    // Tab Navigation
    const navButtons = document.querySelectorAll(".nav-btn");
    const tabContents = document.querySelectorAll(".tab-content");

    // Tab 1: Analysis Portal
    const uploadForm = document.getElementById("upload-form");
    const dropZone = document.getElementById("drop-zone");
    const fileInput = document.getElementById("file-input");
    const previewContainer = document.getElementById("preview-container");
    const imagePreview = document.getElementById("image-preview");
    const removeImgBtn = document.getElementById("remove-img-btn");
    const analyzeBtn = document.getElementById("analyze-btn");
    const templateButtons = document.querySelectorAll(".template-btn");
    const syntheticCanvas = document.getElementById("synthetic-mri-canvas");

    // Header & Controls
    const themeToggleBtn = document.getElementById("theme-toggle-btn");
    const dictateBtn = document.getElementById("dictate-btn");
    const doctorNotes = document.getElementById("doctor-notes");

    // Results Display
    const resultsPlaceholder = document.getElementById("results-placeholder");
    const resultsDisplay = document.getElementById("results-display");
    const oodAlert = document.getElementById("ood-alert");
    const oodAlertText = document.getElementById("ood-alert-text");
    const summaryPrediction = document.getElementById("summary-prediction");
    const summarySeverity = document.getElementById("summary-severity");
    const summaryRecist = document.getElementById("summary-recist");
    const metricConfidence = document.getElementById("metric-confidence");
    const metricOccupancy = document.getElementById("metric-occupancy");
    const metricSize = document.getElementById("metric-size");
    const metricVolumetric = document.getElementById("metric-volumetric");
    const metricLobe = document.getElementById("metric-lobe");
    const viewerImg = document.getElementById("viewer-img");
    const pacsViewport = document.getElementById("pacs-viewport");
    const viewerTabBtns = document.querySelectorAll(".viewer-tab-btn");
    const xaiProbBars = document.getElementById("xai-prob-bars");
    const downloadPdfBtn = document.getElementById("download-pdf-btn");
    const clearResultsBtn = document.getElementById("clear-results-btn");

    // Anatomical Lobe Elements
    const lobeBadge = document.getElementById("lobe-badge");
    const lobeInfoTitle = document.getElementById("lobe-info-title");
    const lobeInfoDesc = document.getElementById("lobe-info-desc");
    const lesionMarker = document.getElementById("lesion-marker");
    const lobeRegions = document.querySelectorAll(".lobe-region");

    // Multi-Slice 3D Stack Elements
    const multisliceContainer = document.getElementById("multislice-container");
    const sliceSlider = document.getElementById("slice-slider");
    const sliceIndicator = document.getElementById("slice-indicator");

    // PACS Workstation Tools Elements
    const pacsInvertBtn = document.getElementById("pacs-invert-btn");
    const pacsCaliperBtn = document.getElementById("pacs-caliper-btn");
    const pacsClearCaliperBtn = document.getElementById("pacs-clear-caliper-btn");
    const pacsZoomIn = document.getElementById("pacs-zoom-in");
    const pacsZoomOut = document.getElementById("pacs-zoom-out");
    const pacsResetBtn = document.getElementById("pacs-reset-btn");
    const pacsBrightness = document.getElementById("pacs-brightness");
    const pacsContrast = document.getElementById("pacs-contrast");
    const pacsBrightnessVal = document.getElementById("pacs-brightness-val");
    const pacsContrastVal = document.getElementById("pacs-contrast-val");
    const caliperOverlay = document.getElementById("caliper-overlay");
    const caliperTooltip = document.getElementById("caliper-tooltip");
    const caliperMeasurementBadge = document.getElementById("caliper-measurement-badge");

    // DICOM & Clinical Impression Elements
    const dicomMetadataCard = document.getElementById("dicom-metadata-card");
    const dicomTagsGrid = document.getElementById("dicom-tags-grid");
    const impressionPrimary = document.getElementById("impression-primary");
    const impressionFindings = document.getElementById("impression-findings");
    const impressionRecommendations = document.getElementById("impression-recommendations");
    const copyImpressionBtn = document.getElementById("copy-impression-btn");

    // Longitudinal Trajectory Canvas
    const patientTrajectoryCanvas = document.getElementById("patient-trajectory-canvas");

    // Grad-CAM Slider Opacity Overlay
    const heatmapSliderContainer = document.getElementById("heatmap-slider-container");
    const opacitySlider = document.getElementById("opacity-slider");
    const opacityVal = document.getElementById("opacity-val");
    const blendRawImg = document.getElementById("blend-raw-img");
    const blendHeatmapImg = document.getElementById("blend-heatmap-img");

    // --- PACS State ---
    let pacsState = {
        isInverted: false,
        brightness: 100,
        contrast: 100,
        zoom: 1.0,
        panX: 0,
        panY: 0,
        isCaliperActive: false,
        caliperPoints: [] // [{x, y}]
    };

    // --- Dark Room Mode Management ---
    let currentTheme = localStorage.getItem("neuroscan_theme") || "light";
    document.documentElement.setAttribute("data-theme", currentTheme);
    function updateThemeBtn() {
        if (themeToggleBtn) {
            themeToggleBtn.textContent = currentTheme === "dark" ? "☀️ Light Mode" : "🌙 Dark Mode";
        }
    }
    updateThemeBtn();
    if (themeToggleBtn) {
        themeToggleBtn.addEventListener("click", () => {
            currentTheme = currentTheme === "dark" ? "light" : "dark";
            document.documentElement.setAttribute("data-theme", currentTheme);
            localStorage.setItem("neuroscan_theme", currentTheme);
            updateThemeBtn();
        });
    }

    // --- Voice Dictation (Web Speech API) ---
    if (dictateBtn && doctorNotes) {
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
            const recognizer = new SpeechRec();
            recognizer.continuous = false;
            recognizer.interimResults = false;
            recognizer.lang = 'en-US';
            let isDictating = false;

            recognizer.onstart = () => {
                isDictating = true;
                dictateBtn.classList.add("recording");
                dictateBtn.innerHTML = "🔴 Listening...";
            };
            recognizer.onresult = (e) => {
                const text = e.results[0][0].transcript;
                doctorNotes.value += (doctorNotes.value ? " " : "") + text;
            };
            recognizer.onerror = () => {
                isDictating = false;
                dictateBtn.classList.remove("recording");
                dictateBtn.innerHTML = "🎙️ Dictate";
            };
            recognizer.onend = () => {
                isDictating = false;
                dictateBtn.classList.remove("recording");
                dictateBtn.innerHTML = "🎙️ Dictate";
            };
            dictateBtn.addEventListener("click", () => {
                if (isDictating) recognizer.stop();
                else recognizer.start();
            });
        } else {
            dictateBtn.style.display = "none";
        }
    }

    // Tab 2: Scan Comparison
    const compareForm = document.getElementById("compare-form");
    const compareDropPrev = document.getElementById("compare-drop-prev");
    const compareDropCurr = document.getElementById("compare-drop-curr");
    const comparePrevInput = document.getElementById("compare-prev-file");
    const compareCurrInput = document.getElementById("compare-curr-file");
    const runCompareBtn = document.getElementById("run-compare-btn");
    const loadDbBtn = document.getElementById("compare-load-db-btn");
    const comparisonResults = document.getElementById("comparison-results");
    const growthVal = document.getElementById("comparison-growth-val");
    const growthDesc = document.getElementById("comparison-growth-desc");
    const compPrevImg = document.getElementById("compare-prev-img");
    const compCurrImg = document.getElementById("compare-curr-img");
    const compPrevDiag = document.getElementById("compare-prev-diag");
    const compPrevSize = document.getElementById("compare-prev-size");
    const compPrevOccupancy = document.getElementById("compare-prev-occupancy");
    const compCurrDiag = document.getElementById("compare-curr-diag");
    const compCurrSize = document.getElementById("compare-curr-size");
    const compCurrOccupancy = document.getElementById("compare-curr-occupancy");

    // Tab 3: History Log
    const historySearchInput = document.getElementById("history-search-input");
    const refreshHistoryBtn = document.getElementById("refresh-history-btn");
    const historyTableBody = document.getElementById("history-table-body");
    const historyAccessNotice = document.getElementById("history-access-notice");

    // --- Authentication Functions ---
    function checkAuthStatus() {
        fetch("/api/me")
        .then(res => res.json())
        .then(data => {
            if (data.authenticated && data.user) {
                currentUser = data.user;
                loginScreen.style.display = "none";
                appContainer.style.display = "block";
                
                // Set Header Badge
                const roleUpper = currentUser.role.toUpperCase();
                const icon = currentUser.role === 'admin' ? '🛡️' : '👨‍⚕️';
                userBadge.textContent = `${icon} ${currentUser.username} (${roleUpper})`;

                // Show/hide admin console navigation
                if (currentUser.role === 'admin') {
                    navAdminBtn.style.display = "flex";
                    if (historyAccessNotice) {
                        historyAccessNotice.textContent = "Showing all patient scan records across all clinicians (Admin Directory View).";
                    }
                } else {
                    navAdminBtn.style.display = "none";
                    if (historyAccessNotice) {
                        historyAccessNotice.textContent = `Showing scans created by Dr. ${currentUser.username} (Doctor Personal View).`;
                    }
                    // If doctor was on admin tab, switch back to analysis tab
                    if (document.getElementById("admin-tab").classList.contains("active")) {
                        switchTab("analysis-tab");
                    }
                }
            } else {
                currentUser = null;
                loginScreen.style.display = "flex";
                appContainer.style.display = "none";
            }
        })
        .catch(err => {
            console.error("Auth status check failed:", err);
            currentUser = null;
            loginScreen.style.display = "flex";
            appContainer.style.display = "none";
        });
    }

    // Login Form Submit
    loginForm.addEventListener("submit", (e) => {
        e.preventDefault();
        
        const username = loginUsernameInput.value.trim();
        const password = loginPasswordInput.value.trim();

        if (!username || !password) return;

        loginBtn.disabled = true;
        loginBtn.querySelector(".btn-text").textContent = "Logging in...";
        loginBtn.querySelector(".spinner").style.display = "inline-block";
        loginError.style.display = "none";

        fetch("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        })
        .then(res => {
            if (!res.ok) {
                return res.json().then(err => { throw new Error(err.error || "Login failed"); });
            }
            return res.json();
        })
        .then(data => {
            loginUsernameInput.value = "";
            loginPasswordInput.value = "";
            checkAuthStatus();
        })
        .catch(err => {
            loginError.textContent = err.message;
            loginError.style.display = "block";
        })
        .finally(() => {
            loginBtn.disabled = false;
            loginBtn.querySelector(".btn-text").textContent = "Log In to Portal";
            loginBtn.querySelector(".spinner").style.display = "none";
        });
    });

    // Demo Pills Quick Fill & Submit
    demoPillBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            loginUsernameInput.value = btn.getAttribute("data-user");
            loginPasswordInput.value = btn.getAttribute("data-pass");
            loginForm.requestSubmit();
        });
    });

    // Logout Action
    logoutBtn.addEventListener("click", () => {
        fetch("/api/logout", { method: "POST" })
        .then(() => checkAuthStatus())
        .catch(err => console.error(err));
    });

    // Admin Account Registration Form
    registerForm.addEventListener("submit", (e) => {
        e.preventDefault();

        const username = regUsernameInput.value.trim();
        const password = regPasswordInput.value.trim();
        const role = regRoleSelect.value;

        if (!username || !password) return;

        regBtn.disabled = true;
        regBtn.querySelector(".btn-text").textContent = "Registering...";
        regBtn.querySelector(".spinner").style.display = "inline-block";
        regMsg.style.display = "none";

        fetch("/api/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password, role })
        })
        .then(res => {
            if (!res.ok) {
                return res.json().then(err => { throw new Error(err.error || "Registration failed"); });
            }
            return res.json();
        })
        .then(data => {
            regMsg.className = "alert-box alert-success";
            regMsg.textContent = data.message;
            regMsg.style.display = "block";
            regUsernameInput.value = "";
            regPasswordInput.value = "";
        })
        .catch(err => {
            regMsg.className = "alert-box alert-danger";
            regMsg.textContent = err.message;
            regMsg.style.display = "block";
        })
        .finally(() => {
            regBtn.disabled = false;
            regBtn.querySelector(".btn-text").textContent = "Register User Account";
            regBtn.querySelector(".spinner").style.display = "none";
        });
    });

    // --- Tab Navigation ---
    function switchTab(tabId) {
        navButtons.forEach(b => b.classList.remove("active"));
        tabContents.forEach(c => c.classList.remove("active"));

        const targetBtn = Array.from(navButtons).find(b => b.getAttribute("data-tab") === tabId);
        if (targetBtn) targetBtn.classList.add("active");

        const targetContent = document.getElementById(tabId);
        if (targetContent) targetContent.classList.add("active");

        if (tabId === "history-tab") {
            loadHistoryLog();
        }
    }

    navButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            const tabId = btn.getAttribute("data-tab");
            switchTab(tabId);
        });
    });

    // --- Drag and Drop File Upload Event Handlers ---
    function setupDragAndDrop(zone, input, onFileSelect) {
        zone.addEventListener("click", () => input.click());
        
        zone.addEventListener("dragover", (e) => {
            e.preventDefault();
            zone.classList.add("dragover");
        });
        
        zone.addEventListener("dragleave", () => {
            zone.classList.remove("dragover");
        });
        
        zone.addEventListener("drop", (e) => {
            e.preventDefault();
            zone.classList.remove("dragover");
            
            if (e.dataTransfer.files.length > 0) {
                const file = e.dataTransfer.files[0];
                if (validateImageFile(file)) {
                    onFileSelect(file);
                }
            }
        });

        input.addEventListener("change", () => {
            if (input.files.length > 0) {
                const file = input.files[0];
                if (validateImageFile(file)) {
                    onFileSelect(file);
                }
            }
        });
    }

    function validateImageFile(file) {
        const isDcm = file.name.toLowerCase().endsWith(".dcm") || file.type === "application/dicom";
        const allowedTypes = ["image/png", "image/jpeg", "image/jpg"];
        if (!allowedTypes.includes(file.type) && !isDcm) {
            alert("Error: Unsupported file format. Please upload a PNG, JPG, or DICOM (.dcm) scan.");
            return false;
        }
        if (file.size > 25 * 1024 * 1024) {
            alert("Error: File size exceeds the 25MB limit.");
            return false;
        }
        return true;
    }

    // Set up TABS uploads
    setupDragAndDrop(dropZone, fileInput, (file) => {
        selectedFile = file;
        showImagePreview(file, imagePreview, previewContainer, dropZone);
    });

    setupDragAndDrop(compareDropPrev, comparePrevInput, (file) => {
        comparePrevFile = file;
        showCompareThumb(file, compareDropPrev);
    });

    setupDragAndDrop(compareDropCurr, compareCurrInput, (file) => {
        compareCurrFile = file;
        showCompareThumb(file, compareDropCurr);
    });

    function showImagePreview(file, imgElement, container, zone) {
        if (file.name.toLowerCase().endsWith(".dcm")) {
            const canvas = document.createElement("canvas");
            canvas.width = 400; canvas.height = 400;
            const ctx = canvas.getContext("2d");
            ctx.fillStyle = "#0f172a";
            ctx.fillRect(0, 0, 400, 400);
            ctx.fillStyle = "#38bdf8";
            ctx.font = "bold 24px 'Outfit', sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("🏥 DICOM MRI DATASET", 200, 180);
            ctx.fillStyle = "#94a3b8";
            ctx.font = "14px 'Inter', sans-serif";
            ctx.fillText(file.name, 200, 220);
            ctx.fillText(`Ready for Clinical Ingestion (${(file.size/1024).toFixed(1)} KB)`, 200, 250);
            imgElement.src = canvas.toDataURL("image/png");
            container.style.display = "block";
            zone.style.display = "none";
            return;
        }
        const reader = new FileReader();
        reader.onload = (e) => {
            imgElement.src = e.target.result;
            container.style.display = "block";
            zone.style.display = "none";
        };
        reader.readAsDataURL(file);
    }

    function showCompareThumb(file, zone) {
        const thumbContainer = zone.querySelector(".compare-thumb-container");
        const thumbImg = zone.querySelector(".compare-thumb");
        const textP = zone.querySelector("p");
        
        if (file.name.toLowerCase().endsWith(".dcm")) {
            const canvas = document.createElement("canvas");
            canvas.width = 150; canvas.height = 150;
            const ctx = canvas.getContext("2d");
            ctx.fillStyle = "#0f172a";
            ctx.fillRect(0, 0, 150, 150);
            ctx.fillStyle = "#38bdf8";
            ctx.font = "bold 13px 'Outfit', sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("DICOM (.dcm)", 75, 75);
            thumbImg.src = canvas.toDataURL("image/png");
            thumbContainer.style.display = "block";
            textP.style.display = "none";
            return;
        }
        const reader = new FileReader();
        reader.onload = (e) => {
            const thumbContainer = zone.querySelector(".compare-thumb-container");
            const thumbImg = zone.querySelector(".compare-thumb");
            thumbImg.src = e.target.result;
            thumbContainer.style.display = "block";
            zone.querySelector("p").style.display = "none";
            zone.querySelector(".box-icon").style.display = "none";
        };
        reader.readAsDataURL(file);
    }

    removeImgBtn.addEventListener("click", () => {
        selectedFile = null;
        fileInput.value = "";
        previewContainer.style.display = "none";
        dropZone.style.display = "block";
    });

    // --- Synthetic Generator: Drawing Mock MRI Brain Scans ---
    function generateSyntheticMRI(tumorType) {
        const ctx = syntheticCanvas.getContext("2d");
        const w = syntheticCanvas.width;
        const h = syntheticCanvas.height;

        // 1. Black background
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, w, h);

        // 2. Outer Skull Ellipse (Gray)
        ctx.fillStyle = "#334155";
        ctx.beginPath();
        ctx.ellipse(w/2, h/2, w*0.4, h*0.45, 0, 0, 2*Math.PI);
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#e2e8f0";
        ctx.stroke();

        // 3. Inner Brain Matter (Textured Gray)
        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.ellipse(w/2, h/2, w*0.36, h*0.41, 0, 0, 2*Math.PI);
        ctx.fill();

        // Draw internal ventricles
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.ellipse(w/2 - 15, h/2 - 10, 8, 25, Math.PI / 12, 0, 2*Math.PI);
        ctx.ellipse(w/2 + 15, h/2 - 10, 8, 25, -Math.PI / 12, 0, 2*Math.PI);
        ctx.fill();

        // Add brain tissue texture lines
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 8; i++) {
            ctx.beginPath();
            ctx.arc(w/2 + (i-4)*8, h/2 - 40, 25, 0, Math.PI, true);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(w/2 + (i-4)*8, h/2 + 45, 25, 0, Math.PI, false);
            ctx.stroke();
        }

        // 4. Draw Hyperintense Tumor Circle if not healthy
        if (tumorType !== "Healthy") {
            let tx = w/2, ty = h/2, r = 22;
            
            if (tumorType === "Glioma") {
                tx = w/2 - 30;
                ty = h/2 - 35;
                r = 24;
            } else if (tumorType === "Meningioma") {
                tx = w/2 + 45;
                ty = h/2 - 45;
                r = 18;
            } else if (tumorType === "Pituitary") {
                tx = w/2;
                ty = h/2 + 50;
                r = 13;
            }

            const grad = ctx.createRadialGradient(tx, ty, 2, tx, ty, r);
            grad.addColorStop(0, "#ffffff");
            grad.addColorStop(0.3, "#e2e8f0");
            grad.addColorStop(0.75, "#64748b");
            grad.addColorStop(1, "transparent");

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(tx, ty, r, 0, 2*Math.PI);
            ctx.fill();

            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(tx + 2, ty - 2, r * 0.35, 0, 2*Math.PI);
            ctx.fill();
        }

        return new Promise((resolve) => {
            syntheticCanvas.toBlob((blob) => {
                resolve(blob);
            }, "image/png");
        });
    }

    // Template Button Handler
    templateButtons.forEach(btn => {
        btn.addEventListener("click", async () => {
            const type = btn.getAttribute("data-type");
            
            const mriBlob = await generateSyntheticMRI(type);
            const fileName = `synthetic_${type.toLowerCase()}_scan.png`;
            selectedFile = new File([mriBlob], fileName, { type: "image/png" });
            
            imagePreview.src = syntheticCanvas.toDataURL("image/png");
            previewContainer.style.display = "block";
            dropZone.style.display = "none";

            document.getElementById("patient-id").value = `PT-${Math.floor(10000 + Math.random() * 90000)}`;
            
            const firstNames = ["James", "Emma", "Robert", "Sophia", "Michael", "Olivia", "David", "Isabella"];
            const lastNames = ["Smith", "Johnson", "Williams", "Brown", "Jones", "Miller", "Davis", "Wilson"];
            const rFirst = firstNames[Math.floor(Math.random() * firstNames.length)];
            const rLast = lastNames[Math.floor(Math.random() * lastNames.length)];
            
            document.getElementById("patient-name").value = `${rFirst} ${rLast}`;
            document.getElementById("patient-age").value = Math.floor(25 + Math.random() * 55);
            document.getElementById("patient-gender").value = Math.random() > 0.5 ? "Male" : "Female";
            
            const notesMap = {
                "Healthy": "Routine screening. Patient reports occasional tension headaches but no focal neurological deficits.",
                "Glioma": "Patient presents with progressive headaches, speech difficulty, and recent onset of seizure activity.",
                "Meningioma": "Patient complaining of mild visual disturbances and localized cranial pressure. Scan shows extra-axial mass.",
                "Pituitary": "Patient presenting with hormonal imbalances, fatigue, and bilateral temporal hemianopia (peripheral vision loss)."
            };
            document.getElementById("doctor-notes").value = notesMap[type];
        });
    });

    // --- API Request: Running Tumor Classification ---
    uploadForm.addEventListener("submit", (e) => {
        e.preventDefault();
        
        if (!selectedFile) {
            alert("Error: Please upload or select an MRI scan file first.");
            return;
        }

        const submitBtnText = analyzeBtn.querySelector(".btn-text");
        const spinner = analyzeBtn.querySelector(".spinner");
        submitBtnText.textContent = "Analyzing Scan...";
        spinner.style.display = "inline-block";
        analyzeBtn.disabled = true;

        const formData = new FormData();
        formData.append("image", selectedFile);
        formData.append("patient_id", document.getElementById("patient-id").value);
        formData.append("name", document.getElementById("patient-name").value);
        formData.append("age", document.getElementById("patient-age").value);
        formData.append("gender", document.getElementById("patient-gender").value);
        formData.append("notes", document.getElementById("doctor-notes").value);

        fetch("/api/predict", {
            method: "POST",
            body: formData
        })
        .then(response => {
            if (response.status === 401) {
                checkAuthStatus();
                throw new Error("Session expired. Please log in again.");
            }
            if (!response.ok) {
                return response.json().then(err => { throw new Error(err.error || "Server Error"); });
            }
            return response.json();
        })
        .then(data => {
            currentAnalysisData = data;
            renderAnalysisResults(data);
        })
        .catch(error => {
            console.error("Analysis Error:", error);
            alert(`Analysis failed: ${error.message}`);
        })
        .finally(() => {
            submitBtnText.textContent = "Run Neural Analysis";
            spinner.style.display = "none";
            analyzeBtn.disabled = false;
        });
    });

    // --- Render Results UI ---
    function renderAnalysisResults(data) {
        resultsPlaceholder.style.display = "none";
        resultsDisplay.style.display = "block";

        // Image Validity / OOD Alert
        if (oodAlert) {
            if (data.is_valid_mri === false && data.ood_warning) {
                oodAlert.style.display = "flex";
                if (oodAlertText) oodAlertText.textContent = data.ood_warning;
            } else {
                oodAlert.style.display = "none";
            }
        }

        summaryPrediction.textContent = data.prediction;
        
        summarySeverity.className = "risk-badge";
        if (data.severity === "High Risk") {
            summarySeverity.classList.add("badge-high");
            summarySeverity.textContent = "High Risk";
        } else if (data.severity === "Medium Risk") {
            summarySeverity.classList.add("badge-medium");
            summarySeverity.textContent = "Medium Risk";
        } else {
            summarySeverity.classList.add("badge-normal");
            summarySeverity.textContent = data.severity;
        }

        // Render RECIST 1.1 Progression Badge
        if (summaryRecist) {
            const recist = data.recist_status || "Baseline Scan";
            summaryRecist.textContent = recist;
            summaryRecist.className = "recist-badge";
            if (recist.includes("PD") || recist.includes("Progression") || recist.includes("New Lesion")) {
                summaryRecist.classList.add("badge-recist-pd");
            } else if (recist.includes("PR") || recist.includes("Reduction")) {
                summaryRecist.classList.add("badge-recist-pr");
            } else if (recist.includes("CR") || recist.includes("Response")) {
                summaryRecist.classList.add("badge-recist-cr");
            } else if (recist.includes("SD") || recist.includes("Stable")) {
                summaryRecist.classList.add("badge-recist-sd");
            } else {
                summaryRecist.classList.add("badge-recist-baseline");
            }
        }

        metricConfidence.textContent = `${data.confidence}%`;
        metricOccupancy.textContent = `${data.occupancy}%`;
        metricSize.textContent = `${data.area_cm2} cm²`;
        if (metricVolumetric) metricVolumetric.textContent = `${data.volumetric_3d_cm3 || 0} cm³`;
        metricLobe.textContent = data.lobe;

        // Update Anatomical Brain Lobe Map
        updateBrainLobeMap(data.lobe, data.prediction);

        viewerTabBtns.forEach(b => b.classList.remove("active"));
        const firstTab = viewerTabBtns[0];
        firstTab.classList.add("active");
        
        viewerImg.src = data.raw_image;
        heatmapSliderContainer.style.display = "none";
        if (multisliceContainer) multisliceContainer.style.display = "none";

        // Render DICOM Acquisition Inspector (if scan is DICOM)
        if (data.dicom_meta && data.dicom_meta.is_dicom) {
            dicomMetadataCard.style.display = "block";
            dicomTagsGrid.innerHTML = `
                <div class="dicom-tag-item"><span class="tag-label">Patient ID</span><span class="tag-value">${data.dicom_meta.patient_id}</span></div>
                <div class="dicom-tag-item"><span class="tag-label">Modality / Field</span><span class="tag-value">${data.dicom_meta.modality} (${data.dicom_meta.magnetic_field_strength})</span></div>
                <div class="dicom-tag-item"><span class="tag-label">Slice Thickness</span><span class="tag-value">${data.dicom_meta.slice_thickness}</span></div>
                <div class="dicom-tag-item"><span class="tag-label">Pixel Spacing</span><span class="tag-value">${data.dicom_meta.pixel_spacing}</span></div>
                <div class="dicom-tag-item"><span class="tag-label">Series Protocol</span><span class="tag-value">${data.dicom_meta.series_description}</span></div>
                <div class="dicom-tag-item"><span class="tag-label">Matrix Resolution</span><span class="tag-value">${data.dicom_meta.dimensions}</span></div>
            `;
        } else {
            dicomMetadataCard.style.display = "none";
        }

        // Render Automated Radiologist Clinical Impression & Action Plan
        if (data.clinical_impression) {
            impressionPrimary.textContent = data.clinical_impression.primary || "N/A";
            impressionFindings.textContent = data.clinical_impression.findings || "N/A";
            impressionRecommendations.innerHTML = "";
            const recs = data.clinical_impression.recommendations || [];
            recs.forEach(r => {
                const li = document.createElement("li");
                li.textContent = r;
                impressionRecommendations.appendChild(li);
            });
        }

        // Reset PACS Viewport and Caliper
        resetPacsViewport();
        clearCaliper();
        setTimeout(initCaliperCanvas, 150);

        xaiProbBars.innerHTML = "";
        
        const barColors = {
            "Glioma": "bar-glioma",
            "Meningioma": "bar-meningioma",
            "Pituitary Tumor": "bar-pituitary",
            "Healthy (No Tumor)": "bar-healthy"
        };

        for (const [className, prob] of Object.entries(data.probabilities)) {
            const probItem = document.createElement("div");
            probItem.className = "prob-item";
            
            const colorClass = barColors[className] || "bar-healthy";
            
            probItem.innerHTML = `
                <div class="prob-row">
                    <span>${className}</span>
                    <span>${prob}%</span>
                </div>
                <div class="prob-bar-container">
                    <div class="prob-bar ${colorClass}" style="width: ${prob}%"></div>
                </div>
            `;
            xaiProbBars.appendChild(probItem);
        }

        downloadPdfBtn.href = `/api/download_report/${data.scan_id}`;
    }

    // --- Anatomical Brain Lobe Map Updater ---
    function updateBrainLobeMap(lobeName, prediction) {
        if (!lobeRegions) return;
        lobeRegions.forEach(r => r.classList.remove("active-lobe"));
        if (!lobeName || lobeName.includes("Healthy") || prediction.includes("Healthy")) {
            if (lobeBadge) lobeBadge.textContent = "Normal Cerebral Anatomy";
            if (lobeInfoTitle) lobeInfoTitle.textContent = "Status: Healthy (No Neoplasm)";
            if (lobeInfoDesc) lobeInfoDesc.textContent = "All cerebral lobes, ventricles, and sellar structures demonstrate normal symmetry and parenchymal signal intensity.";
            if (lesionMarker) lesionMarker.style.display = "none";
            return;
        }

        let targetId = "lobe-left-frontal";
        let targetX = 110, targetY = 65;
        let desc = "Responsible for motor control, executive reasoning, planning, and expressive language.";

        if (lobeName.includes("Pituitary") || lobeName.includes("Sellar")) {
            targetId = "lobe-pituitary";
            targetX = 160; targetY = 115;
            desc = "Sellar / suprasellar fossa enclosing pituitary gland and adjacent to optic chiasm and cavernous sinuses.";
        } else if (lobeName.includes("Right Frontal")) {
            targetId = "lobe-right-frontal";
            targetX = 210; targetY = 65;
            desc = "Responsible for spatial reasoning, social behavior, impulse control, and motor initiation.";
        } else if (lobeName.includes("Left Temporal") || lobeName.includes("Left Parietal")) {
            targetId = "lobe-left-parietal";
            targetX = 105; targetY = 130;
            desc = "Primary language comprehension (Wernicke's area), sensory integration, auditory processing.";
        } else if (lobeName.includes("Right Temporal") || lobeName.includes("Right Parietal")) {
            targetId = "lobe-right-parietal";
            targetX = 215; targetY = 130;
            desc = "Visuospatial perception, non-verbal memory, emotional face processing.";
        } else if (lobeName.includes("Occipital")) {
            targetId = lobeName.includes("Left") ? "lobe-left-occipital" : "lobe-right-occipital";
            targetX = lobeName.includes("Left") ? 110 : 210; targetY = 180;
            desc = "Primary visual cortex (Brodmann area 17), visual pattern recognition.";
        }

        const el = document.getElementById(targetId);
        if (el) el.classList.add("active-lobe");
        if (lobeBadge) lobeBadge.textContent = lobeName;
        if (lobeInfoTitle) lobeInfoTitle.textContent = `Focal Region: ${lobeName}`;
        if (lobeInfoDesc) lobeInfoDesc.textContent = desc;
        if (lesionMarker) {
            lesionMarker.setAttribute("cx", targetX);
            lesionMarker.setAttribute("cy", targetY);
            lesionMarker.style.display = "block";
        }
    }

    // --- Interactive Image Viewer Controls ---
    viewerTabBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            if (!currentAnalysisData) return;
            
            viewerTabBtns.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            
            const view = btn.getAttribute("data-view");

            if (view === "raw") {
                viewerImg.src = currentAnalysisData.raw_image;
                heatmapSliderContainer.style.display = "none";
                if (multisliceContainer) multisliceContainer.style.display = "none";
            } else if (view === "contour") {
                viewerImg.src = currentAnalysisData.contour_image;
                heatmapSliderContainer.style.display = "none";
                if (multisliceContainer) multisliceContainer.style.display = "none";
            } else if (view === "gradcam_plus") {
                viewerImg.src = currentAnalysisData.gradcam_plus_image || currentAnalysisData.heatmap_image;
                heatmapSliderContainer.style.display = "none";
                if (multisliceContainer) multisliceContainer.style.display = "none";
            } else if (view === "multislice") {
                heatmapSliderContainer.style.display = "none";
                if (multisliceContainer) multisliceContainer.style.display = "block";
                const stack = currentAnalysisData.multislice_stack || [currentAnalysisData.raw_image];
                if (sliceSlider) {
                    sliceSlider.max = stack.length;
                    sliceSlider.value = Math.min(6, stack.length);
                    viewerImg.src = stack[parseInt(sliceSlider.value) - 1];
                    if (sliceIndicator) sliceIndicator.textContent = `Slice ${sliceSlider.value}/${stack.length} (Z=${(sliceSlider.value - 1) * 3}mm)`;
                }
            } else if (view === "heatmap") {
                viewerImg.src = currentAnalysisData.heatmap_image;
                heatmapSliderContainer.style.display = "flex";
                if (multisliceContainer) multisliceContainer.style.display = "none";
                
                blendRawImg.src = currentAnalysisData.raw_image;
                blendHeatmapImg.src = currentAnalysisData.heatmap_image;
                
                setupOpacityBlending();
            }
        });
    });

    if (sliceSlider) {
        sliceSlider.addEventListener("input", (e) => {
            const idx = parseInt(e.target.value) - 1;
            const stack = currentAnalysisData?.multislice_stack;
            if (stack && stack[idx]) {
                viewerImg.src = stack[idx];
                if (sliceIndicator) sliceIndicator.textContent = `Slice ${idx + 1}/${stack.length} (Z=${idx * 3}mm)`;
            }
        });
    }

    if (pacsViewport) {
        pacsViewport.addEventListener("wheel", (e) => {
            const activeTab = document.querySelector(".viewer-tab-btn.active");
            if (activeTab && activeTab.getAttribute("data-view") === "multislice" && currentAnalysisData?.multislice_stack) {
                e.preventDefault();
                const stack = currentAnalysisData.multislice_stack;
                let curr = parseInt(sliceSlider.value);
                if (e.deltaY > 0 && curr < stack.length) curr++;
                else if (e.deltaY < 0 && curr > 1) curr--;
                sliceSlider.value = curr;
                viewerImg.src = stack[curr - 1];
                if (sliceIndicator) sliceIndicator.textContent = `Slice ${curr}/${stack.length} (Z=${(curr - 1) * 3}mm)`;
            }
        });
    }

    // --- PACS Radiology Tools Implementation ---
    function updatePacsFilters() {
        const inv = pacsState.isInverted ? "invert(1) " : "";
        viewerImg.style.filter = `${inv}brightness(${pacsState.brightness}%) contrast(${pacsState.contrast}%)`;
    }

    function updatePacsTransform() {
        viewerImg.style.transform = `scale(${pacsState.zoom}) translate(${pacsState.panX}px, ${pacsState.panY}px)`;
    }

    function resetPacsViewport() {
        pacsState.isInverted = false;
        pacsState.brightness = 100;
        pacsState.contrast = 100;
        pacsState.zoom = 1.0;
        pacsState.panX = 0;
        pacsState.panY = 0;
        if (pacsBrightness) pacsBrightness.value = 100;
        if (pacsContrast) pacsContrast.value = 100;
        if (pacsBrightnessVal) pacsBrightnessVal.textContent = "100%";
        if (pacsContrastVal) pacsContrastVal.textContent = "100%";
        if (pacsInvertBtn) pacsInvertBtn.classList.remove("active");
        updatePacsFilters();
        updatePacsTransform();
    }

    if (pacsInvertBtn) {
        pacsInvertBtn.addEventListener("click", () => {
            pacsState.isInverted = !pacsState.isInverted;
            pacsInvertBtn.classList.toggle("active", pacsState.isInverted);
            updatePacsFilters();
        });
    }

    if (pacsBrightness) {
        pacsBrightness.addEventListener("input", (e) => {
            pacsState.brightness = e.target.value;
            pacsBrightnessVal.textContent = `${pacsState.brightness}%`;
            updatePacsFilters();
        });
    }

    if (pacsContrast) {
        pacsContrast.addEventListener("input", (e) => {
            pacsState.contrast = e.target.value;
            pacsContrastVal.textContent = `${pacsState.contrast}%`;
            updatePacsFilters();
        });
    }

    if (pacsZoomIn) {
        pacsZoomIn.addEventListener("click", () => {
            pacsState.zoom = Math.min(3.5, pacsState.zoom + 0.25);
            updatePacsTransform();
        });
    }

    if (pacsZoomOut) {
        pacsZoomOut.addEventListener("click", () => {
            pacsState.zoom = Math.max(0.75, pacsState.zoom - 0.25);
            updatePacsTransform();
        });
    }

    if (pacsResetBtn) {
        pacsResetBtn.addEventListener("click", resetPacsViewport);
    }

    // --- Digital Caliper Tool Implementation ---
    function initCaliperCanvas() {
        if (!caliperOverlay || !pacsViewport) return;
        const rect = pacsViewport.getBoundingClientRect();
        caliperOverlay.width = rect.width || 400;
        caliperOverlay.height = rect.height || 400;
    }

    window.addEventListener("resize", initCaliperCanvas);

    function clearCaliper() {
        pacsState.caliperPoints = [];
        if (!caliperOverlay) return;
        const ctx = caliperOverlay.getContext("2d");
        ctx.clearRect(0, 0, caliperOverlay.width, caliperOverlay.height);
        if (caliperTooltip) caliperTooltip.style.display = "none";
        if (pacsClearCaliperBtn) pacsClearCaliperBtn.style.display = "none";
        if (caliperMeasurementBadge) caliperMeasurementBadge.style.display = "none";
    }

    if (pacsClearCaliperBtn) {
        pacsClearCaliperBtn.addEventListener("click", clearCaliper);
    }

    if (pacsCaliperBtn) {
        pacsCaliperBtn.addEventListener("click", () => {
            pacsState.isCaliperActive = !pacsState.isCaliperActive;
            pacsCaliperBtn.classList.toggle("active", pacsState.isCaliperActive);
            caliperOverlay.classList.toggle("caliper-active", pacsState.isCaliperActive);
            if (!pacsState.isCaliperActive) {
                if (caliperTooltip) caliperTooltip.style.display = "none";
            }
        });
    }

    if (caliperOverlay) {
        caliperOverlay.addEventListener("click", (e) => {
            if (!pacsState.isCaliperActive) return;
            const rect = caliperOverlay.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            if (pacsState.caliperPoints.length >= 2) {
                pacsState.caliperPoints = [];
            }

            pacsState.caliperPoints.push({ x, y });
            drawCaliperLines();

            if (pacsState.caliperPoints.length === 2) {
                pacsClearCaliperBtn.style.display = "inline-block";
            }
        });

        caliperOverlay.addEventListener("mousemove", (e) => {
            if (!pacsState.isCaliperActive || pacsState.caliperPoints.length !== 1) return;
            const rect = caliperOverlay.getBoundingClientRect();
            const currX = e.clientX - rect.left;
            const currY = e.clientY - rect.top;
            drawCaliperLines({ x: currX, y: currY });
        });
    }

    function drawCaliperLines(hoverPoint = null) {
        if (!caliperOverlay) return;
        const ctx = caliperOverlay.getContext("2d");
        ctx.clearRect(0, 0, caliperOverlay.width, caliperOverlay.height);

        const pts = pacsState.caliperPoints;
        if (pts.length === 0) return;

        // Draw Point A
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, 4, 0, 2 * Math.PI);
        ctx.fill();

        const p2 = pts.length === 2 ? pts[1] : hoverPoint;
        if (p2) {
            // Draw Point B
            ctx.fillStyle = "#38bdf8";
            ctx.beginPath();
            ctx.arc(p2.x, p2.y, 4, 0, 2 * Math.PI);
            ctx.fill();

            // Draw line connecting points
            ctx.strokeStyle = "#38bdf8";
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 3]);
            ctx.beginPath();
            ctx.moveTo(pts[0].x, pts[0].y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
            ctx.setLineDash([]);

            // Calculate distance (pixel calibrated to standard 20cm FOV = 0.5 mm per pixel)
            const dx = p2.x - pts[0].x;
            const dy = p2.y - pts[0].y;
            const distPx = Math.sqrt(dx * dx + dy * dy);
            const distMm = (distPx * 0.5).toFixed(1);
            const distCm = (distMm / 10).toFixed(2);

            // Draw midpoint measurement label
            const midX = (pts[0].x + p2.x) / 2;
            const midY = (pts[0].y + p2.y) / 2;

            ctx.fillStyle = "#0f172a";
            ctx.strokeStyle = "#38bdf8";
            ctx.lineWidth = 1;
            const text = `${distMm} mm (${distCm} cm)`;
            ctx.font = "bold 12px monospace";
            const textWidth = ctx.measureText(text).width;

            ctx.fillRect(midX - textWidth / 2 - 4, midY - 14, textWidth + 8, 18);
            ctx.strokeRect(midX - textWidth / 2 - 4, midY - 14, textWidth + 8, 18);

            ctx.fillStyle = "#38bdf8";
            ctx.fillText(text, midX - textWidth / 2, midY);

            if (caliperMeasurementBadge) {
                caliperMeasurementBadge.textContent = `Tumor Caliper Diameter: ${distMm} mm (${distCm} cm)`;
                caliperMeasurementBadge.style.display = "inline-block";
            }
        }
    }

    // Copy Impression Button
    if (copyImpressionBtn) {
        copyImpressionBtn.addEventListener("click", () => {
            if (!currentAnalysisData || !currentAnalysisData.clinical_impression) return;
            const imp = currentAnalysisData.clinical_impression;
            const textToCopy = `CLINICAL IMPRESSION:
${imp.primary}

FINDINGS:
${imp.findings}

RECOMMENDATIONS:
${(imp.recommendations || []).map(r => `• ${r}`).join('\n')}`;
            navigator.clipboard.writeText(textToCopy).then(() => {
                const oldText = copyImpressionBtn.textContent;
                copyImpressionBtn.textContent = "✅ Copied to Clipboard!";
                setTimeout(() => { copyImpressionBtn.textContent = oldText; }, 2000);
            });
        });
    }

    function setupOpacityBlending() {
        let blendOverlay = document.getElementById("interactive-blend-overlay");
        
        if (!blendOverlay) {
            blendOverlay = document.createElement("img");
            blendOverlay.id = "interactive-blend-overlay";
            blendOverlay.style.position = "absolute";
            blendOverlay.style.top = "0";
            blendOverlay.style.left = "0";
            blendOverlay.style.width = "100%";
            blendOverlay.style.height = "100%";
            blendOverlay.style.pointerEvents = "none";
            viewerImg.parentElement.appendChild(blendOverlay);
        }
        
        viewerImg.src = currentAnalysisData.raw_image;
        blendOverlay.src = currentAnalysisData.heatmap_image;
        blendOverlay.style.display = "block";
        
        const opacity = opacitySlider.value / 100;
        blendOverlay.style.opacity = opacity;
    }

    opacitySlider.addEventListener("input", (e) => {
        const val = e.target.value;
        opacityVal.textContent = `${val}%`;
        const blendOverlay = document.getElementById("interactive-blend-overlay");
        if (blendOverlay) {
            blendOverlay.style.opacity = val / 100;
        }
    });

    viewerTabBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            const view = btn.getAttribute("data-view");
            if (view !== "heatmap") {
                const blendOverlay = document.getElementById("interactive-blend-overlay");
                if (blendOverlay) {
                    blendOverlay.style.display = "none";
                }
            }
        });
    });

    clearResultsBtn.addEventListener("click", () => {
        currentAnalysisData = null;
        selectedFile = null;
        fileInput.value = "";
        previewContainer.style.display = "none";
        dropZone.style.display = "block";
        
        uploadForm.reset();
        
        resultsPlaceholder.style.display = "flex";
        resultsDisplay.style.display = "none";
        
        const blendOverlay = document.getElementById("interactive-blend-overlay");
        if (blendOverlay) {
            blendOverlay.remove();
        }
    });

    // --- TAB 2: Scan Comparison Logic ---
    loadDbBtn.addEventListener("click", () => {
        const patientId = document.getElementById("compare-patient-id").value.trim();
        if (!patientId) {
            alert("Please enter a Patient ID first to retrieve history.");
            return;
        }
        
        loadDbBtn.textContent = "Loading Scan...";
        loadDbBtn.disabled = true;

        fetch(`/api/history?patient_id=${patientId}`)
        .then(res => {
            if (res.status === 401) {
                checkAuthStatus();
                throw new Error("Session expired. Please log in.");
            }
            return res.json();
        })
        .then(data => {
            if (data.length === 0) {
                alert(`No previous accessible records found for patient: ${patientId}`);
                return;
            }
            
            const lastScan = data[0];
            
            compareDropPrev.querySelector(".compare-thumb-container").style.display = "block";
            compareDropPrev.querySelector(".compare-thumb").src = lastScan.raw_path;
            compareDropPrev.querySelector("p").style.display = "none";
            compareDropPrev.querySelector(".box-icon").style.display = "none";
            
            comparePrevFile = "DB_SCAN";
            alert("Successfully loaded patient's last scan from database.");
        })
        .catch(err => {
            console.error(err);
            alert(`Error loading patient record: ${err.message}`);
        })
        .finally(() => {
            loadDbBtn.textContent = "Load Last Database Scan";
            loadDbBtn.disabled = false;
        });
    });

    runCompareBtn.addEventListener("click", () => {
        if (!compareCurrFile) {
            alert("Please upload the Current Scan file.");
            return;
        }
        if (!comparePrevFile) {
            alert("Please upload the Previous Scan or click 'Load Last Database Scan'.");
            return;
        }

        runCompareBtn.textContent = "Comparing...";
        runCompareBtn.disabled = true;

        const formData = new FormData();
        formData.append("patient_id", document.getElementById("compare-patient-id").value);
        formData.append("current_image", compareCurrFile);
        
        if (comparePrevFile !== "DB_SCAN") {
            formData.append("previous_image", comparePrevFile);
        }

        fetch("/api/compare", {
            method: "POST",
            body: formData
        })
        .then(res => {
            if (res.status === 401) {
                checkAuthStatus();
                throw new Error("Session expired. Please log in.");
            }
            if (!res.ok) {
                return res.json().then(err => { throw new Error(err.error || "Comparison error"); });
            }
            return res.json();
        })
        .then(data => {
            renderComparisonResults(data);
        })
        .catch(err => {
            console.error(err);
            alert(`Comparison failed: ${err.message}`);
        })
        .finally(() => {
            runCompareBtn.textContent = "Compare Scans";
            runCompareBtn.disabled = false;
        });
    });

    function renderComparisonResults(data) {
        comparisonResults.style.display = "block";
        
        const growth = data.growth_rate;
        const banner = document.querySelector(".growth-banner");
        
        growthVal.textContent = growth >= 0 ? `+${growth}%` : `${growth}%`;
        
        if (growth > 0) {
            banner.className = "growth-banner progression-bg";
            growthVal.className = "growth-value progression";
            growthDesc.textContent = "(Tumor Progression detected. High clinical observation recommended.)";
        } else if (growth < 0) {
            banner.className = "growth-banner regression-bg";
            growthVal.className = "growth-value regression";
            growthDesc.textContent = "(Tumor Regression/Shrinkage detected. Positive treatment response.)";
        } else {
            banner.className = "growth-banner regression-bg";
            growthVal.className = "growth-value regression";
            growthDesc.textContent = "(No significant tumor growth detected. Stable disease state.)";
        }

        compPrevImg.src = data.previous.contour_image || data.previous.heatmap_image || data.previous.raw_image;
        compCurrImg.src = data.current.contour_image || data.current.heatmap_image || data.current.raw_image;

        compPrevDiag.textContent = data.previous.prediction;
        compPrevSize.textContent = `${data.previous.area_cm2} cm²`;
        compPrevOccupancy.textContent = `${data.previous.occupancy}%`;

        compCurrDiag.textContent = data.current.prediction;
        compCurrSize.textContent = `${data.current.area_cm2} cm²`;
        compCurrOccupancy.textContent = `${data.current.occupancy}%`;
        
        comparisonResults.scrollIntoView({ behavior: 'smooth' });
    }

    // --- TAB 3: Patient History Log Logic ---
    function loadHistoryLog() {
        historyTableBody.innerHTML = `<tr><td colspan="12" class="table-loading">Refreshing clinical database...</td></tr>`;

        fetch("/api/history")
        .then(res => {
            if (res.status === 401) {
                checkAuthStatus();
                throw new Error("Session expired. Please log in.");
            }
            return res.json();
        })
        .then(data => {
            historyTableBody.innerHTML = "";
            if (data.length === 0) {
                historyTableBody.innerHTML = `<tr><td colspan="12" class="table-loading">No scan records found in directory.</td></tr>`;
                return;
            }

            // Render Longitudinal Progression Trajectory on Canvas
            renderPatientTrajectoryChart(data);

            data.forEach(scan => {
                const tr = document.createElement("tr");
                const scanDate = new Date(scan.date).toLocaleString();
                const creator = scan.created_by ? scan.created_by : 'System / Demo';
                const recist = scan.recist_status || "Baseline";
                
                let recistClass = "badge-recist-baseline";
                if (recist.includes("PD") || recist.includes("Progression") || recist.includes("New Lesion")) recistClass = "badge-recist-pd";
                else if (recist.includes("PR") || recist.includes("Reduction")) recistClass = "badge-recist-pr";
                else if (recist.includes("CR") || recist.includes("Response")) recistClass = "badge-recist-cr";
                else if (recist.includes("SD") || recist.includes("Stable")) recistClass = "badge-recist-sd";

                tr.innerHTML = `
                    <td><strong>NS-${scan.id.toString().padStart(4, '0')}</strong></td>
                    <td><code>${scan.patient_id}</code></td>
                    <td>${scan.name} (Age: ${scan.age || 'N/A'}, ${scan.gender || 'N/A'})</td>
                    <td><span class="user-pill" style="font-size:11px; padding:2px 8px;">👤 ${creator}</span></td>
                    <td>${scanDate}</td>
                    <td><strong>${scan.prediction}</strong></td>
                    <td>${scan.confidence}%</td>
                    <td>${scan.occupancy}%</td>
                    <td><span class="risk-badge ${scan.severity === 'High Risk' ? 'badge-high' : (scan.severity === 'Medium Risk' ? 'badge-medium' : 'badge-normal')}" style="padding:2px 6px; font-size:10px;">${scan.severity}</span></td>
                    <td><span class="recist-badge ${recistClass}" style="padding:2px 6px; font-size:10px;">${recist}</span></td>
                    <td>${scan.lobe}</td>
                    <td class="align-center" style="white-space: nowrap;">
                        <a href="/api/download_report/${scan.id}" class="secondary-btn-small" style="text-decoration:none; padding:4px 8px;" title="Download Radiology PDF Report">
                            📥 PDF
                        </a>
                        <a href="/api/export_fhir/${scan.id}" target="_blank" class="secondary-btn-small" style="text-decoration:none; padding:4px 8px; margin-left: 4px;" title="Export HL7 FHIR DiagnosticReport JSON">
                            ⚡ FHIR
                        </a>
                    </td>
                `;
                historyTableBody.appendChild(tr);
            });
        })
        .catch(err => {
            console.error(err);
            historyTableBody.innerHTML = `<tr><td colspan="12" class="table-loading" style="color:var(--danger)">Error: Failed to fetch directory data (${err.message}).</td></tr>`;
        });
    }

    // --- Longitudinal Patient Trajectory & RECIST 1.1 Chart ---
    function renderPatientTrajectoryChart(historyData) {
        if (!patientTrajectoryCanvas || !historyData || historyData.length === 0) return;
        const ctx = patientTrajectoryCanvas.getContext("2d");
        const w = patientTrajectoryCanvas.width = patientTrajectoryCanvas.parentElement.clientWidth || 700;
        const h = patientTrajectoryCanvas.height = 180;

        ctx.clearRect(0, 0, w, h);

        // Sort data chronologically (oldest to newest)
        const sorted = [...historyData].sort((a, b) => new Date(a.date) - new Date(b.date));

        const padding = { top: 25, right: 35, bottom: 40, left: 55 };
        const chartW = w - padding.left - padding.right;
        const chartH = h - padding.top - padding.bottom;

        // Find max tumor area
        const maxArea = Math.max(5.0, ...sorted.map(s => s.area_cm2 || 0.0)) * 1.25;

        // Draw axes and grid lines
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
            const yVal = (maxArea / 4) * i;
            const yPos = padding.top + chartH - (i / 4) * chartH;
            ctx.beginPath();
            ctx.moveTo(padding.left, yPos);
            ctx.lineTo(w - padding.right, yPos);
            ctx.stroke();

            // Y label
            ctx.fillStyle = "#64748b";
            ctx.font = "11px Inter, sans-serif";
            ctx.textAlign = "right";
            ctx.fillText(`${yVal.toFixed(1)} cm²`, padding.left - 8, yPos + 4);
        }

        if (sorted.length === 1) {
            const pt = sorted[0];
            const xPos = padding.left + chartW / 2;
            const yPos = padding.top + chartH - ((pt.area_cm2 || 0) / maxArea) * chartH;

            ctx.fillStyle = "#0284c7";
            ctx.beginPath();
            ctx.arc(xPos, yPos, 6, 0, 2 * Math.PI);
            ctx.fill();

            ctx.fillStyle = "#0f172a";
            ctx.font = "bold 11px Inter, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(`${pt.prediction}: ${(pt.area_cm2 || 0).toFixed(1)} cm² (Baseline)`, xPos, yPos - 12);
            return;
        }

        // Draw Trajectory Area Line
        const points = sorted.map((pt, idx) => {
            const xPos = padding.left + (idx / (sorted.length - 1)) * chartW;
            const yPos = padding.top + chartH - ((pt.area_cm2 || 0) / maxArea) * chartH;
            return { x: xPos, y: yPos, data: pt };
        });

        // Gradient under line
        const grad = ctx.createLinearGradient(0, padding.top, 0, padding.top + chartH);
        grad.addColorStop(0, "rgba(2, 132, 199, 0.2)");
        grad.addColorStop(1, "rgba(2, 132, 199, 0.0)");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(points[0].x, padding.top + chartH);
        points.forEach(p => ctx.lineTo(p.x, p.y));
        ctx.lineTo(points[points.length - 1].x, padding.top + chartH);
        ctx.closePath();
        ctx.fill();

        // Line
        ctx.strokeStyle = "#0284c7";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        points.forEach((p, i) => {
            if (i === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();

        // Markers & Labels
        points.forEach((p) => {
            const recist = p.data.recist_status || "Baseline";
            let color = "#0284c7";
            if (recist.includes("PD")) color = "#dc2626";
            else if (recist.includes("PR")) color = "#16a34a";
            else if (recist.includes("CR")) color = "#2563eb";
            else if (recist.includes("SD")) color = "#d97706";

            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 5.5, 0, 2 * Math.PI);
            ctx.fill();
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 2;
            ctx.stroke();

            // Label
            ctx.fillStyle = "#0f172a";
            ctx.font = "bold 10px Inter, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(`${(p.data.area_cm2 || 0).toFixed(1)} cm²`, p.x, p.y - 10);

            // Date on X-axis
            const d = new Date(p.data.date);
            const dateStr = `${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
            ctx.fillStyle = "#64748b";
            ctx.font = "10px Inter, sans-serif";
            ctx.fillText(dateStr, p.x, padding.top + chartH + 18);
        });
    }

    refreshHistoryBtn.addEventListener("click", loadHistoryLog);

    // Search and Filter History Records in real time
    historySearchInput.addEventListener("input", (e) => {
        const query = e.target.value.toLowerCase();
        const rows = historyTableBody.querySelectorAll("tr");
        
        rows.forEach(row => {
            const pIdCell = row.cells[1]?.textContent.toLowerCase() || "";
            const pNameCell = row.cells[2]?.textContent.toLowerCase() || "";
            const creatorCell = row.cells[3]?.textContent.toLowerCase() || "";
            
            if (pIdCell.includes(query) || pNameCell.includes(query) || creatorCell.includes(query)) {
                row.style.display = "";
            } else {
                row.style.display = "none";
            }
        });
    });

    // Check authentication on load
    checkAuthStatus();
});

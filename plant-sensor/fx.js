// ==========================================
// PLANTSENSE - fx.js
// Load AFTER script.js. Adds:
//  1. Material-style ripple on buttons
//  2. An animated plant mascot that reacts to
//     #plantStatus (healthy / getting dry / dry)
//     and to #pumpStatus (rain while watering).
// It only watches existing elements, so
// script.js needs no changes.
// ==========================================

(function () {

    // ---------- 1. Ripple ----------

    const RIPPLE_TARGETS =
        ".primary-button, .nav-item, .moisture-option, .water-option, " +
        "#automaticModeButton, #manualModeButton";

    document.addEventListener("pointerdown", (e) => {
        const el = e.target.closest(RIPPLE_TARGETS);
        if (!el) return;

        const r = el.getBoundingClientRect();
        const size = Math.max(r.width, r.height) * 2;

        const dot = document.createElement("span");
        dot.className = "ripple";
        dot.style.width = dot.style.height = size + "px";
        dot.style.left = (e.clientX - r.left - size / 2) + "px";
        dot.style.top = (e.clientY - r.top - size / 2) + "px";

        el.appendChild(dot);
        setTimeout(() => dot.remove(), 700);
    });


    // ---------- 2. Mascot ----------

    const status = document.getElementById("plantStatus");
    const pump = document.getElementById("pumpStatus");
    const hero = status ? status.closest(".hero") : null;

    if (!status || !hero) return;   // not the dashboard page

    const CAPTIONS = {
        healthy:  "I'm happy and growing!",
        warn:     "I'm getting a little thirsty…",
        dry:      "Please water me!",
        watering: "Ahh, that's the stuff!"
    };

    const SPARK = "M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2Z";
    const DROP  = "M0 -6 C4 0 5 4 0 6 C-5 4 -4 0 0 -6Z";

    const svg = `
<svg class="mascot" viewBox="0 0 200 230" role="img" aria-label="">
  <ellipse class="shadow" cx="100" cy="221" rx="48" ry="6"/>

  <g class="rain">
    <g transform="translate(78,14)"><path class="drop" d="${DROP}"/></g>
    <g transform="translate(94,10)"><path class="drop" d="${DROP}"/></g>
    <g transform="translate(110,14)"><path class="drop" d="${DROP}"/></g>
    <g transform="translate(126,10)"><path class="drop" d="${DROP}"/></g>
  </g>

  <g class="plant">
    <path class="stem" d="M100 152 C100 128 100 108 100 88"/>
    <g class="leaf leaf-l">
      <path d="M100 128 C80 128 55 117 47 93 C75 91 95 104 100 128Z"/>
      <path class="vein" d="M98 124 C84 114 68 104 55 97"/>
    </g>
    <g class="leaf leaf-r">
      <path d="M100 128 C120 128 145 117 153 93 C125 91 105 104 100 128Z"/>
      <path class="vein" d="M102 124 C116 114 132 104 145 97"/>
    </g>
    <g class="leaf leaf-top">
      <path d="M100 90 C87 80 87 58 100 42 C113 58 113 80 100 90Z"/>
      <path class="vein" d="M100 86 L100 54"/>
    </g>
  </g>

  <g class="sparks">
    <g transform="translate(44,72)"><path class="spark" d="${SPARK}"/></g>
    <g transform="translate(158,62)"><path class="spark" d="${SPARK}"/></g>
    <g transform="translate(152,112)"><path class="spark" d="${SPARK}"/></g>
  </g>

  <g class="pot">
    <path class="pot-body" d="M62 168 L138 168 L130 212 Q129 217 124 217 L76 217 Q71 217 70 212Z"/>
    <rect class="pot-rim" x="55" y="152" width="90" height="18" rx="7"/>
    <ellipse class="soil" cx="100" cy="153" rx="40" ry="6"/>
    <g class="cracks"><path d="M80 152 L88 155 M100 150 L104 156 M116 152 L122 155"/></g>

    <ellipse class="blush" cx="76" cy="196" rx="5.5" ry="3.2"/>
    <ellipse class="blush" cx="124" cy="196" rx="5.5" ry="3.2"/>

    <g class="eyes">
      <circle class="ink" cx="86" cy="186" r="4.5"/>
      <circle class="shine" cx="87.6" cy="184.4" r="1.4"/>
      <circle class="ink" cx="114" cy="186" r="4.5"/>
      <circle class="shine" cx="115.6" cy="184.4" r="1.4"/>
    </g>

    <g class="brows">
      <path class="line" style="stroke-width:2.5" d="M78 180 L93 175"/>
      <path class="line" style="stroke-width:2.5" d="M122 180 L107 175"/>
    </g>

    <g class="m-smile">
      <path class="ink" d="M89 195 Q100 211 111 195Z"/>
      <ellipse class="tongue" cx="100" cy="200.5" rx="5" ry="2.6"/>
    </g>
    <path class="line m-worry" d="M91 201 Q95 197 100 201 T109 201"/>
    <path class="line m-sad" d="M90 205 Q100 194 110 205"/>

    <g transform="translate(86,192)"><path class="tear" d="M0 -5 C3 0 4 3 0 5 C-4 3 -3 0 0 -5Z"/></g>
    <g transform="translate(114,192)"><path class="tear tear-r" d="M0 -5 C3 0 4 3 0 5 C-4 3 -3 0 0 -5Z"/></g>
    <g transform="translate(134,174)"><path class="sweat" d="M0 -5 C3 0 4 3 0 5 C-4 3 -3 0 0 -5Z"/></g>
  </g>
</svg>`;

    // Build the stage and move the existing hero content next to it
    const stage = document.createElement("figure");
    stage.className = "mascot-stage mood-healthy";
    stage.innerHTML = svg + "<figcaption></figcaption>";

    const text = document.createElement("div");
    text.className = "hero-text";
    while (hero.firstChild) text.appendChild(hero.firstChild);

    hero.append(text, stage);
    hero.classList.add("has-mascot");

    const caption = stage.querySelector("figcaption");
    const art = stage.querySelector("svg");

    let mood = null;
    let watering = false;

    function readMood() {
        if (status.classList.contains("healthy")) return "healthy";
        return /getting/i.test(status.textContent) ? "warn" : "dry";
    }

    function render(popIt) {
        // While the pump runs, the plant perks up and enjoys the rain
        const shown = watering ? "healthy" : mood;

        stage.classList.remove("mood-healthy", "mood-warn", "mood-dry");
        stage.classList.add("mood-" + shown);
        stage.classList.toggle("watering", watering);

        const line = watering ? CAPTIONS.watering : CAPTIONS[mood];
        caption.textContent = line;
        art.setAttribute("aria-label", line);

        if (popIt) {
            stage.classList.remove("pop");
            void stage.offsetWidth;          // restart the animation
            stage.classList.add("pop");
        }
    }

    function syncMood() {
        const next = readMood();
        if (next === mood) return;
        const first = mood === null;
        mood = next;
        render(!first);
    }

    function syncPump() {
        if (!pump) return;
        const on = pump.textContent.trim() === "ON";
        const card = pump.closest(".card");
        if (card) card.classList.toggle("pumping", on);
        pump.style.color = on ? "var(--green)" : "var(--text-2)";
        if (on === watering) return;
        watering = on;
        render(true);
    }

    // Connection chip dot: green when the Arduino is connected
    const chip = document.getElementById("arduinoStatus");

    function syncChip() {
        if (!chip) return;
        chip.dataset.state = chip.textContent.trim() === "Connected" ? "ok" : "off";
    }

    const opts = { childList: true, characterData: true, subtree: true, attributes: true };
    new MutationObserver(syncMood).observe(status, opts);
    if (pump) new MutationObserver(syncPump).observe(pump, { childList: true, characterData: true, subtree: true });

    if (chip) new MutationObserver(syncChip).observe(chip, { childList: true, characterData: true, subtree: true });

    syncMood();
    syncPump();
    syncChip();

})();


// ==========================================
// CUSTOM BACKGROUND COLOR (picker + reset)
// Adds itself to the top bar, saves the choice
// in the browser, and keeps text readable.
// ==========================================

(function () {

    const root = document.documentElement;
    const topbar = document.querySelector(".topbar");
    const KEY = "bgColor";

    // ---- styles for the picker ----
    const css = document.createElement("style");
    css.textContent = `
        .topbar-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
        .bg-picker { cursor: pointer; }
        .bg-picker input[type="color"] {
            -webkit-appearance: none; appearance: none;
            width: 22px; height: 22px; padding: 0; border: 0;
            border-radius: 50%; background: none; cursor: pointer;
        }
        .bg-picker input[type="color"]::-webkit-color-swatch-wrapper { padding: 0; }
        .bg-picker input[type="color"]::-webkit-color-swatch { border: 1px solid var(--outline); border-radius: 50%; }
        .bg-picker input[type="color"]::-moz-color-swatch { border: 1px solid var(--outline); border-radius: 50%; }
        button.chip { font-family: inherit; cursor: pointer; }
        button.chip::before { display: none; }
        button.chip:hover { background: var(--surface-tonal); }
        button.chip[hidden] { display: none; }

        /* text that sits directly on the page background follows its brightness */
        .logo, .topbar h2, .nav-item:not(.active) { color: var(--on-bg, var(--text)); }

        @media (max-width: 860px) {
            .nav-item:not(.active) { color: var(--text); }   /* bottom nav sits on a surface, not the page bg */
        }
        @media (max-width: 480px) {
            .bg-picker .bg-label { display: none; }
        }
    `;
    document.head.appendChild(css);

    // ---- build the controls (unless you already added your own) ----
    let picker = document.getElementById("bgColor");
    let reset  = document.getElementById("bgReset");

    if (!picker && topbar) {
        const actions = document.createElement("div");
        actions.className = "topbar-actions";

        const label = document.createElement("label");
        label.className = "chip bg-picker";
        label.innerHTML = '<span class="bg-label">🎨 Background</span>' +
                          '<input type="color" id="bgColor" aria-label="Background color">';

        reset = document.createElement("button");
        reset.type = "button";
        reset.id = "bgReset";
        reset.className = "chip";
        reset.textContent = "Reset";
        reset.hidden = true;

        actions.append(label, reset);

        const chip = document.getElementById("arduinoStatus");
        if (chip) actions.appendChild(chip);   // keep the connection chip on the right

        topbar.appendChild(actions);
        picker = label.querySelector("input");
    }

    // ---- helpers ----
    function defaultColor() {
        root.style.removeProperty("--bg");
        const v = getComputedStyle(root).getPropertyValue("--bg").trim();
        return /^#[0-9a-f]{6}$/i.test(v) ? v : "#f8f9fa";
    }

    function readableOn(hex) {
        const n = parseInt(hex.slice(1), 16);
        const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        return lum > 0.55 ? "#202124" : "#e8eaed";
    }

    function applyColor(hex) {
        root.style.setProperty("--bg", hex);
        root.style.setProperty("--on-bg", readableOn(hex));
        if (picker) picker.value = hex;
        if (reset) reset.hidden = false;
    }

    function resetColor() {
        root.style.removeProperty("--on-bg");
        const base = defaultColor();
        if (picker) picker.value = base;
        if (reset) reset.hidden = true;
        try { localStorage.removeItem(KEY); } catch (e) {}
    }

    // ---- load saved choice, or show the default in the picker ----
    let saved = null;
    try { saved = localStorage.getItem(KEY); } catch (e) {}

    if (saved && /^#[0-9a-f]{6}$/i.test(saved)) {
        applyColor(saved);
    } else if (picker) {
        picker.value = defaultColor();
    }

    // ---- events ----
    if (picker) {
        picker.addEventListener("input", () => {
            applyColor(picker.value);
            try { localStorage.setItem(KEY, picker.value); } catch (e) {}
        });
    }

    if (reset) reset.addEventListener("click", resetColor);

})();
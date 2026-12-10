const galleryImages = document.querySelectorAll(".hero-gallery img");

function animateGallery() {
    const windowHeight = window.innerHeight;

    galleryImages.forEach((img) => {
        const rect = img.getBoundingClientRect();

        // Animation starts when the image enters
        // the bottom of the viewport.
        const start = windowHeight * 0.9;

        // Animation finishes when it reaches
        // the middle of the viewport.
        const end = windowHeight * 0.5;

        let progress = (start - rect.top) / (start - end);

        // Keep progress between 0 and 1.
        progress = Math.max(0, Math.min(1, progress));

        const opacity = progress;
        // const translateY = 80 * (1 - progress);
        const scale = 0.85 + 0.15 * progress;

        img.style.opacity = opacity;
        img.style.transform =
            `translateY(${translateY}px) scale(${scale})`;
    });
}

// window.addEventListener("scroll", animateGallery, {
//     passive: true
// });

// window.addEventListener("resize", animateGallery);

// Set the correct initial state.
// animateGallery();

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Single source for the intro. CSS variables are set from these numbers, and the
   phase changes wait for transitionend with a fallback of the same duration. */
const introTimeline = {
    hint: 260,
    flap: 620,          /* --t-flap */
    archOut: 800,       /* --t-arch-out */
    archGrow: 1300,     /* --t-arch-grow */
    envFade: 880,       /* --t-env-fade — starts with the grow, finishes first */
    bgFade: 840,        /* --t-bg-fade */
    contentFade: 960,   /* --t-content-fade */
    contentStagger: 70, /* --t-content-stagger */
    contentSteps: 4     /* last step is .site-main in CSS: calc(var(--t-content-stagger) * 4) */
};

const opening = document.querySelector("#opening");
const envelope = document.querySelector(".envelope");
const envelopeFace = document.querySelector("#envelopeFace");
const flap = document.querySelector(".envelope__flap");
const arch = document.querySelector("#openingArch");
const arcImg = document.querySelector("#arcImg");
const arcImgBG = document.querySelector("#arcImgBG");
const hero = document.querySelector("#hero");
const siteMain = document.querySelector(".site-main");
const heading = document.querySelector(".couple-names");
const revealTargets = document.querySelectorAll(".reveal, .edge-flower");
const root = document.documentElement;

let armed = false;
let started = false;
let placeFrame = 0;

function applyTimeline() {
    const vars = {
        "--t-hint": introTimeline.hint,
        "--t-flap": introTimeline.flap,
        "--t-arch-out": introTimeline.archOut,
        "--t-arch-grow": introTimeline.archGrow,
        "--t-env-fade": introTimeline.envFade,
        "--t-bg-fade": introTimeline.bgFade,
        "--t-content-fade": introTimeline.contentFade,
        "--t-content-stagger": introTimeline.contentStagger
    };

    Object.entries(vars).forEach(([name, value]) => {
        root.style.setProperty(name, `${value}ms`);
    });
}

function afterTransition(element, names, fallbackMs, done) {
    let finished = false;
    const pending = new Set(names);
    let timer = 0;

    const finish = () => {
        if (finished) return;
        finished = true;
        element.removeEventListener("transitionend", onEnd);
        window.clearTimeout(timer);
        done();
    };

    const onEnd = (event) => {
        if (event.target !== element) return;
        const name = event.propertyName.replace(/^-webkit-/, "");
        if (!pending.has(name)) return;
        pending.delete(name);
        if (pending.size === 0) finish();
    };

    element.addEventListener("transitionend", onEnd);
    timer = window.setTimeout(finish, fallbackMs + 90);
}

function startRevealObserver() {
    if (reduceMotion) {
        revealTargets.forEach((el) => el.classList.add("is-in"));
        return;
    }

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("is-in");
                observer.unobserve(entry.target);
            });
        },
        { rootMargin: "0px 18% -12% 18%", threshold: 0.01 }
    );

    revealTargets.forEach((el) => observer.observe(el));
}

function finishIntro() {
    if (!opening) return;
    opening.classList.add("is-done");
    root.classList.remove("is-revealing", "is-armed", "is-sealed");
    if (hero) hero.inert = false;
    if (siteMain) siteMain.inert = false;
    opening.remove();
    if (envelopeFace) envelopeFace.remove();
    if (heading) heading.focus({ preventScroll: true });
}

function revealPage() {
    root.classList.add("is-revealing");
    root.classList.remove("is-sealed");
    opening.classList.add("is-revealing");
    if (hero) hero.inert = false;
    if (siteMain) siteMain.inert = false;
    startRevealObserver();

    let pending = 2;
    const step = () => {
        pending -= 1;
        if (pending === 0) finishIntro();
    };

    afterTransition(opening, ["opacity"], introTimeline.bgFade, step);
    afterTransition(
        siteMain,
        ["opacity"],
        introTimeline.contentFade + introTimeline.contentStagger * introTimeline.contentSteps,
        step
    );
}

function settleArch() {
    /* Phase is-settled — scale up to the hero arch and fade the envelope. */
    opening.classList.add("is-settled");
    afterTransition(arch, ["translate", "scale"], introTimeline.archGrow, revealPage);
}

function emergeArch() {
    /* Phase is-emerging — draw the arch up out of the pocket. */
    opening.classList.add("is-emerging");
    afterTransition(arch, ["translate", "scale"], introTimeline.archOut, settleArch);
}

function openEnvelope() {
    if (started) return;
    started = true;
    /* Phase is-open — seal and flap. The hint fades on this class via --t-hint. */
    opening.classList.add("is-open");
    afterTransition(flap, ["transform"], introTimeline.flap, emergeArch);
}

function placeArch() {
    if (started || !arch || !arcImg || !arcImgBG || !envelopeFace) return;

    const pocket = envelopeFace.querySelector(".envelope-face__pocket");
    if (!pocket) return;

    root.classList.remove("is-armed");

    const unit = arch.getBoundingClientRect();
    const img = arcImg.getBoundingClientRect();
    const glow = arcImgBG.getBoundingClientRect();
    const env = pocket.getBoundingClientRect();
    const archHeight = Math.max(img.height, glow.height);
    const archWidth = Math.max(img.width, glow.width);

    if (archHeight < 2 || archWidth < 2 || env.height < 2) return;

    const archCx = img.left + img.width / 2;
    const archCy = img.top + img.height / 2;
    const startScale = Math.min(
        (env.height * 0.16) / archHeight,
        (env.width * 0.34) / archWidth
    );
    /* Card-sized as it clears the pocket, then the grow phase takes it to full size. */
    const midScale = Math.min((env.height * 0.92) / archHeight, 0.55);
    const cardH = archHeight * startScale;
    const midH = archHeight * midScale;
    const startCx = env.left + env.width / 2;
    /* Sit in the pocket's covered band (below the center V) so the card starts hidden. */
    const lip = env.top + env.height * 0.88;
    const maxCy = env.top + env.height - cardH / 2 - 3;
    const startCy = Math.min(lip + cardH / 2, maxCy);
    const midCx = startCx;
    /* Bottom of the card stays in the pocket mouth; the rest stands above the envelope. */
    const midCy = env.top + env.height * 0.4 - midH / 2;

    root.style.setProperty("--arch-ox", `${archCx - unit.left}px`);
    root.style.setProperty("--arch-oy", `${archCy - unit.top}px`);
    root.style.setProperty("--arch-x", `${startCx - archCx}px`);
    root.style.setProperty("--arch-y", `${startCy - archCy}px`);
    root.style.setProperty("--arch-s", String(startScale));
    root.style.setProperty("--arch-x-mid", `${midCx - archCx}px`);
    root.style.setProperty("--arch-y-mid", `${midCy - archCy}px`);
    root.style.setProperty("--arch-s-mid", String(midScale));
    root.classList.add("is-armed");
    armed = true;

    if (queuedOpen) openEnvelope();
}

let queuedOpen = false;

function schedulePlace() {
    if (started || reduceMotion) return;
    if (placeFrame) return;
    placeFrame = window.requestAnimationFrame(() => {
        placeFrame = 0;
        placeArch();
    });
}

function whenArchReady(done) {
    const imgs = [arcImg, arcImgBG].filter(Boolean);
    let left = 0;

    const ready = () => {
        if (left === 0) done();
    };

    imgs.forEach((img) => {
        if (img.complete && img.naturalWidth > 0) return;
        left += 1;
        const mark = () => {
            left -= 1;
            ready();
        };
        img.addEventListener("load", mark, { once: true });
        img.addEventListener("error", mark, { once: true });
    });

    ready();
}

applyTimeline();

if (reduceMotion) {
    revealTargets.forEach((el) => el.classList.add("is-in"));
    root.classList.remove("is-sealed");
    if (opening) opening.remove();
    if (envelopeFace) envelopeFace.remove();
    if (hero) hero.inert = false;
    if (siteMain) siteMain.inert = false;
    if (heading) heading.focus({ preventScroll: true });
} else if (opening && envelope && arch && flap) {
    if (hero) hero.inert = true;
    if (siteMain) siteMain.inert = true;

    envelope.addEventListener("click", () => {
        if (started) return;
        playMusic();
        if (!armed) {
            queuedOpen = true;
            return;
        }
        openEnvelope();
    });

    whenArchReady(() => {
        placeArch();
        window.addEventListener("resize", schedulePlace);
        if (window.visualViewport) {
            window.visualViewport.addEventListener("resize", schedulePlace);
        }
    });
} else {
    root.classList.remove("is-sealed");
    startRevealObserver();
}

const replyForm = document.querySelector("#reply-form");
const replyThanks = document.querySelector("#reply-thanks");

if (replyForm && replyThanks) {
    const guestField = replyForm.querySelector(".field--guests");
    const guestCount = replyForm.querySelector("[name='guests']");

    replyForm.querySelectorAll("[name='attend']").forEach((radio) => {
        radio.addEventListener("change", () => {
            const coming = replyForm.attend.value === "yes";
            guestCount.disabled = !coming;
            guestCount.required = coming;
            guestField.classList.toggle("is-muted", !coming);
            if (!coming) guestCount.value = "";
        });
    });

    replyForm.addEventListener("submit", (event) => {
        event.preventDefault();
        if (!replyForm.reportValidity()) return;
        replyForm.hidden = true;
        replyThanks.hidden = false;
        replyThanks.focus();
    });
}

const countdown = document.querySelector("#countdown");

if (countdown) {
    const weddingAt = new Date(2026, 11, 19, 11, 0, 0);
    const board = countdown.querySelector(".countdown__board");
    const doneNote = countdown.querySelector(".countdown__done");
    const values = {};
    const labels = {};

    countdown.querySelectorAll("[data-unit]").forEach((node) => {
        values[node.dataset.unit] = node;
    });

    countdown.querySelectorAll("[data-label]").forEach((node) => {
        labels[node.dataset.label] = node;
    });

    const pad = (number) => String(number).padStart(2, "0");
    let countdownTimer = 0;

    const renderCountdown = () => {
        const remaining = weddingAt.getTime() - Date.now();

        if (remaining <= 0) {
            countdown.classList.add("is-complete");
            if (board) board.hidden = true;
            if (doneNote) doneNote.hidden = false;
            countdown.setAttribute("aria-label", "The nikah is today, 19 December 2026");
            window.clearInterval(countdownTimer);
            return;
        }

        const totalSeconds = Math.floor(remaining / 1000);
        const days = Math.floor(totalSeconds / 86400);
        const hours = Math.floor((totalSeconds % 86400) / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        values.days.textContent = String(days);
        values.hours.textContent = pad(hours);
        values.minutes.textContent = pad(minutes);
        values.seconds.textContent = pad(seconds);
        labels.days.textContent = days === 1 ? "Day" : "Days";
        labels.hours.textContent = hours === 1 ? "Hour" : "Hours";
        labels.minutes.textContent = minutes === 1 ? "Minute" : "Minutes";
        labels.seconds.textContent = seconds === 1 ? "Second" : "Seconds";
    };

    renderCountdown();
    countdownTimer = window.setInterval(renderCountdown, 1000);
}

const timeline = document.querySelector(".celebrations .timeline");
const timelineRose = document.querySelector(".timeline-rose");

function placeTimelineRose(trackScroll) {
    if (!timeline || !timelineRose) return;

    const roseHeight = timelineRose.offsetHeight;
    const timelineHeight = timeline.offsetHeight;
    const inset = parseFloat(getComputedStyle(timeline, "::before").top) || 0;
    const travel = Math.max(0, timelineHeight - inset * 2 - roseHeight);
    let y = travel / 2;

    if (trackScroll) {
        const rect = timeline.getBoundingClientRect();
        const anchor = window.innerHeight * 0.5;
        y = anchor - rect.top - inset - roseHeight / 2;
        y = Math.max(0, Math.min(travel, y));
    }

    timelineRose.style.transform = `translateX(-50%) translateY(${y}px)`;
}

if (timeline && timelineRose) {
    if (reduceMotion) {
        placeTimelineRose(false);
    } else {
        let roseFrame = 0;

        const onRoseScroll = () => {
            if (roseFrame) return;
            roseFrame = requestAnimationFrame(() => {
                roseFrame = 0;
                placeTimelineRose(true);
            });
        };

        placeTimelineRose(true);
        window.addEventListener("scroll", onRoseScroll, { passive: true });
        window.addEventListener("resize", onRoseScroll);
    }
}

const dateLeaves = document.querySelector(".date-leaves");
const click_cue = document.querySelector("#date-reveal-cue")
if (dateLeaves) {
    const leafNodes = [...dateLeaves.querySelectorAll(".date-leaf")];
    const originX = 251.998;
    const originY = 142.649;

    dateLeaves.addEventListener("click", () => {
        if (dateLeaves.classList.contains("is-open")) return;
        dateLeaves.classList.add("is-open");
        dateLeaves.setAttribute("aria-label", "Date uncovered");

        leafNodes.forEach((leaf, index) => {
            const style = leaf.getAttribute("style");
            const move = style.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)\s*rotate\(([-\d.]+)deg\)/);
            const size = style.match(/width:\s*([\d.]+)px;height:\s*([\d.]+)px/);
            if (!move || !size) return;

            const tx = parseFloat(move[1]);
            const ty = parseFloat(move[2]);
            const rot = parseFloat(move[3]);
            const w = parseFloat(size[1]);
            const h = parseFloat(size[2]);
            const dx = tx + w / 2 - originX;
            const dy = ty + h / 2 - originY;
            const dist = Math.hypot(dx, dy) || 1;
            const push = 190 + (index % 4) * 42;
            const spin = (index % 2 === 0 ? 1 : -1) * (48 + (index % 5) * 16);
            const delay = reduceMotion ? 0 : index * 28;

            leaf.style.transitionDelay = `${delay}ms`;
            if (reduceMotion) leaf.style.transition = "none";
            leaf.style.transform = `translate(${tx + (dx / dist) * push}px, ${ty + (dy / dist) * push}px) rotate(${rot + spin}deg)`;
            leaf.style.opacity = "0.5";
            click_cue.style.display = "none"
        });
    });
}

if (!reduceMotion) {
    const sparkleLayer = document.createElement("div");
    sparkleLayer.className = "sparkle-layer";
    sparkleLayer.setAttribute("aria-hidden", "true");
    document.body.appendChild(sparkleLayer);

    const sparkleColors = ["sparkle--bright", "sparkle--ivory", "sparkle--rose", "sparkle--bright"];

    function spawnSparkle(x, y) {
        const count = 7;

        for (let i = 0; i < count; i += 1) {
            const spark = document.createElement("span");
            const angle = (Math.PI * 2 * (i - 1)) / (count - 1) + (Math.random() - 0.5) * 0.55;
            const dist = i === 0 ? 0 : 18 + Math.random() * 16;
            spark.className = i === 0
                ? "sparkle sparkle--core"
                : `sparkle ${sparkleColors[i % sparkleColors.length]}`;
            spark.style.left = `${x}px`;
            spark.style.top = `${y}px`;
            spark.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
            spark.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
            spark.style.setProperty("--rot", `${Math.random() * 70 - 35}deg`);
            spark.addEventListener("animationend", () => spark.remove(), { once: true });
            sparkleLayer.appendChild(spark);
        }
    }

    document.addEventListener("pointerdown", (event) => {
        if (event.button > 0) return;
        spawnSparkle(event.clientX, event.clientY);
    }, true);
}

const bgMusic = document.querySelector("#bg-music");
const musicToggle = document.querySelector("#music-toggle");
const MUSIC_KEY = "rr-music-on";

function setMusicUi(playing) {
    if (!musicToggle) return;
    musicToggle.setAttribute("aria-pressed", playing ? "true" : "false");
    musicToggle.setAttribute("aria-label", playing ? "Mute music" : "Play music");
}

async function playMusic() {
    if (!bgMusic) return false;
    try {
        bgMusic.volume = 0.45;
        await bgMusic.play();
        setMusicUi(true);
        localStorage.setItem(MUSIC_KEY, "1");
        return true;
    } catch {
        setMusicUi(false);
        return false;
    }
}

function pauseMusic() {
    if (!bgMusic) return;
    bgMusic.pause();
    setMusicUi(false);
    localStorage.setItem(MUSIC_KEY, "0");
}

function musicPrefersOn() {
    return localStorage.getItem(MUSIC_KEY) !== "0";
}

if (bgMusic && musicToggle) {
    bgMusic.volume = 0.45;
    setMusicUi(false);

    musicToggle.addEventListener("click", () => {
        if (bgMusic.paused) {
            playMusic();
        } else {
            pauseMusic();
        }
    });

    if (reduceMotion) {
        /* No envelope gesture — start after the first tap, but let the toggle own its clicks. */
        const kickoff = (event) => {
            if (event.target.closest("#music-toggle")) return;
            if (musicPrefersOn()) playMusic();
            document.removeEventListener("pointerdown", kickoff, true);
        };
        document.addEventListener("pointerdown", kickoff, true);
    }
}
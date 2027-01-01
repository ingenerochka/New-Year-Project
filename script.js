const scene = document.querySelector(".greeting");
const video = document.querySelector(".cat-source");
const purr = document.querySelector(".cat-purr");
const canvas = document.querySelector(".cat-video");
const context = canvas.getContext("2d", { willReadFrequently: true });

function fitScene() {
  const viewport = window.visualViewport;
  const width = viewport?.width ?? document.documentElement.clientWidth;
  const height = viewport?.height ?? window.innerHeight;
  const scale = Math.min(width / 1920, height / 1180, 1);
  scene.style.setProperty("--scene-scale", String(scale));
}

fitScene();
window.addEventListener("resize", fitScene);
window.visualViewport?.addEventListener("resize", fitScene);

video.addEventListener("loadedmetadata", () => {
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  drawFrame();
});

function drawFrame() {
  if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !canvas.width) return;

  context.drawImage(video, 0, 0, canvas.width, canvas.height);
  const frame = context.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = frame.data;

  for (let i = 0; i < pixels.length; i += 4) {
    const brightness = Math.max(pixels[i], pixels[i + 1], pixels[i + 2]);
    if (brightness <= 2) pixels[i + 3] = 0;
    else if (brightness < 32) pixels[i + 3] = Math.round(((brightness - 2) / 30) * 255);
  }

  context.putImageData(frame, 0, 0);
}

function scheduleFrame() {
  drawFrame();
  if (video.paused || video.ended) return;
  if ("requestVideoFrameCallback" in video) video.requestVideoFrameCallback(scheduleFrame);
  else requestAnimationFrame(scheduleFrame);
}

video.addEventListener("play", scheduleFrame);

function playPurr() {
  purr.play().catch(() => {
    // Audio autoplay may require a user gesture in the browser.
    const resumePurr = () => {
      purr.play().catch(() => {});
      window.removeEventListener("pointerdown", resumePurr);
      window.removeEventListener("keydown", resumePurr);
    };
    window.addEventListener("pointerdown", resumePurr, { once: true });
    window.addEventListener("keydown", resumePurr, { once: true });
  });
}

video.addEventListener("play", playPurr);

video.addEventListener("ended", () => {
  video.pause();
  scene.classList.add("is-finished");
  document.querySelector(".wish").setAttribute("aria-hidden", "false");
});

video.play().catch(() => {
  // Muted autoplay is supported by modern browsers; this keeps the page usable
  // if a browser still requires a user gesture.
});

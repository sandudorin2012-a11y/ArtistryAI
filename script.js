
const canvas = document.getElementById("drawingCanvas");
const ctx = canvas.getContext("2d", { willReadFrequently: true });

const colorPicker = document.getElementById("colorPicker");
const brushSize = document.getElementById("brushSize");
const sizeValue = document.getElementById("sizeValue");
const colorHex = document.getElementById("colorHex");
const saveStatus = document.getElementById("saveStatus");

let currentColor = colorPicker.value;
let currentSize = Number(brushSize.value);
let currentTool = "brush";
let currentBackground = "#ffffff";

let drawing = false;
let startX = 0;
let startY = 0;
let snapshot = null;

let history = [];
let historyIndex = -1;
const MAX_HISTORY = 25;

let selectedStyle = "fantasy";

// ----------------------------
// CANVAS INITIALIZATION
// ----------------------------

function initializeCanvas() {
  ctx.fillStyle = currentBackground;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  saveHistory();
}

initializeCanvas();

function setStatus(text) {
  saveStatus.textContent = "● " + text;
}

function saveHistory() {
  if (historyIndex < history.length - 1) {
    history = history.slice(0, historyIndex + 1);
  }

  history.push(canvas.toDataURL("image/png"));

  if (history.length > MAX_HISTORY) {
    history.shift();
  }

  historyIndex = history.length - 1;
  updateHistoryButtons();
}

function updateHistoryButtons() {
  document.getElementById("undoBtn").disabled = historyIndex <= 0;
  document.getElementById("redoBtn").disabled =
    historyIndex >= history.length - 1;
}

function restoreHistory(index) {
  if (index < 0 || index >= history.length) return;

  const image = new Image();

  image.onload = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0);
    historyIndex = index;
    updateHistoryButtons();
    setStatus("Canvas restored");
  };

  image.src = history[index];
}

document.getElementById("undoBtn").addEventListener("click", () => {
  if (historyIndex > 0) {
    restoreHistory(historyIndex - 1);
  }
});

document.getElementById("redoBtn").addEventListener("click", () => {
  if (historyIndex < history.length - 1) {
    restoreHistory(historyIndex + 1);
  }
});

// ----------------------------
// COLOURS AND BRUSH SETTINGS
// ----------------------------

function changeColor(color) {
  currentColor = color;
  colorPicker.value = color;
  colorHex.textContent = color.toUpperCase();
}

colorPicker.addEventListener("input", () => {
  changeColor(colorPicker.value);
});

document.getElementById("palette").addEventListener("click", event => {
  const button = event.target.closest("[data-color]");
  if (button) changeColor(button.dataset.color);
});

brushSize.addEventListener("input", () => {
  currentSize = Number(brushSize.value);
  sizeValue.textContent = currentSize + " px";
});

// ----------------------------
// SELECT DRAWING TOOL
// ----------------------------

const toolNames = {
  brush: "Brush selected",
  eraser: "Eraser selected",
  line: "Line tool selected",
  rectangle: "Rectangle tool selected",
  circle: "Circle tool selected",
  fill: "Background tool selected"
};

document.querySelectorAll(".tool").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tool").forEach(item => {
      item.classList.remove("active");
    });

    button.classList.add("active");
    currentTool = button.dataset.tool;

    document.getElementById("toolStatus").textContent =
      toolNames[currentTool];
  });
});

// ----------------------------
// POINTER COORDINATES
// ----------------------------

function getPosition(event) {
  const rect = canvas.getBoundingClientRect();

  return {
    x: (event.clientX - rect.left) * canvas.width / rect.width,
    y: (event.clientY - rect.top) * canvas.height / rect.height
  };
}

// ----------------------------
// DRAWING ENGINE
// ----------------------------

function drawSegment(x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);

  ctx.lineWidth = currentSize;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (currentTool === "eraser") {
    ctx.globalCompositeOperation = "destination-out";
    ctx.strokeStyle = "rgba(0,0,0,1)";
  } else {
    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = currentColor;
  }

  ctx.stroke();
  ctx.globalCompositeOperation = "source-over";
}

function drawShape(x, y) {
  const width = x - startX;
  const height = y - startY;

  ctx.lineWidth = currentSize;
  ctx.strokeStyle = currentColor;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (currentTool === "line") {
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  if (currentTool === "rectangle") {
    ctx.strokeRect(startX, startY, width, height);
  }

  if (currentTool === "circle") {
    ctx.beginPath();
    ctx.ellipse(
      startX + width / 2,
      startY + height / 2,
      Math.abs(width / 2),
      Math.abs(height / 2),
      0, 0, Math.PI * 2
    );
    ctx.stroke();
  }
}

canvas.addEventListener("pointerdown", event => {
  const position = getPosition(event);

  if (currentTool === "fill") {
    currentBackground = currentColor;
    ctx.fillStyle = currentColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    saveHistory();
    setStatus("Background changed");
    return;
  }

  drawing = true;
  startX = position.x;
  startY = position.y;

  snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);

  canvas.setPointerCapture(event.pointerId);

  if (currentTool === "brush" || currentTool === "eraser") {
    drawSegment(startX, startY, startX + 0.01, startY + 0.01);
  }
});

canvas.addEventListener("pointermove", event => {
  if (!drawing) return;

  const position = getPosition(event);

  if (currentTool === "brush" || currentTool === "eraser") {
    drawSegment(startX, startY, position.x, position.y);
    startX = position.x;
    startY = position.y;
  } else {
    ctx.putImageData(snapshot, 0, 0);
    drawShape(position.x, position.y);
  }
});

function finishDrawing() {
  if (!drawing) return;

  drawing = false;
  snapshot = null;
  saveHistory();
  setStatus("Artwork updated");
}

canvas.addEventListener("pointerup", finishDrawing);
canvas.addEventListener("pointercancel", finishDrawing);
canvas.addEventListener("lostpointercapture", finishDrawing);

// ----------------------------
// BACKGROUND OPTIONS
// ----------------------------

document.querySelectorAll(".bg-option").forEach(button => {
  button.addEventListener("click", () => {
    currentBackground = button.dataset.bg;

    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = currentBackground;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = "source-over";

    document.querySelectorAll(".bg-option").forEach(item => {
      item.classList.remove("selected");
    });

    button.classList.add("selected");
    saveHistory();
    setStatus("Background updated");
  });
});

// ----------------------------
// CLEAR CANVAS
// ----------------------------

document.getElementById("clearBtn").addEventListener("click", () => {
  if (!confirm("Clear your entire canvas?")) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = currentBackground;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  saveHistory();
  setStatus("Canvas cleared");
});

// ----------------------------
// ART STYLE SELECTION
// ----------------------------

document.querySelectorAll(".style-button").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".style-button").forEach(item => {
      item.classList.remove("selected");
    });

    button.classList.add("selected");
    selectedStyle = button.dataset.style;
  });
});

document.querySelectorAll(".ideas button").forEach(button => {
  button.addEventListener("click", () => {
    document.getElementById("artPrompt").value =
      button.dataset.prompt;
  });
});

// ----------------------------
// PROCEDURAL ART GENERATOR
// ----------------------------

const moods = {
  vibrant: ["#5c3dff", "#ff4fa3", "#00c9ff", "#ffcc33", "#19d3a2"],
  sunset: ["#ff512f", "#f09819", "#ee609c", "#7048e8", "#ffd166"],
  ocean: ["#001f54", "#034078", "#1282a2", "#00a6fb", "#90e0ef"],
  neon: ["#7b2ff7", "#f107a3", "#00f5d4", "#fff700", "#00bbf9"],
  pastel: ["#ffcad4", "#cdb4db", "#bde0fe", "#a2d2ff", "#caffbf"],
  monochrome: ["#101820", "#39424e", "#697582", "#b6c0cc", "#f1f3f5"]
};

function hashString(text) {
  let hash = 2166136261;

  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
}

function createRandom(seed) {
  let state = seed || 1;

  return function() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function gradientBackground(random, palette) {
  const gradient = ctx.createLinearGradient(
    0, 0, canvas.width, canvas.height
  );

  gradient.addColorStop(0, palette[0]);
  gradient.addColorStop(0.5, palette[1]);
  gradient.addColorStop(1, palette[2]);

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const glow = ctx.createRadialGradient(
    500, 250, 20, 500, 250, 550
  );

  glow.addColorStop(0, "rgba(255,255,255,0.25)");
  glow.addColorStop(1, "rgba(0,0,0,0)");

  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawStars(random, count, palette) {
  for (let i = 0; i < count; i++) {
    const x = random() * canvas.width;
    const y = random() * canvas.height;
    const radius = 1 + random() * 3;

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = random() > 0.5 ? "#ffffff" : palette[4];
    ctx.globalAlpha = 0.3 + random() * 0.7;
    ctx.fill();
  }

  ctx.globalAlpha = 1;
}

function drawMountains(random, palette, layers = 4) {
  for (let layer = 0; layer < layers; layer++) {
    const baseY = 340 + layer * 70;
    const height = 100 + layer * 25;

    ctx.beginPath();
    ctx.moveTo(0, canvas.height);

    for (let x = 0; x <= canvas.width; x += 25) {
      const y = baseY - random() * height;
      ctx.lineTo(x, y);
    }

    ctx.lineTo(canvas.width, canvas.height);
    ctx.closePath();

    ctx.fillStyle = palette[layer % palette.length];
    ctx.globalAlpha = 0.45 + layer * 0.12;
    ctx.fill();
  }

  ctx.globalAlpha = 1;
}

function drawSun(random, palette) {
  const x = 730 + random() * 100;
  const y = 170 + random() * 100;
  const radius = 65 + random() * 25;

  const glow = ctx.createRadialGradient(
    x, y, 5, x, y, radius * 2.4
  );

  glow.addColorStop(0, "rgba(255,255,255,0.9)");
  glow.addColorStop(0.25, palette[3] + "bb");
  glow.addColorStop(1, "rgba(255,255,255,0)");

  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#fff0c2";
  ctx.fill();
}

function drawClouds(random) {
  for (let i = 0; i < 9; i++) {
    const x = random() * canvas.width;
    const y = 70 + random() * 250;
    const size = 20 + random() * 45;

    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.arc(x + size, y - 12, size * 0.8, 0, Math.PI * 2);
    ctx.arc(x + size * 1.7, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSpace(random, palette) {
  drawStars(random, 300, palette);

  for (let i = 0; i < 5; i++) {
    const x = random() * canvas.width;
    const y = random() * canvas.height;
    const radius = 35 + random() * 85;

    const glow = ctx.createRadialGradient(
      x, y, 5, x, y, radius
    );

    glow.addColorStop(0, palette[i % palette.length] + "dd");
    glow.addColorStop(1, "rgba(0,0,0,0)");

    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  const planetX = 700;
  const planetY = 300;
  const planetRadius = 105;

  const planetGradient = ctx.createLinearGradient(
    planetX - 100, planetY - 100,
    planetX + 100, planetY + 100
  );

  planetGradient.addColorStop(0, palette[2]);
  planetGradient.addColorStop(1, palette[0]);

  ctx.beginPath();
  ctx.arc(planetX, planetY, planetRadius, 0, Math.PI * 2);
  ctx.fillStyle = planetGradient;
  ctx.fill();

  ctx.save();
  ctx.translate(planetX, planetY);
  ctx.rotate(-0.25);
  ctx.beginPath();
  ctx.ellipse(0, 0, 175, 42, 0, 0, Math.PI * 2);
  ctx.strokeStyle = palette[3];
  ctx.lineWidth = 15;
  ctx.globalAlpha = 0.8;
  ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawAbstract(random, palette) {
  for (let i = 0; i < 45; i++) {
    const x = random() * canvas.width;
    const y = random() * canvas.height;
    const size = 30 + random() * 150;

    ctx.globalAlpha = 0.2 + random() * 0.5;
    ctx.fillStyle = palette[Math.floor(random() * palette.length)];

    ctx.beginPath();

    if (random() > 0.5) {
      ctx.arc(x, y, size / 2, 0, Math.PI * 2);
    } else {
      ctx.roundRect(x, y, size, size * 0.5, size * 0.2);
    }

    ctx.fill();
  }

  ctx.globalAlpha = 1;
}

function drawForest(random, palette) {
  drawClouds(random);
  drawSun(random, palette);

  for (let i = 0; i < 30; i++) {
    const x = random() * canvas.width;
    const y = 260 + random() * 250;
    const h = 120 + random() * 170;
    const w = 30 + random() * 40;

    ctx.fillStyle = "#302c43";
    ctx.fillRect(x - 8, y, 16, h);

    ctx.fillStyle = palette[i % palette.length];
    ctx.globalAlpha = 0.7;

    for (let j = 0; j < 3; j++) {
      ctx.beginPath();
      ctx.arc(x, y + j * 30, w - j * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.globalAlpha = 1;

  for (let i = 0; i < 80; i++) {
    const x = random() * canvas.width;
    const y = random() * canvas.height;

    ctx.fillStyle = "#fff3a6";
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.arc(x, y, 2 + random() * 2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = 1;
}

function drawMinimal(random, palette) {
  ctx.fillStyle = palette[0];
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const cx = canvas.width / 2;
  const cy = canvas.height / 2;

  ctx.beginPath();
  ctx.arc(cx, cy, 150, 0, Math.PI * 2);
  ctx.fillStyle = palette[2];
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx + 180, cy - 100, 75, 0, Math.PI * 2);
  ctx.fillStyle = palette[3];
  ctx.fill();

  ctx.fillStyle = palette[4];
  ctx.fillRect(0, 500, canvas.width, 150);

  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.arc(100 + i * 130, 520 + random() * 80, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
  }
}

function drawDream(random, palette) {
  drawClouds(random);

  for (let i = 0; i < 12; i++) {
    const x = random() * canvas.width;
    const y = random() * canvas.height;
    const radius = 30 + random() * 80;

    ctx.shadowBlur = 35;
    ctx.shadowColor = palette[i % palette.length];
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = palette[i % palette.length];
    ctx.globalAlpha = 0.28;
    ctx.fill();
  }

  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
  drawStars(random, 150, palette);
}

// ----------------------------
// GENERATOR CONTROLS
// ----------------------------

async function generateArtwork() {
  const prompt = document.getElementById("artPrompt").value.trim();
  const mood = document.getElementById("moodSelect").value;

  if (!prompt) {
    alert("Please describe the artwork you want to create.");
    return;
  }

  const button = document.getElementById("generateBtn");
  button.disabled = true;
  button.innerHTML = "✦ Creating artwork...";

  setStatus("Generating artwork");

  await new Promise(resolve => setTimeout(resolve, 80));

  try {
    const random = createRandom(hashString(
      prompt + selectedStyle + mood
    ));

    const palette = moods[mood] || moods.vibrant;

    gradientBackground(random, palette);

    switch (selectedStyle) {
      case "fantasy":
        drawClouds(random);
        drawSun(random, palette);
        drawMountains(random, palette, 4);
        drawStars(random, 120, palette);
        break;

      case "abstract":
        drawAbstract(random, palette);
        break;

      case "nature":
        drawClouds(random);
        drawSun(random, palette);
        drawMountains(random, palette, 4);
        drawForest(random, palette);
        break;

      case "space":
        drawSpace(random, palette);
        break;

      case "minimal":
        drawMinimal(random, palette);
        break;

      case "dream":
        drawDream(random, palette);
        break;
    }

    // Decorative highlights
    ctx.globalCompositeOperation = "screen";

    const finalGlow = ctx.createRadialGradient(
      500, 280, 40, 500, 280, 550
    );

    finalGlow.addColorStop(0, "rgba(255,255,255,0.09)");
    finalGlow.addColorStop(1, "rgba(255,255,255,0)");

    ctx.fillStyle = finalGlow;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = "source-over";

    saveHistory();
    setStatus("Artwork generated successfully");
  } catch (error) {
    console.error("Artwork generation error:", error);
    setStatus("Generation failed");
    alert("Something went wrong while generating the artwork.");
  } finally {
    button.disabled = false;
    button.innerHTML = "<span>✦</span> Generate Artwork";
  }
}

document.getElementById("generateBtn").addEventListener(
  "click",
  generateArtwork
);

// ----------------------------
// DOWNLOAD ARTWORK
// ----------------------------

document.getElementById("downloadBtn").addEventListener("click", () => {
  const link = document.createElement("a");
  link.download = "my-artwork.png";
  link.href = canvas.toDataURL("image/png");
  link.click();

  setStatus("PNG exported");
});

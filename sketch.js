const JSON_URL =
  "https://gist.githubusercontent.com/saniyusuf/406b843afdfb9c6a86e25753fe2761f4/raw/075b6aaba5ee43554ecd55006e5d080a8acf08fe/Film.JSON";

let loadedImgAsset = null;
let currentImageFilename = "Nenhuma imagem selecionada";
let currentEffect = "none";
let originalPixels = null;  // Para guardar os pixéis originais

function setup() {
  const cnv = createCanvas(400, 550);
  cnv.parent("canvas-container");
  pixelDensity(1);
  
  const effectSelect = select("#effectSelect");
  const slider = select("#effectSlider");
  const sliderLabel = select("#slider-label");

  function updateSlider() {
    currentEffect = effectSelect.value();
    
    const sliderConfig = {
      none: { label: "Intensity:", disabled: true, min: 0, max: 100, value: 50 },
      threshold: { label: "Threshold:", disabled: false, min: 0, max: 255, value: 127 },
      glitch: { label: "Intensity:", disabled: false, min: 0, max: 200, value: 50 },
      original: { label: "Intensity:", disabled: true, min: 0, max: 100, value: 50 },
      pixelate: { label: "Pixel Size:", disabled: false, min: 2, max: 20, value: 8 },
      invert: { label: "Intensity:", disabled: true, min: 0, max: 100, value: 50 },
      sepia: { label: "Intensity:", disabled: false, min: 0, max: 100, value: 60 },
      vignette: { label: "Darkness:", disabled: false, min: 0, max: 200, value: 80 },
      edgeDetect: { label: "Sensitivity:", disabled: false, min: 10, max: 100, value: 40 },
      pixelSort: { label: "Intensity:", disabled: false, min: 1, max: 50, value: 15 },
      posterize: { label: "Color Levels:", disabled: false, min: 2, max: 16, value: 6 }
    };
    
    const config = sliderConfig[currentEffect] || sliderConfig.none;
    sliderLabel.html(config.label);
    slider.attribute("min", config.min);
    slider.attribute("max", config.max);
    slider.value(config.value);
    if (config.disabled) {
      slider.attribute("disabled", true);
    } else {
      slider.removeAttribute("disabled");
    }
  }

  effectSelect.changed(updateSlider);
  updateSlider();

  fetch(JSON_URL)
    .then((res) => res.json())
    .then((films) => {
      populateYearDropdown(films);
      renderFilms(films);

      const firstValidFilm = films.find(f => f.Poster && f.Poster !== "N/A");
      if (firstValidFilm) {
        loadVisualAsset(firstValidFilm.Poster);
        currentImageFilename = firstValidFilm.Title || "Imagem de Filme";
      }

      select("#yearSelect").changed(() => {
        const selected = select("#yearSelect").value();
        const filtered = selected === "all"
          ? films
          : films.filter((f) => f.Year === selected);
        renderFilms(filtered);
      });
    })
    .catch((err) => console.error("Failed to load films:", err));
}

function draw() {
  background(22, 33, 62);

  if (!loadedImgAsset) {
    fill(255);
    textAlign(CENTER, CENTER);
    text("🎬 Selecione um cartaz de filme...", width / 2, height / 2);
    return;
  }

  push();
  translate(width / 2, height / 2);
  
  let imgWidth = loadedImgAsset.width;
  let imgHeight = loadedImgAsset.height;
  let canvasAspect = width / height;
  let imgAspect = imgWidth / imgHeight;
  let drawWidth, drawHeight;
  
  if (currentEffect === "original") {
    drawWidth = imgWidth;
    drawHeight = imgHeight;
  } else {
    if (imgAspect > canvasAspect) {
      drawWidth = width;
      drawHeight = width / imgAspect;
    } else {
      drawWidth = height * imgAspect;
      drawHeight = height;
    }
  }
  
  image(loadedImgAsset, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
  
  // Aplicar efeitos apenas se não for "original" ou "none"
  if (currentEffect !== "original" && currentEffect !== "none") {
    loadPixels();
    applyEffect(currentEffect);
    updatePixels();
  }
  
  pop();
  
  // Mostrar info da imagem
  fill(255, 220);
  noStroke();
  textSize(11);
  textAlign(LEFT, TOP);
}

function applyEffect(effect) {
  const intensity = select("#effectSlider").value();
  const w = width;
  const h = height;
  
  switch(effect) {
    case "threshold":
      applyThreshold(intensity);
      break;
    case "glitch":
      applyGlitch(intensity);
      break;
    case "pixelate":
      applyPixelate(intensity);
      break;
    case "invert":
      applyInvert();
      break;
    case "sepia":
      applySepia(intensity);
      break;
    case "vignette":
      applyVignette(intensity);
      break;
    case "edgeDetect":
      applyEdgeDetect(intensity);
      break;
    case "pixelSort":
      applyPixelSort(intensity);
      break;
    case "posterize":
      applyPosterize(intensity);
      break;
  }
}

// 1. THRESHOLD - Limiar (preto e branco)
function applyThreshold(level) {
  for (let i = 0; i < pixels.length; i += 4) {
    let r = pixels[i];
    let g = pixels[i + 1];
    let b = pixels[i + 2];
    let bright = (r + g + b) / 3;
    let val = bright > level ? 255 : 0;
    pixels[i] = pixels[i+1] = pixels[i+2] = val;
  }
}

// 2. GLITCH - Efeito glitch com deslocamento
function applyGlitch(intensity) {
  let shift = floor(map(mouseX, 0, width, 0, intensity)) * 4;
  if (shift > 0 && mouseX > 0 && mouseX < width && mouseY > 0 && mouseY < height) {
    for (let i = pixels.length - 1; i >= shift; i--) {
      pixels[i] = pixels[i - shift];
    }
  }
  // Adicionar faixas de cor aleatórias
  for (let i = 0; i < pixels.length; i += 40) {
    if (random(1) < 0.05) {
      let channel = floor(random(3));
      let colorVal = floor(random(255));
      for (let j = 0; j < 20; j++) {
        if (i + j * 4 < pixels.length) {
          pixels[i + j * 4 + channel] = colorVal;
        }
      }
    }
  }
}

// 3. PIXELATE - Efeito de pixelização
function applyPixelate(pixelSize) {
  pixelSize = max(2, floor(pixelSize));
  for (let y = 0; y < height; y += pixelSize) {
    for (let x = 0; x < width; x += pixelSize) {
      let idx = (y * width + x) * 4;
      if (idx < pixels.length) {
        let r = pixels[idx];
        let g = pixels[idx + 1];
        let b = pixels[idx + 2];
        for (let dy = 0; dy < pixelSize && y + dy < height; dy++) {
          for (let dx = 0; dx < pixelSize && x + dx < width; dx++) {
            let nidx = ((y + dy) * width + (x + dx)) * 4;
            if (nidx < pixels.length) {
              pixels[nidx] = r;
              pixels[nidx + 1] = g;
              pixels[nidx + 2] = b;
            }
          }
        }
      }
    }
  }
}

// 4. INVERT - Negativo da imagem
function applyInvert() {
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = 255 - pixels[i];
    pixels[i + 1] = 255 - pixels[i + 1];
    pixels[i + 2] = 255 - pixels[i + 2];
  }
}

// 5. SEPIA - Efeito vintage
function applySepia(intensity) {
  let sepiaIntensity = intensity / 100;
  for (let i = 0; i < pixels.length; i += 4) {
    let r = pixels[i];
    let g = pixels[i + 1];
    let b = pixels[i + 2];
    let tr = (r * 0.393 + g * 0.769 + b * 0.189);
    let tg = (r * 0.349 + g * 0.686 + b * 0.168);
    let tb = (r * 0.272 + g * 0.534 + b * 0.131);
    pixels[i] = constrain(r * (1 - sepiaIntensity) + tr * sepiaIntensity, 0, 255);
    pixels[i + 1] = constrain(g * (1 - sepiaIntensity) + tg * sepiaIntensity, 0, 255);
    pixels[i + 2] = constrain(b * (1 - sepiaIntensity) + tb * sepiaIntensity, 0, 255);
  }
}

// 6. VIGNETTE - Escurece as bordas
function applyVignette(darkness) {
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let idx = (y * width + x) * 4;
      let nx = (x / width) * 2 - 1;
      let ny = (y / height) * 2 - 1;
      let vignette = 1 - (nx * nx + ny * ny) * (darkness / 100);
      vignette = constrain(vignette, 0.3, 1);
      pixels[idx] *= vignette;
      pixels[idx + 1] *= vignette;
      pixels[idx + 2] *= vignette;
    }
  }
}

// 7. EDGE DETECT - Deteção de bordas (estilo desenho)
function applyEdgeDetect(sensitivity) {
  let edgePixels = [];
  let sens = sensitivity / 10;
  
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      let idx = (y * width + x) * 4;
      let gx = 0, gy = 0;
      
      // Matriz Sobel simplificada
      let weights = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
      for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
          let nidx = ((y + ky) * width + (x + kx)) * 4;
          let bright = (pixels[nidx] + pixels[nidx + 1] + pixels[nidx + 2]) / 3;
          let w = weights[(ky + 1) * 3 + (kx + 1)];
          gx += bright * w;
          gy += bright * w;
        }
      }
      let mag = sqrt(gx * gx + gy * gy);
      let edgeVal = mag > sens ? 0 : 255;
      edgePixels[idx] = edgePixels[idx + 1] = edgePixels[idx + 2] = edgeVal;
      edgePixels[idx + 3] = pixels[idx + 3];
    }
  }
  
  for (let i = 0; i < pixels.length; i++) {
    if (edgePixels[i] !== undefined) pixels[i] = edgePixels[i];
  }
}

// 8. PIXEL SORT - Desloca pixéis aleatoriamente (glitch artístico)
function applyPixelSort(intensity) {
  let sortCount = floor(width * intensity / 5);
  for (let i = 0; i < sortCount; i++) {
    let y = floor(random(height));
    let startX = floor(random(width - 20));
    let length = floor(random(10, intensity * 2));
    let rowStart = (y * width + startX) * 4;
    let colors = [];
    
    for (let x = 0; x < length; x++) {
      let idx = rowStart + x * 4;
      colors.push([pixels[idx], pixels[idx + 1], pixels[idx + 2]]);
    }
    
    colors.sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
    
    for (let x = 0; x < length; x++) {
      let idx = rowStart + x * 4;
      pixels[idx] = colors[x][0];
      pixels[idx + 1] = colors[x][1];
      pixels[idx + 2] = colors[x][2];
    }
  }
}

// 9. POSTERIZE - Reduz o número de cores
function applyPosterize(levels) {
  let step = 255 / (levels - 1);
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = round(pixels[i] / step) * step;
    pixels[i + 1] = round(pixels[i + 1] / step) * step;
    pixels[i + 2] = round(pixels[i + 2] / step) * step;
  }
}

function getEffectName(effect) {
  const names = {
    none: "None",
    threshold: "Threshold (B&W)",
    glitch: "Glitch",
    original: "Original Size",
    pixelate: "Pixelate",
    invert: "Invert",
    sepia: "Sepia",
    vignette: "Vignette",
    edgeDetect: "Edge Detect",
    pixelSort: "Pixel Sorting",
    posterize: "Posterize"
  };
  return names[effect] || effect;
}


function loadVisualAsset(url) {
  const cleanUrl = url.replace("http://", "https://");
  loadedImgAsset = loadImage(cleanUrl, () => {
    currentImageFilename = loadedImgAsset.filename || "Imagem carregada";
  });
}

function populateYearDropdown(films) {
  const years = [...new Set(films.map((f) => f.Year))].sort();
  const sel = select("#yearSelect");
  sel.html('<option value="all">All Years</option>');
  years.forEach((y) => {
    const opt = createElement("option", y);
    opt.attribute("value", y);
    opt.parent(sel);
  });
}

function renderFilms(films) {
  const grid = select("#film-grid");
  grid.html("");

  if (films.length === 0) {
    const msg = createElement("p", "Nenhum filme encontrado para este ano.");
    msg.class("no-results");
    msg.parent(grid);
    return;
  }

  films.forEach((film) => {
    const card = createElement("div");
    card.class("film-card");
    
    card.mousePressed(() => {
      if (film.Poster && film.Poster !== "N/A") {
        loadVisualAsset(film.Poster);
        currentImageFilename = film.Title;
      }
    });

    const img = createElement("img");
    let posterUrl = film.Poster && film.Poster !== "N/A"
      ? film.Poster.replace("http://", "https://")
      : "https://via.placeholder.com/220x320?text=Sem+Poster";
      
    img.attribute("src", posterUrl);
    img.attribute("alt", film.Title);
    img.attribute("crossorigin", "anonymous"); 
    img.parent(card);

    const info = createElement("div");
    info.class("film-info");

    createElement("h3", film.Title).parent(info);
    createElement("p", `📅 ${film.Year} · ${film.Runtime}`).parent(info);
    createElement("p", `🎬 ${film.Genre}`).parent(info);

    const rating = createElement("p", `⭐ ${film.imdbRating} / 10`);
    rating.class("rating");
    rating.parent(info);

    info.parent(card);
    card.parent(grid);
  });
}
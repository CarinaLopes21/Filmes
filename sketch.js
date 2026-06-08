const JSON_URL =
  "https://gist.githubusercontent.com/saniyusuf/406b843afdfb9c6a86e25753fe2761f4/raw/075b6aaba5ee43554ecd55006e5d080a8acf08fe/Film.JSON";

let currentImg = null;
let loadedImgAsset = null;

function setup() {
  // Setup interactive canvas environment in target container
  const cnv = createCanvas(400, 550);
  cnv.parent("canvas-container");
  pixelDensity(1); // Keep mapping 1:1 for reliable pixel array looping

  // Fetch API and retain existing capabilities
  fetch(JSON_URL)
    .then((res) => res.json())
    .then((films) => {
      populateYearDropdown(films);
      renderFilms(films);

      // Default load the first available asset with an image on start
      const firstValidFilm = films.find(f => f.Poster && f.Poster !== "N/A");
      if (firstValidFilm) loadVisualAsset(firstValidFilm.Poster);

      select("#yearSelect").changed(() => {
        const selected = select("#yearSelect").value();
        const filtered =
          selected === "all"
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
    text("Select a film card to load image asset...", width / 2, height / 2);
    return;
  }

  // Draw the base asset to the canvas
  image(loadedImgAsset, 0, 0, width, height);

  const effect = select("#effectSelect").value();
  const sliderVal = select("#effectSlider").value();

  if (effect === "threshold") {
    // Process pixel matrix manually for interactive threshold
    loadPixels();
    for (let i = 0; i < pixels.length; i += 4) {
      let r = pixels[i];
      let g = pixels[i + 1];
      let b = pixels[i + 2];
      let bright = (r + g + b) / 3;
      
      // Threshold split using the UI slider value
      let value = bright > sliderVal ? 255 : 0;
      pixels[i] = value;
      pixels[i + 1] = value;
      pixels[i + 2] = value;
    }
    updatePixels();

  } else if (effect === "glitch") {
    // Dynamic Glitch Art using direct pixel array shift driven by mouse position
    loadPixels();
    let shift = Math.floor(map(mouseX, 0, width, 0, sliderVal)) * 4;
    if (shift > 0 && mouseX > 0 && mouseX < width && mouseY > 0 && mouseY < height) {
      for (let i = pixels.length - 1; i >= shift; i--) {
        pixels[i] = pixels[i - shift];
      }
      updatePixels();
    }
  }
}

// Function simulating visual asset loading from API context
function loadVisualAsset(url) {
  // Avoid CORS issues with generic placeholders if active
  const cleanUrl = url.replace("http://", "https://");
  loadedImgAsset = loadImage(cleanUrl, () => {
    loadedImgAsset.resize(width, height);
  });
}

function populateYearDropdown(films) {
  const years = [...new Set(films.map((f) => f.Year))].sort();
  const sel = select("#yearSelect");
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
    const msg = createElement("p", "No films found for this year.");
    msg.class("no-results");
    msg.parent(grid);
    return;
  }

  films.forEach((film) => {
    const card = createElement("div");
    card.class("film-card");
    
    // Configura o evento de clique para carregar o asset no editor (Canvas)
    card.mousePressed(() => {
      if (film.Poster && film.Poster !== "N/A") {
        loadVisualAsset(film.Poster);
      }
    });

    const img = createElement("img");
    
    // CORREÇÃO CORS e HTTP Seguro:
    // 1. Converte http para https para evitar bloqueios de conteúdo misto
    let posterUrl = film.Poster && film.Poster !== "N/A"
      ? film.Poster.replace("http://", "https://")
      : "https://via.placeholder.com/220x320?text=No+Poster";
      
    img.attribute("src", posterUrl);
    img.attribute("alt", film.Title);
    
    // 2. Diz ao navegador para processar a imagem sem restrições estritas de CORS no DOM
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
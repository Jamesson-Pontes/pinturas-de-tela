import { connectCart, add, actionLabel, productPrice } from "./carrinho.js";
import { money, el } from "./shared.js";
let obras = [],
  loja,
  index = 0;
let favorites = new Set();
try {
  favorites = new Set(JSON.parse(localStorage.getItem("favoritas") || "[]"));
} catch {}
const photo = (p) => "/api/foto/" + p.id;
const chat = (text) =>
  "https://wa.me/" + loja.whatsapp + "?text=" + encodeURIComponent(text);
const selected = () => obras.filter((p) => favorites.has(p.id));
function updateCount() {
  saved.textContent = "♡ " + selected().length;
}
function toggle(p) {
  if (favorites.has(p.id)) favorites.delete(p.id);
  else favorites.add(p.id);
  try {
    localStorage.setItem("favoritas", JSON.stringify([...favorites]));
  } catch {}
  updateCount();
  render();
}
function show(...nodes) {
  contents.replaceChildren(...nodes);
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
dismiss.onclick = () => modal.close();
// Os identificadores preservam a direção de arte quando o título muda.
const series = {
  "bf899ed6-4807-4cc7-9a89-cf59af8ae666": "violino",
  "40b22a63-0612-4e59-89d2-88d0bbf08f63": "luar",
  "4bd6f5d3-1daa-4875-8a8b-4a67f1aa5c31": "cavaleiro",
  "549887cf-dba3-4f6e-9b33-a54f68f1a5cb": "estrelas",
  "25d87484-2ca0-4eef-9eb4-c66d545bf159": "aurora",
};
function applyArt(container, p, image) {
  container.dataset.serie = series[p.id] || "nova";
  if (series[p.id]) return;
  // Nas novas telas, escolha a família de cores da parte mais saturada.
  image.addEventListener(
    "load",
    () => {
      if (container.dataset.serie !== "nova") return;
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 12;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(image, 0, 0, 12, 12);
      const data = ctx.getImageData(0, 0, 12, 12).data;
      let best = 0;
      let family = "nova";
      for (let i = 0; i < data.length; i += 4) {
        const [r, g, b] = data.subarray(i, i + 3);
        const saturation = Math.max(r, g, b) - Math.min(r, g, b);
        if (saturation <= best) continue;
        best = saturation;
        if (r > g && r > b) family = g > b ? "violino" : "vinho";
        else if (g > b) family = "aurora";
        else family = r > g ? "luar" : "estrelas";
      }
      container.dataset.serie = family;
    },
    { once: true },
  );
}
function buyButton(p) {
  const button = el("button", "", "btn buy");
  const texture = new Image();
  texture.alt = "";
  texture.loading = "lazy";
  texture.src = photo(p);
  const label = el(
    "span",
    p.status === "Disponível"
      ? "Adicionar ao carrinho"
      : "Encomendar semelhante",
  );
  const plus = el("span", "+", "plus");
  plus.ariaHidden = "true";
  button.ariaLabel = label.textContent + " — " + p.titulo;
  button.title = actionLabel(p);
  button.replaceChildren(texture, label, plus);
  button.onclick = () => add(p);
  return button;
}
function detailsOf(p) {
  const image = new Image();
  applyArt(contents, p, image);
  image.src = photo(p);
  image.alt = p.titulo;
  const pin = el(
    "button",
    favorites.has(p.id) ? "♥ Remover da seleção" : "♡ Salvar na seleção",
  );
  pin.onclick = () => {
    toggle(p);
    detailsOf(p);
  };
  const actions = el("div", "", "actions");
  actions.append(buyButton(p), pin);
  const room = el("button", "Simular na parede", "room-toggle");
  const preview = el("div", "", "room");
  preview.hidden = true;
  const miniature = image.cloneNode();
  preview.append(miniature);
  room.onclick = () => {
    preview.hidden = !preview.hidden;
    image.hidden = !image.hidden;
    room.textContent = preview.hidden
      ? "Simular na parede"
      : "Voltar à foto original";
  };
  show(
    image,
    preview,
    room,
    el("small", p.status),
    el("h3", p.titulo),
    el("strong", money(productPrice(p))),
    el("p", [p.tamanho, p.detalhes].filter(Boolean).join("\n")),
    actions,
  );
}
saved.onclick = () => {
  const works = selected(),
    box = el("div");
  box.append(el("h3", "Minha seleção"));
  if (!works.length)
    box.append(
      el(
        "p",
        "Toque no coração de uma pintura para guardar suas referências neste aparelho.",
      ),
    );
  for (const p of works) {
    const row = el("div", "", "pick");
    const img = new Image();
    img.src = photo(p);
    img.alt = p.titulo;
    const open = el("button", p.titulo);
    open.onclick = () => detailsOf(p);
    const remove = el("button", "Remover");
    remove.onclick = () => {
      toggle(p);
      saved.click();
    };
    row.append(img, open, remove);
    box.append(row);
  }
  if (works.length) {
    const a = el("a", "Pedir orçamento da seleção ↗", "btn");
    a.href = chat(
      "Olá! Gostaria de um orçamento com estas referências: " +
        works.map((p) => p.titulo).join(", "),
    );
    box.append(a);
  }
  show(box);
};
function featureAt(i) {
  if (!obras.length) return;
  index = (i + obras.length) % obras.length;
  const p = obras[index];
  applyArt(feature.closest(".hero"), p, cover);
  cover.src = photo(p);
  cover.alt = p.titulo;
  caption.textContent = p.titulo;
  caption.onclick = () => detailsOf(p);
  frame.onclick = () => detailsOf(p);
  feature.hidden = false;
  previous.hidden = next.hidden = obras.length < 2;
}
previous.onclick = () => featureAt(index - 1);
next.onclick = () => featureAt(index + 1);
const normalize = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
let theme = "";
const collections = {
  "Céus e paisagens": /aurora|noite estrelada|luar|paisagem|ceu|mar |floresta/,
  "Cinema e personagens": /cavaleiro|cinema|personagem|filme/,
  Música: /violinista|musica|piano|violao/,
};
function match(p, key) {
  return !key || collections[key].test(normalize(p.titulo + " " + p.detalhes));
}
function filters() {
  themes.replaceChildren();
  for (const key of ["", ...Object.keys(collections)]) {
    const count = obras.filter((p) => match(p, key)).length;
    if (!count) continue;
    const tab = el("button", (key || "Tudo") + " (" + count + ")");
    tab.setAttribute("aria-pressed", key === theme);
    tab.onclick = () => {
      theme = key;
      filters();
      render();
    };
    themes.append(tab);
  }
}
document.addEventListener("catalogchange", ({ detail }) => {
  obras = detail.works;
  loja = detail.settings;
  feature.hidden = !obras.length;
  featureAt(index);
  updateCount();
  filters();
  render();
});
function render() {
  const results = obras.filter(
    (p) =>
      match(p, theme) &&
      (!filtro.value || p.status === filtro.value) &&
      normalize(p.titulo + " " + p.detalhes).includes(
        normalize(busca.value.trim()),
      ),
  );
  aviso.textContent = results.length
    ? ""
    : obras.length
      ? "Nenhum resultado. Tente outro nome ou filtro."
      : "Em breve, novas telas. Você já pode solicitar uma encomenda.";
  lista.replaceChildren();
  for (const p of results) {
    const card = el("article"),
      open = el("button", "", "art"),
      img = new Image();
    applyArt(card, p, img);
    img.src = photo(p);
    img.alt = p.titulo;
    img.loading = "lazy";
    if (p.titulo === "Violinista no campo") img.className = "violinista";
    if (p.titulo === "Cavaleiro da noite") img.className = "cavaleiro";
    open.append(img);
    open.onclick = () => detailsOf(p);
    const heart = el("button", favorites.has(p.id) ? "♥" : "♡", "heart");
    heart.ariaLabel = "Salvar " + p.titulo;
    heart.setAttribute("aria-pressed", favorites.has(p.id));
    heart.onclick = () => toggle(p);
    const title = el("button", p.titulo, "title");
    title.onclick = open.onclick;
    card.append(
      open,
      heart,
      el("small", p.status),
      title,
      el("div", money(productPrice(p))),
      buyButton(p),
    );
    lista.append(card);
  }
}
brief.onsubmit = (e) => {
  e.preventDefault();
  if (!loja) return;
  location.href = chat(
    "Olá! Quero encomendar uma tela. " +
      brief.elements.idea.value +
      " " +
      brief.elements.size.value,
  );
};
async function get(path) {
  const r = await fetch("/api/" + path);
  if (!r.ok) throw Error();
  return r.json();
}
try {
  [loja, obras] = await Promise.all([get("loja"), get("obras")]);
  document.title = loja.nome + " | Pinturas em tela";
  brand.textContent = artist.textContent = loja.nome;
  story.textContent = loja.texto;
  featureAt(
    Math.max(
      0,
      obras.findIndex((p) => p.id === loja.destaque),
    ),
  );
  connectCart(obras, loja.whatsapp);
  filters();
  function openLinked() {
    const linked = obras.find((p) => location.hash === "#obra-" + p.id);
    if (linked) detailsOf(linked);
  }
  window.addEventListener("hashchange", openLinked);
  openLinked();
  updateCount();
  render();
  busca.oninput = render;
  filtro.onchange = render;
} catch {
  aviso.textContent =
    "A galeria não carregou. Atualize a página ou fale pelo Instagram.";
  brief.hidden = true;
}

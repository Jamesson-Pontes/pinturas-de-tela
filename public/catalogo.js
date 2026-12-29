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
  saved.textContent = "♡ Seleção • " + selected().length;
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
function detailsOf(p) {
  const image = new Image();
  image.src = photo(p);
  image.alt = p.titulo;
  const order = el(
    "a",
    p.status === "Disponível"
      ? "Consultar disponibilidade ↗"
      : "Pedir algo parecido ↗",
    "btn",
  );
  order.href = chat(
    "Olá! Vi a pintura “" +
      p.titulo +
      "” na galeria e gostaria de um orçamento.",
  );
  const pin = el(
    "button",
    favorites.has(p.id) ? "♥ Remover da seleção" : "♡ Salvar na seleção",
  );
  pin.onclick = () => {
    toggle(p);
    detailsOf(p);
  };
  const actions = el("div", "", "actions");
  actions.append(order, pin);
  show(
    image,
    el("small", p.status),
    el("h3", p.titulo),
    el("strong", money(p.centavos)),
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
  cover.src = photo(p);
  cover.alt = p.titulo;
  caption.textContent = p.titulo;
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
function render() {
  const results = obras.filter(
    (p) =>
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
      el("div", money(p.centavos)),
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
  updateCount();
  render();
  busca.oninput = render;
  filtro.onchange = render;
} catch {
  aviso.textContent =
    "A galeria não carregou. Atualize a página ou fale pelo Instagram.";
  brief.hidden = true;
}

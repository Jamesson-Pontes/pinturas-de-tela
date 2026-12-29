import { money, el } from "./shared.js";
const cart = document.querySelector("#cart");
const drawer = document.querySelector("#bag");
const list = document.querySelector("#lines");
const checkout = document.querySelector("#checkout");
const notice = document.querySelector("#notice");
let quantities = new Map();
let catalog = [];
let phone = "";
try {
  const stored = JSON.parse(localStorage.getItem("sacola") || "[]");
  quantities = new Map(
    stored.filter(
      (row) =>
        Array.isArray(row) &&
        typeof row[0] === "string" &&
        Number.isInteger(row[1]) &&
        row[1] > 0 &&
        row[1] <= 99,
    ),
  );
} catch {}
export function productPrice(p) {
  return p.status === "Vendida" ? 0 : p.centavos;
}
export function actionLabel(p) {
  return p.status === "Disponível"
    ? "Adicionar ao carrinho"
    : "Adicionar encomenda ao carrinho";
}
function calculate() {
  const items = catalog
    .filter((p) => quantities.has(p.id))
    .map((p) => {
      const qty = quantities.get(p.id);
      return {
        ...p,
        qty,
        unit: productPrice(p),
        amount: productPrice(p) * qty,
      };
    });
  const count = items.reduce((total, p) => total + p.qty, 0);
  const total = items.reduce((total, p) => total + p.amount, 0);
  const pending = items
    .filter((p) => !p.unit)
    .reduce((sum, p) => sum + p.qty, 0);
  const subtotal = total ? money(total) : "Sob consulta";
  return { items, count, total, pending, subtotal };
}
function change(p, qty) {
  if (qty > 0) quantities.set(p.id, qty);
  else quantities.delete(p.id);
  notice.textContent = "";
  draw();
}
function quantityButton(p, label, text, qty) {
  const button = el("button", text);
  button.type = "button";
  button.ariaLabel = label + " " + p.titulo;
  button.disabled = qty > 99 || qty < 1;
  button.onclick = () => change(p, qty);
  return button;
}
function line(p) {
  const row = el("div", "", "line");
  const img = new Image();
  img.src = "/api/foto/" + p.id;
  img.alt = p.titulo;
  const info = el("div");
  const label =
    p.status === "Disponível" ? "Obra disponível" : "Encomenda semelhante";
  info.append(
    el("b", p.titulo),
    el("div", [label, p.tamanho].filter(Boolean).join(" · "), "description"),
  );
  if (p.unit)
    info.append(el("div", money(p.unit) + " por tela", "description"));
  const controls = el("div", "", "controls");
  const remove = el("button", "Remover", "remove");
  remove.type = "button";
  remove.onclick = () => change(p, 0);
  controls.append(
    quantityButton(p, "Diminuir", "−", p.qty - 1),
    el("span", p.qty),
    quantityButton(p, "Aumentar", "+", p.qty + 1),
    remove,
  );
  info.append(controls, el("strong", money(p.amount)));
  row.append(img, info);
  return row;
}
function draw() {
  const { items, count, subtotal, pending, total } = calculate();
  try {
    localStorage.setItem("sacola", JSON.stringify([...quantities]));
  } catch {}
  cart.textContent = "Carrinho (" + count + ")";
  list.replaceChildren(...items.map(line));
  checkout.hidden = !count;
  if (!count)
    list.append(
      el(
        "p",
        "Seu carrinho está vazio. Escolha uma tela na galeria para começar.",
      ),
    );
  const amount = document.querySelector("#amount");
  amount.textContent =
    total && pending
      ? "Subtotal com preço • " + subtotal
      : "Subtotal • " + subtotal;
  document.querySelector("#pending").textContent =
    (pending
      ? pending +
        " " +
        (pending === 1 ? "tela sob consulta. " : "telas sob consulta. ")
      : "") + "Frete e disponibilidade a confirmar com o artista.";
}
export function connectCart(works, number) {
  catalog = works;
  phone = number;
  for (const id of quantities.keys())
    if (!catalog.some((p) => p.id === id)) quantities.delete(id);
  draw();
  cart.disabled = false;
}
export function add(p) {
  const qty = quantities.get(p.id) || 0;
  if (qty < 99) change(p, qty + 1);
  else notice.textContent = "Limite de 99 unidades por obra.";
  document.querySelector("#modal").close();
  if (!drawer.open) drawer.showModal();
  drawer.scrollTop = 0;
}
cart.onclick = () => {
  drawer.showModal();
  drawer.scrollTop = 0;
};
document.querySelector("#back").onclick = () => drawer.close();
document.querySelector("#continue").onclick = () => {
  drawer.close();
  location.hash = "galeria";
};
function message({ items, total, subtotal, pending }) {
  const fields = new FormData(checkout);
  const lines = [
    "Olá, " +
      document.querySelector("#brand").textContent +
      "! Gostaria de confirmar este pedido:",
    "",
  ];
  for (const p of items) {
    lines.push(
      "*" + p.qty + " × " + p.titulo + "*",
      p.status === "Disponível"
        ? "Obra do catálogo"
        : "Encomenda inspirada nesta tela",
    );
    if (p.tamanho) lines.push("Medidas de referência: " + p.tamanho);
    lines.push(
      p.unit
        ? money(p.unit) + " cada • " + money(p.amount)
        : "Valor sob consulta",
      location.origin + "/#obra-" + p.id,
      "",
    );
  }
  if (total) lines.push("*Subtotal das telas com preço: " + subtotal + "*");
  if (pending)
    lines.push("A orçar: " + pending + (pending === 1 ? " tela" : " telas"));
  for (const [key, label] of [
    ["customer", "Nome"],
    ["city", "Cidade/UF"],
    ["note", "Observações"],
  ]) {
    const value = fields.get(key).trim();
    if (value) lines.push(label + ": " + value);
  }
  lines.push(
    "Pode confirmar a disponibilidade, o prazo e o valor final com frete?",
  );
  return lines.join("\n");
}
checkout.onsubmit = async (e) => {
  e.preventDefault();
  const before = JSON.stringify(calculate().items);
  checkout.inert = true;
  list.inert = true;
  notice.textContent = "Conferindo valores…";
  try {
    const [works, settings] = await Promise.all(
      ["obras", "loja"].map(async (path) => {
        const response = await fetch("/api/" + path, {
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        });
        if (!response.ok) throw Error();
        return response.json();
      }),
    );
    connectCart(works, settings.whatsapp);
    document.dispatchEvent(
      new CustomEvent("catalogchange", { detail: { works, settings } }),
    );
    const current = calculate();
    if (before !== JSON.stringify(current.items) || !current.count) {
      notice.textContent =
        "O catálogo mudou. Confira os itens e valores atualizados antes de continuar.";
      return;
    }
    if (!drawer.open) return;
    notice.textContent = "";
    location.href =
      "https://wa.me/" +
      phone +
      "?text=" +
      encodeURIComponent(message(current));
  } catch {
    notice.textContent =
      "Não foi possível conferir os preços. Verifique a conexão e tente novamente.";
  } finally {
    checkout.inert = false;
    list.inert = false;
  }
};

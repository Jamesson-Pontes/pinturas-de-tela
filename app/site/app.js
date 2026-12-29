import { money, el } from "./shared.js";
const base = ["localhost", "127.0.0.1"].includes(location.hostname)
  ? "/api/"
  : "https://pinturasdetela.pages.dev/api/";
const config = document.querySelector("#store").elements;
const show = (page) => {
  msg.textContent = "";
  for (const [button, view] of [
    [catalog, inventory],
    [newArt, editPane],
    [settings, store],
  ]) {
    if (page === view) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
  for (const section of [inventory, editPane, store])
    section.hidden = page !== section;
  window.scrollTo(0, 0);
};
catalog.onclick = () => show(inventory);
newArt.onclick = () => {
  reset();
  show(editPane);
};
settings.onclick = () => show(store);
query.oninput = () => {
  for (const row of items.children)
    row.hidden = !row.textContent
      .toLowerCase()
      .includes(query.value.toLowerCase());
};
store.onsubmit = async (e) => {
  e.preventDefault();
  store.inert = true;
  document.querySelector("nav").inert = true;
  try {
    await api("loja", "PUT", Object.fromEntries(new FormData(store)));
    msg.textContent = "Vitrine atualizada.";
  } catch (err) {
    msg.textContent = err.message;
  } finally {
    store.inert = false;
    document.querySelector("nav").inert = false;
    window.scrollTo(0, 0);
  }
};
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js");
const form = document.querySelector("#editor"),
  fields = form.elements;

function cents() {
  const value = fields.preco.value.trim();
  if (!value) return 0;
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$|^\d+\.\d{1,2}$/.test(value))
    return null;
  const number =
    value.includes(",") || /\.\d{3}$/.test(value)
      ? value.replaceAll(".", "").replace(",", ".")
      : value;
  return Math.round(Number(number) * 100) || null;
}
function photoStyle(image) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 12;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "nova";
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

  return family;
}
let autoStyle = "nova";
function updateSample() {
  const price = cents();
  const sold = fields.status.value === "Vendida";
  const available = fields.status.value === "Disponível";
  fields.preco.setCustomValidity(
    price === null ? "Informe o preço em reais, por exemplo 145,50." : "",
  );
  shownPrice.textContent = sold
    ? "Sob consulta"
    : price === null
      ? "Confira o preço"
      : money(price);
  cta.textContent = available
    ? "Adicionar ao carrinho"
    : "Encomendar semelhante";
  explain.textContent = sold
    ? "O preço da obra vendida fica guardado. Encomendas semelhantes ficam sob consulta."
    : price
      ? "Este valor por tela entra no subtotal do carrinho."
      : "O cliente poderá pedir orçamento pelo WhatsApp.";
  sample.dataset.serie =
    fields.estilo.value === "auto" ? autoStyle : fields.estilo.value;
}
form.oninput = updateSample;
preview.crossOrigin = "anonymous";
preview.onload = () => {
  autoStyle = photoStyle(preview);
  updateSample();
};
let temporaryUrl;
function setPhoto(src) {
  if (temporaryUrl) URL.revokeObjectURL(temporaryUrl);
  temporaryUrl = src?.startsWith("blob:") ? src : null;
  autoStyle = "nova";
  preview.hidden = texture.hidden = !src;
  if (src) {
    preview.src = texture.src = src;
  } else {
    preview.removeAttribute("src");
    texture.removeAttribute("src");
  }
  updateSample();
}
let token = "",
  editing = null;
async function api(path, method = "GET", data) {
  const r = await fetch(base + path, {
    method,
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: data ? JSON.stringify(data) : undefined,
  });
  if (!r.ok)
    throw Error(
      r.status === 401
        ? "Chave de acesso inválida."
        : "A operação falhou. Confira os dados e tente novamente.",
    );
  return r.json();
}
function reset() {
  editing = null;
  form.reset();
  setPhoto(null);
  heading.textContent = "Adicionar obra";
  fields.imagem.required = true;
}
async function refresh() {
  const [obras, current] = await Promise.all([api("obras"), api("loja")]);
  items.replaceChildren();
  query.value = "";
  stats.textContent =
    obras.length +
    " obras · " +
    obras.filter((p) => p.status === "Disponível").length +
    " disponíveis";

  config.destaque.replaceChildren(new Option("Mais recente", ""));
  for (const p of obras) config.destaque.add(new Option(p.titulo, p.id));
  for (const k of Object.keys(current)) config[k].value = current[k];
  if (!config.destaque.value) config.destaque.selectedIndex = 0;
  if (!obras.length) items.textContent = "Nenhuma obra cadastrada.";
  for (const p of obras) {
    const row = el("div", "", "row"),
      edit = el("button", "Editar", "outline"),
      remove = el("button", "Excluir", "outline");
    edit.onclick = () => {
      show(editPane);

      editing = p.id;
      for (const k of ["titulo", "detalhes", "tamanho", "status"])
        fields[k].value = p[k];
      fields.preco.value = p.centavos
        ? (p.centavos / 100).toFixed(2).replace(".", ",")
        : "";
      fields.estilo.value = p.estilo || "auto";
      setPhoto(thumb.src);
      fields.imagem.value = "";
      fields.imagem.required = false;
      heading.textContent = "Editar obra";
      fields.titulo.focus();
    };
    remove.onclick = async () => {
      if (!confirm("Excluir “" + p.titulo + "” do catálogo?")) return;
      try {
        await api("obras/" + p.id, "DELETE");
        if (editing === p.id) reset();
        await refresh();
        msg.textContent = "Obra excluída.";
        msg.scrollIntoView();
      } catch (e) {
        msg.textContent = e.message;
      }
    };
    const thumb = new Image();
    thumb.src = base + "foto/" + p.id;
    thumb.alt = p.titulo;
    thumb.loading = "lazy";
    row.append(
      thumb,
      el("strong", p.titulo),
      el(
        "div",
        money(p.status === "Vendida" ? 0 : p.centavos) + " · " + p.status,
      ),
      edit,
      remove,
    );
    const link = el("a", "Ver na loja ↗");
    link.href = new URL("/#obra-" + p.id, new URL(base, location.href)).href;
    link.target = "_blank";
    link.rel = "noopener";
    row.append(link);
    items.append(row);
  }
}
login.onsubmit = async (e) => {
  e.preventDefault();
  token = login.elements.key.value.trim();
  try {
    await api("sessao");
    await refresh();
    area.hidden = false;
    show(inventory);
    login.hidden = true;
    login.reset();
    msg.textContent = "";
    reset();
  } catch (e) {
    msg.textContent = e.message;
  }
};
sair.onclick = () => location.reload();
cancelar.onclick = () => {
  reset();
  show(inventory);
};
fields.imagem.onchange = () => {
  const file = fields.imagem.files[0];
  setPhoto(
    file
      ? URL.createObjectURL(file)
      : editing
        ? base + "foto/" + editing
        : null,
  );
};
async function photo(file) {
  const img = await createImageBitmap(file).catch(() => {
    throw Error(
      "Não foi possível abrir a foto. Escolha uma imagem JPEG ou PNG.",
    );
  });
  const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  for (const quality of [0.82, 0.65, 0.48]) {
    const data = canvas.toDataURL("image/jpeg", quality).split(",")[1];
    if (data.length <= 900000) return data;
  }
  throw Error("Escolha uma imagem menor.");
}
form.onsubmit = async (e) => {
  e.preventDefault();
  const btn = e.submitter || form.querySelector("button");
  if (form.inert) return;
  form.inert = true;
  items.inert = true;
  document.querySelector("nav").inert = true;
  btn.disabled = true;
  btn.textContent = "Salvando…";
  try {
    const data = {};
    for (const k of ["titulo", "detalhes", "tamanho", "status"])
      data[k] = fields[k].value.trim();
    data.centavos = cents();
    data.estilo = fields.estilo.value;
    if (fields.imagem.files.length)
      data.foto = await photo(fields.imagem.files[0]);
    await api(
      editing ? "obras/" + editing : "obras",
      editing ? "PUT" : "POST",
      data,
    );
    reset();
    show(inventory);
    await refresh().catch(() => {
      throw Error("Obra salva. Atualize o painel para recarregar a lista.");
    });
    msg.textContent = "Obra salva no catálogo.";
    msg.scrollIntoView();
  } catch (e) {
    msg.textContent = e.message;
    msg.scrollIntoView();
  } finally {
    btn.disabled = false;
    form.inert = false;
    items.inert = false;
    document.querySelector("nav").inert = false;
    btn.textContent = "Salvar obra";
  }
};

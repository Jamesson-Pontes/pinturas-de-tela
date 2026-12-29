import { money, el } from "./shared.js";
const base = ["localhost", "127.0.0.1"].includes(location.hostname)
  ? "/api/"
  : "https://pinturasdetela.pages.dev/api/";
const config = document.querySelector("#store").elements;
const show = (page) => {
  msg.textContent = "";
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
  preview.hidden = true;
  heading.textContent = "Adicionar obra";
  fields.imagem.required = true;
}
async function refresh() {
  const obras = await api("obras");
  items.replaceChildren();
  query.value = "";
  stats.textContent =
    obras.length +
    " obras · " +
    obras.filter((p) => p.status === "Disponível").length +
    " disponíveis";
  const current = await api("loja");
  config.destaque.replaceChildren(new Option("Mais recente", ""));
  for (const p of obras) config.destaque.add(new Option(p.titulo, p.id));
  for (const k of Object.keys(current)) config[k].value = current[k];
  if (!obras.length) items.textContent = "Nenhuma obra cadastrada.";
  for (const p of obras) {
    const row = el("div", "", "row"),
      edit = el("button", "Editar", "outline"),
      remove = el("button", "Excluir", "outline");
    edit.onclick = () => {
      show(editPane);
      preview.src = thumb.src;
      preview.hidden = false;
      editing = p.id;
      for (const k of ["titulo", "detalhes", "tamanho", "status"])
        fields[k].value = p[k];
      fields.preco.value = p.centavos ? (p.centavos / 100).toFixed(2) : "";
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
      el("div", money(p.centavos) + " · " + p.status),
      edit,
      remove,
    );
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
  if (fields.imagem.files.length) {
    preview.src = URL.createObjectURL(fields.imagem.files[0]);
    preview.hidden = false;
  }
};
async function photo(file) {
  const img = await createImageBitmap(file);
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
  const btn = e.submitter;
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
    data.centavos = Math.round(Number(fields.preco.value) * 100);
    if (fields.imagem.files.length)
      data.foto = await photo(fields.imagem.files[0]);
    await api(
      editing ? "obras/" + editing : "obras",
      editing ? "PUT" : "POST",
      data,
    );
    reset();
    await refresh();
    show(inventory);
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

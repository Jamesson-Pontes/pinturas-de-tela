import { money, el } from "./shared.js";
const form = document.querySelector("#editor"),
  fields = form.elements;
let token = "",
  editing = null;
async function api(path, method = "GET", data) {
  const r = await fetch("/api/" + path, {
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
  heading.textContent = "Adicionar obra";
  fields.imagem.required = true;
}
async function refresh() {
  const obras = await api("obras");
  items.replaceChildren();
  if (!obras.length) items.textContent = "Nenhuma obra cadastrada.";
  for (const p of obras) {
    const row = el("div", "", "row"),
      edit = el("button", "Editar", "outline"),
      remove = el("button", "Excluir", "outline");
    edit.onclick = () => {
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
    thumb.src = "/api/foto/" + p.id;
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
cancelar.onclick = reset;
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
    msg.textContent = "Obra salva no catálogo.";
    msg.scrollIntoView();
  } catch (e) {
    msg.textContent = e.message;
    msg.scrollIntoView();
  } finally {
    btn.disabled = false;
    form.inert = false;
    items.inert = false;
    btn.textContent = "Salvar obra";
  }
};

import { money, el } from "./shared.js";
let obras = [];
function render() {
  const termo = busca.value.trim().toLocaleLowerCase("pt-BR");
  const filtered = obras.filter(
    (p) =>
      (p.titulo + " " + p.detalhes)
        .toLocaleLowerCase("pt-BR")
        .includes(termo) &&
      (filtro.value === "Todas" || filtro.value === p.status),
  );
  aviso.textContent = filtered.length
    ? ""
    : obras.length
      ? "Nenhuma obra encontrada com esses filtros."
      : "As obras ainda estão sendo cadastradas. Consulte a loja pelo Instagram.";
  lista.replaceChildren();
  for (const p of filtered) {
    const card = el("article", "", "card"),
      img = document.createElement("img");
    img.src = "/api/foto/" + p.id;
    img.alt = p.titulo;
    img.loading = "lazy";
    card.append(
      img,
      el("div", p.status, "tag"),
      el("h3", p.titulo),
      el("strong", money(p.centavos)),
      el("p", [p.tamanho, p.detalhes].filter(Boolean).join("\n")),
    );
    const link = el(
      "a",
      p.status === "Disponível"
        ? "Consultar pelo WhatsApp ↗"
        : "Encomendar algo parecido ↗",
    );
    link.href =
      "https://wa.me/5592995146460?text=" +
      encodeURIComponent(
        "Olá! Vi a tela “" + p.titulo + "” no site e gostaria de um orçamento.",
      );
    const zoom = el("button", "", "zoom");
    zoom.ariaLabel = "Ampliar " + p.titulo;
    img.replaceWith(zoom);
    zoom.append(img);
    zoom.onclick = () => {
      const d = el("dialog", "");
      const close = el("button", "Fechar");
      close.onclick = () => d.close();
      d.append(img.cloneNode(), close);
      document.body.append(d);
      d.onclose = () => d.remove();
      d.showModal();
    };
    card.append(link);
    lista.append(card);
  }
}
try {
  const r = await fetch("/api/obras");
  if (!r.ok) throw Error();
  obras = await r.json();
  if (obras.length) {
    const p = obras.find((o) => o.titulo === "Noite estrelada") || obras[0];
    const image = new Image();
    image.src = "/api/foto/" + p.id;
    image.alt = p.titulo;
    destaque.append(image, el("figcaption", p.titulo));
    destaque.hidden = false;
  }
  render();
  busca.oninput = render;
  filtro.onchange = render;
} catch {
  aviso.textContent =
    "Não foi possível carregar o catálogo. Atualize a página para tentar novamente.";
}

export async function onRequest(context) {
  const request = context.request;
  const isApp =
    request.headers.get("Origin") === "https://alcantara-gestao.pages.dev";
  const response =
    request.method === "OPTIONS"
      ? new Response(null, { status: 204 })
      : await handle(context);
  response.headers.set("Vary", "Origin");
  if (isApp) {
    response.headers.set(
      "Access-Control-Allow-Origin",
      "https://alcantara-gestao.pages.dev",
    );
    response.headers.set(
      "Access-Control-Allow-Methods",
      "GET, POST, PUT, DELETE, OPTIONS",
    );
    response.headers.set(
      "Access-Control-Allow-Headers",
      "Content-Type, Authorization",
    );
  }
  return response;
}
async function handle({ request, env, params }) {
  const [resource, id, extra] = params.path || [];
  const json = (v, s = 200) =>
    Response.json(v, { status: s, headers: { "Cache-Control": "no-store" } });
  if (extra || !["obras", "foto", "sessao", "loja"].includes(resource))
    return json({}, 404);
  if (request.method === "GET" && resource === "foto" && id) {
    const row = await env.DB.prepare("SELECT foto FROM obras WHERE id=?")
      .bind(id)
      .first();
    if (!row) return json({}, 404);
    return new Response(
      Uint8Array.from(atob(row.foto), (c) => c.charCodeAt(0)),
      {
        headers: {
          "Content-Type": "image/jpeg",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "no-cache",
        },
      },
    );
  }
  if (request.method === "GET" && resource === "obras" && !id) {
    const { results } = await env.DB.prepare(
      "SELECT id,titulo,detalhes,tamanho,centavos,status,estilo FROM obras ORDER BY criado DESC",
    ).all();
    return json(results);
  }
  if (resource === "loja" && request.method === "GET") {
    const row = await env.DB.prepare(
      "SELECT dados FROM loja WHERE id=1",
    ).first();
    return json(
      row
        ? JSON.parse(row.dados)
        : {
            nome: "Alcântara",
            whatsapp: "5592995146460",
            destaque: "549887cf-dba3-4f6e-9b33-a54f68f1a5cb",
            texto:
              "Da luz de uma aurora às cenas do cinema, escolha uma pintura ou encomende uma tela com a sua história.",
          },
    );
  }
  if (
    !env.ADMIN_KEY ||
    request.headers.get("Authorization") !== "Bearer " + env.ADMIN_KEY
  )
    return json({}, 401);
  if (resource === "sessao" && request.method === "GET")
    return json({ ok: true });
  if (resource === "loja" && request.method === "PUT") {
    const data = await request.json().catch(() => null);
    if (
      !data ||
      !["nome", "texto", "destaque", "whatsapp"].every(
        (k) => typeof data[k] === "string",
      ) ||
      !data.nome.trim() ||
      data.nome.length > 40 ||
      data.texto.length > 320 ||
      data.destaque.length > 60 ||
      !/^55[0-9]{10,11}$/.test(data.whatsapp)
    )
      return json({}, 400);
    const { nome, texto, destaque, whatsapp } = data;
    await env.DB.prepare("INSERT OR REPLACE INTO loja VALUES(1,?)")
      .bind(JSON.stringify({ nome, texto, destaque, whatsapp }))
      .run();
    return json({ ok: true });
  }
  if (resource !== "obras") return json({}, 404);
  if (id && request.method === "DELETE") {
    await env.DB.prepare("DELETE FROM obras WHERE id=?").bind(id).run();
    return json({ ok: true });
  }
  if (!(id ? request.method === "PUT" : request.method === "POST"))
    return json({}, 405);
  const data = await request.json().catch(() => null);
  if (!data) return json({}, 400);
  const { titulo, detalhes, tamanho, centavos, status, foto, estilo } = data;
  if (
    (estilo !== undefined &&
      ![
        "auto",
        "violino",
        "luar",
        "cavaleiro",
        "estrelas",
        "aurora",
        "vinho",
      ].includes(estilo)) ||
    typeof titulo !== "string" ||
    !titulo.trim() ||
    titulo.length > 120 ||
    typeof detalhes !== "string" ||
    detalhes.length > 2000 ||
    typeof tamanho !== "string" ||
    tamanho.length > 80 ||
    !Number.isSafeInteger(centavos) ||
    centavos < 0 ||
    !["Disponível", "Vendida", "Portfólio"].includes(status)
  )
    return json({}, 400);
  if (
    (!id || foto != null) &&
    (typeof foto !== "string" ||
      foto.length > 900000 ||
      !/^\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(foto) ||
      foto.length % 4 !== 0)
  )
    return json({}, 400);
  if (id) {
    const r = await env.DB.prepare(
      "UPDATE obras SET titulo=?,detalhes=?,tamanho=?,centavos=?,status=?,foto=COALESCE(?,foto),estilo=COALESCE(?,estilo) WHERE id=?",
    )
      .bind(
        titulo.trim(),
        detalhes,
        tamanho,
        centavos,
        status,
        foto ?? null,
        estilo ?? null,
        id,
      )
      .run();
    return json({ ok: !!r.meta.changes }, r.meta.changes ? 200 : 404);
  }
  const key = crypto.randomUUID();
  await env.DB.prepare(
    "INSERT INTO obras (id,titulo,detalhes,tamanho,centavos,status,foto,criado,estilo) VALUES(?,?,?,?,?,?,?,?,?)",
  )
    .bind(
      key,
      titulo.trim(),
      detalhes,
      tamanho,
      centavos,
      status,
      foto,
      Date.now(),
      estilo ?? "auto",
    )
    .run();
  return json({ id: key }, 201);
}

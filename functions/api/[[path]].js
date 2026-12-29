export async function onRequest({ request, env, params }) {
  const [resource, id, extra] = params.path || [];
  const json = (v, s = 200) =>
    Response.json(v, { status: s, headers: { "Cache-Control": "no-store" } });
  if (extra || !["obras", "foto", "sessao"].includes(resource))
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
      "SELECT id,titulo,detalhes,tamanho,centavos,status FROM obras ORDER BY criado DESC",
    ).all();
    return json(results);
  }
  if (
    !env.ADMIN_KEY ||
    request.headers.get("Authorization") !== "Bearer " + env.ADMIN_KEY
  )
    return json({}, 401);
  if (resource === "sessao" && request.method === "GET")
    return json({ ok: true });
  if (resource !== "obras") return json({}, 404);
  if (id && request.method === "DELETE") {
    await env.DB.prepare("DELETE FROM obras WHERE id=?").bind(id).run();
    return json({ ok: true });
  }
  if (!(id ? request.method === "PUT" : request.method === "POST"))
    return json({}, 405);
  const data = await request.json().catch(() => null);
  if (!data) return json({}, 400);
  const { titulo, detalhes, tamanho, centavos, status, foto } = data;
  if (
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
      "UPDATE obras SET titulo=?,detalhes=?,tamanho=?,centavos=?,status=?,foto=COALESCE(?,foto) WHERE id=?",
    )
      .bind(
        titulo.trim(),
        detalhes,
        tamanho,
        centavos,
        status,
        foto ?? null,
        id,
      )
      .run();
    return json({ ok: !!r.meta.changes }, r.meta.changes ? 200 : 404);
  }
  const key = crypto.randomUUID();
  await env.DB.prepare("INSERT INTO obras VALUES(?,?,?,?,?,?,?,?)")
    .bind(
      key,
      titulo.trim(),
      detalhes,
      tamanho,
      centavos,
      status,
      foto,
      Date.now(),
    )
    .run();
  return json({ id: key }, 201);
}

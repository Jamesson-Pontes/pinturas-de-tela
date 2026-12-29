// O painel usa dados atuais da loja e exige conexão para publicar.
self.addEventListener("fetch", (event) => {
  if (event.request.mode === "navigate")
    event.respondWith(
      fetch(event.request).catch(
        () =>
          new Response("Conecte-se à internet para gerenciar a loja.", {
            headers: { "Content-Type": "text/plain;charset=utf-8" },
          }),
      ),
    );
});

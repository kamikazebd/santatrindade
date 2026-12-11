
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);

  const alphabet = "abcdefghijklmnopqrstuvwxyz";
  const numbers = "0123456789";
  const cleanChars = "abcdefghjkmnpqrstuvwxyz23456789";

  let usernames = JSON.parse(
    localStorage.getItem("g3treis_usernames") || "[]"
  );

  function save() {
    localStorage.setItem(
      "g3treis_usernames",
      JSON.stringify(usernames)
    );
  }

  function toast(message) {
    const el = $("toast");
    el.textContent = message;
    el.classList.add("show");
    setTimeout(() => el.classList.remove("show"), 2200);
  }

  function randomChar(chars) {
    return chars[Math.floor(Math.random() * chars.length)];
  }

  function generateUsername(length, style) {
    let chars = alphabet;

    if (style === "alnum" || style === "all") {
      chars += numbers;
    }

    if (style === "clean") {
      chars = cleanChars;
    }

    if (style === "cyber") {
      chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    }

    let result = "";

    for (let i = 0; i < length; i++) {
      result += randomChar(chars);
    }

    return result;
  }

  function generate() {
    const selectedLength = $("length").value;
    const style = $("style").value;
    const quantity = Number($("quantity").value);

    const lengths = selectedLength === "any"
      ? [3, 4, 5]
      : [Number(selectedLength)];

    const existing = new Set(usernames.map(u => u.name));
    let created = 0;
    let attempts = 0;

    while (created < quantity && attempts < quantity * 100) {
      attempts++;

      const length = randomChar(lengths.map(String));
      const name = generateUsername(Number(length), style);

      if (existing.has(name)) continue;

      existing.add(name);

      usernames.unshift({
        name,
        status: "unchecked",
        favorite: false,
        created: Date.now()
      });

      created++;
    }

    save();
    render();

    toast(`${created} usernames gerados.`);
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  function render() {
    const query = $("search").value.toLowerCase();
    const filter = $("filter").value;
    const sort = $("sort").value;

    let list = usernames.filter(user => {
      const matchesSearch = user.name.includes(query);

      let matchesFilter = true;

      if (filter === "favorites") {
        matchesFilter = user.favorite;
      } else if (filter !== "all") {
        matchesFilter = user.status === filter;
      }

      return matchesSearch && matchesFilter;
    });

    if (sort === "az") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }

    if (sort === "short") {
      list.sort((a, b) => a.name.length - b.name.length);
    }

    $("resultCount").textContent = usernames.length;
    $("shown").textContent = `${list.length} ITENS`;

    $("empty").style.display = list.length ? "none" : "flex";

    $("list").innerHTML = list.map(user => {
      const statusNames = {
        unchecked: "NÃO VERIFICADO",
        available: "DISPONÍVEL",
        taken: "INDISPONÍVEL"
      };

      return `
        <div class="user-card" data-name="${escapeHTML(user.name)}">
          <div class="user-left">
            <div>
              <div class="username">${escapeHTML(user.name)}</div>
              <div class="user-meta">
                ${user.name.length} CARACTERES
              </div>
            </div>
          </div>

          <div class="actions">
            <select class="status ${user.status}" data-action="status"
              aria-label="Status de ${escapeHTML(user.name)}">
              <option value="unchecked" ${user.status === "unchecked" ? "selected" : ""}>Não verificado</option>
              <option value="available" ${user.status === "available" ? "selected" : ""}>Disponível</option>
              <option value="taken" ${user.status === "taken" ? "selected" : ""}>Indisponível</option>
            </select>

            <button class="icon-btn ${user.favorite ? "fav" : ""}"
              data-action="favorite" aria-label="Favoritar">
              ${user.favorite ? "★" : "☆"}
            </button>

            <button class="icon-btn" data-action="copy"
              aria-label="Copiar username">⧉</button>
          </div>
        </div>
      `;
    }).join("");
  }

  function exportCSV() {
    if (!usernames.length) {
      toast("Não há resultados para exportar.");
      return;
    }

    const rows = [
      ["Username", "Caracteres", "Status", "Favorito"],
      ...usernames.map(user => [
        user.name,
        user.name.length,
        user.status,
        user.favorite ? "Sim" : "Não"
      ])
    ];

    const csv = "\uFEFF" + rows
      .map(row => row.map(value =>
        `"${String(value).replace(/"/g, '""')}"`
      ).join(";"))
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "G3TREIS-usernames.csv";
    link.click();

    URL.revokeObjectURL(url);

    toast("Arquivo CSV exportado.");
  }

  $("generate").addEventListener("click", generate);

  $("search").addEventListener("input", render);
  $("filter").addEventListener("change", render);
  $("sort").addEventListener("change", render);

  $("export").addEventListener("click", exportCSV);

  $("clear").addEventListener("click", () => {
    if (!usernames.length) return;

    if (confirm("Deseja apagar todos os usernames do painel?")) {
      usernames = [];
      save();
      render();
      toast("Painel limpo.");
    }
  });

  $("list").addEventListener("change", event => {
    if (event.target.dataset.action !== "status") return;

    const card = event.target.closest(".user-card");
    const user = usernames.find(
      item => item.name === card.dataset.name
    );

    if (!user) return;

    user.status = event.target.value;
    save();
    render();
  });

  $("list").addEventListener("click", async event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const card = button.closest(".user-card");
    const user = usernames.find(
      item => item.name === card.dataset.name
    );

    if (!user) return;

    const action = button.dataset.action;

    if (action === "favorite") {
      user.favorite = !user.favorite;
      save();
      render();
    }

    if (action === "copy") {
      try {
        await navigator.clipboard.writeText(user.name);
        toast(`@${user.name} copiado.`);
      } catch {
        toast("Não foi possível copiar automaticamente.");
      }
    }
  });

  render();
})();
      

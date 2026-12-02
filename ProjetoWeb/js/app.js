const STORAGE_KEY = "staysync-pms-state";

const seedState = {
  theme: "light",
  profile: "Recepção",
  rooms: [
    { id: "101", category: "Casal Standard", rate: 250, status: "disponivel", guest: null },
    { id: "102", category: "Suíte Master", rate: 450, status: "ocupado", guest: "Carlos Silva", checkin: "20/11/2026", consumption: [{ name: "Água Mineral", qty: 2, price: 6 }] },
    { id: "103", category: "Solteiro", rate: 180, status: "sujo", guest: null, waited: 35 },
    { id: "201", category: "Suíte Master", rate: 420, status: "em-limpeza", guest: null, cleaning: 12 },
    { id: "202", category: "Casal Standard", rate: 260, status: "disponivel", guest: null },
    { id: "203", category: "Duplo", rate: 300, status: "ocupado", guest: "Ana Martins", checkin: "29/11/2026", consumption: [] },
    { id: "204", category: "Suíte Executiva", rate: 520, status: "manutencao", guest: null },
    { id: "301", category: "Casal Standard", rate: 240, status: "disponivel", guest: null }
  ],
  history: [
    { date: "20/11/2026 14:00", room: "102", guest: "Carlos Silva", action: "Check-in", profile: "Recepção" },
    { date: "20/11/2026 14:05", room: "102", guest: "Carlos Silva", action: "Consumo", profile: "Recepção" },
    { date: "20/11/2026 13:20", room: "103", guest: "-", action: "Check-out", profile: "Recepção" },
    { date: "20/11/2026 13:45", room: "103", guest: "-", action: "Iniciar limpeza", profile: "Governança" }
  ],
  apiKey: ""
};

function loadState() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return stored ? { ...seedState, ...stored } : structuredClone(seedState);
  } catch {
    return structuredClone(seedState);
  }
}

let state = loadState();
let currentView = "dashboard";
let dataTableInstance = null;
document.body.classList.toggle("dark", state.theme === "dark");

function saveState(message) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  document.body.classList.toggle("dark", state.theme === "dark");
  if (message) toast(message, "success");
}

function statusLabel(status) {
  return { disponivel: "Disponível", ocupado: "Ocupado", sujo: "Sujo", "em-limpeza": "Em Limpeza", manutencao: "Manutenção" }[status] || status;
}

function statusClass(status) {
  return status === "em-limpeza" ? "status-em-limpeza" : `status-${status}`;
}

function icon(name) {
  const icons = { dashboard: "▦", rooms: "⌂", housekeeping: "◆", management: "⚙", history: "↻", settings: "⚙", logout: "↪" };
  return icons[name] || "•";
}

function brandMarkup() {
  return `<div class="brand-lockup"><div class="brand-mark">S</div><div><div class="brand-name">StaySync PMS</div><div class="brand-subtitle">Property Management</div></div></div>`;
}

function toast(message, type = "success") {
  const root = document.getElementById("toast-root");
  const item = document.createElement("div");
  item.className = `toast ${type}`;
  item.textContent = message;
  root.appendChild(item);
  setTimeout(() => item.remove(), 3200);
}

function openLogin() {
  currentView = "login";
  document.getElementById("app").innerHTML = `
    <main class="login-page">
      <section class="login-card" aria-labelledby="login-title">
        <div class="brand-lockup large"><div class="brand-mark">S</div><div><div class="brand-name">StaySync PMS</div><div class="brand-subtitle">Gestão Hoteleira Inteligente</div></div></div>
        <h1 id="login-title">Bem-vindo</h1>
        <p class="lead">Entre para gerenciar a operação do hotel.</p>
        <form id="login-form" class="form-grid">
          <div class="field"><label for="login-profile">Perfil de acesso</label>
            <select id="login-profile"><option>Recepção</option><option>Governança</option><option>Gerência</option></select>
          </div>
          <div class="field"><label for="login-user">Usuário</label><input id="login-user" value="admin" autocomplete="username" required></div>
          <div class="field"><label for="login-password">Senha</label>
            <div class="password-wrap"><input id="login-password" type="password" value="admin" autocomplete="current-password" required><button class="password-toggle" type="button" id="password-toggle" aria-label="Mostrar senha">◉</button></div>
          </div>
          <button class="login-button" type="submit">Entrar no sistema</button>
        </form>
      </section>
    </main>`;
  document.getElementById("password-toggle").addEventListener("click", (event) => {
    const input = document.getElementById("login-password");
    const showing = input.type === "text";
    input.type = showing ? "password" : "text";
    event.currentTarget.textContent = showing ? "◉" : "●";
  });
  document.getElementById("login-form").addEventListener("submit", (event) => {
    event.preventDefault();
    state.profile = document.getElementById("login-profile").value;
    saveState();
    toast(`Bem-vindo, ${state.profile}!`, "success");
    renderApp();
  });
}

function shellTemplate(content) {
  return `
    <div class="app-shell">
      <aside class="sidebar" id="sidebar">
        ${brandMarkup()}
        <nav class="sidebar-nav" aria-label="Menu principal">
          ${navButton("dashboard", "Dashboard")}
          ${navButton("rooms", "Mapa de Quartos")}
          ${navButton("housekeeping", "Governança")}
          ${navButton("management", "Gestão de UHs")}
          ${navButton("history", "Histórico")}
          ${navButton("settings", "Configurações")}
        </nav>
        <div class="sidebar-footer">StaySync PMS v1.0<br>Sincronização ativa</div>
      </aside>
      <div class="main-shell">
        <header class="topbar">
          <div class="toolbar"><button class="icon-button mobile-menu" id="mobile-menu" aria-label="Abrir menu">☰</button><strong id="topbar-title"></strong></div>
          <div class="topbar-actions">
            <div class="profile"><div class="profile-badge">${state.profile.slice(0, 1)}</div><span>${state.profile}</span></div>
            <button class="icon-button" id="theme-toggle" title="Alternar tema" aria-label="Alternar tema">${state.theme === "dark" ? "☀" : "◐"}</button>
            <button class="ghost-button" id="logout">Sair</button>
          </div>
        </header>
        <main class="page-main" id="page-main">${content}</main>
        <footer class="app-footer"><span>© 2026 StaySync PMS</span><span><span class="sync-dot">●</span> Dados sincronizados</span></footer>
      </div>
    </div>`;
}

function navButton(view, label) {
  return `<button class="nav-button ${currentView === view ? "active" : ""}" data-view="${view}"><span>${icon(view)}</span><span>${label}</span></button>`;
}

function renderApp() {
  document.getElementById("app").innerHTML = shellTemplate("");
  document.querySelectorAll(".nav-button").forEach(button => button.addEventListener("click", () => navigate(button.dataset.view)));
  document.getElementById("theme-toggle").addEventListener("click", toggleTheme);
  document.getElementById("logout").addEventListener("click", openLogin);
  document.getElementById("mobile-menu").addEventListener("click", () => document.getElementById("sidebar").classList.toggle("open"));
  navigate(currentView || "dashboard");
}

function navigate(view) {
  currentView = view;
  document.querySelectorAll(".nav-button").forEach(button => button.classList.toggle("active", button.dataset.view === view));
  document.getElementById("sidebar").classList.remove("open");
  const titles = { dashboard: "Dashboard", rooms: "Mapa de Quartos", housekeeping: "Governança", management: "Gestão de UHs", history: "Histórico", settings: "Configurações" };
  document.getElementById("topbar-title").textContent = titles[view];
  const main = document.getElementById("page-main");
  const renderers = { dashboard: renderDashboard, rooms: renderRooms, housekeeping: renderHousekeeping, management: renderManagement, history: renderHistory, settings: renderSettings };
  (renderers[view] || renderDashboard)(main);
}

function toggleTheme() {
  state.theme = state.theme === "dark" ? "light" : "dark";
  saveState();
  document.getElementById("theme-toggle").textContent = state.theme === "dark" ? "☀" : "◐";
}

function renderDashboard(main) {
  const occupied = state.rooms.filter(room => room.status === "ocupado").length;
  const clean = state.rooms.filter(room => room.status === "disponivel").length;
  const dirty = state.rooms.filter(room => room.status === "sujo" || room.status === "em-limpeza").length;
  const revenue = state.rooms.filter(room => room.status === "ocupado").reduce((sum, room) => sum + room.rate, 0);
  main.innerHTML = `
    <div class="page-header"><div><h1>Painel operacional</h1><p>Resumo da performance da propriedade</p></div><button class="secondary-button" id="refresh-dashboard">↻ Atualizar</button></div>
    <section class="kpi-grid">
      <article class="kpi-card"><div class="kpi-label">Taxa de ocupação</div><div class="kpi-value">${Math.round((occupied / state.rooms.length) * 100)}%</div><div class="kpi-trend">↑ 8% neste mês</div></article>
      <article class="kpi-card"><div class="kpi-label">Receita ativa</div><div class="kpi-value">${money(revenue)}</div><div class="kpi-trend">Diárias em curso</div></article>
      <article class="kpi-card"><div class="kpi-label">Quartos prontos</div><div class="kpi-value">${clean}</div><div class="kpi-trend">Disponíveis agora</div></article>
      <article class="kpi-card"><div class="kpi-label">Pendências</div><div class="kpi-value">${dirty}</div><div class="kpi-trend">Aguardando governança</div></article>
    </section>
    <section class="dashboard-grid">
      <article class="panel"><h2>Distribuição semanal</h2><div class="bar-chart">
        ${[62,72,58,82,76,91,84].map((value, index) => `<div class="bar-column"><div class="bar" style="height:${value}%"></div><span>${["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"][index]}</span></div>`).join("")}
      </div></article>
      <article class="panel"><h2>Alertas importantes</h2><div class="alert-list">
        <div class="alert-row">UH 103: aguardando limpeza há 35 minutos</div><div class="alert-row">UH 204: manutenção em aberto</div><div class="alert-row">UH 102: check-out pendente</div>
      </div></article>
    </section>`;
  document.getElementById("refresh-dashboard").addEventListener("click", () => { renderDashboard(main); toast("Painel atualizado.", "info"); });
}

function renderRooms(main) {
  main.innerHTML = `
    <div class="page-header"><div><h1>Mapa de unidades habitacionais</h1><p>Visão geral dos quartos e suas condições</p></div></div>
    <div class="room-toolbar"><div class="toolbar"><label class="sr-only" for="room-filter"></label><select class="field" id="room-filter" aria-label="Filtrar quartos"><option value="todos">Todos os status</option><option value="disponivel">Disponível</option><option value="ocupado">Ocupado</option><option value="sujo">Sujo</option><option value="em-limpeza">Em limpeza</option><option value="manutencao">Manutenção</option></select></div></div>
    <section class="rooms-grid" id="rooms-grid">${roomCards("todos")}</section>`;
  document.getElementById("room-filter").addEventListener("change", event => {
    document.getElementById("rooms-grid").innerHTML = roomCards(event.target.value);
  });
  bindRoomActions(main);
}

function roomCards(filter) {
  return state.rooms.filter(room => filter === "todos" || room.status === filter).map(room => `
    <article class="room-card"><div class="room-status" style="background:${statusColor(room.status)}"></div><div class="room-content">
      <div class="room-number"><strong>UH ${room.id}</strong><span class="status-pill ${statusClass(room.status)}">${statusLabel(room.status)}</span></div>
      <div class="room-meta">${room.category} · ${money(room.rate)} / diária</div>
      <div class="room-actions">
        ${room.status === "disponivel" ? `<button class="primary-button" data-checkin="${room.id}">Check-in</button>` :
          room.status === "ocupado" ? `<button class="secondary-button" data-details="${room.id}">Detalhes</button><button class="primary-button" data-checkout="${room.id}">Check-out</button>` :
          room.status === "manutencao" ? `<button class="secondary-button" data-reactivate="${room.id}">Reativar</button>` :
          `<button class="secondary-button" data-housekeeping="${room.id}">Governança</button>`}
      </div>
    </div></article>`).join("");
}

function statusColor(status) {
  return { disponivel: "#10b981", ocupado: "#3b82f6", sujo: "#f59e0b", "em-limpeza": "#8b5cf6", manutencao: "#ef4444" }[status];
}

function bindRoomActions(main) {
  document.querySelectorAll("[data-checkin]").forEach(button => button.addEventListener("click", () => openCheckinModal(button.dataset.checkin)));
  document.querySelectorAll("[data-details]").forEach(button => button.addEventListener("click", () => openDetailsModal(button.dataset.details)));
  document.querySelectorAll("[data-checkout]").forEach(button => button.addEventListener("click", () => openCheckoutModal(button.dataset.checkout)));
  document.querySelectorAll("[data-reactivate]").forEach(button => button.addEventListener("click", () => {
    const room = state.rooms.find(item => item.id === button.dataset.reactivate);
    room.status = "disponivel"; saveState("UH reativada com sucesso."); renderRooms(main);
  }));
  document.querySelectorAll("[data-housekeeping]").forEach(button => button.addEventListener("click", () => navigate("housekeeping")));
}

function openCheckinModal(roomId) {
  const room = state.rooms.find(item => item.id === roomId);
  openModal("Realizar check-in", `
    <form id="checkin-form" class="form-grid">
      <div class="form-two">
        <div class="field span-two"><label>Nome do hóspede</label><input name="guest" required placeholder="Nome completo"></div>
        <div class="field"><label>CPF</label><input name="cpf" required placeholder="000.000.000-00"></div>
        <div class="field"><label>Telefone</label><input name="phone" required placeholder="(00) 00000-0000"></div>
        <div class="field"><label>CEP</label><input id="cep-input" name="cep" placeholder="01001-000" maxlength="9"></div>
        <div class="field"><label>Dias de hospedagem</label><input name="days" type="number" min="1" value="3"></div>
        <div class="address-box span-two" id="address-box">Digite o CEP para preencher o endereço via ViaCEP.</div>
      </div>
      <div class="modal-footer"><button type="button" class="secondary-button" data-close-modal>Cancelar</button><button type="submit" class="primary-button">Confirmar check-in</button></div>
    </form>`);
  document.getElementById("cep-input").addEventListener("blur", lookupCep);
  document.getElementById("checkin-form").addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    room.status = "ocupado";
    room.guest = data.get("guest");
    room.checkin = new Date().toLocaleDateString("pt-BR");
    room.consumption = [];
    state.history.unshift({ date: new Date().toLocaleString("pt-BR"), room: roomId, guest: room.guest, action: "Check-in", profile: state.profile });
    saveState();
    closeModal();
    toast(`Check-in da UH ${roomId} realizado.`);
    navigate("rooms");
  });
}

async function lookupCep() {
  const input = document.getElementById("cep-input");
  if (!input) return;
  const cep = input.value.replace(/\D/g, "");
  const box = document.getElementById("address-box");
  if (cep.length !== 8) { box.textContent = "CEP inválido."; toast("Informe um CEP válido.", "error"); return; }
  box.textContent = "Consultando endereço...";
  try {
    const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
    const data = await response.json();
    if (data.erro) throw new Error("CEP não encontrado");
    box.textContent = `${data.logradouro}, ${data.bairro}, ${data.localidade} - ${data.uf}`;
  } catch (error) {
    box.textContent = "Não foi possível consultar o CEP.";
    toast(error.message || "Erro na consulta ViaCEP.", "error");
  }
}

function openDetailsModal(roomId) {
  const room = state.rooms.find(item => item.id === roomId);
  const consumption = room.consumption || [];
  const consumptionTotal = consumption.reduce((sum, item) => sum + item.qty * item.price, 0);
  openModal(`Detalhes da UH ${roomId}`, `
    <div class="form-grid">
      <div class="address-box"><strong>Hóspede:</strong> ${room.guest || "Não informado"} &nbsp; | &nbsp; <strong>Entrada:</strong> ${room.checkin || "-"}</div>
      <table class="data-table"><thead><tr><th>Item</th><th>Qtd.</th><th>Valor</th></tr></thead><tbody>
        ${consumption.length ? consumption.map(item => `<tr><td>${item.name}</td><td>${item.qty}</td><td>${money(item.qty * item.price)}</td></tr>`).join("") : `<tr><td colspan="3">Nenhum consumo lançado</td></tr>`}
      </tbody></table>
      <div class="toolbar"><select id="consumption-item" class="field"><option value="Água Mineral|6">Água Mineral - R$ 6,00</option><option value="Refrigerante|8">Refrigerante - R$ 8,00</option><option value="Serviço de Lavanderia|35">Lavanderia - R$ 35,00</option></select><input id="consumption-qty" class="field" type="number" min="1" value="1" style="max-width:90px"><button class="primary-button" id="add-consumption">Adicionar</button></div>
      <strong>Total parcial: <span id="details-total">${money(room.rate + consumptionTotal)}</span></strong>
    </div>`);
  document.getElementById("add-consumption").addEventListener("click", () => {
    const [name, price] = document.getElementById("consumption-item").value.split("|");
    const qty = Number(document.getElementById("consumption-qty").value);
    room.consumption = room.consumption || [];
    room.consumption.push({ name, qty, price: Number(price) });
    state.history.unshift({ date: new Date().toLocaleString("pt-BR"), room: roomId, guest: room.guest, action: "Consumo", profile: state.profile });
    saveState();
    closeModal();
    openDetailsModal(roomId);
    toast("Consumo lançado com sucesso.");
  });
}

async function openCheckoutModal(roomId) {
  const room = state.rooms.find(item => item.id === roomId);
  const consumption = room.consumption || [];
  const consumptionTotal = consumption.reduce((sum, item) => sum + item.qty * item.price, 0);
  const total = room.rate + consumptionTotal;
  openModal(`Fechamento da UH ${roomId}`, `
    <div class="checkout-summary">
      <div class="summary-box"><span>Resumo da conta</span><div class="total">${money(total)}</div><div class="room-meta">Diárias e consumos</div></div>
      <div class="summary-box"><label class="field">Forma de pagamento<select id="payment-method"><option>Cartão de crédito</option><option>Cartão de débito</option><option>Dinheiro</option><option>PIX</option></select></label></div>
    </div>
    <div class="currency-box" id="currency-box"><div class="currency-item">USD: consultando...</div><div class="currency-item">EUR: consultando...</div></div>
    <div class="modal-footer"><button class="secondary-button" data-close-modal>Cancelar</button><button class="primary-button" id="confirm-checkout">Concluir check-out</button></div>`);
  convertCurrency(total);
  document.getElementById("confirm-checkout").addEventListener("click", () => {
    room.status = "sujo";
    room.waited = 0;
    room.guest = null;
    room.consumption = [];
    state.history.unshift({ date: new Date().toLocaleString("pt-BR"), room: roomId, guest: "-", action: "Check-out", profile: state.profile });
    saveState();
    closeModal();
    toast(`Check-out concluído. UH ${roomId} liberada para limpeza.`, "success");
    navigate("rooms");
  });
}

async function convertCurrency(totalBrl) {
  const box = document.getElementById("currency-box");
  if (!box) return;
  const fallbackUsd = totalBrl / 5.15;
  const fallbackEur = totalBrl / 5.58;
  if (!state.apiKey) {
    box.innerHTML = `<div class="currency-item">USD: $ ${fallbackUsd.toFixed(2)} (demonstrativo)</div><div class="currency-item">EUR: € ${fallbackEur.toFixed(2)} (demonstrativo)</div>`;
    return;
  }
  try {
    const requests = ["USD", "EUR"].map(currency =>
      fetch(`https://api.api-ninjas.com/v1/convertcurrency?want=${currency}&have=BRL&amount=${totalBrl}`, { headers: { "X-Api-Key": state.apiKey } }).then(response => response.ok ? response.json() : Promise.reject())
    );
    const [usd, eur] = await Promise.all(requests);
    box.innerHTML = `<div class="currency-item">USD: $ ${Number(usd.new_amount).toFixed(2)}</div><div class="currency-item">EUR: € ${Number(eur.new_amount).toFixed(2)}</div>`;
  } catch {
    box.innerHTML = `<div class="currency-item">USD: $ ${fallbackUsd.toFixed(2)} (offline)</div><div class="currency-item">EUR: € ${fallbackEur.toFixed(2)} (offline)</div>`;
  }
}

function renderHousekeeping(main) {
  const items = state.rooms.filter(room => room.status === "sujo" || room.status === "em-limpeza");
  main.innerHTML = `
    <div class="page-header"><div><h1>Painel de governança</h1><p>Prioridades de limpeza e liberação</p></div></div>
    <section class="governance-list">
      ${items.length ? items.map(room => `
        <article class="governance-card ${room.status === "sujo" ? "priority" : ""}">
          <div class="room-icon">UH ${room.id}</div>
          <div class="governance-info"><strong>Status: ${statusLabel(room.status)}</strong><span>${room.status === "sujo" ? `Aguardando há ${room.waited || 0} minutos` : `Cronômetro: ${room.cleaning || 0} minutos`}</span></div>
          <div class="toolbar">${room.status === "sujo" ? `<button class="primary-button" data-start="${room.id}">Iniciar limpeza</button>` : `<button class="primary-button" data-release="${room.id}">Liberar quarto</button>`}</div>
        </article>`).join("") : `<div class="panel">Nenhum quarto aguardando limpeza.</div>`}
    </section>`;
  document.querySelectorAll("[data-start]").forEach(button => button.addEventListener("click", () => {
    const room = state.rooms.find(item => item.id === button.dataset.start);
    room.status = "em-limpeza"; room.cleaning = 0;
    state.history.unshift({ date: new Date().toLocaleString("pt-BR"), room: room.id, guest: "-", action: "Iniciar limpeza", profile: state.profile });
    saveState(); renderHousekeeping(main); toast(`Limpeza da UH ${room.id} iniciada.`);
  }));
  document.querySelectorAll("[data-release]").forEach(button => button.addEventListener("click", () => {
    const room = state.rooms.find(item => item.id === button.dataset.release);
    room.status = "disponivel"; room.cleaning = 0;
    state.history.unshift({ date: new Date().toLocaleString("pt-BR"), room: room.id, guest: "-", action: "Liberar quarto", profile: state.profile });
    saveState(); renderHousekeeping(main); toast(`UH ${room.id} liberada e disponível.`);
  }));
}

function renderManagement(main) {
  main.innerHTML = `
    <div class="page-header"><div><h1>Gestão de quartos e tarifas</h1><p>Cadastro e manutenção das unidades habitacionais</p></div><button class="primary-button" id="new-room">+ Cadastrar quarto</button></div>
    <div class="panel table-wrap"><table class="data-table" id="management-table"><thead><tr><th>Quarto</th><th>Categoria</th><th>Diária</th><th>Status</th><th>Ações</th></tr></thead><tbody>
      ${state.rooms.map(room => `<tr><td>${room.id}</td><td>${room.category}</td><td>${money(room.rate)}</td><td><span class="status-pill ${statusClass(room.status)}">${statusLabel(room.status)}</span></td><td><button class="secondary-button" data-edit="${room.id}">Editar</button><button class="danger-button" data-delete="${room.id}">Excluir</button></td></tr>`).join("")}
    </tbody></table></div>`;
  document.getElementById("new-room").addEventListener("click", () => openRoomModal());
  document.querySelectorAll("[data-edit]").forEach(button => button.addEventListener("click", () => openRoomModal(button.dataset.edit)));
  document.querySelectorAll("[data-delete]").forEach(button => button.addEventListener("click", () => {
    if (!confirm(`Excluir o registro da UH ${button.dataset.delete}?`)) return;
    state.rooms = state.rooms.filter(room => room.id !== button.dataset.delete);
    saveState(); renderManagement(main); toast("Registro excluído.", "error");
  }));
}

function openRoomModal(roomId) {
  const room = roomId ? state.rooms.find(item => item.id === roomId) : null;
  openModal(room ? `Editar UH ${room.id}` : "Cadastrar quarto", `
    <form id="room-form" class="form-grid">
      <div class="form-two">
        <div class="field"><label>Número da UH</label><input name="id" value="${room?.id || ""}" ${room ? "readonly" : ""} required></div>
        <div class="field"><label>Categoria</label><input name="category" value="${room?.category || ""}" required></div>
        <div class="field"><label>Diária</label><input name="rate" type="number" min="0" value="${room?.rate || 250}" required></div>
        <div class="field"><label>Status</label><select name="status">${["disponivel","ocupado","sujo","em-limpeza","manutencao"].map(status => `<option value="${status}" ${room?.status === status ? "selected" : ""}>${statusLabel(status)}</option>`).join("")}</select></div>
      </div>
      <div class="modal-footer"><button type="button" class="secondary-button" data-close-modal>Cancelar</button><button type="submit" class="primary-button">Salvar</button></div>
    </form>`);
  document.getElementById("room-form").addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (room) {
      room.category = data.get("category"); room.rate = Number(data.get("rate")); room.status = data.get("status");
    } else {
      if (state.rooms.some(item => item.id === data.get("id"))) { toast("Já existe uma UH com esse número.", "error"); return; }
      state.rooms.push({ id: data.get("id"), category: data.get("category"), rate: Number(data.get("rate")), status: data.get("status"), guest: null, consumption: [] });
    }
    saveState(); closeModal(); renderManagement(document.getElementById("page-main")); toast("Dados da UH salvos.");
  });
}

function renderHistory(main) {
  main.innerHTML = `
    <div class="page-header"><div><h1>Histórico e auditoria</h1><p>Eventos das hospedagens e ações dos usuários</p></div></div>
    <div class="panel table-wrap"><table id="history-table" class="display" style="width:100%"><thead><tr><th>Data/Hora</th><th>UH</th><th>Hóspede</th><th>Ação</th><th>Perfil</th></tr></thead><tbody>
      ${state.history.map(row => `<tr><td>${row.date}</td><td>${row.room}</td><td>${row.guest}</td><td>${row.action}</td><td>${row.profile}</td></tr>`).join("")}
    </tbody></table></div>`;
  if (window.jQuery && window.jQuery.fn.DataTable) {
    if (dataTableInstance) { dataTableInstance.destroy(); dataTableInstance = null; }
    dataTableInstance = window.jQuery("#history-table").DataTable({ pageLength: 8, language: { url: "https://cdn.datatables.net/plug-ins/1.13.7/i18n/pt-BR.json" }, order: [] });
  }
}

function renderSettings(main) {
  main.innerHTML = `
    <div class="page-header"><div><h1>Configurações</h1><p>Preferências do sistema e da propriedade</p></div></div>
    <section class="settings-grid">
      <div class="settings-card"><h2>Aparência e preferências</h2>
        <div class="setting-row"><div><strong>Modo escuro persistente</strong><br><span class="room-meta">Alternar tema claro ou escuro</span></div><label class="switch"><input id="dark-mode-setting" type="checkbox" ${state.theme === "dark" ? "checked" : ""}><span></span></label></div>
        <div class="setting-row"><div><strong>Idioma padrão</strong><br><span class="room-meta">Idioma da interface</span></div><select class="field" style="max-width:180px"><option>Português (BR)</option><option>English</option></select></div>
      </div>
      <div class="settings-card"><h2>Dados da propriedade</h2><div class="field"><label>Nome</label><input value="Hotel StaySync Demonstração LTDA"></div><div class="field" style="margin-top:12px"><label>API Ninjas</label><input id="api-key" type="password" value="${state.apiKey}" placeholder="Chave opcional"></div>
        <button class="primary-button" id="save-settings" style="width:100%;margin-top:14px">Salvar preferências</button>
        <button class="danger-button" id="reset-data" style="width:100%;margin-top:8px">Resetar dados de demonstração</button>
      </div>
    </section>`;
  document.getElementById("dark-mode-setting").addEventListener("change", event => {
    state.theme = event.target.checked ? "dark" : "light";
    saveState("Tema atualizado.");
  });
  document.getElementById("save-settings").addEventListener("click", () => {
    state.apiKey = document.getElementById("api-key").value.trim();
    saveState("Preferências salvas.");
  });
  document.getElementById("reset-data").addEventListener("click", () => {
    if (!confirm("Resetar todos os dados da demonstração?")) return;
    state = structuredClone(seedState);
    localStorage.removeItem(STORAGE_KEY);
    saveState(); renderSettings(main); toast("Dados restaurados.");
  });
}

function openModal(title, body) {
  document.getElementById("modal-root").innerHTML = `
    <div class="modal-backdrop" id="modal-backdrop"><section class="modal" role="dialog" aria-modal="true"><header class="modal-header"><h2>${title}</h2><button class="icon-button" data-close-modal aria-label="Fechar">×</button></header><div class="modal-body">${body}</div></section></div>`;
  document.querySelectorAll("[data-close-modal]").forEach(button => button.addEventListener("click", closeModal));
  document.getElementById("modal-backdrop").addEventListener("click", event => { if (event.target.id === "modal-backdrop") closeModal(); });
}

function closeModal() {
  document.getElementById("modal-root").innerHTML = "";
}

function money(value) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

openLogin();

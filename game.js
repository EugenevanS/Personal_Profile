(() => {
  const SERVE_ROTATION = 2;

  const views = {
    landing: document.getElementById("view-landing"),
    setup: document.getElementById("view-setup"),
    match: document.getElementById("view-match"),
  };

  const titles = {
    landing: "Ping Pong Scoreboard",
    setup: "New match",
    match: "Match in progress",
  };

  const appBarTitle = document.getElementById("appBarTitle");
  const backBtn = document.getElementById("backBtn");
  const navHome = document.getElementById("navHome");
  const navPlay = document.getElementById("navPlay");

  const setupForm = document.getElementById("setupForm");
  const setupError = document.getElementById("setupError");
  const targetScoreInput = document.getElementById("targetScore");
  const modeButtons = [document.getElementById("mode-1v1"), document.getElementById("mode-2v2")];
  const doublesFields = [document.getElementById("a2Field"), document.getElementById("b2Field")];
  const nameInputs = {
    a1: document.getElementById("a1"),
    a2: document.getElementById("a2"),
    b1: document.getElementById("b1"),
    b2: document.getElementById("b2"),
  };

  const nameEls = { A: document.getElementById("nameA"), B: document.getElementById("nameB") };
  const scoreEls = { A: document.getElementById("scoreA"), B: document.getElementById("scoreB") };
  const serveEls = { A: document.getElementById("serveA"), B: document.getElementById("serveB") };
  const teamCards = { A: document.getElementById("teamCardA"), B: document.getElementById("teamCardB") };
  const matchStatus = document.getElementById("matchStatus");

  let mode = "1v1";
  let match = null;

  function showView(name) {
    Object.entries(views).forEach(([key, el]) => {
      el.hidden = key !== name;
    });
    appBarTitle.textContent = titles[name];
    backBtn.hidden = name === "landing";
    navHome.classList.toggle("is-active", name === "landing");
    navPlay.classList.toggle("is-active", name !== "landing");
    navHome.toggleAttribute("aria-current", name === "landing");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function setMode(next) {
    mode = next;
    modeButtons.forEach((btn) => {
      const active = btn.dataset.mode === next;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-checked", String(active));
    });
    doublesFields.forEach((field) => {
      field.hidden = next !== "2v2";
    });
  }

  function teamLabel(names, fallback) {
    const filled = names.map((name) => name.trim()).filter(Boolean);
    if (filled.length === 0) return fallback;
    return filled.join(" & ");
  }

  function readSetup() {
    const target = Number.parseInt(targetScoreInput.value, 10);
    if (!Number.isInteger(target) || target < 1) {
      return { error: "Points to win must be a whole number of at least 1." };
    }

    const teamA = mode === "2v2" ? [nameInputs.a1.value, nameInputs.a2.value] : [nameInputs.a1.value];
    const teamB = mode === "2v2" ? [nameInputs.b1.value, nameInputs.b2.value] : [nameInputs.b1.value];

    return {
      mode,
      target,
      names: { A: teamLabel(teamA, "Team A"), B: teamLabel(teamB, "Team B") },
      players: {
        A: teamA.map((n) => n.trim()).filter(Boolean),
        B: teamB.map((n) => n.trim()).filter(Boolean),
      },
    };
  }

  function startMatch(config) {
    match = {
      mode: config.mode,
      target: config.target,
      names: config.names,
      players: config.players,
      scores: { A: 0, B: 0 },
      firstServe: "A",
      history: [],
      winner: null,
    };
    render();
    showView("match");
  }

  function totalPoints() {
    return match.scores.A + match.scores.B;
  }

  function servingTeam() {
    const total = totalPoints();
    const deuce = match.scores.A >= match.target - 1 && match.scores.B >= match.target - 1;
    const rotation = deuce ? 1 : SERVE_ROTATION;
    const turns = Math.floor(total / rotation);
    const swapped = turns % 2 === 1;
    if (match.firstServe === "A") return swapped ? "B" : "A";
    return swapped ? "A" : "B";
  }

  function serverName() {
    const team = servingTeam();
    const roster = match.players[team];
    if (roster.length < 2) return roster[0] || match.names[team];
    const rotationIndex = Math.floor(totalPoints() / SERVE_ROTATION);
    return roster[rotationIndex % roster.length];
  }

  function findWinner() {
    const { A, B } = match.scores;
    const lead = Math.abs(A - B);
    if (A >= match.target && lead >= 2) return "A";
    if (B >= match.target && lead >= 2) return "B";
    return null;
  }

  function statusText() {
    if (match.winner) {
      return `${match.names[match.winner]} wins ${match.scores[match.winner]}–${
        match.scores[match.winner === "A" ? "B" : "A"]
      }`;
    }

    const { A, B } = match.scores;
    if (A >= match.target - 1 && B >= match.target - 1 && A === B) {
      return `Deuce at ${A}–${B} · ${serverName()} to serve`;
    }

    const leader = A > B ? "A" : "B";
    if (A !== B && match.scores[leader] >= match.target - 1) {
      return `Match point for ${match.names[leader]} · ${serverName()} to serve`;
    }

    return `${serverName()} to serve`;
  }

  function render() {
    if (!match) return;

    const serving = match.winner ? null : servingTeam();

    ["A", "B"].forEach((team) => {
      nameEls[team].textContent = match.names[team];
      scoreEls[team].textContent = String(match.scores[team]);
      serveEls[team].hidden = serving !== team;
      teamCards[team].classList.toggle("is-winner", match.winner === team);
    });

    matchStatus.textContent = statusText();
    matchStatus.classList.toggle("is-final", Boolean(match.winner));

    document.querySelectorAll("[data-point]").forEach((btn) => {
      btn.disabled = Boolean(match.winner);
    });
  }

  function addPoint(team) {
    if (!match || match.winner) return;
    match.history.push({ ...match.scores });
    match.scores[team] += 1;
    match.winner = findWinner();
    render();
  }

  function removePoint(team) {
    if (!match || match.scores[team] === 0) return;
    match.history.push({ ...match.scores });
    match.scores[team] -= 1;
    match.winner = findWinner();
    render();
  }

  function undo() {
    if (!match || match.history.length === 0) return;
    match.scores = match.history.pop();
    match.winner = findWinner();
    render();
  }

  function resetScore() {
    if (!match) return;
    match.scores = { A: 0, B: 0 };
    match.history = [];
    match.winner = null;
    render();
  }

  document.getElementById("startGameBtn").addEventListener("click", () => showView("setup"));
  document.getElementById("cancelSetupBtn").addEventListener("click", () => showView("landing"));
  document.getElementById("newMatchBtn").addEventListener("click", () => showView("setup"));
  document.getElementById("resetBtn").addEventListener("click", resetScore);
  document.getElementById("undoBtn").addEventListener("click", undo);

  backBtn.addEventListener("click", () => showView("landing"));
  navHome.addEventListener("click", () => showView("landing"));
  navPlay.addEventListener("click", () => showView(match ? "match" : "setup"));

  modeButtons.forEach((btn) => btn.addEventListener("click", () => setMode(btn.dataset.mode)));

  setupForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const config = readSetup();
    if (config.error) {
      setupError.textContent = config.error;
      setupError.hidden = false;
      return;
    }
    setupError.hidden = true;
    startMatch(config);
  });

  document.querySelectorAll("[data-point]").forEach((btn) => {
    btn.addEventListener("click", () => addPoint(btn.dataset.point));
  });

  document.querySelectorAll("[data-undo-team]").forEach((btn) => {
    btn.addEventListener("click", () => removePoint(btn.dataset.undoTeam));
  });

  setMode("1v1");
  showView("landing");
})();

/* Luna & Ivan — data rendering, filters, and small interactions. */
(() => {
  "use strict";

  const D = window.SITE_DATA;
  if (!D) return;

  const P = D.players;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const nf = new Intl.NumberFormat("en-US");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const compact = (value) => {
    const n = Number(value) || 0;
    if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B`;
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${nf.format(Math.round(n / 1_000))}K`;
    return nf.format(n);
  };

  const esc = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch],
    );

  const playerOf = (key) => P[key];

  const SKILL_ORDER = [
    "attack",
    "hitpoints",
    "mining",
    "strength",
    "agility",
    "smithing",
    "defence",
    "herblore",
    "fishing",
    "ranged",
    "thieving",
    "cooking",
    "prayer",
    "crafting",
    "firemaking",
    "magic",
    "fletching",
    "woodcutting",
    "runecrafting",
    "slayer",
    "farming",
    "construction",
    "hunter",
    "sailing",
  ];

  const TIER_CLASS = {
    Easy: "tier-easy",
    Medium: "tier-medium",
    Hard: "tier-hard",
    Elite: "tier-elite",
    Master: "tier-master",
    Grandmaster: "tier-grandmaster",
  };

  const QUEST_STATE_LABEL = {
    finished: "Completada",
    in_progress: "En curso",
    not_started: "Sin empezar",
  };

  /* ------------------------------------------------------------- hero */

  function ringScene() {
    const ring = (cx, player) => `
      <g transform="rotate(-18 ${cx} 250)">
        <ellipse class="ring-stroke" cx="${cx}" cy="250" rx="196" ry="146"></ellipse>
        <ellipse class="ring-hairline" cx="${cx}" cy="250" rx="179" ry="130"></ellipse>
      </g>
      <text class="ring-combat" x="${cx}" y="262" text-anchor="middle">${player.combatLevel}</text>
      <text class="ring-label" x="${cx}" y="292" text-anchor="middle">COMBAT LEVEL</text>`;

    return `<svg viewBox="0 0 1000 500" aria-hidden="true" focusable="false">
      ${ring(354, P.luna)}
      ${ring(646, P.ivan)}
    </svg>`;
  }

  const ringsHost = $("#hero-rings");
  if (ringsHost) {
    ringsHost.innerHTML = `
      <div class="ring-layer ring-left">${ringScene()}</div>
      <div class="ring-layer ring-right">${ringScene()}</div>`;
  }

  const collectionCount = (player) =>
    player.activities.find((a) => a.key === "collections_logged")?.score ?? 0;

  function renderHeroFoot(key, host) {
    if (!host) return;
    const p = playerOf(key);
    host.innerHTML = `
      <span class="hero-label">${esc(p.username)}</span>
      <span class="hero-value" title="${nf.format(p.totalXp)} XP">${compact(p.totalXp)} XP</span>
      <span class="hero-sub">EHP ${p.ehp.toFixed(1)} · ${collectionCount(p)} en el log</span>`;
  }

  renderHeroFoot("luna", $("#hero-foot-luna"));
  renderHeroFoot("ivan", $("#hero-foot-ivan"));

  /* ------------------------------------------------------------ cards */

  function renderCard(key) {
    const p = playerOf(key);
    const card = $(`#card-${key}`);
    if (!card) return;
    const stats = card.querySelector(".player-stats");
    if (!stats) return;
    stats.innerHTML = `
      <div class="stat"><span class="stat-label">Combate</span><span class="stat-value">${p.combatLevel}</span></div>
      <div class="stat"><span class="stat-label">Nivel total</span><span class="stat-value">${nf.format(p.totalLevel)}</span></div>
      <div class="stat"><span class="stat-label">Experiencia</span><span class="stat-value" title="${nf.format(p.totalXp)} XP">${compact(p.totalXp)}</span></div>
      <div class="stat"><span class="stat-label">EHP</span><span class="stat-value">${p.ehp.toFixed(1)}</span></div>`;
  }

  renderCard("luna");
  renderCard("ivan");

  /* ----------------------------------------------------------- skills */

  function renderSkills() {
    const hostL = $("#skill-list-luna");
    const hostR = $("#skill-list-ivan");
    if (!hostL || !hostR) return;

    const maps = {
      luna: new Map(P.luna.skills.map((s) => [s.key, s])),
      ivan: new Map(P.ivan.skills.map((s) => [s.key, s])),
    };

    const rows = SKILL_ORDER.map((key, index) => {
      const luna = maps.luna.get(key) ?? { key, name: key, level: 0, xp: 0 };
      const ivan = maps.ivan.get(key) ?? { key, name: key, level: 0, xp: 0 };
      const lead = luna.level === ivan.level ? null : luna.level > ivan.level ? "luna" : "ivan";
      return { luna, ivan, lead, index };
    });

    const rowLeft = ({ luna, lead, index }) => {
      const pct = Math.max(1.4, (luna.level / 99) * 100).toFixed(2);
      return `
        <div class="skill-row" data-skill="${luna.key}">
          <div class="skill-name">
            <img class="skill-icon" src="assets/icons/skills/${luna.key}.png" alt="" loading="lazy" onerror="this.style.display='none'" />
            <span class="skill-name-text">
              <span class="skill-label">${esc(luna.name)}</span>
              <span class="skill-xp">${compact(luna.xp)} XP</span>
            </span>
          </div>
          <div class="skill-bar"><span class="skill-fill" style="--pct:${pct}%;--i:${index}"></span></div>
          <span class="skill-level ${lead === "luna" ? "is-ahead" : ""}" title="${nf.format(luna.xp)} XP">
            ${luna.level}${lead === "luna" ? '<i class="lead-mark" title="Por delante">◆</i>' : ""}
          </span>
        </div>`;
    };

    const rowRight = ({ ivan, lead, index }) => {
      const pct = Math.max(1.4, (ivan.level / 99) * 100).toFixed(2);
      return `
        <div class="skill-row" data-skill="${ivan.key}">
          <span class="skill-level ${lead === "ivan" ? "is-ahead" : ""}" title="${nf.format(ivan.xp)} XP">
            ${ivan.level}${lead === "ivan" ? '<i class="lead-mark" title="Por delante">◆</i>' : ""}
          </span>
          <div class="skill-bar"><span class="skill-fill" style="--pct:${pct}%;--i:${index}"></span></div>
          <div class="skill-name">
            <img class="skill-icon" src="assets/icons/skills/${ivan.key}.png" alt="" loading="lazy" onerror="this.style.display='none'" />
            <span class="skill-name-text">
              <span class="skill-label">${esc(ivan.name)}</span>
              <span class="skill-xp">${compact(ivan.xp)} XP</span>
            </span>
          </div>
        </div>`;
    };

    hostL.innerHTML = rows.map(rowLeft).join("");
    hostR.innerHTML = rows.map(rowRight).join("");

    const totals = { luna: $("#skill-total-luna"), ivan: $("#skill-total-ivan") };
    if (totals.luna) totals.luna.textContent = nf.format(P.luna.totalLevel);
    if (totals.ivan) totals.ivan.textContent = nf.format(P.ivan.totalLevel);

    $$(".skill-row").forEach((row) => {
      const key = row.dataset.skill;
      row.addEventListener("mouseenter", () => {
        $$(`.skill-row[data-skill="${key}"]`).forEach((r) => r.classList.add("is-hot"));
      });
      row.addEventListener("mouseleave", () => {
        $$(`.skill-row[data-skill="${key}"]`).forEach((r) => r.classList.remove("is-hot"));
      });
    });
  }

  renderSkills();

  /* ------------------------------------------------------------ bosses */

  function renderBoss(key) {
    const p = playerOf(key);
    const host = $(`#boss-panel-${key}`);
    if (!host) return;
    const boss = p.bosses[0];
    const collTotal = p.progress?.collectionLog?.total ?? 0;
    const pvp = p.activities.find((a) => a.key === "pvp_arena")?.score ?? 0;
    const others = p.bosses.length;

    host.innerHTML = `
      <div class="boss-top">
        <div class="boss-id">
          <div class="boss-icon-wrap">
            <img class="boss-icon" src="assets/icons/bosses/scurrius.png" alt="" loading="lazy" onerror="this.style.display='none'" />
          </div>
          <div>
            <span class="boss-kicker">Primer boss</span>
            <h3 class="boss-name">${esc(boss?.name ?? "Ninguno todavía")}</h3>
          </div>
        </div>
        <div class="boss-kc">
          <strong>${boss?.kills ?? 0}</strong>
          <span>${boss?.kills === 1 ? "kill" : "kills"}</span>
        </div>
      </div>
      <div class="boss-mini">
        <div class="stat">
          <span class="stat-label">Collection log</span>
          <span class="stat-value">${collectionCount(p)}</span>
          <span class="stat-sub">de ${nf.format(collTotal)} objetos</span>
        </div>
        <div class="stat">
          <span class="stat-label">PvP Arena</span>
          <span class="stat-value">${nf.format(pvp)}</span>
          <span class="stat-sub">puntos de rank</span>
        </div>
      </div>
      <p class="boss-note">${
        others <= 1 ? "Todavía no hay más kills de bosses." : `${others} bosses en el registro.`
      }</p>`;
  }

  renderBoss("luna");
  renderBoss("ivan");

  /* ------------------------------------------------------------- month */

  function renderMonth(key) {
    const p = playerOf(key);
    const host = $(`#month-panel-${key}`);
    if (!host) return;
    const top = p.month.topSkills ?? [];
    const max = Math.max(1, ...top.map((s) => s.xp));

    host.innerHTML = `
      <div class="month-tag">
        <span class="panel-name">${esc(p.username)}</span>
        <span>Últimos 30 días</span>
      </div>
      <div class="month-big">
        <div class="stat"><span class="stat-label">XP ganado</span><span class="stat-value">+${compact(p.month.xp)}</span></div>
        <div class="stat"><span class="stat-label">Niveles</span><span class="stat-value">+${nf.format(p.month.levels)}</span></div>
        <div class="stat"><span class="stat-label">EHP</span><span class="stat-value">+${p.month.ehp.toFixed(1)}</span></div>
      </div>
      <div class="gains-head"><span>Mayores subidas</span><span>XP</span></div>
      <div class="gains-list">
        ${top
          .map(
            (s, i) => `
          <div class="gain-row">
            <span class="gain-name">${esc(s.name)}</span>
            <div class="gain-bar"><span class="gain-fill" style="--pct:${(
              (s.xp / max) *
              100
            ).toFixed(1)}%;--i:${i}"></span></div>
            <span class="gain-value">${compact(s.xp)}</span>
          </div>`,
          )
          .join("")}
      </div>`;
  }

  renderMonth("luna");
  renderMonth("ivan");

  /* ----------------------------------------------------------- quests */

  const questStateOf = (player, questId) =>
    player.progress?.quests?.states?.[questId] ?? "not_started";

  function buildQuestRows(player) {
    return D.quests
      .map((q) => {
        const state = questStateOf(player, q.id);
        const cls =
          state === "finished" ? "is-done" : state === "in_progress" ? "is-started" : "is-todo";
        const stateLabel = QUEST_STATE_LABEL[state] ?? "Not started";
        return `
          <div class="quest-row ${cls}" data-id="${esc(q.id)}" data-difficulty="${esc(
            q.difficulty,
          )}" data-state="${state}" title="${esc(stateLabel)}">
            <span class="quest-state ${cls}" aria-hidden="true"></span>
            <span class="quest-dot q-${q.difficulty.toLowerCase()}" title="${esc(
              q.difficulty,
            )}" aria-hidden="true"></span>
            <span class="quest-name" title="${esc(q.difficulty)} · ${esc(q.length)}${
              q.series ? ` · ${esc(q.series)}` : ""
            }"><span class="sr-only">${stateLabel}: </span>${esc(q.name)}</span>
            <span class="quest-qp">${q.qp} QP</span>
          </div>`;
      })
      .join("");
  }

  function renderQuestPanel(key) {
    const p = playerOf(key);
    const panel = $(`#quest-panel-${key}`);
    if (!panel) return;
    const list = panel.querySelector(".quest-list");
    const summary = p.progress.quests;

    list.innerHTML = buildQuestRows(p);

    panel.querySelector("[data-count-quests]").textContent = summary.completed;
    panel.querySelector("[data-qp-done]").textContent = nf.format(summary.qp);
    panel.querySelector("[data-quest-started]").textContent = summary.started;
    panel.querySelector("[data-quest-total]").textContent = D.totals.quests;
    panel.querySelector("[data-qp-total]").textContent = D.totals.questPoints;
    panel.querySelector("[data-quest-bar]").style.width = `${
      (summary.completed / D.totals.quests) * 100
    }%`;

    const empty = document.createElement("p");
    empty.className = "quest-empty";
    empty.textContent = "Ninguna quest coincide con estos filtros.";
    empty.hidden = true;
    list.appendChild(empty);
  }

  renderQuestPanel("luna");
  renderQuestPanel("ivan");

  const questSearch = $("#quest-search");
  const questDifficulty = $("#quest-difficulty");
  const statusButtons = $$(".segmented [data-status]");
  let questStatus = "all";

  function applyQuestFilters() {
    const query = (questSearch?.value ?? "").trim().toLowerCase();
    const difficulty = questDifficulty?.value ?? "all";

    $$(".quest-list").forEach((list) => {
      let visible = 0;
      $$(".quest-row", list).forEach((row) => {
        const name = row.querySelector(".quest-name")?.textContent.toLowerCase() ?? "";
        const state = row.dataset.state;
        const matchesQuery = !query || name.includes(query);
        const matchesDifficulty = difficulty === "all" || row.dataset.difficulty === difficulty;
        const matchesStatus =
          questStatus === "all" ||
          (questStatus === "done" && state === "finished") ||
          (questStatus === "started" && state === "in_progress") ||
          (questStatus === "todo" && state === "not_started");
        const show = matchesQuery && matchesDifficulty && matchesStatus;
        row.classList.toggle("is-hidden", !show);
        if (show) visible += 1;
      });
      const empty = list.querySelector(".quest-empty");
      if (empty) empty.hidden = visible > 0;
    });
  }

  questSearch?.addEventListener("input", applyQuestFilters);
  questDifficulty?.addEventListener("change", applyQuestFilters);
  statusButtons.forEach((button) => {
    button.addEventListener("click", () => {
      statusButtons.forEach((b) => b.classList.toggle("is-active", b === button));
      questStatus = button.dataset.status;
      applyQuestFilters();
    });
  });

  /* ---------------------------------------------------------- diaries */

  function renderDiaries(key) {
    const p = playerOf(key);
    const host = $(`.diary-grid[data-player="${key}"]`);
    if (!host) return;
    const diary = p.progress.diaries;
    const tiers = D.diaries.tiers;

    const legend = `
      <div class="diary-legend">
        <span></span>
        ${tiers.map((tier) => `<span>${tier}</span>`).join("")}
      </div>`;

    const rows = diary.areas
      .map((area) => {
        const cells = area.tiers
          .map((t) => {
            const pct = t.total ? (t.completed / t.total) * 100 : 0;
            const done = t.total > 0 && t.completed >= t.total;
            return `
              <div class="diary-tier ${done ? "is-done" : ""}" title="${esc(area.name)} — ${
                t.tier
              }: ${t.completed}/${t.total}">
                <span class="tier-count">${t.completed}<i>/${t.total}</i></span>
                <span class="tier-bar"><i style="--pct:${pct.toFixed(1)}%"></i></span>
              </div>`;
          })
          .join("");

        return `
          <div class="diary-row ${area.completed >= area.total ? "is-complete" : ""}">
            <div class="diary-id">
              <span class="diary-region" title="${esc(area.name)} — ${esc(area.reward)}">${esc(
                area.name,
              )}</span>
              <span class="diary-total">${area.completed} / ${area.total} tareas</span>
            </div>
            <div class="diary-tiers">${cells}</div>
          </div>`;
      })
      .join("");

    host.innerHTML = legend + rows;

    const panel = $(`#diary-panel-${key}`);
    const regionsDone = diary.areas.filter((a) => a.total > 0 && a.completed >= a.total).length;
    const tiersDone = diary.areas
      .flatMap((a) => a.tiers)
      .filter((t) => t.total > 0 && t.completed >= t.total).length;

    panel.querySelector("[data-diary-done]").textContent = nf.format(diary.completed);
    panel.querySelector("[data-diary-regions]").textContent = regionsDone;
    panel.querySelector("[data-diary-tiers]").textContent = tiersDone;
    panel.querySelector("[data-diary-bar]").style.width = `${
      (diary.completed / diary.total) * 100
    }%`;
  }

  renderDiaries("luna");
  renderDiaries("ivan");

  /* ------------------------------------------------- combat achievements */

  function renderCombat(key) {
    const p = playerOf(key);
    const host = $(`.ca-list[data-player="${key}"]`);
    if (!host) return;
    const combat = p.progress.combat;

    const tierRows = combat.tiers
      .map((tier) => {
        const pct = tier.total ? (tier.completed / tier.total) * 100 : 0;
        return `
          <div class="ca-row">
            <div class="ca-id">
              <span class="ca-tier">${tier.name} <i>${tier.completed} / ${tier.total}</i></span>
              <span class="ca-meta">${tier.pointsPerTask} ${
                tier.pointsPerTask === 1 ? "pt" : "pts"
              } por tarea</span>
            </div>
            <div class="ca-bar"><i style="--pct:${pct.toFixed(1)}%"></i></div>
            <span class="ca-points">${tier.pointsDone} / ${tier.pointsTotal}</span>
          </div>`;
      })
      .join("");

    const completed = combat.completedTasks;
    const doneRows = completed.length
      ? completed
          .map(
            (task) => `
          <div class="ca-done">
            <span class="ca-badge ${TIER_CLASS[task.tier] ?? ""}">${esc(task.tier)}</span>
            <div class="ca-done-id">
              <span class="ca-done-name">${esc(task.name)}</span>
              <span class="ca-done-desc">${esc(task.description)}${
                task.monster ? ` · ${esc(task.monster)}` : ""
              }</span>
            </div>
            <span class="ca-done-points">+${task.tierId}</span>
          </div>`,
          )
          .join("")
      : `<p class="ca-empty">Todavía no hay combat achievements completados.</p>`;

    host.innerHTML = `
      ${tierRows}
      <div class="ca-done-head">
        <span>Completados</span>
        <span>${completed.length} tarea${completed.length === 1 ? "" : "s"}</span>
      </div>
      <div class="ca-done-list">${doneRows}</div>`;

    const panel = $(`#ca-panel-${key}`);
    panel.querySelector("[data-ca-points]").textContent = nf.format(combat.pointsDone);
    panel.querySelector("[data-ca-tasks]").textContent = nf.format(combat.tasksDone);
    panel.querySelector("[data-ca-bar]").style.width = `${
      (combat.pointsDone / combat.pointsTotal) * 100
    }%`;
  }

  renderCombat("luna");
  renderCombat("ivan");

  /* -------------------------------------------------------------- story */

  function renderStory() {
    const host = $("#story-stats");
    if (!host) return;
    const luna = P.luna;
    const ivan = P.ivan;
    const totalLevels = luna.totalLevel + ivan.totalLevel;
    const totalXp = luna.totalXp + ivan.totalXp;
    const totalEhp = luna.ehp + ivan.ehp;
    const qp = luna.progress.quests.qp;

    host.innerHTML = `
      <div class="half half-left">
        <div class="story-stat">
          <strong>${nf.format(totalLevels)}</strong>
          <span>Niveles totales</span>
        </div>
        <div class="story-stat">
          <strong title="${nf.format(totalXp)} XP">${compact(totalXp)}</strong>
          <span>Experiencia</span>
        </div>
      </div>
      <div class="half half-right">
        <div class="story-stat">
          <strong>${totalEhp.toFixed(1)}</strong>
          <span>EHP combinado</span>
        </div>
        <div class="story-stat">
          <strong>${qp}<small>/${D.totals.questPoints}</small></strong>
          <span>Puntos de quest</span>
        </div>
      </div>`;
  }

  renderStory();

  /* -------------------------------------------------------------- clock */

  const DAY_MS = 86_400_000;
  const CLOCK = {
    together: { year: 2025, month: 10, day: 25 },
    monthlyDay: 25,
    anniversary: { month: 10, day: 25 },
    fallbackAccounts: {
      luna: { year: 2026, month: 10, day: 10 },
      ivan: { year: 2026, month: 10, day: 6 },
    },
  };

  const calendarDate = ({ year, month, day }) => new Date(year, month - 1, day);
  const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const utcDay = (date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const daysBetween = (from, to) => Math.max(0, Math.floor((utcDay(to) - utcDay(from)) / DAY_MS));

  function parseCalendarDate(value, fallback) {
    const match = typeof value === "string" ? value.match(/^(\d{4})-(\d{2})-(\d{2})/) : null;
    if (!match) return calendarDate(fallback);
    return calendarDate({
      year: Number(match[1]),
      month: Number(match[2]),
      day: Number(match[3]),
    });
  }

  const dateFormatter = new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const padTwo = (n) => String(n).padStart(2, "0");

  function countdownTo(target, now) {
    const remaining = Math.max(0, target.getTime() - now.getTime());
    const totalSeconds = Math.floor(remaining / 1000);
    return {
      days: Math.floor(totalSeconds / 86400),
      hours: Math.floor((totalSeconds % 86400) / 3600),
      minutes: Math.floor((totalSeconds % 3600) / 60),
      seconds: totalSeconds % 60,
    };
  }

  function nextMonthlyDate(today, day) {
    let target = new Date(today.getFullYear(), today.getMonth(), day);
    if (today >= target) target = new Date(today.getFullYear(), today.getMonth() + 1, day);
    return target;
  }

  function nextAnniversary(today, month, day) {
    let target = new Date(today.getFullYear(), month - 1, day);
    if (today >= target) target = new Date(today.getFullYear() + 1, month - 1, day);
    return target;
  }

  function initUsClock() {
    const details = $("#us-clock");
    if (!details) return;
    const hostTogether = $("[data-clock-together]", details);
    const hostAccounts = $("[data-clock-accounts]", details);
    const accountsNote = $("[data-clock-accounts-note]", details);
    const monthlyValue = $("[data-clock-monthly-value]", details);
    const monthlyCountdown = $("[data-clock-monthly-countdown]", details);
    const monthlyNote = $("[data-clock-monthly-note]", details);
    const anniversaryValue = $("[data-clock-anniversary-value]", details);
    const anniversaryCountdown = $("[data-clock-anniversary-countdown]", details);
    const anniversaryNote = $("[data-clock-anniversary-note]", details);
    if (!hostTogether || !hostAccounts || !monthlyValue || !anniversaryValue) return;

    const togetherStart = calendarDate(CLOCK.together);
    const accounts = [
      {
        username: P.ivan?.username ?? "LunasBF",
        date: parseCalendarDate(P.ivan?.progress?.accountCreatedAt, CLOCK.fallbackAccounts.ivan),
      },
      {
        username: P.luna?.username ?? "IvansGF",
        date: parseCalendarDate(P.luna?.progress?.accountCreatedAt, CLOCK.fallbackAccounts.luna),
      },
    ];
    const firstAccount = accounts.reduce(
      (earliest, item) => (item.date < earliest ? item.date : earliest),
      accounts[0].date,
    );

    if (accountsNote) {
      accountsNote.textContent = accounts
        .map((item) => `${item.username} desde el ${dateFormatter.format(item.date)}`)
        .join(" · ");
    }

    const setDays = (host, days) => {
      host.innerHTML = `<strong>${nf.format(days)}</strong><span>${days === 1 ? "día" : "días"}</span>`;
    };

    const setCountdown = (valueHost, countdownHost, noteHost, target, now, noteText, todayText) => {
      if (todayText) {
        valueHost.innerHTML = '<strong class="clock-today">Hoy</strong>';
        if (countdownHost) countdownHost.textContent = "";
        if (noteHost) noteHost.textContent = todayText;
        return;
      }
      const countdown = countdownTo(target, now);
      setDays(valueHost, countdown.days);
      if (countdownHost) {
        countdownHost.textContent = `${padTwo(countdown.hours)} h · ${padTwo(countdown.minutes)} min · ${padTwo(
          countdown.seconds,
        )} s`;
      }
      if (noteHost) noteHost.textContent = noteText;
    };

    const render = () => {
      const now = new Date();
      const today = startOfDay(now);
      setDays(hostTogether, daysBetween(togetherStart, today));
      setDays(hostAccounts, daysBetween(firstAccount, today));

      const isMonthlyToday = now.getDate() === CLOCK.monthlyDay;
      const nextMonthly = nextMonthlyDate(today, CLOCK.monthlyDay);
      const monthlyLabel = `El ${dateFormatter.format(nextMonthly)}`;
      setCountdown(
        monthlyValue,
        monthlyCountdown,
        monthlyNote,
        nextMonthly,
        now,
        monthlyLabel,
        isMonthlyToday ? `¡Feliz cumplemes! · Próximo: ${dateFormatter.format(nextMonthly)}` : null,
      );

      const isAnniversaryToday =
        now.getMonth() === CLOCK.anniversary.month - 1 && now.getDate() === CLOCK.anniversary.day;
      const nextAnniversaryDate = nextAnniversary(today, CLOCK.anniversary.month, CLOCK.anniversary.day);
      const anniversaryYears = isAnniversaryToday
        ? now.getFullYear() - CLOCK.together.year
        : nextAnniversaryDate.getFullYear() - CLOCK.together.year;
      setCountdown(
        anniversaryValue,
        anniversaryCountdown,
        anniversaryNote,
        nextAnniversaryDate,
        now,
        `${dateFormatter.format(nextAnniversaryDate)} · ${anniversaryYears} años juntos`,
        isAnniversaryToday
          ? `¡Feliz aniversario! · ${anniversaryYears} ${anniversaryYears === 1 ? "año" : "años"} juntos`
          : null,
      );
    };

    let timer = 0;
    const stop = () => {
      if (timer) {
        window.clearInterval(timer);
        timer = 0;
      }
    };
    const start = () => {
      stop();
      render();
      timer = window.setInterval(render, 1000);
    };

    details.addEventListener("toggle", () => {
      if (details.open) start();
      else stop();
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else if (details.open) start();
    });

    if (details.open) start();
  }

  initUsClock();

  /* ------------------------------------------------------- moments music */

  function initMomentsMusic() {
    const audio = $("#moments-audio");
    const toggle = $("#moments-music");
    const stateLabel = $("#music-state");
    const moments = $(".moments");
    if (!audio || !toggle || !moments) return;

    const MAX_VOLUME = 0.68;
    const privatePath = audio.dataset.privateAudio;
    const privateMime = audio.dataset.privateAudioType || "audio/mpeg";
    let sourceReady = !privatePath;
    let sourcePromise = null;
    let objectUrl = "";
    let audioFailed = false;
    let galleryVisible = false;
    let userDisabled = false;
    let preloaded = false;
    let startTimer = 0;
    let fadeFrame = 0;
    let playToken = 0;

    const setVolume = (value) => {
      try {
        audio.volume = Math.max(0, Math.min(1, value));
      } catch {
        /* Some mobile browsers ignore programmatic volume. */
      }
    };

    const cancelFade = () => {
      if (fadeFrame) {
        cancelAnimationFrame(fadeFrame);
        fadeFrame = 0;
      }
    };

    const fadeVolume = (to, duration, done) => {
      cancelFade();
      if (duration <= 0) {
        setVolume(to);
        done?.();
        return;
      }
      const from = audio.volume;
      const started = performance.now();
      const step = (now) => {
        const progress = Math.min(1, (now - started) / duration);
        setVolume(from + (to - from) * progress);
        if (progress < 1) {
          fadeFrame = requestAnimationFrame(step);
        } else {
          fadeFrame = 0;
          done?.();
        }
      };
      fadeFrame = requestAnimationFrame(step);
    };

    const updateUI = () => {
      const actuallyPlaying = !audio.paused && !userDisabled && !audioFailed;
      toggle.classList.toggle("is-playing", actuallyPlaying);
      toggle.setAttribute("aria-pressed", String(actuallyPlaying));
      toggle.disabled = audioFailed;
      if (!stateLabel) return;
      stateLabel.textContent = actuallyPlaying ? "Reproduciendo..." : "En pausa";
      toggle.setAttribute(
        "aria-label",
        `${actuallyPlaying ? "Pausar" : "Reproducir"} My Moon My Man de FINNEAS mientras ves las fotos`,
      );
    };

    const ensureSource = () => {
      if (sourceReady) return Promise.resolve(true);
      if (sourcePromise) return sourcePromise;
      if (typeof window.__PRIVATE_DECRYPT_ASSET__ !== "function") {
        sourceReady = true;
        return Promise.resolve(true);
      }
      sourcePromise = window
        .__PRIVATE_DECRYPT_ASSET__(privatePath, privateMime)
        .then((blob) => {
          objectUrl = URL.createObjectURL(blob);
          audio.src = objectUrl;
          audio.load();
          sourceReady = true;
          return true;
        })
        .catch(() => {
          audioFailed = true;
          updateUI();
          return false;
        });
      return sourcePromise;
    };

    const playMusic = async (force = false) => {
      if (userDisabled || audioFailed) return;
      if (!force && (!galleryVisible || document.hidden)) return;
      if (!audio.paused) {
        cancelFade();
        fadeVolume(MAX_VOLUME, reducedMotion ? 0 : 420);
        updateUI();
        return;
      }
      const token = ++playToken;
      const ready = await ensureSource();
      if (!ready || token !== playToken || userDisabled || audioFailed) return;
      if (!force && (!galleryVisible || document.hidden)) return;
      cancelFade();
      setVolume(0);
      try {
        await audio.play();
        if (token !== playToken) {
          if (!galleryVisible || userDisabled || document.hidden) audio.pause();
          return;
        }
        fadeVolume(MAX_VOLUME, reducedMotion ? 0 : 650);
      } catch {
        // Autoplay policies may block the first attempt; the chip acts as tap-to-play.
        setVolume(0);
      }
      updateUI();
    };

    const pauseMusic = (immediate = false) => {
      ++playToken;
      if (audio.paused) {
        cancelFade();
        updateUI();
        return;
      }
      if (immediate || reducedMotion) {
        cancelFade();
        audio.pause();
        setVolume(0);
        updateUI();
        return;
      }
      fadeVolume(0, 340, () => {
        if (!galleryVisible || userDisabled || document.hidden) {
          audio.pause();
          setVolume(0);
        }
      });
      updateUI();
    };

    const schedulePlay = (delay = 240) => {
      if (!galleryVisible || userDisabled || audioFailed || document.hidden) return;
      window.clearTimeout(startTimer);
      startTimer = window.setTimeout(() => {
        if (galleryVisible && !userDisabled && !document.hidden) playMusic();
      }, delay);
    };

    const preloadAudio = () => {
      if (preloaded || audioFailed) return;
      preloaded = true;
      ensureSource();
    };

    const setGalleryVisible = (visible) => {
      const changed = galleryVisible !== visible;
      galleryVisible = visible;
      if (visible) {
        if (changed) {
          preloadAudio();
          schedulePlay(260);
        }
      } else {
        window.clearTimeout(startTimer);
        if (changed || !audio.paused) pauseMusic();
      }
      updateUI();
    };

    toggle.addEventListener("click", () => {
      if (audioFailed) return;
      if (userDisabled || audio.paused) {
        userDisabled = false;
        window.clearTimeout(startTimer);
        playMusic(true);
      } else {
        userDisabled = true;
        window.clearTimeout(startTimer);
        pauseMusic();
      }
      updateUI();
    });

    ["play", "playing", "pause", "ended", "error"].forEach((eventName) => {
      audio.addEventListener(eventName, () => {
        if (eventName === "error") audioFailed = true;
        updateUI();
      });
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        window.clearTimeout(startTimer);
        pauseMusic(true);
      } else if (galleryVisible && !userDisabled) {
        schedulePlay(140);
      }
    });

    window.addEventListener("pagehide", () => {
      window.clearTimeout(startTimer);
      pauseMusic(true);
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
        objectUrl = "";
        sourceReady = !privatePath;
        sourcePromise = null;
        preloaded = false;
      }
    });

    if ("IntersectionObserver" in window) {
      const preloadObserver = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            preloadAudio();
            preloadObserver.disconnect();
          }
        },
        { rootMargin: "900px 0px" },
      );
      preloadObserver.observe(moments);

      const visibilityObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.target !== moments) return;
            setGalleryVisible(entry.isIntersecting && entry.intersectionRatio >= 0.3);
          });
        },
        { threshold: [0.3] },
      );
      visibilityObserver.observe(moments);
    } else {
      const checkVisibility = () => {
        const rect = moments.getBoundingClientRect();
        const visibleHeight = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0));
        setGalleryVisible(rect.height > 0 && visibleHeight / rect.height >= 0.3);
      };
      window.addEventListener("scroll", checkVisibility, { passive: true });
      window.addEventListener("resize", checkVisibility);
      checkVisibility();
    }

    updateUI();
  }

  initMomentsMusic();

  /* ----------------------------------------------------------- combined */

  const monthXp = $("#month-combined-xp");
  const monthLevels = $("#month-combined-levels");
  const monthEhp = $("#month-combined-ehp");
  if (monthXp) monthXp.textContent = compact(P.luna.month.xp + P.ivan.month.xp);
  if (monthLevels) monthLevels.textContent = nf.format(P.luna.month.levels + P.ivan.month.levels);
  if (monthEhp) monthEhp.textContent = (P.luna.month.ehp + P.ivan.month.ehp).toFixed(1);

  const questTotalCopy = $("#quest-total-copy");
  const questQpCopy = $("#quest-qp-copy");
  if (questTotalCopy) questTotalCopy.textContent = D.totals.quests;
  if (questQpCopy) questQpCopy.textContent = D.totals.questPoints;

  const syncDate = new Date(D.generatedAt);
  const syncLabel = Number.isNaN(syncDate.getTime())
    ? "28 de noviembre de 2026"
    : new Intl.DateTimeFormat("es-ES", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(syncDate);
  $$("#last-sync").forEach((el) => {
    el.textContent = syncLabel;
  });

  /* ------------------------------------------------------------ motion */

  const revealTargets = $$(".reveal");
  if ("IntersectionObserver" in window && !reducedMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    revealTargets.forEach((el) => io.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add("in"));
  }

  if (!reducedMotion && window.matchMedia("(pointer: fine)").matches) {
    const ringSvgs = $$(".ring-layer svg");
    let frame = 0;
    window.addEventListener(
      "pointermove",
      (event) => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          const rx = ((event.clientY / window.innerHeight) - 0.5) * -5;
          const ry = ((event.clientX / window.innerWidth) - 0.5) * 7;
          ringSvgs.forEach((svg) => {
            svg.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
          });
        });
      },
      { passive: true },
    );
  }

  const nav = $("#site-nav");
  const navLinks = $$(".nav-links a");
  const navSections = ["couple", "skills", "journal", "story"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  let scrollTicking = false;
  function onScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      nav?.classList.toggle("scrolled", window.scrollY > 28);
      const marker = window.scrollY + window.innerHeight * 0.38;
      let current = null;
      navSections.forEach((section) => {
        if (section.offsetTop <= marker) current = section;
      });
      navLinks.forEach((link) => {
        link.classList.toggle("is-active", current ? link.hash === `#${current.id}` : false);
      });
      scrollTicking = false;
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();

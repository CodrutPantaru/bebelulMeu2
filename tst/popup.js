const STORAGE_KEY = "jobAutopilotData";

const DEFAULT_DATA = {
  profile: {
    firstName: "",
    lastName: "",
    fullName: "",
    email: "",
    phone: "",
    location: "",
    linkedin: "",
    github: "",
    portfolio: "",
    currentCompany: "",
    currentTitle: "",
    yearsExperience: "",
    desiredSalary: "",
    noticePeriod: "",
    workAuthorization: "",
    remotePreference: "",
    resumeSummary: "",
    coverLetter: "",
    customAnswers: ""
  },
  jobs: []
};

let appData = structuredClone(DEFAULT_DATA);

const tabs = [...document.querySelectorAll(".tab")];
const panels = [...document.querySelectorAll(".panel")];
const profileForm = document.querySelector("#profileForm");
const resultBox = document.querySelector("#resultBox");
const saveState = document.querySelector("#saveState");
const jobsList = document.querySelector("#jobsList");

document.addEventListener("DOMContentLoaded", init);

async function init() {
  appData = await loadData();
  hydrateProfileForm();
  renderJobs();
  bindEvents();
}

function bindEvents() {
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => setActiveTab(tab.dataset.tab));
  });

  profileForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    appData.profile = readProfileForm();
    await saveData();
    setStatus("Salvat");
  });

  profileForm.addEventListener("input", debounce(async () => {
    appData.profile = readProfileForm();
    await saveData(false);
    setStatus("Auto-salvat");
  }, 450));

  document.querySelector("#autofillPage").addEventListener("click", () => runAction(async () => {
    appData.profile = readProfileForm();
    await saveData(false);
    const response = await sendToActiveTab({
      type: "JOB_AUTOPILOT_AUTOFILL",
      profile: normalizeProfile(appData.profile)
    });
    showFillResult(response);
  }));

  document.querySelector("#highlightMatches").addEventListener("click", () => runAction(async () => {
    appData.profile = readProfileForm();
    const response = await sendToActiveTab({
      type: "JOB_AUTOPILOT_HIGHLIGHT",
      profile: normalizeProfile(appData.profile)
    });
    showHighlightResult(response);
  }));

  document.querySelector("#copyCoverLetter").addEventListener("click", () => runAction(async () => {
    const coverLetter = readProfileForm().coverLetter.trim();
    if (!coverLetter) {
      setResult("Nu ai cover letter salvat in profil.");
      return;
    }
    await navigator.clipboard.writeText(coverLetter);
    setResult("Cover letter copiat in clipboard.");
  }));

  document.querySelector("#saveCurrentJob").addEventListener("click", () => runAction(saveCurrentJob));
  document.querySelector("#clearCompleted").addEventListener("click", () => runAction(clearCompletedJobs));
  document.querySelector("#exportData").addEventListener("click", () => runAction(exportData));
  document.querySelector("#importData").addEventListener("change", (event) => runAction(() => importData(event)));
}

function setActiveTab(name) {
  tabs.forEach((tab) => tab.classList.toggle("is-active", tab.dataset.tab === name));
  panels.forEach((panel) => panel.classList.toggle("is-active", panel.id === `tab-${name}`));
}

async function loadData() {
  const stored = await chrome.storage.local.get(STORAGE_KEY);
  const data = stored[STORAGE_KEY] || {};
  return {
    profile: { ...DEFAULT_DATA.profile, ...(data.profile || {}) },
    jobs: Array.isArray(data.jobs) ? data.jobs : []
  };
}

async function saveData(announce = true) {
  await chrome.storage.local.set({ [STORAGE_KEY]: appData });
  if (announce) {
    setStatus("Salvat");
  }
}

function hydrateProfileForm() {
  Object.entries(appData.profile).forEach(([key, value]) => {
    const field = profileForm.elements[key];
    if (field) {
      field.value = value || "";
    }
  });
}

function readProfileForm() {
  const formData = new FormData(profileForm);
  const profile = {};
  for (const [key, value] of formData.entries()) {
    profile[key] = String(value).trim();
  }

  if (!profile.fullName) {
    profile.fullName = [profile.firstName, profile.lastName].filter(Boolean).join(" ");
  }

  return { ...DEFAULT_DATA.profile, ...profile };
}

function normalizeProfile(profile) {
  const normalized = { ...profile };
  normalized.website = profile.portfolio;
  normalized.name = profile.fullName || [profile.firstName, profile.lastName].filter(Boolean).join(" ");
  normalized.summary = profile.resumeSummary;
  normalized.cover = profile.coverLetter;
  return normalized;
}

async function sendToActiveTab(message) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) {
    throw new Error("Nu am gasit tab activ.");
  }

  try {
    return await chrome.tabs.sendMessage(tab.id, message);
  } catch (error) {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content-script.js"]
    });
    return chrome.tabs.sendMessage(tab.id, message);
  }
}

function showFillResult(response) {
  if (!response?.ok) {
    setResult(response?.message || "Nu am putut completa pagina curenta.");
    return;
  }

  const lines = [
    `Completate: ${response.filledCount}`,
    `Gasite, dar lasate neschimbate: ${response.skippedCount}`,
    ""
  ];

  if (response.filled?.length) {
    lines.push("Campuri completate:");
    response.filled.slice(0, 12).forEach((item) => {
      lines.push(`- ${item.label}: ${item.field}`);
    });
  }

  if (response.filledCount === 0) {
    lines.push("Nu am gasit potriviri clare. Incearca 'Arata potrivirile' ca sa vezi ce detecteaza pagina.");
  }

  setResult(lines.join("\n"));
}

function showHighlightResult(response) {
  if (!response?.ok) {
    setResult(response?.message || "Nu am putut analiza pagina curenta.");
    return;
  }
  setResult(`Am marcat ${response.matchCount} campuri potrivite cu outline albastru. Tine cursorul pe camp ca sa vezi eticheta detectata.`);
}

async function saveCurrentJob() {
  const context = await sendToActiveTab({ type: "JOB_AUTOPILOT_PAGE_CONTEXT" });
  if (!context?.ok) {
    setResult("Nu am putut citi pagina curenta.");
    return;
  }

  const parsed = parseJobTitle(context.title);
  const existing = appData.jobs.find((job) => job.url === context.url);
  if (existing) {
    existing.updatedAt = new Date().toISOString();
    existing.title = existing.title || parsed.title;
    existing.company = existing.company || parsed.company;
  } else {
    appData.jobs.unshift({
      id: crypto.randomUUID(),
      title: parsed.title || context.title || "Job fara titlu",
      company: parsed.company || "",
      url: context.url,
      status: "draft",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  }

  await saveData(false);
  renderJobs();
  setActiveTab("jobs");
  setResult("Job salvat in tracker.");
}

function parseJobTitle(title) {
  const clean = String(title || "").replace(/\s+/g, " ").trim();
  const parts = clean.split(/\s[-|]\s/).map((part) => part.trim()).filter(Boolean);
  return {
    title: parts[0] || clean,
    company: parts[1] || ""
  };
}

function renderJobs() {
  if (!appData.jobs.length) {
    jobsList.innerHTML = '<div class="empty">Nu ai aplicatii salvate inca.</div>';
    return;
  }

  jobsList.replaceChildren(...appData.jobs.map(renderJobCard));
}

function renderJobCard(job) {
  const card = document.createElement("article");
  card.className = "job-card";

  const title = document.createElement("strong");
  title.textContent = job.title || "Job fara titlu";

  const company = document.createElement("div");
  company.className = "job-meta";
  company.textContent = job.company || "Companie nesetata";

  const link = document.createElement("a");
  link.href = job.url;
  link.target = "_blank";
  link.rel = "noreferrer";
  link.textContent = job.url;

  const actions = document.createElement("div");
  actions.className = "job-actions";

  const status = document.createElement("select");
  ["draft", "applied", "interview", "rejected", "offer"].forEach((value) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    option.selected = job.status === value;
    status.append(option);
  });
  status.addEventListener("change", async () => {
    job.status = status.value;
    job.updatedAt = new Date().toISOString();
    await saveData(false);
  });

  const remove = document.createElement("button");
  remove.type = "button";
  remove.textContent = "Sterge";
  remove.addEventListener("click", async () => {
    appData.jobs = appData.jobs.filter((item) => item.id !== job.id);
    await saveData(false);
    renderJobs();
  });

  actions.append(status, remove);
  card.append(title, company, link, actions);
  return card;
}

async function clearCompletedJobs() {
  appData.jobs = appData.jobs.filter((job) => job.status !== "applied");
  await saveData(false);
  renderJobs();
}

function exportData() {
  appData.profile = readProfileForm();
  const blob = new Blob([JSON.stringify(appData, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "job-autopilot-profile.json";
  anchor.click();
  URL.revokeObjectURL(url);
}

async function importData(event) {
  const [file] = event.target.files || [];
  if (!file) {
    return;
  }

  const text = await file.text();
  const imported = JSON.parse(text);
  appData = {
    profile: { ...DEFAULT_DATA.profile, ...(imported.profile || imported) },
    jobs: Array.isArray(imported.jobs) ? imported.jobs : appData.jobs
  };
  await saveData(false);
  hydrateProfileForm();
  renderJobs();
  setStatus("Importat");
  event.target.value = "";
}

function setResult(message) {
  resultBox.textContent = message;
}

function setStatus(message) {
  saveState.textContent = message;
  window.clearTimeout(setStatus.timer);
  setStatus.timer = window.setTimeout(() => {
    saveState.textContent = "Local";
  }, 1800);
}

async function runAction(action) {
  try {
    await action();
  } catch (error) {
    setResult(error?.message || "A aparut o eroare in extensie.");
  }
}

function debounce(fn, delay) {
  let timer;
  return (...args) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => fn(...args), delay);
  };
}

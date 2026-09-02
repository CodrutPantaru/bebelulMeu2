(() => {
  if (window.__jobAutopilotLoaded) {
    return;
  }
  window.__jobAutopilotLoaded = true;

  const FIELD_DEFS = [
    {
      field: "firstName",
      label: "prenume",
      patterns: ["first name", "given name", "prenume", "nume mic"]
    },
    {
      field: "lastName",
      label: "nume",
      patterns: ["last name", "family name", "surname", "nume de familie"]
    },
    {
      field: "fullName",
      label: "nume complet",
      patterns: ["full name", "legal name", "candidate name", "your name", "nume complet"]
    },
    {
      field: "email",
      label: "email",
      patterns: ["email", "e-mail", "mail"]
    },
    {
      field: "phone",
      label: "telefon",
      patterns: ["phone", "mobile", "telephone", "telefon", "numar de telefon"]
    },
    {
      field: "location",
      label: "locatie",
      patterns: ["location", "city", "address", "current address", "locatie", "oras", "adresa"]
    },
    {
      field: "linkedin",
      label: "linkedin",
      patterns: ["linkedin", "linked in"]
    },
    {
      field: "github",
      label: "github",
      patterns: ["github", "git hub"]
    },
    {
      field: "portfolio",
      label: "portofoliu",
      patterns: ["portfolio", "website", "personal site", "url", "web site", "portofoliu"]
    },
    {
      field: "currentCompany",
      label: "companie curenta",
      patterns: ["current company", "current employer", "employer", "company name", "companie curenta", "angajator"]
    },
    {
      field: "currentTitle",
      label: "titlu curent",
      patterns: ["current title", "job title", "position", "role", "titlu", "functie"]
    },
    {
      field: "yearsExperience",
      label: "ani experienta",
      patterns: ["years of experience", "experience years", "ani experienta", "years experience"]
    },
    {
      field: "desiredSalary",
      label: "salariu dorit",
      patterns: ["desired salary", "salary expectation", "compensation", "expected salary", "salariu"]
    },
    {
      field: "noticePeriod",
      label: "preaviz",
      patterns: ["notice period", "availability", "start date", "available to start", "preaviz"]
    },
    {
      field: "workAuthorization",
      label: "autorizatie munca",
      patterns: ["work authorization", "authorized to work", "eligible to work", "right to work", "work permit"]
    },
    {
      field: "remotePreference",
      label: "preferinta remote",
      patterns: ["remote", "hybrid", "work preference", "work arrangement"]
    },
    {
      field: "resumeSummary",
      label: "rezumat CV",
      patterns: ["summary", "profile", "bio", "about you", "tell us about yourself", "short bio"]
    },
    {
      field: "coverLetter",
      label: "cover letter",
      patterns: ["cover letter", "motivation", "why are you interested", "why this role", "message to hiring manager"]
    }
  ];

  const UNSAFE_CHECKBOX_PATTERNS = [
    "terms",
    "privacy",
    "consent",
    "agree",
    "certify",
    "accurate",
    "confirm",
    "background check",
    "sms",
    "marketing"
  ];

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    try {
      if (message.type === "JOB_AUTOPILOT_AUTOFILL") {
        sendResponse(autofill(message.profile || {}));
        return true;
      }
      if (message.type === "JOB_AUTOPILOT_HIGHLIGHT") {
        sendResponse(highlightMatches(message.profile || {}));
        return true;
      }
      if (message.type === "JOB_AUTOPILOT_PAGE_CONTEXT") {
        sendResponse({
          ok: true,
          title: document.title,
          url: location.href
        });
        return true;
      }
    } catch (error) {
      sendResponse({ ok: false, message: error.message });
      return true;
    }
    return false;
  });

  function autofill(profile) {
    clearHighlights();
    const candidates = collectCandidates(profile);
    const filled = [];
    const skipped = [];
    const usedElements = new Set();

    for (const candidate of candidates) {
      if (usedElements.has(candidate.element) || !candidate.value) {
        continue;
      }

      const status = fillElement(candidate.element, candidate.value, candidate);
      usedElements.add(candidate.element);

      if (status === "filled") {
        filled.push({ field: candidate.field, label: candidate.label });
      } else {
        skipped.push({ field: candidate.field, label: candidate.label });
      }
    }

    return {
      ok: true,
      filledCount: filled.length,
      skippedCount: skipped.length,
      filled,
      skipped
    };
  }

  function highlightMatches(profile) {
    clearHighlights();
    const candidates = collectCandidates(profile);
    const seen = new Set();
    let count = 0;

    for (const candidate of candidates) {
      if (seen.has(candidate.element)) {
        continue;
      }
      seen.add(candidate.element);
      markElement(candidate.element, candidate);
      count += 1;
    }

    return { ok: true, matchCount: count };
  }

  function collectCandidates(profile) {
    const elements = getFillableElements();
    const candidates = [];

    for (const element of elements) {
      const signal = getElementSignal(element);
      const currentValue = getCurrentValue(element);
      const best = getBestField(signal, profile, element);

      if (!best || best.score < 3) {
        continue;
      }

      if (currentValue && currentValue.length > 1 && !isSelectable(element)) {
        candidates.push({ ...best, element, signal, value: best.value, alreadyFilled: true });
        continue;
      }

      candidates.push({ ...best, element, signal, value: best.value });
    }

    return candidates.sort((a, b) => b.score - a.score);
  }

  function getFillableElements() {
    const selectors = [
      "input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=image]):not([type=file])",
      "textarea",
      "select",
      "[contenteditable=true]"
    ];

    return [...document.querySelectorAll(selectors.join(","))].filter((element) => {
      if (!isVisible(element) || element.disabled || element.readOnly) {
        return false;
      }
      const type = (element.getAttribute("type") || "").toLowerCase();
      return !["password", "search", "range", "color"].includes(type);
    });
  }

  function getBestField(signal, profile, element) {
    const customAnswer = getCustomAnswer(signal, profile.customAnswers);
    if (customAnswer) {
      return {
        field: "customAnswers",
        label: customAnswer.pattern,
        value: customAnswer.value,
        score: 9
      };
    }

    let best = null;

    for (const def of FIELD_DEFS) {
      const value = profile[def.field] || profile[aliasFor(def.field)] || "";
      if (!value) {
        continue;
      }
      const score = scoreSignal(signal, def, element);
      if (!best || score > best.score) {
        best = { ...def, value, score };
      }
    }

    if (!best || best.score <= 0) {
      return null;
    }

    return best;
  }

  function getCustomAnswer(signal, customAnswers) {
    if (!customAnswers) {
      return null;
    }

    const normalizedSignal = normalize(signal);
    const rules = String(customAnswers)
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const separatorIndex = line.indexOf("=");
        if (separatorIndex === -1) {
          return null;
        }
        return {
          pattern: line.slice(0, separatorIndex).trim(),
          value: line.slice(separatorIndex + 1).trim()
        };
      })
      .filter((rule) => rule?.pattern && rule.value);

    return rules.find((rule) => normalizedSignal.includes(normalize(rule.pattern))) || null;
  }

  function scoreSignal(signal, def, element) {
    const lower = signal.toLowerCase();
    let score = 0;

    for (const pattern of def.patterns) {
      const normalized = pattern.toLowerCase();
      if (lower.includes(normalized)) {
        score += normalized.length > 8 ? 5 : 3;
      }
    }

    const autocomplete = (element.getAttribute("autocomplete") || "").toLowerCase();
    if (autocomplete && autocompleteHints(def.field).includes(autocomplete)) {
      score += 6;
    }

    const type = (element.getAttribute("type") || "").toLowerCase();
    if (def.field === "email" && type === "email") score += 8;
    if (def.field === "phone" && ["tel", "phone"].includes(type)) score += 8;
    if (["linkedin", "github", "portfolio"].includes(def.field) && type === "url") score += 2;

    if (isUnsafeCheckbox(element, lower)) {
      score = 0;
    }

    return score;
  }

  function autocompleteHints(field) {
    return {
      firstName: ["given-name"],
      lastName: ["family-name"],
      fullName: ["name"],
      email: ["email"],
      phone: ["tel", "tel-national"],
      location: ["street-address", "address-line1", "address-level2", "country-name"]
    }[field] || [];
  }

  function aliasFor(field) {
    return {
      fullName: "name",
      resumeSummary: "summary",
      coverLetter: "cover",
      portfolio: "website"
    }[field] || field;
  }

  function getElementSignal(element) {
    const parts = [
      element.getAttribute("aria-label"),
      element.getAttribute("name"),
      element.getAttribute("id"),
      element.getAttribute("placeholder"),
      element.getAttribute("autocomplete"),
      element.getAttribute("data-qa"),
      element.getAttribute("data-testid"),
      getLabelText(element),
      getNearbyText(element)
    ];

    return parts.filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
  }

  function getLabelText(element) {
    const id = element.getAttribute("id");
    const labels = [];

    if (id) {
      labels.push(...document.querySelectorAll(`label[for="${cssEscape(id)}"]`));
    }

    const wrappingLabel = element.closest("label");
    if (wrappingLabel) {
      labels.push(wrappingLabel);
    }

    const ariaLabelledBy = element.getAttribute("aria-labelledby");
    if (ariaLabelledBy) {
      ariaLabelledBy.split(/\s+/).forEach((labelId) => {
        const labelElement = document.getElementById(labelId);
        if (labelElement) labels.push(labelElement);
      });
    }

    return [...new Set(labels)].map((label) => label.innerText || label.textContent || "").join(" ");
  }

  function getNearbyText(element) {
    const parent = element.closest("div, section, fieldset, li, p") || element.parentElement;
    if (!parent) {
      return "";
    }
    return [...parent.childNodes]
      .filter((node) => node !== element && node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent)
      .join(" ");
  }

  function fillElement(element, value, candidate) {
    if (candidate.alreadyFilled) {
      return "skipped";
    }

    if (element.matches("select")) {
      const status = fillSelect(element, value);
      if (status === "filled") {
        markElement(element, candidate, true);
      }
      return status;
    }

    const type = (element.getAttribute("type") || "").toLowerCase();
    if (["checkbox", "radio"].includes(type)) {
      const status = fillChoice(element, value, candidate.signal);
      if (status === "filled") {
        markElement(element, candidate, true);
      }
      return status;
    }

    if (element.isContentEditable) {
      element.textContent = value;
      dispatchInputEvents(element);
      return "filled";
    }

    element.focus();
    element.value = value;
    dispatchInputEvents(element);
    markElement(element, candidate, true);
    return "filled";
  }

  function fillSelect(select, value) {
    const normalizedValue = normalize(value);
    let option = [...select.options].find((item) => {
      const text = normalize(item.textContent);
      const optionValue = normalize(item.value);
      if (!text && !optionValue) {
        return false;
      }
      return text.includes(normalizedValue) || normalizedValue.includes(text) || optionValue === normalizedValue;
    });

    if (!option) {
      const preference = getBooleanPreference(normalizedValue);
      if (preference) {
        option = [...select.options].find((item) => {
          const optionText = normalize(`${item.textContent} ${item.value}`);
          return preference === "yes"
            ? /(^|\s)(yes|true|da)(\s|$)/.test(optionText)
            : /(^|\s)(no|false|nu)(\s|$)/.test(optionText);
        });
      }
    }

    if (!option) {
      return "skipped";
    }

    select.value = option.value;
    dispatchInputEvents(select);
    return "filled";
  }

  function fillChoice(element, value, signal) {
    const lowerSignal = signal.toLowerCase();
    const normalizedValue = normalize(value);

    if (isUnsafeCheckbox(element, lowerSignal)) {
      return "skipped";
    }

    const preference = getBooleanPreference(normalizedValue);
    const optionText = normalize(`${element.value} ${getLabelText(element)}`);

    if (
      (preference === "yes" && /(^|\s)(yes|true|da)(\s|$)/.test(optionText)) ||
      (preference === "no" && /(^|\s)(no|false|nu)(\s|$)/.test(optionText))
    ) {
      element.checked = true;
      dispatchInputEvents(element);
      return "filled";
    }

    return "skipped";
  }

  function getBooleanPreference(normalizedValue) {
    const wantsNo = /(^|\s)(no|false|nu)(\s|$)|not authorized|not eligible|requires sponsorship|need sponsorship/.test(normalizedValue);
    const wantsYes = !wantsNo && /(^|\s)(yes|true|da)(\s|$)|authorized|eligible|allowed/.test(normalizedValue);

    if (wantsNo) return "no";
    if (wantsYes) return "yes";
    return "";
  }

  function dispatchInputEvents(element) {
    element.dispatchEvent(new Event("input", { bubbles: true }));
    element.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function getCurrentValue(element) {
    if (element.matches("select")) {
      return element.value;
    }
    if (element.isContentEditable) {
      return element.textContent.trim();
    }
    if ("value" in element) {
      return String(element.value || "").trim();
    }
    return "";
  }

  function isSelectable(element) {
    const type = (element.getAttribute("type") || "").toLowerCase();
    return element.matches("select") || ["checkbox", "radio"].includes(type);
  }

  function isVisible(element) {
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return style.visibility !== "hidden" && style.display !== "none" && rect.width > 0 && rect.height > 0;
  }

  function isUnsafeCheckbox(element, lowerSignal) {
    const type = (element.getAttribute("type") || "").toLowerCase();
    if (!["checkbox", "radio"].includes(type)) {
      return false;
    }
    return UNSAFE_CHECKBOX_PATTERNS.some((pattern) => lowerSignal.includes(pattern));
  }

  function markElement(element, candidate, filled = false) {
    element.dataset.jobAutopilotMarked = "true";
    element.style.outline = filled ? "3px solid #0f766e" : "3px solid #2563eb";
    element.style.outlineOffset = "2px";
    element.title = `Job Autopilot: ${candidate.label}`;
  }

  function clearHighlights() {
    document.querySelectorAll("[data-job-autopilot-marked=true]").forEach((element) => {
      element.style.outline = "";
      element.style.outlineOffset = "";
      element.removeAttribute("data-job-autopilot-marked");
    });
  }

  function normalize(value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function cssEscape(value) {
    if (window.CSS?.escape) {
      return CSS.escape(value);
    }
    return String(value).replace(/"/g, '\\"');
  }
})();

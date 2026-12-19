// =====================================
// FLUENTFLOW
// =====================================

"use strict";

// ELEMENTOS

const tasks = document.querySelectorAll(".task");

const progressFill = document.getElementById("progress-fill");
const progressText = document.getElementById("progress-text");
const progressBar = document.getElementById("progress-bar");

const streakElement = document.getElementById("streak");
const missionMessage = document.getElementById("mission-message");

const journal = document.getElementById("journal");
const journalStatus = document.getElementById("journal-status");

const phraseForm = document.getElementById("phraseForm");
const phraseEnglish = document.getElementById("phraseEnglish");
const phrasePortuguese = document.getElementById("phrasePortuguese");
const phraseList = document.getElementById("phraseList");
const phraseCount = document.getElementById("phraseCount");

// =====================================
// DATAS
// =====================================

function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getToday() {
    return formatDate(new Date());
}

function getYesterday() {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - 1);

    return formatDate(date);
}

function normalizeDate(value) {
    if (!value) return null;

    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return value;
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return null;
    }

    return formatDate(date);
}

// =====================================
// CHECKLIST
// =====================================

function checkNewDay() {
    const today = getToday();
    const savedDay = localStorage.getItem("lastStudyDay");

    if (savedDay !== today) {
        tasks.forEach((task, index) => {
            task.checked = false;
            localStorage.setItem(`task-${index}`, "false");
        });

        localStorage.setItem("lastStudyDay", today);
    }
}

function loadTasks() {
    tasks.forEach((task, index) => {
        task.checked = localStorage.getItem(`task-${index}`) === "true";

        task.addEventListener("change", () => {
            if (localStorage.getItem("lastStudyDay") !== getToday()) {
                checkNewDay();
                updateProgress();
                return;
            }

            localStorage.setItem(`task-${index}`, String(task.checked));
            updateProgress(true);
        });
    });
}

// =====================================
// PROGRESSO
// =====================================

function updateProgress(registerCompletion = false) {
    const completed = Array.from(tasks).filter(task => task.checked).length;
    const total = tasks.length;

    const percentage = total ? Math.round((completed / total) * 100) : 0;

    progressFill.style.width = `${percentage}%`;
    progressText.textContent = `${percentage}%`;
    progressBar.setAttribute("aria-valuenow", String(percentage));

    missionMessage.textContent =
        percentage === 100 ? "Missão concluída. Excelente trabalho!" : "";

    if (registerCompletion && total > 0 && completed === total) {
        registerStudyDay();
    }

    displayStreak();
}

// =====================================
// SEQUÊNCIA DE ESTUDOS
// =====================================

function registerStudyDay() {
    const today = getToday();
    const yesterday = getYesterday();
    const lastCompleted = normalizeDate(localStorage.getItem("lastCompleted"));

    if (lastCompleted === today) {
        return;
    }

    let streak = Math.max(0, Number(localStorage.getItem("streak")) || 0);

    if (lastCompleted === yesterday) {
        streak += 1;
    } else if (lastCompleted === null) {
        streak = Math.max(streak, 1);
    } else {
        streak = 1;
    }

    localStorage.setItem("streak", String(streak));
    localStorage.setItem("lastCompleted", today);
}

function displayStreak() {
    const today = getToday();
    const yesterday = getYesterday();
    const lastCompleted = normalizeDate(localStorage.getItem("lastCompleted"));

    let streak = Math.max(0, Number(localStorage.getItem("streak")) || 0);

    if (
        lastCompleted &&
        lastCompleted !== today &&
        lastCompleted !== yesterday
    ) {
        streak = 0;
    }

    streakElement.textContent = `${streak} ${streak === 1 ? "dia" : "dias"}`;
}

// =====================================
// DIÁRIO DE ESTUDOS POR DATA
// =====================================

const journalDate = document.getElementById("journalDate");
const journalDateSelect = document.getElementById("journalDateSelect");
const journalEntries = document.getElementById("journalEntries");

let journalData = {};
let selectedJournalDate = getToday();

function loadJournal() {
    try {
        const saved = JSON.parse(localStorage.getItem("journalEntries") || "{}");

        if (saved && typeof saved === "object" && !Array.isArray(saved)) {
            journalData = saved;
        }
    } catch (error) {
        console.error("Erro ao carregar diário:", error);
        journalData = {};
    }

    const oldJournal = localStorage.getItem("journal");

    if (oldJournal && !localStorage.getItem("journalMigrated")) {
        if (!journalData[getToday()]) {
            journalData[getToday()] = oldJournal;
        }

        saveJournalData();
        localStorage.setItem("journalMigrated", "true");
    }

    selectedJournalDate = getToday();
    journalDateSelect.value = selectedJournalDate;
    journalDateSelect.max = getToday();

    displayJournal();
    renderJournalHistory();

    journal.addEventListener("input", () => {
        const text = journal.value;

        if (text.trim()) {
            journalData[selectedJournalDate] = text;
        } else {
            delete journalData[selectedJournalDate];
        }

        saveJournalData();
        journalStatus.textContent = "Salvo automaticamente";
        renderJournalHistory();
    });

    journalDateSelect.addEventListener("change", () => {
        if (!journalDateSelect.value) {
            return;
        }

        selectedJournalDate = journalDateSelect.value;
        displayJournal();
    });
}

function saveJournalData() {
    localStorage.setItem("journalEntries", JSON.stringify(journalData));
}

function displayJournal() {
    journal.value = journalData[selectedJournalDate] || "";
    journalDate.textContent = formatJournalDate(selectedJournalDate);
    journalStatus.textContent = "";
}

function formatJournalDate(dateString) {
    const [year, month, day] = dateString.split("-");
    return `${day}/${month}/${year}`;
}

function renderJournalHistory() {
    journalEntries.replaceChildren();

    const dates = Object.keys(journalData).sort().reverse();

    if (dates.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.textContent = "Nenhum registro anterior.";
        journalEntries.appendChild(emptyMessage);
        return;
    }

    dates.forEach(date => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "journal-entry";
        button.textContent = formatJournalDate(date);

        button.addEventListener("click", () => {
            selectedJournalDate = date;
            journalDateSelect.value = date;
            displayJournal();
        });

        journalEntries.appendChild(button);
    });
}

// =====================================
// BANCO DE FRASES
// =====================================

let phrases = [];

function loadPhrases() {
    try {
        const saved = JSON.parse(localStorage.getItem("phrases") || "[]");

        if (Array.isArray(saved)) {
            phrases = saved.filter(
                phrase =>
                    phrase &&
                    typeof phrase.english === "string" &&
                    typeof phrase.portuguese === "string"
            );
        }
    } catch (error) {
        console.error("Erro ao carregar frases:", error);
        phrases = [];
    }

    renderPhrases();
}

function savePhrases() {
    localStorage.setItem("phrases", JSON.stringify(phrases));
}

function renderPhrases() {
    phraseList.replaceChildren();

    phrases.forEach((phrase, index) => {
        const card = document.createElement("div");
        card.className = "phrase-card";

        const english = document.createElement("strong");
        english.textContent = phrase.english;

        const portuguese = document.createElement("p");
        portuguese.textContent = phrase.portuguese;

        const actions = document.createElement("div");
        actions.className = "phrase-actions";

        const listenButton = document.createElement("button");
        listenButton.type = "button";
        listenButton.textContent = "Ouvir";

        listenButton.addEventListener("click", () => {
            speakEnglish(phrase.english);
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Excluir";
        deleteButton.className = "delete-button";

        deleteButton.addEventListener("click", () => {
            phrases.splice(index, 1);
            savePhrases();
            renderPhrases();
        });

        actions.append(listenButton, deleteButton);
        card.append(english, portuguese, actions);
        phraseList.appendChild(card);
    });

    phraseCount.textContent = String(phrases.length);
}

phraseForm.addEventListener("submit", event => {
    event.preventDefault();

    const english = phraseEnglish.value.trim();
    const portuguese = phrasePortuguese.value.trim();

    if (!english || !portuguese) {
        return;
    }

    phrases.push({ english, portuguese });
    savePhrases();
    renderPhrases();

    phraseForm.reset();
    phraseEnglish.focus();
});

// =====================================
// RECURSOS E LINKS ÚTEIS
// =====================================

const resourceForm = document.getElementById("resourceForm");
const resourceTitle = document.getElementById("resourceTitle");
const resourceNote = document.getElementById("resourceNote");
const resourceList = document.getElementById("resourceList");

let resources = [];

function isValidHttpUrl(text) {
    try {
        const url = new URL(text);
        return url.protocol === "http:" || url.protocol === "https:";
    } catch {
        return false;
    }
}

function loadResources() {
    try {
        const saved = JSON.parse(localStorage.getItem("studyResources") || "[]");

        if (Array.isArray(saved)) {
            resources = saved.filter(
                item =>
                    item &&
                    typeof item.title === "string" &&
                    typeof item.note === "string"
            );
        }
    } catch (error) {
        console.error("Erro ao carregar recursos:", error);
        resources = [];
    }

    renderResources();
}

function saveResources() {
    localStorage.setItem("studyResources", JSON.stringify(resources));
}

function renderResources() {
    resourceList.replaceChildren();

    resources.forEach((item, index) => {
        const card = document.createElement("div");
        card.className = "resource-card";

        const title = document.createElement("strong");
        title.textContent = item.title;

        const note = document.createElement("p");
        note.textContent = item.note;

        const actions = document.createElement("div");
        actions.className = "resource-actions";

        if (isValidHttpUrl(item.note)) {
            const linkBtn = document.createElement("a");
            linkBtn.href = item.note;
            linkBtn.target = "_blank";
            linkBtn.rel = "noopener noreferrer";
            linkBtn.className = "open-link-btn";
            linkBtn.textContent = "Abrir link";
            actions.appendChild(linkBtn);
        }

        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.textContent = "Excluir";
        deleteBtn.className = "delete-button";

        deleteBtn.addEventListener("click", () => {
            resources.splice(index, 1);
            saveResources();
            renderResources();
        });

        actions.appendChild(deleteBtn);
        card.append(title, note, actions);
        resourceList.appendChild(card);
    });
}

resourceForm.addEventListener("submit", event => {
    event.preventDefault();

    const title = resourceTitle.value.trim();
    const note = resourceNote.value.trim();

    if (!title || !note) {
        return;
    }

    resources.push({ title, note });
    saveResources();
    renderResources();

    resourceForm.reset();
    resourceTitle.focus();
});

// =====================================
// BLOCO DE NOTAS POR HABILIDADE
// =====================================

const skillLabels = {
    listening: "Escutar",
    reading: "Ler",
    writing: "Escrever",
    speaking: "Falar"
};

const notesModal = document.getElementById("notesModal");
const notesTitle = document.getElementById("notesTitle");
const closeNotesModal = document.getElementById("closeNotesModal");
const notesText = document.getElementById("notesText");
const notesLinkInput = document.getElementById("notesLinkInput");
const addNotesLink = document.getElementById("addNotesLink");
const notesLinksList = document.getElementById("notesLinksList");
const notesFileInput = document.getElementById("notesFileInput");
const notesFilesList = document.getElementById("notesFilesList");
const notesStatus = document.getElementById("notesStatus");

let currentSkill = "listening";
let skillNotes = {};

function loadSkillNotes() {
    try {
        skillNotes = JSON.parse(localStorage.getItem("fluentflow_skill_notes") || "{}");
    } catch {
        skillNotes = {};
    }
}

function saveSkillNotes() {
    try {
        localStorage.setItem("fluentflow_skill_notes", JSON.stringify(skillNotes));
        notesStatus.textContent = "Salvo automaticamente.";
    } catch {
        notesStatus.textContent = "Limite de armazenamento atingido. Remova arquivos antigos ou use links.";
    }
}

function ensureSkillEntry(skill) {
    if (!skillNotes[skill]) {
        skillNotes[skill] = { text: "", links: [], files: [] };
    }
    return skillNotes[skill];
}

function renderSkillNotesModal() {
    const entry = ensureSkillEntry(currentSkill);
    notesTitle.textContent = `Anotações • ${skillLabels[currentSkill]}`;
    notesText.value = entry.text || "";

    notesLinksList.replaceChildren();
    entry.links.forEach((url, idx) => {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = url;

        const del = document.createElement("button");
        del.type = "button";
        del.className = "delete-button";
        del.textContent = "Remover";
        del.addEventListener("click", () => {
            entry.links.splice(idx, 1);
            saveSkillNotes();
            renderSkillNotesModal();
        });

        li.append(a, del);
        notesLinksList.appendChild(li);
    });

    notesFilesList.replaceChildren();
    entry.files.forEach((file, idx) => {
        const li = document.createElement("li");
        const span = document.createElement("span");
        span.textContent = `${file.name} (${Math.round(file.size / 1024)} KB)`;

        const actions = document.createElement("div");
        actions.className = "notes-file-actions";

        const downloadLink = document.createElement("a");
        downloadLink.href = file.dataUrl;
        downloadLink.download = file.name;
        downloadLink.className = "open-link-btn";
        downloadLink.textContent = "Abrir";

        const del = document.createElement("button");
        del.type = "button";
        del.className = "delete-button";
        del.textContent = "Remover";
        del.addEventListener("click", () => {
            entry.files.splice(idx, 1);
            saveSkillNotes();
            renderSkillNotesModal();
        });

        actions.append(downloadLink, del);
        li.append(span, actions);
        notesFilesList.appendChild(li);
    });
}

document.querySelectorAll(".guide-notes-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        currentSkill = btn.dataset.skill;
        notesStatus.textContent = "";
        renderSkillNotesModal();
        notesModal.hidden = false;
    });
});

closeNotesModal.addEventListener("click", () => {
    notesModal.hidden = true;
});

notesModal.addEventListener("click", event => {
    if (event.target === notesModal) {
        notesModal.hidden = true;
    }
});

notesText.addEventListener("input", () => {
    const entry = ensureSkillEntry(currentSkill);
    entry.text = notesText.value;
    saveSkillNotes();
});

addNotesLink.addEventListener("click", () => {
    const raw = notesLinkInput.value.trim();
    try {
        const parsed = new URL(raw);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return;
        const entry = ensureSkillEntry(currentSkill);
        entry.links.push(parsed.href);
        notesLinkInput.value = "";
        saveSkillNotes();
        renderSkillNotesModal();
    } catch {
        notesStatus.textContent = "Insira um link válido começando com https://";
    }
});

notesFileInput.addEventListener("change", () => {
    const entry = ensureSkillEntry(currentSkill);
    const maxBytes = 700 * 1024;

    Array.from(notesFileInput.files || []).forEach(file => {
        if (file.size > maxBytes) {
            notesStatus.textContent = `Arquivo grande demais (${file.name}). Prefira links do Drive/nuvem.`;
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            entry.files.push({ name: file.name, size: file.size, dataUrl: reader.result });
            saveSkillNotes();
            renderSkillNotesModal();
        };
        reader.readAsDataURL(file);
    });
    notesFileInput.value = "";
});

// =====================================
// PRONÚNCIA
// =====================================

function speakEnglish(text) {
    if (!("speechSynthesis" in window)) {
        alert("Seu navegador não suporta reprodução de voz.");
        return;
    }

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = "en-US";
    speech.rate = 0.85;
    speech.pitch = 1;

    window.speechSynthesis.speak(speech);
}

// =====================================
// CRONÔMETRO DE ESTUDOS
// =====================================

const timerDisplay = document.getElementById("timerDisplay");
const timerActivity = document.getElementById("timerActivity");
const startTimer = document.getElementById("startTimer");
const pauseTimer = document.getElementById("pauseTimer");
const resetTimer = document.getElementById("resetTimer");
const timerMessage = document.getElementById("timerMessage");

const initialTime = 15 * 60;
let timeLeft = initialTime;
let timerInterval = null;
let timerEndTime = null;

function updateTimerDisplay() {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;

    timerDisplay.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function stopTimerInterval() {
    if (timerInterval !== null) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

function tickTimer() {
    if (timerEndTime === null) {
        return;
    }

    timeLeft = Math.max(0, Math.ceil((timerEndTime - Date.now()) / 1000));
    updateTimerDisplay();

    if (timeLeft === 0) {
        stopTimerInterval();
        timerEndTime = null;
        timerMessage.textContent =
            "Tempo concluído! Você finalizou seus 15 minutos de estudo.";
    }
}

startTimer.addEventListener("click", () => {
    if (timerInterval !== null || timeLeft === 0) {
        return;
    }

    timerMessage.textContent = `Estudando: ${timerActivity.value}`;
    timerActivity.disabled = true;
    timerEndTime = Date.now() + timeLeft * 1000;
    timerInterval = setInterval(tickTimer, 250);
});

pauseTimer.addEventListener("click", () => {
    if (timerInterval === null) {
        return;
    }

    tickTimer();
    stopTimerInterval();
    timerEndTime = null;
    timerMessage.textContent = "Cronômetro pausado.";
});

resetTimer.addEventListener("click", () => {
    stopTimerInterval();
    timerEndTime = null;
    timeLeft = initialTime;
    timerActivity.disabled = false;
    updateTimerDisplay();
    timerMessage.textContent = "";
});

// =====================================
// ATUALIZAÇÃO DIÁRIA E INICIALIZAÇÃO
// =====================================

function refreshDailyState() {
    const today = getToday();
    const savedDay = localStorage.getItem("lastStudyDay");

    if (savedDay !== today) {
        checkNewDay();
        updateProgress(false);
    } else {
        displayStreak();
    }
}

loadTasks();
checkNewDay();
loadJournal();
loadPhrases();
loadResources();
loadSkillNotes();
updateProgress(false);
updateTimerDisplay();

setInterval(refreshDailyState, 60000);

document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
        refreshDailyState();
    }
});

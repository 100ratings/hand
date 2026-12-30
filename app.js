"use strict";

// Se quiser outro destino no final do truque, altere somente esta linha.
const REDIRECT_URL = "https://thumbs.dreamstime.com/b/woman-open-hand-french-manicure-isolated-white-background-51186691.jpg";
const ANIMATION_DURATION = 3000;
const EDGE_EXPERIMENT = new URLSearchParams(window.location.search).get("edge") === "1";

const screens = {
  1: document.getElementById("screen1"),
  2: document.getElementById("screen2"),
  3: document.getElementById("screen3")
};

const hand = document.getElementById("hand");
const card = document.getElementById("card");
const lockIndicator = document.getElementById("lockIndicator");
const selectionModal = document.getElementById("selectionModal");
const mainOptions = document.getElementById("mainOptions");
const selectedCardDisplay = document.getElementById("selectedCardDisplay");
const toast = document.getElementById("toast");

const state = {
  currentScreen: 1,
  locked: true,
  animating: false,
  cardVisible: false,
  waitingForRedirect: false,
  selectedValue: "",
  animationToken: 0
};

const cardMap = {};

for (const suit of ["s", "h", "c", "d"]) {
  for (const rank of [
    "a", "2", "3", "4", "5", "6", "7",
    "8", "9", "10", "j", "q", "k"
  ]) {
    cardMap[rank + suit] = `${rank}${suit}.png`;
  }
}

Object.assign(cardMap, {
  circle: "circle.png",
  plus: "plus.png",
  waves: "waves.png",
  square: "square.png",
  star: "star.png"
});


const espNames = {
  circle: "Círculo",
  plus: "Cruz",
  waves: "Ondas",
  square: "Quadrado",
  star: "Estrela"
};

const HAND_TRANSFORM = "translate(-50%, -50%)";
const CARD_SCALE_NORMAL = "translateX(-50%) scale(1)";
const CARD_SCALE_SMALL = "translateX(-50%) scale(0.8)";

let toastTimer = null;
let selectedRank = "";
let selectedSuit = "";

function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 3500);
}

function showScreen(number) {
  state.currentScreen = number;

  for (const [screenNumber, element] of Object.entries(screens)) {
    element.classList.toggle(
      "active",
      Number(screenNumber) === number
    );
  }

  if (EDGE_EXPERIMENT) {
    const active = number === 3;
    document.documentElement.classList.toggle("edge-experiment", active);
    if (active) {
      // Dá ao Safari conteúdo real acima da área visível, em vez de
      // tentar desenhar fora de um viewport bloqueado.
      const alignStage = () => {
        if (state.currentScreen === 3) window.scrollTo(0, screens[3].offsetTop);
      };
      alignStage();
      requestAnimationFrame(alignStage);
    } else {
      window.scrollTo(0, 0);
    }
  }

  if (number === 2) {
    const preload = new Image();
    preload.src = "assets/hand.png";
  }
}

function cancelAnimations() {
  for (const element of [hand, card]) {
    for (const animation of element.getAnimations()) {
      animation.cancel();
    }
  }
}

function resetAnimation() {
  state.animationToken += 1;
  state.animating = false;
  state.cardVisible = false;
  state.waitingForRedirect = false;

  cancelAnimations();

  hand.style.top = "85%";
  hand.style.transform = HAND_TRANSFORM;

  card.style.top = "-100%";
  card.style.opacity = "0";
  card.style.transform = CARD_SCALE_SMALL;
}

function selectItem(value, label) {
  if (!cardMap[value]) {
    showToast("Imagem não configurada: " + value);
    return;
  }

  resetAnimation();

  state.selectedValue = value;
  card.style.display = "block";
  card.src = "cards/" + cardMap[value];
  card.alt = label || value;

  closeSelection();
}

function handUpFrames() {
  return [
    {
      top: "85%",
      transform: HAND_TRANSFORM,
      offset: 0
    },
    {
      top: "3.2%",
      transform: HAND_TRANSFORM,
      offset: 0.5
    },
    {
      top: "3.5%",
      transform: HAND_TRANSFORM,
      offset: 0.51
    },
    {
      top: "5.5%",
      transform: HAND_TRANSFORM,
      offset: 0.55
    },
    {
      top: "85%",
      transform: HAND_TRANSFORM,
      offset: 1
    }
  ];
}

function handStillFrames() {
  return [
    {
      top: "85%",
      transform: HAND_TRANSFORM,
      offset: 0
    },
    {
      top: "85%",
      transform: HAND_TRANSFORM,
      offset: 1
    }
  ];
}

function cardFramesForCycle(cycle) {
  if (cycle === 1) {
    return [
      {
        opacity: 0,
        top: "-100%",
        transform: CARD_SCALE_SMALL,
        offset: 0
      },
      {
        opacity: 0,
        top: "-100%",
        transform: CARD_SCALE_SMALL,
        offset: 0.5
      },
      {
        opacity: 1,
        top: "-90%",
        transform: CARD_SCALE_NORMAL,
        offset: 0.51
      },
      {
        opacity: 1,
        top: "var(--card-rest-top)",
        transform: CARD_SCALE_NORMAL,
        offset: 1
      }
    ];
  }

  if (cycle === 2) {
    return [
      {
        opacity: 1,
        top: "var(--card-rest-top)",
        transform: CARD_SCALE_NORMAL,
        offset: 0
      },
      {
        opacity: 1,
        top: "-96.3%",
        transform: CARD_SCALE_NORMAL,
        offset: 0.5
      },
      {
        opacity: 0,
        top: "-98%",
        transform: "translateX(-50%) scale(0.9)",
        offset: 0.51
      },
      {
        opacity: 0,
        top: "-100%",
        transform: CARD_SCALE_SMALL,
        offset: 1
      }
    ];
  }

  if (cycle === 3) {
    return [
      {
        opacity: 1,
        top: "-100%",
        transform: CARD_SCALE_NORMAL,
        offset: 0
      },
      {
        opacity: 1,
        top: "var(--card-rest-top)",
        transform: CARD_SCALE_NORMAL,
        offset: 1
      }
    ];
  }

  return [
    {
      opacity: 1,
      top: "var(--card-rest-top)",
      transform: CARD_SCALE_NORMAL,
      offset: 0
    },
    {
      opacity: 1,
      top: "-98%",
      transform: CARD_SCALE_NORMAL,
      offset: 0.5
    },
    {
      opacity: 0,
      top: "-100%",
      transform: CARD_SCALE_SMALL,
      offset: 0.51
    },
    {
      opacity: 0,
      top: "-100%",
      transform: CARD_SCALE_SMALL,
      offset: 1
    }
  ];
}

function runCycle(cycle) {
  if (state.animating || state.waitingForRedirect) {
    return;
  }

  if (!state.selectedValue) {
    showToast(
      "Escolha primeiro uma carta ou um símbolo ESP na primeira tela."
    );
    return;
  }

  state.animating = true;

  const token = ++state.animationToken;

  const options = {
    duration: ANIMATION_DURATION,
    easing: "linear",
    fill: "forwards"
  };

  hand.animate(
    cycle === 3 || cycle === 4
      ? handStillFrames()
      : handUpFrames(),
    options
  );

  card.animate(cardFramesForCycle(cycle), options);

  setTimeout(() => {
    if (token !== state.animationToken) {
      return;
    }

    state.animating = false;

    if (cycle === 1 || cycle === 3) {
      state.cardVisible = true;
      state.waitingForRedirect = false;
    } else {
      state.cardVisible = false;
      state.waitingForRedirect = true;
    }
  }, ANIMATION_DURATION);
}

function redirectIfReady() {
  if (!state.waitingForRedirect) {
    return false;
  }

  try {
    sessionStorage.setItem("handTrickRedirect", REDIRECT_URL);
  } catch (error) {
    // O redirecionamento funciona mesmo se sessionStorage estiver bloqueado.
  }

  document.body.style.visibility = "hidden";
  window.location.replace(REDIRECT_URL);

  return true;
}

function handleHandTap() {
  if (state.animating) {
    return;
  }

  if (redirectIfReady()) {
    return;
  }

  if (state.locked) {
    return;
  }

  runCycle(state.cardVisible ? 2 : 1);
}

function handleOutsideTap() {
  if (state.animating) {
    return;
  }

  if (redirectIfReady()) {
    return;
  }

  if (state.locked) {
    return;
  }

  runCycle(state.cardVisible ? 4 : 3);
}

function toggleLock() {
  state.locked = !state.locked;

  lockIndicator.classList.toggle(
    "visible",
    !state.locked
  );

  if (!state.locked) {
    state.waitingForRedirect = false;
  }
}

/* Navegação entre as telas */

screens[1].addEventListener("click", event => {
  if (!event.target.closest("button")) {
    showScreen(2);
  }
});

screens[2].addEventListener("click", () => {
  showScreen(3);
});

hand.addEventListener("click", event => {
  event.stopPropagation();
  handleHandTap();
});

screens[3].addEventListener("click", event => {
  if (event.target.closest("button")) {
    return;
  }

  handleOutsideTap();
});

document
  .getElementById("lockHotspot")
  .addEventListener("click", event => {
    event.stopPropagation();
    toggleLock();
  });

/* Menu secreto */

function openSelection() {
  selectionModal.hidden = false;
  mainOptions.hidden = false;

  document
    .querySelectorAll(".selection-panel")
    .forEach(panel => {
      panel.hidden = true;
    });

  selectedRank = "";
  selectedSuit = "";
  selectedCardDisplay.textContent = "Nenhuma carta selecionada";
}

function closeSelection() {
  selectionModal.hidden = true;
}

document
  .getElementById("selectionHotspot")
  .addEventListener("click", event => {
    event.stopPropagation();
    openSelection();
  });

selectionModal.addEventListener("click", event => {
  if (event.target === selectionModal) {
    closeSelection();
  }
});

document
  .querySelectorAll("[data-open]")
  .forEach(button => {
    button.addEventListener("click", () => {
      mainOptions.hidden = true;

      document.getElementById(
        button.dataset.open
      ).hidden = false;
    });
  });

document
  .querySelectorAll(".back-button")
  .forEach(button => {
    button.addEventListener("click", () => {
      button.closest(".selection-panel").hidden = true;
      mainOptions.hidden = false;
    });
  });

const rankNames = {
  a: "Ás",
  j: "Valete",
  q: "Dama",
  k: "Rei"
};

const suitNames = {
  s: "espadas",
  h: "copas",
  c: "paus",
  d: "ouros"
};

function updateCardChoice() {
  if (!selectedRank || !selectedSuit) {
    return;
  }

  const value = selectedRank + selectedSuit;
  const rankLabel = rankNames[selectedRank] || selectedRank;
  const label = `${rankLabel} de ${suitNames[selectedSuit]}`;

  selectedCardDisplay.textContent = label;

  selectItem(value, label);
}

document
  .querySelectorAll("[data-rank]")
  .forEach(button => {
    button.addEventListener("click", () => {
      selectedRank = button.dataset.rank;

      selectedCardDisplay.textContent =
        `${selectedRank.toUpperCase()} : escolha o naipe`;

      updateCardChoice();
    });
  });

document
  .querySelectorAll("[data-suit]")
  .forEach(button => {
    button.addEventListener("click", () => {
      selectedSuit = button.dataset.suit;
      if (!selectedRank) {
        selectedCardDisplay.textContent = `Naipe: ${suitNames[selectedSuit]}. Escolha o valor`;
      }
      updateCardChoice();
    });
  });

document
  .querySelectorAll("[data-esp]")
  .forEach(button => {
    button.addEventListener("click", () => {
      const value = button.dataset.esp;
      selectItem(value, espNames[value]);
    });
  });


/* Avisos sobre imagens ausentes */

card.addEventListener("error", () => {
  showToast(
    "Não encontrei: cards/" + cardMap[state.selectedValue]
  );
});

document
  .getElementById("mainImage1")
  .addEventListener("error", () => {
    showToast("Arquivo ausente: assets/main-1.jpg");
  });

document
  .getElementById("mainImage2")
  .addEventListener("error", () => {
    showToast("Arquivo ausente: assets/main-2.jpg");
  });

hand.addEventListener("error", () => {
  showToast("Arquivo ausente: assets/hand.png");
});

/* Atalhos opcionais */

document.addEventListener("keydown", event => {
  if (!selectionModal.hidden && event.code === "Escape") {
    closeSelection();
    return;
  }

  if (
    event.code === "KeyM" &&
    state.currentScreen === 1
  ) {
    event.preventDefault();
    openSelection();
  }

  if (state.currentScreen !== 3) {
    return;
  }

  if (event.code === "KeyL") {
    event.preventDefault();
    toggleLock();
  }

  if (event.code === "KeyR") {
    event.preventDefault();
    resetAnimation();
  }

  if (event.code === "Space") {
    event.preventDefault();
    handleHandTap();
  }
});

/* Evita revelar a página ao usar o botão Voltar depois do redirecionamento */

window.addEventListener("pageshow", event => {
  let target = null;
  let navigationType = "";

  try {
    target = sessionStorage.getItem("handTrickRedirect");

    const navigation = performance.getEntriesByType(
      "navigation"
    )[0];

    navigationType = navigation ? navigation.type : "";
  } catch (error) {
    return;
  }

  if (!target) {
    return;
  }

  if (event.persisted || navigationType === "back_forward") {
    document.body.style.visibility = "hidden";
    window.location.replace(target);
  } else {
    try {
      sessionStorage.removeItem("handTrickRedirect");
    } catch (error) {
      // Nenhuma ação necessária.
    }
  }
});

showScreen(1);

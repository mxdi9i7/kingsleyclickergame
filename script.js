const state = {
  count: 0,
  perClick: 1,
  autoClicks: 0,
  generatorPower: 0,
  boostCps: 0,
  boostClickPower: 0,
  boostTimers: {
    cps: null,
    click: null,
  },
  statusOverrideUntil: 0,
  prices: {
    click: 25,
    auto: 50,
    generator: 250,
  },
};

const upgrades = {
  click: {
    label: "Power Glove",
    buy() {
      state.perClick += 1;
    },
    nextPrice(price) {
      return Math.ceil(price * 1.55);
    },
  },
  auto: {
    label: "Auto Tapper",
    buy() {
      state.autoClicks += 1;
    },
    nextPrice(price) {
      return Math.ceil(price * 1.65);
    },
  },
  generator: {
    label: "Neon Generator",
    buy() {
      state.generatorPower += 10;
    },
    nextPrice(price) {
      return Math.ceil(price * 1.8);
    },
  },
};

const thresholds = [
  { score: 0, className: "", message: "Reach 100 energy to unlock the first LED shift." },
  { score: 100, className: "led-blue", message: "Blue LED mode unlocked. Keep charging." },
  { score: 500, className: "led-purple", message: "Purple LED mode unlocked. The grid is waking up." },
  { score: 1500, className: "led-gold", message: "Gold LED mode unlocked. Your empire is glowing." },
  { score: 5000, className: "led-rainbow", message: "Rainbow overdrive unlocked. Maximum neon achieved." },
];

const countElement = document.querySelector("#count");
const perClickElement = document.querySelector("#per-click");
const perSecondElement = document.querySelector("#per-second");
const clickButton = document.querySelector("#click-button");
const popLayer = document.querySelector("#pop-layer");
const bonusLayer = document.querySelector("#bonus-layer");
const statusMessage = document.querySelector("#status-message");
const shopItems = document.querySelectorAll(".shop-item");

const formatNumber = (value) => Math.floor(value).toLocaleString();

const getPerSecond = () => state.autoClicks * state.perClick + state.generatorPower + state.boostCps;
const getClickPower = () => state.perClick + state.boostClickPower;

const bonusTypes = [
  {
    key: "cps",
    label: "CPS",
    className: "bonus-cps",
    ariaLabel: "Collect temporary energy per second boost",
    apply() {
      const boostAmount = Math.max(10, Math.ceil(getPerSecond() * 0.75));

      if (state.boostTimers.cps) {
        window.clearTimeout(state.boostTimers.cps);
      }

      state.boostCps = boostAmount;
      setStatus(`Cyan boost: +${formatNumber(boostAmount)} energy per second for 10 seconds.`, 10000);

      state.boostTimers.cps = window.setTimeout(() => {
        state.boostCps = 0;
        state.boostTimers.cps = null;
        setStatus("CPS boost ended. Watch for another cyan boost.", 2200);
        updateDisplay();
      }, 10000);
    },
  },
  {
    key: "click",
    label: "CLICK",
    className: "bonus-click",
    ariaLabel: "Collect temporary click power boost",
    apply() {
      const boostAmount = Math.max(3, Math.ceil(state.perClick * 1.5));

      if (state.boostTimers.click) {
        window.clearTimeout(state.boostTimers.click);
      }

      state.boostClickPower = boostAmount;
      setStatus(`Pink boost: +${formatNumber(boostAmount)} energy per click for 10 seconds.`, 10000);

      state.boostTimers.click = window.setTimeout(() => {
        state.boostClickPower = 0;
        state.boostTimers.click = null;
        setStatus("Click boost ended. Watch for another pink boost.", 2200);
        updateDisplay();
      }, 10000);
    },
  },
  {
    key: "instant",
    label: "GOLD",
    className: "bonus-instant",
    ariaLabel: "Collect instant energy bonus",
    apply() {
      const instantEnergy = Math.max(25, Math.ceil((getPerSecond() + getClickPower()) * 8));

      state.count += instantEnergy;
      setStatus(`Gold boost: +${formatNumber(instantEnergy)} instant energy.`, 2600);
    },
  },
];

function setStatus(message, duration = 0) {
  statusMessage.textContent = message;
  state.statusOverrideUntil = duration > 0 ? Date.now() + duration : 0;
}

function createNumberSlot(oldCharacter, newCharacter, shouldAnimate) {
  const slot = document.createElement("span");
  slot.className = shouldAnimate ? "number-slot is-rolling" : "number-slot";

  if (!shouldAnimate) {
    slot.textContent = newCharacter;
    return slot;
  }

  const stack = document.createElement("span");
  stack.className = "number-stack";

  const oldValue = document.createElement("span");
  oldValue.textContent = oldCharacter === " " ? "\u00a0" : oldCharacter;

  const newValue = document.createElement("span");
  newValue.textContent = newCharacter;

  stack.append(oldValue, newValue);
  slot.append(stack);

  return slot;
}

function renderRollingNumber(element, value) {
  const newValue = formatNumber(value);
  const oldValue = element.dataset.value ?? newValue;
  const maxLength = Math.max(oldValue.length, newValue.length);
  const paddedOldValue = oldValue.padStart(maxLength, " ");
  const paddedNewValue = newValue.padStart(maxLength, " ");
  const fragment = document.createDocumentFragment();

  element.textContent = "";
  element.classList.add("rolling-number");
  element.dataset.value = newValue;
  element.setAttribute("aria-label", newValue);

  [...paddedNewValue].forEach((character, index) => {
    const previousCharacter = paddedOldValue[index];
    const shouldAnimate = previousCharacter !== character;

    if (character !== " ") {
      fragment.append(createNumberSlot(previousCharacter, character, shouldAnimate));
    }
  });

  element.append(fragment);
}

function updateDisplay() {
  renderRollingNumber(countElement, state.count);
  perClickElement.textContent = formatNumber(getClickPower());
  perSecondElement.textContent = formatNumber(getPerSecond());

  Object.keys(state.prices).forEach((key) => {
    document.querySelector(`#${key}-price`).textContent = formatNumber(state.prices[key]);
  });

  shopItems.forEach((item) => {
    const upgrade = item.dataset.upgrade;
    item.disabled = state.count < state.prices[upgrade];
  });

  updateLedTheme();
}

function updateLedTheme() {
  const activeThreshold = thresholds
    .filter((threshold) => state.count >= threshold.score)
    .at(-1);

  document.body.classList.remove("led-blue", "led-purple", "led-gold", "led-rainbow");

  if (activeThreshold.className) {
    document.body.classList.add(activeThreshold.className);
  }

  if (Date.now() >= state.statusOverrideUntil) {
    statusMessage.textContent = activeThreshold.message;
    state.statusOverrideUntil = 0;
  }
}

function addEnergy(amount) {
  state.count += amount;
  updateDisplay();
}

function createClickAnimation(event, amount) {
  const zoneRect = popLayer.getBoundingClientRect();
  const x = `${event.clientX - zoneRect.left}px`;
  const y = `${event.clientY - zoneRect.top}px`;

  const pop = document.createElement("span");
  pop.className = "click-pop";
  pop.textContent = `+${formatNumber(amount)}`;
  pop.style.setProperty("--x", x);
  pop.style.setProperty("--y", y);

  const ring = document.createElement("span");
  ring.className = "ring-pop";
  ring.style.setProperty("--x", x);
  ring.style.setProperty("--y", y);

  popLayer.append(pop, ring);

  window.setTimeout(() => {
    pop.remove();
    ring.remove();
  }, 850);
}

function pulseButton() {
  clickButton.classList.add("is-clicking");
  window.setTimeout(() => clickButton.classList.remove("is-clicking"), 120);
}

function activateBonus(button, bonusType) {
  bonusType.apply();
  button.classList.add("is-collected");
  updateDisplay();

  window.setTimeout(() => button.remove(), 240);
}

function spawnBonusButton() {
  const bonusButton = document.createElement("button");
  const bonusType = bonusTypes[Math.floor(Math.random() * bonusTypes.length)];
  const leftPosition = 8 + Math.random() * 84;
  const duration = 7000 + Math.random() * 2500;

  bonusButton.type = "button";
  bonusButton.className = `bonus-button ${bonusType.className}`;
  bonusButton.textContent = bonusType.label;
  bonusButton.style.left = `${leftPosition}vw`;
  bonusButton.style.animationDuration = `${duration}ms`;
  bonusButton.setAttribute("aria-label", bonusType.ariaLabel);

  bonusButton.addEventListener("click", () => activateBonus(bonusButton, bonusType), { once: true });
  bonusButton.addEventListener("animationend", () => bonusButton.remove(), { once: true });

  bonusLayer.append(bonusButton);
}

function scheduleBonusButton() {
  const delay = 11000 + Math.random() * 7000;

  window.setTimeout(() => {
    spawnBonusButton();
    scheduleBonusButton();
  }, delay);
}

clickButton.addEventListener("click", (event) => {
  const clickPower = getClickPower();

  addEnergy(clickPower);
  createClickAnimation(event, clickPower);
  pulseButton();
});

shopItems.forEach((item) => {
  item.addEventListener("click", () => {
    const upgradeKey = item.dataset.upgrade;
    const upgrade = upgrades[upgradeKey];
    const price = state.prices[upgradeKey];

    if (state.count < price) {
      setStatus(`You need ${formatNumber(price - state.count)} more energy for ${upgrade.label}.`, 1800);
      return;
    }

    state.count -= price;
    upgrade.buy();
    state.prices[upgradeKey] = upgrade.nextPrice(price);
    setStatus(`${upgrade.label} upgraded.`, 1800);
    updateDisplay();
  });
});

window.setInterval(() => {
  const passiveEnergy = getPerSecond();

  if (passiveEnergy > 0) {
    addEnergy(passiveEnergy);
  }
}, 1000);

updateDisplay();
scheduleBonusButton();

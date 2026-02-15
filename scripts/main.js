/**
 * Combat Tracker Enhanced
 * Provides group initiative rolling for NPCs and inline initiative editing
 */

const MODULE_ID = "combat-tracker-enhanced";

Hooks.once("init", () => {
  console.log(`${MODULE_ID} | Initializing Combat Tracker Enhanced`);

  // Register module settings
  game.settings.register(MODULE_ID, "groupInitiative", {
    name: "Group NPC Initiative",
    hint: "When rolling initiative for NPCs, creatures of the same type will share the same initiative roll.",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });

  game.settings.register(MODULE_ID, "inlineInitiative", {
    name: "Inline Initiative Input",
    hint: "Replace initiative roll buttons with editable input fields for quick manual entry.",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });
});

Hooks.once("ready", () => {
  console.log(`${MODULE_ID} | Combat Tracker Enhanced is ready`);

  // Get the actual Combat class used by the system (e.g., Combat5e for dnd5e)
  const CombatClass = CONFIG.Combat.documentClass;

  // Wrap the Combat.rollNPC method to implement group initiative
  const originalRollNPC = CombatClass.prototype.rollNPC;

  CombatClass.prototype.rollNPC = async function (options = {}) {
    const groupInitiative = game.settings.get(MODULE_ID, "groupInitiative");

    if (!groupInitiative) {
      // Use default behavior if setting is disabled
      return originalRollNPC.call(this, options);
    }

    // Get all NPC combatants that haven't rolled initiative yet
    const npcs = this.combatants.filter(c => {
      if (c.isNPC && (c.initiative === null)) return true;
      return false;
    });

    if (npcs.length === 0) return this;

    // Group NPCs by their actor ID (same creature type = same group)
    const groups = new Map();
    for (const npc of npcs) {
      const actorId = npc.actor?.id ?? npc.id;
      if (!groups.has(actorId)) {
        groups.set(actorId, []);
      }
      groups.get(actorId).push(npc);
    }

    console.log(`${MODULE_ID} | Rolling group initiative for ${groups.size} NPC group(s)`);

    // Roll initiative once per group and apply to all members
    const updates = [];
    for (const [actorId, combatants] of groups) {
      // Roll initiative for the first combatant in the group
      const leader = combatants[0];
      const roll = leader.getInitiativeRoll();
      await roll.evaluate();

      // Apply the same roll to all combatants in the group
      for (const combatant of combatants) {
        updates.push({
          _id: combatant.id,
          initiative: roll.total
        });
      }

      // Display a single roll message for the group
      const chatData = {
        speaker: ChatMessage.getSpeaker({ actor: leader.actor }),
        flavor: combatants.length > 1
          ? `${leader.name} and ${combatants.length - 1} other(s) roll for Initiative!`
          : `${leader.name} rolls for Initiative!`,
        flags: { "core.initiativeRoll": true }
      };
      await roll.toMessage(chatData);
    }

    // Update all combatants with their initiative values
    await this.updateEmbeddedDocuments("Combatant", updates);

    return this;
  };
});

/**
 * Hook into Combat Tracker rendering to add inline initiative inputs
 * Uses native DOM methods for compatibility with Foundry v12+
 */
Hooks.on("renderCombatTracker", (app, html, data) => {
  const inlineInitiative = game.settings.get(MODULE_ID, "inlineInitiative");
  if (!inlineInitiative) return;

  // Only GMs can edit initiative
  if (!game.user.isGM) return;

  const combat = app.viewed;
  if (!combat) return;

  // Handle both jQuery (v11) and native element (v12+)
  const element = html instanceof HTMLElement ? html : html[0];
  if (!element) return;

  // Find all combatant entries
  const combatantElements = element.querySelectorAll(".combatant");

  combatantElements.forEach((combatantEl) => {
    const combatantId = combatantEl.dataset.combatantId;
    const combatant = combat.combatants.get(combatantId);

    if (!combatant) return;

    // Find the initiative element (could be a roll button or displayed value)
    const initiativeArea = combatantEl.querySelector(".token-initiative");

    if (!initiativeArea) return;

    // Get current initiative value
    const currentInit = combatant.initiative;
    const displayValue = currentInit !== null ? currentInit : "";

    // Replace with an editable input field
    initiativeArea.innerHTML = "";
    const input = document.createElement("input");
    input.type = "text";
    input.className = "cte-initiative-input";
    input.value = displayValue;
    input.placeholder = "--";
    input.dataset.combatantId = combatantId;
    input.title = "Enter initiative value";

    initiativeArea.appendChild(input);

    // Handle input changes
    input.addEventListener("change", async (event) => {
      const newValue = event.target.value.trim();
      let initiative = null;

      if (newValue !== "") {
        // Parse as number, supporting decimal values
        initiative = parseFloat(newValue);
        if (isNaN(initiative)) {
          ui.notifications.warn("Initiative must be a number");
          event.target.value = displayValue;
          return;
        }
      }

      // Update the combatant's initiative
      await combatant.update({ initiative: initiative });
    });

    // Select all text on focus for easy replacement
    input.addEventListener("focus", (event) => {
      event.target.select();
    });

    // Handle Enter key to move to next input
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        event.target.blur();

        // Find and focus the next initiative input
        const allInputs = Array.from(element.querySelectorAll(".cte-initiative-input"));
        const currentIndex = allInputs.indexOf(event.target);
        const nextInput = allInputs[currentIndex + 1];
        if (nextInput) {
          nextInput.focus();
        }
      } else if (event.key === "Tab") {
        // Tab navigation already works naturally, but ensure we stay in initiative inputs
        event.preventDefault();
        const allInputs = Array.from(element.querySelectorAll(".cte-initiative-input"));
        const currentIndex = allInputs.indexOf(event.target);
        const nextIndex = event.shiftKey ? currentIndex - 1 : currentIndex + 1;
        const nextInput = allInputs[nextIndex];
        if (nextInput) {
          nextInput.focus();
        }
      }
    });
  });
});

# Combat Tracker Enhanced

A Foundry VTT module that enhances the combat tracker with quality-of-life improvements for in-person play and streamlined initiative management.

## Features

### Group Initiative for NPCs
When you click "Roll NPCs", creatures of the same type (same actor) are grouped together and share a single initiative roll. This speeds up combat setup and keeps identical monsters acting together.

- A single chat message announces the group roll (e.g., "Goblin and 3 other(s) roll for Initiative!")
- Can be toggled on/off in module settings

### Inline Initiative Input
Replaces the initiative roll buttons with editable input fields directly on the combat tracker. Perfect for in-person games where players roll physical dice.

- Click any combatant's initiative field and type the value
- Press **Enter** to confirm and move to the next combatant
- Press **Tab** / **Shift+Tab** to navigate between fields
- Supports decimal values for tie-breakers (e.g., 15.5)
- Can be toggled on/off in module settings

## Installation

### Manual Installation
1. Download or clone this repository
2. Copy the `combat-tracker-enhanced` folder to your Foundry VTT `Data/modules/` directory
3. Restart Foundry VTT
4. Enable the module in your world's Module Management

### Manifest URL
```
https://github.com/clev0097/combatTrackerEnhanced/releases/latest/download/module.json
```

## Configuration

Go to **Game Settings > Module Settings** to configure:

| Setting | Default | Description |
|---------|---------|-------------|
| Group NPC Initiative | Enabled | Roll initiative once per creature type when using "Roll NPCs" |
| Inline Initiative Input | Enabled | Show editable input fields instead of roll buttons |

## Compatibility

- **Foundry VTT**: v11 - v12
- **Game Systems**: System-agnostic (works with any game system)

## License

MIT License

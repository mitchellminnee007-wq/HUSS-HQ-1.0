// Quantities from the user-supplied HUSS Logistics Templates v1.0 (25 November 2026).
module.exports = [
  {
    "id": "stckpl-basic-standard",
    "name": "STCKPL - BASIC - STANDARD",
    "version": "1.0",
    "type": "transport",
    "transport": "300 regular crates + 7 vehicle crates = 5 shipping containers + 7 vehicle crate slots = 12 transport slots (1 large train).",
    "lines": [
      {
        "label": "Hauler",
        "item": "R-1 Hauler",
        "unit": "shippable_crates",
        "quantity": 2,
        "group": "Vehicles"
      },
      {
        "label": "Atlas",
        "item": "R-5 “Atlas” Hauler",
        "unit": "shippable_crates",
        "quantity": 2,
        "group": "Vehicles"
      },
      {
        "label": "Stolon Tanker",
        "item": "RR-3 “Stolon” Tanker",
        "unit": "shippable_crates",
        "quantity": 1,
        "group": "Vehicles"
      },
      {
        "label": "Flatbed",
        "item": "BMS - Packmule Flatbed",
        "unit": "shippable_crates",
        "quantity": 2,
        "group": "Vehicles"
      },
      {
        "label": "12.7mm",
        "item": "12.7mm",
        "unit": "crates",
        "quantity": 15,
        "group": "Ammo"
      },
      {
        "label": "9mm",
        "item": "9mm",
        "unit": "crates",
        "quantity": 15,
        "group": "Ammo"
      },
      {
        "label": "7.62mm",
        "item": "7.62mm",
        "unit": "crates",
        "quantity": 45,
        "group": "Ammo"
      },
      {
        "label": "Argenti",
        "item": "Argenti r.II Rifle",
        "unit": "crates",
        "quantity": 45,
        "group": "Weapons"
      },
      {
        "label": "Fuscina",
        "item": "Fuscina pi.I",
        "unit": "crates",
        "quantity": 15,
        "group": "Weapons"
      },
      {
        "label": "Lionclaw",
        "item": "“Lionclaw” mc.VIII",
        "unit": "crates",
        "quantity": 15,
        "group": "Weapons"
      },
      {
        "label": "Sticky",
        "item": "Anti-Tank Sticky Bomb",
        "unit": "crates",
        "quantity": 15,
        "group": "Weapons"
      },
      {
        "label": "Mammon",
        "item": "Mammon 91-b",
        "unit": "crates",
        "quantity": 15,
        "group": "Weapons"
      },
      {
        "label": "Bmats",
        "item": "Basic Materials",
        "unit": "crates",
        "quantity": 120,
        "group": "Resources"
      }
    ]
  },
  {
    "id": "stckpl-basic-full",
    "name": "STCKPL - BASIC - FULL",
    "version": "1.0",
    "type": "transport",
    "transport": "900 regular crates + 33 vehicle crates = 15 shipping containers + 33 vehicle crate slots = 48 transport slots (4 large trains).",
    "lines": [
      {
        "label": "Hauler",
        "item": "R-1 Hauler",
        "unit": "shippable_crates",
        "quantity": 10,
        "group": "Vehicles"
      },
      {
        "label": "Atlas",
        "item": "R-5 “Atlas” Hauler",
        "unit": "shippable_crates",
        "quantity": 10,
        "group": "Vehicles"
      },
      {
        "label": "Stolon Tanker",
        "item": "RR-3 “Stolon” Tanker",
        "unit": "shippable_crates",
        "quantity": 5,
        "group": "Vehicles"
      },
      {
        "label": "Flatbed",
        "item": "BMS - Packmule Flatbed",
        "unit": "shippable_crates",
        "quantity": 8,
        "group": "Vehicles"
      },
      {
        "label": "12.7mm",
        "item": "12.7mm",
        "unit": "crates",
        "quantity": 60,
        "group": "Ammo"
      },
      {
        "label": "9mm",
        "item": "9mm",
        "unit": "crates",
        "quantity": 60,
        "group": "Ammo"
      },
      {
        "label": "7.62mm",
        "item": "7.62mm",
        "unit": "crates",
        "quantity": 60,
        "group": "Ammo"
      },
      {
        "label": "Argenti",
        "item": "Argenti r.II Rifle",
        "unit": "crates",
        "quantity": 60,
        "group": "Weapons"
      },
      {
        "label": "Fuscina",
        "item": "Fuscina pi.I",
        "unit": "crates",
        "quantity": 60,
        "group": "Weapons"
      },
      {
        "label": "Lionclaw",
        "item": "“Lionclaw” mc.VIII",
        "unit": "crates",
        "quantity": 60,
        "group": "Weapons"
      },
      {
        "label": "Sticky",
        "item": "Anti-Tank Sticky Bomb",
        "unit": "crates",
        "quantity": 45,
        "group": "Weapons"
      },
      {
        "label": "Mammon",
        "item": "Mammon 91-b",
        "unit": "crates",
        "quantity": 45,
        "group": "Weapons"
      },
      {
        "label": "Bmats",
        "item": "Basic Materials",
        "unit": "crates",
        "quantity": 300,
        "group": "Resources"
      },
      {
        "label": "Emats",
        "item": "Explosive Materials",
        "unit": "crates",
        "quantity": 150,
        "group": "Resources"
      }
    ]
  },
  {
    "id": "bb-basic-standard",
    "name": "BB - BASIC - STANDARD",
    "version": "1.0",
    "type": "frontline_supply",
    "transport": "1 shipping container or 4 R-1 Hauler loads.",
    "lines": [
      {
        "label": "Bmats",
        "item": "Basic Materials",
        "unit": "crates",
        "quantity": 15,
        "group": "Resources",
        "individuals": 1500
      },
      {
        "label": "Soldier Supplies",
        "item": "Soldier Supplies",
        "unit": "crates",
        "quantity": 15,
        "group": "Supplies",
        "individuals": 150
      },
      {
        "label": "7.62mm",
        "item": "7.62mm",
        "unit": "crates",
        "quantity": 6,
        "group": "Ammo",
        "individuals": 240
      },
      {
        "label": "9mm",
        "item": "9mm",
        "unit": "crates",
        "quantity": 3,
        "group": "Ammo",
        "individuals": 120
      },
      {
        "label": "Argenti",
        "item": "Argenti r.II Rifle",
        "unit": "crates",
        "quantity": 4,
        "group": "Weapons",
        "individuals": 80
      },
      {
        "label": "Lionclaw",
        "item": "“Lionclaw” mc.VIII",
        "unit": "crates",
        "quantity": 2,
        "group": "Weapons",
        "individuals": 40
      },
      {
        "label": "Sticky",
        "item": "Anti-Tank Sticky Bomb",
        "unit": "crates",
        "quantity": 3,
        "group": "Weapons",
        "individuals": 30
      },
      {
        "label": "Mammon",
        "item": "Mammon 91-b",
        "unit": "crates",
        "quantity": 3,
        "group": "Weapons",
        "individuals": 60
      },
      {
        "label": "Bandages",
        "item": "Bandages",
        "unit": "crates",
        "quantity": 2,
        "group": "Medical",
        "individuals": 100
      },
      {
        "label": "Blood Plasma",
        "item": "Blood Plasma",
        "unit": "crates",
        "quantity": 1,
        "group": "Medical",
        "individuals": 50
      },
      {
        "label": "First Aid Kit",
        "item": "First Aid Kit",
        "unit": "crates",
        "quantity": 1,
        "group": "Medical",
        "individuals": 10
      },
      {
        "label": "Trauma Kit",
        "item": "Trauma Kit",
        "unit": "crates",
        "quantity": 1,
        "group": "Medical",
        "individuals": 10
      },
      {
        "label": "Shovel",
        "item": "Shovel",
        "unit": "crates",
        "quantity": 2,
        "group": "Utility",
        "individuals": 20
      },
      {
        "label": "Radio",
        "item": "Radio",
        "unit": "crates",
        "quantity": 1,
        "group": "Utility",
        "individuals": 5
      },
      {
        "label": "Binoculars",
        "item": "Binoculars",
        "unit": "crates",
        "quantity": 1,
        "group": "Utility",
        "individuals": 5
      }
    ]
  },
  {
    "id": "bb-basic-full",
    "name": "BB - BASIC - FULL",
    "version": "1.0",
    "type": "frontline_supply",
    "transport": "3 shipping containers or 12 R-1 Hauler loads.",
    "lines": [
      {
        "label": "Bmats",
        "item": "Basic Materials",
        "unit": "crates",
        "quantity": 45,
        "group": "Resources",
        "individuals": 4500
      },
      {
        "label": "Soldier Supplies",
        "item": "Soldier Supplies",
        "unit": "crates",
        "quantity": 45,
        "group": "Supplies",
        "individuals": 450
      },
      {
        "label": "7.62mm",
        "item": "7.62mm",
        "unit": "crates",
        "quantity": 18,
        "group": "Ammo",
        "individuals": 720
      },
      {
        "label": "9mm",
        "item": "9mm",
        "unit": "crates",
        "quantity": 9,
        "group": "Ammo",
        "individuals": 360
      },
      {
        "label": "Argenti",
        "item": "Argenti r.II Rifle",
        "unit": "crates",
        "quantity": 12,
        "group": "Weapons",
        "individuals": 240
      },
      {
        "label": "Lionclaw",
        "item": "“Lionclaw” mc.VIII",
        "unit": "crates",
        "quantity": 6,
        "group": "Weapons",
        "individuals": 120
      },
      {
        "label": "Sticky",
        "item": "Anti-Tank Sticky Bomb",
        "unit": "crates",
        "quantity": 9,
        "group": "Weapons",
        "individuals": 90
      },
      {
        "label": "Mammon",
        "item": "Mammon 91-b",
        "unit": "crates",
        "quantity": 9,
        "group": "Weapons",
        "individuals": 180
      },
      {
        "label": "Bandages",
        "item": "Bandages",
        "unit": "crates",
        "quantity": 6,
        "group": "Medical",
        "individuals": 300
      },
      {
        "label": "Blood Plasma",
        "item": "Blood Plasma",
        "unit": "crates",
        "quantity": 3,
        "group": "Medical",
        "individuals": 150
      },
      {
        "label": "First Aid Kit",
        "item": "First Aid Kit",
        "unit": "crates",
        "quantity": 3,
        "group": "Medical",
        "individuals": 30
      },
      {
        "label": "Trauma Kit",
        "item": "Trauma Kit",
        "unit": "crates",
        "quantity": 3,
        "group": "Medical",
        "individuals": 30
      },
      {
        "label": "Shovel",
        "item": "Shovel",
        "unit": "crates",
        "quantity": 6,
        "group": "Utility",
        "individuals": 60
      },
      {
        "label": "Radio",
        "item": "Radio",
        "unit": "crates",
        "quantity": 3,
        "group": "Utility",
        "individuals": 15
      },
      {
        "label": "Binoculars",
        "item": "Binoculars",
        "unit": "crates",
        "quantity": 3,
        "group": "Utility",
        "individuals": 15
      }
    ]
  }
];

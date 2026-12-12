(() => {
  // 权重是工程量的相对估算。干区按约80㎡排布，湿区权重同时考虑贴砖墙面。
  const dryFloor = { living: 21, dining: 10, entry: 3, parents: 9, child: 9, study: 10, master: 14, closet: 4 };
  const wetFloor = { kitchen: 8, laundry: 4, ensuite: 4, guestbath: 4, masterbath: 5 };
  const allAreas = { ...dryFloor, ...wetFloor };
  const wetTileArea = { kitchen: 25, laundry: 10, ensuite: 18, guestbath: 18, masterbath: 23 };
  const paintedSurfaces = { living: 42, dining: 33, entry: 18, parents: 28, child: 30, study: 26, master: 30, closet: 18 };
  const bedrooms = { master: 1, parents: 1, child: 1 };
  const bathrooms = { masterbath: 1, ensuite: 1, guestbath: 1 };
  const headboards = { master: 7, parents: 6, child: 4 };
  const windows = { living: 2, parents: 1, child: 1, study: 1, master: 1 };
  const curtains = { living: 6, study: 3, parents: 3, child: 3, master: 4 };
  const heatingAndCooling = { living: 21, dining: 10, study: 10, master: 14, child: 9, parents: 9 };
  const plumbing = { kitchen: 3, laundry: 3, ensuite: 4, guestbath: 4, masterbath: 5 };
  const electricalLoad = { living: 6, dining: 3, entry: 1, kitchen: 9, laundry: 5, parents: 3, ensuite: 3, guestbath: 3, child: 3, study: 5, master: 4, closet: 2, masterbath: 3 };

  window.ROOM_WEIGHTS = {
    "lobby-back-cab": { lobby: 1 },
    "master-dresser": {master: 1},
    inspection: allAreas,
    design: allAreas,
    supervision: allAreas,
    "site-fees": allAreas,
    protection: allAreas,
    "site-management": allAreas,

    "selective-demo": { study: 5, living: 3, entry: 1, kitchen: 1, laundry: 1 },
    partition: { study: 3, kitchen: 1, laundry: 1, masterbath: 2, guestbath: 2, ensuite: 2 },
    debris: allAreas,
    patch: { study: 3, living: 3, entry: 1, kitchen: 1, laundry: 1, guestbath: 1, ensuite: 1, masterbath: 1 },

    electrical: electricalLoad,
    "water-supply": plumbing,
    drainage: plumbing,
    network: { study: 2, living: 1, master: 1, parents: 1, child: 1 },
    outlets: { living: 12, dining: 5, entry: 3, kitchen: 13, laundry: 5, parents: 5, ensuite: 2, guestbath: 2, child: 5, study: 10, master: 7, closet: 2, masterbath: 4 },
    distribution: electricalLoad,

    waterproof: { masterbath: 20, ensuite: 17, guestbath: 17, laundry: 8, kitchen: 8 },
    screed: allAreas,
    "wet-tiles": wetTileArea,
    "wet-tile-install": wetTileArea,
    grout: wetTileArea,
    stone: { masterbath: 3, ensuite: 2, guestbath: 2, kitchen: 1, laundry: 1, living: 2, parents: 1, child: 1, study: 1, master: 1 },

    "dry-tiles": dryFloor,
    "dry-tile-install": dryFloor,
    "dry-grout": dryFloor,
    skirting: { living: 13, dining: 8, entry: 4, parents: 12, child: 12, study: 9, master: 17, closet: 10 },
    "wall-base": paintedSurfaces,
    "wall-paint": paintedSurfaces,
    "shared-wall": { living: 1 },
    "curved-wall": { living: 2, study: 1, entry: 1 },
    "bed-wall": headboards,
    "ceiling-dry": { living: 9, dining: 5, entry: 4, study: 2, parents: 1, child: 1, master: 3 },
    "ceiling-wet": wetFloor,

    "room-doors": bedrooms,
    "wet-doors": { kitchen: 4, masterbath: 2, guestbath: 2, ensuite: 2 },
    "entry-lock": { entry: 1 },
    screens: windows,
    windows: { ...windows, kitchen: 1, masterbath: 1 },

    "kitchen-cab": { kitchen: 1 },
    worktop: { kitchen: 1 },
    "island-base": { dining: 1 },
    "island-top": { dining: 1 },
    "master-cab": { closet: 7, master: 3 },
    "family-cab": { parents: 5, child: 5 },
    "hall-cab": { entry: 4, dining: 3 },
    "gaming-cab": { study: 1 },
    "utility-cab": { laundry: 1 },
    "cab-upgrades": { kitchen: 3, dining: 2, closet: 2, laundry: 1, study: 1, master: 1, parents: 1, child: 1, entry: 1 },

    "ac-unit": heatingAndCooling,
    "ac-install": heatingAndCooling,
    heater: { masterbath: 3, ensuite: 3, guestbath: 3, kitchen: 2, laundry: 1 },
    "gas-connection": { kitchen: 1 },
    "water-filter": { kitchen: 8, laundry: 1, ensuite: 1, guestbath: 1, masterbath: 1 },
    "fresh-air": heatingAndCooling,

    toilets: { masterbath: 2, ensuite: 1, guestbath: 1 },
    vanities: { masterbath: 3, ensuite: 2, guestbath: 2 },
    showers: bathrooms,
    "shower-glass": { masterbath: 5, ensuite: 4, guestbath: 4 },
    "bath-hardware": { masterbath: 3, ensuite: 3, guestbath: 3, laundry: 1 },
    "bath-vent": bathrooms,
    "kitchen-sink": { kitchen: 1 },

    "general-lights": { living: 6, dining: 3, study: 2, entry: 2, kitchen: 2, laundry: 1, master: 3, child: 2, parents: 2, closet: 1, masterbath: 1, guestbath: 1, ensuite: 1 },
    "linear-lights": { living: 3, entry: 1, dining: 2, kitchen: 3, study: 2, closet: 1, laundry: 1 },
    "headboard-light": headboards,
    "accent-lights": { master: 2, parents: 2, child: 1 },
    "night-lights": { living: 4, entry: 1, parents: 1, ensuite: 1, guestbath: 1, masterbath: 1 },

    sofa: { living: 1 },
    "side-table": { living: 1 },
    table: { dining: 1 },
    "bed-main": { master: 1 },
    "bed-parents": { parents: 1 },
    "bed-kid": { child: 1 },
    mattresses: { master: 3, parents: 2.5, child: 1.8 },
    desk: { child: 1 },
    "desk-chairs": { study: 2, child: 1 },

    curtains,
    tracks: { living: 7, study: 1, parents: 1, child: 1, master: 2 },
    rugs: { living: 10, entry: 2, ensuite: 1, guestbath: 1, masterbath: 1 },
    linen: { master: 4, child: 3, parents: 3, living: 1 },
    decor: { living: 3, dining: 2, entry: 1, master: 1 },
    "artificial-plants": { living: 1 },

    fridge: { kitchen: 1 },
    "hood-hob": { kitchen: 1 },
    dishwasher: { kitchen: 1 },
    oven: { kitchen: 1 },
    laundry: { laundry: 1 },
    projector: { living: 1 },
    screen: { living: 1 },
    sound: { living: 1 },
    "av-install": { living: 1 },
    fireplace: { living: 1 },
    cleaner: { laundry: 1 },
    "small-appliances": { kitchen: 4, masterbath: 1 },

    "deep-clean": allAreas,
    "air-test": { living: 1, master: 1, child: 1, parents: 1 },
    move: allAreas,
    "starter-kit": { kitchen: 4, laundry: 4, guestbath: 1, ensuite: 1, masterbath: 1, entry: 1 },
    reserve: allAreas
  };
})();

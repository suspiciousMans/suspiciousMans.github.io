// What Sofy Dragons does, as of 0.16.7. Icon ids are in sofy-items.json.
export const VERSION = "0.16.7";

export const TIERS = [
    ["common", "Common", "#ffffff"], ["uncommon", "Uncommon", "#55ff55"], ["rare", "Rare", "#7a8cff"],
    ["epic", "Epic", "#d86bff"], ["legendary", "Legendary", "#ffb21a"], ["mythic", "Super rare", "#ff5a5a"],
];

export const CHAPTERS = [
    {
        id: "raise", name: "Raise", icon: "egg_dawn", wall: "grass", intro: "Every dragon starts as an egg, and every egg wants something different.",
        items: [
            ["incubator_straw", "Find an egg", "In roosts, abandoned nests, rare chests, or dropped by a wild mother. Each kind only hatches in its own kind of place."],
            ["incubator_side_lit", "Dragon Incubator", "One block that builds its own pen. It hatches any egg, and hatchlings inside grow three times faster."],
            ["scales_sovereign", "They change as they grow", "Horns, frills, crystals and antlers grow in over eight stages, and get bigger on purer blood."],
            ["dragon_treat", "Bond and mood", "Feed it, praise it, ride it and spend time with it. A closer bond makes it stronger and unlocks its powers."],
            ["heart_soul", "Ten personalities", "Lazy, proud, playful, jealous, brave, gentle, curious, greedy, loyal or grumpy. It changes how a dragon acts and fights."],
            ["dragon_whistle", "Nine tricks", "Come, stay, follow, bow, dance, roar, fetch, attack and fly. A treat right after a try teaches more."],
            ["dragon_journal", "Dragon Journal", "A page for every dragon you own: mood, bond, blood, family tree and records."],
        ],
    },
    {
        id: "home", name: "At home", icon: "dragon_whistle", wall: "planks", intro: "Dragons don't just stand around. They sleep, play, work and hoard.",
        items: [
            ["dragon_whistle", "A team of six", "Pick up to six dragons and see their health and mood on screen while you hold the whistle."],
            ["ingot_solar", "Seven jobs", "A dragon at a job post can smelt, keep Create's burners lit, garden, mend gear, guard, collect items or forage."],
            ["incubator_straw", "Beds, troughs and perches", "They eat from the trough when hungry, go to their nest at dusk and hop up on perches."],
            ["raid_gold", "Hoards", "Every kind collects its own sort of treasure and carries it home. A bigger hoard makes a stronger dragon, and you can take it back any time."],
            ["egg_sakura", "They get along, mostly", "Dragons play-fight, groom each other, sunbathe, stretch, and curl up beside their mates at night."],
            ["dragon_soul_gem", "Bring back the fallen", "A dragon that dies leaves its soul. Put the gem on a memorial and hold a ceremony at night to get it back."],
        ],
    },
    {
        id: "breed", name: "Breed", icon: "blood_blood", wall: "nether", intro: "Blood matters. Raise a line for long enough and it ends in a god.",
        items: [
            ["blood_blood", "Bloodlines", "Each dragon has a purity, parents and a family name. Purer blood means markings, golden scale edges and longer horns."],
            ["plate_infernal", "18 inherited traits", "Titan, Swiftwing, Fanged, Stormcaller and more. Each one shows on its body and brings its own signature move."],
            ["egg_missing", "Mutations", "Albino, melanistic, glowing, or, very rarely, two-headed."],
            ["egg_prismatic", "Hybrids and fusions", "Two kinds can lay an egg with both elements. Two near-perfect lines can make a fusion: one parent's head, the other's body."],
            ["realm_divine_shard", "Divine, Elder and God", "The purest dragons glow with runes, bring their own weather and grow past the normal limit."],
            ["awakening_altar_top_lit", "The awakening", "Build an altar, lay down parts of Divine dragons and raise your own dragon's Divinity."],
            ["show_stand_front", "Dragon shows", "Enter the Village Fair, the Royal Show or the Grand Show in five classes, and take home trophies."],
        ],
    },
    {
        id: "ride", name: "Ride", icon: "dragonrider_saddle", wall: "stone", intro: "Flying feels like flying: throttle, momentum, dives and stalls.",
        items: [
            ["dragonrider_saddle", "Saddles and banners", "The cloth takes the color of your dragon, and the trim shows the rank of its blood."],
            ["heart_storm", "Two powers per kind", "Every kind gives its rider two abilities of its own, plus a signature move from its blood."],
            ["sword_gale", "Moves in the air", "Barrel roll through arrows, backflip, burst forward, or fold the wings and dive-bomb the ground."],
            ["scales_tide", "A seat for a friend", "Someone can climb on behind you, and shoot and fight from there."],
            ["nemesis_fang", "Grab and drop", "Snatch a creature in the talons. Land gently to carry a villager home, or let go from high up."],
            ["egg_abyss", "Under water", "Water and ice dragons share their breath with everyone in the saddle, and can burst out into flight."],
            ["dragonrider_lance", "Weapons for the saddle", "A lance that hits harder the faster you fly, a ballista, and a harpoon that reels things in."],
            ["dragonrider_race_horn", "Races and duels", "Ring races with best times, friendly dogfights, and wild dragons that hunt you in the sky."],
        ],
    },
    {
        id: "fight", name: "Fight", icon: "raid_godfang", wall: "deep", intro: "Things that are much bigger than you. None of them breaks your builds.",
        items: [
            ["lair_heartstone", "Dragon lairs", "Dungeons built from one dragon's blocks: a ruined gate, a spiral stair, traps, guards and the owner at the bottom."],
            ["raid_sigil", "Dragon God raids", "Offer a heart and a sigil at the God Altar. While its soul anchors stand, the God can't be hurt."],
            ["world_eater_lure", "The World-eater", "A dragon as big as a hill. Run up its tail and break three star cores on its back while it tries to throw you off."],
            ["ancient_skull", "The Ancient", "Find five fossils across every dimension, lay them on the cairn, and the skeleton gets up."],
            ["nemesis_blade", "Your nemesis", "A wild dragon that kills you remembers you. It comes back, stronger after every kill."],
            ["siege_horn", "Sieges", "Waves of wild dragons come for your base. Win, and you get a ward that keeps them away."],
            ["mythic_chart", "Ten super rare nests", "Each has its own place, its own way to wake it and its own fight. They're further down this page."],
        ],
    },
    {
        id: "explore", name: "Explore", icon: "realm_compass_00", wall: "sand", intro: "There's a whole people living with dragons, and a story to follow.",
        items: [
            ["realm_wyrmmark", "Dragon villages", "Keepers, traders and smiths who pay in Wyrmmarks, hand out errands and remember what you did."],
            ["lair_cleaver", "Hunter camps", "Beat the captain and free the dragon in the cage."],
            ["realm_altar_top", "Six temples", "Each has a puzzle and a power you keep forever, like Starstep, Godsight or a second life."],
            ["egg_zephyr", "Sky islands", "A wild flock nests up there. Mind the mother."],
            ["realm_chronicle", "The first god", "A letter on your doorstep starts a story in eight chapters, up to the Hunter King."],
            ["realm_skybell", "Days that go strange", "Blood moons, golden Divine Nights, and migrations where a flock drops scales as it passes."],
            ["dragonrider_ballista", "Rival riders", "They fly in to trade, to ask for a duel where nobody dies, or to raid you."],
        ],
    },
    {
        id: "gear", name: "Gear", icon: "plate_void", wall: "obsidian", intro: "What a dragon leaves behind carries its blood, so good gear starts with a good dragon.",
        items: [
            ["plate_void", "Scale and dragonsteel", "Armor, tools and dragon armor for every kind. The purer the scales, the better the set."],
            ["sword_infernal", "Blooded blades", "Soak a dragonbone sword in dragon blood, or coat any weapon for its next few hits."],
            ["blood_arcane", "Dragon runes", "Enchantments only dragon gear can hold, like Hoarfrost, Oathbreaker and Last Ember."],
            ["dragon_sword_soul", "Soul weapons", "Bound to one of your dragons. They level up as it grows and use its breath. They never break."],
            ["heart_shadow", "Dragon form", "Fight in a full set of high Divinity to fill a meter, then turn into that dragon for up to a minute."],
            ["raid_crown", "Boss gear", "Godfang, the God Crown, the Soul Scythe, Colossus Boots. Each can be reforged into something better."],
            ["dragonwing_cloak", "Dragonwing Cloak", "Glides like an elytra, on wings of scale."],
            ["heart_magma", "Heart Hearth", "A brazier that burns dragon hearts. Monsters don't appear near it."],
        ],
    },
    {
        id: "friends", name: "Together", icon: "show_stand_top", wall: "gold", intro: "Built for a server, and fine on your own.",
        items: [
            ["show_stand_top", "Clans", "Found one, fly its banner and share a nest with storage, land, warmer eggs and healing for your dragons."],
            ["ancient_scythe", "The arena", "Ranked duels on foot, on dragonback or between dragons, with stakes and bets. Nobody dies."],
            ["boss_spoils", "Loot for everyone", "Boss drops come in a bag of your own, so nobody has to race for them."],
            ["dragon_soul_gem", "The showcase", "A walk-through museum of the whole mod, with a hall for every group of dragons and every feature."],
            ["lair_rune", "Switches for everything", "Every feature can be turned off in the config. Dragons don't burn or break what you've built."],
        ],
    },
];

// place comes from dragons.json
export const MYTHICS = {
    genesis: ["Bring tamed dragons that together carry fire, ice, lightning and void.", "It changes element every quarter of the fight. Its opposite hurts it most.", "First Scale: those four elements can't hurt you."],
    oblivion: ["Come back on a night with no moon, after you've beaten a Dragon God.", "Look for its eyes. The floor won't last.", "Unseen: mobs can't target you until you hit them."],
    worldroot: ["Plant a Worldroot Seed and stay close for seven nights.", "Cut its roots, or it heals.", "Deep Roots: you heal while standing still and can't be knocked back."],
    collapse: ["Carry a Void dragon heart and 16 nether stars there.", "It pulls the whole time. Hide when it blows.", "Warp: arrows bend around you and landing never hurts."],
    rebirth: ["Let a stage 5 fire dragon die near the nest.", "Beat it three times. It's faster each time.", "Second Life: every 20 minutes, death brings you back at full health."],
    sovereign: ["Come with a Divine dragon. It won't fight anyone else.", "Beat its guards first, and kneel when it tells you to.", "Crown's Order: wild dragons leave you alone, and yours hit 25% harder."],
    spectrum: ["Touch it in daylight, just after the rain stops.", "It splits into seven. Only one is real.", "Full Color: each hit uses a random element."],
    fate: ["Touch it with one heart left or less.", "Red threads tie everyone together. Get out of the circle when they pull.", "Cheat Fate: every tenth hit on you does nothing."],
    celestial: ["Bring a tamed Solar and a tamed Lunar, both 90% pure or more, at noon or midnight.", "Day burns. Night freezes.", "Orbit: a small sun and moon hit anything close to you."],
    null: ["Nothing happened. Almost always, nothing happens.", "The rules change: no gravity, a shuffled hotbar, up is sideways.", "Not Found: one in five hits on you never happened."],
};

export const KEYS = [
    ["Throttle up and down", "W / S"], ["Hover or fly", "H"], ["Rider power 1", "V"], ["Rider power 2", "B"], ["Signature move", "N"], ["Barrel roll", "Z"],
    ["Backflip", "C"], ["Wing burst", "Y"], ["Grab or drop", "J"], ["Dive bomb", ","], ["Dragon form", "."], ["Next team dragon", "not set"],
];

export const MODS = [
    ["Ice and Fire CE", "Needed. This is an add-on for it, and its own dragons get most of these features too."],
    ["Create", "Dragons can keep Blaze Burners lit."],
    ["Iron's Spells", "A dragon you've bonded with teaches you its breath as a spell."],
    ["Better Combat", "The dragon weapons have proper swings."],
    ["FTB Teams", "A clan can follow your party."],
    ["Other dimensions", "Some kinds live in places like the Aether and the Undergarden, if you have them."],
];

export const SPLASHES = ["74 kinds!", "296 eggs!", "Two heads, sometimes!", "Don't touch Null!", "Mind the mother!", "Bigger than a hill!", "Hoards your stuff!", "It remembers you!", "Praise your dragon!", "No builds were burned!"];

/* Seikkailuhuone - single source of truth for game DATA + pure generators.
   UMD: window.Seik.logic in the browser, module.exports in Node (tests).
   PURE: no DOM, no timers, no audio - so the test suite runs the SAME code.
   Old-WebKit-safe: ES5 only. */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;                 /* Node: tests/run-tests.js */
  }
  if (typeof window !== "undefined") {
    window.Seik = window.Seik || {};
    window.Seik.logic = api;              /* Browser: Seik.logic.<game> */
  }
})(this, function () {
  "use strict";

  /* ---------- shared pure utilities (used by every game + the tests) ---------- */
  var util = {
    randInt: function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); },
    chance: function (p) { return Math.random() < p; },
    pick: function (arr) { return arr[Math.floor(Math.random() * arr.length)]; },
    shuffle: function (arr) {
      var a = arr.slice(), i, j, t;
      for (i = a.length - 1; i > 0; i--) {
        j = Math.floor(Math.random() * (i + 1));
        t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    },
    pickDistinct: function (arr, n) { return util.shuffle(arr).slice(0, Math.min(n, arr.length)); },
    clamp: function (v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  };

  /* ================= 08 · Hassu hirviopaja (Silly Monster Maker) ================= */
  var hirviopaja = (function () {
    var slots = ["head", "body", "tail", "wing", "horn", "leg", "pat", "hat"];

    /* assembly order, back -> front (base-shadow is a literal part id) */
    var zOrder = ["base-shadow", "wing", "tail", "leg", "horn", "body", "pat", "head", "hat"];

    var options = {
      head: ["head-liekki", "head-narsku", "head-tuijo", "head-nokka", "head-kurno", "head-moly", "head-piip", "head-napse"],
      body: ["body-potko", "body-pallo", "body-nukka", "body-muna", "body-okki", "body-kuori", "body-mohko", "body-tolkki"],
      tail: ["tail-piikki", "tail-pompo", "tail-sakara", "tail-kiemu", "tail-viuhka", "tail-topo", "tail-nuija", "tail-suti"],
      wing: ["wing-none", "wing-nahka", "wing-hoyhen", "wing-perho", "wing-surri", "wing-porro", "wing-pyorre"],
      horn: ["horn-none", "horn-sarvi", "horn-kruunu", "horn-tunto", "horn-torvi", "horn-kohmy", "horn-harja"],
      leg: ["leg-tassu", "leg-toppo", "leg-kavio", "leg-kynsi", "leg-jousi", "leg-pyora"],
      pat: ["pat-none", "pat-pilkku", "pat-raita", "pat-tapla", "pat-tahti", "pat-ruutu", "pat-sydan"],
      hat: ["hat-none", "hat-silinteri", "hat-lippis", "hat-kruunu", "hat-juhla", "hat-kypara", "hat-kukka"]
    };

    /* big readable labels for the slot cyclers */
    var labels = {
      head: "PÄÄ", body: "KEHO", tail: "HÄNTÄ", wing: "SIIVET",
      horn: "SARVET", leg: "JALAT", pat: "KUVIO", hat: "HATTU"
    };

    /* name pieces (compound name = head + body + tail, lowercase) */
    var piece = {
      "head-liekki": "liekki", "head-narsku": "narsku", "head-tuijo": "tuijo", "head-nokka": "nokka",
      "head-kurno": "kurno", "head-moly": "möly", "head-piip": "piip", "head-napse": "napse",
      "body-potko": "pötkö", "body-pallo": "pallo", "body-nukka": "nukka", "body-muna": "muna",
      "body-okki": "okki", "body-kuori": "kuori", "body-mohko": "möhkö", "body-tolkki": "tölkki",
      "tail-piikki": "piikki", "tail-pompo": "pömpö", "tail-sakara": "sakara", "tail-kiemu": "kiemu",
      "tail-viuhka": "viuhka", "tail-topo": "töpö", "tail-nuija": "nuija", "tail-suti": "suti"
    };

    var adjectives = ["iso", "pikku", "super", "hassu", "mahti", "kulta"];

    /* voice: 3 notes, one per head/body/tail, in Hz. Timbre fixed per slot. */
    var voiceHz = {
      "head-liekki": 392, "head-narsku": 262, "head-tuijo": 440, "head-nokka": 523,
      "head-kurno": 196, "head-moly": 330, "head-piip": 659, "head-napse": 349,
      "body-potko": 196, "body-pallo": 220, "body-nukka": 165, "body-muna": 247,
      "body-okki": 208, "body-kuori": 147, "body-mohko": 175, "body-tolkki": 233,
      "tail-piikki": 587, "tail-pompo": 440, "tail-sakara": 523, "tail-kiemu": 494,
      "tail-viuhka": 659, "tail-topo": 392, "tail-nuija": 330, "tail-suti": 698
    };
    var voiceTimbre = { head: "saw", body: "tri", tail: "square" };

    var defaults = {
      head: "head-liekki", body: "body-potko", tail: "tail-piikki", wing: "wing-nahka",
      horn: "horn-sarvi", leg: "leg-tassu", pat: "pat-none", hat: "hat-none"
    };

    function makeName(sel) {
      return (piece[sel.head] || "") + (piece[sel.body] || "") + (piece[sel.tail] || "");
    }
    function randomSel() {
      var s = {}, i;
      for (i = 0; i < slots.length; i++) { s[slots[i]] = util.pick(options[slots[i]]); }
      return s;
    }
    function cycle(slot, id, dir) {
      var arr = options[slot], i = 0, k;
      for (k = 0; k < arr.length; k++) { if (arr[k] === id) { i = k; break; } }
      i = (i + dir + arr.length) % arr.length;
      return arr[i];
    }
    /* the 3-note voice as playable specs (engine turns these into WAV notes / synth) */
    function voice(sel) {
      return [
        { id: sel.head, hz: voiceHz[sel.head], timbre: voiceTimbre.head, dur: 0.18 },
        { id: sel.body, hz: voiceHz[sel.body], timbre: voiceTimbre.body, dur: 0.20 },
        { id: sel.tail, hz: voiceHz[sel.tail], timbre: voiceTimbre.tail, dur: 0.22 }
      ];
    }
    /* HUUDA shout patterns: reorder / repeat the 3 base notes (0=head, 1=body,
       2=tail) at different tempos, so the same monster can shout in several ways.
       The variety is in the PATTERN (which notes fire, order, count, rhythm) — that
       is what's audible on the Acer, whose pre-baked per-part WAVs can't change
       pitch. `gap` is the ms between note onsets for that pattern. */
    var shoutPatterns = [
      { seq: [0, 1, 2],    gap: 185 },   /* perus: pää, keho, häntä */
      { seq: [2, 1, 0],    gap: 185 },   /* takaperin */
      { seq: [0, 0, 1, 2], gap: 125 },   /* änkytys (nopea alku) */
      { seq: [0, 1, 2, 2], gap: 150 },   /* tuplaloppu */
      { seq: [1, 1, 2],    gap: 235 },   /* matala murina */
      { seq: [2, 0, 2, 0], gap: 110 }    /* kikatus */
    ];
    function shout(sel, idx) {
      var base = voice(sel), n = shoutPatterns.length;
      var p = shoutPatterns[((idx % n) + n) % n], out = [], i, b;
      for (i = 0; i < p.seq.length; i++) {
        b = base[p.seq[i]];
        out.push({ id: b.id, hz: b.hz, timbre: b.timbre, dur: b.dur, gap: p.gap });
      }
      return out;
    }

    function selfTest(ok, eq) {
      var s, i, k, arr, name;
      /* option counts match the design */
      eq(options.head.length, 8, "hirvio heads");
      eq(options.body.length, 8, "hirvio bodies");
      eq(options.tail.length, 8, "hirvio tails");
      eq(options.wing.length, 7, "hirvio wings (6+none)");
      eq(options.horn.length, 7, "hirvio horns (6+none)");
      eq(options.leg.length, 6, "hirvio legs");
      eq(options.pat.length, 7, "hirvio patterns (6+none)");
      eq(options.hat.length, 7, "hirvio hats (6+none)");
      /* every head/body/tail has a name piece + a voice pitch */
      for (k = 0; k < 3; k++) {
        arr = options[["head", "body", "tail"][k]];
        for (i = 0; i < arr.length; i++) {
          ok(!!piece[arr[i]], "piece for " + arr[i]);
          ok(voiceHz[arr[i]] > 0, "voiceHz for " + arr[i]);
        }
      }
      /* names are non-empty, lowercase Finnish letters only, reasonable length */
      for (i = 0; i < 300; i++) {
        s = randomSel();
        name = makeName(s);
        ok(name.length >= 8 && name.length <= 26, "name length ok: " + name);
        ok(/^[a-zäöå]+$/.test(name), "name lowercase letters only: " + name);
      }
      /* defaults are valid options */
      for (i = 0; i < slots.length; i++) {
        ok(options[slots[i]].indexOf(defaults[slots[i]]) >= 0, "default valid for " + slots[i]);
      }
      /* cycle wraps correctly */
      eq(cycle("head", options.head[0], -1), options.head[options.head.length - 1], "cycle wraps back");
      eq(cycle("head", options.head[options.head.length - 1], 1), options.head[0], "cycle wraps fwd");
      /* shout: several distinct patterns, each a valid reshuffle of the 3 base notes */
      ok(shoutPatterns.length >= 4, "hirvio has several shout patterns");
      s = randomSel();
      var base = voice(s), si, p, notes, j;
      for (si = 0; si < shoutPatterns.length; si++) {
        p = shoutPatterns[si];
        ok(p.seq.length >= 3, "shout pattern " + si + " has notes");
        ok(p.gap > 0, "shout pattern " + si + " has a tempo");
        notes = shout(s, si);
        eq(notes.length, p.seq.length, "shout " + si + " length matches seq");
        for (j = 0; j < p.seq.length; j++) {
          ok(p.seq[j] >= 0 && p.seq[j] <= 2, "shout " + si + " seq index in range");
          eq(notes[j].id, base[p.seq[j]].id, "shout " + si + " note " + j + " = base note");
          ok(notes[j].hz > 0, "shout " + si + " note " + j + " has pitch");
        }
      }
      /* idx wraps both ways so a random index is always safe */
      eq(shout(s, shoutPatterns.length).length, shout(s, 0).length, "shout idx wraps high");
      eq(shout(s, -1).length, shout(s, shoutPatterns.length - 1).length, "shout idx wraps low");
    }

    return {
      slots: slots, zOrder: zOrder, options: options, labels: labels,
      piece: piece, adjectives: adjectives, voiceHz: voiceHz, voiceTimbre: voiceTimbre,
      defaults: defaults, shoutPatterns: shoutPatterns,
      makeName: makeName, randomSel: randomSel, cycle: cycle, voice: voice, shout: shout,
      selfTest: selfTest
    };
  })();

  /* ===================== 01 · Tulivuori (The Volcano) ===================== */
  var tulivuori = (function () {
    /* 26 launchable objects (id matches obj-* sprite); rare = weighted down */
    var objects = [
      { id: "obj-saapas", nimi: "saapas" }, { id: "obj-kana", nimi: "kana" },
      { id: "obj-kala", nimi: "kala" }, { id: "obj-kello", nimi: "kello" },
      { id: "obj-porkkana", nimi: "porkkana" }, { id: "obj-harja", nimi: "hammasharja" },
      { id: "obj-sukka", nimi: "sukka" }, { id: "obj-banaani", nimi: "banaani" },
      { id: "obj-ankka", nimi: "ankka" }, { id: "obj-omena", nimi: "omena" },
      { id: "obj-tahti", nimi: "tähti" }, { id: "obj-sydan", nimi: "sydän" },
      { id: "obj-kuppi", nimi: "kuppi" }, { id: "obj-hattu", nimi: "hattu" },
      { id: "obj-avain", nimi: "avain" }, { id: "obj-pallo", nimi: "pallo" },
      { id: "obj-kukka", nimi: "kukka" }, { id: "obj-kirja", nimi: "kirja" },
      { id: "obj-makkara", nimi: "makkara" }, { id: "obj-etana", nimi: "etana", rare: true },
      { id: "obj-sammakko", nimi: "sammakko", rare: true }, { id: "obj-luu", nimi: "luu" },
      { id: "obj-kivi", nimi: "kivi" }, { id: "obj-raketti", nimi: "raketti" },
      { id: "obj-dino", nimi: "dino", rare: true }, { id: "obj-aarre", nimi: "aarre", rare: true }
    ];

    var eruptions = [
      { id: "laava", nimi: "laava", icon: "icon-laava" },
      { id: "savu", nimi: "savurenkaat", icon: "icon-savu" },
      { id: "kivet", nimi: "kivet", icon: "icon-kivet" },
      { id: "ilotulitus", nimi: "ilotulitus", icon: "icon-ilotulitus" }
    ];

    /* particle recipe per eruption type (engine-drawn canvas, all <=24, time-based) */
    var particleSpec = {
      laava:      { count: 22, colors: ["#ff8a4c", "#ffb43d", "#e8452f", "#ffd264"], gravity: 0.18, speed: [4, 9], life: [1500, 2200], shape: "circle", spread: 1.1 },
      savu:       { count: 7,  colors: ["#7a6f86", "#4a4150"], gravity: -0.015, speed: [1, 2.5], life: [2600, 3200], shape: "circle", spread: 0.7, size: [18, 26] },
      kivet:      { count: 15, colors: ["#4a4150", "#7a6f86"], gravity: 0.26, speed: [4, 8], life: [1400, 1800], shape: "rect", spread: 1.2 },
      ilotulitus: { count: 24, colors: ["#cfe8ff", "#ffd264", "#46c4a8", "#ff8a4c"], gravity: 0.05, speed: [3, 7], life: [1200, 1600], shape: "circle", spread: 3.14 }
    };

    /* museum slot centres (match museum.svg header) */
    var slotX = [125, 285, 445, 605, 765, 925];
    var slotY = [135, 235, 335, 435, 535];
    function slotCenter(i) { return { x: slotX[i % 6], y: slotY[Math.floor(i / 6)] }; }

    function pickObject() {
      var bag = [], i;
      for (i = 0; i < objects.length; i++) { bag.push(objects[i]); if (!objects[i].rare) { bag.push(objects[i]); bag.push(objects[i]); } }
      return util.pick(bag);
    }
    function byId(id) { for (var i = 0; i < objects.length; i++) { if (objects[i].id === id) return objects[i]; } return null; }

    function selfTest(ok, eq) {
      var i, t;
      eq(objects.length, 26, "tulivuori object count");
      eq(eruptions.length, 4, "tulivuori eruption count");
      for (i = 0; i < objects.length; i++) {
        ok(!!objects[i].nimi && objects[i].nimi.length >= 3, "obj has readable nimi: " + objects[i].id);
        ok(/^obj-[a-z]+$/.test(objects[i].id), "obj id shape: " + objects[i].id);
      }
      for (i = 0; i < eruptions.length; i++) {
        t = particleSpec[eruptions[i].id];
        ok(!!t, "particleSpec for " + eruptions[i].id);
        ok(t.count <= 24, "particle cap <=24 for " + eruptions[i].id + " (" + t.count + ")");
      }
      for (i = 0; i < 100; i++) { ok(byId(pickObject().id) !== null, "pickObject returns a known object"); }
      eq(slotCenter(0).x, 125, "slot0 x"); eq(slotCenter(0).y, 135, "slot0 y");
      eq(slotCenter(25).x, 285, "slot25 x"); eq(slotCenter(25).y, 535, "slot25 y");
    }

    return {
      objects: objects, eruptions: eruptions, particleSpec: particleSpec,
      slotCenter: slotCenter, pickObject: pickObject, byId: byId, selfTest: selfTest
    };
  })();

  /* ================= 02 · Lohikaarmeen muna (The Dragon Egg) ================= */
  var muna = (function () {
    var schemes = {
      punainen:  { main: "#e8452f", belly: "#ff8a4c", dark: "#a82e1e" },
      oranssi:   { main: "#ff8a4c", belly: "#ffd264", dark: "#c75a2a" },
      keltainen: { main: "#ffd264", belly: "#fff7e6", dark: "#c9922f" },
      vihrea:    { main: "#3aa64a", belly: "#f3e7cc", dark: "#2b7d39" },
      turkoosi:  { main: "#46c4a8", belly: "#cfe8ff", dark: "#2e8a76" },
      sininen:   { main: "#7cc0ff", belly: "#cfe8ff", dark: "#3f84c4" },
      valkoinen: { main: "#fff7e6", belly: "#f3e7cc", dark: "#d9c89a" },
      kulta:     { main: "#ffb43d", belly: "#ffd264", dark: "#c77f1e" }
    };
    var colourWord = { punainen: "punainen", oranssi: "oranssi", keltainen: "keltainen",
      vihrea: "vihreä", turkoosi: "turkoosi", sininen: "sininen",
      valkoinen: "valkoinen", kulta: "kulta" };
    var schemeKeys = ["punainen", "oranssi", "keltainen", "vihrea", "turkoosi", "sininen", "valkoinen", "kulta"];
    var horns = ["horn-sarvet", "horn-piikit", "horn-nuppu"];
    var wings = ["wing-nahka", "wing-hoyhen", "wing-pikku"];
    var patterns = ["pat-silea", "pat-pilkut", "pat-raidat"];
    var names = ["Roihu", "Liekki", "Tuli", "Pörö", "Nuppu", "Köpi", "Riku",
      "Pulla", "Myrsky", "Tähti", "Pilvi", "Nalle", "Vilkku", "Tassu"];
    var foods = [
      { id: "food-liha", nimi: "liha" }, { id: "food-kala", nimi: "kala" },
      { id: "food-marja", nimi: "marja" }, { id: "food-keksi", nimi: "keksi" },
      { id: "food-leipa", nimi: "leipä" }, { id: "food-omena", nimi: "omena" }
    ];
    var CRACKS = 5, GROW_EVERY = 4;

    function randomDragon() {
      return { scheme: util.pick(schemeKeys), horn: util.pick(horns),
        wing: util.pick(wings), pat: util.pick(patterns), name: util.pick(names) };
    }
    function label(d) { return d.name + " · " + colourWord[d.scheme]; }

    function selfTest(ok, eq) {
      var i, s;
      eq(schemeKeys.length, 8, "muna 8 schemes");
      for (i = 0; i < schemeKeys.length; i++) {
        s = schemes[schemeKeys[i]];
        ok(s && /^#[0-9a-f]{6}$/.test(s.main) && /^#[0-9a-f]{6}$/.test(s.belly) && /^#[0-9a-f]{6}$/.test(s.dark), "scheme colours " + schemeKeys[i]);
        ok(!!colourWord[schemeKeys[i]], "colour word " + schemeKeys[i]);
      }
      eq(horns.length, 3, "muna horns"); eq(wings.length, 3, "muna wings"); eq(patterns.length, 3, "muna patterns");
      eq(schemeKeys.length * horns.length * wings.length * patterns.length, 216, "muna 216 looks");
      eq(names.length, 14, "muna names"); eq(foods.length, 6, "muna foods");
      for (i = 0; i < 200; i++) {
        var d = randomDragon();
        ok(schemes[d.scheme] && horns.indexOf(d.horn) >= 0 && wings.indexOf(d.wing) >= 0 && patterns.indexOf(d.pat) >= 0 && names.indexOf(d.name) >= 0, "randomDragon valid");
        ok(label(d).indexOf("·") > 0, "label has separator");
      }
    }

    return {
      schemes: schemes, colourWord: colourWord, schemeKeys: schemeKeys,
      horns: horns, wings: wings, patterns: patterns, names: names, foods: foods,
      CRACKS: CRACKS, GROW_EVERY: GROW_EVERY,
      randomDragon: randomDragon, label: label, selfTest: selfTest
    };
  })();

  /* ===================== 05 · Taikapata (The Potion Pot) ===================== */
  var taikapata = (function () {
    var ingredients = [
      { id: "tuli", nimi: "tuli", color: "#ff8a4c" },
      { id: "vesi", nimi: "vesi", color: "#7cc0ff" },
      { id: "myrkky", nimi: "myrkky", color: "#3aa64a" },
      { id: "tahti", nimi: "tähti", color: "#ffd264" },
      { id: "kukka", nimi: "kukka", color: "#e8452f" },
      { id: "sammakko", nimi: "sammakko", color: "#2b7d39" },
      { id: "kivi", nimi: "kivi", color: "#7a6f86" },
      { id: "hunaja", nimi: "hunaja", color: "#ffb43d" },
      { id: "lumi", nimi: "lumi", color: "#cfe8ff" }
    ];
    var NEUTRAL = "#4a4150";

    var results = {
      hoyry:      { nimi: "höyry", msg: "sihisee! höyryä", burst: ["#fff7e6"], snd: "hoyry" },
      pamaus:     { nimi: "pamaus", msg: "PAM! pieni pamaus", burst: ["#ff8a4c"], snd: "pamaus" },
      sammakko:   { nimi: "sammakko", msg: "kvak! sammakko!", burst: ["#3aa64a"], snd: "kvak" },
      sateenkaari:{ nimi: "sateenkaari", msg: "oho! sateenkaari!", burst: ["#e8452f", "#ff8a4c", "#ffd264", "#3aa64a", "#7cc0ff"], snd: "sateenkaari" },
      kukka:      { nimi: "kukka", msg: "kukka puhkesi!", burst: ["#e8452f"], snd: "pop" },
      jaa:        { nimi: "jää", msg: "jäätyi!", burst: ["#cfe8ff"], snd: "jaa" },
      kutistuu:   { nimi: "kutistuu", msg: "pikkuruiseksi!", burst: ["#7cc0ff"], snd: "kutistu" },
      haju:       { nimi: "haju", msg: "PÖH! löyhkä!", burst: ["#2b7d39"], snd: "poh" },
      kimallus:   { nimi: "kimallus", msg: "taikaa! kimalletta", burst: ["#ffd264"], snd: "kimallus" },
      kulta:      { nimi: "kulta", msg: "kultaa!", burst: ["#ffb43d"], snd: "kolise" },
      tahtisade:  { nimi: "tähtisade", msg: "tähtisade!", burst: ["#ffd264"], snd: "kimallus" },
      kupla:      { nimi: "kupla", msg: "iso kupla!", burst: ["#7cc0ff"], snd: "pop" },
      kasvaa:     { nimi: "kasvaa", msg: "se kasvaa isoksi!", burst: ["#46c4a8"], snd: "kasva" },
      fizz:       { nimi: "fizz", msg: "pulp pulp... kuplia", burst: ["#46c4a8"], snd: "pulp" }
    };
    var resultOrder = ["hoyry", "pamaus", "sammakko", "sateenkaari", "kukka", "jaa", "kutistuu",
      "haju", "kimallus", "kulta", "tahtisade", "kupla", "kasvaa", "fizz"];

    function key(arr) { return arr.slice().sort().join("|"); }
    function P(a, b) { return key([a, b]); }

    var pairs = {};
    (function () {
      var def = {
        hoyry: [["tuli", "vesi"], ["tuli", "lumi"]],
        pamaus: [["tuli", "myrkky"], ["tuli", "kivi"]],
        sammakko: [["tuli", "sammakko"], ["vesi", "myrkky"], ["vesi", "sammakko"], ["kukka", "sammakko"], ["sammakko", "kivi"], ["sammakko", "hunaja"]],
        sateenkaari: [["vesi", "tahti"]],
        kukka: [["vesi", "kukka"], ["kukka", "hunaja"]],
        jaa: [["vesi", "lumi"], ["myrkky", "lumi"], ["kukka", "lumi"], ["sammakko", "lumi"], ["hunaja", "lumi"]],
        kutistuu: [["myrkky", "tahti"], ["kivi", "lumi"]],
        haju: [["myrkky", "kukka"], ["myrkky", "kivi"], ["myrkky", "hunaja"]],
        kimallus: [["tahti", "kukka"], ["tahti", "sammakko"], ["tahti", "kivi"]],
        kulta: [["tuli", "hunaja"], ["tahti", "hunaja"]],
        tahtisade: [["tuli", "tahti"], ["tahti", "lumi"]],
        kupla: [["vesi", "kivi"], ["vesi", "hunaja"], ["kivi", "hunaja"]],
        kasvaa: [["tuli", "kukka"], ["myrkky", "sammakko"], ["kukka", "kivi"]]
      };
      for (var res in def) {
        if (!def.hasOwnProperty(res)) continue;
        for (var i = 0; i < def[res].length; i++) { pairs[P(def[res][i][0], def[res][i][1])] = res; }
      }
    })();
    var supers = {};
    supers[key(["tuli", "vesi", "tahti"])] = "sateenkaari";
    supers[key(["tahti", "kukka", "hunaja"])] = "kulta";
    supers[key(["vesi", "lumi", "tahti"])] = "jaa";

    function reaction(sel) {
      if (sel.length === 2) { return pairs[key(sel)] || "fizz"; }
      if (sel.length === 3) { return supers[key(sel)] || "fizz"; }
      return "fizz";
    }
    /* cheap RGB average of ingredient colours -> liquid tint */
    function mixColour(sel) {
      if (!sel.length) return NEUTRAL;
      var r = 0, g = 0, b = 0, i, c;
      for (i = 0; i < sel.length; i++) {
        c = ingById(sel[i]).color;
        r += parseInt(c.substr(1, 2), 16); g += parseInt(c.substr(3, 2), 16); b += parseInt(c.substr(5, 2), 16);
      }
      function h(n) { n = Math.round(n / sel.length).toString(16); return n.length < 2 ? "0" + n : n; }
      return "#" + h(r) + h(g) + h(b);
    }
    function ingById(id) { for (var i = 0; i < ingredients.length; i++) { if (ingredients[i].id === id) return ingredients[i]; } return null; }

    function selfTest(ok, eq) {
      var i, j, n = 0;
      eq(ingredients.length, 9, "taika 9 ingredients");
      eq(resultOrder.length, 14, "taika 14 results");
      for (i = 0; i < resultOrder.length; i++) {
        ok(!!results[resultOrder[i]], "result exists: " + resultOrder[i]);
        ok(results[resultOrder[i]].burst.length >= 1, "result has burst colour: " + resultOrder[i]);
      }
      /* every one of the 36 pairs is mapped (no gaps) */
      for (i = 0; i < ingredients.length; i++) {
        for (j = i + 1; j < ingredients.length; j++) {
          var k = P(ingredients[i].id, ingredients[j].id);
          ok(!!pairs[k], "pair mapped: " + k);
          ok(!!results[pairs[k]], "pair -> valid result: " + k);
          n++;
        }
      }
      eq(n, 36, "taika 36 pairs");
      eq(reaction(["tuli", "vesi"]), "hoyry", "tuli+vesi=hoyry");
      eq(reaction(["vesi", "tuli"]), "hoyry", "order-free");
      eq(reaction(["tuli"]), "fizz", "single=fizz");
      eq(reaction(["tuli", "vesi", "tahti"]), "sateenkaari", "super sateenkaari");
      ok(/^#[0-9a-f]{6}$/.test(mixColour(["tuli", "vesi"])), "mixColour hex");
    }

    return {
      ingredients: ingredients, results: results, resultOrder: resultOrder, NEUTRAL: NEUTRAL,
      reaction: reaction, mixColour: mixColour, ingById: ingById, selfTest: selfTest
    };
  })();

  /* ===================== 03 · Dinon luut (Dino Bones) ===================== */
  var luut = (function () {
    var grid = { cols: 7, rows: 4, x0: 120, y0: 180, tw: 112, th: 85 };
    function tileBox(r, c) { return { x: grid.x0 + grid.tw * c, y: grid.y0 + grid.th * r, w: grid.tw, h: grid.th }; }
    function tileId(r, c) { return "t" + r + "_" + c; }
    function rcOf(id) { var p = id.substr(1).split("_"); return { r: +p[0], c: +p[1] }; }
    function overlaps(a, bx, by, bw, bh) { return a.x < bx + bw && a.x + a.w > bx && a.y < by + bh && a.y + a.h > by; }
    function tilesForZone(bbox) {
      var out = [], r, c;
      for (r = 0; r < grid.rows; r++) { for (c = 0; c < grid.cols; c++) { if (overlaps(tileBox(r, c), bbox[0], bbox[1], bbox[2], bbox[3])) out.push(tileId(r, c)); } }
      return out;
    }

    var skeletons = [
      { id: "tyrannosaurus", nimi: "tyrannosaurus", hasJaw: true, zones: [
        { name: "kallo", bbox: [180, 234, 140, 82] }, { name: "selka", bbox: [300, 248, 270, 90] },
        { name: "kylki", bbox: [356, 286, 145, 125] }, { name: "kasi", bbox: [368, 350, 36, 50] },
        { name: "jalka", bbox: [500, 320, 70, 185] }, { name: "hanta", bbox: [556, 330, 310, 125] } ] },
      { id: "triceratops", nimi: "triceratops", hasJaw: false, zones: [
        { name: "kallo", bbox: [168, 246, 212, 145] }, { name: "selka", bbox: [372, 268, 250, 42] },
        { name: "kylki", bbox: [410, 292, 155, 118] }, { name: "etujalka", bbox: [398, 318, 40, 182] },
        { name: "takajalka", bbox: [596, 312, 42, 188] }, { name: "hanta", bbox: [620, 304, 146, 56] } ] },
      { id: "mammutti", nimi: "mammutti", hasJaw: false, zones: [
        { name: "kallo", bbox: [186, 258, 160, 205] }, { name: "selka", bbox: [320, 232, 305, 60] },
        { name: "kylki", bbox: [376, 280, 185, 140] }, { name: "etujalka", bbox: [372, 298, 24, 200] },
        { name: "takajalka", bbox: [596, 302, 24, 196] } ] },
      { id: "pitkakaula", nimi: "pitkäkaula", hasJaw: false, zones: [
        { name: "kallo", bbox: [160, 208, 58, 40] }, { name: "kaula", bbox: [190, 230, 175, 118] },
        { name: "runko", bbox: [360, 300, 276, 135] }, { name: "jalat", bbox: [400, 336, 230, 166] },
        { name: "hanta", bbox: [636, 322, 252, 54] } ] },
      { id: "raptori", nimi: "raptori", hasJaw: true, zones: [
        { name: "kallo", bbox: [190, 292, 115, 54] }, { name: "selka", bbox: [300, 290, 210, 44] },
        { name: "kylki", bbox: [344, 312, 140, 100] }, { name: "jalka", bbox: [460, 320, 56, 154] },
        { name: "hanta", bbox: [506, 310, 284, 34] } ] }
    ];

    /* atlas-centre of each surprise sprite (its translate + approx local centre) */
    var surprises = [
      { id: "ankka", line: "hihi! kumiankka hiekassa!", snd: "duck", ac: [282, 81] },
      { id: "kivi", line: "vain kivi. ei luu.", snd: "clink", ac: [412, 88] },
      { id: "aarre", line: "oho! aarre!", snd: "clink", ac: [68, 190] },
      { id: "simpukka", line: "simpukka! vanha meri.", snd: "chime", ac: [190, 200] },
      { id: "hammas", line: "iso hammas!", snd: "chime", ac: [310, 191] }
    ];

    function pickSkeleton() { return util.pick(skeletons); }
    function pickSurprises() { return util.pickDistinct(surprises, util.randInt(0, 2)); }
    function byId(id) { for (var i = 0; i < skeletons.length; i++) { if (skeletons[i].id === id) return skeletons[i]; } return null; }

    function selfTest(ok, eq) {
      var i, j, counts = { tyrannosaurus: 6, triceratops: 6, mammutti: 5, pitkakaula: 5, raptori: 5 };
      eq(skeletons.length, 5, "luut 5 skeletons");
      for (i = 0; i < skeletons.length; i++) {
        eq(skeletons[i].zones.length, counts[skeletons[i].id], "zone count " + skeletons[i].id);
        for (j = 0; j < skeletons[i].zones.length; j++) {
          ok(tilesForZone(skeletons[i].zones[j].bbox).length >= 1, "zone has a covering tile: " + skeletons[i].id + "." + skeletons[i].zones[j].name);
        }
      }
      eq(surprises.length, 5, "luut 5 surprises");
      eq(tileId(3, 6), "t3_6", "tileId"); eq(rcOf("t2_4").c, 4, "rcOf c");
    }

    return {
      grid: grid, tileBox: tileBox, tileId: tileId, rcOf: rcOf, tilesForZone: tilesForZone,
      skeletons: skeletons, surprises: surprises, pickSkeleton: pickSkeleton, pickSurprises: pickSurprises,
      byId: byId, selfTest: selfTest
    };
  })();

  /* ===================== 04 · Tahtikuvio / Tahdet (constellations) ===================== */
  var tahdet = (function () {
    var figures = [
      { id: "lohikaarme", nimi: "lohikäärme", closed: false, coords: [[770, 175], [685, 215], [590, 235], [515, 160], [465, 290], [360, 335], [270, 300]] },
      { id: "dino", nimi: "dino", closed: true, coords: [[180, 370], [320, 280], [450, 245], [575, 170], [620, 205], [510, 300], [455, 440], [290, 435]] },
      { id: "raketti", nimi: "raketti", closed: true, coords: [[512, 150], [558, 250], [612, 385], [548, 365], [512, 425], [476, 365], [412, 385], [466, 250]] },
      { id: "laiva", nimi: "laiva", closed: true, coords: [[350, 410], [500, 420], [650, 410], [605, 365], [500, 180], [395, 365]] },
      { id: "kissa", nimi: "kissa", closed: true, coords: [[410, 175], [465, 215], [560, 215], [615, 175], [600, 300], [512, 350], [425, 300]] },
      { id: "kala", nimi: "kala", closed: true, coords: [[360, 290], [470, 245], [600, 215], [560, 290], [600, 365], [470, 335]] },
      { id: "talo", nimi: "talo", closed: true, coords: [[410, 430], [614, 430], [614, 315], [650, 315], [512, 215], [374, 315], [410, 315]] },
      { id: "sydan", nimi: "sydän", closed: true, coords: [[512, 440], [425, 360], [372, 292], [425, 232], [512, 285], [599, 232], [652, 292], [599, 360]] }
    ];
    function byId(id) { for (var i = 0; i < figures.length; i++) { if (figures[i].id === id) return figures[i]; } return null; }
    function selfTest(ok, eq) {
      var i, j, total = 0;
      eq(figures.length, 8, "tahdet 8 figures");
      for (i = 0; i < figures.length; i++) {
        ok(figures[i].coords.length >= 6 && figures[i].coords.length <= 8, "fig N in range: " + figures[i].id);
        total += figures[i].coords.length;
        for (j = 0; j < figures[i].coords.length; j++) {
          var p = figures[i].coords[j];
          ok(p[0] >= 150 && p[0] <= 900 && p[1] >= 140 && p[1] <= 460, "coord in safe area: " + figures[i].id + "#" + j);
        }
        ok(!!figures[i].nimi, "fig has nimi: " + figures[i].id);
      }
      eq(total, 57, "tahdet 57 puzzle stars");
    }
    return { figures: figures, byId: byId, selfTest: selfTest };
  })();

  /* ===================== 07 · Rakettipaja (Rocket Workshop) ===================== */
  var raketti = (function () {
    var noses = [
      { id: "terava", nimi: "terävä" }, { id: "pyorea", nimi: "pyöreä" },
      { id: "littea", nimi: "litteä" }, { id: "kruunu", nimi: "kruunu" }, { id: "tahti", nimi: "tähti" }
    ];
    var colors = [
      { hex: "#e8452f", nimi: "punainen" }, { hex: "#7cc0ff", nimi: "sininen" },
      { hex: "#3aa64a", nimi: "vihreä" }, { hex: "#ffd264", nimi: "keltainen" }, { hex: "#46c4a8", nimi: "turkoosi" }
    ];
    var fins = [
      { id: "kolmio", nimi: "kolmio" }, { id: "pyorea", nimi: "pyöreä" },
      { id: "nuoli", nimi: "nuoli" }, { id: "isot", nimi: "isot" }, { id: "pienet", nimi: "pienet" }
    ];
    /* ac = atlas-centre of each destination sprite (translate + approx local centre) */
    var destinations = [
      { id: "kuu", nimi: "kuu", ac: [100, 60] }, { id: "asteroidit", nimi: "asteroidit", ac: [297, 68] },
      { id: "planeetta", nimi: "planeetta", ac: [498, 62] }, { id: "tahti", nimi: "tähti", ac: [100, 178] },
      { id: "komeetta", nimi: "komeetta", ac: [284, 182] }
    ];
    function randomDestination() { return util.pick(destinations); }
    function selfTest(ok, eq) {
      var i;
      eq(noses.length, 5, "raketti 5 noses"); eq(fins.length, 5, "raketti 5 fins");
      eq(colors.length, 5, "raketti 5 colors"); eq(destinations.length, 5, "raketti 5 destinations");
      eq(noses.length * colors.length * fins.length, 125, "raketti 125 combos");
      for (i = 0; i < colors.length; i++) { ok(/^#[0-9a-f]{6}$/.test(colors[i].hex), "color hex " + colors[i].nimi); }
      for (i = 0; i < destinations.length; i++) { ok(destinations[i].ac.length === 2, "dest ac " + destinations[i].id); }
    }
    return { noses: noses, colors: colors, fins: fins, destinations: destinations, randomDestination: randomDestination, selfTest: selfTest };
  })();

  /* ===================== 06 · Salahuone (10-room point-and-click house) ===================== */
  var salahuone = (function () {
    var rooms = ["eteinen", "keittio", "olohuone", "kirjasto", "kasvihuone", "paja", "ullakko", "luuhuone", "kellari", "tahtitorni", "makuuhuone", "kylpyhuone"];

    /* navigation: room -> { hotspotBaseId: targetRoom } */
    var nav = {
      eteinen: { doorKeittio: "keittio", doorOlohuone: "olohuone", doorKasvihuone: "kasvihuone", stairsUp: "kirjasto", trapdoor: "kellari" },
      keittio: { navHome: "eteinen", navDown: "kellari" },
      olohuone: { navHome: "eteinen", navRight: "kasvihuone" },
      kasvihuone: { navHome: "eteinen", navLeft: "olohuone", navRight: "makuuhuone" },
      kirjasto: { navHome: "eteinen", navRight: "paja", navUp: "ullakko" },
      paja: { navHome: "eteinen", navLeft: "kirjasto", navUp: "ullakko" },
      ullakko: { navHome: "eteinen", navDown: "kirjasto", navUp: "tahtitorni" },
      luuhuone: { navHome: "eteinen", navBack: "kellari" },
      kellari: { navHome: "eteinen", navDown: "luuhuone" },
      tahtitorni: { navHome: "eteinen", navDown: "ullakko" },
      makuuhuone: { navHome: "eteinen", navLeft: "kasvihuone", navRight: "kylpyhuone" },
      kylpyhuone: { navHome: "eteinen", navLeft: "makuuhuone" }
    };

    /* per-object reaction: baseId -> { s: soundName, t: Finnish line } */
    var react = {
      eteinen: { coatrack: { s: "rustle", t: "hattu heiluu." }, mirror: { s: "chime", t: "kuka siellä?" }, mat: { s: "rustle", t: "tervetuloa!" } },
      keittio: { pot: { s: "boil", t: "pata kiehuu: pulp pulp." }, kettle: { s: "whistle", t: "pannu viheltää: tuut!" }, cupboard: { s: "creak", t: "kaappi narahtaa." }, fruitbowl: { s: "tap", t: "omena pyörii." }, faucet: { s: "drip", t: "vesi tippuu: tip." }, broom: { s: "clatter", t: "luuta kaatui: ratsis!" }, mousehole: { s: "chime", t: "piip! hiiri." } },
      olohuone: { win: { s: "chime", t: "tähti tuikkii." }, fireplace: { s: "fire", t: "tuli rätisee." }, clock: { s: "cuckoo", t: "kukkuu! kukkuu." }, picture: { s: "creak", t: "taulu heilahti." }, shelf: { s: "rustle", t: "kirja putosi: kop!" }, plant: { s: "rustle", t: "lehdet kahisee." }, cat: { s: "meow", t: "miau! kissa hyppäsi." }, rug: { s: "rustle", t: "pöly! aptsiu." } },
      kirjasto: { shelfBig: { s: "rustle", t: "kirja: kop!" }, ladder: { s: "creak", t: "tikkaat liukuu." }, globe: { s: "whir", t: "maapallo pyörii." }, owlLib: { s: "hoot", t: "huhuu, sanoo pöllö." }, candle: { s: "fire", t: "kynttilä lepattaa." }, chair: { s: "rustle", t: "pehmeä tuoli." }, secretBook: { s: "creak", t: "salainen kirja!" } },
      kasvihuone: { bigPlant: { s: "rustle", t: "iso kasvi huojuu." }, snapPlant: { s: "chomp", t: "nam! kärpäskasvi." }, can: { s: "drip", t: "kukka kasvaa!" }, butterfly: { s: "tap", t: "perhonen lentää." }, pots: { s: "rustle", t: "kukat nyökkää." }, roof: { s: "chime", t: "aurinko paistaa." }, snail: { s: "tap", t: "etana... niin hidasta." } },
      paja: { gears: { s: "gear", t: "rattaat pyörii: naks." }, robot: { s: "beep", t: "piip piip! robotti." }, forge: { s: "fire", t: "ahjo hehkuu." }, hammer: { s: "gear", t: "vasara: kop kop." }, toolboard: { s: "clatter", t: "työkalu heiluu." }, jack: { s: "musicbox", t: "pöö! yllätys." }, bench: { s: "creak", t: "laatikko aukeaa." } },
      ullakko: { porthole: { s: "whoosh", t: "lepakko lensi ohi." }, owl: { s: "hoot", t: "huhuu, sanoo pöllö." }, spider: { s: "whoosh", t: "hei! sanoo hämähäkki." }, crates: { s: "creak", t: "vanhaa tavaraa." }, rockhorse: { s: "horse", t: "iihaha!" }, teddy: { s: "tap", t: "nalle vilkuttaa: piip!" }, musicbox: { s: "musicbox", t: "soittorasia soi." } },
      luuhuone: { dino: { s: "roar", t: "karjuu: roaar!" }, sandpit: { s: "rustle", t: "harjaa hiekkaa." }, fossil: { s: "chime", t: "kivettymä! löytö." }, dinoEgg: { s: "creak", t: "muna heiluu." }, amber: { s: "tap", t: "ötökkä kivessä!" }, skull: { s: "rattle", t: "kallo kalisee." }, footprint: { s: "rustle", t: "iso jalanjälki!" } },
      kellari: { jars: { s: "chime", t: "purkit kilisee." }, barrel: { s: "ribbit", t: "kvak! sammakko!" }, mushrooms: { s: "chime", t: "sienet hohtaa: pling." }, dragon: { s: "snore", t: "zzz... pöh." } },
      tahtitorni: { telescope: { s: "whir", t: "näen tähden!" }, rocket: { s: "whoosh", t: "pöö! raketti." }, moonGlobe: { s: "chime", t: "kuu hohtaa." }, chart: { s: "chime", t: "lohikäärme tähdissä!" }, starJar: { s: "chime", t: "täynnä tähtösiä." }, towerDragon: { s: "snore", t: "lohikäärme odottaa." } },
      makuuhuone: { bed: { s: "snore", t: "zzz... joku nukkuu." }, babyDragon: { s: "snore", t: "pikkulohikäärme: pöh." }, toybox: { s: "clatter", t: "lelut kolisee." }, bedwin: { s: "chime", t: "tähdet tuikkii ikkunassa." }, slippers: { s: "rustle", t: "tohvelit odottaa." }, drawer: { s: "creak", t: "laatikko narahtaa." }, nightlamp: { s: "tap", t: "yölamppu loistaa." } },
      kylpyhuone: { duck: { s: "ribbit", t: "kvaak! kumiankka." }, tub: { s: "boil", t: "pulp pulp, kuplia!" }, bathmirror: { s: "chime", t: "kuka siellä peilissä?" }, tap: { s: "drip", t: "vesi roiskuu: tsss." }, toilet: { s: "boil", t: "pytty: pulp!" }, towel: { s: "rustle", t: "pehmeä pyyhe." }, cabinet: { s: "creak", t: "kaappi aukeaa." } }
    };

    /* light toggles (baseId that flips #dim) per room */
    var lights = { eteinen: "hallLamp", olohuone: "lamp", kellari: "lantern" };

    /* candidate niches where a star-stone may hide: [room, baseId] */
    var starNiches = [
      ["eteinen", "mat"], ["eteinen", "coatrack"], ["eteinen", "mirror"],
      ["keittio", "cupboard"], ["keittio", "broom"],
      ["olohuone", "picture"], ["olohuone", "rug"], ["olohuone", "plant"],
      ["kirjasto", "secretBook"], ["kirjasto", "shelfBig"],
      ["kasvihuone", "bigPlant"], ["kasvihuone", "pots"],
      ["paja", "bench"], ["paja", "forge"],
      ["ullakko", "crates"], ["ullakko", "rockhorse"],
      ["luuhuone", "sandpit"], ["luuhuone", "skull"],
      ["kellari", "barrel"], ["kellari", "jars"],
      ["tahtitorni", "telescope"], ["tahtitorni", "starJar"], ["tahtitorni", "chart"],
      ["makuuhuone", "toybox"], ["makuuhuone", "babyDragon"], ["kylpyhuone", "tub"], ["kylpyhuone", "cabinet"]
    ];
    /* key hiding spots across the house (assignQuest picks 5). clue/icon kept for flavour */
    var keySpots = [
      { room: "olohuone", id: "picture", clue: "avain on taulun takana.", icon: "ic_picture" },
      { room: "olohuone", id: "rug", clue: "avain on maton alla.", icon: "ic_rug" },
      { room: "kasvihuone", id: "pots", clue: "avain on kukan ruukussa.", icon: "ic_plant" },
      { room: "kirjasto", id: "shelfBig", clue: "avain on kirjan takana.", icon: "ic_book" },
      { room: "ullakko", id: "musicbox", clue: "avain on soittorasiassa.", icon: "ic_musicbox" },
      { room: "ullakko", id: "rockhorse", clue: "avain on keinuhevosen alla.", icon: "ic_horse" },
      { room: "kellari", id: "barrel", clue: "avain on tynnyrissä.", icon: "ic_barrel" },
      { room: "keittio", id: "cupboard", clue: "avain on kaapissa.", icon: "ic_cup" },
      { room: "paja", id: "bench", clue: "avain on työpöydällä.", icon: "ic_bench" },
      { room: "luuhuone", id: "sandpit", clue: "avain on hiekassa.", icon: "ic_sand" },
      { room: "makuuhuone", id: "drawer", clue: "avain on lipastossa.", icon: "ic_drawer" },
      { room: "makuuhuone", id: "toybox", clue: "avain on lelulaatikossa.", icon: "ic_toy" },
      { room: "kylpyhuone", id: "cabinet", clue: "avain on kylpykaapissa.", icon: "ic_cabinet" },
      { room: "tahtitorni", id: "starJar", clue: "avain on tähtipurkissa.", icon: "ic_jar" }
    ];
    /* candidate mouse niches */
    var mouseNiches = [
      ["keittio", "mousehole"], ["keittio", "cupboard"], ["olohuone", "shelf"], ["olohuone", "plant"],
      ["kirjasto", "chair"], ["kasvihuone", "pots"], ["paja", "bench"], ["paja", "toolboard"],
      ["ullakko", "crates"], ["luuhuone", "sandpit"], ["kellari", "jars"], ["eteinen", "coatrack"],
      ["makuuhuone", "slippers"], ["kylpyhuone", "tub"]
    ];
    var treasures = [
      { id: "tr_coins", nimi: "kultakolikot" }, { id: "tr_starmap", nimi: "tähtikartta" },
      { id: "tr_egg", nimi: "lohikäärmeenmuna" }, { id: "tr_hat", nimi: "hassu hattu" },
      { id: "tr_pearl", nimi: "helmi" }, { id: "tr_ship", nimi: "lelulaiva" },
      { id: "tr_candy", nimi: "karkkipussi" }, { id: "tr_wand", nimi: "taikasauva" }
    ];

    function key(room, id) { return room + "/" + id; }
    /* randomly assign the 9 hidden items; returns the plan the engine drives */
    function assignQuest() {
      var assign = {}, i;
      function add(room, id, type) { var k = key(room, id); (assign[k] = assign[k] || []).push(type); }
      var stars = util.pickDistinct(starNiches, 5);
      for (i = 0; i < stars.length; i++) { add(stars[i][0], stars[i][1], "star"); }
      var keys = util.pickDistinct(keySpots, 5);           /* the 5-key quest */
      for (i = 0; i < keys.length; i++) { add(keys[i].room, keys[i].id, "key"); }
      var mice = util.pickDistinct(mouseNiches, 3);
      for (i = 0; i < mice.length; i++) { add(mice[i][0], mice[i][1], "mouse"); }
      return { assign: assign, keyHint: "Etsi myös 5 avainta! Ne avaavat kellarin arkun.", treasure: util.pick(treasures) };
    }

    function selfTest(ok, eq) {
      var i, r, b;
      eq(rooms.length, 12, "salahuone 12 rooms");
      /* every nav target is a real room */
      for (r in nav) { if (!nav.hasOwnProperty(r)) continue; for (b in nav[r]) { if (!nav[r].hasOwnProperty(b)) continue; ok(rooms.indexOf(nav[r][b]) >= 0, "nav target real: " + r + "." + b); } }
      ok(starNiches.length >= 22, ">=22 star niches (" + starNiches.length + ")");
      ok(keySpots.length >= 10, ">=10 key spots (" + keySpots.length + ")");
      ok(mouseNiches.length >= 12, ">=12 mouse niches");
      eq(treasures.length, 8, "8 treasures");
      /* every niche references a room that exists */
      for (i = 0; i < starNiches.length; i++) { ok(rooms.indexOf(starNiches[i][0]) >= 0, "star niche room real: " + starNiches[i][0]); }
      for (i = 0; i < keySpots.length; i++) { ok(rooms.indexOf(keySpots[i].room) >= 0, "key spot room real: " + keySpots[i].room); }
      for (i = 0; i < mouseNiches.length; i++) { ok(rooms.indexOf(mouseNiches[i][0]) >= 0, "mouse niche room real: " + mouseNiches[i][0]); }
      /* assignQuest places exactly 5 stars, 5 keys, 3 mice */
      for (i = 0; i < 60; i++) {
        var q = assignQuest(), stars = 0, keys = 0, mice = 0, k;
        for (k in q.assign) { if (!q.assign.hasOwnProperty(k)) continue; var a = q.assign[k], j; for (j = 0; j < a.length; j++) { if (a[j] === "star") stars++; else if (a[j] === "key") keys++; else if (a[j] === "mouse") mice++; } }
        eq(stars, 5, "quest 5 stars"); eq(keys, 5, "quest 5 keys"); eq(mice, 3, "quest 3 mice");
        ok(!!q.keyHint && !!q.treasure, "quest has key hint + treasure");
      }
    }

    return {
      rooms: rooms, nav: nav, react: react, lights: lights,
      starNiches: starNiches, keySpots: keySpots, mouseNiches: mouseNiches, treasures: treasures,
      key: key, assignQuest: assignQuest, selfTest: selfTest
    };
  })();

  /* ================= 09 · Ohjaamo (spaceship cockpit) ================= */
  var ohjaamo = (function () {
    /* where the map screen is flying to; cycles forever */
    var destinations = [
      { id: "kuu", nimi: "Kuu", vari: "#cfd3e6", rengas: false },
      { id: "mars", nimi: "Mars", vari: "#e8743f", rengas: false },
      { id: "jupiter", nimi: "Jupiter", vari: "#e0b07a", rengas: false },
      { id: "saturnus", nimi: "Saturnus", vari: "#ffd98a", rengas: true },
      { id: "neptunus", nimi: "Neptunus", vari: "#5a8dff", rengas: false },
      { id: "karkkiplaneetta", nimi: "Karkkiplaneetta", vari: "#ff8ac6", rengas: true }
    ];
    var radio = [
      { nimi: "HILJAA", sounds: [] },
      { nimi: "AVARUUS FM", sounds: ["note_lo", "note_mid", "note_hi", "note_mid"] },
      { nimi: "KANA FM", sounds: ["cluck", "cluck", "cluck"], chicken: 0.5 },
      { nimi: "DINO FM", sounds: ["roar", "toks", "roar"] },
      { nimi: "ROBO FM", sounds: ["beep", "beep", "whir"] }
    ];
    var lights = [
      { hex: "#7dffb0", nimi: "VIHREÄ" }, { hex: "#7cc0ff", nimi: "SININEN" },
      { hex: "#ffd264", nimi: "KELTAINEN" }, { hex: "#ff7ab6", nimi: "PINKKI" },
      { hex: "#c3a0ff", nimi: "VIOLETTI" }
    ];
    var starStyles = ["VALKOISET", "VÄRIKKÄÄT", "KULTAISET", "ISOT"];
    var numbers = ["YKSI", "KAKSI", "KOLME", "NELJÄ", "VIISI", "KUUSI"];
    var planetNames = ["PALLERO", "TÄPLIS", "HYMYPLANEETTA", "PULLAPLANEETTA", "KUPLA", "PIPARI", "NAPPULA"];
    var idle = ["HEI ASTRONAUTTI!", "KAIKKI KUNNOSSA", "PAINA NAPPEJA!", "MATKA JATKUU...", "KATSO IKKUNASTA!"];
    var chance = { button: 0.12, sw: 0.1, keypad: 0.06, toot: 0.35, hyper: 0.25, mystery: 0.35, music: 0.12 };
    /* the guarded red button: dino comes with probability p, and for sure after `pity` misses */
    var dino = { p: 0.45, pity: 2 };
    function dinoComes(misses, roll) { return misses >= dino.pity || roll < dino.p; }
    /* travel progress gained per ms at throttle thr (0..1) and hyper boost h (0..1) */
    function travel(dtMs, thr, h) { return dtMs * (0.2 + 0.8 * thr + 3 * h) / 60000; }
    function selfTest(ok, eq) {
      var i, k;
      ok(destinations.length >= 4, "ohjaamo >=4 destinations");
      for (i = 0; i < destinations.length; i++) { ok(/^#[0-9a-f]{6}$/.test(destinations[i].vari), "ohjaamo dest colour " + destinations[i].id); }
      for (i = 0; i < lights.length; i++) { ok(/^#[0-9a-f]{6}$/.test(lights[i].hex), "ohjaamo light hex " + i); }
      eq(numbers.length, 6, "ohjaamo keypad 1-6");
      eq(radio[0].sounds.length, 0, "radio station 0 is silent");
      for (i = 1; i < radio.length; i++) { ok(radio[i].sounds.length > 0, "radio station has a jingle " + radio[i].nimi); }
      for (k in chance) { if (chance.hasOwnProperty(k)) { ok(chance[k] > 0 && chance[k] < 1, "chance in (0,1) " + k); } }
      /* the dino can never be dodged forever */
      ok(dinoComes(dino.pity, 0.99), "dino guaranteed after pity misses");
      ok(!dinoComes(0, 0.99), "dino not on a high roll with no misses");
      ok(dinoComes(0, 0.0), "dino on a low roll");
      /* full throttle reaches a destination in about a minute, idle in a few minutes */
      var full = 0, slow = 0;
      for (i = 0; i < 60; i++) { full += travel(1000, 1, 0); slow += travel(1000, 0, 0); }
      ok(full >= 0.9 && full <= 1.1, "full throttle ~60 s per destination (" + full + ")");
      ok(slow > 0 && slow < 0.25, "idle drift is slow but moving (" + slow + ")");
    }
    return {
      destinations: destinations, radio: radio, lights: lights, starStyles: starStyles,
      numbers: numbers, planetNames: planetNames, idle: idle, chance: chance, dino: dino,
      dinoComes: dinoComes, travel: travel, selfTest: selfTest
    };
  })();

  /* ================= 10 · Avaruuslento (lane shooter) ================= */
  var avaruuslento = (function () {
    /* things that fly at the ship. hp = hits needed; from = first level it appears */
    var things = [
      { id: "asteroidi", nimi: "asteroidi", hp: 1, from: 1, w: 1.0 },
      { id: "meteori", nimi: "meteori", hp: 1, from: 2, w: 0.8, fast: 1.25 },
      { id: "sukka", nimi: "avaruussukka", hp: 1, from: 3, w: 0.5 },
      { id: "ankka", nimi: "kumiankka", hp: 1, from: 3, w: 0.5 },
      { id: "jattikivi", nimi: "jättikivi", hp: 2, from: 4, w: 0.6 },
      { id: "banaani", nimi: "avaruusbanaani", hp: 1, from: 5, w: 0.5 }
    ];
    var MAX_LIVES = 3;
    function lanesFor(level) { return level >= 4 ? 5 : 3; }
    /* lane centre y's in the 1024x600 stage (play area 96..512) */
    function laneYs(n) {
      var top = 96, bottom = 512, h = (bottom - top) / n, out = [], i;
      for (i = 0; i < n; i++) { out.push(Math.round(top + h * (i + 0.5))); }
      return out;
    }
    /* px per ms: slow start, gentle ramp, capped */
    function speedFor(level) { return Math.min(0.30, 0.12 + 0.017 * (level - 1)); }
    /* ms between spawns */
    function spawnEveryFor(level) { return Math.max(800, 2500 - 170 * (level - 1)); }
    /* hits needed to clear the level */
    function targetFor(level) { return 4 + 2 * level; }
    /* from level 6 a second thing may come at the same time (never in every lane) */
    function doubleChance(level) { return level < 6 ? 0 : Math.min(0.45, 0.12 * (level - 5)); }
    function typesFor(level) {
      var out = [], i;
      for (i = 0; i < things.length; i++) { if (things[i].from <= level) out.push(things[i]); }
      return out;
    }
    /* weighted pick with an injectable roll in [0,1) so tests are deterministic */
    function pickThing(level, roll) {
      var ts = typesFor(level), sum = 0, i, acc = 0;
      for (i = 0; i < ts.length; i++) sum += ts[i].w;
      var r = (roll == null ? Math.random() : roll) * sum;
      for (i = 0; i < ts.length; i++) { acc += ts[i].w; if (r < acc) return ts[i]; }
      return ts[ts.length - 1];
    }
    /* what to spawn: "star" (collect), "heart" (extra life) or a thing */
    function spawnKind(level, lives, roll) {
      roll = (roll == null ? Math.random() : roll);
      if (lives < MAX_LIVES && level >= 3 && roll < 0.05) return "heart";
      if (roll < 0.22) return "star";
      return "thing";
    }

    /* ---- daily records: { "YYYY-MM-DD": best level that day } ---- */
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    function dayKey(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
    function record(days, key, level) {
      var out = {}, k, keys = [];
      for (k in days) { if (days.hasOwnProperty(k)) out[k] = days[k]; }
      if (!out[key] || level > out[key]) out[key] = level;
      for (k in out) { if (out.hasOwnProperty(k)) keys.push(k); }
      keys.sort();
      while (keys.length > 60) { delete out[keys.shift()]; }     /* keep ~2 months */
      return out;
    }
    /* today's best, the previous play day's best, the all-time best and the recent days */
    function summary(days, todayKey) {
      var keys = [], k, i, best = 0, prevKey = null;
      for (k in days) { if (days.hasOwnProperty(k)) keys.push(k); }
      keys.sort();
      for (i = 0; i < keys.length; i++) {
        if (days[keys[i]] > best) best = days[keys[i]];
        if (keys[i] < todayKey) prevKey = keys[i];
      }
      var recent = [];
      for (i = Math.max(0, keys.length - 5); i < keys.length; i++) recent.push({ key: keys[i], level: days[keys[i]] });
      var today = days[todayKey] || 0, prev = prevKey ? days[prevKey] : 0;
      return { today: today, prevKey: prevKey, prev: prev, best: best, recent: recent, improved: !!(prevKey && today > prev) };
    }
    /* "2026-12-05" relative to today -> "eilen" / "5.12." */
    function dayLabel(key, todayKey) {
      if (key === todayKey) return "tänään";
      var p = key.split("-"), t = todayKey.split("-");
      var a = new Date(+p[0], +p[1] - 1, +p[2]), b = new Date(+t[0], +t[1] - 1, +t[2]);
      var diff = Math.round((b - a) / 86400000);
      if (diff === 1) return "eilen";
      return (+p[2]) + "." + (+p[1]) + ".";
    }

    function selfTest(ok, eq) {
      var l, i;
      eq(lanesFor(1), 3, "lento: 3 lanes at start"); eq(lanesFor(4), 5, "lento: 5 lanes from level 4");
      eq(laneYs(3).length, 3, "laneYs 3"); eq(laneYs(5).length, 5, "laneYs 5");
      for (l = 1; l < 30; l++) {
        ok(speedFor(l + 1) >= speedFor(l), "speed never drops " + l);
        ok(spawnEveryFor(l + 1) <= spawnEveryFor(l), "spawn gap never grows " + l);
        ok(targetFor(l + 1) > targetFor(l), "target grows " + l);
        ok(speedFor(l) <= 0.30 && spawnEveryFor(l) >= 800, "difficulty capped " + l);
        ok(typesFor(l).length >= 1, "something to shoot at level " + l);
        ok(doubleChance(l) < 0.5, "double spawn stays rare " + l);
      }
      ok(1024 / speedFor(1) > 7000, "level 1 is slow (>7 s to cross)");
      eq(typesFor(1).length, 1, "only asteroids on level 1");
      for (i = 0; i < 100; i++) { ok(pickThing(2, i / 100).from <= 2, "pickThing respects unlocks"); }
      eq(spawnKind(1, 3, 0.01), "star", "no hearts on level 1");
      eq(spawnKind(5, 2, 0.01), "heart", "heart when a life is missing");
      eq(spawnKind(5, 3, 0.01), "star", "no heart at full lives");
      eq(spawnKind(5, 3, 0.9), "thing", "mostly things");
      /* records */
      eq(dayKey(new Date(2026, 0, 5)), "2026-01-05", "dayKey pads");
      var d = record({}, "2026-12-05", 4);
      d = record(d, "2026-12-06", 3); d = record(d, "2026-12-06", 5); d = record(d, "2026-12-06", 2);
      eq(d["2026-12-06"], 5, "record keeps the day's best");
      var s = summary(d, "2026-12-06");
      eq(s.today, 5, "summary today"); eq(s.prev, 4, "summary previous day"); eq(s.best, 5, "summary best");
      ok(s.improved, "5 after 4 is an improvement");
      eq(summary(d, "2026-12-07").today, 0, "nothing played yet today");
      eq(summary(d, "2026-12-07").prevKey, "2026-12-06", "previous play day");
      ok(!summary({}, "2026-12-06").improved, "first ever day is not 'improved'");
      eq(dayLabel("2026-12-05", "2026-12-06"), "eilen", "yesterday label");
      eq(dayLabel("2026-11-30", "2026-12-01"), "eilen", "yesterday across a month");
      eq(dayLabel("2026-12-01", "2026-12-06"), "1.12.", "older date label");
      var big = {}, y, m;
      for (i = 0; i < 80; i++) { y = 2025 + Math.floor(i / 28); m = 1 + (i % 28); big = record(big, y + "-01-" + pad(m), 1); }
      var n = 0, k; for (k in big) { if (big.hasOwnProperty(k)) n++; }
      ok(n <= 60, "records are pruned to 60 days");
    }
    return {
      things: things, MAX_LIVES: MAX_LIVES, lanesFor: lanesFor, laneYs: laneYs, speedFor: speedFor,
      spawnEveryFor: spawnEveryFor, targetFor: targetFor, doubleChance: doubleChance, typesFor: typesFor,
      pickThing: pickThing, spawnKind: spawnKind, dayKey: dayKey, record: record, summary: summary,
      dayLabel: dayLabel, selfTest: selfTest
    };
  })();

  /* ================= 11 · Muistipeli (memory match) ================= */
  var muisti = (function () {
    /* card faces; each id maps to a little inline-SVG creature on the page */
    var items = ["kissa", "koira", "pollo", "kala", "mehilainen", "sammakko",
                 "kettu", "karhu", "leijona", "pingviini", "etana", "ankka",
                 "dino", "raketti", "planeetta", "tulivuori", "tahti", "kukka", "puu", "sieni"];
    /* difficulty: how many pairs, and the column count for the grid */
    var levels = [
      { id: "helppo", pairs: 6, cols: 4 },   /* 12 cards -> 4 x 3 */
      { id: "vaikea", pairs: 8, cols: 4 }    /* 16 cards -> 4 x 4 */
    ];
    function levelById(id) {
      for (var i = 0; i < levels.length; i++) { if (levels[i].id === id) { return levels[i]; } }
      return levels[0];
    }
    /* a shuffled deck: `pairs` distinct faces, each appearing exactly twice */
    function deck(pairs) {
      var chosen = util.pickDistinct(items, pairs), cards = [], i;
      for (i = 0; i < chosen.length; i++) { cards.push({ id: chosen[i] }); cards.push({ id: chosen[i] }); }
      return util.shuffle(cards);
    }
    function selfTest(ok, eq) {
      var i, j, L, d, counts, id, n, k;
      ok(items.length >= 12, "muisti: enough faces for the hardest level");
      for (i = 0; i < items.length; i++) {
        for (j = i + 1; j < items.length; j++) { ok(items[i] !== items[j], "muisti: face ids unique (" + items[i] + ")"); }
      }
      for (L = 0; L < levels.length; L++) {
        ok(levels[L].pairs * 2 <= items.length * 2, "muisti: level fits the face pool " + levels[L].id);
        for (k = 0; k < 50; k++) {
          d = deck(levels[L].pairs);
          eq(d.length, levels[L].pairs * 2, "muisti: deck size " + levels[L].id);
          counts = {};
          for (i = 0; i < d.length; i++) {
            ok(items.indexOf(d[i].id) >= 0, "muisti: card is a known face " + d[i].id);
            counts[d[i].id] = (counts[d[i].id] || 0) + 1;
          }
          n = 0;
          for (id in counts) { if (counts.hasOwnProperty(id)) { eq(counts[id], 2, "muisti: face appears exactly twice " + id); n++; } }
          eq(n, levels[L].pairs, "muisti: distinct face count " + levels[L].id);
        }
      }
      eq(levelById("vaikea").pairs, 8, "muisti: levelById");
      eq(levelById("nope").id, "helppo", "muisti: levelById default");
    }
    return { items: items, levels: levels, levelById: levelById, deck: deck, selfTest: selfTest };
  })();

  /* ================= 12 · Sokkelo (maze) ================= */
  var sokkelo = (function () {
    var levels = [
      { id: "helppo", rows: 6, cols: 9 },
      { id: "keski", rows: 8, cols: 12 },
      { id: "vaikea", rows: 10, cols: 15 },
      { id: "jatti", rows: 12, cols: 19 }
    ];
    function levelById(id) { for (var i = 0; i < levels.length; i++) { if (levels[i].id === id) { return levels[i]; } } return levels[0]; }
    /* perfect maze via iterative recursive-backtracker; rng() -> [0,1) injectable */
    function generate(rows, cols, rng) {
      rng = rng || Math.random;
      var cells = [], r, c;
      for (r = 0; r < rows; r++) { cells[r] = []; for (c = 0; c < cols; c++) { cells[r][c] = { n: true, e: true, s: true, w: true, v: false }; } }
      var stack = []; r = 0; c = 0; cells[0][0].v = true; var visited = 1, total = rows * cols;
      while (visited < total) {
        var nb = [];
        if (r > 0 && !cells[r - 1][c].v) { nb.push([r - 1, c, "n", "s"]); }
        if (c < cols - 1 && !cells[r][c + 1].v) { nb.push([r, c + 1, "e", "w"]); }
        if (r < rows - 1 && !cells[r + 1][c].v) { nb.push([r + 1, c, "s", "n"]); }
        if (c > 0 && !cells[r][c - 1].v) { nb.push([r, c - 1, "w", "e"]); }
        if (nb.length) {
          var p = nb[Math.floor(rng() * nb.length)];
          cells[r][c][p[2]] = false; cells[p[0]][p[1]][p[3]] = false;
          stack.push([r, c]); r = p[0]; c = p[1]; cells[r][c].v = true; visited++;
        } else { var b = stack.pop(); r = b[0]; c = b[1]; }
      }
      return { rows: rows, cols: cols, cells: cells, start: [0, 0], goal: [rows - 1, cols - 1] };
    }
    /* can the player step from (r,c) in dir? (wall open AND inside the grid) */
    function open(maze, r, c, dir) {
      var cell = maze.cells[r][c];
      if (dir === "n") { return r > 0 && !cell.n; }
      if (dir === "s") { return r < maze.rows - 1 && !cell.s; }
      if (dir === "e") { return c < maze.cols - 1 && !cell.e; }
      if (dir === "w") { return c > 0 && !cell.w; }
      return false;
    }
    function openCount(maze, r, c) {
      var n = 0, cell = maze.cells[r][c];
      if (!cell.n) { n++; } if (!cell.e) { n++; } if (!cell.s) { n++; } if (!cell.w) { n++; }
      return n;
    }
    function selfTest(ok, eq) {
      function mkrng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
      var L, k, maze, rows, cols, r, c;
      for (L = 0; L < levels.length; L++) {
        for (k = 0; k < 15; k++) {
          rows = levels[L].rows; cols = levels[L].cols;
          maze = generate(rows, cols, mkrng(L * 100 + k + 1));
          eq(maze.cells.length, rows, "sokkelo rows " + levels[L].id);
          eq(maze.cells[0].length, cols, "sokkelo cols " + levels[L].id);
          var allv = true, openEdges = 0;
          for (r = 0; r < rows; r++) {
            for (c = 0; c < cols; c++) {
              if (!maze.cells[r][c].v) { allv = false; }
              if (c < cols - 1 && !maze.cells[r][c].e) { openEdges++; }
              if (r < rows - 1 && !maze.cells[r][c].s) { openEdges++; }
            }
          }
          ok(allv, "sokkelo every cell reached " + levels[L].id);
          eq(openEdges, rows * cols - 1, "sokkelo is a perfect maze (tree) " + levels[L].id);
          ok(maze.cells[0][0].n && maze.cells[0][0].w, "sokkelo outer wall at corner intact");
          /* BFS: goal reachable from start */
          var seen = {}, q = [[0, 0]], found = false, dirs = [["n", -1, 0], ["s", 1, 0], ["e", 0, 1], ["w", 0, -1]], d, cur, nr, nc, key;
          seen["0,0"] = 1;
          while (q.length) {
            cur = q.shift();
            if (cur[0] === rows - 1 && cur[1] === cols - 1) { found = true; break; }
            for (d = 0; d < 4; d++) {
              if (open(maze, cur[0], cur[1], dirs[d][0])) {
                nr = cur[0] + dirs[d][1]; nc = cur[1] + dirs[d][2]; key = nr + "," + nc;
                if (!seen[key]) { seen[key] = 1; q.push([nr, nc]); }
              }
            }
          }
          ok(found, "sokkelo solvable start->goal " + levels[L].id);
        }
      }
    }
    return { levels: levels, levelById: levelById, generate: generate, open: open, openCount: openCount, selfTest: selfTest };
  })();

  /* ================= 13 · Väritä numeroilla (colour by number) ================= */
  var varinumerot = (function () {
    /* palette: index 1..8 -> colour + Finnish name. 0 = blank (not part of the picture). */
    var palette = [
      { n: 1, hex: "#e03131", nimi: "punainen" },
      { n: 2, hex: "#f76707", nimi: "oranssi" },
      { n: 3, hex: "#ffd43b", nimi: "keltainen" },
      { n: 4, hex: "#2f9e44", nimi: "vihreä" },
      { n: 5, hex: "#1c7ed6", nimi: "sininen" },
      { n: 6, hex: "#8a5a2b", nimi: "ruskea" },
      { n: 7, hex: "#e64980", nimi: "pinkki" },
      { n: 8, hex: "#343a40", nimi: "musta" }
    ];
    /* pictures as rows of digit-strings; each digit is a palette index (0 = empty) */
    var pics = [
      /* nature + hearts */
      { name: "sydän", rows: ["011001100", "111111110", "111111110", "111111110", "011111100", "001111000", "000110000"] },
      { name: "kukka", rows: ["000777000", "077777700", "077737700", "077777700", "000777000", "000040000", "000040000", "000444000"] },
      { name: "puu",   rows: ["000444000", "004444400", "044444440", "044444440", "004444400", "000060000", "000060000", "000666000", "000000000"] },
      { name: "sieni", rows: ["000111000", "011111110", "111101111", "110111011", "000333000", "000333000", "000000000"] },
      { name: "aurinko", rows: ["000020000", "020000020", "003333300", "033333330", "233333332", "033333330", "003333300", "020000020", "000020000"] },
      /* food */
      { name: "omena", rows: ["000060000", "000064400", "011111100", "111111110", "111111110", "111111110", "011111100", "001111000"] },
      /* animals */
      { name: "kala",  rows: ["00000000000", "00555555500", "05555555550", "55555555585", "05555555550", "00555555500", "00000000000"] },
      { name: "ankka", rows: ["00000000000", "00333000000", "03333300000", "23383300000", "03333330000", "03333333300", "03333333300", "00022002000"] },
      { name: "perhonen", rows: ["00000000000", "07700077000", "77770777700", "07788877000", "77770777700", "07700077000", "00000000000"] },
      /* dinos */
      { name: "dino",  rows: ["0044000000000", "0484000000000", "0044000000000", "0044444440000", "0444444444400", "4444444444440", "0444444444444", "0440044004400", "0440044000000"] },
      /* space */
      { name: "tähti", rows: ["0003000", "0033300", "0333330", "3333333", "0333330", "0033300", "0003000"] },
      { name: "raketti", rows: ["000010000", "000111000", "001111100", "001151100", "001111100", "001111100", "001111100", "021111120", "221111122", "000333000", "000030000"] },
      { name: "planeetta", rows: ["00000000000", "00055550000", "00555555000", "33555555330", "00555555000", "00055550000", "00000000000"] },
      { name: "kuu",   rows: ["000333000", "003300000", "033000000", "330000000", "330000000", "330000000", "033000000", "003300000", "000333000"] },
      { name: "timantti", rows: ["000050000", "000555000", "005555500", "055555550", "005555500", "000555000", "000050000"] },
      /* volcano */
      { name: "tulivuori", rows: ["00000000000", "00002200000", "00001100000", "00066666000", "00666166600", "06666166660", "66666166666", "00000000000"] }
    ];
    function colorOf(n) { for (var i = 0; i < palette.length; i++) { if (palette[i].n === n) { return palette[i]; } } return null; }
    /* parse a pic into {w,h,grid:[[int]], colors:[n...], total} */
    function parse(pic) {
      var grid = [], colors = [], total = 0, r, c, row, v, seen = {};
      for (r = 0; r < pic.rows.length; r++) {
        row = [];
        for (c = 0; c < pic.rows[r].length; c++) {
          v = pic.rows[r].charAt(c) - 0;
          row.push(v);
          if (v > 0) { total++; if (!seen[v]) { seen[v] = 1; colors.push(v); } }
        }
        grid.push(row);
      }
      colors.sort(function (a, b) { return a - b; });
      return { name: pic.name, w: pic.rows[0].length, h: pic.rows.length, grid: grid, colors: colors, total: total };
    }
    function selfTest(ok, eq) {
      var i, p, g, c, r, v;
      ok(pics.length >= 4, "varinumerot: enough pictures");
      eq(palette.length, 8, "varinumerot: 8 palette colours");
      for (i = 0; i < palette.length; i++) { ok(/^#[0-9a-f]{6}$/.test(palette[i].hex), "varinumerot: hex " + palette[i].n); }
      for (i = 0; i < pics.length; i++) {
        p = pics[i]; g = parse(p);
        /* every row the same width */
        for (r = 0; r < p.rows.length; r++) { eq(p.rows[r].length, g.w, "varinumerot: row width " + p.name + " r" + r); }
        ok(g.total > 0, "varinumerot: picture has cells " + p.name);
        ok(g.colors.length >= 1, "varinumerot: picture uses colours " + p.name);
        /* every used colour is a real palette index */
        for (c = 0; c < g.colors.length; c++) { ok(colorOf(g.colors[c]) !== null, "varinumerot: colour in palette " + g.colors[c]); }
        /* every digit 0..8 */
        for (r = 0; r < g.grid.length; r++) { for (v = 0; v < g.grid[r].length; v++) { ok(g.grid[r][v] >= 0 && g.grid[r][v] <= 8, "varinumerot: digit range " + p.name); } }
      }
    }
    return { palette: palette, pics: pics, colorOf: colorOf, parse: parse, selfTest: selfTest };
  })();

  /* ================= 14 · Ohjaa hirviö (program the creature) ================= */
  var ohjaa = (function () {
    var levels = [
      { id: "helppo", rows: 5, cols: 6, obst: 4 },
      { id: "keski", rows: 6, cols: 8, obst: 8 },
      { id: "vaikea", rows: 7, cols: 9, obst: 13 }
    ];
    var DELTA = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };
    function levelById(id) { for (var i = 0; i < levels.length; i++) { if (levels[i].id === id) { return levels[i]; } } return levels[0]; }
    function key(r, c) { return r + "," + c; }
    function reachable(rows, cols, obst, start, goal) {
      var seen = {}, q = [start], dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]], d, cur, nr, nc, k;
      seen[key(start[0], start[1])] = 1;
      while (q.length) {
        cur = q.shift();
        if (cur[0] === goal[0] && cur[1] === goal[1]) { return true; }
        for (d = 0; d < 4; d++) {
          nr = cur[0] + dirs[d][0]; nc = cur[1] + dirs[d][1]; k = key(nr, nc);
          if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) { continue; }
          if (obst[k]) { continue; }
          if (!seen[k]) { seen[k] = 1; q.push([nr, nc]); }
        }
      }
      return false;
    }
    function generate(level, rng) {
      rng = rng || Math.random;
      var rows = level.rows, cols = level.cols, start = [0, 0], goal = [rows - 1, cols - 1];
      var tries, obst, placed, n, r, c, k;
      for (tries = 0; tries < 200; tries++) {
        obst = {}; placed = 0;
        while (placed < level.obst) {
          r = Math.floor(rng() * rows); c = Math.floor(rng() * cols); k = key(r, c);
          if ((r === start[0] && c === start[1]) || (r === goal[0] && c === goal[1]) || obst[k]) { continue; }
          obst[k] = 1; placed++;
        }
        if (reachable(rows, cols, obst, start, goal)) {
          var list = [];
          for (k in obst) { if (obst.hasOwnProperty(k)) { var p = k.split(","); list.push([+p[0], +p[1]]); } }
          return { rows: rows, cols: cols, start: start, goal: goal, obst: obst, obstacles: list };
        }
      }
      /* fallback: no obstacles (always solvable) */
      return { rows: rows, cols: cols, start: start, goal: goal, obst: {}, obstacles: [] };
    }
    /* run a program (array of "up"/"down"/"left"/"right"); returns the path + whether the goal was reached */
    function simulate(maze, program) {
      var pos = [maze.start[0], maze.start[1]], path = [[pos[0], pos[1]]], i, d, nr, nc;
      for (i = 0; i < program.length; i++) {
        d = DELTA[program[i]]; if (!d) { continue; }
        nr = pos[0] + d[0]; nc = pos[1] + d[1];
        if (nr >= 0 && nc >= 0 && nr < maze.rows && nc < maze.cols && !maze.obst[key(nr, nc)]) { pos = [nr, nc]; }
        path.push([pos[0], pos[1]]);
      }
      return { path: path, reached: (pos[0] === maze.goal[0] && pos[1] === maze.goal[1]) };
    }
    function selfTest(ok, eq) {
      function mkrng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
      var L, kk, m, i;
      for (L = 0; L < levels.length; L++) {
        for (kk = 0; kk < 25; kk++) {
          m = generate(levels[L], mkrng(L * 1000 + kk + 1));
          eq(m.rows, levels[L].rows, "ohjaa rows " + levels[L].id);
          ok(!m.obst[key(0, 0)], "ohjaa start is free " + levels[L].id);
          ok(!m.obst[key(m.rows - 1, m.cols - 1)], "ohjaa goal is free " + levels[L].id);
          ok(reachable(m.rows, m.cols, m.obst, m.start, m.goal), "ohjaa generated level is solvable " + levels[L].id);
        }
      }
      /* simulate basics on an empty 3x3 */
      var flat = { rows: 3, cols: 3, start: [0, 0], goal: [2, 2], obst: {} };
      var res = simulate(flat, ["right", "right", "down", "down"]);
      ok(res.reached, "ohjaa simulate reaches goal");
      eq(res.path.length, 5, "ohjaa path includes start + each step");
      /* a wall bump keeps position (can't leave the grid) */
      var r2 = simulate(flat, ["up", "left"]);
      eq(r2.path[r2.path.length - 1][0], 0, "ohjaa bump into edge stays put (row)");
      eq(r2.path[r2.path.length - 1][1], 0, "ohjaa bump into edge stays put (col)");
      /* an obstacle blocks */
      var blocked = { rows: 3, cols: 3, start: [0, 0], goal: [0, 2], obst: {} }; blocked.obst[key(0, 1)] = 1;
      ok(!simulate(blocked, ["right", "right"]).reached, "ohjaa obstacle blocks a straight run");
    }
    return { levels: levels, levelById: levelById, DELTA: DELTA, reachable: reachable, generate: generate, simulate: simulate, selfTest: selfTest };
  })();

  /* ================= 15 · Hirviöjuoksu (endless runner) ================= */
  var juoksu = (function () {
    var obstacles = [
      { id: "kivi", w: 46, h: 42 },
      { id: "kaktus", w: 40, h: 66 },
      { id: "tukki", w: 66, h: 36 }
    ];
    var foods = ["pizza", "hampurilainen", "taco", "karkki"];   /* eating one → fire-breath */
    var MAX_LIVES = 3;
    var FIRE_MS = 3600;
    /* world speed (px/ms) grows gently with distance, capped */
    function speedFor(d) { var s = 0.26 + d * 0.00008; return s > 0.60 ? 0.60 : s; }
    /* ms between obstacle spawns shrinks with distance, floored */
    function spawnGapFor(d) { var g = 1500 - d * 0.20; return g < 640 ? 640 : g; }
    function foodChance() { return 0.28; }   /* chance a spawn is food instead of an obstacle */
    function pickObstacle(roll) { return obstacles[Math.floor((roll == null ? Math.random() : roll) * obstacles.length)]; }
    function selfTest(ok, eq) {
      var d;
      ok(speedFor(0) < 0.32, "juoksu: starts gentle");
      for (d = 0; d < 60000; d += 800) {
        ok(speedFor(d + 800) >= speedFor(d), "juoksu: speed never drops @" + d);
        ok(spawnGapFor(d + 800) <= spawnGapFor(d), "juoksu: spawn gap never grows @" + d);
        ok(speedFor(d) <= 0.60 && spawnGapFor(d) >= 640, "juoksu: difficulty capped @" + d);
      }
      ok(obstacles.length >= 3 && foods.length >= 4, "juoksu: enough variety");
      ok(foodChance() > 0 && foodChance() < 1, "juoksu: food chance valid");
      var i; for (i = 0; i < 50; i++) { ok(pickObstacle(i / 50).id !== undefined, "juoksu: pickObstacle ok"); }
      ok(FIRE_MS > 1000 && MAX_LIVES >= 3, "juoksu: fire + lives sane");
    }
    return { obstacles: obstacles, foods: foods, MAX_LIVES: MAX_LIVES, FIRE_MS: FIRE_MS,
      speedFor: speedFor, spawnGapFor: spawnGapFor, foodChance: foodChance, pickObstacle: pickObstacle, selfTest: selfTest };
  })();

  var logic = {
    version: "1.7.0",
    util: util,
    tulivuori: tulivuori, muna: muna, luut: luut, tahdet: tahdet,
    taikapata: taikapata, salahuone: salahuone, raketti: raketti,
    hirviopaja: hirviopaja, ohjaamo: ohjaamo, avaruuslento: avaruuslento,
    muisti: muisti, sokkelo: sokkelo, varinumerot: varinumerot, ohjaa: ohjaa, juoksu: juoksu
  };
  return logic;
});

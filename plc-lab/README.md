# This repo holds my lab for PLC work

This lab helps me learn PLC work and `industrial automation`.
Later it helps me learn to keep `OT` (`operational technology`) safe.
It holds the road map, the jobs I build to learn, and a deck.
The deck holds `Anki` cards, and the tool checks each card with its source.
I add a commit here for each week of work.
That gives me a goal to aim for, not a lock.

## The road map has four steps

I start step 1, the soft PLC, now.

- This PC runs the `OpenPLC v4` runtime.
- A `Godot` `2D` plant that I built drives it through `Modbus TCP`.
- I call step 1 done when a `Godot` scene runs a program that I wrote.

Step 2, the first job, takes months 1 and 2.

- It builds the `Godot` sort line in `Structured Text` **and** in `ladder logic`.
- I call step 2 done when both forms sort each box right.
- At that point `projects/` holds the code and a short clip.

I start step 3, the real parts, in about 2 months.

- It runs `OpenPLC` on a `Raspberry Pi Pico 2`.
- The board drives real `24 V` buttons, a sensor, and lamps.
- The parts cost about 310 `PLN` in one go, and I have bought them.
- I call step 3 done when the sort line's `ST` code runs on the `Pico 2`.
- At that point the real `I/O` takes the place of the `Godot` plant.

I take step 4, `OT` safe work, next to steps 2 and 3.

- It aims to earn the `ISA/IEC 62443 Cybersecurity Fundamentals Specialist` cert.
- I call step 4 done when `ISA` grants the cert.

I learn the whole time with the `Automation` deck of `Anki` cards (`deck/`).
`anki-guard` gives that deck its own time cap.
The cap gives it 60 min on `Mon/Fri/Sat/Sun` and 20 min on `Tue-Thu`.

### Step 1 joins `OpenPLC v4` and a `Godot` plant

This step needs `Linux` and free tools, and that is all.
It needs no `Windows` and no paid plans.

- **[`Autonomy Logic`](https://autonomylogic.com) makes `OpenPLC v4`.**
  - `v3` hit its end of life, and its team shut its repo on 2026-04-04.
  - So you should skip guides from the days of `v3`.
  - The [runtime](https://github.com/autonomy-logic/openplc-runtime) team ships a `Docker` image for `amd64`, `arm64`, and `armv7`.
  - You can pull them from `ghcr.io/autonomy-logic/openplc-runtime`.
  - It has no web page like the one in `v3`.
  - Instead the editor sends its calls to an `HTTPS REST API` on `:8443`.
  - The runtime builds the program on the device.
  - The [editor](https://github.com/autonomy-logic/openplc-editor) ships a `Linux AppImage` for `x86-64` and `ARM64`.
  - It takes the code forms `LD`, `FBD`, `ST`, `SFC`, and `IL`.
  - Just the desktop editor takes `SFC`.
  - It speaks `Modbus TCP` as both server and client.
  - It speaks `Modbus RTU` as the `master`, plus `OPC UA`, `S7comm`, and `EtherCAT`.
  - `v4` lacks `DNP3` and `EtherNet/IP`.
  - [`user-docs`](https://github.com/autonomy-logic/user-docs) holds its docs.
- **`OpenPLC` plays the part of the `Modbus master`.**
  - The code adds the plant as a `Remote Device`.
  - That link needs `Modbus TCP`, `127.0.0.1:1502`, and `unit 1`.
  - Its `FC 2` groups read the plant's `discrete inputs` into `%IX`.
  - Its `FC 5` groups write `%QX` to the plant's coils.
  - [The docs for this link](https://github.com/Autonomy-Logic/user-docs/blob/main/docs/openplc-editor/communication/modbus/client.md) show the whole thing.
  - You must run the `Docker` box with `--network host`, as the install script does.
  - That flag lets it reach the plant on the `loopback`.
- **A `Godot` `2D` scene plays the part of the plant.**
  - The scene runs a `Modbus TCP` server for `remote I/O` on port 1502.
  - It does not take port 502, since that port needs root.
  - A client can't write `discrete inputs`.
  - So the plant can't play the part of the client.
  - It serves its `photo-eyes` and buttons as `discrete inputs` that a client can just read.
  - It takes the motors and the `diverter` as coils.
  - `Godot` lacks a `Modbus` add-on.
  - So the server takes the form of a small `GDScript` class.
  - That class wraps [`TCPServer`](https://docs.godotengine.org/en/stable/classes/class_tcpserver.html).
  - If no request comes in for `0.5 s`, the plant drops each coil to off.

### Step 2 builds the sort line

- A belt moves each box past a pair of `photo-eyes`.
- Each box has one of two heights.
- A `diverter` sends each tall box to a side belt.
- The line has start and stop keys.
- The stop key has the last word in each case.
- It keeps a count of each kind of box.
- I write the code twice.
- The first form, in `Structured Text`, has a `CASE` state `machine`.
- The next form, in `ladder logic`, has `seal-ins`, `timers`, and `edge detection`.
- `projects/sorting-line/` holds both forms, the `Modbus` map, and a short clip.
- `sim/` holds the plant.
- [`projects/sorting-line/`](projects/sorting-line/README.md) holds the map and the `OpenPLC` steps.

### Step 3 joins a `Pico 2` and real `24 V` `I/O`

- **A `Raspberry Pi Pico 2` runs the code, not a `Pi`.**
  - The `v4` runtime has no free `GPIO` code for a `Pi`.
  - The `OpenPLC` firm sells its `GPIO` code as a closed pack.
  - The free [`libgpiod` plug-in](https://github.com/Autonomy-Logic/openplc-runtime/pull/80) has not reached the main line.
  - The editor lists the `Raspberry Pico 2`.
  - For such boards the docs say this:
  - `"The firmware is uploaded directly to the board via USB"`.
  - [This page](https://github.com/Autonomy-Logic/user-docs/blob/main/docs/openplc-editor/hardware-configuration/board-selection.md) lists the boards.
- **The [`Pico 2` data sheet](https://datasheets.raspberrypi.com/pico/pico-2-datasheet.pdf) sets these rails.**
  - `GPIO` has a fixed `3.3 V`.
  - `VBUS` (pin 40) takes the `5 V` from `USB`.
  - `VBUS` feeds the relay coils.
- **These rules guide the wires.**
  - `24 V` lines reach the `Pico` through the `PC817` opto board and no way else.
  - The board's out side draws its juice from the `Pico`'s `3.3 V`.
  - The shop rates the board from `3.6 V` up.
  - So you should test one line on the bench first.
  - On the relay board, you take off the `JD-VCC jumper`.
  - Then `VBUS` feeds the coils (`JD-VCC`).
  - And the `3.3 V` pin feeds the `logic` (`VCC`).
  - A low bit turns the relay board's inputs on (`active-low`).
  - You must not join the `0 V` of the `24 V` side to the `Pico`'s `GND`.
  - The opto and relay boards split the two sides.
  - The sensor has a `PNP NO` out line.
  - Its out line feeds the `IN+` of an opto input.
  - Its `0 V` line feeds `IN-`.
- **I bought the parts on 2026-10-05 from two shops.**
  - No one shop has all of them.
  - They cost 310.60 `PLN` with the post.

I bought these parts from `Kamami`:

- I got one [`Raspberry Pi Pico 2 H`](https://kamami.pl/plytki-bazowe-z-rp2040-i-rp235x/1196679-raspberry-pi-pico-2-h-ze-zlaczami-rp2350-arm-cortex-m33-risc-v-hazard3.html) for 29.05 `PLN`.
  - The shop sends it with its pins in place.
- I got one [`PC817` opto board](https://kamami.pl/en/electronic-modules/1183108-pc817-module-with-8-optocouplers.html) for 11.67 `PLN`.
  - It has 8 lines and takes `3.6-24 V` in.
- I got one [relay board](https://kamami.pl/moduly-z-wyjsciami-mocy/1200540-modul-przekaznikow-4-kanaly-z-optoizolacja-10-a-250-v-ac-cewka-5-v-5902186331518.html) for 18.27 `PLN`.
  - It has 4 lines, opto guards, and `5 V` coils.
- I got one [`Kradex Z74J` box](https://kamami.pl/obudowy/1180010-z74j-ps-obudowa-plastikowa-5905275011629.html) for 16.84 `PLN`.
- I got one pack of [`F-F jumpers`](https://kamami.pl/przewody-f-f/204596--przewody-polaczeniowe-f-f-roznokolorowe-17-cm-40-szt-5906623440849.html) for 5.69 `PLN`.
  - The pack holds 40 wires, and each wire has a length of `17 cm`.
- I got `3 m` of [`16 AWG` wire](https://kamami.pl/przewody-jednozylowe/588149-przewod-jednozylowy-silikonowy-16awg-4m-czerwony-5906623475766.html) for 24.03 `PLN`.
  - The wire has a `silicone` skin, and the shop sells it `per metre`.
- I got 4 [`Wago 221-413`](https://kamami.pl/en/quick-couplers/1180759-compact-installation-coupler-3-wire-4mm-221-413-5906623436842.html) links for 11.60 `PLN`.
  - Each link joins 3 wires.
- I got one [`4-22 mm` step drill](https://kamami.pl/wiertla-do-metalu/1186564-wiertlo-stopniowe-4-22mm-yato-yt-44741-5906083013270.html) for 16.35 `PLN`.
  - It drills the holes in the lid.

I bought these parts from `JC Centrum`:

- I got one [`DR-30-24 PSU`](https://jccentrum.pl/produkt/zasilacz-na-szyne-dr-30-24-30w-24v-130a/) for 62.00 `PLN`.
  - It gives `24 V` at `1.3 A` and fits a `DIN` rail.
- I got one [`M12` sensor](https://jccentrum.pl/produkt/czujnik-zblizeniowy-indukcyjny-m12-pnp-no-sn-4/) for 27.00 `PLN`.
  - It has an `inductive`, `PNP NO` build, with `Sn 4 mm`.
- I got 2 [`XB5AA` push keys](https://jccentrum.pl/produkt/przycisk-sterowniczy-xb5az21-bistabilny-on-off-czarny/) for 30.00 `PLN`.
  - Each key has a spring that pulls it back.
  - Each key has a `22 mm` face.
  - I got a green `NO` key and a red `NC` key.
- I got one [`E-stop`](https://jccentrum.pl/produkt/przycisk-awaryjny-bezpieczenstwa-nonc-stop-22mm/) for 24.00 `PLN`.
  - It has a `22 mm` `mushroom` head and `NO+NC`.
- I got 2 [`AD16-22DS` lamps](https://jccentrum.pl/produkt/lampka-led-sygnalizacyjna-tablicowa-24v-ac-dc-ad16-22ds/) for 11.20 `PLN`.
  - They take `24 V AC/DC`, and I got a green one and a red one.

The post for both shops cost 22.90 `PLN`.
**The whole lot cost 310.60 `PLN`.**

The `Kamami` page for the relay board does not claim `3.3 V` drive.
`Botland`'s page for the same board does claim it.
So I test it on one line first, and then I wire the rest.

### Step 4 earns the `ISA/IEC 62443 Cybersecurity Fundamentals Specialist` cert

- The cert needs the course **`IC32`** and its test.
  - You can take the course in four forms.
  - The class form takes 2 days in a room.
  - `IC32V` gives you a live class on the web.
  - `IC32E` gives you 8 weeks of class on the web.
  - `IC32M` lets you set your own pace.
  - The course fee buys the test as well.
  - The test asks 90 `multiple-choice` things, and you get 2 hours.
  - You can take the test online.
  - It costs $1,728 for `ISA` folk who pay to join, and $2,160 for the rest.
  - The cert has no end date.
  - So you never have to earn it again.
  - [`ISA`](https://www.isa.org/certification/certificate-programs/cybersecurity) gives these facts.
- I list the three certs that come next.
  - They have the names `Risk Assessment`, `Design`, and `Maintenance Specialist`.
- With all four, you earn the rank of *`Expert`*.
- These links help you learn for free:
  - The [`CISA ICS Virtual Learning Portal`](https://www.cisa.gov/resources-tools/training/ics-virtual-learning-portal) has `100W` and the `210W` set.
  - [`ICS300`](https://www.cisa.gov/resources-tools/training/advanced-cybersecurity-industrial-control-systems-ics300) gives a free course too.
  - [`NIST SP 800-82r3`](https://doi.org/10.6028/NIST.SP.800-82r3) gives a free guide too.

## The deck holds 167 cards

`deck/<topic>.json` holds 167 cards in 7 themes.

- The first theme holds the core facts.
- The next one holds the `IEC 61131-3` code forms.
- Three more themes hold `ladder logic`, `Structured Text/SFC`, and field parts.
- The last two hold the wire codes and `OT` safe work.

Each card has these fields:

- `source` holds the `URL` that the card came from.
- `excerpt` holds a word-for-word quote from that page.
- That quote backs the claim on the card.
- `requires` may list the cards that you must do first.
  - The tutor, now in `~/src/tutor`, keeps such a card shut until then.
  - `Anki` skips that field.

The cards put each claim in new words.
Just the quote keeps the source's words.
The card shows that quote with a link to its source.

```bash
scripts/setup_dev.sh
.venv/bin/python -m plc_lab check   # this step checks that each quote sits in its source
.venv/bin/python -m plc_lab build   # this step makes `build/automation.apkg` (`Automation::<topic>`)
scripts/deploy.sh                   # this script runs check and build, then loads the deck into `anki-syncserver`
```

The tutor now has its own repo, `~/src/tutor`.
That repo keeps a copy of these cards in `subjects/automation/deck/`.
Its **Edit cards** view writes that copy, not this `deck/`.
So the two copies can lose sync.
You make an edit in the tutor.
The `Anki` package gets that edit once you copy it back here.
It does not get it till then.

`check` grabs each source once into `~/.cache/plc-lab/sources`.
It cuts the page down to plain text.
`pdftotext` does that job for each `PDF`.
Then that text must hold the quote.
`build` won't write a package while a quote is gone.
Each note keeps the same `id`.
So a fresh load puts the new text in the old cards.

## The code and cards have these terms of use

- The `MIT` terms in `LICENSE` set the rules for the code.
- The [`CC BY-SA 4.0`](https://creativecommons.org/licenses/by-sa/4.0/) terms set the rules for the text of the cards.
- I chose those terms since lots of quotes come from `Wikipedia`.
- Each quote from a site that is not `Wikipedia` has a short length.
- Each such quote gives the name of its source.
- Its own source still owns such a quote.
- Each card has a link to its source.

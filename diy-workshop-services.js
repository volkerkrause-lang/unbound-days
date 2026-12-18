const check = (question, answers, correct, explanations) => ({question, answers, correct, explanations});

const radiators = {
  id: 'radiators', title: 'Maintain your radiators', icon: 'radiator', medal: 'Warm Rooms', time: 40, difficulty: 'Beginner',
  intro: 'Learn to tell trapped air from poor flow, bleed a suitable water-filled radiator, and explain when a heating engineer is the better next step. Allow extra time for the system to cool.',
  principles: [
    'In wet central heating, a pump moves warm water from a heat source such as a boiler or heat pump to each radiator. The panel warms the room and the cooler water returns to be heated again. Electric radiators and oil-filled plug-in heaters do not use this circuit; never try to bleed them.',
    'Air rises and can collect at the top of a radiator, leaving that area cool while the bottom heats up. A widespread cold patch low down can point to sludge or poor circulation, though a cooler return end or a gradual fall in temperature may be normal.',
    'A thermostatic radiator valve (TRV) senses nearby room air and reduces water flow as the room reaches the setting. It does not turn the boiler on or make a cold room heat faster. A curtain or sofa can trap warm air around the head and make it close too soon.',
    'The lockshield limits flow through the radiator and is normally left at the installer’s setting. Balancing uses these settings to distribute flow so easy-to-reach radiators do not take too much at the expense of others. Bleeding removes air; it does not balance the system.',
    'The gauge on a sealed system shows water pressure, not radiator temperature. Some Worcester Bosch systems specify around 1–1.5 bar when cool, but use the range in your own manual. Open-vented systems are different and may not have a pressure gauge.'
  ],
  diagram: ['Heat source and pump', 'Flow to radiator', 'Bleed vent at top', 'TRV and lockshield control flow', 'Cooler water returns'],
  tools: [
    ['Matching bleed key', 'Fits the small square vent screw; some models use a slotted driver. Check the radiator instructions.', 'wrench'],
    ['Absorbent cloth or towel', 'Catches spray and protects the wall and floor.', 'cloth'],
    ['Shallow container', 'Catches drips below the outlet.', 'bucket'],
    ['Heating manual', 'Identifies user controls, normal cold pressure and when to call for help.', 'part'],
    ['Notebook or phone timer', 'Records which radiator warms first and where persistent cold spots occur.', 'measure']
  ],
  safety: [
    'Work only on a known water-filled radiator in your own controllable system. For communal heating, an unfamiliar installation or a rented property, check with building management or your landlord before touching valves.',
    'Switch space heating off at the normal controls and wait until the panel, pipes and nearby valves are cool. Turn the small vent screw only. Never undo its outer fitting, a pipe connection, the lockshield body or the whole vent.',
    'Do not take the boiler casing off, adjust gas fittings, drain or flush the system, or force a stuck valve. Seek a qualified heating engineer for repeated pressure loss, leaks, rusty valves or recurring air; use a Gas Safe registered engineer for work on a gas appliance.'
  ],
  video: {url:'https://www.youtube.com/watch?v=ZyLx3phQPW0', title:'How to bleed a radiator', source:'Worcester Bosch'},
  steps: [
    ['Make a cold-spot map', 'With heating calling and the room below its set temperature, check which panels heat and compare the top and bottom without holding your hand on hot metal. Record whether only one panel or several are affected. If the whole room is already warm, a cool radiator may simply be the TRV doing its job.'],
    ['Rule out obvious control issues', 'Check the programmer and room thermostat call for heat and that the radiator’s TRV is not closed. Clear curtains or furniture around the head. Leave the opposite lockshield alone. A single gurgling panel that stays cold at the top is the classic bleeding candidate.'],
    ['Turn off and let it cool', 'Switch space heating off with the normal controls and wait around 30 minutes or longer if needed, until everything you will work near has cooled. If you have a sealed system, note the gauge or display reading against the manual before starting.'],
    ['Find the small vent screw', 'The bleed point is usually at one upper end. Put a towel and shallow container under its outlet and fit the key fully onto the screw. If the fitting is corroded, leaking, painted shut or cannot be identified confidently, stop.'],
    ['Release the air slowly', 'With the cloth beside the outlet, turn the small screw a little anticlockwise until air hisses. Do not remove it. As soon as a steady trickle appears, turn the screw back clockwise until just closed, without overtightening. If water appears immediately, close it; trapped air was unlikely to be the problem. If no air or water comes out, close it and stop rather than opening further.'],
    ['Check pressure and retest', 'Dry the vent and check for leaks. On a sealed system read the cold pressure again. Only follow the exact user-facing top-up procedure in your model manual if the manual permits it and you recognise the controls; otherwise ask an engineer. Frequent top-ups or a large swing between cold and hot pressure need investigation. Restore normal heating and check that the top now warms and the vent stays dry.'],
    ['Recognise a balancing problem', 'If panels heat individually but several rooms lag while others heat fast, record their warm-up order from a cold start with the system calling for heat and normal open TRVs. An engineer can use that record to check distribution, assess lockshield settings and distinguish balancing from pump, valve or blockage faults. Avoid guessing by opening every lockshield.']
  ],
  trouble: [
    ['Warm lower panel, cold top and gurgling', 'Air can occupy the upper part of the panel.', 'After switching off and cooling, bleed the confirmed water-filled radiator; check the cold system pressure and retest.'],
    ['Large lower cold patch while heating is calling', 'Sludge or poor circulation is possible; a modest temperature gradient is normal.', 'Record the pattern. If it persists, ask a heating engineer to diagnose before paying for a flush. Do not dismantle or flush it yourself.'],
    ['One whole radiator stays cold, others work', 'Its room may already be warm, the TRV may be closed or affected by trapped warm air, or a valve or the flow may be faulty.', 'Check settings and clear obstructions around the TRV head. If it still does not heat when called for, ask an engineer to check the valve and flow.'],
    ['Several rooms lag behind the others', 'Uneven distribution is possible, but poor circulation or other faults can mimic imbalance.', 'Record warm-up order and TRV settings from cold and ask an engineer about balancing and flow.'],
    ['The pressure keeps falling after a top-up', 'Possible leak or system fault; topping up has not repaired it.', 'Stop topping up repeatedly. Record the cold reading and tell an engineer about any visible drips or gauge changes.'],
    ['Vent drips after closure or the key will not turn it', 'The vent may be seized, damaged or not sealing.', 'Keep heating off if there is a leak, protect the floor and seek help. Do not force or remove the fitting.']
  ],
  practice: [
    'Choose one water-filled radiator. Sketch where its top vent, TRV and lockshield sit; note the cold pressure range from your manual if you have a sealed system.',
    'Make a two-room warm-up record. If a safe candidate has a cold top, bleed it once and record the result; if none needs bleeding, rehearse the steps on paper without opening a valve.'
  ],
  quiz: [
    check('One radiator is cold across the top, warm below and gurgling. What is the best first diagnosis?', ['A plug fuse has failed', 'Air may be trapped', 'The radiator always needs a power flush'], 1, ['A local temperature pattern in a working wet radiator does not point to a plug fuse.', 'Air gathers at the top and can leave it cooler than the bottom.', 'Lower cold patches may suggest sludge; this pattern points first to trapped air.']),
    check('When is it safe to start opening the vent?', ['After switching the heating off and letting the radiator and nearby fittings cool', 'When the panel is hot', 'While the pump runs at full speed'], 0, ['A cool, stationary system reduces the risk from escaping hot water.', 'Hot water can scald you.', 'Turn the heating off and wait for the system to cool before opening the vent.']),
    check('While bleeding, a steady trickle of water appears. What next?', ['Remove the bleed screw', 'Leave it open for five minutes', 'Close the small screw gently and check for drips'], 2, ['Removing it can release water uncontrollably.', 'A steady trickle means water has reached the outlet; leaving it open wastes water and can lower system pressure.', 'Close as soon as water runs steadily. There is no need to force the screw.']),
    check('What does turning up a TRV normally change?', ['The room temperature at which the valve throttles flow', 'The boiler’s water pressure', 'The speed of the central heating pump'], 0, ['The TRV senses nearby room temperature and changes local water flow.', 'A TRV sets local room comfort; it does not set system pressure.', 'The pump is separate from the radiator valve.']),
    check('Different rooms heat at very different speeds, but their radiators warm evenly across each panel. What should you investigate?', ['Bleed until several litres drain out', 'How water is distributed around the system', 'Replace all radiator keys'], 1, ['Bleeding removes trapped air; draining litres can reduce pressure without helping.', 'Warm-up order is useful evidence for a balancing or circulation check.', 'A key neither adjusts flow nor changes warm-up time.']),
    check('The sealed-system pressure drops repeatedly. What is the sensible response?', ['Assume every UK system must sit at exactly 2 bar', 'Top up daily', 'Check the model’s guidance, record the readings and call a heating engineer'], 2, ['The manufacturer sets the normal range, especially for a cold system.', 'Repeated top-ups can mask a leak or another fault.', 'A repeating loss is a fault to investigate, not a maintenance routine.'])
  ],
  sources: [
    ['Worcester Bosch: radiator bleeding and cold-spot guide','https://www.worcester-bosch.co.uk/support/literature/download/102'],
    ['Worcester Bosch: homeowner heating videos','https://www.worcester-bosch.co.uk/support/troubleshooting/videos/heating-system-maintenance'],
    ['Worcester Bosch: normal cold pressure and repeated top-ups','https://my.worcester-bosch.co.uk/support/troubleshooting/faqs/home-heating-faqs/how-often-should-i-need-to-top-up-the-pressure-in-the-heating-system'],
    ['Vaillant: what radiator balancing does','https://www.vaillant.co.uk/advice/heating-tips/home-advice/how-to-balance-radiators/'],
    ['Danfoss: how TRVs work','https://www.danfoss.com/en-gb/about-danfoss/our-businesses/heating/knowledge-center/heating-school-1/how-does-a-thermostatic-radiator-valve-work/']
  ]
};

const electrics = {
  id:'household-electrics', title:'Essential household electrics', icon:'plug', medal:'Safety First', time:35, difficulty:'Beginner · safety critical',
  intro:'Read the markings on a UK plug, understand why protective devices trip, and learn what you can safely check. The practical exercise uses a spare plug that is never connected to mains power.',
  principles:[
    'Voltage (volts, V) is the electrical push across two points. Current (amps, A) is how much charge flows each second. Resistance (ohms, Ω) opposes that flow. Power (watts, W) is the rate at which energy is used. For a simple resistive appliance, power is voltage × current: a 2,300 W heater at 230 V draws about 10 A. That example is not a rule for choosing a fuse.',
    'On a modern UK appliance flex the brown live conductor supplies power through the plug fuse, and the blue neutral conductor normally carries the return current. The green-and-yellow protective earth does not normally carry load current; on an earthed appliance it gives fault current a path so protection can disconnect the supply. Neutral is not safe to touch.',
    'The consumer unit (fuse box) distributes power to circuits, such as sockets and lights. Circuit breakers and circuit fuses respond to excessive current. An RCD compares outgoing and returning current and switches off when enough current is escaping by another route. An RCBO combines overcurrent and residual-current protection. None of them makes live work safe.',
    'A UK plug fuse protects its flexible cable from excessive current. BS 1363 identifies the UK plug; a replacement cartridge fuse should comply with BS 1362 and be the rating the appliance maker specifies. A blown fuse or a tripped breaker is a symptom, not proof that the fuse or breaker was faulty.',
    'Equipment marked with a square inside a square is Class II (double insulated), and can be designed with a two-core flex. Only leave the earth terminal empty if the appliance is explicitly designed that way; never cut off or omit a fitted protective earth.'
  ],
  diagram:['E · green/yellow earth', 'N · blue neutral', 'L · brown live, through fuse', 'Fuse · correct BS 1362 rating', 'Cord grip · clamps outer sheath'],
  tools:[
    ['BS 1363 rewireable UK plug','Read its case markings, terminal letters and manufacturer’s fitting instructions. Practise only on a spare.', 'part'],
    ['Correctly rated BS 1362 fuse','Use the appliance maker’s specified rating; do not guess from plug size or use a larger fuse.', 'part'],
    ['Well-fitting screwdriver','Fits the cover, terminal and cord-grip screws without damaging their heads.', 'driver'],
    ['Flex strippers and cutters','Used only on disconnected practice flex, with the plug maker’s length guide. Avoid nicking the insulation or cutting strands.', 'wrench'],
    ['Appliance instructions and plug wiring template','Check suitability, terminal layout, preparation lengths and the correct fuse.', 'measure']
  ],
  safety:[
    'Switch off and completely unplug; keep the loose plug in sight. A switch alone is not isolation. Use dry hands and a dry bench. Never test exposed wiring or terminals under power.',
    'Only open the cover of an unplugged rewireable plug. A moulded plug may have a maker-provided fuse drawer, but do not cut open its casing or cut off a plug to practise. Do not open appliances, sockets, wall switches, light fittings, consumer-unit covers or meter equipment.',
    'Stop at cracked insulation, heat damage, frayed flex, unmarked terminals, unfamiliar colours or any uncertainty. Do not try a suspect plug, appliance or socket elsewhere. Use a registered electrician for fixed wiring or a qualified repairer for faulty appliance equipment.',
    'Do not touch electrics affected by water, heat or arcing. Keep clear and seek help. If there is smoke or fire, get out, stay out and call 999. Never touch someone still in contact with electricity; call 999 in an emergency and isolate power only if safe to do so.'
  ],
  video:{url:'https://www.youtube.com/watch?v=maFAKU1r_Jw',title:'How to wire a UK BS 1363 plug',source:'GSH Electrical'},
  steps:[
    ['Choose a safe practice setup','Use a spare rewireable BS 1363 plug and a piece of modern three-core flex disconnected at both ends. Keep it on a dry table, away from sockets. Real appliance work is only for an approved user-serviceable plug, using its own instructions.'],
    ['Find the terminal letters and fuse','Undo the cover screw on the loose plug. Use the moulded terminal letters or manufacturer’s diagram: L for live by the fuse, N for neutral and E or the earth symbol for protective earth. Use letters and the wiring template, not guesses about position.'],
    ['Prepare the flex to the template','Follow the plug maker’s strip lengths rather than a universal measurement. Leave enough outer sheath for the cord grip. Strip just enough individual insulation for each conductor to sit fully in its terminal; redo a damaged practice core rather than hiding nicks or cut strands. Use the manufacturer’s routing so the earth is the last conductor strained if the cable is pulled.'],
    ['Secure each core','Put brown in L, blue in N and green-and-yellow in E. Tighten as the plug maker directs. Check with a gentle pull on each core; all copper strands must be captured, with no exposed strands outside a terminal and no insulation trapped in the electrical contact. Do not force stiff or unsuitable flex into the plug.'],
    ['Clamp and close the plug','Clamp the outer sheath, not the coloured cores. Check there are no pinched wires and no flex movement at the grip. Fit the specified BS 1362 fuse securely, then replace the cover and tighten its screw. Recheck that the pins, casing and cable entry are intact. Do not connect this exercise to a socket.'],
    ['Replace a fuse only when appropriate','For a sound, unplugged appliance plug with a serviceable fuse holder, follow the plug maker’s instructions to remove the cover or open the fuse drawer. Check the appliance manual for the specified rating, seat that rating of BS 1362 fuse in the holder and fully close it. Never bypass a fuse, and if the new fuse blows, stop using the appliance and arrange a check.'],
    ['Troubleshoot without exposing wiring','For an outage, note whether one appliance, one circuit or the whole home is affected. If power is out in the neighbourhood, contact the network operator (105 in Great Britain). If a known circuit has tripped and everything is dry, undamaged and accessible, unplug appliances on it; use its external reset only once if safe and if you can identify it. If it fails to hold, or trips again, leave it off and call a registered electrician. Do not reset after a drill strike, burning smell, shock or visible damage.']
  ],
  trouble:[
    ['One appliance is dead, others work','Its own controls, cable, plug fuse or appliance may be faulty.','Unplug, verify the user controls and visually inspect the lead and plug. If the plug is sound and user-serviceable, follow its fuse procedure. Do not open the appliance.'],
    ['A replacement fuse of the specified rating blows','An appliance or cable fault may be drawing too much current.','Stop using the item and contact a qualified repairer. Never increase the fuse rating or bridge it.'],
    ['Breaker or RCD trips again after a reset','Persistent overload, earth leakage, wiring or appliance fault is possible.','Leave the affected circuit off and call a registered electrician. Do not hold the switch on or bypass protection.'],
    ['Socket or plug is hot, charred, buzzing or sparking','A damaged connection or arcing could cause a fire.','Keep clear. Stop using it and seek help. Isolate only if safe from a dry, undamaged accessible control; for smoke or flames get out and call 999.'],
    ['RCD test button does not trip the device','Protective operation may not be reliable.','Follow the consumer-unit test label; if it still fails the test, arrange inspection by a registered electrician. Do not open the unit.']
  ],
  practice:[
    'With equipment unplugged, find the BS number and the appliance manufacturer’s specified fuse rating. Trace the diagram’s live route through the fuse and point out where the sheath goes under the cord grip.',
    'Wire a spare plug on a dry table with an entirely disconnected practice length of flex. Explain aloud the three final checks: correct terminals, no stray copper, and grip on the outer sheath. Never plug this practice assembly in.'
  ],
  quiz:[
    check('At 230 V, roughly what current does a simple 2,300 W heater draw?', ['1 A','10 A','230 A'],1,['At 230 V, 1 A corresponds to about 230 W, not 2,300 W.','For this resistive example, current = 2,300 divided by 230, or about 10 A. Use the manual for fuse selection.','230 is the voltage. Divide watts by volts in this simple resistive example.']),
    check('What is the first action before taking off a rewireable plug cover?', ['Press the RCD test button','Turn the socket switch off only','Unplug it completely and keep it in sight'],2,['An RCD is not a substitute for unplugging.','The switched socket does not provide the separation required here.','Physical separation from the mains is essential before opening the plug.']),
    check('Which modern wire goes to the terminal marked L?', ['Brown','Blue','Green-and-yellow'],0,['Brown is live and L is associated with the plug fuse.','Blue belongs in N, the neutral terminal.','Green-and-yellow is protective earth, not live.']),
    check('What should the plug’s cord grip hold?', ['Only the brown wire','The outer sheath around all the cores','The tiny copper strands'],1,['Clamping a single core puts strain on its connection.','Gripping the outer sheath transfers a pull away from all terminal connections.','Bare copper belongs inside the terminals, not the grip.']),
    check('What does an RCD detect that a standard circuit breaker does not?', ['Current returning by an unintended route','How warm the room is','The marking on the appliance fuse'],0,['It detects a difference between outgoing and returning current, indicating possible leakage.','Temperature is not what an RCD senses.','The RCD does not inspect the plug or its fuse.']),
    check('The correct replacement fuse blows immediately. What should you do?', ['Fit the next higher rating','Try several fuses until one holds','Stop using the appliance and arrange a check'],2,['A higher fuse rating may leave the cable inadequately protected.','Repeated attempts do not fix the underlying fault.','A repeat failure points to a fault that needs proper diagnosis.'])
  ],
  sources:[
    ['Electrical Safety First: UK plugs and fuses','https://www.electricalsafetyfirst.org.uk/safety-advice/home-and-people/house-maintenance/plugs-and-fuses/'],
    ['Electrical Safety First: safe boundaries for DIY','https://www.electricalsafetyfirst.org.uk/safety-advice/home-and-people/diy-ers/'],
    ['Electrical Safety First: electrical first aid','https://www.electricalsafetyfirst.org.uk/safety-advice/home-and-people/house-maintenance/first-aid/'],
    ['IET: consumer units and protective devices','https://electrical.theiet.org/courses-resources-and-career-for-electrical-professionals/free-resources/consumer-guidance/consumer-units'],
    ['HSE: using electrically powered equipment','https://www.hse.gov.uk/electricity/electricequip.htm']
  ]
};

export const serviceLessons = [radiators, electrics];

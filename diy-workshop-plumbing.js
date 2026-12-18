const q=(question,answers,correct,explanations)=>({question,answers,correct,explanations});
export const plumbingLessons=[
{
 id:'dripping-tap',title:'Fix a dripping tap',icon:'tap',medal:'Drip Detective',time:35,difficulty:'Intermediate',
 intro:'Find out where the water is escaping, identify the seal or cartridge that controls it, then repair and check an ordinary kitchen or basin tap without replacing the whole fitting.',
 principles:[
  'A traditional compression tap uses a threaded spindle to press a rubber washer against a fixed ring called the valve seat. Turning the handle lifts the washer and lets water through. A worn washer or damaged seat lets water past even when the handle is off.',
  'A ceramic tap opens by sliding the holes in two ceramic discs into alignment. A quarter-turn handle is a clue, not proof: use the make and model. A single-lever mixer often uses one cartridge to control flow and temperature, while a two-handle mixer may have a separate hot and cold valve.',
  'O-rings seal around moving joints rather than across the main flow path. A drip from the outlet when off points to the shut-off mechanism; water from under the handle or at the swivel spout points to a different seal. Water pooled at the base can also be splashback or a leak elsewhere that has run down the body.'
 ],
 diagram:['Hot and cold feeds','Isolation valves','Washer and seat, or cartridge','Swivel spout O-ring','Outlet'],
 tools:[
  ['Correct screwdriver or Allen key','Remove the handle fixing without stripping it.','driver'],
  ['Close-fitting spanner','Turn the valve or retaining nut without rounding its flats.','wrench'],
  ['Matching washer, cartridge or O-ring','Match the model, dimensions and, on a two-handle tap, the valve’s direction of operation.','part'],
  ['Towels, sink plug and small tray','Protect the finish and keep screws in dismantling order.','cloth']
 ],
 safety:[
  'Isolate both supplies to a mixer. Verify by opening the tap fully, sweeping a mixer from hot to cold, and checking both sides stop after residual water drains. Never dismantle a tap still delivering a steady flow.',
  'If you cannot isolate it, the valves will not turn easily, the tap body moves on its mount, or pipework is corroded, stop and call a plumber. Closing the mains stop tap may not immediately isolate a stored-hot-water system. Do not operate a communal stop valve without checking with building management.',
  'Let hot fittings cool, protect your eyes when removing tight parts, and check the landlord’s repair arrangements if you rent. Refer boiling-water taps, specialist filter taps and unfamiliar mixer systems to their manufacturer or a plumber.'
 ],
 video:{url:'https://www.youtube.com/watch?v=kDFc8du5yfY',title:'How to fix a dripping tap: replacing a ceramic cartridge',source:'B&Q'},
 steps:[
  ['Find the first wet spot','Dry the tap body, handle, joint and spout. With the tap off, observe whether a drip reforms at the outlet after the spout has drained. Run the tap briefly and let it swivel if designed to do so; use dry tissue to trace the first wet spot. Check underneath for a supply connection leak.'],
  ['Isolate and prepare','Identify the local service valves and close them according to type. On a common slotted quarter-turn valve, the slot runs across the pipe when closed. Use the appropriate stop valve only if you know it controls the supply. Open the tap to verify isolation, then plug the waste and spread a towel.'],
  ['Expose the valve','Follow the maker’s instructions. Photograph the starting position, lift the decorative cap or find the small grub screw, undo the handle fixing and lift off the handle. Remove any shroud. Use the correct spanner on the valve flats or retaining nut, steadying the fitting so its body and pipes cannot twist. Stop if it is seized.'],
  ['Compression tap: replace the washer','Remove the valve assembly. At its bottom, release the small screw or nut if fitted, remove the old washer and fit a like-for-like washer flat on the spindle. Wipe the seat clean. A pitted or grooved seat can still leak with a new washer; do not try to grind it as a first repair.'],
  ['Ceramic tap: replace the cartridge','Note how the old cartridge sits before lifting it out. Match the maker’s part, hot/cold handing where applicable and locating tabs. Wipe away loose debris with a soft cloth. Seat the new cartridge squarely and align the tabs without forcing it. Do not try to separate the ceramic discs.'],
  ['Swivel or handle joint: renew the O-ring','If the model has a serviceable joint, follow its instructions to release the spout retaining screw or collar, or expose the valve seal under the handle. Lift out the old ring without scratching the groove. Clean the groove and fit an identical ring without rolling or twisting it. Use only grease approved by the maker for this fitting and drinking-water contact, if specified.'],
  ['Reassemble and test','Refit the retaining parts, handle and cap in the order photographed. Start threads by hand and use the maker’s tightening guidance. With the tap off, turn on the supplies slowly and inspect the body, any connections you disturbed and the isolation valves. Run each side, turn off gently, then check the dry outlet and joints again after a few minutes.']
 ],
 trouble:[
  ['Spout keeps dripping after shut-off','Worn shut-off washer, damaged seat or faulty ceramic cartridge.','Identify the mechanism, isolate and fit the matching part. If a correct new washer still leaks, have the seat inspected.'],
  ['Water starts around a swivel spout when the tap runs','Spout O-ring worn, pinched or the wrong size.','With supply isolated, inspect and replace the model-specific ring if serviceable.'],
  ['Water emerges under the sink','Possibly a supply tail, union or isolation valve, not a tap washer.','Isolate if safe, dry the area to trace the joint, and call a plumber if it leaks or is loose.'],
  ['Steady flow after closing a valve','Wrong valve, incomplete isolation or a separate stored supply.','Do not undo the tap. Find and verify the correct isolation or contact a plumber.']
 ],
 practice:['Dry a tap, observe it off and running, and record whether the outlet, handle, swivel joint or supply connection becomes wet first.','Find the isolation points and identify a matching spare from the maker’s diagram. If safe and authorised, repair a simple confirmed fault and verify that the joints stay dry.'],
 quiz:[
  q('Which fault best fits a traditional tap dripping from the outlet long after it is turned off?',['Ruptured waste trap','Worn washer or damaged valve seat','Loose decorative cap'],1,['The waste trap is downstream and does not control water at the outlet.','The washer must seal against the seat to stop the flow.','The cap covers the fixing; it does not normally seal water.']),
  q('On a mixer, what confirms that you can safely undo the cartridge?',['One isolation valve is shut','The handle is turned off','With both supplies isolated, neither side gives a steady flow when the tap is opened'],2,['The second supply may still be open.','A closed handle leaves upstream water pressure in place.','This tests both sides and vents trapped pressure before dismantling.']),
  q('How should you select a replacement ceramic cartridge?',['Match the model, locating features and handing if applicable','Buy whichever has the same handle colour','Use a rubber washer from a compression tap'],0,['Shape, fit and direction of operation matter.','Handle colour does not identify the cartridge.','A compression washer cannot replace a ceramic cartridge.']),
  q('What does water emerging at a swivel joint most strongly suggest?',['A blocked drain','A loose wall plug','A worn spout O-ring'],2,['A drain blockage affects emptying the basin.','Wall fixings do not seal a tap.','The O-ring seals the moving spout joint.']),
  q('The valve body turns with the spanner. What next?',['Grip it harder and carry on','Stop before twisting the supply pipes','Turn the water back on with the tap apart'],1,['Extra force can damage joints or pipes.','A seized component or loose body should be dealt with before continuing.','Reopening the supply while the fitting is apart can cause flooding.'])
 ],
 sources:[['Wickes: washers, ceramic valves and O-rings','https://www.wickes.co.uk/how-to-guides/kitchens/fix-leaking-tap?WT.ac=SP29039'],['Screwfix: dripping tap diagnosis','https://www.screwfix.com/guides/bathrooms-kitchens/taps/how-to-fix-a-dripping-tap'],['Thames Water: finding and using your inside stop valve','https://www.thameswater.co.uk/help/water-and-waste-help/how-to-turn-your-water-on-and-off/how-to-find-and-use-your-inside-stop-valve']]
},
{
 id:'blocked-sink',title:'Unblock a sink',icon:'drain',medal:'Clear Flow',time:25,difficulty:'Beginner',
 intro:'Work out whether a slow sink has a local blockage or a deeper drainage problem. Learn to plunge safely and clean a removable trap, then check that the sink drains and the joints stay dry.',
 principles:[
  'Water travels by gravity from the waste opening through a trap to the waste pipe. A U-bend, P-trap or bottle trap holds a little water after the sink empties. This forms a barrier to drain smells; finding water inside it is normal.',
  'Hair and soap in a bathroom, or food and solidifying fats in a kitchen, can restrict the opening or collect in the trap. If several fittings slow down together, gurgle, or back up into one another, suspect pipework beyond the individual sink.',
  'A plunger works best with water covering the cup and the overflow sealed. The water transmits the push and pull to the blockage; an open overflow lets the pressure escape instead.'
 ],
 diagram:['Sink waste and strainer','Overflow joins the waste','Trap water seal','Branch waste pipe','Shared drain downstream'],
 tools:[
  ['Cup-style sink plunger','Makes a tight seal over the waste opening; movement shifts the water and loosens debris.','part'],
  ['Damp cloth and old towels','Block the overflow while plunging and protect the cupboard.','cloth'],
  ['Bucket and small scoop','Catch standing water and the water held in the trap.','bucket'],
  ['Gloves, splash goggles and brush','Protect against dirty splashes and scrub an accessible trap gently.','glove']
 ],
 safety:[
  'If a drain chemical has already been used or may be present, do not plunge, open the trap or add anything else. Follow the product’s safety instructions and tell the plumber what was used. Never mix drain products or use boiling water.',
  'Do not run a connected washing machine or dishwasher while the waste is blocked or disconnected. If there is sewage, backing-up at more than one fitting, a leak near electricity, seized fittings or fixed pipework, stop using the affected fixtures and involve a plumber, landlord or water company as appropriate.',
  'Use gloves and eye protection. Wash hands and clean the bucket and tools afterwards. Do not dismantle a communal or inaccessible drain.'
 ],
 video:{url:'https://www.youtube.com/watch?v=JCXY8coVvCQ',title:'How to fix a blocked sink: plunger and trap demonstration',source:'Wickes'},
 steps:[
  ['Check the scope','Look at the strainer and accessible plug parts first. Note whether other nearby fixtures drain normally without deliberately sending more water into a backed-up system. If more than one fixture is affected, leave the trap in place and seek help.'],
  ['Make a seal','With no drain chemical present, scoop out most standing water, leaving just enough to cover the plunger cup. Remove the plug and cover the overflow firmly with a damp cloth; seal the second waste too if both bowls share a trap.'],
  ['Plunge in short strokes','Hold the cup flat. Start gently to avoid splashing, then use several steady push-pull strokes without losing the seal. Lift and see whether the water drains. Stop after a few short attempts rather than forcing it.'],
  ['Remove an accessible trap','Stop using the sink and connected appliances. Put a bucket below the U-bend or bottle trap, take a photo and note each washer’s position and orientation. Support the trap with one hand and loosen removable plastic nuts by hand. Let water drain into the bucket. Stop if fittings are seized, cracked, glued or not designed to come apart.'],
  ['Clean and refit','Bin the solids, brush the trap clean in the bucket and inspect its washers and sealing faces. Replace any split or distorted washer with a matching one. Put the washers back in the original orientation, align the pipework without strain and hand-tighten the nuts; avoid crossing threads or crushing washers.'],
  ['Test gradually and prevent a repeat','Run a little cold water to refill the trap, then release a part-filled sink if it drains readily. Check every joint with dry tissue during and after the test. If it seeps, stop using the sink and recheck alignment/seals or call a plumber. Use a strainer, keep grease and food scraps out of the sink, and remove hair before it reaches the waste.']
 ],
 trouble:[
  ['Only this sink drains slowly','Strainer, trap or this sink’s waste branch may be restricted.','Clear visible debris, then plunge or clean a removable trap if safe.'],
  ['Plunger does not build suction','Overflow, neighbouring bowl or rim seal is letting air in.','Seal the openings and keep enough water to cover the cup.'],
  ['Trap is clear but water still backs up','Blockage may be beyond the trap.','Stop forcing it. If it persists or other fixtures are affected, contact a plumber or speak to building management.'],
  ['New drip below a trap nut','Washer is missing, worn, reversed or sitting unevenly.','Stop using the sink; realign the joint, refit or replace the correct washer, then retest gently.']
 ],
 practice:['Trace the route from sink waste to the branch pipe. Point out the overflow, removable trap and any appliance connection.','For a safe local blockage, practise sealing the overflow and plunging, or clean an accessible trap and check it with dry tissue. On a working sink, rehearse the checks without taking it apart.'],
 quiz:[
  q('Why does a clean trap retain water?',['It signals a blockage','It keeps drain air and smells out of the room','It increases the water pressure'],1,['A small amount of trapped water is normal.','The water forms a seal against drain air.','Drainage relies on gravity, not increased supply pressure.']),
  q('What improves a plunger’s seal?',['Hold the overflow open','Use it above the surface without water','Cover the overflow and the other bowl’s waste if linked'],2,['The pressure escapes through the overflow.','Water over the cup helps maintain the seal.','Closing the extra openings directs its movement into the branch.']),
  q('Drain cleaner was used just before you arrived. What now?',['Do not plunge or dismantle; check the label and tell the plumber','Add another cleaner','Immediately unscrew the trap'],0,['A plunger or loose trap can splash corrosive liquid.','Mixing chemicals can create hazardous reactions or fumes.','The trap may hold corrosive liquid even if the sink looks empty.']),
  q('Two sinks and a shower back up together. Where is the likely problem?',['The tap washers','Several independent strainers must all be blocked','A shared branch or drain downstream'],2,['Tap washers control supply, not drainage.','Multiple affected fixtures point beyond an individual strainer.','A common waste connection can account for all the symptoms.']),
  q('What is the best first test after refitting a trap?',['Pour in a small amount of water and check all joints with dry tissue','Only check whether one nut feels tight','Fill every sink in the house at once'],0,['A small test exposes a leak with minimal spillage; increase the flow only if it passes.','A tight nut can still hide a misaligned seal.','Start locally and gradually, not with maximum flow.'])
 ],
 sources:[['Camden Council: plunger and U-bend guidance (including accessible videos)','https://www.camden.gov.uk/how-to-unblock-a-sink'],['Wickes: unblock a kitchen sink','https://www.wickes.co.uk/how-to-guides/kitchens/unblock-a-kitchen-sink'],['Thames Water: fats, oils and grease','https://www.thameswater.co.uk/help/water-and-waste-help/blockages/fats-oils-grease']]
},
{
 id:'running-toilet',title:'Fix a running toilet',icon:'toilet',medal:'Quiet Cistern',time:35,difficulty:'Intermediate',
 intro:'Tell whether your toilet is overfilling or losing water through its flush outlet. Learn what can be adjusted or replaced in a standard, accessible cistern and prove that the repair worked.',
 principles:[
  'A cistern stores water for the next flush. The fill valve admits water until a rising float closes it at the marked level. The flush valve opens to release water into the pan, then seals. Older UK cisterns may use a siphon with a different service procedure rather than a removable drop valve.',
  'The overflow gives excess water a safe escape route, commonly down into the pan and sometimes through a visible external pipe. Water going over the overflow suggests an inlet or float issue. A trickle below the overflow or periodic top-ups suggest the cistern is losing water through its outlet rather than filling too high. The button or cable can also hold the outlet open.',
  'The fill valve and flush valve can fail independently. Watching what the water level does before removing anything helps distinguish a valve that never shuts off from a closed valve that repeatedly opens to replace lost water.'
 ],
 diagram:['Cold feed and isolation valve','Fill valve with float','Normal cistern waterline','Overflow route','Flush valve and outlet to pan'],
 tools:[
  ['Torch and phone camera','Identify the waterline, valve design and original linkage position.','part'],
  ['Sponge, towel and bucket','Remove residual water and reveal new droplets.','bucket'],
  ['Hand screwdriver and spanner','Use only if the maker specifies them; support any fitting you undo.','driver'],
  ['Correct seal or fill-valve kit','Use the part approved for the cistern, including the proper washer or inlet configuration.','part']
 ],
 safety:[
  'Only attempt work on an ordinary cistern with an accessible lid and working isolation. Support the lid and place it flat on a padded surface. Do not pull on a captive push-button, cable or flush linkage.',
  'Shut off the supply and flush; verify that the cistern does not refill before undoing parts. Stop if the isolator seeps, you cannot identify the mechanism, the cistern is concealed without safe service access, or a sound repair would require removing the cistern.',
  'Cracked porcelain, leaks reaching the floor, and stuck or damaged inlet pipework warrant a plumber. Do not bypass or block the overflow, change the specified inlet air gap, or work on electrical or specialist toilets.'
 ],
 video:{url:'https://www.youtube.com/watch?v=wlO80ANjEW8',title:'How to fix a running toilet: easy toilet flush repair',source:'The DIY Guy (UK)'},
 steps:[
  ['Confirm a continuous leak','Flush, allow normal refill to finish, then look at the back of the pan for a continuing trickle. Dry a patch above the waterline and hold a little dry tissue against it; dampness from above after the normal flush has settled helps confirm the leak.'],
  ['Look at the water level','Following the model instructions, remove the lid or release the button assembly gently. Observe one refill with no internal parts undone. See whether water rises above the intended level and enters the overflow, or the supply shuts at the mark while water still trickles. Look for a button that does not return, a tight cable or a float catching on the cistern.'],
  ['Isolate and drain','Close the local service valve and flush to empty most of the cistern. Verify no refill, then sponge out residual water as needed. Take a photo and identify the maker and model before removing anything.'],
  ['Inlet fault: adjust or replace','If the float catches, correct the obstruction as the maker shows. For an adjustable float set too high, use the designated screw to set shut-off at the marked waterline. If the valve will not shut despite free float movement and correct adjustment, use the maker’s service kit or fit the like-for-like fill valve only if its feed is accessible. Hold the valve body while undoing the feed and retaining nut, reassemble with the specified seals, preserve orientation and air gap, then check the external joint.'],
  ['Outlet fault: service the flush seal','Check that the button, cable or rods release fully. If your flush valve has a removable head, unlock it as the maker specifies, then wipe the mating surface and replace a worn or warped seal with an identical one. Refit and lock it properly. If it is an older siphon or the lower valve body must be removed, follow the model’s service instructions or use a plumber rather than forcing it.'],
  ['Refill and prove the result','Restore water slowly. Watch the fill stop at the marked waterline below the overflow. Operate both flush settings if fitted, check for a continuing trickle after refill and check the supply joint and floor with dry tissue. After replacing the lid, test again: an incorrectly set button can hold the valve open only when the lid is fitted.']
 ],
 trouble:[
  ['Water rises and flows into the overflow','Float set high, catches, or fill valve fails to shut.','Free or adjust the float according to the maker; service the inlet valve if it still fails.'],
  ['Cistern stops filling below overflow but the pan still trickles','Flush seal or actuator may be holding the outlet open.','Check the button/cable return and clean or renew the correct seal.'],
  ['Intermittent refill with no one using it','A slow loss makes the float fall and briefly reopens the inlet.','Observe the level with the supply isolated after refill; a fall below the overflow suggests loss through the outlet or an external leak.'],
  ['Cistern runs only with the lid fitted','Push-button rods or cable may keep the flush valve lifted.','Adjust to the maker’s specified clearance without disabling the mechanism.'],
  ['Water under the cistern or on the floor','Possibly a damaged inlet seal, coupling or cracked cistern.','Isolate if safe, stop using it and arrange repair. Do not keep tightening nuts on porcelain.']
 ],
 practice:['Observe a working or running toilet after one flush, identify the float, fill valve, outlet and overflow, and write down where the water stops.','Check the pan for a persistent trickle and compare it with the waterline. If working on an accessible, isolated cistern, test the repair twice with the lid fitted and recheck for damp joints.'],
 quiz:[
  q('Water rises into the overflow. Which is the first system to investigate?',['Fill valve and float','Pan outlet to the sewer','Toilet seat hinge'],0,['The refill mechanism should stop the level before it reaches overflow.','A pan outlet fault affects drainage, not the cistern level.','The seat hinge is not part of the flush or fill system.']),
  q('The cistern stops at its normal level but the pan still trickles. What do you inspect?',['The float only','The flush valve seal and button return','The house water meter only'],1,['A normal shut-off level points away from an inlet overfill.','A worn outlet seal or held-open valve lets water escape below the overflow.','A meter might show consumption but cannot identify the leaking part.']),
  q('Why might the cistern refill for a few seconds during the night?',['A healthy toilet must do this','An overflow should be blocked','A slow leak lowers the float and briefly opens the fill valve'],2,['Once filled, a sound cistern should remain full until it is used.','The overflow is a safety route; never block it.','Even a small loss can lower the float enough to make the valve reopen.']),
  q('How do you verify isolation before opening a fill valve?',['Flush after closing the service valve and verify no refill','Listen for less noise only','Wait for the pan water to disappear'],0,['The refill should not restart once the supply is isolated.','A quieter fill can still mean the supply is live.','The pan retains water independently of cistern isolation.']),
  q('Why retest after refitting the lid and button?',['The cistern light only works with the lid off','The lid or button linkage can hold the flush valve slightly open','There is no need if the first test worked'],1,['The usual cistern does not rely on a light.','The installed geometry can change button clearance or cable position.','Testing in its final assembly catches linkage faults the first test can miss.'])
 ],
 sources:[['Thames Water: identifying a leaky loo','https://www.thameswater.co.uk/help/water-and-waste-help/leaks/leaks-at-home/identifying-leaks'],['Crosswater: troubleshooting a running toilet','https://www.crosswater.co.uk/faqs/troubleshooting/how-to-fix-a-toilet-that-keeps-running-or-filling-after-flushing'],['Fluidmaster UK: model-specific installation instructions','https://www.fluidmasteruk.com/installation-instructions/']]
}
];
